const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");

// Project surveyed landmarks into the actual interactive canvas and read the
// framebuffer. A wrong material ID at either side of the rail fails this check.
(async()=>{
  const entry=process.argv[2] || pathToFileURL(path.join(__dirname,"index.html")).href;
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:1360,height:910}});
    const problems=[];
    page.on("pageerror",err=>problems.push(err.message));
    const find=key=>page.locator(key), sphere=find("#porch-sphere");
    async function ready(){
      await page.waitForFunction(()=>!document.querySelector("#pictures").hasAttribute("aria-busy") && document.querySelector("#download").hasAttribute("href"));
      assert(await find("#error").isHidden(),await find("#error").textContent());
    }
    await page.goto(entry+"#porche");await ready();
    assert(await sphere.isVisible());
    async function checkReference(source,caption){
      const direction=await sphere.evaluate(c=>c.toDataURL());
      await find("#original").click();await ready();
      assert.match(await find("#caption").innerText(),caption);
      if(source){
        assert.equal(await find("#download").getAttribute("download"),"Villa21-porche-"+path.parse(source).name+"-original.jpg");
        const data="data:image/jpeg;base64,"+require("node:fs").readFileSync(path.resolve(__dirname,"../../..",source)).toString("base64");
        const correct=await find("#current").evaluate(async(canvas,data)=>{
          const im=new Image();im.src=data;await im.decode();
          const expected=document.createElement("canvas");expected.width=im.width;expected.height=im.height;
          if(canvas.width!==im.width||canvas.height!==im.height)return false;
          const ctx=expected.getContext("2d",{willReadFrequently:true});ctx.drawImage(im,0,0);
          const actual=canvas.getContext("2d").getImageData(0,0,im.width,im.height).data;
          const reference=ctx.getImageData(0,0,im.width,im.height).data;
          if(!actual.every((value,i)=>Math.abs(value-reference[i])<=1))return false;
          const saved=await (await fetch(document.getElementById("download").href)).arrayBuffer();
          const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.98));
          const bytes=new Uint8Array(await jpeg.arrayBuffer()),download=new Uint8Array(saved);
          return bytes.length===download.length&&bytes.every((value,i)=>value===download[i]);
        },data);
        assert(correct,"Displayed and exported original: "+source);
      }
      await find("#original").click();await ready();
      assert.equal(await sphere.evaluate(c=>c.toDataURL()),direction,"Preserve direction, layout and zoom");
    }
    async function turn(key,count){
      await sphere.focus();
      for(let i=0;i<count;i++)await page.keyboard.press(key);
    }
    await turn("+",1);
    await checkReference("site/photos/building-survey/page-23-image115.jpg",/Inspección · pág. 23 · foto 115/);
    await turn("ArrowRight",13);
    await checkReference("site/video-stills/garden-porch/comedor-desde-salon.jpg",/IMG_2962/);
    await turn("ArrowRight",16);
    await checkReference("site/photos/building-survey/page-16-image82.jpg",/Inspección · pág. 16 · foto 82/);
    await turn("ArrowRight",15);
    await checkReference("site/video-stills/garden-porch/comedor-desde-jardin.jpg",/Hacia el salón · IMG_2962/);
    await turn("ArrowUp",16);
    await checkReference(null,/Sin foto documentada en esta dirección/);
    await turn("ArrowDown",16);await turn("ArrowLeft",44);await turn("-",1);
    let yaw=-1.28, pitch=-.17;
    const eye=[1.76,4.12,1.56];
    async function sample(point){
      const [x,y,z]=point.map((v,i)=>v-eye[i]);
      const dest=Math.atan2(x,y), tilt=Math.atan2(z,Math.hypot(x,y));
      const delta=Math.atan2(Math.sin(dest-yaw),Math.cos(dest-yaw));
      const steps=Math.round(delta/.1), vertical=Math.round((tilt-pitch)/.1);
      await sphere.focus();
      for(let j=0;j<Math.abs(steps);j++) await page.keyboard.press(steps>0?"ArrowRight":"ArrowLeft");
      for(let j=0;j<Math.abs(vertical);j++) await page.keyboard.press(vertical>0?"ArrowUp":"ArrowDown");
      yaw+=steps*.1;pitch+=vertical*.1;
      const right=x*Math.cos(yaw)-y*Math.sin(yaw);
      const f=x*Math.sin(yaw)+y*Math.cos(yaw);
      const front=f*Math.cos(pitch)+z*Math.sin(pitch),up=z*Math.cos(pitch)-f*Math.sin(pitch);
      const lens=Math.tan(37*Math.PI/180)/.9;
      return sphere.evaluate((canvas,[h,v])=>{
        const w=canvas.width,ht=canvas.height, rgba=new Uint8Array(4);
        const gl=canvas.getContext("webgl");
        gl.readPixels(Math.floor((1+h)*w/2),Math.floor((1+v*w/ht)*ht/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
        return Array.from(rgba);
      },[right/(front*lens),up/(front*lens)]);
    }
    const spots=[[1.15,6.36,-.003],[1.15,6.42,-.003],[2.12,3.525,-.003],[2.08,3.495,.39],[-2.90,5.55,.39],[-2.90,5.55,1.08]];
    async function samples(){const pixels=[];for(const p of spots)pixels.push(await sample(p));return pixels;}
    const furniture=find("#objects input").first();
    await furniture.uncheck();await ready();
    const before=await samples();
    await find('#floor [data-control="color-T1"]').click();await ready();
    const floor=await samples();
    await find('#wall [data-control=active]').check();await ready();
    await find('#wall [data-control="color-T1"]').click();await ready();
    const wall=await samples();
    function changed(a,b){return a.some((v,i)=>Math.abs(v-b[i])>4);}
    for(const [i,p] of spots.entries()){
      assert.equal(changed(before[i],floor[i]),[0,2].includes(i),"Floor boundary at "+p);
      assert.equal(changed(floor[i],wall[i]),[3,4].includes(i),"Wainscot boundary at "+p);
    }
    const plasterSpots=[[-2.90,5.55,1.58],[1.76,4.14,2.675],[-2.90,5.55,.39],[1.15,6.36,-.003]];
    async function paintSamples(){
      const pixels=[];
      for(const point of plasterSpots)pixels.push(await sample(point));
      return pixels;
    }
    const chip=(surface,tone)=>find('#paint [data-paint="'+surface+'"] [data-tone="'+tone+'"]');
    await chip("walls","neutral-white").click();await ready();
    await chip("ceiling","neutral-white").click();await ready();
    const neutral=await paintSamples();
    for(const [surface,index] of [["walls",0],["ceiling",1]]){
      await chip(surface,"linen-white").click();await ready();
      assert(await sphere.isVisible(),"Selecting porch paint keeps the panorama open");
      const finish=await paintSamples();
      for(let i=0;i<finish.length;i++)assert.equal(changed(neutral[i],finish[i]),i===index,surface+" at "+plasterSpots[i]);
      await chip(surface,"neutral-white").click();await ready();
    }
    await sample([-1.575,4.94,.74]);
    const shots=[];
    for(const choice of await find("#proposals button").all()){
      await choice.click();await ready();shots.push(await sphere.evaluate(c=>c.toDataURL()));
    }
    assert.equal(new Set(shots).size,3);
    await find("#original").click();await ready();assert(await sphere.isHidden());
    await find("#original").click();await ready();assert(await sphere.isVisible());
    assert.equal(await sphere.evaluate(c=>c.toDataURL()),shots[2],"Original comparison should preserve direction and layout");
    const garden=page.getByLabel("Embaldosar todo el jardín",{exact:true});
    assert.equal(await garden.isChecked(),false);
    const yard=[[1.15,6.385,.004],[1.15,6.65,0],[1.15,8.6,-.019],[1.15,10.30,.74]];
    async function yardSamples(){
      const pixels=[];
      for(const point of yard)pixels.push(await sample(point));
      return pixels;
    }
    const originalYard=await yardSamples();
    await garden.check();await ready();
    const paved=await yardSamples();
    await find('#floor [data-control="color-7A"]').click();await ready();
    const recolored=await yardSamples();
    for(const [i,spot] of yard.entries()){
      assert.equal(changed(originalYard[i],paved[i]),i<3,"Garden boundary at "+spot);
      assert.equal(changed(paved[i],recolored[i]),i<3,"Paving color at "+spot);
    }
    await page.reload();await ready();
    assert(await garden.isChecked(),"Paving persists across visits");
    await find("#reset").click();await ready();
    assert.equal(await garden.isChecked(),false,"Reset restores the lawn");
    assert.deepEqual(problems,[]);
    console.log("Porch panorama: threshold, both sides of rail, façade, wainscot height, independent plaster and ceiling paint, three table positions, empty porch and original comparison verified.");
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
