"use strict";

const tiles = [
  { id: "T2", name: "Marfil" },
  { id: "1A", name: "Arena" },
  { id: "7A", name: "Arcilla rojiza" },
];
const paints = [
  { id: "blanco", name: "Blanco neutro", sample: "#f4f3ef" },
  { id: "calido", name: "Blanco cálido", sample: "#eaddc9" },
  { id: "bicolor", name: "Blanco y arena", sample: "linear-gradient(90deg, #f4f3ef 50%, #bda58e 50%)" },
];
const woods = [
  { id: "miel", name: "Miel actual", sample: "#ad6828" },
  { id: "claro", name: "Natural claro", sample: "#c5a27e" },
  { id: "nogal", name: "Nogal", sample: "#73513a" },
];
const menus = { wall: tiles, first: tiles, second: tiles, paint: paints, wood: woods };
const initial = { wall: "1A", first: "T2", second: "1A", paint: "blanco", wood: "miel" };
const storageKey = "villa21.kitchen-selector.v1";
const el = (id) => document.getElementById(id);

function valid(candidate) {
  return candidate && Object.entries(menus).every(([key, options]) =>
    options.some((option) => option.id === candidate[key])
  ) && candidate.first !== candidate.second;
}

let selection = { ...initial };
let pinned = null;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (valid(saved?.selection)) selection = saved.selection;
  if (valid(saved?.pinned)) pinned = saved.pinned;
} catch { /* The page also works with browser storage disabled. */ }

function picture(state) {
  return "vistas/" + [state.wall, state.first, state.second, state.paint, state.wood].join("-") + ".webp";
}

function name(key, id) {
  return menus[key].find((item) => item.id === id).name;
}

function caption(state) {
  return [`Pared ${state.wall}`, `damero ${state.first}/${state.second}`,
    name("paint", state.paint), name("wood", state.wood)].join(" · ");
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
    selection = { ...selection, [key]: option.id };
    update();
  });
  return button;
}

function showImage(image, state) {
  const path = picture(state);
  if (image.getAttribute("src") !== path) image.src = path;
  image.alt = "Vista de la cocina. " + caption(state);
}

function ref(code, color) {
  return `https://terra-tiles.com/es/${code}-${color.toLowerCase()}`;
}

function update() {
  for (const key of Object.keys(menus)) {
    for (const button of el(key).querySelectorAll("button")) {
      const value = button.dataset.value;
      button.setAttribute("aria-pressed", String(selection[key] === value));
      button.disabled = (key === "first" && selection.second === value) ||
        (key === "second" && selection.first === value);
    }
  }
  showImage(el("current-image"), selection);
  el("download").href = picture(selection);
  el("download").download = "Villa21-" + picture(selection).split("/")[1];
  el("summary-wall").textContent = selection.wall + " · " + name("wall", selection.wall);
  el("summary-floor").textContent = selection.first + " / " + selection.second;
  el("summary-cab").textContent = name("paint", selection.paint);
  el("summary-wood").textContent = name("wood", selection.wood);
  el("wall-ref").href = ref("ta030", selection.wall);
  el("floor-a-ref").href = ref("ta003", selection.first);
  el("floor-b-ref").href = ref("ta003", selection.second);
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
  try { localStorage.setItem(storageKey, JSON.stringify({ selection, pinned })); }
  catch { /* Saving is optional. */ }
}

for (const [key, choices] of Object.entries(menus)) {
  el(key).append(...choices.map((option) => swatch(key, option)));
}
el("compare").addEventListener("click", () => {
  pinned = pinned ? null : { ...selection };
  update();
});
el("swap").addEventListener("click", () => {
  selection = { ...selection, first: selection.second, second: selection.first };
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
