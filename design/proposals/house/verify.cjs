const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");

const dir=__dirname,root=path.resolve(dir,"../../..");
const context=vm.createContext({window:{houseRooms:[]}});
for(const camera of ["salon","jardin","planta"])vm.runInContext(fs.readFileSync(path.join(dir,"../garden-porch/mesa-lateral/bases/camara-"+camera+".js"),"utf8"),context);
for(const f of ["../kitchen/selector/formas.js","rooms/fireplace.js","rooms/ground.js","rooms/bedrooms.js","rooms/upper.js","rooms/service.js","rooms/exterior-paint.js","room-guide.js"]){
  vm.runInContext(fs.readFileSync(path.join(dir,f),"utf8"),context);
}
const rooms=context.window.houseRooms, catalog=vm.runInContext("tileFormats",context);
function checkData() {
  assert.equal(new Set(rooms.map(r=>r.id)).size,rooms.length);
  assert.equal(catalog.length,25);
  for(const r of rooms){
    assert.equal(r.defaultPaint?.walls,r.id==="salon"?"neutral-white":"linen-white",r.name+" · pared inicial");
    assert(r.views.length>=2,r.name);
    assert(r.scale&&r.brief&&(r.toggles!==undefined||r.toggleWall),r.id);
    assert.equal(r.proposals.length,r.id==="vestibulo"?0:3,r.name);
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

async function openPhotographs(page) {
  const button=page.locator("#model-modes").getByRole("button",{name:"Fotografías",exact:true});
  if(await button.count() && await button.getAttribute("aria-pressed")!=="true"){
    await button.click();
    await page.waitForFunction(()=>!document.querySelector("#pictures").hasAttribute("aria-busy"));
  }
}

async function checkRoomEditor(browser,url) {
  const context=await browser.newContext({viewport:{width:1250,height:850}});
  try {
    const room=await context.newPage(), guest=await context.newPage();
    const ready=page=>page.waitForFunction(()=>document.querySelector("#pictures")?.getAttribute("aria-busy")===null &&
      document.querySelector("#download").href.startsWith("blob:"));
    const open=async(page,id)=>{await page.goto(url+"#"+id);await ready(page);await openPhotographs(page);};
    const choose=async(page,color)=>{
      await page.locator('#floor [data-slot="color"] [data-color="'+color+'"]').click();await ready(page);
    };
    const selected=page=>page.locator('#floor [data-slot="color"] [aria-pressed="true"]').getAttribute("data-color");
    const problems=[];
    async function checkFrame(id) {
      const fits=await room.locator("#"+id).evaluate(c=>{
        const f=c.closest(".frame").getBoundingClientRect(), r=c.getBoundingClientRect();
        return r.height>0 && r.width>0 && r.top>=f.top-1 && r.left>=f.left-1 &&
          r.bottom<=f.bottom+1 && r.right<=f.right+1;
      });
      if(!fits)problems.push(id+" photograph is clipped at "+room.viewportSize().width+"px");
    }
    await context.addInitScript(()=>{
      const oldKey="villa21.room-studies.v1";
      if(!localStorage.getItem(oldKey))localStorage.setItem(oldKey,JSON.stringify({
        current:"principal",rooms:{
          principal:{settings:{floor:{color:"7A"}}},
          invitados:{settings:{floor:{color:"6B"}}}
        }
      }));
    });
    await room.goto(url);await ready(room);await openPhotographs(room);
    assert.equal(await room.locator("#room").inputValue(),"principal","Restore the old last room");
    assert.equal(await selected(room),"7A","Restore the old bedroom selection");
    await open(guest,"invitados");
    assert.equal(await selected(guest),"6B","Keep the old selection in the other room");
    await choose(room,"1A");
    await room.locator("#pin").click();await ready(room);
    await choose(room,"T1");
    await checkFrame("current");
    await room.locator("#original").click();await ready(room);await checkFrame("current");
    await room.locator("#original").click();await ready(room);
    for(const size of [{width:1250,height:850},{width:390,height:844}]) {
      await room.setViewportSize(size);
      for(const [id,color] of [["pinned","1A"],["current","T1"]]) {
        await room.locator("#show-pinned").click();
        await checkFrame(id);
        const downloadPromise=room.waitForEvent("download");
        await room.locator("#download").click();
        const download=await downloadPromise;
        const expected=await room.locator("#"+id).evaluate(canvas=>canvas.toDataURL("image/jpeg",.98).split(",")[1]);
        const bytes=fs.readFileSync(await download.path());
        if(!bytes.equals(Buffer.from(expected,"base64")) || !download.suggestedFilename().includes("-"+color+"-"))
          problems.push("Wrong "+id+" JPEG or finish in filename at "+size.width+"px");
      }
    }
    // Both tabs were already open when the first finish changed.
    await choose(guest,"7A");
    await room.reload();await ready(room);
    if(await selected(room)!=="T1")problems.push("A guest-room edit overwrote the principal bedroom");
    await room.selectOption("#room","invitados");await ready(room);
    if(await selected(room)!=="7A")problems.push("Changing room did not load the latest guest-room finish");
    const choosePaint=async(page,surface,tone)=>{
      await page.locator('#paint [data-paint="'+surface+'"] [data-tone="'+tone+'"]').click();await ready(page);
    };
    const paints=page=>page.locator('#paint [data-tone][aria-pressed="true"]').evaluateAll(
      chips=>Object.fromEntries(chips.map(chip=>[chip.closest("fieldset").dataset.paint,chip.dataset.tone])));
    await open(room,"principal");
    await choosePaint(room,"walls","neutral-white"); await choosePaint(room,"ceiling","linen-white");
    await open(guest,"invitados");
    assert.deepEqual(await paints(guest),{walls:"linen-white",ceiling:"neutral-white"});
    await guest.locator("#reset").click();await ready(guest);
    await room.reload();await ready(room);
    assert.deepEqual(await paints(room),{walls:"neutral-white",ceiling:"linen-white"});
    await open(room,"invitados");assert.deepEqual(await paints(room),{walls:"linen-white",ceiling:"neutral-white"});
    assert.deepEqual(problems,[]);
  } finally {await context.close();}
}

async function main(){
  checkData();
  const url=process.argv[2]??pathToFileURL(path.join(dir,"index.html")).href;
  const browser=await chromium.launch({channel:"chrome"});
  try{
    await checkRoomEditor(browser,url);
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
    await page.goto(url+"#terraza-entrada");await ready();await openPhotographs(page);
    await page.locator("#views").getByRole("button",{name:"Hacia la cancela",exact:true}).click();
    await ready();
    await page.getByLabel("Canasta portátil",{exact:true}).uncheck();await ready();
    assert.equal(await page.locator("#views [aria-pressed=true]").innerText(),"Hacia la casa","Compare the hoop in the camera showing it");
    const withoutHoop=await digest();
    await page.getByLabel("Canasta portátil",{exact:true}).check();await ready();
    assert.notEqual(await digest(),withoutHoop);
    await page.goto(url+"#porche");await ready();
    const sideTable=page.getByRole("button",{name:"Mesa junto a la pared",exact:true});
    const currentTable=page.getByRole("button",{name:"Mesa en su posición actual",exact:true});
    assert.equal(await sideTable.getAttribute("aria-pressed"),"true","First visit opens the six-seat porch");
    await currentTable.click();await ready();await page.reload();await ready();
    assert.equal(await currentTable.getAttribute("aria-pressed"),"true","Keep the owner's saved alternative");
    await page.goto(url+"?mesa=lateral#porche");await ready();
    assert.equal(await sideTable.getAttribute("aria-pressed"),"true");
    const heroURL=rooms.find(r=>r.id==="porche").layoutStudy.href;
    assert.match(await page.locator("#fit-note").textContent(),/11 cm/);
    await page.locator("#views").getByRole("button",{name:"En planta",exact:true}).click();await ready();
    assert.match(await page.locator("#caption").textContent(),/Modelo a escala/);
    assert.equal(await sideTable.getAttribute("aria-pressed"),"true");
    assert.equal(await page.locator("#room option").count(),rooms.length+1);
    let angles=0;
    for(const r of rooms){
      await page.selectOption("#room",r.id);
      if(r.id==="salon"){
        await page.waitForURL("**/living-room/index.html");
        await page.goto(url+"#salon"); // The original photo-finishes workspace stays addressable.
      }
      await ready();
      await openPhotographs(page);
      const choices=page.locator("#proposals button");
      assert.equal(await choices.count(),r.proposals.length);
      for(const [surface,tone] of Object.entries(r.defaultPaint)){
        const controls=page.locator('#paint [data-paint="'+surface+'"]');
        assert(await controls.isVisible(),r.name+" · "+surface);
        assert.equal(await controls.locator("[data-tone]").count(),2);
        assert.equal(await controls.locator('[aria-pressed="true"][data-tone]').getAttribute("data-tone"),tone);
      }
      if(r.id==="vestibulo"){
        assert(await page.getByRole("heading",{name:"Propuestas",exact:true}).isHidden());
        const walls=page.getByRole("group",{name:"Paredes",exact:true});
        const ceiling=page.getByRole("group",{name:"Techo",exact:true});
        for(const group of [walls,ceiling])assert.deepEqual(await group.getByRole("button").allTextContents(),["Neutral White","Linen White"]);
        const before=await digest();
        await walls.getByRole("button",{name:"Neutral White"}).click();await ready();
        const whiteWalls=await digest();assert.notEqual(whiteWalls,before);
        await ceiling.getByRole("button",{name:"Linen White"}).click();await ready();
        assert.notEqual(await digest(),whiteWalls);
        assert.equal(await walls.getByRole("button",{name:"Neutral White"}).getAttribute("aria-pressed"),"true");
        await page.reload();await ready();
        assert.equal(await ceiling.getByRole("button",{name:"Linen White"}).getAttribute("aria-pressed"),"true");
        await page.locator("#reset").click();await ready();
        assert.equal(await digest(),before);
      }
      for(const i of r.proposals.length?[1,2,0]:[]){
        await choices.nth(i).click();await ready();
        assert.equal(await choices.nth(i).getAttribute("aria-pressed"),"true");
      }
      if(r.id!=="salon"){
        assert(await page.locator("#room-gallery + #medidas").isVisible());
        assert.equal(await page.locator("#room-plans .room-plan-pair figure").count(),2);
        assert.equal(await page.locator("#room-gallery .gallery-angle").count(),await page.evaluate(
          id=>visitCatalog.rooms.find(room=>room.id===id).angles.length,r.id));
      }
      assert.equal(await page.locator("#floor [data-shape]").count(),25);
      if(r.views.some(v=>v.wall||v.walls)&&r.wallDefault!==false)assert.equal(await page.locator("#wall [data-shape]").count(),25);
      for(const v of r.views){
        await page.locator("#views").getByRole("button",{name:v.name,exact:true}).click();
        await ready();angles++;
        if(r.id!=="salon" && !v.originalLabel){
          const source=v.visitFrame??v.image;
          assert.equal(await page.locator('#room-gallery [data-source="'+source+'"]').count(),1,r.name+" source "+source);
        }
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
    await page.selectOption("#room","porche");await ready();
    await page.getByRole("button",{name:"Hacia el salón",exact:true}).click();await ready();
    await page.locator("#floor [data-color='1A']").click();await ready();
    const porchDigest=new Set();
    for(const name of ["Mesa en su posición actual","Mesa junto a la pared","Mesa de madera del dossier"]){
      await page.locator("#proposals").getByRole("button",{name,exact:true}).click();await ready();
      assert.match(await page.locator("#caption").textContent(),/TA005 1A/);
      assert((await page.locator("#caption").textContent()).includes(name));
      porchDigest.add(await digest());
    }
    assert.equal(porchDigest.size,3);
    await page.locator("#pin").click();await ready();
    await page.getByRole("button",{name:"Mesa en su posición actual",exact:true}).click();await ready();
    assert.notEqual(await digest("pinned"),await digest());
    await page.getByLabel("Probar el suelo en la foto real",{exact:true}).check();await ready();
    assert.match(await page.locator("#caption").textContent(),/Base de la visita/);
    assert.equal(await page.locator("#room-gallery [data-source$='vuelta.jpg']").count(),1);
    const tiledSitePhoto=await digest();
    await page.getByRole("button",{name:"Ver foto original",exact:true}).click();await ready();
    assert.notEqual(tiledSitePhoto,await digest());
    await page.getByRole("button",{name:"Ver propuesta",exact:true}).click();await ready();
    assert.equal(tiledSitePhoto,await digest());
    await page.getByRole("button",{name:"En planta",exact:true}).click();await ready();
    assert.match(await page.locator("#caption").textContent(),/Modelo a escala/);
    await page.locator("#pin").click();await ready();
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
    await page.getByRole("button",{name:"Ampliar la vista actual",exact:true}).click();
    assert.equal(await page.locator("#large").evaluate(c=>c.width),await page.locator("#current").evaluate(c=>c.width));
    await page.locator("#zoom-close").click();
    const jpeg=await page.evaluate(async()=>{
      const img=await createImageBitmap(await(await fetch(document.querySelector("#download").href)).blob());
      const c=document.querySelector("#current");return img.width===c.width&&img.height===c.height;
    });assert(jpeg);
    await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
    await page.selectOption("#room","cocina");
    await page.waitForSelector("#vista[data-acabado=ready]");
    await page.getByRole("link",{name:"Estancias",exact:true}).click();
    await page.waitForSelector("#estancias");
    assert.equal(await page.locator("article.room").count(),rooms.length+1);
    await page.goto(new URL(heroURL,url).href);
    for (const [label,caption] of [["Foto original",/inspección/],["Planta con las seis sillas",/11 cm/],["Propuesta",/TA005 en 7A/]]){
      const link=page.getByRole("link",{name:label,exact:true});
      await link.click();
      const photo=page.locator("#seis-plazas figure img");
      await photo.evaluate(im=>im.decode());
      assert.equal(await photo.evaluate(im=>im.currentSrc),await link.evaluate(a=>a.href));
      assert.match(await page.locator("#seis-plazas figcaption").textContent(),caption);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
    }
    const gallery=page.locator("#angulos figure>a");
    assert.equal(await gallery.count(),10);
    for(const frame of await gallery.all()){
      await frame.scrollIntoViewIfNeeded();
      const image=await frame.locator("img").evaluate(async im=>{await im.decode();return im.currentSrc;});
      const original=frame.locator("..").locator("figcaption a",{hasText:/^Original$/});
      if(await original.count()){
        assert.equal(await original.evaluate(a=>a.href),image);
        const editor=new URL(await frame.evaluate(a=>a.href));
        assert.equal(editor.hash,"#porche");
        assert.equal(editor.searchParams.get("foto"),path.parse(new URL(image).pathname).name);
      }else{
        assert.match(image,/2962-001-umbral\.jpg$/);
        assert.equal(await frame.evaluate(a=>a.href),image);
      }
    }
    for(const [id,title] of [["puerta","De frente a la puerta"],["escalera","Al pie de la escalera"],["eje","Desde el salón hacia la entrada"]]){
      await page.goto(url+"?vista="+id+"#vestibulo");await ready();
      assert.equal(await page.locator("#views [aria-pressed=true]").textContent(),title);
    }
    assert.deepEqual(errors,[]);
    console.log("Verified",rooms.length,"rooms,",angles,"sourced views, object toggles, all 25 shapes on both surfaces, editable proposals and independent room paint finishes, native JPEG export, enlargement, pinned comparisons, persistence and mobile width.");
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
