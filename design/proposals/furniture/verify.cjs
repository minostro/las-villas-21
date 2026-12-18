"use strict";
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const root = process.argv[2] || "http://127.0.0.1:8731/";
const inventory = new URL("design/proposals/furniture/index.html", root).href;

async function verify(p) {
  const failures = [];
  p.on("pageerror", (e) => failures.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) failures.push(r.url());
  });
  p.setDefaultTimeout(10000);
  await p.goto(root);
  const roomLinks = await p
    .locator(".room .inventory-link")
    .evaluateAll((nodes) => nodes.map((a) => [a.closest(".room").dataset.room, a.href]));
  assert.equal(roomLinks.length, 19);
  await p.click(".tour-actions .inventory-link");
  await p.waitForSelector("[data-item=SL01]");
  const data = await p.evaluate(() => furnitureCatalog);
  assert.equal(data.items.length, 42);
  assert.equal(new Set(data.items.map((x) => x.n)).size, 37);
  assert.equal(new Set(data.items.map((x) => x.id)).size, data.items.length);
  for (const [id, link] of roomLinks) {
    assert.equal(link, inventory + "#" + id);
    await p.goto(link);
    const expected = data.rooms.find((x) => x.slug === (id === "pasillo" ? "escalera" : id));
    await p.waitForFunction((v) => document.querySelector("#rooms").value === v, expected.id);
    assert.equal(
      await p
        .locator(".room-links a")
        .first()
        .evaluate((a) => a.href),
      await p.evaluate((id) => VillaNav.roomURL(id), id),
    );
  }
  console.log("All 19 room links return to the right viewer.");
  for (const lang of ["es", "en"]) {
    await p.goto(inventory + (lang === "en" ? "?lang=en" : "") + "#all");
    await p.waitForFunction(() => document.querySelectorAll(".card").length === 42);
    assert.equal(await p.locator("html").getAttribute("lang"), lang);
    for (const width of [320, 390, 851, 1100, 1420]) {
      await p.setViewportSize({ width, height: 850 });
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), lang + " width " + width);
    }
    const broken = await p.evaluate(async () => {
      const bad = [];
      for (const a of document.querySelectorAll(".card")) {
        a.click();
        const d = document.querySelector("#detail");
        if (!d.open || !d.querySelector("h2").innerText || d.scrollWidth > d.clientWidth + 1)
          bad.push(a.dataset.item);
        d.close();
      }
      return bad;
    });
    assert.deepEqual(broken, []);
  }
  const errors = await p.evaluate(async () => {
    const errors = [];
    for (const k of Object.keys(furnitureCatalog.photos)) {
      const im = new Image();
      im.src = furnitureCatalog.photos[k].src;
      try {
        await im.decode();
      } catch {
        errors.push(im.src);
      }
    }
    return errors;
  });
  assert.deepEqual(errors, []);
  await p.goto(inventory + "?lang=en#comedor");
  await p.click("[data-item=DN01]");
  assert.match(await p.locator("#project-title").innerText(), /dining table/i);
  await p.click('[data-pic="38"]');
  await p.click("#image button");
  await p.locator("#zoom img").evaluate((im) => im.decode());
  await p.keyboard.press("Escape");
  await p.selectOption("#stage", "Selected");
  await p.fill("#notes", "test only");
  await p.fill("#measure", "178 × 82 × 75");
  await p.click("#detail .close");
  await p.click("#language");
  await p.waitForSelector("[data-item=DN01]");
  await p.selectOption("#status", "Selected");
  assert.equal(await p.locator(".card").count(), 1);
  await p.click("[data-item=DN01]");
  assert.equal(await p.locator("#notes").inputValue(), "test only");
  await p.keyboard.press("Escape");
  await p.click("[data-act=export]");
  async function download(act) {
    const [d] = await Promise.all([p.waitForEvent("download"), p.click("[data-act=" + act + "]")]);
    return await d.path();
  }
  assert.match(fs.readFileSync(await download("csv"), "utf8"), /test only/);
  const saved = await download("backup");
  await p.evaluate(() => localStorage.removeItem("villa21-furniture-v1"));
  await p.reload();
  await p.click("[data-act=export]");
  p.once("dialog", (d) => d.accept());
  await p.setInputFiles("#import", saved);
  await p.waitForFunction(() => document.querySelector("#report").innerText.includes("completada"));
  await p.keyboard.press("Escape");
  await p.click("[data-item=DN01]");
  assert.equal(await p.locator("#notes").inputValue(), "test only");
  assert.deepEqual(failures, []);
  console.log(
    "Checked bilingual cards, gallery images, source zoom, notes, measurements, filters, CSV and backup round trip.",
  );
}
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    await verify(await b.newPage());
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
