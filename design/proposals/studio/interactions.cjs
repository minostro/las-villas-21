const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:940}});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  const url=process.argv[2]||pathToFileURL(path.resolve(__dirname,'index.html')).href;
  const q=s=>p.locator(s),click=s=>q(s).first().click();
  p.setDefaultTimeout(7500);
  await p.goto(new URL('../../../index.html',url).href);
  const entries=await q('article[data-room=invitados] a[href*="/studio/"]').evaluateAll(links=>
    links.map(a=>[a.textContent.trim(),a.getAttribute("href")]));
  assert.deepEqual(entries,[
    ["Diseñar en 3D","design/proposals/studio/index.html"],
    ["Camas abatibles","design/proposals/studio/index.html?room=invitados&propuesta=camas-abatibles"]
  ]);
  await p.goto(new URL('../house/index.html#invitados',url).href);
  await click('#studio-link');
  await q('#scene[data-ready]').waitFor();
  const state=()=>p.evaluate(()=>{const d=JSON.parse(localStorage.getItem("villa21.studio.invitados.v1"));return d?.designs[d.active].room});
  const point=([x,y])=>q("#plan").evaluate((el,[x,y])=>{const p=new DOMPoint(x,y).matrixTransform(el.getScreenCTM());return [p.x,p.y]},[x,y]);
  const move=async(a,b)=>{
    await p.mouse.move(...a);await p.mouse.down();
    await p.mouse.move(...b,{steps:4});await p.mouse.up();await p.waitForTimeout(100);
  };
  const drag=async(a,b)=>move(await point(a),await point(b));
  const bounds=await q("#scene").boundingBox();
  const onBed=[bounds.x+bounds.width*.42,bounds.y+bounds.height*.61];
  await move(onBed,[onBed[0]+21,onBed[1]+6]);
  assert((await state())?.items[0].x>96,"moving the front bed in 3D");
  await click("#undo");
  await click("[data-transform=rotate]");
  await move(onBed,[onBed[0]+44,onBed[1]+10]);
  assert.notEqual((await state()).items[0].a,-90);
  await click("#undo");
  await click("[data-transform=resize]");
  await move(onBed,[onBed[0]+11,onBed[1]+10]);
  assert((await state()).items[0].w>80);
  await click("#undo");
  await click("[data-transform=move]");
  await drag([95,131],[95,175]);
  assert((await state()).items[0].y>166);
  assert(await q("#issues").evaluate(b=>b.classList.contains("warn")));
  await click("#undo");assert.equal((await state()).items[0].y,131);
  await p.waitForFunction(()=>document.querySelector("#plan [data-id=base-1]").getAttribute("transform").includes("96 131"));
  const handle=await q("[data-handle]").first().boundingBox();
  await move([handle.x+handle.width/2,handle.y+handle.height/2],[handle.x+20,handle.y+21]);
  assert.notEqual((await state()).items[0].w,80);
  await click("#undo");await click("#measure");
  await p.mouse.click(...await point([25,25]));await p.mouse.click(...await point([55,65]));
  await p.waitForFunction(()=>document.querySelector("#plan").textContent.includes("50 cm"));
  await p.keyboard.press("Escape");
  await click("[data-tab=room]");await drag([266,120],[301,120]);
  assert.equal((await state()).w,296);
  await drag([205,-5],[175,-5]);assert.equal((await state()).holes[0].start,141);
  await click("#hinge");assert.equal((await state()).holes[0].reverse,false);
  await click("#partition");assert.equal((await state()).items.at(-1).kind,"partition");
  await click("#remove");
  await click("[data-tab=items]");await click("#add");
  await q("[data-add=chair]").dragTo(q("#plan"));
  assert.equal((await state()).items.at(-1).kind,"chair");
  await click("#files");const downloaded=p.waitForEvent("download");
  await click("#export");const file=await (await downloaded).path(),saved=await state();
  await click("#files");await click("#restore");assert.equal((await state()).w,261);
  await q("#file").setInputFiles(file);await q("#versions option:nth-child(2)").waitFor({state:"attached"});
  assert.deepEqual(await state(),saved);
  await click("[data-mode=compare]");await q("#against").selectOption("0");
  await p.waitForFunction(()=>document.querySelector("#area").textContent!==document.querySelector("#otherArea").textContent);
  await q("#secondPlan [data-wall]").first().waitFor();
  const scale=id=>q(id).evaluate(svg=>svg.getScreenCTM().a);
  assert(Math.abs(await scale("#plan")-await scale("#secondPlan"))<.001,"same scale on both plans");
  await click("[data-mode=walk]");
  for(const i of ["0","1","2"]){
    await q("#camera").selectOption(i);await p.keyboard.press("w");
    await click("#showSource");assert(await q("#dialog img").evaluate(img=>img.decode().then(()=>img.naturalWidth>100)));
    await p.keyboard.press("Escape");
  }
  await click("[data-mode=photos]");
  const arrows=new Set();
  for(const n of ["21","23","26","33","35"]){
    await q("#photos").selectOption(n);await q("#photo").evaluate(img=>img.decode());
    await p.waitForFunction(v=>document.querySelector("[data-direction]")?.dataset.direction===v,n,{timeout:1800});
    arrows.add(await q("[data-direction]").getAttribute("transform"));
  }
  assert.equal(arrows.size,5);
  await click("[data-mode=split]");await click("#blueprint");
  assert(await q("#modalPlan").isVisible());await p.keyboard.press("Escape");
  await click("#files");await click("#delete");await click("#confirmDelete");assert.equal((await state()).w,261);
  await click("[data-tab=items]");
  await q("[data-prop=w]").fill("92");
  await click("#rotate");
  assert.equal((await state()).items[0].w,92);
  assert.equal((await state()).items[0].a,0,"rotate immediately after typing");
  assert.deepEqual(errors,[]);console.log("Studio entry points, drag, resize, collisions, measurement, openings, import/export, references and comparison passed");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
