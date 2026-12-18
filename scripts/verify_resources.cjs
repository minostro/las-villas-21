"use strict";

// Run from the checkout. Passing the Pages output also checks the public links
// and the boundary between the website and the archival records.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {resources, catalog, visit, studies, furniture, FloorSurvey, decisions} = require("./resources.cjs");
const root = path.resolve(__dirname, "..");
const {rooms, index} = resources();
const byId = new Map(rooms.map(r => [r.id, r]));
const views = rooms.flatMap(room => room.views);
const videoByFile = new Map(catalog.videos.map(video => [video.file, video]));
const ids = entries => new Set(entries.map(entry => entry.id));
assert.equal(byId.size, rooms.length);
assert.deepEqual(ids(rooms), new Set(Object.keys(studies.rooms)));
assert.deepEqual(ids(rooms), new Set(Object.keys(FloorSurvey.rooms)));
for (const [id, entries] of Object.entries(decisions)) {
  assert(byId.has(id), id);
  for (const entry of entries) {
    assert(["selected", "confirmed", "proposal", "open"].includes(entry.status) && entry.summary && entry.source, id);
  }
}
assert(byId.get("salon").decisions.some(d => d.status === "selected" && /TA018.*2B/.test(d.summary)));
assert(byId.get("vestibulo").decisions.some(d => d.status === "proposal" && d.summary.includes("TA018")));
assert(index.formats.some(f => f.ref === "TA018" && f.colors.includes("2B")));
for (const group of [studies.shared, ...Object.values(studies.rooms)]) {
  for (const file of Object.values(group).flat()) {
    assert(path.resolve(root,file).startsWith(root + path.sep) && fs.existsSync(path.join(root,file)),file);
  }
}
for (const photo of visit.images) {
  const matches = photo.room ? byId.get(photo.room).views : index.unassigned;
  const view = matches.find(v => v.image === photo.web_image);
  assert(view?.original?.endsWith("/" + photo.file), photo.file);
  if (photo.room) assert.equal(view.kind, photo.kind);
  else assert(!views.some(v => v.image === photo.web_image), photo.file);
}
for (const room of rooms) {
  assert(room.views.length && room.modelCameras.length && room.furniture.length, room.id);
  const images = new Set(room.views.map(view => view.image));
  for (const camera of room.modelCameras) assert(images.has(camera.image),camera.image);
  for (const view of room.views) {
    if (view.seconds !== undefined) {
      const video = videoByFile.get(view.video.split("#")[0]);
      assert(view.seconds >= 0 && view.seconds < video.duration, view.image);
    }
    if (view.detailPin) assert(room.plan.detailPinUnits && view.detailPin.length === 3);
  }
  for (const chapter of room.chapters) {
    assert(chapter.start >= 0 && chapter.start < chapter.end && chapter.end <= videoByFile.get(chapter.file).duration);
    assert(room.views.some(v => v.video?.startsWith(chapter.file+"#") &&
      v.seconds >= chapter.start && v.seconds < chapter.end), chapter.name);
  }
}
assert.equal(rooms.flatMap(r => r.chapters).length, catalog.videos.flatMap(v => v.chapters).length);
const zones = rooms.flatMap(r => r.furniture);
assert.deepEqual(ids(zones), ids(furniture.rooms));
assert.deepEqual(ids(zones.flatMap(z => z.items)), ids(furniture.items));
for (const zone of zones) {
  if (zone.sharedItem) assert(furniture.items.some(i => i.id === zone.sharedItem));
  for (const item of zone.items) assert(item.photos.length && item.productExample.preview && item.check, item.id);
}
assert.deepEqual(ids(byId.get("salon").furniture), new Set(["SL","DN"]));
assert.deepEqual(ids(byId.get("buhardilla").furniture), new Set(["AT","AW"]));
assert.equal(byId.get("pasillo").furniture[0].id, byId.get("escalera").furniture[0].id);
assert.equal(byId.get("trastero").plan.drawing, null);
assert(byId.get("trastero").modelCameras.some(c => c.reconstructed));
assert(byId.get("porche").views.some(v => v.image.endsWith("page-23-image115.jpg") && v.study && v.furnishedPlan));
assert(byId.get("cocina").views.some(v => v.image.endsWith("page-38-image178.jpg") && v.detailPin && v.proposal));
assert(byId.get("flexible").studies.some(s => s.includes("?room=flexible")));
assert(byId.get("invitados").studies.some(s => s.includes("camas-abatibles")));
for (const [number,reading] of [[33,"1,52"],[34,"2,12"]]) {
  const view = byId.get("salon").views.find(v => v.visitNumber === number);
  assert.equal(view.kind,"measurement-screenshot");
  assert.equal(view.name,visit.images.find(p => p.number === number).caption);
  assert(view.name.includes("televisor") && view.name.includes(reading));
}
console.log(`Verified ${rooms.length} rooms, ${views.length} views, ${rooms.flatMap(r => r.modelCameras).length} cameras, ${furniture.items.length} furniture records and ${visit.images.length} visit files.`);

if (process.argv[2]) {
  const output = path.resolve(process.argv[2]);
  const read = file => fs.readFileSync(path.join(output, file), "utf8");
  for (const file of ["index.html", "site/angle-index/index.html"]) {
    assert(read(file).includes('resources/index.html"') && read(file).includes('resources/index.json"'),file);
  }
  const directory = JSON.parse(read("resources/index.json"));
  assert.deepEqual(ids(directory.rooms),ids(rooms));
  let links = 0;
  for (const id of ["index", ...byId.keys()]) {
    const html = read("resources/" + id + ".html");
    const json = read("resources/" + id + ".json");
    const data = JSON.parse(json);
    assert(!/<script\b|undefined|NaN/i.test(html),id);
    assert(!/\/Users\/|source_directory|inventory\.csv|manifest\.json|archiveImage|\/offline\/|\/visit-[\d-]+\/(?!web\/)/.test(html+json),id);
    if (id !== "index") {
      assert.equal(data.views.length, byId.get(id).views.length);
      assert(!data.sources);
      for (const view of data.views) assert(html.includes(".." + view.image),view.image);
    }
    for (const [,href] of html.matchAll(/href="([^"]+)"/g)) {
      const file = decodeURIComponent(href.split(/[?#]/)[0]);
      const target = path.resolve(output, "resources", file);
      assert(target.startsWith(output + path.sep) && fs.statSync(target).isFile(), href);
      links++;
    }
  }
  console.log(`Verified ${links} static HTML links and ${rooms.length+1} public JSON documents.`);
}
