"use strict";

// The same material repeat is projected in metres in the sphere and the plan.
// Red and green mark only visible surfaces. Blue carries their local lighting.
const SalonFinishes = (() => {
  const shader = `
    uniform sampler2D surfaceMap, floorTile, wallTile;
    uniform vec2 floorRepeat, wallRepeat;
    uniform vec3 eye;
    uniform bool planView, customFloor, customWall;
    vec3 finishedSurface(vec2 uv, vec3 base) {
      if (!customFloor && !customWall) return base;
      vec3 surface = texture2D(surfaceMap, uv).rgb;
      float longitude = (uv.x - 0.5) * 2.0 * pi;
      float latitude = (0.5 - uv.y) * pi;
      vec3 direction = vec3(sin(longitude) * cos(latitude), cos(longitude) * cos(latitude), sin(latitude));
      vec3 origin = eye;
      if (planView) {
        origin = vec3((uv.x - 0.5) * 7.65 / 1.16, 0.06 + (0.5 - uv.y) * 7.65, 8.0);
        direction = vec3(0., 0., -1.);
      }
      if (customFloor && surface.r > 0.01 && direction.z < -0.0001) {
        vec2 point = origin.xy + direction.xy * ((0.0037 - origin.z) / direction.z);
        vec3 tile = texture2D(floorTile, point / floorRepeat).rgb;
        base = mix(base, tile * clamp(surface.b / 0.67, 0.15, 1.35), surface.r);
      }
      if (customWall && surface.g > 0.01 && direction.y < -0.0001 && !planView) {
        vec2 point = origin.xz + direction.xz * ((-3.315 - origin.y) / direction.y);
        vec3 tile = texture2D(wallTile, point / wallRepeat).rgb;
        base = mix(base, tile * clamp(surface.b / 0.84, 0.15, 1.25), surface.g);
      }
      return base;
    }`;
  const offlineLoads = new Map(), directory = "panorama/estudio/";
  async function photo(stem, kind) {
    let source = directory + stem + (kind === "image" ? ".jpg" : ".webp");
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

  function sampler(gl, program, name, unit, repeat) {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
    const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, axis, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.activeTexture(gl.TEXTURE0);
    return image => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      if (repeat) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      }
      gl.activeTexture(gl.TEXTURE0);
    };
  }

  async function tile(shape, color) {
    const material = await HouseRender.material({shape, color, bond: "recta"});
    const pixels = material.levels[0];
    const native = document.createElement("canvas");
    native.width = pixels.width; native.height = pixels.height;
    native.getContext("2d").putImageData(pixels, 0, 0);
    // WebGL 1 repeat and mipmapping require power-of-two dimensions.
    const texture = document.createElement("canvas"); texture.width = texture.height = 512;
    texture.getContext("2d").drawImage(native, 0, 0, 512, 512);
    return {image: texture, metres: [material.width / 100, material.height / 100]};
  }

  function connect(gl, program, redraw, config, plan = false) {
    const uniform = name => gl.getUniformLocation(program, name);
    const setMask = sampler(gl, program, "surfaceMap", 1, false);
    const setFloor = sampler(gl, program, "floorTile", 2, true);
    const setWall = sampler(gl, program, "wallTile", 3, true);
    gl.uniform3fv(uniform("eye"), config.eye);
    gl.uniform1i(uniform("planView"), plan);
    const useFloor = uniform("customFloor"), useWall = uniform("customWall");
    const floorRepeat = uniform("floorRepeat"), wallRepeat = uniform("wallRepeat");
    let mask, version = 0;
    async function apply() {
      const current = ++version;
      const state = config.state;
      const floor = state.floor !== "hexagono" || state.floorColor !== "2B";
      const wall = !plan && state.wall !== "estuco";
      try {
        if (floor || wall) {
          config.status(plan, "loading");
          mask ??= photo(config.stem, "mask").then(setMask).catch(error => { mask = null; throw error; });
          const [, f, w] = await Promise.all([mask, floor && tile(state.floor, state.floorColor), wall && tile(state.wall, state.wallColor)]);
          if (current !== version) return;
          if (f) { setFloor(f.image); gl.uniform2fv(floorRepeat, f.metres); }
          if (w) { setWall(w.image); gl.uniform2fv(wallRepeat, w.metres); }
        }
        gl.uniform1i(useFloor, floor); gl.uniform1i(useWall, wall);
        redraw();
        config.status(plan, "ready");
      } catch (error) {
        if (current === version) config.status(plan, "error", error);
      }
    }
    config.listen(apply); apply();
  }

  async function planView(canvas, config) {
    const gl = canvas.getContext("webgl", {alpha:false, antialias:false, depth:false});
    if (!gl) throw Error("El navegador no admite los acabados interactivos en planta.");
    const program = gl.createProgram();
    function attach(type, code) {
      const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s); gl.deleteShader(s);
    }
    attach(gl.VERTEX_SHADER, 'attribute vec2 p; varying vec2 uv; void main(){uv=vec2(p.x+1.0,1.0-p.y)*0.5;gl_Position=vec4(p,0.,1.);}');
    attach(gl.FRAGMENT_SHADER, 'precision highp float; varying vec2 uv; uniform sampler2D baseImage; const float pi=3.14159265359;'+shader+
      'void main(){gl_FragColor=vec4(finishedSurface(uv,texture2D(baseImage,uv).rgb),1.);}');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program,"p");
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
    const base = await photo(config.stem,"image"); canvas.width=base.width; canvas.height=base.height;
    gl.viewport(0,0,canvas.width,canvas.height); sampler(gl,program,"baseImage",0,false)(base);
    connect(gl,program,()=>{gl.drawArrays(gl.TRIANGLES,0,3);canvas.hidden=false;},config,true);
  }
  return {shader, connect, planView, photo};
})();
