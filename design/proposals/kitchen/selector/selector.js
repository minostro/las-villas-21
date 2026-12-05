"use strict";

const solids = [
  ["2B", "Arcilla clara"], ["T2", "Marfil"], ["10B", "Crema"],
  ["9A", "Ocre"], ["7A", "Arcilla rojiza"], ["6B", "Castaño"],
  ["1A", "Arena"], ["8B", "Terracota"], ["T3", "Gris cálido"],
  ["3B", "Tierra oscura"], ["T1", "Carbón"],
].map(([id, name]) => ({ id, name }));
const flow = ["2BF", "6BF", "9AF", "7AF", "1AF", "3BF", "T1F"]
  .map(id => ({ id, name: "Flow · " + id }));
const floorTiles = [...solids, ...flow];
const paints = [
  { id: "blanco", name: "Blanco neutro", sample: "#f4f3ef" },
  { id: "calido", name: "Blanco cálido", sample: "#eaddc9" },
  { id: "bicolor", name: "Blanco y arena", sample: "linear-gradient(90deg, #f4f3ef 50%, #bda58e 50%)" },
];
const woods = [
  { id: "miel", name: "Miel actual", sample: "#ad6828" },
  { id: "claro", name: "Natural claro", sample: "#c5a27e" },
  { id: "nogal", name: "Nogal", sample: "#73513a" },
  { id: "blanca", name: "Blanco liso", sample: "#f4f4f4" },
];
const menus = { wall: floorTiles, first: floorTiles, second: floorTiles, single: floorTiles, paint: paints, wood: woods };
const formatsById = Object.fromEntries(tileFormats.map(format => [format.id, format]));
const buttonGroups = {
  glass: { esmerilado: "Esmerilado", transparente: "Transparente" },
  wallPattern: { vertical: "Vertical", horizontal: "Horizontal", trabada: "A matajunta" },
  wallShape: Object.fromEntries(tileFormats.map(format => [format.id, format.name])),
  floorShape: Object.fromEntries(tileFormats.map(format => [format.id, format.name])),
  squarePattern: { damero: "Damero", unicolor: "Unicolor" },
};
const initial = { wall: "1A", first: "T2", second: "1A", paint: "blanco", wood: "miel", glass: "esmerilado",
  wallPattern: "vertical", wallShape: "ta030", floorShape: "cuadrado", squarePattern: "damero", single: null };
const storageKey = "villa21.kitchen-selector.v1";
const el = (id) => document.getElementById(id);

function restored(candidate) {
  if (!candidate || typeof candidate !== "object") return null;
  const state = { ...initial, ...candidate };
  const supported = Object.entries(menus).every(([key, options]) =>
    options.some(option => option.id === (key === "single" ? state.single ?? state.first : state[key]))
  ) && Object.entries(buttonGroups).every(([key, options]) => Object.hasOwn(options,state[key]));
  return supported && state.first !== state.second ? state : null;
}

function floorFormat(state) { return formatsById[state.floorShape]; }
function isSquare(state) { return floorFormat(state).group === "Cuadrados"; }
function isChecker(state) { return isSquare(state) && state.squarePattern === "damero"; }
function usesFloorLayer(state) { return !["cuadrado", "hexagono"].includes(state.floorShape); }

// Preserve the user's preferred colours when moving through a format with a
// smaller palette. Only the effective colours are rendered or linked.
function availableColor(colors, preferred, exclude) {
  return [preferred, preferred?.replace(/F$/, ""), "1A", "T2", ...colors]
    .find(color => colors.includes(color) && color !== exclude);
}
function firstColor(state) { return availableColor(floorFormat(state).colors, state.first); }
function secondColor(state) { return availableColor(floorFormat(state).colors, state.second, firstColor(state)); }
function singleColor(state) { return availableColor(floorFormat(state).colors, state.single ?? state.first); }
function wallFormat(state) { return formatsById[state.wallShape]; }
function wallColor(state) { return availableColor(wallFormat(state).colors, state.wall); }
function wallBond(state) { return wallFormat(state).group === "Rectangulares" ? state.wallPattern : ""; }
function wallCaption(state) {
  const format = wallFormat(state);
  return [format.ref, buttonGroups.wallPattern[wallBond(state)] ?? format.name, wallColor(state)].join(" · ");
}
function floorCaption(state) {
  const format = floorFormat(state);
  const title = isChecker(state) ? "Damero " + firstColor(state) + "/" + secondColor(state)
    : format.name + " " + singleColor(state);
  return title + " · " + format.ref;
}

