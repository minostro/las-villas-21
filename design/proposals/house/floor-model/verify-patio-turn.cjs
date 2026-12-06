// Sweep the public viewer through a full revolution at eye height. An output
// directory is optional: node verify-patio-turn.cjs URL /tmp/terrace-review
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const roomId = "terraza-entrada";
const divisions = 24;
const keyStep = .075;

function pressRepeatedly(canvas,key,count){
  return canvas.evaluate((el,{key,count})=>{
    for(let i=0;i<count;i++)el.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true}));
  },{key,count});
}

async function levelCamera(page,canvas){
  await canvas.press("Home");
  const pitch=await page.evaluate(()=>HouseFloor3D.heading().pitch);
  const steps=Math.round(pitch/keyStep);
  await pressRepeatedly(canvas,steps>0?"ArrowDown":"ArrowUp",Math.abs(steps));
}

const yawSteps = step => Math.round(step*2*Math.PI/divisions/keyStep);

async function checkOpeningDrag(page,canvas){
  await canvas.press("Home");await canvas.scrollIntoViewIfNeeded();
  const box=await canvas.boundingBox(),fov=await page.evaluate(()=>HouseFloor3D.heading().verticalFov);
  const x=box.x+box.width*.5,y=box.y+box.height*.52;
  await page.mouse.move(x,y);await page.mouse.down();
  try{
    await page.mouse.move(x+2*box.height/fov,y);
    assert.equal(await page.evaluate(()=>HouseFloor3D.photoCoverage()?.kind),"anchor","A small native-scale drag should keep the opening photo visible");
    await page.mouse.move(x+9*box.height/fov,y);
    assert.notEqual(await page.evaluate(()=>HouseFloor3D.photoCoverage()?.kind),"anchor","The opening photo should fade into registered scenery before its border crosses the view");
  }finally{await page.mouse.up();}
}

