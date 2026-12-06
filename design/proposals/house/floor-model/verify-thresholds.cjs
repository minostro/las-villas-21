const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1250,height:850}});
 await p.goto((process.argv[2]||require("node:url").pathToFileURL(require("node:path").join(__dirname,"../index.html")).href)+'#principal');
 await p.evaluate(()=>{THREE.Scene.prototype.onBeforeRender=function(renderer,scene,camera){window.testScene=scene;window.testCamera=camera;};});
 const ready=async()=>await p.waitForFunction(()=>!document.getElementById('save-model').disabled&&!document.getElementById('floor-model').hidden,{},{timeout:20000});
 const levels=['vestibulo','buhardilla','trastero','principal'];
 for(const id of levels){
   await p.selectOption('#room',id);await p.getByRole('button',{name:'Planta en 3D',exact:true}).click();await ready();
   const res=await p.evaluate((active)=>{
     const level=FloorSurvey.rooms[active].level;
     const area=poly=>Math.abs(poly.reduce((sum,a,i)=>{const b=poly[(i+1)%poly.length];return sum+a[0]*b[1]-b[0]*a[1]},0))/2;
     const inside=(poly,p)=>{let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;};
     const members=Object.entries(FloorSurvey.rooms).filter(([,r])=>r.level===level);
     const triangles=[],floorTotals={},finishes={},out=[];
     for(const m of testScene.children.filter(o=>o.isMesh&&o.userData.roomId)){
       const g=m.geometry,v=g.attributes.position,n=g.attributes.normal,ix=g.index;
       for(let i=0;i<ix.count;i+=3){
         const idx=[0,1,2].map(j=>ix.getX(i+j));if(!idx.every(k=>n.getY(k)>.99&&v.getY(k)>.0-.003&&v.getY(k)<.00001))continue;
         const pts=idx.map(k=>[v.getX(k),v.getZ(k)]);triangles.push({pts,material:m.material.uuid,id:m.userData.roomId});
         if(!idx.every(k=>Math.abs(v.getY(k))<.00001))continue;
         const id=m.userData.roomId,poly=FloorSurvey.rooms[id].model.outline.map(s=>FloorSurvey.position(id,s));
         if(inside(poly,[pts.reduce((a,p)=>a+p[0],0)/3,pts.reduce((a,p)=>a+p[1],0)/3])){
           floorTotals[id]=(floorTotals[id]||0)+area(pts);
           finishes[id]=m.material.uuid;
         }
       }
     }
     const spans=[];
     for(const [id,r] of members){
       const metric=p=>FloorSurvey.position(id,p),poly=r.model.outline.map(metric);
       if(!r.model.steps&&!r.stairwell){const actual=floorTotals[id]||0,design=area(poly);out.push({id,area:+design.toFixed(3),err:+Math.abs(actual-design).toFixed(5)});}
       const symbs=[...(r.openings||[]),...(r.model.doors||[]).map(s=>({type:'door',segment:s.slice(0,2)})),...(r.model.gaps||[]).map(segment=>({type:'gap',segment}))];
       for(const s of symbs){
         if(s.sill>.035||s.type==='window'||s.type==='gate')continue;
         const [a,b]=s.segment.map(metric),dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),u=[dx/length,dz/length];
         spans.push({id,a,b,u,length});
       }
     }
     const pairs=[],seen=new Set();
     for(const x of spans)for(const y of spans){
       if(x.id>=y.id||Math.abs(x.u[0]*y.u[1]-x.u[1]*y.u[0])>.05)continue;
       const n=[-x.u[1],x.u[0]],v=[y.a[0]-x.a[0],y.a[1]-x.a[1]],dist=v[0]*n[0]+v[1]*n[1];
       if(Math.abs(dist)>.60)continue;
       const projections=[y.a,y.b].map(p=>(p[0]-x.a[0])*x.u[0]+(p[1]-x.a[1])*x.u[1]);
       const lo=Math.max(0,Math.min(...projections)),hi=Math.min(x.length,Math.max(...projections));
       if(hi-lo<.25)continue;
       const t=lo+(hi-lo)*.4381,key=x.id+' / '+y.id+' '+Math.round(x.a[0]+t*x.u[0])+','+Math.round(x.a[1]+t*x.u[1]);
       if(seen.has(key))continue;seen.add(key);
       const misses=[];
       for(const fraction of [.08,.22,.38,.50,.62,.78,.92]){
         // Shared clear faces meet exactly at open walk-throughs. Probe
         // the seam from both sides along the entire opening in that case.
         const flush=Math.abs(dist)<.003;
         const along=flush?lo+(hi-lo)*fraction:t;
         const across=flush?(fraction-.499)*.02:dist*fraction;
         const point=[x.a[0]+along*x.u[0]+across*n[0],x.a[1]+along*x.u[1]+across*n[1]];
         const covering=triangles.filter(tr=>inside(tr.pts,point));
         // Either side supplies its own selected floor finish up to the join.
         const tiled=covering.some(tr=>!finishes[tr.id]||finishes[tr.id]===tr.material);
         if(!tiled)misses.push(fraction);
       }
       pairs.push({key,depth:+Math.abs(dist).toFixed(3),misses});
     }
     return {level,out,pairs};
   },id);
   for(const room of res.out)assert(room.err<.003,room.id+" floor area differs from the footprint");
   for(const pair of res.pairs)assert.deepEqual(pair.misses,[],pair.key+" floor or material gap");
   const expected={ground:8,first:8,attic:1,cellar:0};
   assert.equal(res.pairs.length,expected[res.level],res.level+" surveyed threshold count");
   console.log(res.level,res.out.length+" floor polygons,",res.pairs.length*7+" threshold samples");
 }
 const can=p.locator('#floor-model');await can.scrollIntoViewIfNeeded();
 const bb=await can.boundingBox(),before=await p.evaluate(()=>testCamera.top);
 await p.mouse.move(bb.x+bb.width*.5,bb.y+bb.height*.55);await p.mouse.wheel(0,-120);
 await p.waitForFunction(outer=>testCamera.top<outer,before);
 const pos=await p.evaluate(()=>{
   const [x,z]=FloorSurvey.position('principal',[726,284]),p=new THREE.Vector3(x,.65,z).project(testCamera),rect=document.getElementById('floor-model').getBoundingClientRect();
   document.getElementById('floor-model').addEventListener('floor-room-select',e=>{window.hitRoom=e.detail.roomId},{once:true});
   return [rect.left+(p.x+1)*rect.width/2,rect.top+(1-p.y)*rect.height/2];
 });
 await p.mouse.click(...pos);await p.waitForFunction(()=>window.hitRoom==='principal');await ready();
 assert(await p.evaluate(()=>testCamera.isPerspectiveCamera));const fov=await p.evaluate(()=>testCamera.fov);
 await can.press('+');await p.waitForFunction(n=>testCamera.fov<n,fov);
 console.log('real model floor/furniture click, overview wheel, perspective keyboard zoom OK');
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1)});
