(() => {
  "use strict";

  const query = new URLSearchParams(location.search);
  const finish = query.get("acabado") === "foto" ? "foto" : "modelo";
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
  if (photo) {
    document.getElementById("tipo-vista").textContent =
      "La misma cocina a escala, con texturas fotográficas e iluminación de la escena.";
  }

  const links = [...document.querySelectorAll("[data-mesa], [data-acabado]")].map(link => {
    const nextFinish = link.dataset.acabado || finish;
    const nextTable = link.dataset.mesa || table;
    if (nextFinish === finish && nextTable === table) link.setAttribute("aria-current", "page");
    const params = new URLSearchParams();
    if (nextFinish === "foto") params.set("acabado", nextFinish);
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
  function updateLinks(yaw, pose) {
    const sector = ((Math.round(yaw / 90) % 4) + 4) % 4;
    sources.href = "escala.html#" + sourceSides[sector];
    for (const { link, target } of links) link.href = target + pose;
  }
  const hash = location.hash.slice(1);
  const initialYaw = hash.startsWith("vista=") ? Number(hash.slice(6).split(",")[0]) : bearings[hash];
  updateLinks(Number.isFinite(initialYaw) ? initialYaw : 0, location.hash);
  document.getElementById("variantes").hidden = false;

  window.villa21Panorama = {
    basename, dataKey: "cocina360Jpeg", defaultView: "ventana", bearings, updateLinks
  };
})();
