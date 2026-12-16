// Open each December cover from the actual tour and check its original on a phone.
const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");

(async()=>{
  const url=process.argv[2] || pathToFileURL(path.resolve(__dirname,"../../../index.html")).href;
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("response",r=>{if(r.status()>=400)errors.push(r.url());});
    await page.goto(url);
    const ids=await page.locator(".room:has(.compare-visit)").evaluateAll(cards=>cards.map(c=>c.dataset.room));
    assert.equal(ids.length,10);
    const links=[];
    for(const id of ids){
      const card=page.locator('[data-room="'+id+'"]'), control=card.locator(".compare-visit");
      const state=()=>card.evaluate(c=>({url:c.querySelector(".room-link").href,src:c.querySelector("img").src}));
      const before=await state();
      await control.click();
      const photo=await state();
      await card.locator("img").evaluate(i=>i.decode());
      assert.match(photo.src,/visit-2026-12-10/);
      assert.equal(new URL(photo.url).searchParams.get("foto"),path.parse(decodeURIComponent(new URL(photo.src).pathname)).name);
      links.push({id,...photo});
      await control.click();
      assert.deepEqual(await state(),before);
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    for(const {id,url,src} of links){
      await page.goto(url);
      const original=page.locator("dialog[open] img").first();
      await original.waitFor({timeout:15000});
      const size=await original.evaluate(async im=>{await im.decode();return [im.src,im.naturalWidth,im.naturalHeight];});
      assert.equal(size[0],src,id);
      assert.equal(Math.max(...size.slice(1)),4032,id);
      await page.keyboard.press("Escape");
      if(id==="buhardilla"){
        const view=page.locator(".gallery-angle").filter({hasText:"Escritorio de la buhardilla junto a la escalera"});
        await view.getByText("Ver esta dirección en 3D").click();
        await page.locator('#model-cameras [aria-pressed=true]').filter({hasText:"escritorio"}).waitFor();
        await page.locator("#original").click();
        await page.waitForFunction(()=>document.getElementById("caption").textContent.includes("13.51.13"));
      }
      console.log("Verified",id,size.slice(1).join(" × "));
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
