"use strict";

// Approximate rectilinear camera registration for each photographic interpretation.
// Horizon and focal length are fractions of image height. Yaw aligns the floor grid
// with the room. Camera height (1.56 m) matches the scaled living-room model.
// In the doorway views the near threshold and far wall span the model's 6.63 m
// interior depth: focal = depth / (eye * (1/farDelta - 1/nearDelta)).
const SalonPhotoStudies = (() => {
  const cameras = {
    porche:[.498, .275, 178], distribuidor:[.48, .85, 172]
  };
  const fireplace=window.salonFireplace, modeled=fireplace.cinema.gallery;
  const folder="panorama/vistas/";
  const galleryAsset=name=>folder+name+(location.protocol==="file:"?"":"?v=roble");
  window.salonPhotoMasks = Object.create(null);

  async function loadMask(id) {
    const maskFolder=modeled[id.split("-")[0]] ? folder : "images/superficies/";
    let source = maskFolder===folder ? galleryAsset(id+".webp") : maskFolder + id + ".webp";
    if (location.protocol === "file:") {
      const script = document.createElement("script");
      try {
        await new Promise((resolve, reject) => {
          script.onload = resolve;
          script.onerror = () => reject(Error("Falta la máscara de " + id));
          script.src = maskFolder + id + ".local.js";
          document.head.append(script);
        });
        source = window.salonPhotoMasks[id];
      } finally { script.remove(); }
    }
    const mask = new Image();
    mask.src = source;
    await mask.decode();
    return mask;
  }

  function renderer() {
    // All eight photos share one graphics context. Only the transparent finish
    // layer is rendered; the original photo remains an ordinary full-size image.
    const surface = document.createElement("canvas");
    const gl = surface.getContext("webgl", {alpha:true, antialias:false, depth:false});
    if (!gl) throw Error("El navegador no admite los acabados sobre los estudios.");
    const program = SalonFinishes.screenProgram(gl, `precision highp float;
      varying vec2 uv;
      uniform sampler2D surfaceMap, floorTile, art;
      uniform vec2 origin;
      uniform vec4 projectionRect;
      uniform vec3 cut;
      uniform vec3 walls, ceiling, camera;
      uniform vec2 metres;
      uniform float aspect;
      uniform bool tileEnabled;
      ` + SalonFinishes.tileLight + SalonOak.shader + `
      vec4 finish(vec2 ray) {
        vec3 map = texture2D(surfaceMap, uv).rgb;
        if (map.g < 0.003) return vec4(0.);
        vec3 color;
        if (map.r > 0.82) {
          color = vec3(map.b); // Fixed Neutral White door and frame.
        } else if (map.r < 0.58) {
          color = (map.r < 0.35 ? walls : ceiling) * map.b;
          if (map.r < 0.35 && projectionRect.z>0. && ray.x<-.001) {
            float t=(-2.80-origin.x)/ray.x;
            vec2 wall=vec2(origin.y+ray.y*t,1.56+(camera.x-uv.y)*t);
            vec2 pixel=(wall-projectionRect.xy)/projectionRect.zw;
            bool blocked=pixel.x>=cut.x && pixel.x<=cut.y && pixel.y<cut.z;
            if(pixel.x>=0. && pixel.x<=1. && pixel.y>=0. && pixel.y<=1. && !blocked)
              color=mix(color,texture2D(art,vec2(pixel.x,1.-pixel.y)).rgb,.87);
          }
        } else {
          if (!tileEnabled || uv.y <= camera.x) return vec4(0.);
          vec2 room = origin+ray*1.5563/(uv.y-camera.x);
          color = litClay(texture2D(floorTile, room / metres).rgb, map.b);
        }
        return vec4(color * map.g, map.g);
      }
      void main() {
        float c=cos(camera.z), s=sin(camera.z);
        vec2 ray=mat2(c,-s,s,c)*vec2((uv.x-.5)*aspect,camera.y);
        vec4 oak=oakLayer(vec3(origin,1.56),vec3(ray,camera.x-uv.y));
        gl_FragColor=oak+finish(ray)*(1.-oak.a);
      }`);
    const uniform = key => gl.getUniformLocation(program, key);
    const setMask = SalonFinishes.sampler(gl, program, "surfaceMap", 0, false);
    const setTile = SalonFinishes.sampler(gl, program, "floorTile", 1, true);
    const setOak=SalonOak.bind(gl,program);
    SalonFinishes.sampler(gl,program,"art",2,false)(fireplace.art());
    let previousTile;
    return (view, mask, tile, paint, target, selection) => {
      const w = mask.naturalWidth, h = mask.naturalHeight;
      if (surface.width !== w || surface.height !== h) { surface.width = w; surface.height = h; }
      gl.viewport(0, 0, w, h);
      for (const name of ["walls", "ceiling"]) {
        const rgb = SalonFinishes.paints.get(paint[name]).rgb;
        gl.uniform3fv(uniform(name), rgb.map(value => value / 244));
      }
      gl.uniform1i(uniform("tileEnabled"), Boolean(tile));
      if (tile && previousTile !== tile) {
        setTile(tile.image);
        gl.uniform2fv(uniform("metres"), tile.metres);
        previousTile = tile;
      }
      const [x,y,yaw,lens,cy]=modeled[view] ?? [0,0];
      const [horizon, focal, degrees] = cameras[view] ?? [cy,lens/24,yaw];
      const frame=fireplace.image(selection);
      setOak(modeled[view]?selection:null,focal*h);
      gl.uniform2f(uniform("origin"),x,y);
      gl.uniform4f(uniform("projectionRect"),(fireplace.centre-frame.w/2)/100,selection.bottom/100,
        modeled[view] && selection.on ? frame.w/100 : 0,frame.h/100);
      gl.uniform3f(uniform("cut"),frame.left,frame.right,frame.shadow/frame.h);
      gl.uniform3f(uniform("camera"), horizon, focal, degrees * Math.PI / 180);
      gl.uniform1f(uniform("aspect"), w / h);
      setMask(mask);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (target.width !== w || target.height !== h) { target.width = w; target.height = h; }
      const ctx = target.getContext("2d");
      ctx.globalCompositeOperation = "copy";
      ctx.drawImage(surface, 0, 0);
    };
  }

  function gallery(state) {
    const studies = [];
    let draw, revision = 0, materialKey, material;
    function frame(id, img) {
      const node = document.createElement("span");
      node.className = "estudio-capas";
      node.dataset.estudio = id;
      const layer = document.createElement("canvas");
      layer.setAttribute("aria-hidden", "true");
      const furniture = document.createElement("span");
      furniture.className = "fondo-sin-pufs";
      furniture.setAttribute("aria-hidden", "true");
      node.append(img, furniture, layer);
      studies.push({id, node, layer, furniture, variants:new Map()});
      return node;
    }
    function appearance(study, layout) {
      // The hall-facing camera looks away from both seats.
      const hidden = layout === "sin" && study.id !== "distribuidor";
      const key = study.id+(hidden ? "-sin" : modeled[study.id] ? "-con" : "");
      if (!study.variants.has(key)) {
        const patch = hidden ? new Image() : null;
        if (patch) patch.src = modeled[study.id] ? galleryAsset(key+".jpg") : "images/sin-pufs/"+study.id+".webp";
        const asset = Promise.all([loadMask(key), patch?.decode()]).then(([mask]) => ({mask, patch}));
        study.variants.set(key, asset);
        asset.catch(() => study.variants.delete(key));
      }
      return study.variants.get(key);
    }
    async function update() {
      const current = ++revision;
      const floor = state.floor;
      const custom = floor.active;
      const key = custom ? JSON.stringify([floor.shape, floor.color, floor.second, floor.bond]) : "";
      if (materialKey !== key) {
        materialKey = key;
        material = custom ? SalonFinishes.tile(floor) : null;
      }
      for (const study of studies) study.node.dataset.acabado = "loading";
      await Promise.all(studies.map(async study => {
        try {
          const [{mask, patch}, tile] = await Promise.all([appearance(study, state.layout), material]);
          if (current !== revision) return;
          draw ??= renderer();
          draw(study.id, mask, tile, state.paint, study.layer, state.cinema);
          study.furniture.style.backgroundImage = patch ? 'url("' + patch.src + '")' : "";
          study.node.dataset.distribucion = state.layout;
          study.node.dataset.acabado = "ready";
          study.node.closest("figure").querySelector(".error-estudio")?.remove();
        } catch (error) {
          if (current !== revision) return;
          materialKey = undefined;
          study.node.dataset.acabado = "error";
          const caption = study.node.closest("figure").querySelector("figcaption");
          if (!caption.querySelector(".error-estudio")) {
            const note = document.createElement("small");
            note.className = "error-estudio";
            note.textContent = " · No se pudo aplicar la selección";
            caption.append(note);
          }
          console.error(error);
        }
        // Also refresh a magnification opened while the surface map was decoding.
        const enlarged = document.querySelector('#lamina[open] [data-estudio="' + study.id + '"]');
        if (enlarged) {
          enlarged.querySelector(".fondo-sin-pufs").style.backgroundImage = study.furniture.style.backgroundImage;
          enlarged.dataset.distribucion = study.node.dataset.distribucion;
          copy(study.layer, enlarged.querySelector("canvas"));
        }
      }));
    }
    function copy(from, to) {
      to.width = from.width; to.height = from.height;
      to.getContext("2d").drawImage(from, 0, 0);
    }
    function enlarge(node) {
      const clone = node.cloneNode(true);
      if (node.classList.contains("estudio-capas")) copy(node.querySelector("canvas"), clone.querySelector("canvas"));
      return clone;
    }
    return {frame, update, enlarge};
  }
  return {gallery,galleryAsset};
})();
