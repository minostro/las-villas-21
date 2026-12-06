// Exercise the room pages through the controls that a visitor uses. An optional
// output directory saves the first camera, its source, and one cutaway per level.
const assert=require("node:assert/strict");
const fs=require("node:fs/promises");
const path=require("node:path");
const crypto=require("node:crypto");
const {chromium}=require("playwright");
const {pathToFileURL}=require("node:url");

async function main(){
  const url=process.argv[2]||pathToFileURL(path.join(__dirname,"index.html")).href;
  const level=process.argv[3]||"first", out=process.env.VILLA_REVIEW_DIR;
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:1250,height:840}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("response",r=>{if(r.status()>=400)errors.push(r.status()+" "+r.url());});
    const ready=async()=>{
      await page.waitForFunction(()=>document.querySelector("#pictures")?.getAttribute("aria-busy")===null
        &&(document.querySelector("#download").hasAttribute("href")||!document.querySelector("#error").hidden));
      assert(await page.locator("#error").isHidden(),await page.locator("#error").textContent());
    };
    const mode=name=>page.locator("#model-modes").getByRole("button",{name,exact:true});
    const shot=async(name)=>{
      assert(await page.locator("#floor-model").isVisible(),name+" must open in 3D");
      assert(await page.locator("#save-model").isEnabled(),name+" could not render");
      const data=await page.evaluate(()=>HouseFloor3D.capture());
      const buffer=Buffer.from(data.split(",")[1],"base64");
      assert(buffer.length>6000,name+" blank export");
      if(out&&name)await fs.writeFile(path.join(out,name+".jpg"),buffer);
      return crypto.createHash("sha256").update(buffer).digest("hex");
    };
    await page.goto(url+"#invitados");await ready();
    const rooms=await page.evaluate(level=>Object.entries(FloorSurvey.rooms)
      .filter(([,r])=>r.level===level).map(([id,r])=>({id,cameras:r.cameras})),level);
    assert(rooms.length);
    let first=true;
    const dedicated=new Set(["porche","salon","cocina"]);
    for(const {id,cameras} of rooms){
      const selected=process.argv.slice(4);
      if(dedicated.has(id)||(selected.length&&!selected.includes(id)))continue;
      await page.goto(url+"?modelo=sala#"+id);await ready();
      const entry=await shot(id);
      assert.equal(await page.locator("#model-cameras button").count(),cameras.length);
      const positions=new Set();
      for(const [i,c] of cameras.entries()){
        if(i){await page.locator("#model-cameras button").nth(i).click();await ready();}
        positions.add(i?await shot():entry);
        await page.locator("#original").click();await ready();
        assert(await page.locator("#current").isVisible(),id+" "+c.name);
        assert.match(await page.locator("#caption").innerText(),/Foto|Referencia/i);
        if(c.reconstructed)assert.match(await page.locator("#caption").innerText(),/reconstru/i);
        if(!i&&out){
          const src=await page.locator("#current").evaluate(el=>el.toDataURL("image/jpeg",.90));
          await fs.writeFile(path.join(out,id+"-original.jpg"),Buffer.from(src.split(",")[1],"base64"));
        }
        await page.locator("#original").click();await ready();
      }
      assert.equal(positions.size,cameras.length,id+" duplicate camera");
      const canvas=page.locator("#floor-model");
      await canvas.focus();const before=await page.evaluate(()=>HouseFloor3D.heading());
      await canvas.press("ArrowRight");
      const after=await page.evaluate(()=>HouseFloor3D.heading());
      assert.notEqual(after.dx,before.dx,id+" cannot rotate");
      await mode("Planta en 3D").click();await ready();
      const overview=await shot(first?level+"-planta":"");assert.notEqual(overview,entry);
      if(first&&level!=="cellar"){
        await page.locator("#original").click();
        const dialog=page.locator("dialog.room-plan-viewer");
        await dialog.waitFor({state:"visible"});
        await dialog.getByRole("button",{name:"Cerrar"}).click();
      }
      const floor=page.locator("#floor");
      if(await floor.isVisible()){
        const on=floor.locator('[data-control="active"]');
        if(await on.count()&&!(await on.isChecked())){await on.check();await ready();}
        const swatches=floor.locator('[data-slot=color] [data-color]');
        for(const color of ["7A","T1"]){
          const swatch=swatches.locator('xpath=self::*[@data-color="'+color+'"]');
          if(await swatch.count()){await swatch.click();await ready();}
        }
        const updated=await shot();assert.notEqual(updated,overview,id+" floor finish failed");
      }
      for(const field of ["wall","objects"]){
        for(const toggle of await page.locator("#"+field+" input[type=checkbox]").all()){
          if(!await toggle.isVisible())continue;
          const before=await shot();
          await toggle.click();await ready();
          if(await shot()!==before)continue;
          // The cutaway can hide an interior wall behind its furniture. Check
          // from each surveyed viewpoint before calling a switch ineffective.
          await mode("Modelo 360°").click();await ready();
          let visible=false;
          for(let index=0;index<cameras.length&&!visible;index++){
            await page.locator("#model-cameras button").nth(index).click();await ready();
            for(let turn=0;turn<4&&!visible;turn++){
              const start=await shot();
              await toggle.click();await ready();
              visible=(await shot())!==start;
              if(!visible){await toggle.click();await ready();}
              if(!visible)for(let k=0;k<8;k++)await page.locator("#floor-model").press("ArrowRight");
            }
          }
          assert(visible,id+" inactive "+field+" control");
          await mode("Planta en 3D").click();await ready();
        }
      }
      if(first){
        const selector=page.getByRole("combobox",{name:"Entrar en una estancia de esta planta"});
        assert.equal(await selector.locator("option").count(),rooms.length+1);
        await page.setViewportSize({width:390,height:844});await page.waitForTimeout(100);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,id+" mobile overflow");
        await shot();
        await page.setViewportSize({width:1250,height:840});
        const download=page.waitForEvent("download");
        await page.locator("#save-model").click();
        assert.match((await download).suggestedFilename(),/planta-3D\.jpg$/);
      }
      await page.getByRole("combobox",{name:"Entrar en una estancia de esta planta"}).selectOption(id);
      await ready();assert.equal(await mode("Modelo 360°").getAttribute("aria-pressed"),"true");
      await mode("Fotografías").click();await ready();assert(await page.locator("#current").isVisible());
      await mode("Modelo 360°").click();await ready();await shot();
      first=false;console.log(id,cameras.length+" cameras and originals, rotation, floor, cutaway and photo editor");
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