const cameras = { coccion: "Zona de cocción", entrada: "Desde la entrada", "frente-opuesto": "Frente opuesto" };
let camera = "coccion";
let selection = { ...initial };
let pinned = null;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  selection = restored(saved?.selection) ?? selection;
  pinned = restored(saved?.pinned);
  if (Object.hasOwn(cameras, saved?.camera)) camera = saved.camera;
} catch { /* The page also works with browser storage disabled. */ }

// The catalogue stores the already-encoded JPEG bytes in two reusable pieces.
// A script bundle also loads from disk when the selector is opened offline.
window.villa21Scans = Object.create(null);
const pending = new Map();
function bundle(key) {
  if (window.villa21Scans[key]) return Promise.resolve(window.villa21Scans[key]);
  if (pending.has(key)) return pending.get(key);
  const request = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    // The white finish uses larger scans. Both halves must use the same encoding.
    const revision = key.split("-")[1] === "blanca" ? "?v=2" : "";
    script.src = "catalogo/" + key + ".js" + revision;
    function done() {
      script.remove();
      pending.delete(key);
      const scans = window.villa21Scans[key];
      if (scans) resolve(scans);
      else reject(new Error("No se pudo abrir " + key));
    }
    script.onload = script.onerror = done;
    document.head.append(script);
  });
  pending.set(key, request);
  return request;
}

// New camera views use independently photographed/rendered surfaces. The
// saved WebP layers are embedded in scripts so the canvas can export offline.
async function anglePicture(state, view) {
  const layers = [["base", "base"]];
  if (state.wallShape === "ta030" && (state.wallPattern !== "trabada" || wallColor(state) !== "1A")) layers.push(["pared-"+state.wallPattern, wallColor(state)]);
  if (!usesFloorLayer(state)) {
    if (isChecker(state)) layers.push(["baldosa-a",firstColor(state)],["baldosa-b",secondColor(state)]);
    else if (state.floorShape !== "hexagono" || singleColor(state) !== "8B") layers.push([state.floorShape,singleColor(state)]);
  }
  if (state.paint !== "blanco") layers.push(["muebles",state.paint]);
  if (state.wood !== "blanca") layers.push(["madera",state.wood]);
  if (state.glass !== "transparente") layers.push(["cristal",state.glass]);

  const paths = layers.map(([group, id]) => ["angulos/"+view+"-"+group, id]);
  paths.splice(1, 0, ...extraSurfaces(state, view));
  const decoded = await Promise.all(paths.map(decodeLayer));
  const canvas = document.createElement("canvas");
  canvas.width = decoded[0].image.naturalWidth;
  canvas.height = decoded[0].image.naturalHeight;
  const context = canvas.getContext("2d");
  for (const {image,x,y} of decoded) context.drawImage(image,x,y);
  return canvas.toDataURL("image/jpeg",.94);
}

function extraSurfaces(state, view) {
  const layers = [];
  if (state.wallShape !== "ta030") {
    const key = "paredes/"+view+"-";
    const pattern = [state.wallShape,wallBond(state)].filter(Boolean).join("-");
    layers.push([key+"material",wallColor(state)], [key+"juntas",pattern]);
  }
  if (usesFloorLayer(state)) {
    const key = "suelos/"+view+"-";
    layers.push([key+"material",isChecker(state) ? firstColor(state) : singleColor(state)]);
    if (isChecker(state)) layers.push([key+state.floorShape+"-b",secondColor(state)]);
    layers.push([key+"juntas",state.floorShape]);
  }
  return layers;
}

async function decodeLayer([key,id]) {
  const choices = await bundle(key);
  const [x,y,data] = choices[id];
  const image = new Image();
  image.src = "data:image/webp;base64,"+data;
  await image.decode();
  return {image,x,y};
}

async function picture(state, view) {
  if (view !== "coccion") return anglePicture(state, view);
  const finishes = state.paint + "-" + state.wood;
  const originalWall = state.wallShape === "ta030";
  const wallKey = !originalWall || state.wallPattern === "vertical" ? "pared" : state.wallPattern;
  const upperColor = originalWall ? wallColor(state) : "1A";
  const upperKey = [finishes, wallKey, ...glassSuffix(state)].join("-");
  const checker = isChecker(state);
  const extra = usesFloorLayer(state);
  const floorKey = extra ? "T2" : checker ? firstColor(state) : state.floorShape;
  const floorColor = extra ? "1A" : checker ? secondColor(state) : singleColor(state);
  const [upper, lower] = await Promise.all([
    bundle(upperKey), bundle(finishes + "-" + floorKey),
  ]);
  if (!upper[upperColor] || !lower[floorColor]) throw new Error("Vista incompleta");
  const url = "data:image/jpeg;base64," + upper[upperColor] + lower[floorColor];
  if (!extra && originalWall) return url;
  const photo = new Image();
  photo.src = url;
  const [, ...layers] = await Promise.all([photo.decode(), ...extraSurfaces(state,view).map(decodeLayer)]);
  const canvas = document.createElement("canvas");
  canvas.width = photo.naturalWidth;
  canvas.height = photo.naturalHeight;
  const context = canvas.getContext("2d");
  context.drawImage(photo,0,0);
  context.scale(canvas.width/1448,canvas.height/1086);
  for (const {image,x,y} of layers) context.drawImage(image,x,y);
  return canvas.toDataURL("image/jpeg",.96);
}

