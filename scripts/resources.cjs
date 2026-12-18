"use strict";

// Read the same browser data as the viewers without requiring a browser or a server.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const studies = require("./study_sources.cjs");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const catalog = vm.runInNewContext(read("site/angle-index/catalog.js") + "\n;visitCatalog");
const furniture = vm.runInNewContext(read("design/proposals/furniture/catalog.js") + "\n;furnitureCatalog");
const context = vm.createContext({window: {}});
for (const file of ["rooms/fireplace.js", "plans-data.js", "floor-model/survey.js", "gallery-data.js"]) {
  vm.runInContext(read("design/proposals/house/" + file), context, {filename: file});
}
const {FloorSurvey, houseCameraGuide} = context.window;
const visitDir = "site/photos/visit-2026-12-10/";
const visit = JSON.parse(read(visitDir + "manifest.json"));
const byImage = new Map(visit.images.map(photo => [photo.web_image, photo]));
const formats = vm.runInNewContext(read("design/proposals/kitchen/selector/formas.js") + "\n;tileFormats");
const kitchen = vm.runInNewContext(read("design/proposals/kitchen/panorama/gallery.js") + "\n;kitchenGalleryPositions()");
const living = vm.runInNewContext(read("design/proposals/living-room/views.js") + '\n;livingRoomViews("")');
const videos = new Map(catalog.videos.map(video => [video.number, video]));

function sourceKind(angle, photo) {
  if (photo) return photo.kind;
  if (angle.video) return "video-frame";
  const source = angle.source || angle.image;
  if (source.startsWith("site/photos/building-survey/")) return "inspection";
  if (source.startsWith("site/photos/appraisal/")) return "appraisal";
  if (angle.page) return "dossier";
  return "site-photo";
}

