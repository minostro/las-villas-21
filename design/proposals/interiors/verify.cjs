"use strict";
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const root = process.argv[2] || "http://127.0.0.1:8731/";

async function main() {
  const browser = await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("response", res => { if(res.status()>=400) errors.push(res.status()+" "+res.url()); });
    await page.goto(root);
    const rooms = await page.evaluate(() => visitCatalog.rooms.map(room => room.id));
    assert.equal(rooms.length,19);
    await page.locator(".design-link").click();
    await page.waitForURL("**/interiors/index.html");
    for(const lang of ["es","en"]) {
      assert.equal(await page.locator("html").getAttribute("lang"),lang);
      assert.deepEqual(await page.evaluate(ids => ids.filter(id => !document.getElementById(id)),rooms),[]);
      assert.equal(await page.locator("#tiles tbody tr").count(),12);
      assert.match(await page.locator("#tiles tr.chosen").textContent(),/TA018.*17 × 15 cm\s*2B/);
      const projects = await page.locator("[data-project]").evaluateAll(links => links.map(a => a.dataset.project).sort());
      assert.equal(projects.length,42);
      assert.deepEqual(projects,await page.evaluate(() => furnitureCatalog.items.map(i=>i.id).sort()));
      await page.locator("main img").evaluateAll(images => Promise.all(images.map(img => {
        img.loading="eager";
        return img.decode();
      })));
      for (const width of [320,390,768,860,1024,1440]) {
        await page.setViewportSize({width,height:850});
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth-innerWidth);
        assert.equal(overflow,0,lang+" overflow at "+width+"px");
      }
      for(const [id,count] of [["salon-options",4],["kitchen-options",6]]) {
        const study = page.locator("#"+id);
        const buttons = study.locator(".choices button");
        assert.equal(await buttons.count(),count);
        const seen = new Set();
        for(const button of await buttons.all()) {
          await button.click();
          assert.equal(await button.getAttribute("aria-pressed"),"true");
          assert.equal(await study.locator("[aria-pressed=true]").count(),1);
          const src = await study.locator("figure img").evaluate(async img => {await img.decode(); return img.src;});
          assert.equal(src,await button.locator("img").evaluate(img=>img.src));
          seen.add(src);
        }
        assert.equal(seen.size,count);
      }
      assert.equal(await page.evaluate(()=>localStorage.getItem("villa21.living-room.floor-model.v1")),null);
      if(lang==="es") {
        await page.locator(".chapters a[href='#salon']").click();
        await page.locator("#language").click();
        await page.waitForURL("**/interiors/index.html?lang=en#salon");
      }
      console.log(lang+" guide, room links, finishes, furniture, images, comparisons and responsive layouts passed.");
    }
    const viewer = new URL("design/proposals/living-room/index.html",root).href;
    const ready = async () => {
      await page.locator("#vista[data-acabado=ready]").waitFor();
      await page.locator("#planta-acabada[data-acabado=ready]").waitFor({state:"attached"});
    };
    const model = () => page.evaluate(() => JSON.parse(localStorage.getItem(salonPhotoRoom.modelKey)));
    await page.goto(viewer+"?pufs=sin&suelo=cuadrado&color-suelo=7A&segundo-suelo=T2&pintura-paredes=linen-white&luz=calida");
    await ready();
    const prior = await model();
    assert.equal(prior.floor.second,"T2");
    const restore = page.locator("#restore-floor");
    await restore.click();
    await ready();
    const selected = await model();
    assert.equal(selected.floor.shape,"hexagono");
    assert.equal(selected.floor.color,"2B");
    assert.equal(selected.floor.second,null);
    assert.equal(selected.floor.active,true);
    assert.deepEqual(selected,{...prior,floor:selected.floor});
    assert.ok(await restore.isHidden());
    await page.goto(viewer);
    await ready();
    assert.deepEqual(await model(),selected);
    assert.ok(await restore.isHidden());
    await page.locator(".selected-floor a").click();
    await page.waitForURL("**/interiors/index.html#salon");
    assert.deepEqual(errors,[]);
    console.log("Restoring the chosen floor preserves all other room settings across visits.");
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
