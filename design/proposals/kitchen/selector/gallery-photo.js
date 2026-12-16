"use strict";

// The kitchen and living-room galleries keep their own room state and source evidence.
function galleryPhotoEditor({roomId, root, angles, show, getSelection, select}) {
  const masks = window.houseGalleryPaint[roomId];
  const byPath = new Map(angles.map(angle => [angle.image,angle]));
  const dialog = document.getElementById("lamina");
  const frame = document.createElement("div");
  frame.className = "foto-pintura";
  const picture = document.createElement("div");
  picture.className = "foto-pintura-imagen";
  const panel = RoomPaint.panel((surface,tone) => {
    original = false;
    select(surface,tone);
    update();
  });
  const switchView = document.createElement("button");
  switchView.type = "button";
  switchView.dataset.verOriginal = "";
  switchView.onclick = () => { original = !original; update(); };
  const status = document.createElement("p");
  status.setAttribute("role","status");
  const sidebar = document.createElement("div");
  sidebar.className = "foto-pintura-opciones";
  sidebar.append(panel.element,switchView,status);
  frame.append(picture,sidebar);
  let current, original = false, revision = 0, lastKey = "";

  function hasSurface(path) {
    const m = masks[path] ?? {};
    return Boolean(m.walls || m.ceiling || m.cladding);
  }
  async function update() {
    if (!current || !dialog.open || !frame.isConnected) return;
    const mask = masks[current.image] ?? {};
    const {paint,paintedCladding} = getSelection();
    panel.update(paint,{walls:mask.walls || mask.cladding,ceiling:mask.ceiling});
    const editable = hasSurface(current.image);
    switchView.hidden = !editable;
    switchView.textContent = original ? "Ver pintura" : "Ver original";
    const source = original || !editable;
    const key = JSON.stringify([current.image,source,source?null:paint,source?null:paintedCladding]);
    if (key === lastKey) return;
    lastKey = key;
    const ticket = ++revision;
    if (source) {
      const img = new Image();
      img.src = root+current.image;
      img.alt = current.name+" · foto original";
      picture.removeAttribute("aria-busy");
      picture.replaceChildren(img);
      status.textContent = current.captureLabel || (editable ? "Foto original" : "No hay un estudio de pintura para esta toma.");
      return;
    }
    picture.setAttribute("aria-busy","true");
    status.textContent = "Aplicando pintura…";
    try {
      const canvas = await HouseRender.paintGalleryPhoto(roomId,current.image,mask,paint,paintedCladding);
      if (ticket !== revision || !dialog.open || !frame.isConnected) return;
      canvas.dataset.pintura = "lista";
      canvas.dataset.tonoPared = paint.walls;
      canvas.setAttribute("role","img");
      canvas.setAttribute("aria-label",current.name+" · pintura sobre la foto de la visita");
      picture.replaceChildren(canvas);
      status.textContent = "";
    } catch (error) {
      if (ticket !== revision) return;
      lastKey = "";
      status.textContent = "No se pudo cargar la pintura de esta foto.";
      console.error(error);
    } finally {
      if (ticket === revision) picture.removeAttribute("aria-busy");
    }
  }
  function open(path, showOriginal = false) {
    current = byPath.get(path);
    if (!current) return;
    const url = new URL(location.href);
    url.searchParams.set("foto", path.split("/").pop().replace(/\.[^.]+$/,""));
    history.replaceState(null,"",url);
    original = showOriginal;
    lastKey = "";
    picture.replaceChildren();
    show(current.name,frame);
    update();
  }
  const thumbnails = [];
  let galleryKey = "", galleryRevision = 0;
  function attach(figure,path,captionText="Solo pintura · distribución original") {
    if (!hasSurface(path)) return;
    const caption = figure.querySelector("figcaption"), button = figure.querySelector(".miniatura");
    button.dataset.probarPintura = path;
    button.dataset.modo = "pintura";
    button.setAttribute("aria-label","Probar pintura en esta foto · "+byPath.get(path).name);
    button.onclick = () => open(path);
    const source = document.createElement("button");
    source.type = "button";
    source.className = "foto-fuente";
    source.dataset.modo = "original";
    source.textContent = "Ver original";
    source.setAttribute("aria-label","Ver foto original · "+byPath.get(path).name);
    source.onclick = () => open(path,true);
    caption.replaceChildren(document.createTextNode(captionText+" "),source);
    thumbnails.push({button,path});
  }
  async function refresh() {
    update();
    const selection = getSelection(), paint = {...selection.paint};
    const key = JSON.stringify([paint,selection.paintedCladding]);
    if (key === galleryKey) return;
    galleryKey = key;
    const ticket = ++galleryRevision;
    await Promise.all(thumbnails.map(async ({button,path}) => {
      try {
        const canvas = await HouseRender.paintGalleryPhoto(roomId,path,masks[path],paint,selection.paintedCladding);
        if (ticket !== galleryRevision) return;
        canvas.className = "foto-acabada";
        canvas.setAttribute("aria-label",byPath.get(path).name+" · pintura sobre la foto de la visita");
        canvas.setAttribute("role","img");
        button.replaceChildren(canvas);
      } catch (error) {
        if (ticket === galleryRevision) {
          galleryKey = "";
          console.error(error);
        }
      }
    }));
  }
  function openBookmark() {
    const token = new URLSearchParams(location.search).get("foto");
    const angle = angles.find(a => a.image.split("/").pop().replace(/\.[^.]+$/,"") === token);
    if (angle) open(angle.image);
  }
  dialog.addEventListener("close",()=>{
    if (dialog.open || !current) return;
    current = null;
    ++revision;
    const url = new URL(location.href);
    url.searchParams.delete("foto");
    history.replaceState(null,"",url);
  });
  return {open,refresh,attach,openBookmark,hasSurface};
}
