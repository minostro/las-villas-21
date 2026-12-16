"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const T = require("./vendor/three-r160.min.js");
const context = {window: {}};
function load(name) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, name), "utf8"), context);
}
load("../plans-data.js");
load("../rooms/fireplace.js");
load("./survey.js");
load("furniture.js");
const furniture = context.window.HouseFurniture;
assert.equal(typeof furniture?.build, "function", "The shared 3D furniture builder must exist");

function check(item, roomId, linen = false) {
  const group = furniture.build(T, item, {roomId, state: {layout:item.layout, toggles: {linen}}});
  const meshes = [];
  assert(group, "Unsupported furniture " + roomId + " / " + item.kind);
  group.traverse(part => { if (part.isMesh) meshes.push(part); });
  assert(meshes.length, roomId + " / " + item.label + " has geometry");
  const bounds = new T.Box3().setFromObject(group, true);
  if(item.baseHeight) assert(Math.abs(bounds.min.y-item.baseHeight)<.05,"shelf base meets the desktop");
  assert(bounds.min.y >= -.05, roomId + " / " + item.label + " penetrates floor");
  assert(bounds.max.x <= item.w / 2 + 1 && bounds.min.x >= -item.w / 2 - 1 &&
    bounds.max.z <= item.d / 2 + 1 && bounds.min.z >= -item.d / 2 - 1,
    roomId + " / " + item.label + " exceeds the plan footprint " + JSON.stringify(bounds));
  assert(meshes.every(m => m.geometry.attributes.normal && m.geometry.attributes.uv));
  return meshes;
}

let count = 0;
const failures = [];
for (const [roomId, {model:plan}] of Object.entries(context.window.FloorSurvey.rooms)) {
  for (const item of plan.things || []) {
    try {
      const meshes = check(item, roomId);
      if (item.kind === "fireplace") {
        const parts = meshes.map(m=>new T.Box3().setFromObject(m,true));
        const matches = (width, top) => parts.some(b =>
          Math.abs(b.max.x-b.min.x-width)<.05 && Math.abs(b.max.y-top)<.05);
        assert(matches(163,8.6),"hearth slab");
        assert(matches(172,116),"mantel shelf");
        assert(matches(117.5,194.15),"proposed TV above the mantel");
      }
      if (item.kind === "bed" && roomId !== "invitados") {
        const materialSet = parts => new Set(parts.map(m => m.material));
        assert.notDeepEqual(materialSet(meshes), materialSet(check(item, roomId, true)));
      }
    } catch (error) { failures.push(error.message); }
    count++;
  }
}
assert.equal(failures.length, 0, failures.join("\n"));
const kitchen = context.window.FloorSurvey.rooms.cocina.model.things;
const lower = kitchen.find(i => i.kind === "counter" && i.cutout);
const vitrine = kitchen.find(i => i.kind === "vitrine");
function finishes(item, state) {
  const group = furniture.build(T, item, {roomId:"cocina", state});
  const names = new Set();
  group.traverse(part => { if (part.isMesh) names.add(part.material.name); });
  return names;
}
assert.notDeepEqual(finishes(lower, {paint:"blanco"}), finishes(lower, {paint:"bicolor"}));
assert.notDeepEqual(finishes(lower, {paint:"blanco"}), finishes(lower, {paint:"calido"}));
assert.deepEqual(finishes(vitrine, {paint:"blanco"}), finishes(vitrine, {paint:"bicolor"}));
assert.notDeepEqual(finishes(vitrine, {glass:"esmerilado"}), finishes(vitrine, {glass:"transparente"}));
const roller = kitchen.find(i => i.kind === "roller");
assert.notDeepEqual(finishes(roller, {wood:"miel"}), finishes(roller, {wood:"blanca"}));
const counter = furniture.build(T, lower, {roomId:"cocina", state:{}});
counter.updateMatrixWorld(true);
const ray = new T.Raycaster(new T.Vector3(lower.cutout.x,150,lower.cutout.z), new T.Vector3(0,-1,0));
assert(ray.intersectObject(counter).every(hit => hit.point.y < lower.h-16), "Sink cutout must expose the full bowl");
process.stdout.write("Verified " + count + " furniture footprints, linen variants, kitchen finishes and the sink cutout.\n");