// CLI paths are rooted at the checkout. For Pages, only link files already in
// the finished package. Never copy an archive original to satisfy a link.
function resources(siteRoot) {
  function link(value) {
    if (!value) return;
    const raw = value.split(/[?#]/)[0];
    const file = decodeURIComponent(raw);
    const target = path.resolve(siteRoot || root, file);
    if (!target.startsWith((siteRoot || root) + path.sep) || !fs.statSync(target, {throwIfNoEntry:false})?.isFile()) {
      throw Error("Missing resource or invalid path: " + value);
    }
    return siteRoot ? "/" + encodeURI(file) + value.slice(raw.length) : decodeURI(value);
  }

  const hasInteriors = fs.existsSync(path.join(siteRoot || root, "design/proposals/interiors/index.html"));
  const shared = {
    interiors: hasInteriors ? link("design/proposals/interiors/index.html") : undefined,
    interiorsPdf: hasInteriors ? link("design/proposals/interiors/villa-21-audit.pdf") : undefined,
    plan: link("plans/dimensioned-floor-plans.pdf"),
    planImage: link("plans/dimensioned-floor-plans.jpg"),
    dossier: link("design/dossiers/villa-21-current.pdf"),
    materials: link("design/proposals/kitchen/selector/muestras/fisicas/index.html"),
    tileFormats: link("design/proposals/kitchen/selector/formas.js"),
    paint: link("design/proposals/kitchen/selector/paint.js"),
    furniture: link("design/proposals/furniture/index.html"),
  };
  const chapters = catalog.videos.flatMap(video => video.chapters.map((chapter, i) => {
    const end = video.chapters[i+1]?.start ?? video.duration;
    return {...chapter, end, file: link(video.file), clip: link(video.file + "#t=" + chapter.start + "," + end)};
  }));

  function view(room, angle) {
    const photo = byImage.get(angle.image);
    const guide = houseCameraGuide[room.id]?.[path.basename(angle.image)];
    const salon = room.id === "salon" ? living.find(v => v.image === angle.image) : undefined;
    const cooking = room.id === "cocina" ? kitchen[path.parse(angle.image).name] : undefined;
    const reference = pair => pair && {file: link(pair[0]), label: pair[1], crop: pair[2]};
    const video = videos.get(angle.video);
    return {
      name: angle.name, kind: sourceKind(angle, photo), image: link(angle.image),
      original: link(angle.source || (!siteRoot && angle.archiveImage)),
      capture: angle.captureLabel, rotation: angle.rotation,
      visitNumber: photo?.number, width: photo?.width, height: photo?.height,
      video: video && link(video.file + "#t=" + angle.time), seconds: angle.time,
      page: angle.page, dossierImage: link(angle.dossierImage),
      note: guide?.note ?? salon?.note, approximateSightline: guide?.points,
      detailPin: angle.detailPin ?? salon?.point ?? cooking?.pin,
      relatedSheets: guide?.refs?.map(ref => ({page: ref.page, file: link(ref.file), label: ref.label})),
      study: reference(guide?.study), furnishedPlan: reference(guide?.plan),
      proposal: link(angle.proposal), proposalLabel: angle.proposalLabel,
      published: link(angle.published ?? (salon && viewerPath("living-room") + "#" + salon.id)),
    };
  }

  function project(item) {
    const ref = furniture.photos["p" + item.ref];
    return {
      id: item.id, title: item.es.title, quantity: item.qty, source: item.es.src,
      sizeCm: item.size === "—" ? null : item.size, fit: item.fit, check: item.es.check, proposal: item.es.plan,
      photos: item.loc.map(key => link(furniture.photos[key].original)),
      productExample: {title:ref.title, url:ref.url, preview:link("design/proposals/furniture/" + ref.src)},
    };
  }

  function projects(id) {
    const room = id === "pasillo" ? "escalera" : id;
    return furniture.rooms.filter(zone => (furniture.parentRooms[zone.id] || zone.slug) === room).map(zone => ({
      id: zone.id, name: zone.es.title, brief: zone.es.brief,
      url: link(viewerPath("furniture") + "#" + (id === "pasillo" ? id : zone.slug)),
      sharedItem: furniture.sharedItems[zone.id],
      items: furniture.items.filter(item => item.room === zone.id).map(project),
    }));
  }

  function viewerPath(viewer) {
    return "design/proposals/" + viewer + "/index.html";
  }

  const studio = viewerPath("studio");
  const additionalStudies = {
    invitados: [studio + "?room=invitados", studio + "?room=invitados&propuesta=camas-abatibles"],
    flexible: [studio + "?room=flexible"],
  };
  const rooms = catalog.rooms.map(room => {
    const {id, name, level} = room;
    const survey = FloorSurvey.rooms[id];
    const {model} = survey;
    const editor = {cocina:"kitchen/panorama", salon:"living-room"}[id];
    if (!/^[a-z0-9-]+$/.test(id) || id === "index") throw Error("Invalid room ID: " + id);
    const drawings = room.pages.map(page => ({page, file: link("design/dossiers/villa-21-current.pdf#page=" + page)}));
    return {
      id, name, level,
      viewer: link(editor ? viewerPath(editor) : viewerPath("house") + "#" + id),
      floor: link(viewerPath("house") + "?modelo=planta#" + (editor ? "vestibulo" : id)),
      interiors: hasInteriors ? link("design/proposals/interiors/index.html#" + id) : undefined,
      gallery: link("site/angle-index/index.html#" + id),
      plan: {
        drawing: survey.level === "cellar" ? null : shared.plan,
        schematic: Boolean(model.schematic), note: model.note, survey: survey.note,
        coordinates: survey.level === "cellar" ? "local schematic" : "1350 × 983",
        detailPinUnits: editor ? "1852 × 1348, x, y, clockwise degrees" : undefined,
        modelSource: link("design/proposals/house/floor-model/survey.js"),
      },
      dossier: drawings, note: room.note,
      studies: (additionalStudies[id] ?? studies.rooms[id]?.viewers ?? []).map(link),
      views: room.angles.map(angle => view(room, angle)),
      chapters: chapters.filter(chapter => chapter.room === id),
      modelCameras: survey.cameras.map(({name, image, source, eye, fov, pitch, note, reconstructed, at, to, positionRoom, level}) =>
        ({name, image:link(image), source, eyeMetres:eye, fovDegrees:fov, pitchDegrees:pitch, note, reconstructed, at, to, positionRoom, level})),
      furniture: projects(id),
      ...(siteRoot ? {} : {sources: studies.rooms[id]}),
    };
  });
  const index = {
    project: "Villa 21", shared, formats,
    rooms: rooms.map(({id, name, level, views, dossier, modelCameras, chapters}) => ({
      id, name, level, views:views.length, proposals:views.filter(view => view.proposal).length,
      dossierPages:dossier.map(ref => ref.page), modelCameras:modelCameras.length, chapters:chapters.length,
      ...(siteRoot ? {html:"/resources/" + id + ".html", json:"/resources/" + id + ".json"} : {}),
    })),
    videos: catalog.videos.map(({number, name, file, duration}) => ({number, name, file:link(file), duration})),
  };
  if (!siteRoot) {
    index.sources = studies.shared;
    index.unassigned = visit.images.filter(photo => !photo.room).map(photo =>
      ({name:photo.caption, original:link(visitDir + photo.file), image:link(photo.web_image)}));
  }
  return {index, rooms};
}

if (require.main === module) {
  const {index, rooms} = resources();
  const id = process.argv[2];
  const room = rooms.find(room => room.id === id);
  if (id && id !== "--all" && !room) {
    console.error("Usage: node scripts/resources.cjs [--all | " + rooms.map(r => r.id).join(" | ") + "]");
    process.exitCode = 1;
  } else {
    const result = room ? {shared:index.shared, ...room} : id ? {...index, rooms} : index;
    console.log(JSON.stringify(result, null, 2));
  }
}

module.exports = {resources, catalog, visit, furniture, studies, FloorSurvey};
