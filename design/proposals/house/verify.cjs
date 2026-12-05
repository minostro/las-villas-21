const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");

const dir=__dirname,root=path.resolve(dir,"../../..");
const context=vm.createContext({window:{houseRooms:[]}});
for(const f of ["../kitchen/selector/formas.js","rooms/ground.js","rooms/bedrooms.js","rooms/upper.js","rooms/service.js","room-guide.js"]){
  vm.runInContext(fs.readFileSync(path.join(dir,f),"utf8"),context);
}
const rooms=context.window.houseRooms, catalog=vm.runInContext("tileFormats",context);
function checkData() {
  assert.equal(new Set(rooms.map(r=>r.id)).size,rooms.length);
  assert.equal(catalog.length,25);
  for(const r of rooms){
    assert(r.views.length>=2,r.name);
    assert(r.scale&&r.brief&&(r.toggles!==undefined||r.toggleWall),r.id);
    assert.equal(r.proposals.length,3);
    for(const [,patch] of r.proposals){
      for(const [key,value] of Object.entries(patch.toggles??{}))assert(r.toggles.some(t=>t.id===key)&&typeof value==="boolean");
      for(const key of ["floor","wall"]){const pref=patch[key];if(pref?.shape)assert(catalog.find(f=>f.id===pref.shape)?.colors.includes(pref.color));}
    }
    assert(fs.existsSync(path.join(root,r.inspiration)),r.inspiration);
    assert(catalog.find(f=>f.id===r.defaultShape).colors.includes(r.defaultColor),r.name+" floor");
    if(r.defaultSecond)assert(catalog.find(f=>f.id===r.defaultShape).colors.includes(r.defaultSecond));
    if(r.defaultWallShape)assert(catalog.find(f=>f.id===r.defaultWallShape).colors.includes(r.defaultWallColor));
    assert.equal(new Set(r.views.map(v=>v.image)).size,r.views.length);
    for(const v of r.views){
      assert(v.source&&v.name&&fs.existsSync(path.join(root,v.image)),r.name+" "+v.image);
      for(const overlay of Object.values(v.overlays??{})){
        assert(fs.existsSync(path.join(root,overlay.image)),overlay.image);
        assert(overlay.rect.length===4&&overlay.rect.every(Number.isFinite));
      }
      for(const src of [v,...Object.values(v.off??{})]){
        if(src.image)assert(fs.existsSync(path.join(root,src.image)),src.image);
        for(const plane of [...src.floors??[],...src.walls??[],src.floor,src.wall].filter(Boolean)){
          assert(plane.cm.length===2&&plane.cm.every(n=>n>0));
          assert(plane.quad.length===4&&plane.mask.length>0);
          for(const poly of [plane.quad,...plane.mask,...plane.holes??[]]){
            assert(poly.length>=3&&poly.every(p=>p.length===2&&p.every(Number.isFinite)),r.name+" "+v.name);
          }
        }
      }
    }
  }
}

