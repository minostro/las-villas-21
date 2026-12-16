"use strict";
// One scene for the dollhouse, orthographic wall studies and eye-level cameras.
window.StudioScene=function(canvas,roomId){
  const T=window.THREE,M=StudioModel,views=M.cameras(FloorSurvey.rooms[roomId]),config=M.rooms[roomId];
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,.1,8000),eye=new T.PerspectiveCamera(74,1,1,8000);
  const sun=new T.DirectionalLight(0xfff1d9,2.05);
  const hemi=new T.HemisphereLight(0xfffcf7,0xdac5a9,1.86);
  const bounce=new T.DirectionalLight(0xfffaf2,.72);
  bounce.position.set(200,180,-320);
  sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.0003;sun.shadow.normalBias=.65;
  scene.add(hemi,bounce,sun,sun.target);
  const mark=new T.Group();
  const cube=new T.BoxGeometry(),selection=new T.LineSegments(new T.EdgesGeometry(cube),new T.LineBasicMaterial({color:0x147151,transparent:true,opacity:.76,depthTest:false}));
  selection.renderOrder=8;mark.add(selection);scene.add(mark);
  const root=new T.Group();scene.add(root);
  let walls=[],parts=[],ceiling,camera=ortho,room,mode='',view=0,modelKey='',active;
  let zoom=1,yaw=config.yaw,pitch=.84,pos=[0,0],offset=[0,0],walking=false;
  const live=new Set(),own=o=>{live.add(o);return o};
  function solid(color,params={}){
    return own(new T.MeshStandardMaterial({color,roughness:.84,...params}));
  }
  function box(parent,w,h,d,x,y,z,mat,shadow=true){
    const obj=new T.Mesh(cube,mat);
    obj.scale.set(w,h,d);obj.position.set(x,y,z);obj.castShadow=shadow;obj.receiveShadow=true;
    parent.add(obj);return obj;
  }
  function tile(data,w,h){
    if(!data)return solid(0xcbbb9d);
    const tex=own(new T.CanvasTexture(data.image));
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(w/data.w,h/data.d);
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    return solid(0xffffff,{map:tex});
  }
  function foldingBed(group,o){
    const {w,h,d}=o,{closed,mattressW:mw,mattressD:md}=M.wallBed;
    const edge=solid(0xbd9263),panel=solid(0xf1e8d9),linen=solid(0xf9f4ea);
    const back=-d/2,front=d/2;
    for(const side of [-1,1])box(group,3,h,closed,side*(w-3)/2,h/2,back+closed/2,edge);
    box(group,w-6,h,2,0,h/2,back+1,panel);
    box(group,w-6,3,closed,0,h-1.5,back+closed/2,edge);
    box(group,w-6,8,closed,0,4,back+closed/2,edge);
    if(!o.down){
      box(group,w-7,h-12,3,0,h/2+2.5,front-2.5,panel);
      box(group,26,2,1.5,0,150,front-.75,solid(0x6c5439));
      return;
    }
    const centre=front-md/2;
    for(const side of [-1,1]){
      box(group,4,29,4,side*(mw/2-4),14.5,front-9,edge);
      box(group,4,29,4,side*(mw/2-4),14.5,back+30,edge);
    }
    box(group,mw+5,5,md,0,31.5,centre,edge);
    box(group,mw,17,md,0,42.5,centre,linen);
    box(group,mw+2,6,md-49,0,53,centre+24.5,solid(0xa2b6a3));
    box(group,mw+3,3,13,0,56,front-md+56,linen);
    const pillow=new T.Mesh(own(new T.SphereGeometry(1,24,12)),linen);
    pillow.scale.set(32,7,17);pillow.position.set(0,55,front-md+23);group.add(pillow);
  }
  function object(o){
    const group=new T.Group(),k=o.kind;
    const color=StudioPlan.colors[o.finish],wood=color||'#aa7546';
    if(k==='wallbed'){
      foldingBed(group,o);
    }else if(k==='partition'){
      box(group,o.w,o.h,o.d,0,o.h/2,0,solid(RoomPaint.tones.get(room.paint.walls).color));
    }else if(k==='lamp'){
      const r=Math.min(o.w,o.d);
      box(group,3,o.h*.85,3,0,o.h*.425,0,solid(0x947447));
      box(group,r*.6,3,r*.6,0,1.5,0,solid(0x564836));
      const shade=new T.Mesh(own(new T.CylinderGeometry(r*.37,r*.5,o.h*.22,32)),solid(color||'#fff0cd',{emissive:0x51381a}));
      shade.position.y=o.h*.89;group.add(shade);
    }else{
      const type={double:'bed',shelves:'cabinet'}[k]||k;
      const fittedDesk=k==="desk"&&o.fixed&&roomId==="flexible";
      const source=k==="desk"&&!fittedDesk?"invitados":roomId;
      const part=HouseFurniture.build(T,{kind:type,w:o.w,d:o.d,h:o.h,label:k==="table"?o.label:M.kinds[k][0],color:color||'#bca77e',base:0,artwork:roomId,includeMirror:false},
        {roomId:source,state:{toggles:{}}});
      if(!part)return group;
      // Normalise native furniture meshes to the design envelope, including
      // raised fittings whose original builders use absolute elevations.
      const bounds=new T.Box3().setFromObject(part,true),size=bounds.getSize(new T.Vector3()),ctr=bounds.getCenter(new T.Vector3());
      // The built-in desk includes shelves above its 74 cm worktop.
      const factor=new T.Vector3(o.w/size.x,fittedDesk?1:o.h/size.y,o.d/size.z);
      part.scale.multiply(factor);
      part.position.sub(new T.Vector3(ctr.x,bounds.min.y,ctr.z).multiply(factor));
      const finish=color&&solid(wood);
      part.traverse(m=>{
        if(!m.isMesh)return;
        const key=m.material.name.split(" · ")[1]||"";
        if(color&&(k==='bed'||k==='double'?key===roomId:/honey|oak|walnut|cherry|weave/.test(key)))m.material=finish;
        m.castShadow=k!=='rug';m.receiveShadow=true;
      });
      group.add(part);
    }
    group.userData.id=o.id;
    group.userData.dimensions={w:o.w,d:o.d,h:o.h};
    group.position.set(o.x,o.z,o.y);group.rotation.y=-M.rad(o.a);
    return group;
  }
  function build(s,tiles){
    root.clear();live.forEach(o=>o.dispose());live.clear();
    HouseFurniture.dispose(T);
    const {w,d,h,thick:t}=s;
    const plaster=solid(RoomPaint.tones.get(s.paint.walls).color);
    const trim=solid(0xf3ebdf),wood=solid(0xb18253),edge=solid(0x917052);
    const glass=solid(0xc5dce1,{emissive:0x394644});
    box(root,w+2*t,8,d+2*t,w/2,-4,d/2,solid(0xc4bfb1),false);
    box(root,w,.45,d,w/2,-.21,d/2,tile(tiles.floor,w,d),false);
    ceiling=box(root,w,1,d,w/2,h+.6,d/2,solid(RoomPaint.tones.get(s.paint.ceiling).color),false);
    const band=tiles.wall&&M.band(s);
    walls=config.walls.map((_,side)=>{
      const g=new T.Group();root.add(g);
      const len=M.length(s,side);
      const strip=(start,end,low,top,near,far,mat,shadow=true)=>{
        if(end-start<=.01||top-low<=.01)return;
        const [x,z]=M.opening(s,{start,side},(end-start)/2,(near+far)/2);
        const a=end-start,b=far-near;
        return box(g,side%2?b:a,top-low,side%2?a:b,x,(low+top)/2,z,mat,shadow);
      };
      const wall=(a,b,lo,hi)=>{
        if(b<=a||hi<=lo)return;
        strip(a,b,lo,hi,-t,0,plaster,false);
        if(lo===0){
          strip(a,b,0,8,0,1.2,trim,false);
          if(band&&side===band.side){
            const x=Math.max(a,band.start),y=Math.min(b,band.end),top=Math.min(hi,band.high);
            if(y>x&&top>band.low)strip(x,y,band.low,top,0,1.4,tile(tiles.wall,y-x,top-band.low),false);
          }
        }
      };
      let cursor=side%2?0:-t;
      for(const hole of s.holes.filter(o=>o.side===side).sort((a,b)=>a.start-b.start)){
        const a=hole.start,b=a+hole.w,lo=hole.sill,hi=lo+hole.h;
        wall(cursor,a,0,h);wall(a,b,0,lo);wall(a,b,hi,h);
        cursor=Math.max(cursor,b);
        const panel=hole.kind==='door'?wood:glass;
        strip(a,b,lo,hi,-t*.65,-t*.55,panel,false);
        for(const y of [a,b])strip(y-2,y+2,lo,hi,-t,2,wood);
        strip(a-2,b+2,hi-3,hi+2,-t,2,wood);
        if(hole.kind==='window'){
          strip(a-2,b+2,lo-2,lo+2,-t,4,trim);
          strip((a+b)/2-2,(a+b)/2+2,lo,hi,-t*.8,-2,wood);
          for(let j=lo+8;j<hi;j+=8)strip(a,b,j,j+1,-t*.4,-t*.35,trim,false);
          if(!s.dressing)continue;
          const valance=roomId==="flexible";
          const dressing=valance?
            {kind:"roller",label:"Cenefa de tela",w:Math.min(len,hole.w+10),d:7,h:Math.min(30,hi-lo),base:Math.max(lo,Math.min(h-30,hi-22))}:
            {kind:"curtain",label:"Cortinas",w:Math.min(len,hole.w+23),d:13,h:Math.min(h-lo,hi-lo+25),base:Math.max(0,lo-8)};
          const curtains=HouseFurniture.build(T,dressing,{roomId});
          const [x,z]=M.opening(s,hole,hole.w/2,valance?6:12);
          curtains.position.set(x,0,z);curtains.rotation.y=[0,-Math.PI/2,Math.PI,Math.PI/2][side];
          g.add(curtains);
        }else{
          for(const l of [9,hole.w-10])strip(a+l,a+l+2,12,hi-15,-t*.5,0,edge);
          const knob=hole.reverse?a+9:b-9;
          strip(knob-3,knob+3,96,99,-t*.6,4,edge);
        }
      }
      wall(cursor,side%2?len:len+t,0,h);
      return g;
    });
    const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=128;
    const ctx=shadeCanvas.getContext('2d'),pixels=ctx.createImageData(128,128);
    for(let i=0;i<128*128;i++){
      const r=Math.max(Math.abs(i%128-64),Math.abs((i>>7)-64))/64;
      pixels.data.set([61,40,22,Math.min(80,(1-r)**2*750)],i*4);
    }
    ctx.putImageData(pixels,0,0);
    const shadow=own(new T.MeshBasicMaterial({map:own(new T.CanvasTexture(shadeCanvas)),transparent:true,depthWrite:false}));
    parts=s.items.map(o=>{
      const obj=object(o);root.add(obj);
      if(o.z===0&&o.kind!=='rug'){
        const pad=new T.Mesh(own(new T.PlaneGeometry(o.w+25,o.d+25)),shadow);
        pad.rotation.x=-Math.PI/2;pad.position.y=.15;obj.add(pad);
      }
      return obj;
    });
    const lightRange=Math.max(w,h,d)*1.4;
    sun.position.set(w*.15,lightRange*1.3,d*1.35);sun.target.position.set(w/2,0,d/2);
    Object.assign(sun.shadow.camera,{left:-lightRange,right:lightRange,top:lightRange,bottom:-lightRange,near:1,far:lightRange*4});
    sun.shadow.camera.updateProjectionMatrix();
  }
  function reset(){
    yaw=config.yaw;pitch=.84;zoom=1;offset=[0,0];
    if(!room)return;
    if(room.items.some(o=>o.kind==="wallbed"))yaw=.7;
    if(walking){
      const {x,y,dx,dy,pitch:p}=views[view];
      pos=[room.w*x,room.d*y];yaw=Math.atan2(dx*room.w,dy*room.d);pitch=M.rad(p);
    }
    if(mode==='elevation'){yaw=[0,-Math.PI/2,Math.PI,Math.PI/2][view];pitch=0;}
    render();
  }
  function render(){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!room||!width||!height)return;
    const {w,d,h}=room,aspect=width/height,el=mode==='elevation';
    if(Math.abs(canvas.width-width*renderer.getPixelRatio())>1||Math.abs(canvas.height-height*renderer.getPixelRatio())>1)
      renderer.setSize(width,height,false);
    const x=Math.sin(yaw),z=Math.cos(yaw);
    ceiling.visible=walking;
    const visible=[z>-.001,x<.001,z<.001,x>-.001];
    walls.forEach((g,i)=>g.visible=walking||(el?i===view:visible[i]));
    const selected=room.items.find(o=>o.id===active);
    mark.visible=!!selected&&!walking&&!el;
    if(mark.visible){
      mark.position.set(selected.x,selected.z+selected.h/2,selected.y);
      mark.rotation.y=-M.rad(selected.a);selection.scale.set(selected.w+.6,selected.h+.6,selected.d+.6);
    }
    parts.forEach((obj,i)=>{
      const o=room.items[i];
      const attached=M.attachedSide(room,o);
      obj.visible=el?M.visibleInElevation(room,o,view):
        walking||o.kind!=="fan"&&(attached===undefined||walls[attached].visible||o.kind==="desk");
    });
    if(walking){
      pos=[M.clamp(pos[0],4,w-4),M.clamp(pos[1],4,d-4)];
      camera=eye;eye.aspect=aspect;eye.fov=M.clamp(views[view].fov/zoom,32,96);
      eye.position.set(pos[0],views[view].eye,pos[1]);
      eye.lookAt(pos[0]+x,views[view].eye+Math.tan(pitch),pos[1]+z);
    }else{
      camera=ortho;
      const centre=new T.Vector3(w/2,h*.39,d/2);
      const r=3300;
      ortho.position.set(w/2+x*r*Math.cos(pitch),centre.y+r*Math.sin(pitch),d/2+z*r*Math.cos(pitch));
      ortho.lookAt(centre);
      const bounds=new T.Box3();
      for(const xx of [-room.thick,w+room.thick])for(const yy of [-10,h])for(const zz of [-room.thick,d+room.thick]){
        bounds.expandByPoint(ortho.worldToLocal(new T.Vector3(xx,yy,zz)));
      }
      const size=bounds.getSize(new T.Vector3()),c=bounds.getCenter(new T.Vector3());
      const half=Math.max(size.x/aspect,size.y)*.55/zoom;
      Object.assign(ortho,{left:c.x-half*aspect+offset[0],right:c.x+half*aspect+offset[0],top:c.y+half+offset[1],bottom:c.y-half+offset[1]});
    }
    camera.updateProjectionMatrix();renderer.render(scene,camera);canvas.dataset.ready="true";
  }
  function set(s,id,type,index,tiles,preview=false){
    const changed=type!==mode||view!==index;
    room=s;active=id;mode=type;view=index;walking=mode==="walk";
    const key=JSON.stringify([s.w,s.d,s.h,s.thick,s.holes,s.dressing,s.items.map(({x,y,a,...rest})=>rest),s.paint,tiles.floor?.key,tiles.wall?.key]);
    // While dragging, scale the mesh to the tentative envelope. Rebuild
    // detail such as wardrobe door counts only once, on release.
    if(key!==modelKey&&(!preview||changed||parts.length!==s.items.length)){build(s,tiles);modelKey=key}
    else parts.forEach((obj,i)=>{
      const o=s.items[i],base=obj.userData.dimensions;
      obj.scale.set(o.w/base.w,o.h/base.h,o.d/base.d);
      obj.position.set(o.x,o.z,o.y);obj.rotation.y=-M.rad(o.a);
    });
    if(changed)reset();else render();
  }
  function ray(e){
    const b=canvas.getBoundingClientRect(),raycaster=new T.Raycaster();
    raycaster.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera);
    return raycaster;
  }
  function pick(e){
    const hit=ray(e).intersectObjects(parts.filter(p=>p.visible),true).find(h=>!h.object.material.transparent);
    if(!hit)return null;
    let obj=hit.object;while(obj&&!obj.userData.id)obj=obj.parent;
    return obj?.userData.id;
  }
  function floor(e){
    const p=ray(e).ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
    return p&&[p.x,p.z];
  }
  function move(dx,dz){
    if(!walking)return;
    pos[0]=M.clamp(pos[0]+dz*Math.sin(yaw)-dx*Math.cos(yaw),4,room.w-4);
    pos[1]=M.clamp(pos[1]+dz*Math.cos(yaw)+dx*Math.sin(yaw),4,room.d-4);render();
  }
  function turn(dx,dy){
    if(mode==='elevation'){
      offset[0]-=dx*(ortho.right-ortho.left)/canvas.clientWidth;
      offset[1]+=dy*(ortho.top-ortho.bottom)/canvas.clientHeight;
    }else{
      yaw-=dx*.009;pitch=M.clamp(pitch+dy*.008,walking?-1.22:.13,1.53);
    }
    render();
  }
  new ResizeObserver(render).observe(canvas);
  return {set,reset,pick,floor,turn,move,scale:k=>{zoom=M.clamp(zoom*k,.5,3);render()}};
};
