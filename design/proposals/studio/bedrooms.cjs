const {chromium}=require("playwright"),assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url"),path=require("node:path");
(async()=>{
  const b=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:1366,height:880}}),errors=[];
    const base=process.argv[2]||pathToFileURL(path.resolve(__dirname,"index.html")).href;
    const query=s=>p.locator(s),click=s=>query(s).first().click();
    p.on("pageerror",e=>errors.push(e.message));p.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
    p.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,120))});
    p.setDefaultTimeout(9000);
    const ready=async()=>{await query("#scene[data-ready]").waitFor();await query("#plan pattern image").first().waitFor({state:"attached"})};
    const type=async(selector,value)=>{await query(selector).fill(String(value));await query(selector).press("Enter")};
    async function change(id){
      await Promise.all([p.waitForURL(u=>u.searchParams.get("room")===id),query("#room").selectOption(id)]);
      await ready();
    }
    await p.goto(new URL("../../../index.html",base).href);
    assert.equal(await query("#nombre-flexible").innerText(),"Dormitorio 2");
    await click("article[data-room=flexible] a[href*='/studio/']");
    await ready();assert.equal(await query("#room").inputValue(),"flexible");
    assert.equal(await query("#plan [data-id=door]").count(),1);
    assert.equal(await query("#photos option").count(),7);
    assert.match(await query("#wardrobe").innerText(),/50 cm/);
    assert.equal(await p.title(),"Diseño 3D · Dormitorio 2 · Villa 21");
    await query("#objects").selectOption({label:"Escritorio · Fijo"});
    assert.match(await query("#editor").innerText(),/74 cm[\s\S]*197 cm/);
    await query("#objects").selectOption({label:"Cama individual"});
    await click("#issues");
    assert.match(await query("#body").innerText(),/Armario.*giro.*70 cm.*68 cm/);
    await p.keyboard.press("Escape");
    await click("#blueprint");
    assert.equal(await query("#body .pair svg").first().getAttribute("viewBox"),"634 474 190 167");
    await p.keyboard.press("Escape");
    await type("[data-prop=w]",95);await click("#fork");await click("#nameDialog [type=submit]");
    await click("[data-tab=finishes]");await click("[data-paint=walls] [data-tone=neutral-white]");
    await click("#wall input");await click("#wall summary");assert.equal(await query("#wall [data-shape]").count(),25);
    await click("#wall [data-shape=cuadrado]");await query("#plan [data-band]").waitFor({state:"attached"});
    await click("[data-mode=walk]");assert.equal(await query("#camera option").count(),4);
    for(const i of ["0","1","2","3"]){
      await query("#camera").selectOption(i);await click("#showSource");
      await query("#dialog img").evaluate(img=>img.decode());await p.keyboard.press("Escape");
    }
    await click("[data-mode=photos]");
    for(const n of ["19","20","25","29","30","34","37"]){
      await query("#photos").selectOption(n);await query("#photo").evaluate(img=>img.decode());
      await query('[data-direction="'+n+'"]').waitFor({state:"attached"});
    }
    await click("#files");const downloaded=p.waitForEvent("download");await click("#export");
    const file=await downloaded;assert.match(file.suggestedFilename(),/villa21-flexible/);
    await change("invitados");
    assert.equal(await query("[data-prop=w]").inputValue(),"80");
    await query("#file").setInputFiles(await file.path());await query("#toast").waitFor();
    assert.equal(await query("#versions option").count(),1);
    await type("[data-prop=w]",87);
    await change("flexible");
    assert.equal(await query("[data-prop=w]").inputValue(),"95");
    assert.equal(await query("#versions option").count(),2);
    await click("[data-tab=finishes]");
    assert.equal(await query("[data-paint=walls] [data-tone=neutral-white]").getAttribute("aria-pressed"),"true");
    assert(await query("#wall input").isChecked());
    await p.setViewportSize({width:375,height:824});
    for(const mode of ["split","walk","elevation","photos","compare"]){
      await click("[data-mode="+mode+"]");assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),375);
    }
    await p.goto(new URL("../house/index.html#flexible",base).href);
    await query("#studio-link").waitFor();
    assert.equal(await query("#title").innerText(),"Dormitorio 2");
    assert.match(await query("#studio-link").getAttribute("href"),/room=flexible/);
    assert.deepEqual(errors,[]);console.log("Bedroom 2 entry points, blueprint, room switching, isolated saves and imports, 4 cameras, 7 photos, TERRA and mobile passed");
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
