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
    await sample([-1.575,4.94,.74]);
    const shots=[];
    for(const choice of await find("#proposals button").all()){
      await choice.click();await ready();shots.push(await sphere.evaluate(c=>c.toDataURL()));
    }
    assert.equal(new Set(shots).size,3);
    await find("#original").click();await ready();assert(await sphere.isHidden());
    await find("#original").click();await ready();assert(await sphere.isVisible());
    assert.equal(await sphere.evaluate(c=>c.toDataURL()),shots[2],"Original comparison should preserve direction and layout");
    assert.deepEqual(problems,[]);
    console.log("Porch panorama: threshold, both sides of rail, façade, wainscot height, three table positions, empty porch and original comparison verified.");
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
