// Export the opening proposal at its native resolution for the room's landing card.
const fs=require("node:fs/promises");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");

(async()=>{
  const [room, output, mode]=process.argv.slice(2);
  const floor=mode==="--floor";
  if(!room || !output)throw Error("Usage: node export-preview.cjs ROOM OUTPUT.webp [--floor]");
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:floor?{width:1250,height:840}:{width:1500,height:940},deviceScaleFactor:1.5});
    await page.goto(pathToFileURL(path.join(__dirname,"index.html")).href+(floor?"?modelo=planta":"")+"#"+room);
    await page.waitForFunction(()=>!document.querySelector("#pictures").hasAttribute("aria-busy") && document.querySelector("#download").hasAttribute("href"));
    if(await page.locator("#room").inputValue()!==room)throw Error("Unknown room: "+room);
    if(await page.locator("#error").isVisible())throw Error(await page.locator("#error").textContent());
    if(!["salon","porche"].includes(room) && await page.locator("#floor-model").isHidden())throw Error("3D preview unavailable: "+room);
    if(floor && await page.locator("#model-modes [aria-pressed=true]").innerText()!=="Planta en 3D")
      throw Error("Floor mode unavailable: "+room);
    const pixels=await page.evaluate(async floor=>{
      const sphere=document.querySelector("#porch-sphere");
      const model=document.querySelector("#floor-model");
      let source=sphere.hidden?document.querySelector("#current"):sphere;
      const current=document.querySelector("#current");
      const photographic=!floor && document.querySelector("#pictures").classList.contains("native-visit");
      // The hidden editor canvas contains the same finish and original framing
      // as the opening terrace camera, before any WebGL or JPEG resampling.
      if(photographic)source=current;
      else if(!model.hidden){
        source=new Image();source.src=HouseFloor3D.capture();await source.decode();
      }
      const nativeScale=photographic?Number(current.dataset.sourceWidth)/current.width:1;
      const scale=Math.min(nativeScale,(floor?864:1140)/Math.max(source.width,source.height));
      const cover=document.createElement("canvas");
      cover.width=Math.round(source.width*scale);cover.height=Math.round(source.height*scale);
      const ctx=cover.getContext("2d");ctx.imageSmoothingQuality="high";
      ctx.drawImage(source,0,0,cover.width,cover.height);
      return cover.toDataURL("image/webp",photographic?1:.93).split(",")[1];
    },floor);
    await fs.writeFile(output,Buffer.from(pixels,"base64"));
    console.log(room,await page.locator("#model-modes button[aria-pressed=true], #views button[aria-pressed=true]").allTextContents());
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
