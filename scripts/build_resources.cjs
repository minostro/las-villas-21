"use strict";

// Build the text-first companion to the interactive gallery. All generated
// pages live one directory below the site root and also work from disk.
const fs = require("node:fs");
const path = require("node:path");
const {resources} = require("./resources.cjs");
const output = path.resolve(process.argv[2]);
const {index, rooms} = resources(output);
const directory = path.join(output, "resources");
fs.mkdirSync(directory);

const esc = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const link = (url, label) => url && `<a href="..${esc(url)}">${esc(label)}</a>`;
const links = list => `<div class="links">${list.filter(Boolean).join(" · ")}</div>`;
const para = text => text ? `<p>${esc(text)}</p>` : "";
const kinds = {
  "video-frame":"Fotograma", "measurement-screenshot":"Medición", "site-photo":"Visita",
  inspection:"Inspección", appraisal:"Tasación", dossier:"Archivo del dossier",
};
const statusLabel = {selected:"Elección", confirmed:"Confirmado", proposal:"Propuesta", open:"Pendiente"};

function write(id, title, data, content) {
  const json = id + ".json";
  fs.writeFileSync(path.join(directory, json), JSON.stringify(data, null, 2) + "\n");
  fs.writeFileSync(path.join(directory, id + ".html"), `<!doctype html>
<html lang="es"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · Villa 21</title>
<link rel="stylesheet" href="../site/angle-index/index.css">
<link rel="alternate" type="application/json" href="${json}">
<style>
header,main{max-width:1030px}main{overflow-wrap:anywhere}
h1{font-size:clamp(34px,6vw,58px)}h2{font-size:30px;margin-top:1.1em}
h3{font-size:21px}p{max-width:78ch}li{margin:.6em 0}
article{padding:1em 0;border-bottom:1px solid var(--rule)}
article p{margin:.3em 0 .65em}.links{font-size:1rem}.links a{padding-block:.25em}
.grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:0 2em}
</style></head><body>
<header><a class="brand" href="../index.html">Villa 21</a><a class="home" href="index.html">Fichas</a><a href="${json}">JSON</a></header>
<main><h1>${esc(title)}</h1>${content}</main></body></html>
`);
}

function viewCard(view) {
  const video = view.video && `${path.basename(view.video.split("#")[0])} · ${view.seconds} s`;
  return `<article>
<div class="meta">${esc(kinds[view.kind])}${view.capture ? " · " + esc(view.capture) : ""}</div>
<h3>${link(view.image, view.name)}</h3>${para(view.note)}
${links([
  link(view.original, "Foto de origen"), link(view.video, video),
  link(view.proposal, view.proposalLabel || "Propuesta"), link(view.published, "Vista publicada"),
  link(view.study?.file, view.study?.label), link(view.furnishedPlan?.file, view.furnishedPlan?.label),
  view.page && link(index.shared.dossier + "#page=" + view.page, "Dossier · pág. " + view.page),
  link(view.dossierImage, "Lámina del dossier"),
  ...(view.relatedSheets || []).map(ref => link(ref.file, ref.label + " · pág. " + ref.page)),
])}</article>`;
}

function studyName(file) {
  if (file.includes("camas-abatibles")) return "Camas abatibles";
  if (file.includes("/studio/")) return "Diseño del dormitorio";
  if (file.includes("/selector/")) return "Selector de acabados";
  if (file.includes("/rincon/")) return "Librería y radiador";
  if (file.includes("/mesa-lateral/")) return "Mesa del porche";
  if (file.endsWith("angulos.html")) return "Ángulos del salón";
  return "Estudio de escala";
}

