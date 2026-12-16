"use strict";
// Exercise every named preset in the regular room viewer. The dedicated kitchen
// and living-room suites cover their separate panoramas and authored studies.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const path=require("node:path");
const entry=process.argv[2] || pathToFileURL(path.join(__dirname,"index.html")).href;
async function check(b) {
  const p=await b.newPage({viewport:{width:1080,height:790}}),errors=[];
  p.on("pageerror",e=>errors.push(e.message));p.on("response",r=>{if(r.status()>=400)errors.push(r.url());});
  const url=entry;
  const ready=async()=>{await p.waitForFunction(()=>document.querySelector("#pictures")?.getAttribute('aria-busy')==null&&(document.querySelector('#download')?.hasAttribute("href")||!document.querySelector("#error")?.hidden));assert(await p.locator("#error").isHidden());};
  await p.goto(url+"#vestibulo");await ready();
  const rooms=await p.evaluate(()=>houseRooms.map(r=>({
    id:r.id,count:r.proposals.length,proposals:r.proposals,
    toggles:Object.fromEntries((r.toggles??[]).map(t=>[t.id,t.default])),
    rugs:r.views.filter(v=>v.rug).map(v=>v.rug.cm),
    footprint:window.housePlanData[r.id]?.things?.find(t=>t.when==="rug")
  })));
  let total=0,studies=0;
  for(const {id,count,proposals,toggles,rugs,footprint} of rooms) {
    for(const cm of rugs)assert.deepEqual([...cm].sort((a,b)=>a-b),[footprint.w,footprint.d].sort((a,b)=>a-b),id+" rug dimensions");
    await p.goto(url+"?check="+id+"#"+id,{waitUntil:"domcontentloaded"});await ready();
    const rows=[];
    const snapshot=()=>p.evaluate(async id=>{
      const key="villa21.room-studies.v1."+id;
      function hash(canvas){
        if(!canvas)return null;
        const c=document.createElement("canvas");c.width=c.height=180;const ctx=c.getContext("2d");ctx.drawImage(canvas,0,0,180,180);
        let h=5381;for(const n of ctx.getImageData(0,0,180,180).data)h=(h*33)^n;
        return h;
      }
      let model=null;
      if(!document.querySelector('#floor-model').hidden){
        const img=new Image();img.src=HouseFloor3D.capture();await img.decode();model=hash(img);
      }else if(!document.querySelector('#porch-sphere').hidden)model=hash(document.querySelector('#porch-sphere'));
      return {model,plan:hash(document.querySelector("#room-plans canvas")),photos:[...document.querySelectorAll('.gallery-study canvas')].map(hash),label:document.querySelector('#proposals [aria-pressed="true"]')?.textContent,state:JSON.parse(localStorage.getItem(key)).settings,failed:document.querySelectorAll('.gallery-pending').length};
    },id);
    for(let i=0;i<Math.max(count,1);i++){
      if(count){await p.locator("#proposals button").nth(i).evaluate(el=>el.click());await ready();}
      rows.push(await snapshot());
    }
    if(id==='porche'||id==='vestibulo'){
      await p.locator("#objects input").first().evaluate(el=>el.click());await ready();rows.push(await snapshot());
    }

    for(const [i,[name,patch]] of proposals.entries()){
      const row=rows[i];
      assert.equal(row.label,name,id+" active choice");
      assert.deepEqual(row.state.toggles,{...toggles,...patch.toggles},id+" · "+name);
      if(patch.layout)assert.equal(row.state.layout,patch.layout,name);
      for(const surface of ["wall","floor"]){
        for(const [key,value] of Object.entries(patch[surface]??{})){
          assert.equal(row.state[surface][key],value,[id,name,surface,key].join(" / "));
        }
      }
    }
    // A matching selection in storage alone does not prove it was rendered.
    // Sample rendered pixels and check for a distinct result for every preset.
    for(const row of rows){
      assert.equal(row.failed,0,id+" incomplete study");
      assert.ok(row.photos.length>0 && row.photos.every(Number.isInteger),id+" photo canvas");
      if(id!=="salon")assert.ok(row.plan && row.model,id+" missing plan or model");
    }
    for(const field of id==="salon"?["photos"]:["photos","model","plan"]){
      assert.equal(new Set(rows.map(r=>JSON.stringify(r[field]))).size,rows.length,id+" repeated "+field);
    }
    // Test each individual object too, including objects whose presets also change tile.
    const checks=rows.slice();
    for(const [i,toggle] of Object.keys(toggles).entries()){
      if(toggle==="comedor" || id==="vestibulo")continue; // empty layout already captured
      const before=checks.at(-1);
      await p.locator("#objects input").nth(i).evaluate(input=>input.click());
      await ready();
      const after=await snapshot();
      assert.equal(after.failed,0,id+" "+toggle);
      assert.notEqual(before.state.toggles[toggle],after.state.toggles[toggle]);
      assert.notDeepEqual(before.photos,after.photos,id+" "+toggle+" has no visible photo");
      if(id!=="salon")assert.notEqual(before.plan,after.plan,id+" "+toggle+" missing from plan");
      checks.push(after);
    }
    const coverage=await p.evaluate(id=>{
      const room=houseRooms.find(r=>r.id===id);
      return [...document.querySelectorAll(".gallery-study canvas")].map(canvas=>{
        const file=canvas.closest(".gallery-angle").dataset.source;
        const v=room.views.find(v=>v.image===file||v.visitFrame===file);
        const features=(room.toggles??[]).map(t=>t.id).filter(key=>
          v?.off?.[key] || v?.overlays?.[key] || v?.treatments?.[key] ||
          (key==="rug" && v?.rug) || (key===room.furnitureToggle && v?.layouts) ||
          (key==="sueloContinuo" && v?.floor?.garden));
        return {file,features,side:!!v?.visitFrame && v.image===file};
      });
    },id);
    for(let i=0;i<checks.length;i++)for(let j=0;j<i;j++){
      const a=checks[i], b=checks[j];
      const sameFinishes=["floor","wall","paint"].every(k=>JSON.stringify(a.state[k])===JSON.stringify(b.state[k]));
      if(!sameFinishes)continue;
      const changed=Object.keys(toggles).filter(k=>a.state.toggles[k]!==b.state.toggles[k]);
      if(a.state.layout!==b.state.layout)changed.push("comedor");
      if(!changed.length)continue;
      for(const [n,angle] of coverage.entries()){
        const supported=changed.some(k=>angle.features.includes(k));
        // The two side photos retain their original furniture for both alternate layouts.
        const bothPaint=angle.side && [a,b].every(r=>r.state.layout!=="actual" && r.state.toggles.comedor);
        const rendered=a.photos[n]!==b.photos[n];
        assert.equal(rendered,supported&&!bothPaint,[id,i,j,changed,angle.file].join(" / "));
      }
    }
    total+=count;
    studies+=rows[0].photos.length;
    console.log(id,count,rows[0].photos.length);
  }
  assert.deepEqual(errors,[]);
  console.log("Verified",total,"presets across",rooms.length,"rooms and",studies,"study canvases, plus clear porch and hall rug.");
}
(async()=>{
  const b=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try {await check(b);} finally {await b.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
