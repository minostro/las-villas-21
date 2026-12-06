// Confirm a real photograph remains registered to the camera rays on opening,
// during a turn, and after changing a finish. Sample the actual exported JPEG.
const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");

async function registration(page,index){
  return page.evaluate(async index=>{
    const room=houseRooms.find(r=>r.id==="terraza-entrada"),station=FloorSurvey.rooms[room.id].cameras[index];
    const view=room.views.find(v=>v.image===station.image);
    const state=JSON.parse(localStorage.getItem("villa21.room-studies.v1."+room.id)).settings;
    const source=await HouseRender.render(room,view,state);
    const target=new Image();target.src=HouseFloor3D.capture();await target.decode();
    const out=document.createElement("canvas");out.width=target.width;out.height=target.height;
    const ctx=out.getContext("2d");ctx.drawImage(target,0,0);
    const pixels=ctx.getImageData(0,0,out.width,out.height).data;
    const src=source.getContext("2d").getImageData(0,0,source.width,source.height).data;
    const radians=x=>x*Math.PI/180;
    function axes(yaw,pitch){
      return {
        right:new THREE.Vector3(-Math.cos(yaw),0,Math.sin(yaw)),
        up:new THREE.Vector3(-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)),
        forward:new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
      };
    }
    const a=FloorSurvey.position(room.id,station.at),b=FloorSurvey.position(room.id,station.to);
    const native=axes(Math.atan2(b[0]-a[0],b[1]-a[1]),radians(station.pitch));
    const head=HouseFloor3D.heading(),user=axes(Math.atan2(head.dx,head.dz),head.pitch);
    const f=Math.tan(radians(head.verticalFov/2)),recorded=Math.tan(radians(station.photoFov/2));
    const delta=[];let detail=0,outsidePhoto=0,previous;
    for(let y=8;y<out.height;y+=6)for(let x=8;x<out.width;x+=6){
      const dx=(2*(x+.5)/out.width-1)*f*out.width/out.height,dy=(1-2*(y+.5)/out.height)*f;
      const ray=user.forward.clone().addScaledVector(user.right,dx).addScaledVector(user.up,dy);
      const depth=ray.dot(native.forward);
      if(depth<=0)continue;
      const u=.5+.5*ray.dot(native.right)/(depth*recorded*source.width/source.height);
      const v=.5-.5*ray.dot(native.up)/(depth*recorded);
      if(u<.018||u>.982||v<.018||v>.982)outsidePhoto++;
      if(u<.085||u>.915||v<.085||v>.915)continue;
      const sx=u*source.width-.5,sy=v*source.height-.5,px=Math.floor(sx),py=Math.floor(sy);
      const at=4*(py*source.width+px),offset=4*(y*out.width+x),tx=sx-px,ty=sy-py;
      let error=0;
      for(let c=0;c<3;c++){
        const upper=(1-tx)*src[at+c]+tx*src[at+4+c];
        const lower=(1-tx)*src[at+4*source.width+c]+tx*src[at+4*source.width+4+c];
        error+=Math.abs(pixels[offset+c]-((1-ty)*upper+ty*lower));
      }
      delta.push(error/3);
      if(previous!==undefined && Math.abs(src[at]-previous)>12)detail++;previous=src[at];
    }
    return {image:station.image,count:delta.length,detail,outsidePhoto,mean:delta.reduce((a,b)=>a+b,0)/delta.length};
  },index);
}

async function main(){
  const url=process.argv[2]||pathToFileURL(path.join(__dirname,"../index.html")).href;
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:1250,height:840}});
    const errors=[];page.on("pageerror",err=>errors.push(err.message));
    await page.goto(url+"?modelo=sala#terraza-entrada");
    const ready=()=>page.waitForFunction(()=>!document.querySelector("#pictures").hasAttribute("aria-busy") &&
      !document.querySelector("#save-model").disabled && !document.querySelector("#floor-model").hidden);
    await ready();
    const cameras=page.locator("#model-cameras button"),canvas=page.locator("#floor-model");
    assert.equal(await cameras.count(),4);
    for(let i=0;i<4;i++){
      await cameras.nth(i).click();await ready();
      for(const pose of ["anchor","turned"]){
        if(pose==="turned")for(let k=0;k<6;k++)await canvas.press("ArrowRight");
        const result=await registration(page,i);
        assert(result.count>350 && result.detail>20,JSON.stringify(result));
        assert(result.mean<7,JSON.stringify(result));
        if(pose==="anchor")assert.equal(result.outsidePhoto,0,"Opening corners must show the source photo");
        console.log(result.image,pose,"mean RGB error",result.mean.toFixed(2));
      }
      for(let k=0;k<18;k++)await canvas.press("Shift+ArrowRight");
      assert.equal(await page.evaluate(()=>HouseFloor3D.photoCoverage()),null);
      await canvas.press("Home");
      assert(await page.evaluate(()=>HouseFloor3D.photoCoverage()?.atCenter));
    }
    await cameras.first().click();await ready();
    const before=await page.evaluate(()=>HouseFloor3D.capture());
    await page.getByLabel("Canasta portátil",{exact:true}).uncheck();await ready();
    assert.notEqual(await page.evaluate(()=>HouseFloor3D.capture()),before);
    await page.locator('#floor [data-slot="color"] [data-color="T1"]').click();await ready();
    assert((await registration(page,0)).mean<7);
    await page.setViewportSize({width:390,height:844});await canvas.scrollIntoViewIfNeeded();
    assert((await registration(page,0)).mean<7);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
