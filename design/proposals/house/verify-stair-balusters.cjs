// Exercise the three metal finishes against the same staircase and camera.
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const path=require("node:path");
const {chromium}=require("playwright");

(async()=>{
  const url=process.argv[2]||pathToFileURL(path.join(__dirname,"index.html")).href;
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:1320,height:900}});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    const ready=async()=>{
      await page.waitForFunction(()=>document.querySelector("#pictures")?.getAttribute("aria-busy")===null
        && document.querySelector("#download")?.hasAttribute("href"));
      assert(await page.locator("#error").isHidden());
    };
    const metal=page.locator("#baluster-choices");
    const selected=group=>page.locator(group+" [aria-pressed=true]").innerText();
    const pick=async(group,name)=>{
      await group.getByRole("button",{name,exact:true}).click();
      await ready();
    };
    await page.goto(url+"?madera=haya&tabica=linen-white&vista=escalera-tramo#escalera");await ready();
    assert.equal(await selected("#baluster-choices"),"Negro mate");
    assert(await page.locator("#floor-model").isHidden());
    const swatches=selector=>page.locator(selector+" [data-tone]").evaluateAll(buttons=>buttons.map(b=>[b.value,b.style.getPropertyValue("--paint-color")]));
    assert.deepEqual((await swatches("#baluster-choices")).slice(1),await swatches("#riser-choices"));
    assert.deepEqual(await swatches("#riser-choices"),await swatches("#paint [data-paint=walls]"));

    for(const name of ["Negro mate","Neutral White","Linen White"]){
      await pick(metal,name);
      assert(await page.locator("#floor-model").isVisible());
      assert(await page.locator("#save-model").isEnabled());
      assert.equal(await selected("#model-cameras"),"Detalle de la barandilla");
      assert.equal(await selected("#stair-choices"),"Haya");
      assert.equal(await selected("#riser-choices"),"Linen White");
      assert.equal(await selected("#baluster-choices"),name);
      assert.match(await page.locator(".room-plan-materials").innerText(),new RegExp("Balaustres · "+name));
      const changed=await page.evaluate(async()=>{
        const image=new Image();image.src=HouseFloor3D.capture();await image.decode();
        const canvas=document.createElement("canvas");canvas.width=image.width;canvas.height=image.height;
        const ctx=canvas.getContext("2d");ctx.drawImage(image,0,0);
        const pixels=ctx.getImageData(0,0,image.width,image.height).data;
        const before=window.previousBalusterFrame;window.previousBalusterFrame=pixels;
        if(!before)return null;
        let count=0;
        for(let i=0;i<pixels.length;i+=4){
          if(Math.max(...[0,1,2].map(c=>Math.abs(pixels[i+c]-before[i+c])))>10)count++;
        }
        return count/(image.width*image.height);
      });
      if(changed!==null)assert(changed>.004 && changed<.20,name+" changed "+(100*changed).toFixed(1)+"% of the detail");
    }
    await page.reload();await ready();
    assert.equal(await selected("#baluster-choices"),"Linen White");
    assert.equal(await selected("#model-cameras"),"Detalle de la barandilla");
    await pick(page.locator("#model-cameras"),"Desde el rellano de dormitorios hacia la bajada");
    await pick(metal,"Negro mate");
    assert.equal(await selected("#model-cameras"),"Desde el rellano de dormitorios hacia la bajada");

    await page.setViewportSize({width:390,height:844});
    await page.goto(url+"?madera=roble&vista=barandilla#escalera");await ready();
    assert.equal(await selected("#stair-choices"),"Roble");
    assert.equal(await selected("#model-cameras"),"Detalle de la barandilla");
    await pick(metal,"Neutral White");
    assert(await page.locator("#floor-model").isVisible());
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log("Verified the side view, three rendered finishes, shared white swatches, saved selection, upper camera and mobile controls.");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