function details(room) {
  return `<p class="meta">${esc(room.level)} · ${room.views.length} vistas</p>
${links([link(room.viewer,"Ver estancia"), link(room.gallery,"Galería"), link(room.floor,"Planta en 3D"),
  link(room.interiors,"Interiorismo"), ...room.studies.map(file => link(file, studyName(file)))])}
${room.decisions.length ? `<h2>Decisiones y cuestiones abiertas</h2><ul>${room.decisions.map(d =>
  `<li>${link(d.source, statusLabel[d.status])} · ${esc(d.summary)}</li>`).join("")}</ul>` : ""}
<h2>Plano y medidas</h2>
${para(room.plan.note)}${para(room.plan.survey)}
${links([link(room.plan.drawing, "Plano acotado"), ...room.dossier.map(ref => link(ref.file,"Dossier · pág. " + ref.page))])}
<h2>Fotos y fotogramas</h2>${para(room.note)}
<p>Abre el título de cada vista para ver su imagen. Las propuestas y las reconstrucciones se indican por separado.</p>
${room.views.map(viewCard).join("\n")}
${room.chapters.length ? `<h2>Tramos de vídeo</h2><ul>${room.chapters.map(c =>
  `<li>${link(c.clip, c.name)} · ${esc(path.basename(c.file))} · ${c.start}–${c.end} s</li>`).join("")}</ul>` : ""}
<h2>Cámaras del modelo</h2>
<p>Las posiciones y los encuadres son aproximados. Cada enlace abre la referencia que se usó para situar la cámara.</p>
<ul>${room.modelCameras.map(c => `<li>${link(c.image,c.name)} · ${esc(c.source)}${para(c.note)}</li>`).join("")}</ul>
<h2>Propuestas de mobiliario</h2>
${room.furniture.map(zone => `<h3>${link(zone.url, zone.name)}</h3>${para(zone.brief)}${zone.sharedItem ? para("Pieza compartida · " + zone.sharedItem) : ""}
${zone.items.length ? `<ul>${zone.items.map(item => `<li><strong>${esc(item.id)} · ${esc(item.title)}</strong>${para(item.proposal)}${para(item.check)}
${links(item.photos.map((file,i) => link(file, "Foto " + (i+1))))}</li>`).join("")}</ul>` : ""}`).join("")}`;
}

const {shared} = index;
const levels = [...new Set(rooms.map(r => r.level))];
write("index", "Fichas por estancia", index, `
<p>Consulta las medidas de cada espacio, las fotos de la casa y los tramos de vídeo. Las fichas reúnen las fuentes de cada propuesta y las medidas que faltan por comprobar.</p>
${links([link(shared.plan,"Plano acotado"), link(shared.dossier,"Dossier de diseño"), link(shared.materials,"Muestras TERRA"),
  link(shared.interiors,"Interiorismo"), link(shared.interiorsPdf,"Informe ilustrado"), link(shared.furniture,"Muebles")])}
${levels.map(level => `<h2>${esc(level)}</h2><div class="grid">${index.rooms.filter(r => r.level === level).map(r =>
  `<article><h3>${link(r.html,r.name)}</h3><div class="meta">${r.views} vistas · ${r.proposals} con propuesta · ${link(r.json,"JSON")}</div></article>`).join("")}</div>`).join("\n")}
<h2>Vídeos originales</h2><ul>${index.videos.map(v => `<li>${link(v.file, path.basename(v.file))} · ${esc(v.name)}</li>`).join("")}</ul>`);
for (const room of rooms) write(room.id, room.name, {shared, ...room}, details(room));

// Never leave broken links in a checkout opened without the Pages build.
for (const [page, prefix] of [["index.html",""], ["site/angle-index/index.html","../../"]]) {
  const file = path.join(output, page);
  const html = fs.readFileSync(file, "utf8");
  const marker = "<!-- room-resources -->";
  if (!html.includes(marker)) throw Error("Missing room directory link in " + page);
  fs.writeFileSync(file, html.replace(marker,
    `<a${prefix ? "" : ' class="footer-link"'} href="${prefix}resources/index.html">Fichas por estancia</a>`)
    .replace("</head>", `<link rel="describedby" type="application/json" href="${prefix}resources/index.json">\n</head>`));
}
