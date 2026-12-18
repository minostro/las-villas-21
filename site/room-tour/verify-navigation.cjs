"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const root=new URL("./",process.argv[2] || pathToFileURL(path.resolve(__dirname,"../../index.html")));
const url=relative=>new URL(relative,root).href;
const house=url("design/proposals/house/index.html");

async function verify(browser) {
  const p=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("response",r=>{if(r.status()>=400)errors.push(r.url());});
  p.setDefaultTimeout(12000);
  const ready=async()=>{
    await p.waitForFunction(()=>!document.querySelector("#pictures")?.hasAttribute("aria-busy")
      && document.querySelector("#download")?.hasAttribute("href"));
    assert(await p.locator("#error").isHidden());
  };
  await p.goto(url("index.html#estancias"));
  const rooms=await p.evaluate(()=>visitCatalog.rooms.map(r=>r.id));
  assert.deepEqual(await p.locator("article.room").evaluateAll(nodes=>nodes.map(n=>n.dataset.room)),rooms);
  assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll(".room-link")].filter(a=>{
    const target = new URL(VillaNav.roomURL(a.closest("article").dataset.room));
    return target.pathname!==a.pathname || target.hash!==a.hash;
  }).map(a=>a.href)),[]);
  await p.locator(".floors [aria-controls=tour-primera]").click();
  const visible=await p.locator(".room:visible").count();
  assert(visible>0 && visible<rooms.length);
  await p.reload();
  assert.equal(await p.locator(".room:visible").count(),visible);
  await p.goBack();
  await p.waitForFunction(()=>[...document.querySelectorAll(".floor-section")].every(s=>!s.hidden));
  await p.goto(house+"?modelo=planta#invitados");await ready();
  assert.equal(await p.locator("h1").innerText(),"Primera planta");
  await p.locator("#room").selectOption("infantil");await ready();
  assert.equal(new URL(p.url()).hash,"#infantil");
  await p.goBack();await ready();
  assert.equal(await p.locator("h1").innerText(),"Primera planta");
  await p.locator(".villa-sections a",{hasText:"Ver estancia"}).click();await ready();
  assert.equal(new URL(p.url()).searchParams.get("modelo"),null);
  assert.equal(await p.locator("h1").innerText(),"Dormitorio de invitados");
  await p.reload();await ready();
  assert.equal(await p.locator("h1").innerText(),"Dormitorio de invitados");
  for(const [room,next] of [["invitados","cocina"],["cocina","salon"],["salon","porche"]]){
    console.log("Checking",room);
    const picker=p.getByRole("combobox",{name:"Cambiar de estancia",exact:true});
    assert.deepEqual(await picker.locator("option").evaluateAll(list=>list.map(o=>o.value)),rooms);
    assert.equal(await picker.inputValue(),room);
    assert.equal(await p.locator("#angle-index").evaluate(a=>a.hash),"#"+room);
    assert.equal(await p.locator(".room-furniture").evaluate(a=>a.href),url("design/proposals/furniture/index.html#"+room));
    for(const width of [320,390,1280]){
      await p.setViewportSize({width,height:820});
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),room+" overflow at "+width);
    }
    await p.setViewportSize({width:390,height:820});
    await p.locator("header summary").click();
    assert(await p.locator("header details[open]").isVisible());
    await p.keyboard.press("Escape");
    assert.equal(await p.locator("header details[open]").count(),0);
    for(const [i,target] of (room==="invitados"?["pictures","room-gallery","medidas"]:[room==="cocina"?"propuesta":"salon-360","referencias","planos"]).entries()){
      await p.locator(".villa-sections button").nth(i).click();
      assert.equal(await p.evaluate(()=>document.activeElement.id),target);
      assert(await p.evaluate(()=>document.activeElement.getBoundingClientRect().top<innerHeight));
    }
    const destination=await p.evaluate(id=>VillaNav.roomURL(id),next);
    await picker.selectOption(next);
    await p.waitForURL(u=>u.pathname===new URL(destination).pathname);
    await p.waitForLoadState("domcontentloaded");
  }
  await ready();
  await p.locator("header").getByRole("link",{name:"Estancias",exact:true}).click();
  await p.waitForSelector("#estancias");
  assert.equal(await p.locator(".room:visible").count(),rooms.length);
  await p.goto(url("index.html#not-a-room"));
  assert.equal(await p.locator("article.room").count(),rooms.length);
  // Enter through a living-room bookmark, then the old inspection-photo editor.
  // Capture the furniture actually handed to the whole-storey renderer.
  const live=url("design/proposals/living-room/index.html");
  await p.goto(live+"?pufs=sin&suelo=cuadrado&color-suelo=7A&luz=calida");
  await p.goto(house+"#salon");await ready();
  const readLiving=()=>p.evaluate(()=>JSON.parse(localStorage.getItem("villa21.living-room.floor-model.v1")));
  const saved=await readLiving();
  assert.equal(saved.floor.shape,"cuadrado");
  assert.equal(saved.floor.color,"7A");
  assert.equal(saved.toggles.pufs,false);
  assert.equal(saved.light,"calida");
  await p.locator("#objects input").first().click();await ready();
  await p.goto(live+"?foto=2026-12-10%2013.14.54#salon");
  assert.equal(await p.locator("#foto-mesa").isChecked(),false);
  assert.equal((await readLiving()).toggles.pufs,false);

  await p.goto(house+"?mesa=madera#porche");await ready();
  await p.evaluate(()=>{
    window.assembled=[];
    const build=HouseFurniture.build;
    HouseFurniture.build=(T,item,options)=>{
      const result=build(T,item,options);
      if(result)window.assembled.push({id:options.roomId,kind:item.kind,layout:item.layout,
        color:options.state.floor?.color});
      return result;
    };
  });
  await p.locator("#model-modes").getByRole("button",{name:"Planta en 3D"}).click();await ready();
  const furniture=await p.evaluate(()=>window.assembled);
  const count=(room,kind)=>furniture.filter(o=>o.id===room && o.kind===kind).length;
  assert.equal(count("porche","chair"),4);
  assert.equal(count("porche","dining-table"),1);
  assert.equal(count("salon","chair"),4);
  assert.equal(count("salon","pouf"),0);
  assert.equal(furniture.find(o=>o.id==="salon").color,"7A");
  assert.equal(count("cocina","sink"),1);
  assert.equal(count("cocina","chair"),0);
  assert.equal(count("cocina","dining-table"),0);
  assert.match(await p.locator("#room-plans").innerText(),/cuatro sillas/);
  console.log("Verified saved choices in photo, plan and rendered ground floor.");
  assert.deepEqual(errors,[]);
  console.log("Verified directory order, all room destinations, floor history, keyboard and section navigation.");
}
(async()=>{
  const b=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try {await verify(b);} finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
