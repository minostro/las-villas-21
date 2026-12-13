// Verify the material loaded in a room against the two owners' reference images.
const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");

(async()=>{
  const base=process.argv[2]||pathToFileURL(path.resolve(__dirname,"../../../")+"/").href;
  const selector=new URL("design/proposals/kitchen/selector/",base);
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage();
    await page.goto(new URL("muestras/fisicas/index.html",selector).href);
    await page.locator(".faces img").evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
    const examples=await page.locator(".sample-grid article").evaluateAll(cards=>cards.map(card=>
      ({code:card.id,count:card.querySelectorAll(".faces img").length-1})));
    assert.deepEqual(Object.fromEntries(examples.map(e=>[e.code,e.count])),{"10B":2,"2B":2,"T2":1,"9A":1,"T3":2,"7A":2});
    await page.locator('article[id="2B"] .try').click();
    await page.locator('#suelo button[data-color="2B"][aria-pressed=true]').waitFor();
    await page.waitForFunction(()=>document.querySelector("#planta-base").hidden && !document.querySelector("#acabado-estado").textContent);
    for(const {code,count} of examples){
      const values=await page.evaluate(async code=>{
        const chip=document.querySelector('#suelo [data-color="'+code+'"] img');
        const floor=await HouseRender.material({shape:"cuadrado",color:code,bond:"vertical"});
        return {count:TerraPicker.photographed.get(code),image:chip.src,
          color:Array.from(floor.levels.at(-1).data.slice(0,3))};
      },code);
      assert.equal(values.count,count);
      assert(values.image.endsWith("/fisicas/"+code+".webp"));
      assert(values.color.every(c=>c>0 && c<255),"Empty rendered material "+code);
    }
    assert.match(await page.locator('#suelo [data-color="1A"] img').getAttribute("src"),/muestras\/1A\.webp$/);
    await page.goto(new URL("index.html",selector).href);
    await page.waitForFunction(()=>document.querySelector("#download").href.startsWith("blob:"));
    const hashes=await page.evaluate(async()=>{
      async function picture(first,wall){
        const state={...KitchenFinishes.initial,floorShape:"cuadrado",squarePattern:"unicolor",single:first,wall};
        const image=await KitchenFinishes.picture(state,"entrada");
        const bytes=await (await new Promise(resolve=>image.toBlob(resolve))).arrayBuffer();
        return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))).join(",");
      }
      return [await picture("10B","2B"),await picture("9A","2B"),await picture("9A","T3")];
    });
    assert.equal(new Set(hashes).size,3,"The floor and wall must change independently");
    console.log("Verified the ten physical samples, room links, catalogue fallback, and kitchen floor and wall finishes.");
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
