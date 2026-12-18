"use strict";

// The same material repeat is projected in metres in the sphere and the plan.
// Red and green mark only visible surfaces. Blue carries their local lighting.
const SalonFinishes = (() => {
  // Indicative sRGB chips, independent of the TERRA ceramic catalog.
  const paints = RoomPaint.tones;
  // Midpoints of the two plaster colors used by scene.py for each material.
  function paintGain(paint, original) {
    return paint ? paints.get(paint).rgb.map((v, i) => v / original[i] - 1) : [0, 0, 0];
  }
  const {tileLight, sampler, tile, screenProgram} = RoomSurfaceGL;
  const shader = tileLight + SalonOak.shader + `
    uniform sampler2D surfaceMap, floorTile, paintMap;
    uniform vec3 wallGain, ceilingGain;
    uniform bool customPaint;
    uniform vec2 floorRepeat;
    uniform vec3 eye;
    uniform sampler2D projectionArt;
    uniform vec4 projectionRect;
    uniform vec3 projectionCut;
    uniform bool planView, customFloor;
    vec3 finishedSurface(vec2 uv, vec3 base) {
      if (customPaint) {
        vec2 coverage = texture2D(paintMap, uv).rg;
        base *= 1.0 + coverage.r * wallGain + coverage.g * ceilingGain;
      }
      float longitude = (uv.x - 0.5) * 2.0 * pi;
      float latitude = (0.5 - uv.y) * pi;
      vec3 direction = vec3(sin(longitude) * cos(latitude), cos(longitude) * cos(latitude), sin(latitude));
      // Intersect the view ray with the plaster at X = -2.80 m. The paint
      // mask keeps foreground furniture and the fireplace out of the image.
      if (!planView && projectionRect.z>0. && direction.x<-.001) {
        vec2 wall = eye.yz + direction.yz*((-2.8-eye.x)/direction.x);
        vec2 pixel = (wall-projectionRect.xy)/projectionRect.zw;
        bool blocked=pixel.x>=projectionCut.x && pixel.x<=projectionCut.y && pixel.y<projectionCut.z;
        if (pixel.x>=0. && pixel.x<=1. && pixel.y>=0. && pixel.y<=1. && !blocked) {
          vec3 art=texture2D(projectionArt,vec2(pixel.x,1.-pixel.y)).rgb;
          base=mix(base,art,.87*texture2D(paintMap,uv).r);
        }
      }
      vec3 surface = texture2D(surfaceMap, uv).rgb;
      vec3 origin = eye;
      if (planView) {
        origin = vec3((uv.x - 0.5) * 7.65 / 1.16, 0.06 + (0.5 - uv.y) * 7.65, 8.0);
        direction = vec3(0., 0., -1.);
      }
      if (customFloor && surface.r > 0.01 && direction.z < -0.0001) {
        vec2 point = origin.xy + direction.xy * ((0.0037 - origin.z) / direction.z);
        vec3 tile = texture2D(floorTile, point / floorRepeat).rgb;
        // The blue channel is the rendered brightness of the original TA018 in 2B.
        // Transfer its light in linear space with a soft highlight shoulder.
        // The official 2B sample has a linear luminance of about 0.50.
        base = mix(base, litClay(tile, surface.b), surface.r);
      }
      vec4 oak=oakLayer(origin,direction);
      return oak.rgb+base*(1.-oak.a);
    }`;
  const offlineLoads = new Map(), directory = "panorama/estudio/";
  // Keep panoramas and their geometry masks on the same furniture revision.
  const asset = name => directory + name + (location.protocol==="file:" ? "" : "?v=roble");
  async function photo(stem, kind) {
    const geometry = kind === "paint" ? stem.replace(/-neutra$/, "") : stem;
    let source = asset(geometry + {image:".jpg", mask:".webp", paint:".paint.webp"}[kind]);
    if (location.protocol === "file:") {
      if (!offlineLoads.has(stem)) {
        const ready = new Promise((resolve, reject) => {
          const script = document.createElement("script"); script.src = directory + stem + ".local.js";
          script.onload = () => { script.remove(); resolve(); };
          script.onerror = () => { script.remove(); reject(Error("Falta la imagen de " + stem)); };
          document.head.append(script);
        });
        offlineLoads.set(stem, ready);
        ready.catch(() => offlineLoads.delete(stem));
      }
      await offlineLoads.get(stem);
      source = window.salonStudyMedia[stem][kind];
    }
    const image = new Image(); image.src = source; await image.decode(); return image;
  }

  function connect(gl, program, redraw, config, setPlanBase = null) {
    const uniform = name => gl.getUniformLocation(program, name);
    const setMask = sampler(gl, program, "surfaceMap", 1, false);
    const setFloor = sampler(gl, program, "floorTile", 2, true);
    const plan = Boolean(setPlanBase);
    const setPaint = !plan && sampler(gl, program, "paintMap", 3, false);
    const model=window.salonFireplace;
    const setOak=SalonOak.bind(gl,program);
    if (!plan) sampler(gl,program,"projectionArt",4,false)(model.art());
    config.project=()=>{
      const choice=config.state.cinema;
      const {w,h,shadow,left,right}=model.image(choice);
      setOak(choice,plan?1300:800);
      gl.uniform4f(uniform("projectionRect"),(model.centre-w/2)/100,choice.bottom/100,choice.on?w/100:0,h/100);
      gl.uniform3f(uniform("projectionCut"),left,right,shadow/h);
      redraw();
    };
    config.project();
    const usePaint = uniform("customPaint"), wallGain = uniform("wallGain"), ceilingGain = uniform("ceilingGain");
    let paintMask, uploadedPaintMask;
    const eye = uniform("eye");
    gl.uniform1i(uniform("planView"), plan);
    const useFloor = uniform("customFloor");
    const floorRepeat = uniform("floorRepeat");
    let stem, mask, base, version = 0;
    async function apply() {
      const current = ++version;
      const state = config.state;
      const floor = state.floor.active;
      const paint = !plan && Boolean(state.paint.walls || state.paint.ceiling);
      try {
        if (stem !== config.stem) {
          stem = config.stem;
          mask = null;
          paintMask = null;
          gl.uniform1i(usePaint, false);
          base = plan ? photo(stem, "image") : null;
          gl.uniform3fv(eye, config.eye);
          gl.uniform1i(useFloor, false);
        }
        if (floor || paint || base) {
          config.status(plan, "loading");
          if (floor) mask ??= photo(stem, "mask");
          if (paint) paintMask ??= photo(stem, "paint");
          const [coverage, f, planImage, paintImage] = await Promise.all([
            mask, floor && tile(state.floor), base, paint && paintMask
          ]);
          if (current !== version) return;
          if (planImage) { setPlanBase(planImage); base = null; }
          if (paintImage && paintImage !== uploadedPaintMask) {
            setPaint(paintImage); uploadedPaintMask = paintImage;
          }
          if (coverage) setMask(coverage);
          if (f) { setFloor(f.image); gl.uniform2fv(floorRepeat, f.metres); }
        }
        if (paint) {
          const neutral = state.light === "neutra";
          gl.uniform3fv(wallGain, paintGain(state.paint.walls, neutral ? [244, 244, 244] : [239, 233, 221]));
          gl.uniform3fv(ceilingGain, paintGain(state.paint.ceiling, neutral ? [244, 244, 244] : [249, 245, 236]));
        }
        gl.uniform1i(usePaint, paint);
        gl.uniform1i(useFloor, floor);
        redraw();
        config.status(plan, "ready");
      } catch (error) {
        if (current === version) { stem = null; config.status(plan, "error", error); }
      }
    }
    config.listen(apply); apply();
  }

  async function planView(canvas, config) {
    const gl = canvas.getContext("webgl", {alpha:false, antialias:false, depth:false});
    if (!gl) throw Error("El navegador no admite los acabados interactivos en planta.");
    const program = screenProgram(gl, 'precision highp float; varying vec2 uv; uniform sampler2D baseImage; const float pi=3.14159265359;'+shader+
      'void main(){gl_FragColor=vec4(finishedSurface(uv,texture2D(baseImage,uv).rgb),1.);}');
    const upload = sampler(gl,program,"baseImage",0,false);
    connect(gl,program,()=>{gl.drawArrays(gl.TRIANGLES,0,3);canvas.hidden=false;},config,image=>{
      canvas.width=image.width; canvas.height=image.height;
      gl.viewport(0,0,canvas.width,canvas.height); upload(image);
    });
  }
  return {shader, connect, planView, photo, asset, paints, screenProgram, sampler, tile, tileLight};
})();
