// Exercise the shipped page from file://, including saved selections from before the table switch.
const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");

async function main() {
  const browser = await chromium.launch({channel: "chrome"});
  try {
    const page = await browser.newPage();
    const url = pathToFileURL(path.join(__dirname, "index.html")).href;
    const pick = (group, value) => page.locator(`#${group} [data-value="${value}"]`).click();
    const ready = () => page.waitForFunction(() => {
      const current = document.getElementById("current-image");
      return !current.hasAttribute("aria-busy") && document.getElementById("download").href.startsWith("blob:");
    });
    const pixels = (id, box) => page.locator("#"+id).evaluate((c, [x,y,w,h]) => {
      const data = c.getContext("2d").getImageData(x*c.width,y*c.height,w,h).data;
      return Array.from(data).join(",");
    },box);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(url);
    await ready();
    await page.evaluate(() => {
      const key = "villa21.kitchen-selector.v1";
      const saved = JSON.parse(localStorage.getItem(key));
      delete saved.selection.table;
      localStorage.setItem(key,JSON.stringify(saved));
    });
    await page.reload();
    await ready();
    assert.equal(await page.locator('#table [data-value="con"]').count(), 1, "table selector missing");
    assert.equal(await page.locator('#table [data-value="con"]').getAttribute("aria-pressed"), "true");
    for (const [view,x,y] of [["coccion",.95,.99],["entrada",.58,.87],["frente-opuesto",.85,.94]]) {
      await pick("camera",view);
      await ready();
      const nearFloor = [x,y,40,40], detail = [.48,.2,40,40];
      const original = await pixels("current-image",nearFloor);
      const photoDetail = await pixels("current-image",detail);
      await page.locator("#compare").click();
      await pick("table","sin");
      await ready();
      await page.waitForFunction(() => !document.getElementById("pinned-image").hasAttribute("aria-busy"));
      assert.equal(await pixels("pinned-image",nearFloor),original);
      assert.equal(await pixels("current-image",detail),photoDetail);
      assert.match(await page.locator("#download").getAttribute("download"),/-sin-mesa\.jpg$/);
      const clearFloor = await pixels("current-image",nearFloor);
      assert.notEqual(clearFloor,original,view);
      await page.reload();
      await ready();
      assert.equal(await page.locator('#table [data-value="sin"]').getAttribute("aria-pressed"),"true");
      assert.equal(await pixels("current-image",nearFloor),clearFloor);
      await pick("squarePattern","unicolor");
      await pick("single","T1");
      await ready();
      assert.notEqual(await pixels("current-image",nearFloor),clearFloor,"the exposed floor must follow its finish");
      await page.locator("#format-picker summary").click();
      await pick("floorShape","hexagono");
      await ready();
      const hexes = await pixels("current-image",nearFloor);
      await pick("single","8B");
      await ready();
      assert.notEqual(await pixels("current-image",nearFloor),hexes,"photographed hexagon palette");
      const exported = await page.evaluate(async () => {
        const c = document.getElementById("current-image");
        const blob = await (await fetch(document.getElementById("download").href)).blob();
        const bitmap = await createImageBitmap(blob);
        return [blob.type, bitmap.width === c.width, bitmap.height === c.height];
      });
      assert.deepEqual(exported,["image/jpeg",true,true]);
      await pick("floorShape","cuadrado");
      await page.locator("#format-picker summary").click();
      await pick("squarePattern","damero");
      await page.locator("#compare").click();
      await pick("table","con");
      await ready();
      assert.equal(await pixels("current-image",nearFloor),original,view);
    }
    await pick("table","sin");
    await ready();
    await page.locator("#reset").click();
    await ready();
    assert.equal(await page.locator('#table [data-value="con"]').getAttribute("aria-pressed"),"true");
    assert.deepEqual(errors,[]);
    console.log("Verified table removal, floor finishes, native photo detail, persistence, A/B and export filenames in three views.");
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
