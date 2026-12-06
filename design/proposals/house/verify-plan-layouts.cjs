const assert = require("node:assert/strict");
const test = require("node:test");

global.window = {};
require("./plans-data.js");
const plans = window.housePlanData;

test("the documented patio doors sit on separate façade faces", () => {
  const patio = plans["terraza-entrada"];
  const doors = [...(patio.doors ?? [])].sort((a, b) => a[0][0] - b[0][0]);
  assert.equal(doors.length, 2, "front door and kitchen door");
  const [front, kitchen] = doors;
  assert.ok(front[0][1] > kitchen[0][1], "the main entrance projects toward the gate");
  for (const [hinge, closed] of doors) {
    assert.ok(patio.outline.some(([x, y], i) => {
      const [nextX, nextY] = patio.outline[(i + 1) % patio.outline.length];
      return y === hinge[1] && nextY === y && closed[1] === y &&
        Math.min(x, nextX) <= hinge[0] && Math.max(x, nextX) >= closed[0];
    }), "each door opens through a drawn façade face");
  }
});

test("the hall kitchen door opens from the upper jamb at its physical leaf length", () => {
  const hall = plans.vestibulo;
  const door = hall.doors.find(([hinge, closed]) => hinge[0] === 292 && Math.max(hinge[1], closed[1]) === 510);
  assert.ok(door);
  const [hinge, closed, opened] = door;
  assert.ok(hinge[1] < closed[1]);
  assert.equal(opened[1], hinge[1]);
  assert.ok(opened[0] > hinge[0]);
  const radius = ([x, y]) => Math.hypot((x - hinge[0]) * hall.sx, (y - hinge[1]) * hall.sy);
  assert.ok(Math.abs(radius(opened) - radius(closed)) < 0.01);
});

test("both glazed leaves meet in the middle and open into the living room", () => {
  const leaves = plans.vestibulo.doors.filter(([hinge]) => hinge[1] === 435)
    .sort((a, b) => a[0][0] - b[0][0]);
  assert.equal(leaves.length, 2);
  assert.deepEqual(leaves[0][1], leaves[1][1]);
  for (const [hinge, , opened] of leaves) {
    assert.equal(opened[0], hinge[0]);
    assert.ok(opened[1] < hinge[1]);
  }
});

test("guest-room passage is limited by the fixed shelf and radiator at the bed feet", () => {
  const guest = plans.invitados;
  const bed = guest.things.find(o => o.kind === "bed");
  const shelf = guest.things.find(o => o.kind === "shelf");
  const radiator = guest.things.find(o => o.kind === "radiator");
  const runner = guest.things.find(o => o.kind === "rug");
  assert.ok(shelf && radiator, "show both documented projections");
  const wallX = Math.max(...guest.outline.map(p => p[0])) * guest.sx;
  for (const piece of [radiator, shelf]) {
    assert.ok(Math.abs(piece.x * guest.sx + piece.w / 2 - wallX) < 0.01, "mounted on the wall across from the beds");
  }
  const floorWidth = wallX - (bed.x * guest.sx + bed.d / 2);
  assert.ok(floorWidth > runner.w);
  assert.ok(floorWidth - shelf.w < runner.w, "clear width at shelf height differs from the floor width");
});

test("the WC photo finish continues onto the return behind the toilet", () => {
  const wc = plans.aseo;
  const right = Math.max(...wc.outline.map(p => p[0]));
  assert.ok(wc.wall.some(([a, b]) => Math.abs(a[0]-right) <= 2 && a[0] === b[0] && Math.abs(a[1]-b[1]) > 25));
});

test("the suite radiator and its tiled wall sit to the left when entering", () => {
  const suite = plans["bano-suite"];
  const right = Math.max(...suite.outline.map(p => p[0]));
  const radiator = suite.things.find(o => o.kind === "radiator");
  assert.ok(radiator);
  assert.ok(Math.abs((right - radiator.x) * suite.sx - radiator.w / 2) < 0.01);
  assert.ok(suite.wall.some(([a, b]) => Math.abs(a[0]-right) <= 2 && a[0] === b[0] &&
    Math.min(a[1], b[1]) < radiator.y && Math.max(a[1], b[1]) > radiator.y));
});
