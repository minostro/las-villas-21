(() => {
  "use strict";

  const canvas = document.getElementById("vista");
  const original = document.getElementById("original");
  const controls = document.getElementById("acciones");
  const notice = document.getElementById("aviso");
  const zoomOutput = document.getElementById("zoom");
  const zoomIn = document.getElementById("acercar");
  const zoomOut = document.getElementById("alejar");
  const presets = [...document.querySelectorAll("[data-vista]")];
  const room = window.villa21Panorama || livingRoom();
  const degrees = Math.PI / 180;
  const zoomMin = 0.65;
  const zoomMax = 3;
  const pointers = new Map();
  let yaw = 0;
  let pitch = 0;
  let zoom = 1;

  function livingRoom() {
    const visitLink = document.getElementById("foto-visita");
    const galleryViews = ["comedor", "sofa", "interior", "chimenea"];
    const photoMode = new URLSearchParams(location.search).get("acabado") === "foto";
    const basename = photoMode ? "salon-fotografico" : "salon-360";
    const modelLink = document.getElementById("modelo");
    const photoLink = document.getElementById("fotografico");
    (photoMode ? photoLink : modelLink).setAttribute("aria-current", "page");
    if (photoMode) {
      original.src = basename + ".jpg";
      original.alt = "Propuesta anterior con televisor encima de la chimenea.";
      document.getElementById("tipo-vista").textContent = "Archivo de la propuesta con televisor, librería y butaca. La planta inferior corresponde a la nueva distribución con proyector.";
      document.getElementById("completa").href = original.src;
      const download = document.getElementById("descargar");
      download.href = original.src;
      download.download = basename + ".jpg";
    }
    return {
      basename,
      dataKey: "salon360Jpeg",
      defaultView: "ventanal",
      bearings: { ventanal: 0, sofa: 90, comedor: 180, chimenea: -90 },
      updateLinks(yaw, pose) {
        visitLink.href = "../angulos.html#" + galleryViews[Math.round((yaw + 360) / 90) % 4];
        modelLink.href = "index.html" + pose;
        photoLink.href = "?acabado=foto" + pose;
      }
    };
  }

  function showOriginal() {
    canvas.hidden = true;
    if (controls) controls.hidden = true;
    original.hidden = false;
    notice.hidden = false;
    notice.textContent = "Se muestra la panorámica completa porque la vista interactiva no está disponible.";
  }

  async function getTextureImage() {
    if (room.baseImage && location.protocol === "file:") {
      return room.baseImage();
    }
    if (location.protocol !== "file:") {
      await original.decode();
      return original;
    }

    // Browsers give local files opaque origins. A classic script can supply the same JPEG to WebGL.
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = room.basename + ".local.js";
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
    const image = new Image();
    image.src = window[room.dataKey];
    delete window[room.dataKey];
    await image.decode();
    document.getElementById("descargar").href = image.src;
    return image;
  }

  function renderer(gl, image) {
    const program = gl.createProgram();
    function attach(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER, `
      attribute vec2 position;
      varying vec2 screen;
      void main() {
        screen = position;
        gl_Position = vec4(position, 0.0, 1.0);
      }
    `);
    attach(gl.FRAGMENT_SHADER, `
      precision highp float;
      varying vec2 screen;
      uniform sampler2D panorama;
      uniform vec2 projection;
      uniform float yaw, pitch;
      const float pi = 3.14159265359;
      ${room.finishes?.shader || ""}
      void main() {
        vec3 ray = normalize(vec3(screen * projection, 1.0));
        float height = ray.y * cos(pitch) + ray.z * sin(pitch);
        float forward = ray.z * cos(pitch) - ray.y * sin(pitch);
        float u = 0.5 + (atan(ray.x, forward) + yaw) / (2.0 * pi);
        float v = 0.5 - asin(clamp(height, -1.0, 1.0)) / pi;
        vec2 uv = vec2(fract(u), v);
        gl_FragColor = texture2D(panorama, uv);
        ${room.finishes ? "gl_FragColor.rgb = finishedSurface(uv, gl_FragColor.rgb);" : ""}
      }
    `);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // The full-resolution photographic texture has a non-power-of-two width.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    function setImage(image) {
      gl.activeTexture(gl.TEXTURE0);
      let texture = image;
      const limit = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      if (image.naturalWidth > limit) {
        texture = document.createElement("canvas");
        texture.width = limit;
        texture.height = Math.round(limit * image.naturalHeight / image.naturalWidth);
        const context = texture.getContext("2d");
        context.imageSmoothingQuality = "high";
        context.drawImage(image, 0, 0, texture.width, texture.height);
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, texture);
      if (gl.getError() !== gl.NO_ERROR) throw Error("No se pudo cargar la textura del panorama.");
    }
    setImage(image);
    const projection = gl.getUniformLocation(program, "projection");
    const horizontal = gl.getUniformLocation(program, "yaw");
    const vertical = gl.getUniformLocation(program, "pitch");
    room.finishes?.connect(gl, program, () => requestAnimationFrame(draw));
    function draw() {
      if (canvas.hidden) return;
      const width = Math.max(1, Math.round(canvas.clientWidth * devicePixelRatio));
      const height = Math.max(1, Math.round(canvas.clientHeight * devicePixelRatio));
      if (width !== canvas.width || height !== canvas.height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      const aspect = width / height;
      gl.uniform2f(projection, lens(aspect) * aspect, lens(aspect));
      gl.uniform1f(horizontal, yaw * degrees);
      gl.uniform1f(vertical, pitch * degrees);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return {draw, setImage};
  }

  function lens(aspect) {
    if (room.horizontalFov) return Math.tan(room.horizontalFov * degrees / 2) / aspect / zoom;
    // Limit both vertical and horizontal angles on unusually tall or wide screens.
    return Math.min(Math.tan(35 * degrees), Math.tan(52.5 * degrees) / aspect) / zoom;
  }

  async function start() {
    const image = await getTextureImage();
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false });
    if (!gl) return showOriginal();
    canvas.addEventListener("webglcontextlost", showOriginal);
    const {draw, setImage} = renderer(gl, image);
    canvas.hidden = false;
    original.hidden = true;
    if (controls) controls.hidden = false;
    let frame = 0;
    function update() {
      pitch = Math.max(-90, Math.min(90, pitch));
      yaw = ((yaw % 360 + 540) % 360) - 180;
      zoom = Math.min(zoomMax, Math.max(zoomMin, zoom));
      const pose = "#vista=" + [yaw, pitch, zoom].map(v => Number(v.toFixed(3))).join(",");
      room.updateLinks(yaw, pose);
      if (controls) {
        zoomIn.disabled = zoom >= zoomMax;
        zoomOut.disabled = zoom <= zoomMin;
        zoomOutput.value = Math.round(100 * zoom) + " %";
        for (const button of presets) {
          const offset = (yaw - room.bearings[button.dataset.vista]) % 360;
          button.setAttribute("aria-pressed", String(Math.abs(offset) < 0.01 && Math.abs(pitch) < 0.01));
        }
      }
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); });
    }
    function look(name) {
      yaw = room.bearings[name] ?? 0;
      pitch = name === room.defaultView ? (room.initialPitch ?? 0) : 0;
      update();
    }
    function reset() { zoom = 1; look(room.defaultView); }
    function changeZoom(factor) { zoom *= factor; update(); }
    if (controls) {
      presets.forEach(button => button.addEventListener("click", () => look(button.dataset.vista)));
      document.getElementById("inicio").addEventListener("click", reset);
      zoomIn.addEventListener("click", () => changeZoom(1.25));
      zoomOut.addEventListener("click", () => changeZoom(1 / 1.25));
    }
    canvas.addEventListener("keydown", event => {
      switch (event.key) {
        case "ArrowLeft": yaw -= 8 / zoom; break;
        case "ArrowRight": yaw += 8 / zoom; break;
        case "ArrowUp": pitch += 8 / zoom; break;
        case "ArrowDown": pitch -= 8 / zoom; break;
        case "+": case "=": zoom *= 1.25; break;
        case "-": zoom /= 1.25; break;
        case "Home": reset(); break;
        default: return;
      }
      event.preventDefault();
      update();
    });
    canvas.addEventListener("wheel", event => {
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
      changeZoom(Math.exp(-event.deltaY * unit * 0.0015));
    }, { passive: false });
    canvas.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, [event.clientX, event.clientY]);
    });
    function separation() {
      const [a, b] = pointers.values();
      return Math.hypot(a[0] - b[0], a[1] - b[1]);
    }
    canvas.addEventListener("pointermove", event => {
      const prev = pointers.get(event.pointerId);
      if (!prev) return;
      const distance = pointers.size === 2 ? separation() : 0;
      pointers.set(event.pointerId, [event.clientX, event.clientY]);
      if (pointers.size === 1) {
        const aspect = canvas.clientWidth / canvas.clientHeight;
        const scale = lens(aspect);
        yaw -= (event.clientX - prev[0]) / canvas.clientWidth * 2 * Math.atan(scale * aspect) / degrees;
        pitch += (event.clientY - prev[1]) / canvas.clientHeight * 2 * Math.atan(scale) / degrees;
        update();
      } else if (pointers.size === 2 && distance > 0) {
        changeZoom(separation() / distance);
      }
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      canvas.addEventListener(type, event => pointers.delete(event.pointerId));
    }
    function followLink() {
      const name = location.hash.slice(1);
      if (/^vista=-?[\d.]+,-?[\d.]+,[\d.]+$/.test(name)) {
        const values = name.slice(6).split(",").map(Number);
        if (values.every(Number.isFinite)) {
          [yaw, pitch, zoom] = values; update(); return;
        }
      }
      look(Object.hasOwn(room.bearings, name) ? name : room.defaultView);
    }
    window.addEventListener("hashchange", followLink);
    window.addEventListener("resize", update);
    new ResizeObserver(update).observe(canvas);
    followLink();
    room.onReady?.({setImage, reset, update});
  }
  start().catch(showOriginal);
})();
