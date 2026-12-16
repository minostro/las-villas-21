const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "../..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const { rooms, videos } = vm.runInNewContext(read("site/angle-index/catalog.js")+";visitCatalog");
const byRoom = new Map(rooms.map(room => [room.id, room]));
const byVideo = new Map(videos.map(video => [video.number, video]));
const all = rooms.flatMap(room => room.angles);
const houseDir = "design/proposals/house/";
const house = vm.createContext({window:{houseRooms:[]}});
for (const camera of ["salon","jardin","planta"]) {
  vm.runInContext(read("design/proposals/garden-porch/mesa-lateral/bases/camara-"+camera+".js"),house);
}
for (const file of ["rooms/fireplace","rooms/ground","rooms/bedrooms","rooms/upper","rooms/service","room-guide","plans-data","floor-model/survey"]) {
  vm.runInContext(read(houseDir+file+".js"),house);
}
assert.equal(rooms.length,house.window.houseRooms.length+1);
assert.equal(byRoom.get("flexible").name,"Dormitorio 2");
assert.equal(house.window.houseRooms.find(room=>room.id==="flexible").name,byRoom.get("flexible").name);
for (const room of house.window.houseRooms) {
  const sources = byRoom.get(room.id).angles;
  for (const view of room.views.filter(v=>!v.originalLabel)) {
    assert(sources.some(a=>a.image===(view.visitFrame??view.image)&&a.proposal),room.id+" · "+view.name);
  }
}
assert.deepEqual(videos.map(v=>path.basename(v.file)).join("|"),
  fs.readdirSync(path.join(root,"site/walkthroughs")).filter(f=>f.endsWith(".mp4")).sort().join("|"));
for(const v of videos){
  assert.equal(v.chapters[0].start,0);
  v.chapters.forEach((c,i)=>{
    const end=v.chapters[i+1]?.start??v.duration;
    assert(byRoom.has(c.room)&&c.start<end&&end<=v.duration,v.name+" chapter range");
    assert(all.some(a=>a.video===v.number&&a.time>=c.start&&a.time<end),v.name+" · "+c.name);
  });
}
for(const a of all){
  if(a.video)assert(byVideo.has(a.video)&&a.time>=0&&a.time<byVideo.get(a.video).duration,a.image);
  for(const item of [a.image,a.source,a.proposal,a.published].filter(Boolean)){
    const url=new URL(item,"https://villa.invalid/");
    assert.equal(url.host,"villa.invalid");
    assert(fs.existsSync(path.join(root,decodeURIComponent(url.pathname))),item);
    if(url.pathname.includes("garden-porch/mesa-lateral/index.html")&&url.hash){
      assert(read(url.pathname).includes('id="'+url.hash.slice(1)+'"'),item);
    }
    if(url.pathname.endsWith(houseDir+"index.html")){
      const room=house.window.houseRooms.find(r=>r.id===url.hash.slice(1));
      const target=url.searchParams.get("vista");
      if(target?.startsWith("visita-")){
        const cameras=house.window.FloorSurvey.rooms[room.id]?.cameras;
        assert(cameras?.some(c=>c.id===target && c.image===a.image),item);
      } else {
        assert(room?.views.some(v=>(v.id??path.parse(v.image).name)===target),item);
      }
    }
  }
}

async function checkBrowser(){
  const url=process.argv[2]??pathToFileURL(path.join(__dirname,"index.html")).href;
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const page=await browser.newPage({viewport:{width:1080,height:800}});
    const errors=[];
    page.on("pageerror",e=>errors.push(String(e)));
    page.on("response",r=>{if(r.status()>=400)errors.push(r.status()+" "+r.url());});
    await page.goto(url);
    assert.equal(await page.locator(".card").count(),rooms.length);
    for(const room of rooms){
      await page.selectOption("#choose",room.id);
      await page.waitForFunction(id=>location.hash==="#"+id&&document.querySelector("#choose").value===id,room.id);
      await page.locator("#section-title").getByText(room.name,{exact:true}).waitFor();
      for(const [filter,wanted] of [["all",room.angles],["source",room.angles.filter(a=>!a.proposal)],["design",room.angles.filter(a=>a.proposal)]]){
        await page.selectOption("#status",filter);
        assert.equal(await page.locator(".card").count(),wanted.length,room.id+" "+filter);
      }
    }
    await page.locator("#videos-mode").click();
    await page.getByRole("heading",{name:"Vídeos de la visita",exact:true}).waitFor();
    assert.equal(await page.locator(".card").count(),videos.length);
    for(const v of videos){
      await page.selectOption("#choose","IMG_"+v.number);
      await page.locator("#section-title").getByText(v.name,{exact:true}).waitFor();
      assert.equal(await page.locator(".chapter").count(),v.chapters.length);
      assert((await page.locator(".chapter .card img").count())>=v.chapters.length);
      const last=v.chapters.at(-1);
      await page.locator(".chapter").last().locator(".links a").first().click();
      await page.waitForFunction(t=>{
        const player=document.querySelector("video");
        return player?.readyState>=2&&Math.abs(player.currentTime-t)<.1;
      },last.start);
      await page.locator("#back").click();
    }
    await page.setViewportSize({width:390,height:844});
    await page.goto(url+"#vestibulo");
    assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
    const card=page.locator(".card").filter({has:page.getByRole("heading",{name:"De frente a la puerta",exact:true})});
    await card.getByRole("link",{name:"Ver propuesta"}).click();
    await page.waitForFunction(()=>document.querySelector("#download")?.href.startsWith("blob:"));
    assert.equal(await page.locator("#views [aria-pressed=true]").textContent(),"De frente a la puerta");
    await page.locator("#angle-index").click();
    assert.equal(new URL(page.url()).hash,"#vestibulo");
    await page.goto(url+"#cocina");
    await page.locator(".card").filter({has:page.getByRole("heading",{name:"Frente de lavado y vitrina"})}).getByRole("link",{name:"Ver propuesta"}).click();
    assert.equal(new URL(page.url()).hash,"#foto-lavado");
    await page.waitForSelector("#foto-lavado canvas");
    await page.waitForSelector("#vista[data-acabado=ready]");
    assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
  console.log(rooms.length+" rooms, "+all.length+" room entries, "+videos.length+" original videos, "+videos.reduce((n,v)=>n+v.chapters.length,0)+" chapters. Sources, camera coverage, navigation and filters verified.");
}
checkBrowser().catch(error=>{console.error(error);process.exitCode=1;});
