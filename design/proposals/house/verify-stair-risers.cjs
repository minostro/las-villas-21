// Both photographic studies must show neutral paint only on the vertical faces.
const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");

(async()=>{
  const url = process.argv[2] || pathToFileURL(path.join(__dirname,"index.html")).href;
  const browser = await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try {
    const page = await browser.newPage();
    const ready = async()=>{
      await page.waitForFunction(()=>document.querySelector("#pictures")?.getAttribute("aria-busy")==null
        && document.querySelector("#download")?.href.startsWith("blob:"));
      assert.equal(await page.locator("#error").isVisible(),false);
    };
    const pick = async(group,name)=>{
      await page.locator(group).getByRole("button",{name,exact:true}).click();
      await ready();
    };
    const pixels = points => page.locator("#current").evaluate((canvas,points)=>{
      const ctx=canvas.getContext("2d");
      return points.map(([x,y,w,h])=>Array.from(ctx.getImageData(Math.floor(x*canvas.width/w),Math.floor(y*canvas.height/h),1,1).data).slice(0,3));
    },points);
    await page.goto(url+"?madera=roble&vista=escalera-tramo#escalera");
    await ready();
    const white = page.locator("#riser-choices").getByRole("button",{name:"Neutral White",exact:true});
    const swatches=group=>page.locator(group+" button[data-tone]").evaluateAll(buttons=>
      buttons.map(b=>[b.value,b.textContent,b.style.getPropertyValue("--paint-color")]));
    const expected=[["neutral-white","Neutral White","#f4f4f4"],["linen-white","Linen White","#ede1d2"]];
    for(const group of ["#riser-choices","#paint [data-paint=walls]","#paint [data-paint=ceiling]"]){
      assert.deepEqual(await swatches(group),expected,"House paint palette · "+group);
    }
    assert.equal(await white.getAttribute("aria-pressed"),"true");
    const views = [
      ["Tramo desde el vestíbulo",[[200,414,383,512],[220,365,383,512],[210,328,383,512]],[[200,385,383,512],[289,341,383,512],[79,430,383,512]]],
      ["Arranque desde el rellano",[[160,300,235,418],[195,275,235,418],[210,235,235,418]],[[160,275,235,418],[170,208,235,418],[101,290,235,418]]]
    ];
    for(const wood of ["Roble","Haya"]){
      await pick("#stair-choices",wood);
      for(const [view,faces,protectedPoints] of views){
        await pick("#views",view);
        await pick("#riser-choices","Linen White");
        const warm=await pixels(faces), protectedBefore=await pixels(protectedPoints);
        await pick("#riser-choices","Neutral White");
        const neutral=await pixels(faces);
        for(const [i,rgb] of neutral.entries()){
          assert.ok(Math.max(...rgb)-Math.min(...rgb)<=1 && rgb[0]>=220,view+" · "+wood+" "+rgb);
          assert.notDeepEqual(rgb,warm[i]);
        }
        assert.deepEqual(await pixels(protectedPoints),protectedBefore,view+" · other finishes");
      }
    }
    await page.reload(); await ready(); assert.equal(await white.getAttribute("aria-pressed"),"true");
    await pick("#stair-choices","Cerámica"); await pick("#views",views[0][0]);
    await pick("#riser-choices","Revestimiento"); const original=await pixels([[170,457,374,500]]);
    await pick("#riser-choices","Neutral White"); const [riser]=await pixels([[170,457,374,500]]);
    assert.ok(Math.max(...riser)-Math.min(...riser)<=1 && riser[0]>=220);
    assert.notDeepEqual(riser,original[0]); assert.equal(await page.locator("#wall").isHidden(),true);
    await pick("#riser-choices","Linen White");
    await page.reload(); await ready();
    assert.equal(await page.locator("#riser-choices [aria-pressed=true]").textContent(),"Linen White");
    assert.equal(await page.locator("#paint [data-paint=ceiling] [aria-pressed=true]").textContent(),"Neutral White");
    for(const [oldWhite,expectedTone] of [[true,"neutral-white"],[false,"linen-white"]]){
      await page.evaluate(oldWhite=>{
        const key="villa21.room-studies.v1.escalera",saved=JSON.parse(localStorage.getItem(key));
        delete saved.settings.riserPaint;
        Object.assign(saved.settings,{whiteRisers:oldWhite,stairWood:"roble"});
        localStorage.setItem(key,JSON.stringify(saved));
      },oldWhite);
      await page.reload(); await ready();
      assert.equal(await page.locator("#riser-choices [aria-pressed=true]").getAttribute("data-tone"),expectedTone);
    }
    console.log("Verified the shared palette, independent selections, and rendered riser colors with both woods and ceramic treads.");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
