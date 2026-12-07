"use strict";
const {usesFloorLayer, wallBond, glassSuffix, initial, storageKey, restored, buttonGroups, cameras, mountControls, picture, caption, wallCaption, floorCaption, name, glassCaption, wallColor, isChecker, firstColor, secondColor, singleColor} = KitchenFinishes;
const el = (id) => document.getElementById(id);
let panoramaUrl = new URL(el("panorama-link").href);

// The original desktop preview serves only this folder. The house preview
// serves the whole checkout, so its room photographs are reachable as well.
if (["127.0.0.1","localhost"].includes(location.hostname) && location.port === "8321" &&
    ["/","/index.html"].includes(location.pathname)) {
  const house = new URL("/design/proposals/house/index.html",location.href);
  house.port = "8322";
  el("house-link").href = house.href;
  panoramaUrl = new URL("../kitchen/panorama/index.html", house);
  panoramaUrl.searchParams.set("origen", "8321");
}

let camera = "coccion";
let selection = { ...initial };
let pinned = null;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  selection = restored(saved?.selection) ?? selection;
  pinned = restored(saved?.pinned);
  if (Object.hasOwn(cameras, saved?.camera)) camera = saved.camera;
} catch { /* The page also works with browser storage disabled. */ }
const linkParams = new URLSearchParams(location.search);
const linkCamera = linkParams.get("vista");
if (Object.hasOwn(cameras,linkCamera)) {
  camera = linkCamera;
  const clean = new URL(location.href);
  clean.searchParams.delete("vista");
  history.replaceState(null,"",clean);
}

async function showImage(image, state, download) {
  const floor = isChecker(state) ? [...(usesFloorLayer(state) ? [state.floorShape] : []),firstColor(state),secondColor(state)] : [state.floorShape,singleColor(state)];
  const pattern = [state.wallShape === "ta030" ? "" : state.wallShape,
    wallBond(state) === "vertical" ? "" : wallBond(state)].filter(Boolean);
  const view = camera;
  const prefix = view === "coccion" ? [] : [view];
  const filename = [...prefix,...pattern,wallColor(state),...floor,state.paint,state.wood,...glassSuffix(state),
    ...(state.backsplash !== "wall" ? ["salpicadero-" + state.backsplash] : []),
    ...(!state.wallTiled ? ["paredes",state.walls] : []),
    ...(state.ceiling !== initial.ceiling ? ["techo",state.ceiling] : []), "sin-mesa"].join("-");
  if (image.dataset.request === filename) return;
  image.dataset.request = filename;
  image.setAttribute("aria-busy", "true");
  const enlarge = image.parentElement.querySelector(".enlarge");
  enlarge.disabled = true;
  if (download) {
    if (download.href.startsWith("blob:")) URL.revokeObjectURL(download.href);
    download.removeAttribute("href");
  }
  try {
    const rendered = await picture(state, view);
    if (image.dataset.request !== filename) {
      rendered.width = rendered.height = 1;
      return;
    }
    image.width = rendered.width;
    image.height = rendered.height;
    image.getContext("2d").drawImage(rendered,0,0);
    rendered.width = rendered.height = 1;
    image.setAttribute("aria-label", cameras[view] + " · " + caption(state));
    enlarge.disabled = false;
    el("error").hidden = true;
    if (download) {
      // JPEG is only for the saved file. The live photo keeps its source pixels.
      const jpeg = await new Promise(resolve => image.toBlob(resolve,"image/jpeg",.99));
      if (image.dataset.request !== filename) return;
      if (!jpeg) throw new Error("No se pudo exportar la foto");
      download.href = URL.createObjectURL(jpeg);
      download.download = "Villa21-" + filename + ".jpg";
    }
  } catch {
    if (image.dataset.request !== filename) return;
    delete image.dataset.request;
    el("error").textContent = "No se pudo abrir la vista. Comprueba que la carpeta catalogo está junto a la página.";
    el("error").hidden = false;
  } finally {
    if (!image.dataset.request || image.dataset.request === filename) image.removeAttribute("aria-busy");
  }
}

function update() {
  panoramaUrl.hash = { coccion: "coccion", entrada: "ventana", "frente-opuesto": "lavado" }[camera];
  // The folder-only preview and local HTML files have separate browser storage.
  if (panoramaUrl.origin !== location.origin || location.protocol === "file:") {
    const finishes = Object.fromEntries(Object.keys(initial).map(key=>[key,selection[key]]));
    panoramaUrl.searchParams.set("seleccion",JSON.stringify(finishes));
  }
  el("panorama-link").href = panoramaUrl.href;
  el("photos").dataset.camera = camera;
  for (const button of el("camera").querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.value === camera));
  }
  syncControls(selection);
  showImage(el("current-image"), selection, el("download"));
  el("summary-wall").textContent = wallCaption(selection);
  el("summary-floor").textContent = floorCaption(selection);
  el("summary-cab").textContent = name("paint", selection.paint);
  el("summary-glass").textContent = glassCaption(selection);
  el("summary-wood").textContent = name("wood", selection.wood);
  el("photos").classList.toggle("is-comparing", Boolean(pinned));
  el("reference").hidden = !pinned;
  el("live-badge").hidden = !pinned;
  el("live-caption").hidden = !pinned;
  el("compare").textContent = pinned ? "Cerrar comparación" : "Fijar y comparar";
  el("compare").setAttribute("aria-expanded", String(Boolean(pinned)));
  if (pinned) {
    showImage(el("pinned-image"), pinned);
    el("pinned-caption").textContent = caption(pinned);
    el("live-caption").textContent = caption(selection);
  }
  el("status").textContent = (pinned ? "Comparación abierta. Vista B. " : "") + caption(selection);
  try { localStorage.setItem(storageKey, JSON.stringify({ selection, pinned, camera })); }
  catch { /* Saving is optional. */ }
}

for (const button of el("camera").querySelectorAll("button")) {
  button.addEventListener("click", () => { camera = button.dataset.value; update(); });
}
el("compare").addEventListener("click", () => {
  pinned = pinned ? null : { ...selection };
  update();
});
el("reset").addEventListener("click", () => {
  selection = { ...initial };
  update();
});
const syncControls = mountControls(patch => { selection = {...selection, ...patch}; update(); });
const viewer = el("photo-viewer");
const detail = el("detail-photo");
for (const open of document.querySelectorAll(".enlarge")) {
  open.addEventListener("click", () => {
    const source = el(open.dataset.photo);
    detail.width = source.width;
    detail.height = source.height;
    detail.getContext("2d").drawImage(source,0,0);
    detail.setAttribute("aria-label",source.getAttribute("aria-label"));
    el("viewer-title").textContent = cameras[camera];
    viewer.classList.remove("native-size");
    el("viewer-size").setAttribute("aria-pressed","false");
    viewer.showModal();
  });
}
el("viewer-size").addEventListener("click",event => {
  const zoom = viewer.classList.toggle("native-size");
  event.currentTarget.setAttribute("aria-pressed",String(zoom));
  const scroller = el("viewer-scroll");
  scroller.scrollLeft = zoom ? (scroller.scrollWidth-scroller.clientWidth)/2 : 0;
  scroller.scrollTop = zoom ? (scroller.scrollHeight-scroller.clientHeight)/2 : 0;
});
el("viewer-close").addEventListener("click",() => viewer.close());
viewer.addEventListener("close",() => { detail.width = detail.height = 1; });
update();
