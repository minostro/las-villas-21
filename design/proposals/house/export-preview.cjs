// Export the opening proposal at its native resolution for the room's landing card.
const fs=require("node:fs/promises");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");

(async()=>{
  const [room, output]=process.argv.slice(2);
  if(!room || !output)throw Error("Usage: node export-preview.cjs ROOM OUTPUT.webp");
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:1500,height:940},deviceScaleFactor:1.5});
    await page.goto(pathToFileURL(path.join(__dirname,"index.html")).href+"#"+room);
    await page.waitForFunction(()=>!document.querySelector("#pictures").hasAttribute("aria-busy") && document.querySelector("#download").hasAttribute("href"));
    if(await page.locator("#room").inputValue()!==room)throw Error("Unknown room: "+room);
    if(await page.locator("#error").isVisible())throw Error(await page.locator("#error").textContent());
    const pixels=await page.evaluate(()=>{
      const sphere=document.querySelector("#porch-sphere");
      const source=sphere.hidden?document.querySelector("#current"):sphere;
      const scale=Math.min(1,1140/Math.max(source.width,source.height));
      const cover=document.createElement("canvas");
      cover.width=Math.round(source.width*scale);cover.height=Math.round(source.height*scale);
      const ctx=cover.getContext("2d");ctx.imageSmoothingQuality="high";
      ctx.drawImage(source,0,0,cover.width,cover.height);
      return cover.toDataURL("image/webp",.93).split(",")[1];
    });
    await fs.writeFile(output,Buffer.from(pixels,"base64"));
    console.log(room,await page.locator("#views button[aria-pressed=true]").innerText());
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
