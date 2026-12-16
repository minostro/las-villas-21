const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const { chromium } = require("playwright");

(async () => {
  const entry = process.argv[2] || pathToFileURL(path.join(__dirname,"index.html")).href;
  const browser = await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try {
    const page = await browser.newPage({viewport:{width:1300,height:900}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("response",r=>{if(r.status()>=400) errors.push(r.url());});
    page.on("console",m=>{if(m.type()==="error") errors.push(m.text());});
    const at = key=>page.locator("#cine-"+key);
    const ready = ()=>page.locator("#cine-export:enabled:visible").waitFor({timeout:12000});
    const view = async key=>{await page.click("[data-cine-view="+key+"]");if(key!=="foto")await ready();};
    const choose = async (key,n)=>{await at(key).locator('[value="'+n+'"]').click(); await ready();};
    const pixel = (x,y)=>at("canvas").evaluate((c,[u,v])=>Array.from(c.getContext("2d").getImageData(u,v,1,1).data),[x,y]);
    const fits = async ok=>assert.equal(await at("fit").getAttribute("data-fit"),ok?"si":"no");
    const noOverflow = async ()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));

    await page.goto(entry+"#proyeccion");
    await ready();
    await noOverflow();
    assert.ok(Math.abs((await page.locator("#proyeccion").boundingBox()).y)<2);
    assert.equal(await at("base").inputValue(),"");
    assert.match(await at("image").innerText(),/177,1 cm × 99,6 cm/);
    assert.match(await at("throw").innerText(),/1,77 m a 2,30 m/);
    assert.match(await at("gap").innerText(),/12 cm libres/);
    assert.match(await at("limit").innerText(),/Si el hueco empieza en el suelo, quedan 2,4 cm/);
    // 177.1 cm centred in the bay covers x=981..1468 at the sofa camera.
    const projected=await pixel(1110,451), left=await pixel(970,451), cabinet=await pixel(1140,702);
    await at("on").uncheck();await ready();
    assert.notDeepEqual(await pixel(1110,451),projected);
    assert.deepEqual(await pixel(970,451),left);
    assert.deepEqual(await pixel(1140,702),cabinet);
    await at("on").check();await ready();
    await choose("cabinets",52);
    await fits(false);
    assert.match(await at("gap").innerText(),/2 cm/);
    await view("detalle");
    for (const n of [75,80,85,90]) await choose("sizes",n);
    assert.match(await at("limit").innerText(),/sobresale 10,1 cm/);
    await at("bottom").fill("62");
    await view("alzado");
    const provisional=await pixel(620,186);
    await at("base").fill("40");
    assert.notDeepEqual(await pixel(620,186),provisional);
    await fits(true);
    await at("base").fill("70");
    await fits(false);
    assert.match(await at("limit").innerText(),/8 cm por debajo/);
    await view("planta");
    const download=page.waitForEvent("download");
    await at("export").click();
    assert.match((await download).suggestedFilename(),/planta-90in-52cm/);
    await view("foto");
    await at("source").evaluate(img=>img.decode());
    assert.ok(await at("canvas").isHidden());
    await at("enlarge").click();
    await page.locator("#lamina[open] .cine-large img").evaluate(img=>img.decode());
    await page.click("#cerrar-lamina");
    await at("controls").locator("[type=reset]").click();
    await ready();
    await fits(true);
    assert.equal(await at("base").inputValue(),"");
    assert.equal(await at("bottom").inputValue(),"50");
    assert.deepEqual(await pixel(1110,451),projected);
    const plaster=await pixel(500,264), floor=await pixel(672,867);
    await page.click("#pintura [data-paint=walls] [data-tone=linen-white]");
    await ready();
    assert.notDeepEqual(await pixel(500,264),plaster);
    assert.deepEqual(await pixel(1140,702),cabinet);
    await page.click("#suelo .picker summary");
    await page.click("#suelo [data-shape=cuadrado]");
    await page.click("#suelo [data-slot=color] [data-color='1A']");
    await ready();
    assert.notDeepEqual(await pixel(672,867),floor);
    await page.click("[data-luz=calida]");
    await page.locator("[data-luz=calida][aria-current=page]").waitFor();
    await ready();
    const pouf = await pixel(16,869);
    await page.click("[data-pufs=sin]");
    await page.locator("[data-pufs=sin][aria-current=page]").waitFor();
    await ready();
    assert.notDeepEqual(await pixel(16,869),pouf);
    for(const key of ["sofa","detalle"]) {
      await view(key);
      for(const h of [38,52]) await choose("cabinets",h);
    }
    await page.setViewportSize({width:375,height:812});
    await page.click(".cine-entry");
    for(const key of ["planta","alzado","detalle","foto","sofa"]) {
      await view(key);
      await noOverflow();
    }
    assert.deepEqual(errors,[]);
    console.log("Verified TK705i framing, both cabinet heights, clearances, unknown baseline, photo, diagram, export, reset, shared finishes and mobile layouts.");
  } finally {await browser.close();}
})().catch(e=>{ console.error(e); process.exitCode=1; });