async function main(){
  checkData();
  const url=process.argv[2]??pathToFileURL(path.join(dir,"index.html")).href;
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:940}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("response",r=>{if(r.status()>=400)errors.push(r.status()+" "+r.url());});
    const ready=async()=>{
      await page.waitForFunction(()=>!document.querySelector("#pictures").hasAttribute("aria-busy")&&
        (!document.querySelector("#error").hidden||document.querySelector("#download").href.startsWith("blob:")));
      assert(await page.locator("#error").isHidden(),await page.locator("#error").textContent());
    };
    const digest=(id="current")=>page.locator("#"+id).evaluate(c=>{
      const data=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
      let h=2166136261;for(let i=0;i<data.length;i+=20)h=Math.imul(h^data[i],16777619);
      return h;
    });
    await page.goto(url);await ready();
    assert.equal(await page.locator("#room option").count(),rooms.length);
    let angles=0;
    for(const r of rooms){
      await page.selectOption("#room",r.id);await ready();
      const choices=page.locator("#proposals button");
      assert.equal(await choices.count(),3);
      for(const i of [1,2,0]){
        await choices.nth(i).click();await ready();
        assert.equal(await choices.nth(i).getAttribute("aria-pressed"),"true");
      }
      // The reference and scale must remain available even for a cropped angle.
      await page.locator("#design-reference summary").click();
      await page.locator("#inspiration img").evaluate(im=>im.decode());
      await page.locator("#design-reference summary").click();
      assert.equal(await page.locator("#floor [data-shape]").count(),25);
      if(r.views.some(v=>v.wall||v.walls)&&r.wallDefault!==false)assert.equal(await page.locator("#wall [data-shape]").count(),25);
      for(const v of r.views){
        await page.locator("#views").getByRole("button",{name:v.name,exact:true}).click();
        await ready();angles++;
        const before=await digest();
        assert.match(await page.locator("#current").getAttribute("aria-label"),new RegExp(r.name.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")));
        const box=await page.locator("#current").evaluate(c=>[c.width,c.height]);
        assert(box.every(x=>x>200),r.name+" "+v.name);
        await page.locator("#original").click();await ready();
        if(v.floor||v.floors?.length||v.wall||v.walls?.length)assert.notEqual(before,await digest(),r.name+" "+v.name+" material");
        await page.locator("#original").click();await ready();
        for(const opt of r.toggles??[]){
          if(!v.off?.[opt.id]&&!v.overlays?.[opt.id]&&!v.treatments?.[opt.id]&&!(opt.id==="rug"&&v.rug))continue;
          await page.getByLabel(opt.name,{exact:true}).click();await ready();
          assert.notEqual(before,await digest(),r.name+" "+v.name+" "+opt.name);
          await page.getByLabel(opt.name,{exact:true}).click();await ready();
          assert.equal(before,await digest(),r.name+" toggle restores source");
        }
      }
    }
    await page.selectOption("#room","bano-familiar");await ready();
    const before=await digest();
    const tryFloor=page.getByLabel("Probar suelo TERRA",{exact:true});
    await tryFloor.uncheck();await ready();
    assert.equal(await page.locator("#floor [data-shape]").count(),0);
    assert.notEqual(await digest(),before);
    await tryFloor.check();await ready();assert.equal(await digest(),before);
    await page.locator("#pin").click();await ready();assert.equal(await digest("pinned"),before);
    for(const type of ["floor","wall"]){
      const seen=new Set();
      for(const f of catalog){
        await page.locator("#"+type+" summary").click();
        await page.locator("#"+type+" [data-shape="+f.id+"]").click();await ready();
        const swatches=await page.locator("#"+type+" .chips").first().locator("button").evaluateAll(bs=>bs.map(b=>b.dataset.color));
        assert.deepEqual([...swatches],[...f.colors]);seen.add(await digest());
      }
      assert.equal(seen.size,25,type+" renders each catalogue shape differently");
    }
    const last=await digest();await page.reload();await ready();
    assert.equal(await digest(),last);assert.equal(await digest("pinned"),before);
    await page.locator("#current").locator("..").getByRole("button").click();
    assert.equal(await page.locator("#large").evaluate(c=>c.width),await page.locator("#current").evaluate(c=>c.width));
    await page.locator("#zoom-close").click();
    const jpeg=await page.evaluate(async()=>{
      const img=await createImageBitmap(await(await fetch(document.querySelector("#download").href)).blob());
      const c=document.querySelector("#current");return img.width===c.width&&img.height===c.height;
    });assert(jpeg);
    await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
    await page.getByRole("link",{name:"Cocina",exact:true}).click();
    await page.locator("#house-link").click();await ready();
    assert.equal(await page.locator("#room option").count(),rooms.length);
    assert.deepEqual(errors,[]);
    console.log("Verified",rooms.length,"rooms,",angles,"sourced views, object toggles, all 25 shapes on both surfaces, three editable proposals per room, native JPEG export, enlargement, pinned comparisons, persistence and mobile width.");
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