async function observe({stationIndex, captureThumbnail}) {
  const room = "terraza-entrada";
  const record = FloorSurvey.rooms[room];
  const camera = record.cameras[stationIndex];
  const [x,z] = FloorSurvey.position(room, camera.at);
  const position = new THREE.Vector3(x, camera.eye, z);
  const head = HouseFloor3D.heading();
  const yaw = Math.atan2(head.dx, head.dz);
  const forward = new THREE.Vector3(head.dx*Math.cos(head.pitch),Math.sin(head.pitch),head.dz*Math.cos(head.pitch));
  const right = new THREE.Vector3(-Math.cos(yaw),0,Math.sin(yaw));
  const up = new THREE.Vector3().crossVectors(right,forward);
  const bearing = (Math.round(yaw*180/Math.PI) + 360) % 360;
  const coverage = HouseFloor3D.photoCoverage();
  const surfaces=window.terracePhotoSurfaces || [];
  const surface = surfaces.find(item => item.id === coverage?.surfaceId);
  function corners(item) {
    return item.corners.map(([px,h,py])=>{
      const [x,z]=FloorSurvey.position(room,[px,py]);return new THREE.Vector3(x,h,z);
    });
  }
  // The actual raster from the live renderer is the source of every readback.
  const rendered = new Image();
  rendered.src = HouseFloor3D.capture();
  await rendered.decode();
  const proof = document.createElement("canvas");
  proof.width=rendered.width;proof.height=rendered.height;
  const ctx=proof.getContext("2d",{willReadFrequently:true});
  ctx.drawImage(rendered,0,0);
  const visible = ctx.getImageData(0,0,proof.width,proof.height);
  const outline = record.model.outline.map(point=>FloorSurvey.position(room,point));
  let distanceToWall = Infinity;
  for(let i=0;i<outline.length;i++){
    const a=outline[i], b=outline[(i+1)%outline.length], ex=b[0]-a[0], ez=b[1]-a[1];
    const cross=head.dx*ez-head.dz*ex;
    if(Math.abs(cross)<.00001)continue;
    const ax=a[0]-x, az=a[1]-z;
    const distance=(ax*ez-az*ex)/cross, along=(ax*head.dz-az*head.dx)/cross;
    if(distance>0 && along>=0 && along<=1)distanceToWall=Math.min(distance,distanceToWall);
  }
  const observation={
    bearing, distanceToWall:+distanceToWall.toFixed(2), kind:coverage?.atCenter?(coverage.kind==="surface"?"surface":"station"):"model",
    image:coverage?.image, original:coverage?.original, label:coverage?.label,
    source:coverage?.sources, id:coverage?.surfaceId,
    caption:document.querySelector("#caption").textContent
  };
  // A metadata-only fix could label a blurry close-up as reconstruction and
  // still draw the same enlarged photograph. Probe the actual pixels even
  // when the caption says the renderer has switched to the geometry.
  const centerRay=new THREE.Ray(position,forward);
  const nearGrille=!surface && distanceToWall<.45 && surfaces.find(item=>{
    if(!/celosía/i.test(item.label))return false;
    const [a,b,c,d]=corners(item), hit=new THREE.Vector3();
    return (centerRay.intersectTriangle(a,b,c,false,hit) || centerRay.intersectTriangle(a,c,d,false,hit))
      && hit.distanceTo(position)<.45;
  });
  const reference=surface || nearGrille;
  if(reference){
    // Reproject independently of the scene mesh using the survey corner
    // coordinates. The two triangles use BL, BR, TR, TL photograph order.
    window.turnProofTextures ??= new Map();
    if(!window.turnProofTextures.has(reference.image)){
      const texture=new Image(),url="../../../"+reference.image;
      texture.src=window.houseFiles?.[url] || url;await texture.decode();
      const c=document.createElement("canvas");c.width=texture.width;c.height=texture.height;
      const t=c.getContext("2d");t.drawImage(texture,0,0);
      // Check the materials actually selected on the fresh room page if the
      // house has painted finishes for this feature.
      const finish=window.houseRooms.find(item=>item.id===room)?.defaultPaint;
      const paint=finish && typeof ExteriorPaint!=="undefined" && ExteriorPaint.rectified[reference.id];
      if(paint){
        t.save();t.globalCompositeOperation="source-atop";
        HouseRender.applyPhotoPaint(t,c,paint,finish);t.restore();
      }
      window.turnProofTextures.set(reference.image,t.getImageData(0,0,c.width,c.height));
    }
    const texture=window.turnProofTextures.get(reference.image), points=corners(reference);
    if(nearGrille)observation.grilleProbe=reference.id;
    const half=Math.tan(head.verticalFov*Math.PI/360);
    const errors=[], original=[], seen=[], horizontalUV=[];
    for(let row=-5;row<=5;row++)for(let col=-5;col<=5;col++){
      const sx=Math.floor(proof.width*(.5+col*.021)), sy=Math.floor(proof.height*(.5+row*.021));
      const ray=new THREE.Ray(position,forward.clone()
        .addScaledVector(right,(2*(sx+.5)/proof.width-1)*half*proof.width/proof.height)
        .addScaledVector(up,(1-2*(sy+.5)/proof.height)*half).normalize());
      for(const [a,b,c,upper] of [[0,1,2,false],[0,2,3,true]]){
        const hit=new THREE.Vector3();
        if(!ray.intersectTriangle(points[a],points[b],points[c],false,hit))continue;
        const weights=THREE.Triangle.getBarycoord(hit,points[a],points[b],points[c],new THREE.Vector3());
        const u=upper?weights.y:weights.y+weights.z, v=upper?weights.y+weights.z:weights.z;
        if(row===0 && col===0)observation.centerUV=[u,v].map(value=>+value.toFixed(5));
        if(row===0 && Math.abs(col)<=1)horizontalUV.push([sx,u*texture.width,v*texture.height]);
        if(Math.min(u,1-u,v,1-v)<.015)break;
        const tx=Math.min(texture.width-1,Math.floor(u*texture.width)),ty=Math.min(texture.height-1,Math.floor((1-v)*texture.height));
        const ti=4*(ty*texture.width+tx),di=4*(sy*proof.width+sx);
        if(texture.data[ti+3]<245)break;
        const expected=Array.from(texture.data.slice(ti,ti+3)),actual=Array.from(visible.data.slice(di,di+3));
        errors.push(expected.reduce((sum,c,i)=>sum+Math.abs(c-actual[i]),0)/3);
        original.push(expected);seen.push(actual);break;
      }
    }
    errors.sort((a,b)=>a-b);
    // Compare the same pixels against unrelated positions from the very same
    // texture. Flat white walls alone can't prove that the landmarks lined up.
    let shuffled=0;
    for(let i=0;i<seen.length;i++){
      const other=original[(i+Math.floor(seen.length*.43))%seen.length];
      shuffled+=seen[i].reduce((sum,c,j)=>sum+Math.abs(c-other[j]),0)/3;
    }
    observation.pixelSamples=errors.length;
    if(horizontalUV.length>=2){
      const [a,b]=[horizontalUV[0],horizontalUV.at(-1)];
      const coveredTexels=Math.hypot(a[1]-b[1],a[2]-b[2]);
      if(coveredTexels>0)observation.screenPixelsPerTexel=+((b[0]-a[0])/coveredTexels).toFixed(2);
    }
    if(errors.length){
      observation.medianError=+errors[Math.floor(errors.length/2)].toFixed(2);
      observation.meanError=+(errors.reduce((a,b)=>a+b)/errors.length).toFixed(2);
      observation.shuffledError=+(shuffled/errors.length).toFixed(2);
    }
  }
  if(captureThumbnail){
    const c=document.createElement("canvas");c.width=260;c.height=180;
    const g=c.getContext("2d");g.fillStyle="#edeae5";g.fillRect(0,0,c.width,c.height);
    const scale=Math.min(c.width/proof.width,c.height/proof.height),w=proof.width*scale,h=proof.height*scale;
    g.drawImage(proof,(c.width-w)/2,(c.height-h)/2,w,h);
    observation.thumb=c.toDataURL("image/jpeg",.94);
    if(surface && distanceToWall>1.5)observation.native=rendered.src;
  }
  return observation;
}

