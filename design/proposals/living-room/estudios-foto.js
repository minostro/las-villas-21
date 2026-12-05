"use strict";

// Approximate rectilinear camera registration for each photographic interpretation.
// Horizon and focal length are fractions of image height. Yaw aligns the floor grid
// with the room. Camera height (1.56 m) matches the scaled living-room model.
// In the doorway views the near threshold and far wall span the model's 6.63 m
// interior depth: focal = depth / (eye * (1/farDelta - 1/nearDelta)).
const SalonPhotoStudies = (() => {
  const cameras = {
    acceso:[.387, .46, 0], comedor:[.448, 1.01, -8], diagonal:[.458, .84, -30],
    chimenea:[.42, .69, 90], sofa:[.437, .83, -90], interior:[.424, 1.04, 180],
    porche:[.498, .275, 178], distribuidor:[.48, .85, 172]
  };
  const maskFolder = "images/superficies/";
  window.salonPhotoMasks = Object.create(null);

  async function loadMask(id) {
    let source = maskFolder + id + ".webp";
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
      uniform sampler2D surfaceMap, floorTile;
      uniform vec3 walls, ceiling, camera;
      uniform vec2 metres;
      uniform float aspect;
      uniform bool tileEnabled;
      ` + SalonFinishes.tileLight + `
      void main() {
        vec3 map = texture2D(surfaceMap, uv).rgb;
        if (map.g < 0.003) { gl_FragColor = vec4(0.0); return; }
        vec3 color;
        if (map.r > 0.82) {
          color = vec3(map.b); // Fixed Neutral White door and frame.
        } else if (map.r < 0.58) {
          color = (map.r < 0.35 ? walls : ceiling) * map.b;
        } else {
          if (!tileEnabled || uv.y <= camera.x) { gl_FragColor = vec4(0.0); return; }
          vec2 floorPoint = vec2((uv.x - 0.5) * aspect, camera.y) * 1.56 / (uv.y - camera.x);
          float c = cos(camera.z), s = sin(camera.z);
          vec2 room = mat2(c, -s, s, c) * floorPoint;
          color = litClay(texture2D(floorTile, room / metres).rgb, map.b);
        }
        gl_FragColor = vec4(color * map.g, map.g);
      }`);
    const uniform = key => gl.getUniformLocation(program, key);
    const setMask = SalonFinishes.sampler(gl, program, "surfaceMap", 0, false);
    const setTile = SalonFinishes.sampler(gl, program, "floorTile", 1, true);
    let previousTile;
    return (view, mask, tile, paint, target) => {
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
      const [horizon, focal, degrees] = cameras[view];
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
      const key = hidden ? study.id + "-sin" : study.id;
      if (!study.variants.has(key)) {
        const patch = hidden ? new Image() : null;
        if (patch) patch.src = "images/sin-pufs/" + study.id + ".webp";
        const asset = Promise.all([loadMask(key), patch?.decode()]).then(([mask]) => ({mask, patch}));
        study.variants.set(key, asset);
        asset.catch(() => study.variants.delete(key));
      }
      return study.variants.get(key);
    }
    async function update() {
      const current = ++revision;
      const floor = state.floor;
      const custom = floor.active && (floor.shape !== "hexagono" || floor.color !== "2B" || Boolean(floor.second));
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
          draw(study.id, mask, tile, state.paint, study.layer);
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
  return {gallery};
})();
