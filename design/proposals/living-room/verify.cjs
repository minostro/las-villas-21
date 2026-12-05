const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

async function main() {
  const entry = process.argv[2] || pathToFileURL(path.join(__dirname, "index.html")).href;
  const browser = await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try {
    const page = await browser.newPage({viewport:{width:980,height:810}});
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("response", r => { if(r.status()>=400) errors.push(r.status()+" "+r.url()); });
    const main = page.locator("#vista");
    const ready = () => page.locator("#vista[data-acabado=ready]:visible").waitFor();
    const pose = async () => new URL(await page.locator("[data-pufs=sin]").getAttribute("href"), entry).hash;
    const screenshot = async el => {
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      return el.screenshot();
    };
    await page.goto(entry);
    await ready();
    assert.equal(await page.locator("#original").evaluate(im=>im.naturalWidth),5120);
    await page.locator("#comparar").click();
    assert.match(await page.locator("#visita img").getAttribute("src"),/2962-001-umbral/);
    await page.locator("#visita img").evaluate(im=>im.decode());
    await page.locator("#comparar").click();
    await main.focus(); await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowDown");
    const before = await pose();
    await page.locator("#comparar").click(); await page.locator("#comparar").click();
    assert.equal(await pose(),before);
    await page.locator("[data-pufs=sin]").click(); await ready();
    assert.equal(await pose(),before);
    assert.match(await page.locator("#original").getAttribute("src"),/umbral-sin/);
    assert.match(await page.locator("#planta-base").getAttribute("src"),/planta-sin/);
    await page.locator("[data-camara=corredera]").click(); await ready();
    const reverse = await pose();
    assert.notEqual(before,reverse);
    await page.locator("#comparar").click();
    assert.match(await page.locator("#visita img").getAttribute("src"),/page-24-image119/);
    await page.locator("#visita img").evaluate(im=>im.decode());
    await page.locator("#comparar").click();
    const bare = await screenshot(main);
    await page.locator("[data-pufs=con]").click(); await ready();
    assert.equal(await pose(),reverse);
    assert.ok(!bare.equals(await screenshot(main)),"Switching the poufs must change the rendered room");
    await page.locator("#materiales summary").click();
    assert.equal(await page.locator("#suelo-forma option").count(),25);
    assert.equal(await page.locator("#pared-forma option").count(),26);
    await page.selectOption("#suelo-forma","cuadrado"); await page.selectOption("#suelo-color","1A"); await ready();
    const floor = await screenshot(main);
    await page.selectOption("#pared-forma","ta030"); await ready();
    const choices=await page.locator("#pared-color option").evaluateAll(opts=>opts.map(o=>o.value));
    assert.deepEqual(choices,await page.evaluate(()=>tileFormats.find(f=>f.id==="ta030").colors));
    await page.selectOption("#pared-color","7A"); await ready();
    assert.ok(!floor.equals(await screenshot(main)),"The dining wall should visibly change from the slider camera");
    assert.equal(await pose(),reverse);
    await page.locator("#planta summary").click();
    const plan=page.locator("#planta-acabada[data-acabado=ready]:visible");
    await plan.waitFor(); const planBefore=await screenshot(plan);
    await page.selectOption("#suelo-color","6B"); await ready(); await plan.waitFor();
    assert.ok(!planBefore.equals(await screenshot(plan)),"Floor choices should change the overhead plan");
    for (const [control,pano] of [["[data-pufs=sin]","corredera-sin"],["[data-camara=umbral]","umbral-sin"]]) {
      await page.locator(control).click(); await ready();
      assert.match(await page.locator("#original").getAttribute("src"),new RegExp(pano));
      assert.equal(await page.locator("#pared-color").inputValue(),"7A");
      assert.equal(await page.locator("#suelo-color").inputValue(),"6B");
    }
    await page.setViewportSize({width:390,height:844}); await page.locator("#materiales summary").click();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    await page.goto(entry+"#chimenea");
    await page.waitForURL("**/angulos.html#chimenea"); assert.equal(await page.locator("#view").inputValue(),"chimenea");
    assert.deepEqual(errors,[]);
    console.log("Verified entrance and reverse views, originals, camera pose, poufs, full TERRA catalog, visible floor and wall changes, furnished plan, mobile width and legacy gallery links.");
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