async function contactSheet(page,station,samples,out){
  const uri=await page.evaluate(async({station,shots})=>{
    const canvas=document.createElement("canvas"),tileW=260,tileH=208,columns=4;
    canvas.width=columns*tileW;canvas.height=34+tileH*Math.ceil(shots.length/columns);
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#f8f6f1";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle="#252823";ctx.font="17px sans-serif";ctx.fillText(station,10,23);
    for(const [i,shot] of shots.entries()){
      const img=new Image();img.src=shot.thumb;await img.decode();
      const x=(i%columns)*tileW,y=34+Math.floor(i/columns)*tileH;
      ctx.drawImage(img,x,y);ctx.font="13px sans-serif";ctx.fillStyle="#252823";
      const text=shot.kind==="surface"?shot.label:shot.kind==="station"?"Foto de apertura":"Reconstrucción";
      ctx.fillText(shot.bearing+"° · "+text,x+5,y+198,tileW-10);
    }
    return canvas.toDataURL("image/jpeg",.93);
  },{station,shots:samples.filter(s=>s.thumb)});
  await fs.writeFile(out,Buffer.from(uri.split(",")[1],"base64"));
}

async function checkFloorBesidePhoto(page,cameras,results,ready){
  // Choose a documented wall with a clear foreground. Changing paving should
  // reach that foreground while preserving the photographed feature above it.
  const choices=results.flatMap((entry,stationIndex)=>entry.samples.map((s,step)=>({...s,step,stationIndex})));
  const target=choices.filter(s=>s.kind==="surface" && s.pixelSamples>=15 && s.medianError<15 && s.distanceToWall>2)
    .sort((a,b)=>b.distanceToWall-a.distanceToWall)[0];
  assert(target,"No photographed wall can be checked with the floor in front of it");
  await cameras.nth(target.stationIndex).click();await ready();
  const canvas=page.locator("#floor-model");
  await levelCamera(page,canvas);
  await pressRepeatedly(canvas,"ArrowRight",yawSteps(target.step));
  const rawBefore=await page.evaluate(()=>HouseFloor3D.capture());
  await page.locator('#floor [data-slot="color"] [data-color="T1"]').click();await ready();
  const delta=await page.evaluate(async({rawBefore,id})=>{
    const coverage=HouseFloor3D.photoCoverage();
    const [before,after]=await Promise.all([rawBefore,HouseFloor3D.capture()].map(async url=>{
      const img=new Image();img.src=url;await img.decode();
      const c=document.createElement("canvas");c.width=img.width;c.height=img.height;
      const g=c.getContext("2d");g.drawImage(img,0,0);
      return g.getImageData(0,0,c.width,c.height);
    }));
    function changedIn(y1,y2){
      let total=0,changed=0;
      for(let y=Math.floor(after.height*y1);y<after.height*y2;y+=4)for(let x=0;x<after.width;x+=4){
        const idx=4*(y*after.width+x);
        const difference=[0,1,2].reduce((sum,c)=>sum+Math.abs(after.data[idx+c]-before.data[idx+c]),0)/3;
        if(difference>9)changed++;
        total++;
      }
      return changed/total;
    }
    return {sameSurface:coverage?.surfaceId===id,upper:changedIn(.02,.42),lower:changedIn(.73,.98)};
  },{rawBefore,id:target.id});
  assert(delta.sameSurface,"Changing the tiles moved the camera away from the photographed surface");
  assert(delta.lower>.04 && delta.upper<.02,"Floor control altered the wrong pixels: "+JSON.stringify(delta));
  console.log("Tile change alongside",target.id,JSON.stringify(delta));
  await page.locator("#original").click();
  await page.waitForFunction(()=>!document.querySelector("#pictures").hasAttribute("aria-busy") && document.querySelector("#floor-model").hidden);
  const faithfulOriginal=await page.locator("#current").evaluate(async(canvas,path)=>{
    const img=new Image(),url="../../../"+path;
    img.src=window.houseFiles?.[url]||url;await img.decode();
    if(canvas.width!==img.naturalWidth || canvas.height!==img.naturalHeight)return false;
    const c=document.createElement("canvas");c.width=img.width;c.height=img.height;
    const g=c.getContext("2d");g.drawImage(img,0,0);
    const before=g.getImageData(0,0,c.width,c.height).data;
    const after=canvas.getContext("2d").getImageData(0,0,c.width,c.height).data;
    for(let i=0;i<before.length;i+=641)if(Math.abs(before[i]-after[i])>2)return false;
    return true;
  },target.original);
  assert(faithfulOriginal,"Ver original must open the native source frame of the currently visible landmark");
  await page.locator("#original").click();await ready();
  assert.equal(await page.evaluate(()=>HouseFloor3D.photoCoverage()?.surfaceId),target.id,"Return to the same landmark");
}

