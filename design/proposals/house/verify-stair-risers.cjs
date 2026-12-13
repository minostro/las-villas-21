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
    const white = page.getByRole("button",{name:"Blanco puro",exact:true});
    assert.equal(await white.count(),1,"The risers need a pure white finish control");
    assert.equal(await white.getAttribute("aria-pressed"),"true");
    const views = [
      ["Tramo desde el vestíbulo",[[200,414,383,512],[220,365,383,512],[210,328,383,512]],[[200,385,383,512],[289,341,383,512],[79,430,383,512]]],
      ["Arranque desde el rellano",[[160,300,235,418],[195,275,235,418],[210,235,235,418]],[[160,275,235,418],[170,208,235,418],[101,290,235,418]]]
    ];
    for(const wood of ["Roble","Haya"]){
      await pick("#stair-choices",wood);
      for(const [view,faces,protectedPoints] of views){
        await pick("#views",view);
        await pick("#riser-choices","Blanco cálido");
        const warm=await pixels(faces), protectedBefore=await pixels(protectedPoints);
        await pick("#riser-choices","Blanco puro");
        const pure=await pixels(faces);
        for(const [i,rgb] of pure.entries()){
          assert.ok(Math.max(...rgb)-Math.min(...rgb)<=1 && rgb[0]>=220,view+" · "+wood+" "+rgb);
          assert.notDeepEqual(rgb,warm[i]);
        }
        assert.deepEqual(await pixels(protectedPoints),protectedBefore,view+" · other finishes");
      }
    }
    await page.reload(); await ready(); assert.equal(await white.getAttribute("aria-pressed"),"true");
    await pick("#stair-choices","Cerámica"); await pick("#views",views[0][0]);
    await pick("#riser-choices","Revestimiento"); const original=await pixels([[170,457,374,500]]);
    await pick("#riser-choices","Blanco puro"); const [riser]=await pixels([[170,457,374,500]]);
    assert.ok(Math.max(...riser)-Math.min(...riser)<=1 && riser[0]>=220);
    assert.notDeepEqual(riser,original[0]); assert.equal(await page.locator("#wall").isHidden(),true);
    console.log("Riser controls, neutral highlights and unchanged neighbouring surfaces verified in both wood studies and the ceramic proposal.");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
