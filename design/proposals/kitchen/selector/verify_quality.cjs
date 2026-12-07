// Run with Playwright and a local Chrome installation. All fixtures load offline.
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");

async function main() {
  const browser = await chromium.launch({channel: "chrome"});
  try {
    const page = await browser.newPage({deviceScaleFactor: 2});
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const pick = (menu, value) => page.locator(`#${menu} [data-value="${value}"]`).click();
    const ready = () => page.waitForFunction(() => {
      const photo = document.getElementById("current-image");
      return !photo.hasAttribute("aria-busy") && document.getElementById("download").href.startsWith("blob:");
    });
    async function checkPixels(file, width, height, box) {
      await ready();
      const bytes = await fs.readFile(path.join(__dirname,file));
      const mime = file.endsWith(".png") ? "image/png" : "image/webp";
      if (mime === "image/webp") assert.equal(bytes.toString("ascii",12,16),"VP8L",file);
      const result = await page.evaluate(async ({url,width,height,box}) => {
        const original = new Image();
        original.src = url;
        await original.decode();
        const reference = document.createElement("canvas");
        reference.width = width;
        reference.height = height;
        const context = reference.getContext("2d");
        context.imageSmoothingQuality = "high";
        context.drawImage(original,0,0,width,height);
        const live = document.getElementById("current-image");
        const actual = live.getContext("2d").getImageData(...box).data;
        const expected = context.getImageData(...box).data;
        return [live.width,live.height,actual.every((channel,i) => channel === expected[i])];
      }, {url:`data:${mime};base64,${bytes.toString("base64")}`,width,height,box});
      assert.deepEqual(result,[width,height,true],file);
    }

    await page.goto(pathToFileURL(path.join(__dirname,"index.html")).href);
    await ready();
    assert.equal(await page.locator('#backsplash [data-value="wall"][aria-pressed="true"]').count(),1);
    assert.equal(await page.getByRole("button",{name:"Zellige 1122 · 5 × 15 cm"}).count(),1);
    for (const [view,strip,other] of [
      ["coccion",[345,375],[905,195]], ["entrada",[321,270],[580,143]],
      ["frente-opuesto",null,[530,331]]
    ]) {
      await pick("camera",view); await ready();
      const sample = point => page.locator("#current-image").evaluate((c,[x,y]) =>
        Array.from(c.getContext("2d").getImageData(x*c.width/960,y*c.width/960,5,5).data),point);
      const before = strip && await sample(strip), outside = await sample(other);
      await pick("backsplash","w3s"); await ready();
      assert.deepEqual(await sample(other),outside,view+" outside backsplash");
      if (strip) assert.notDeepEqual(await sample(strip),before,view+" visible backsplash");
      assert.match(await page.locator("#download").getAttribute("download"),/w3s/);
      const terrazzo = strip && await sample(strip);
      await pick("backsplash","zellige-1122"); await ready();
      assert.deepEqual(await sample(other),outside,view+" outside zellige");
      if (strip) assert.notDeepEqual(await sample(strip),terrazzo,view+" zellige replaces terrazzo");
      assert.match(await page.locator("#download").getAttribute("download"),/salpicadero-zellige-1122/);
      await page.reload(); await ready();
      assert.equal(await page.locator('#backsplash [data-value="zellige-1122"]').getAttribute("aria-pressed"),"true");
      await pick("backsplash","wall"); await ready();
      if (strip) assert.deepEqual(await sample(strip),before,view+" restored wall");
    }
    assert.equal(await page.locator(".room-paint fieldset[data-paint] button[data-tone]").count(),4);
    const paint = (surface,tone) => page.locator('[data-paint="'+surface+'"] [data-tone="'+tone+'"]').click();
    for(const [view,wallPoint] of [["coccion",[345,375]],["entrada",[685,145]],["frente-opuesto",[825,250]]]) {
      await pick("camera",view);
      await ready();
      const sample = point => page.locator("#current-image").evaluate((c,[x,y]) =>
        Array.from(c.getContext("2d").getImageData(Math.round(x*c.width/960),Math.round(y*c.width/960),1,1).data),point);
      const ceramic=await sample(wallPoint), ceiling=await sample([650,35]);
      await paint("walls","neutral-white"); await ready();
      assert.equal(await page.locator("#pared [data-control=active]").isChecked(),false);
      const neutral=await sample(wallPoint);
      assert.notDeepEqual(neutral,ceramic,"Walls should show paint in "+view);
      assert.deepEqual(await sample([650,35]),ceiling);
      await paint("walls","linen-white"); await ready();
      const linen=await sample(wallPoint);
      assert.notDeepEqual(linen,neutral);
      await paint("ceiling","linen-white"); await ready();
      assert.notDeepEqual(await sample([650,35]),ceiling,"Ceiling should show paint in "+view);
      assert.deepEqual(await sample(wallPoint),linen);
      await page.locator("#pared [data-control=active]").check(); await ready();
      assert.deepEqual(await sample(wallPoint),ceramic);
      await page.locator("#reset").click(); await ready();
    }
    await pick("camera","coccion");
    await checkPixels("../terra-pared-y-suelo/damero-pared-1a.png",1448,1086,[30,12,1050,250]);
    await pick("wood","blanca");
    await checkPixels("../terra-pared-y-suelo/damero-pared-1a.png",2896,2172,[170,20,1100,100]);

    await pick("camera","entrada");
    await checkPixels("angulos/entrada.webp",3344,1882,[1200,40,400,120]);
    await page.getByRole("button",{name:"Ampliar la foto actual"}).click();
    await page.locator("#viewer-size").click();
    assert.deepEqual(await page.locator("#detail-photo").evaluate(c => [c.width,c.clientWidth]),[3344,3344]);
    await page.keyboard.press("Escape");

    await page.locator("#suelo .picker summary").click();
    await page.locator('#suelo [data-shape="hexagono"]').click();
    await page.locator('#suelo [data-color="8B"]').click();
    await pick("glass","transparente");
    await page.locator('#pared [data-control="trabada"]').click();
    await pick("camera","frente-opuesto");
    await checkPixels("angulos/frente-opuesto.webp",1448,1086,[30,12,1050,250]);

    await page.locator("#compare").click();
    await page.locator("#pared .picker summary").click();
    await page.locator('#pared [data-shape="ta022"]').click();
    await page.locator("#suelo .picker summary").click();
    await page.locator('#suelo [data-shape="ta033"]').click();
    await ready();
    await page.getByRole("button",{name:"Ampliar la foto fijada"}).click();
    assert(await page.locator("#photo-viewer").isVisible());
    await page.locator("#viewer-close").click();
    const exported = await page.evaluate(async () => {
      const response = await fetch(document.getElementById("download").href);
      const blob = await response.blob();
      const image = await createImageBitmap(blob);
      return [blob.type,image.width,image.height];
    });
    assert.deepEqual(exported,["image/jpeg",1448,1086]);
    assert.deepEqual(errors,[]);
    console.log("Verified native pixels, registered detail sizes, enlarged views, comparison and offline JPEG export.");
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