async function main(){
  const url=process.argv[2]||pathToFileURL(path.join(__dirname,"../index.html")).href;
  const output=process.argv[3];
  if(output)await fs.mkdir(output,{recursive:true});
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try {
    const page=await browser.newPage({viewport:{width:1250,height:850}});
    const problems=[];
    page.on("pageerror",error=>problems.push(error.message));
    await page.goto(url+"?modelo=sala#"+roomId);
    const ready=()=>page.waitForFunction(()=>!document.querySelector("#pictures").hasAttribute("aria-busy") &&
      !document.querySelector("#save-model").disabled && !document.querySelector("#floor-model").hidden);
    await ready();
    const cameras=page.locator("#model-cameras button"),results=[];
    assert.equal(await cameras.count(),4);
    for(let i=0;i<await cameras.count();i++){
      await cameras.nth(i).click();await ready();
      const station=await cameras.nth(i).innerText();
      const canvas=page.locator("#floor-model");
      await checkOpeningDrag(page,canvas);
      await levelCamera(page,canvas);
      let previous=0;
      const samples=[];
      for(let step=0;step<divisions;step++){
        const presses=yawSteps(step);
        await pressRepeatedly(canvas,"ArrowRight",presses-previous);
        previous=presses;
        samples.push(await page.evaluate(observe,{stationIndex:i,captureThumbnail:!!output && step%2===0}));
      }
      if(output){
        const name="camera-"+(i+1);
        await contactSheet(page,station,samples,path.join(output,name+".jpg"));
        const shot=samples.filter(s=>s.native && s.pixelSamples>=15 && s.medianError<15)
          .sort((a,b)=>(b.shuffledError-b.meanError)-(a.shuffledError-a.meanError))[0];
        if(shot)await fs.writeFile(path.join(output,name+"-"+shot.bearing+"deg-full.jpg"),Buffer.from(shot.native.split(",")[1],"base64"));
      }
      samples.forEach(s=>{delete s.thumb;delete s.native;});
      results.push({station,samples});
      const human=samples.map(s=>s.kind==="surface"?"S":s.kind==="station"?"F":"·").join("");
      const viable=samples.filter(s=>s.distanceToWall>=.45),photographic=viable.filter(s=>s.kind!=="model");
      console.log(station+"   "+human+"   "+photographic.length+"/"+viable.length+" bearings at least 45 cm from a wall");
    }
    if(output)await fs.writeFile(path.join(output,"bearings.json"),JSON.stringify(results,null,2));
    for(const {station,samples} of results){
      const viable=samples.filter(s=>s.distanceToWall>=.45);
      const surfaces=viable.filter(s=>s.kind==="surface");
      assert(viable.length>=divisions-2,station+" appears to have been clamped against the provisional footprint boundary");
      assert(surfaces.length>=2,station+" needs photographed world surfaces beyond its opening frame");
      assert(viable.filter(s=>s.kind!=="model").length>=.8*viable.length,station+" has lost documented eye-level directions");
      for(const shot of surfaces){
        assert(shot.id&&shot.label&&shot.image&&shot.original&&Array.isArray(shot.source)&&shot.source.length,station+" missing photographic attribution");
        assert(shot.caption.includes(shot.label) && shot.source.every(item=>shot.caption.includes(item)),station+" missing visible source or landmark");
      }
      const faithful=surfaces.filter(s=>s.pixelSamples>=15 && s.medianError<15);
      assert(faithful.length>=Math.ceil(surfaces.length/2),station+" source pixels fail to line up with the visible mesh");
    }
    const allSurfaces=results.flatMap(r=>r.samples).filter(s=>s.kind==="surface");
    const visitFrames=allSurfaces.filter(s=>s.source.some(label=>/IMG_\d+.*\d{1,2}:\d{2}/i.test(label)));
    assert(new Set(visitFrames.map(s=>s.original)).size>=2,"The visible landmarks should trace to multiple timestamped frames of the visit");
    for (const original of new Set(allSurfaces.map(s=>s.original))){
      assert(await page.evaluate(async path=>{
        const img=new Image(), url="../../../"+path;
        img.src=window.houseFiles?.[url]||url;
        await img.decode();return img.naturalWidth>0;
      },original),"The full frame behind a landmark must be available as photographic evidence");
    }
    assert(allSurfaces.some(s=>s.pixelSamples>=25 && s.shuffledError>s.meanError+5),"No spatially registered photographic detail was visible");
    const observedIds=new Set(allSurfaces.filter(s=>s.pixelSamples>=15 && s.medianError<15).map(s=>s.id));
    for (const landmark of ["cancela-hoja","armario-puerta","front-door","kitchen-door","side-tree"]) {
      assert(observedIds.has(landmark),landmark+" should be visibly registered on a real camera turn");
    }
    // Rays pointing in nearly the same direction from different camera
    // positions must register different source coordinates on a shared wall.
    // A camera-centred panorama repeated at every station cannot pass.
    const parallax=[];
    for(let i=0;i<results.length;i++)for(let j=i+1;j<results.length;j++){
      for(const a of results[i].samples)for(const b of results[j].samples){
        if(!a.id || a.id!==b.id || !a.centerUV || !b.centerUV)continue;
        if(Math.min(a.distanceToWall,b.distanceToWall)<.45 || Math.max(a.screenPixelsPerTexel,b.screenPixelsPerTexel)>8)continue;
        if(a.pixelSamples<15 || b.pixelSamples<15 || a.medianError>=15 || b.medianError>=15)continue;
        const angle=Math.abs((a.bearing-b.bearing+540)%360-180);
        const offset=Math.hypot(a.centerUV[0]-b.centerUV[0],a.centerUV[1]-b.centerUV[1]);
        if(angle<=8 && offset>.08)parallax.push([i+1,j+1,a.id,angle,+offset.toFixed(2)]);
      }
    }
    assert(parallax.length,"No shared photographed landmark shifted across the visible mesh between camera stations");
    console.log("Photographic parallax (stations, surface, degrees apart, normalized image displacement)",parallax[0]);
    await checkFloorBesidePhoto(page,cameras,results,ready);
    const blurredGrille=allSurfaces.filter(s=>/celosía/i.test(s.label) && s.screenPixelsPerTexel>5)
      .sort((a,b)=>b.screenPixelsPerTexel-a.screenPixelsPerTexel)[0];
    assert(!blurredGrille,"A close-up magnifies a photographed grille into blurry squares: "+JSON.stringify(blurredGrille));
    const mislabeled=results.flatMap(r=>r.samples).find(s=>s.grilleProbe && s.screenPixelsPerTexel>8
      && s.pixelSamples>=25 && s.meanError<10 && s.shuffledError>s.meanError+10);
    assert(!mislabeled,"The simulated close-up still draws the enlarged photograph: "+JSON.stringify(mislabeled));
    assert.deepEqual(problems,[]);
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
