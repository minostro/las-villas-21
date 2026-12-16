const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");

// Projection fidelity (including oblique and mobile views) is checked in
// floor-model/verify-patio-photo.cjs. Here we exercise the visitor's controls.
(async()=>{
  const entry=process.argv[2]||pathToFileURL(path.join(__dirname,"index.html")).href;
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:1250,height:850}});
    const problems=[];
    page.on("pageerror",err=>problems.push(err.message));
    page.on("response",response=>{if(response.status()>=400)problems.push(response.status()+" "+response.url());});
    const ready=async()=>{
      await page.waitForFunction(()=>document.querySelector("#pictures")?.getAttribute("aria-busy")===null
        &&(document.querySelector("#download").hasAttribute("href")||!document.querySelector("#error").hidden));
      assert(await page.locator("#error").isHidden(),await page.locator("#error").innerText());
    };
    const mode=name=>page.locator("#model-modes").getByRole("button",{name,exact:true});
    const photo=()=>page.evaluate(()=>HouseFloor3D.photoCoverage());
    const pixels=()=>page.evaluate(()=>HouseFloor3D.capture());
    await page.goto(entry+"?modelo=sala#terraza-entrada");await ready();
    assert.equal(await page.evaluate(()=>typeof HouseFloor3D.photoCoverage),"function","360 must report its actual photograph");
    const cameras=await page.evaluate(()=>FloorSurvey.rooms["terraza-entrada"].cameras.map(c=>c.image));
    assert(cameras.length>=2);
    const thumbs=page.locator("#model-cameras button");
    for(const [index,image] of cameras.entries()){
      await thumbs.nth(index).click();await ready();
      const covered=await photo();assert(covered?.atCenter,image+" initial direction is photographic");
      assert.equal(covered.image,image);assert.match(await page.locator("#caption").innerText(),/Foto de la visita/);
      const thumb=thumbs.nth(index).locator("img");
      assert(await thumb.evaluate(im=>im.complete&&im.naturalWidth>0));
      await mode("Fotografías").click();await ready();
      assert.equal(await page.locator("#views button[aria-pressed=true] img").getAttribute("src"),"../../../"+image);
      await page.locator("#original").click();await ready();
      assert.match(await page.locator("#caption").innerText(),/Foto original/);
      await mode("Modelo 360°").click();await ready();
      assert.equal((await photo()).image,image);
      await page.locator("#original").click();await ready();
      assert.match(await page.locator("#caption").innerText(),/Foto original/);
      const sizes=await page.locator("#current").evaluate(async(canvas,image)=>{
        const source=new Image();source.src="../../../"+image;await source.decode();
        return [canvas.width,canvas.height,source.naturalWidth,source.naturalHeight];
      },image);
      assert.deepEqual(sizes.slice(0,2),sizes.slice(2),image+" full original");
      await page.locator("#original").click();await ready();
    }
    const details=page.locator("#visit-details button");
    assert.deepEqual(await details.allTextContents(),["Cancela desde la calle","Detalle de la fachada","Fregadero exterior","Cancela y escalones"]);
    for(const detail of await details.all()){
      await detail.click();
      const image=page.locator(".gallery-dialog[open] img");
      await image.evaluate(photo=>photo.decode());
      const expected={"Fregadero exterior":[4032,3024],"Cancela y escalones":[3024,4032]};
      assert.deepEqual(await image.evaluate(photo=>[photo.naturalWidth,photo.naturalHeight]),expected[await detail.innerText()]??[1152,1536]);
      await page.locator(".gallery-dialog").getByRole("button",{name:"Cerrar"}).click();
    }
    await thumbs.first().click();await ready();
    const frame=page.locator("#floor-model");
    const width=async()=>frame.evaluate(canvas=>canvas.getBoundingClientRect().width);
    const nativeWidth=await width();
    await page.locator("#photo-size").click();
    assert(await width()>nativeWidth,"Enlarging is an explicit choice");
    await page.locator("#photo-size").click();
    assert(Math.abs(await width()-nativeWidth)<1,"Restore the native photo framing");
    const hoop=page.getByRole("checkbox",{name:"Canasta portátil",exact:true});
    await hoop.check();await ready();const hoopOn=await pixels();
    await hoop.uncheck();await ready();assert.notEqual(await pixels(),hoopOn,"hoop control must change the 360 photo");
    await page.locator('#floor [data-slot=color] [data-color=T1]').click();await ready();const charcoal=await pixels();
    await page.locator('#floor [data-slot=color] [data-color="7A"]').click();await ready();assert.notEqual(await pixels(),charcoal);
    const viewer=page.locator("#floor-model");await viewer.focus();
    let covered=await photo();
    for(let i=0;i<32&&covered?.kind==="anchor";i++){await viewer.press("ArrowRight");covered=await photo();}
    assert.notEqual(covered?.kind,"anchor");
    const caption=await page.locator("#caption").innerText();
    if(covered?.kind==="surface")assert(caption.includes(covered.label));
    else assert.match(caption,/Reconstrucción 3D/);
    await mode("Fotografías").click();await ready();
    const angles=await page.locator("#views button").count();
    assert(angles>=cameras.length);
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.deepEqual(problems,[]);
    console.log(cameras.length+" photographic 360 positions and "+angles+" editable photos verified, including tiles, hoop, original and mobile layout.");
  }finally{await browser.close();}
})().catch(err=>{console.error(err.message.slice(0,1200));process.exitCode=1;});
