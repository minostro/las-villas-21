// The angle index and room selector assemble image, video and proposal URLs at runtime.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const catalog = vm.runInNewContext(read("site/angle-index/catalog.js") + "\n;visitCatalog");
const assets = new Set();

// The furniture gallery uses small previews and opens the existing originals on request.
const furniture = vm.runInNewContext(read("design/proposals/furniture/catalog.js") + "\n;furnitureCatalog");
for (const image of Object.values(furniture.photos)) {
  if (image.original) assets.add(image.original);
}

for (const video of catalog.videos) assets.add(video.file);
for (const room of catalog.rooms) {
  for (const angle of room.angles) {
    for (const file of [angle.image, angle.dossierImage, angle.source, angle.proposal, angle.published]) {
      if (file) assets.add(file);
    }
  }
}

const context = vm.createContext({ window: { houseRooms: [] } });
// Load the data scripts in the same order as the page, including its camera calibrations.
for (const file of process.argv.slice(2)) {
  vm.runInContext(read(file), context, { filename: file });
}

function collectRoomPaths(value) {
  if (typeof value === "string" && /^(?:design|site|plans|materials)\//.test(value)) {
    assets.add(value);
  } else if (value && typeof value === "object") {
    Object.values(value).forEach(collectRoomPaths);
  }
}
context.window.houseRooms.forEach(collectRoomPaths);
vm.runInContext(read("design/proposals/house/gallery-data.js"),context);
collectRoomPaths(context.window.houseCameraGuide);
for (const name of ["plans-data.js","floor-model/survey.js"]) {
  vm.runInContext(read("design/proposals/house/"+name),context);
}
for (const room of Object.values(context.window.FloorSurvey.rooms)) {
  for (const camera of room.cameras) assets.add(camera.image);
}
process.stdout.write(JSON.stringify([...assets]));
