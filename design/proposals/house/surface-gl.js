"use strict";

// Native-resolution tile sampling shared by the room panoramas and their floor plans.
const RoomSurfaceGL = (() => {
  const tileLight = `
    vec3 litClay(vec3 tile, float brightness) {
      float reference = pow(brightness, 2.2);
      vec3 radiance = pow(tile, vec3(2.2)) * (reference / 0.50);
      return pow(radiance / (max(1.0 - reference, 0.0001) + radiance), vec3(1.0 / 2.2));
    }`;
  function sampler(gl, program, name, unit, repeat, format = gl.RGBA) {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
    const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, axis, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, 1, 1, 0, format, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.activeTexture(gl.TEXTURE0);
    const limit = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    return image => {
      const width = image.naturalWidth || image.width, height = image.naturalHeight || image.height;
      if (Math.max(width,height) > limit) {
        const scale = limit / Math.max(width,height);
        const smaller = document.createElement("canvas");
        smaller.width = Math.round(width * scale); smaller.height = Math.round(height * scale);
        const ctx = smaller.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(image, 0, 0, smaller.width, smaller.height);
        image = smaller;
      }
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, format, format, gl.UNSIGNED_BYTE, image);
      if (repeat) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      }
      gl.activeTexture(gl.TEXTURE0);
    };
  }

  async function tile(surface) {
    const material = await HouseRender.material(surface);
    const pixels = material.levels[0];
    const native = document.createElement("canvas");
    native.width = pixels.width; native.height = pixels.height;
    native.getContext("2d").putImageData(pixels, 0, 0);
    // WebGL 1 repeat and mipmapping require power-of-two dimensions.
    const texture = document.createElement("canvas"); texture.width = texture.height = 512;
    const ctx = texture.getContext("2d");
    // Match the photo renderer's swap of the two axes for transversal placement.
    if (material.rotate) ctx.setTransform(0, 1, 1, 0, 0, 0);
    ctx.drawImage(native, 0, 0, 512, 512);
    const metres = [material.width / 100, material.height / 100];
    return {image: texture, metres: material.rotate ? metres.reverse() : metres};
  }

  function screenProgram(gl, fragment) {
    const program = gl.createProgram();
    function attach(type, code) {
      const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s); gl.deleteShader(s);
    }
    attach(gl.VERTEX_SHADER, 'attribute vec2 p; varying vec2 uv; void main(){uv=vec2(p.x+1.0,1.0-p.y)*0.5;gl_Position=vec4(p,0.,1.);}');
    attach(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program,"p");
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
    return program;
  }

  return {tileLight, sampler, tile, screenProgram};
})();