function name(key, id) {
  return menus[key].find((item) => item.id === id).name;
}

// Keep the original bundle and export names for the original frosted finish.
function glassSuffix(state) { return state.glass === "esmerilado" ? [] : [state.glass]; }
function glassCaption(state) { return "Cristal " + state.glass; }

function caption(state) {
  return ["Pared " + wallCaption(state), floorCaption(state),
    name("paint", state.paint), glassCaption(state), name("wood", state.wood)].join(" · ");
}

function swatch(key, option) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "choice";
  button.dataset.value = option.id;
  const isTile = !option.sample;
  button.title = isTile ? `${option.id} · ${option.name}` : option.name;
  button.setAttribute("aria-label", button.title);
  const chip = document.createElement("span");
  chip.className = "chip";
  chip.setAttribute("aria-hidden", "true");
  if (isTile) chip.style.backgroundImage = `url("muestras/${option.id}.webp")`;
  else chip.style.background = option.sample;
  button.append(chip, document.createTextNode(isTile ? option.id : option.name));
  button.addEventListener("click", () => {
    if (key === "first" || key === "second") {
      selection = { ...selection, first:firstColor(selection), second:secondColor(selection) };
    }
    selection = { ...selection, [key]: option.id };
    update();
  });
  return button;
}

async function showImage(image, state, download) {
  const floor = isChecker(state) ? [...(usesFloorLayer(state) ? [state.floorShape] : []),firstColor(state),secondColor(state)] : [state.floorShape,singleColor(state)];
  const pattern = [state.wallShape === "ta030" ? "" : state.wallShape,
    wallBond(state) === "vertical" ? "" : wallBond(state)].filter(Boolean);
  const view = camera;
  const prefix = view === "coccion" ? [] : [view];
  const filename = [...prefix,...pattern,wallColor(state),...floor,state.paint,state.wood,...glassSuffix(state)].join("-");
  if (image.dataset.request === filename) return;
  image.dataset.request = filename;
  image.setAttribute("aria-busy", "true");
  if (download) download.removeAttribute("href");
  try {
    const url = await picture(state, view);
    if (image.dataset.request !== filename) return;
    image.src = url;
    image.alt = "Vista de la cocina. " + cameras[view] + " · " + caption(state);
    if (download) {
      download.href = url;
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

function ref(code, color) {
  return `https://terra-tiles.com/es/${code}-${color.toLowerCase()}`;
}

function update() {
  el("photos").dataset.camera = camera;
  for (const button of el("camera").querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.value === camera));
  }
  const format = floorFormat(selection);
  const wall = wallFormat(selection);
  const effective = {wall:wallColor(selection), first:firstColor(selection), second:secondColor(selection), single:singleColor(selection)};
  for (const key of Object.keys(menus)) {
    for (const button of el(key).querySelectorAll("button")) {
      const value = button.dataset.value;
      button.setAttribute("aria-pressed", String((effective[key] ?? selection[key]) === value));
      button.hidden = Object.hasOwn(effective,key) && !(key === "wall" ? wall : format).colors.includes(value);
      button.disabled = (key === "first" && effective.second === value) ||
        (key === "second" && effective.first === value);
    }
  }
  for (const key of Object.keys(buttonGroups)) {
    for (const button of el(key).querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(selection[key] === button.dataset.value));
    }
  }
  for (const key of Object.keys(effective)) {
    el(key).querySelector(".swatch-label").hidden = !(key === "wall" ? wall : format).colors.some(code => code.endsWith("F"));
  }
  const product = format.ref.toLowerCase();
  el("wall-pattern-options").hidden = !wallBond(selection);
  el("wall-format-name").textContent = wall.name + " · " + wall.size;
  el("wall-format-icon").src = "formas/" + wall.ref + ".svg";
  el("wall-size").textContent = wall.colors.length + " colores TERRA" +
    (effective.wall === selection.wall ? "" : " · " + selection.wall + " sin ficha, se muestra " + effective.wall);
  el("square-options").hidden = !isSquare(selection);
  el("checker-controls").hidden = !isChecker(selection);
  el("single-controls").hidden = isChecker(selection);
  el("floor-product").textContent = format.ref;
  el("format-name").textContent = format.name + " · " + format.size;
  el("format-icon").src = "formas/" + format.ref + ".svg";
  if (wall.ref === "TA023") el("wall-size").append(" · Despiece orientativo");
  const floorFallback = isChecker(selection)
    ? effective.first !== selection.first || effective.second !== selection.second
    : effective.single !== (selection.single ?? selection.first);
  el("floor-size").textContent = format.colors.length + " colores TERRA" +
    (floorFallback ? " · Combinación disponible " + (isChecker(selection) ? effective.first+"/"+effective.second : effective.single) : "");
  if (format.ref === "TA023") el("floor-size").append(" · Despiece orientativo");
  el("single-ref").href = ref(product, effective.single);
  showImage(el("current-image"), selection, el("download"));
  el("active-a").textContent = "Baldosa A · " + effective.first;
  el("active-b").textContent = "Baldosa B · " + effective.second;
  el("summary-wall").textContent = wallCaption(selection);
  el("summary-floor").textContent = floorCaption(selection);
  el("summary-cab").textContent = name("paint", selection.paint);
  el("summary-glass").textContent = glassCaption(selection);
  el("summary-wood").textContent = name("wood", selection.wood);
  el("wall-ref").href = ref(wall.ref.toLowerCase(), effective.wall);
  el("wall-ref").textContent = wall.ref + " ↗";
  el("floor-a-ref").href = ref(product, effective.first);
  el("floor-b-ref").href = ref(product, effective.second);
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

for (const [key, choices] of Object.entries(menus)) {
  for (const option of choices) {
    if (option === flow[0]) {
      const heading = document.createElement("span");
      heading.className = "swatch-label";
      heading.textContent = "Flow · Veteados";
      el(key).append(heading);
    }
    el(key).append(swatch(key, option));
  }
}
function buildFormatPicker(id) {
  for (const group of new Set(tileFormats.map(format => format.group))) {
    const family = document.createElement("div");
    family.className = "format-family";
    const heading = document.createElement("h3");
    heading.textContent = group;
    family.append(heading);
    for (const format of tileFormats.filter(item => item.group === group)) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.value = format.id;
      button.title = [format.ref,format.name,format.size].join(" · ");
      button.setAttribute("aria-label", button.title);
      const icon = document.createElement("img");
      icon.src = "formas/"+format.ref+".svg";
      icon.alt = "";
      const size = document.createElement("small");
      size.textContent = format.size;
      button.append(icon, document.createTextNode(format.name), size);
      family.append(button);
    }
    el(id).append(family);
  }
}
buildFormatPicker("floorShape");
buildFormatPicker("wallShape");
for (const key of Object.keys(buttonGroups)) {
  for (const button of el(key).querySelectorAll("button")) {
    button.addEventListener("click", () => {
      selection = { ...selection, [key]: button.dataset.value };
      update();
    });
  }
}
for (const button of el("camera").querySelectorAll("button")) {
  button.addEventListener("click", () => { camera = button.dataset.value; update(); });
}
function editChecker(which) {
  for (const id of ["a", "b"]) {
    el("edit-"+id).hidden = id !== which;
    el("active-"+id).setAttribute("aria-pressed", String(id === which));
  }
}
el("active-a").addEventListener("click", () => editChecker("a"));
el("active-b").addEventListener("click", () => editChecker("b"));
el("compare").addEventListener("click", () => {
  pinned = pinned ? null : { ...selection };
  update();
});
el("swap").addEventListener("click", () => {
  selection = { ...selection, first: secondColor(selection), second: firstColor(selection) };
  update();
});
el("reset").addEventListener("click", () => {
  selection = { ...initial };
  update();
});
for (const id of ["current-image", "pinned-image"]) {
  el(id).addEventListener("error", () => {
    el("error").textContent = "No se pudo cargar esta imagen. Vuelve a abrir la página desde la carpeta del selector.";
    el("error").hidden = false;
  });
  el(id).addEventListener("load", () => {
    const visibleImages = pinned ? [el("pinned-image"), el("current-image")] : [el("current-image")];
    if (visibleImages.every(img => img.complete && img.naturalWidth)) el("error").hidden = true;
  });
}
update();
