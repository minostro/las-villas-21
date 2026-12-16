const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

(async () => {
  const entry = process.argv[2] || pathToFileURL(path.join(__dirname, "index.html")).href;
  const browser = await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try {
    const page = await browser.newPage({viewport:{width:1200,height:840}});
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    const ready = () => page.waitForFunction(() => !document.querySelector("#pictures").hasAttribute("aria-busy") && document.querySelector("#download").hasAttribute("href"));
    await page.goto(entry+"#vestibulo"); await ready();
    const card = page.locator('.gallery-angle[data-source$="page-19-image95.jpg"]');
    const study = card.locator(".gallery-study canvas");
    assert.equal(await study.count(), 1, "The vestibule inspection photo must have an editable proposal");
    const dialog = page.locator(".gallery-dialog[open]");
    const preview = dialog.locator(".gallery-zoom-area canvas");
    const sample = element => element.evaluate(c => {
      const ctx=c.getContext("2d");
      return [[.88,.44],[.48,.06],[.69,.55]].map(([x,y])=>Array.from(ctx.getImageData(x*c.width,y*c.height,1,1).data));
    });
    const original=card.locator("figure").first().locator("canvas");
    const reference=await original.screenshot();
    const wardrobe=page.locator('.gallery-angle[data-source$="35s-armario.jpg"] .gallery-study canvas');
    const jamb=canvas=>canvas.evaluate(c=>{
      const ctx=c.getContext("2d");
      return [[.918,.67],[.62,.50]].map(([x,y])=>Array.from(ctx.getImageData(x*c.width,y*c.height,1,1).data));
    });
    const closetBefore=await jamb(wardrobe);
    const first = await sample(study);
    await card.locator(".gallery-study button").click();
    assert.deepEqual(await sample(preview),first);
    async function choose(surface,tone) {
      await dialog.locator('[data-paint="'+surface+'"] button[data-tone="'+tone+'"]').click(); await ready();
      const colors=await sample(preview); assert.deepEqual(colors,await sample(study)); return colors;
    }
    const walls=await choose("walls","neutral-white");
    assert.notDeepEqual(walls[0],first[0]); assert.deepEqual(walls.slice(1),first.slice(1));
    const closetAfter=await jamb(wardrobe);
    assert.notDeepEqual(closetAfter[0],closetBefore[0],"Plaster beside the wardrobe follows the wall color");
    assert.deepEqual(closetAfter[1],closetBefore[1],"The wardrobe wood keeps its photographed finish");
    const ceiling=await choose("ceiling","linen-white");
    assert.notDeepEqual(ceiling[1],walls[1]); assert.deepEqual(ceiling[0],walls[0]); assert.deepEqual(ceiling[2],walls[2]);
    await dialog.getByRole("button",{name:"Cerrar",exact:true}).click();
    assert.equal(await page.locator('#paint [data-paint="ceiling"] [data-tone="linen-white"]').getAttribute("aria-pressed"),"true");
    assert.deepEqual(await original.screenshot(),reference,"Original stays unchanged");
    await page.reload();await ready();assert.deepEqual(await sample(study),ceiling);
    await page.goto(entry+"?vista=puerta#vestibulo");await ready();
    const ceilingField=page.locator('#paint [data-paint="ceiling"]');
    assert.match(await ceilingField.locator(".photo-visibility").textContent(),/techo queda fuera/);
    await ceilingField.locator('[data-tone="neutral-white"]').click();await ready();
    assert.equal(await page.locator("#views [aria-pressed=true]").innerText(),"De frente a la puerta");
    await ceilingField.locator(".camera-hint").click();await ready();
    assert.equal(await ceilingField.locator(".photo-visibility").count(),0);
    const unclassified=await page.evaluate(()=>window.houseRooms.flatMap(room=>{
      const angles=visitCatalog.rooms.find(r=>r.id===room.id).angles;
      return angles.filter(a=>!room.views.some(v=>v.image===a.image || v.visitFrame===a.image) &&
        !Object.hasOwn(window.houseGalleryPaint[room.id]??{},a.image) &&
        !window.houseCameraGuide[room.id]?.[a.image.split("/").pop()]?.referenceOnly).map(a=>room.id+" · "+a.image);
    }));
    assert.deepEqual(unclassified,[],"Classify each new photo against the visible room surfaces");
    assert.deepEqual(errors,[]);
    console.log("Verified independent paint on the vestibule inspection photo, its enlarged preview and gallery, protected door and original, and persistence.");
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
