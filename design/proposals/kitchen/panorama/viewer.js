(() => {
  "use strict";

  const query = new URLSearchParams(location.search);
  const finish = query.get("acabado") === "modelo" ? "modelo" : "foto";
  const table = query.get("mesa") === "sin" ? "sin" : "con";
  const photo = finish === "foto";
  const assets = {
    modelo: { con: "cocina-360", sin: "cocina-sin-mesa" },
    foto: { con: "cocina-fotografica", sin: "cocina-fotografica-sin-mesa" }
  };
  const basename = assets[finish][table];
  const filename = basename + ".jpg";
  const original = document.getElementById("original");
  original.src = filename;
  original.alt = (photo ? "Acabado fotográfico" : "Modelo a escala") +
    " de la cocina en 360 grados " + (table === "sin" ? "sin mesa ni sillas." : "con mesa y sillas.");
  original.hidden = false;
  document.getElementById("completa").href = filename;
  const download = document.getElementById("descargar");
  download.href = filename;
  download.download = filename;
  const legacyPreview = query.get("origen") === "8321" && location.port === "8322" &&
    ["127.0.0.1", "localhost"].includes(location.hostname);
  const selector = new URL("../selector/index.html", location.href);
  if (legacyPreview) {
    selector.port = "8321";
    selector.pathname = "/";
  }
  selector.searchParams.set("mesa", table);
  document.getElementById("selector").href = selector.href;
  if (table === "sin") {
    const plan = document.getElementById("planta-mesa");
    plan.src = "planta-sin-mesa.jpg";
    plan.alt = "Vista superior de la distribución sin mesa ni sillas";
    document.getElementById("paso").textContent =
      "Sin mesa quedan aproximadamente 1,99 m entre las dos encimeras en la misma sección, según el modelo.";
  }

  const links = [...document.querySelectorAll("[data-mesa], [data-acabado]")].map(link => {
    const nextFinish = link.dataset.acabado || finish;
    const nextTable = link.dataset.mesa || table;
    if (nextFinish === finish && nextTable === table) link.setAttribute("aria-current", "page");
    const params = new URLSearchParams();
    if (nextFinish === "modelo") params.set("acabado", nextFinish);
    if (nextTable === "sin") params.set("mesa", nextTable);
    if (legacyPreview) params.set("origen", "8321");
    const search = params.toString();
    return { link, target: search ? "?" + search : "index.html" };
  });
  const directions = [...document.querySelectorAll("[data-vista]")];
  const bearings = Object.fromEntries(directions.map(button => [button.dataset.vista, Number(button.dataset.grados)]));
  const sourceSides = Object.fromEntries(directions.map(button => [
    (Number(button.dataset.grados) / 90 + 4) % 4, button.dataset.vista
  ]));
  const sources = document.getElementById("foto-visita");
  const inspection = {
    ventana: ["page-38-image179", "Ventana y fregadero", 38],
    lavado: ["page-38-image180", "Vitrina y lavado", 38],
    accesos: ["page-28-image133", "Accesos", 28],
    coccion: ["page-38-image178", "Cocción y frigorífico", 38]
  };
  const toggle = document.getElementById("alternar-original");
  const overlay = document.getElementById("foto-original");
  const siteImage = overlay.querySelector("img");
  const caption = document.getElementById("tipo-vista");
  const modeName = photo ? "Propuesta" : "Modelo a escala";
  let side;
  function showDirection() {
    const [file, description, page] = inspection[side];
    caption.textContent = (overlay.hidden ? modeName + " · 360°" : "Foto original") + " · " + description;
    if (!overlay.hidden) {
      siteImage.src = "../../../../site/photos/building-survey/" + file + ".jpg";
      siteImage.alt = description + " en la vivienda original";
      document.getElementById("foto-pie").textContent = "Inspección de la vivienda · pág. " + page;
    }
  }
  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    overlay.hidden = !overlay.hidden;
    toggle.setAttribute("aria-expanded", String(!overlay.hidden));
    toggle.textContent = overlay.hidden ? "Ver original" : (photo ? "Volver a la propuesta" : "Volver al modelo");
    document.getElementById("vista").inert = !overlay.hidden;
    document.getElementById("acciones").inert = !overlay.hidden;
    showDirection();
  });
  function updateLinks(yaw, pose) {
    const sector = ((Math.round(yaw / 90) % 4) + 4) % 4;
    const next = sourceSides[sector];
    if (side !== next) {
      side = next;
      sources.href = "escala.html#" + side;
      showDirection();
    }
    for (const { link, target } of links) link.href = target + pose;
  }
  const hash = location.hash.slice(1);
  const initialYaw = hash.startsWith("vista=") ? Number(hash.slice(6).split(",")[0]) : bearings[hash];
  updateLinks(Number.isFinite(initialYaw) ? initialYaw : 0, location.hash);

  window.villa21Panorama = {
    basename, dataKey: "cocina360Jpeg", defaultView: "ventana", bearings, updateLinks
  };
})();
