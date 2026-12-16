"use strict";

// Geometry uses metres. X and Z follow the two axes of the floor-plan sheet.
// Y=0 is the finished floor of the level currently being inspected.
window.HouseFloor3D = (() => {
  const TAU = Math.PI * 2;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const mix = (a,b,t) => a+(b-a)*t;
  const plus = (p,v,d) => [p[0]+v[0]*d,p[1]+v[1]*d];
  const distance = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);
  const along = (a,b,t) => [mix(a[0],b[0],t),mix(a[1],b[1],t)];
  const direction = (a,b) => { const d=distance(a,b)||1; return [(b[0]-a[0])/d,(b[1]-a[1])/d]; };
  const signedArea = poly => poly.reduce((sum,p,i) => {
    const q=poly[(i+1)%poly.length]; return sum+p[0]*q[1]-q[0]*p[1];
  },0)/2;
  const atHeight = (p,y) => [p[0],y,p[1]];
  const tileImages = new Map();
  const kitchenJoinery={miel:0xad6828,claro:0xc5a27e,nogal:0x73513a,blanca:0xf4f4f4};
  let renderer, surface, observer, stage, planKey, cameraKey, run=0, frame=0, active=false;
  let camera, orbit, target, yaw=0, pitch=0, verticalFov=64;
  let currentId, currentIndex, canvasListeners;
  let renderWidth=0, renderHeight=0;

  // Keep the decoded catalogue swatches across camera and storey changes. The
  // GPU copies belong to the displayed storey and are released with its model.
  function tileImage(selection) {
    const key=JSON.stringify([selection.shape,selection.color,selection.second,selection.bond]);
    if(!tileImages.has(key)) {
      const job=RoomSurfaceGL.tile(selection).catch(e=>{tileImages.delete(key);throw e;});
      tileImages.set(key,job);
      if(tileImages.size>28)tileImages.delete(tileImages.keys().next().value);
    }
    return tileImages.get(key);
  }

  function bounds(points) {
    const x=points.map(p=>p[0]),z=points.map(p=>p[1]);
    return [Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)];
  }

  function projection(seg,a,b,tol) {
    // Match spans to outline edges in metres, including dimension-line offsets
    // of a few centimetres between the decoration and the measured wall face.
    const u=direction(a,b),length=distance(a,b);
    const t=[],s=[];
    for(const p of seg) {
      const x=p[0]-a[0],z=p[1]-a[1];t.push(u[0]*x+u[1]*z);s.push(u[0]*z-u[1]*x);
    }
    if(Math.max(Math.abs(s[0]),Math.abs(s[1]))>tol || Math.abs(s[1]-s[0])>tol*.7)return null;
    const lo=clamp(Math.min(...t),0,length),hi=clamp(Math.max(...t),0,length);
    return hi-lo>.025 ? [lo,hi] : null;
  }

  class Building {
    constructor(T,cutaway) {
      this.T=T; this.cutaway=cutaway; this.scene=new T.Scene();
      this.resources=new Set(); this.materials=new Map();this.tiles=new Map();this.tileJobs=[];
      this.disposed=false;this.pickMeshes=[];this.voids=[];this.windows=new Map();this.rooms=new Map();
    }
    own(resource) {this.resources.add(resource);return resource;}
    finish(name,color,extra={}) {
      if(!this.materials.has(name))this.materials.set(name,this.own(new this.T.MeshStandardMaterial({
        color,roughness:.82,metalness:0,...extra
      })));
      return this.materials.get(name);
    }
    tile(selection,fallback) {
      if(!selection || selection.active===false)return fallback;
      const key=JSON.stringify([selection.shape,selection.color,selection.second,selection.bond]);
      if(this.tiles.has(key))return this.tiles.get(key);
      const mat=this.finish('tile-'+key,0xffffff,{roughness:.78});
      this.tiles.set(key,mat);
      this.tileJobs.push(tileImage(selection).then(({image,metres})=>{
        if(this.disposed)return;
        const map=this.own(new this.T.CanvasTexture(image));
        map.colorSpace=this.T.SRGBColorSpace;
        map.wrapS=map.wrapT=this.T.RepeatWrapping;
        map.repeat.set(1/metres[0],1/metres[1]);map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
        mat.map=map;mat.needsUpdate=true;
      }));
      return mat;
    }
    group(id) {const g=new this.T.Group();g.userData.roomId=id;return g;}
    mesh(group,geometry,mat,shadow=true) {
      const mesh=new this.T.Mesh(this.own(geometry),mat);
      mesh.castShadow=shadow;mesh.receiveShadow=true;group.add(mesh);return mesh;
    }
    faces(group,faces,mat,shadow=true) {
      // Supply metre-scale UVs even on vertical and inclined faces.
      const pos=[],uv=[];
      for(const face of faces) {
        const [p,q,r]=face, d=new this.T.Vector3(...q).sub(new this.T.Vector3(...p));
        const n=d.cross(new this.T.Vector3(...r).sub(new this.T.Vector3(...p))).normalize();
        const horizontal=Math.abs(n.y)>.65,u=[-n.z,0,n.x];
        for(let i=1;i<face.length-1;i++)for(const v of [p,face[i],face[i+1]]) {
          pos.push(...v);
          uv.push(horizontal?v[0]:v[0]*u[0]+v[2]*u[2],horizontal?-v[2]:v[1]);
        }
      }
      if(!pos.length)return;
      const geom=new this.T.BufferGeometry();
      geom.setAttribute('position',new this.T.Float32BufferAttribute(pos,3));
      geom.setAttribute('uv',new this.T.Float32BufferAttribute(uv,2));
      geom.computeVertexNormals();return this.mesh(group,geom,mat,shadow);
    }
    slab(group,polygon,mat,height=0,ceiling=false) {
      const vertices=polygon.map(p=>new this.T.Vector2(...p));
      const faces=this.T.ShapeUtils.triangulateShape(vertices,[]).map(indices=>{
        const pts=indices.map(i=>polygon[i]);
        if((signedArea(pts)>0)!==ceiling)pts.reverse();
        return pts.map(p=>atHeight(p,typeof height==='function'?height(p):height));
      });
      return this.faces(group,faces,mat);
    }
    strip(group,a,b,n,back,front,bottom,top,mat,shadow=true,startMaterial) {
      const hA=Array.isArray(top)?top[0]:top,hB=Array.isArray(top)?top[1]:top;
      const lowA=Array.isArray(bottom)?bottom[0]:bottom,lowB=Array.isArray(bottom)?bottom[1]:bottom;
      if(Math.max(hA-lowA,hB-lowB)<=.0001||distance(a,b)<.001||Math.abs(front-back)<.0001)return;
      const corner=[plus(a,n,back),plus(b,n,back),plus(b,n,front),plus(a,n,front)];
      const low=corner.map((p,i)=>atHeight(p,i===0||i===3?lowA:lowB));
      const high=corner.map((p,i)=>atHeight(p,i===0||i===3?hA:hB));
      const faces=[low,[...high].reverse(),...corner.map((p,i)=>{
        const j=(i+1)%4;return [low[i],high[i],high[j],low[j]];
      })];
      if(signedArea(corner)<0)faces.forEach(f=>f.reverse());
      if(startMaterial)this.faces(group,[faces.pop()],startMaterial,shadow);
      return this.faces(group,faces,mat,shadow);
    }
    contact(group,p,w,d,rotation) {
      if(!this.shadowStamp) {
        const c=document.createElement('canvas');c.width=c.height=64;
        const g=c.getContext('2d'), data=g.createImageData(64,64);
        for(let y=0;y<64;y++)for(let x=0;x<64;x++) {
          const X=Math.abs((x+.5)/32-1),Y=Math.abs((y+.5)/32-1);
          const edge=Math.max(X,Y),r=Math.sqrt(X*X+Y*Y);
          const offset=(y*64+x)*4;
          data.data.set([52,39,26,Math.round(68*(1-clamp((edge-.61)/.39,0,1))*(1-clamp((r-.7)/.6,0,1)))],offset);
        }
        g.putImageData(data,0,0);
        const stamp=this.own(new this.T.CanvasTexture(c));stamp.colorSpace=this.T.SRGBColorSpace;
        this.shadowStamp=this.own(new this.T.MeshBasicMaterial({map:stamp,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
      }
      const m=this.mesh(group,new this.T.PlaneGeometry(w+.22,d+.22),this.shadowStamp,false);
      m.rotation.order='YXZ';m.rotation.x=-Math.PI/2;m.rotation.y=rotation;m.position.set(p[0],.003,p[1]);
    }
    furnishings(group,id,model,state,to) {
      for(const item of window.housePlanItems(model,state)) {
        if(id==="terraza-entrada" && !this.cutaway && item.kind==="planter")continue;
        if(this.cutaway&&['fan','pendant','roller','art','projection','mini-split'].includes(item.kind))continue;
        const obj=window.HouseFurniture?.build(this.T,item,{roomId:id,state});
        if(!obj)continue;
        if(id==='terraza-entrada' && item.kind==='planter'){
          const masonry=this.rooms.get(id).exteriorWall;
          obj.traverse(part=>{if(part.material?.name==='Villa 21 · terracotta')part.material=masonry;});
        }
        const p=to([item.x,item.y]),rotation=-(item.rotation||0)*Math.PI/180;
        obj.scale.multiplyScalar(.01);obj.position.x+=p[0];obj.position.z+=p[1];obj.rotation.y+=rotation;
        group.add(obj);
        if(!['rug','shelf','mirror','rack','fan','art','curtain','roller','awning','hood'].includes(item.kind)
          && !item.elevation && item.w>=25 && item.d>=25) this.contact(group,p,item.w/100,item.d/100,rotation);
      }
    }
    bake(group,id) {
      // Hundreds of slats, frame sections and furniture elements can share a
      // draw call. Keep room identity so the cutaway is also the room picker.
      group.updateMatrixWorld(true);
      const batches=new Map(),normalMatrix=new this.T.Matrix3(),v=new this.T.Vector3();
      group.traverse(mesh=>{
        if(!mesh.isMesh||!mesh.visible)return;
        const g=mesh.geometry,mat=mesh.material;
        const key=mat.uuid+'|'+mesh.castShadow+'|'+mesh.receiveShadow;
        let batch=batches.get(key);
        if(!batch){batch={mat,pos:[],norm:[],uv:[],indices:[],cast:mesh.castShadow,receive:mesh.receiveShadow};batches.set(key,batch);}
        const start=batch.pos.length/3,positions=g.attributes.position,normals=g.attributes.normal,uv=g.attributes.uv;
        normalMatrix.getNormalMatrix(mesh.matrixWorld);
        for(let i=0;i<positions.count;i++){
          v.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);batch.pos.push(v.x,v.y,v.z);
          if(normals)v.fromBufferAttribute(normals,i).applyNormalMatrix(normalMatrix);else v.set(0,1,0);
          batch.norm.push(v.x,v.y,v.z);batch.uv.push(uv?uv.getX(i):0,uv?uv.getY(i):0);
        }
        if(g.index)for(const i of g.index.array)batch.indices.push(start+i);
        else for(let i=0;i<positions.count;i++)batch.indices.push(start+i);
        if(this.resources.delete(g))g.dispose();
      });
      const result=[];
      for(const {mat,pos,norm,uv,indices,cast,receive} of batches.values()) {
        const g=this.own(new this.T.BufferGeometry());
        g.setAttribute('position',new this.T.Float32BufferAttribute(pos,3));
        g.setAttribute('normal',new this.T.Float32BufferAttribute(norm,3));
        g.setAttribute('uv',new this.T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeBoundingSphere();
        const mesh=new this.T.Mesh(g,mat);mesh.castShadow=cast;mesh.receiveShadow=receive;
        mesh.userData.roomId=id;this.scene.add(mesh);result.push(mesh);if(id)this.pickMeshes.push(mesh);
      }
      return result;
    }
    dispose() {this.disposed=true;for(const obj of this.resources)obj.dispose();this.resources.clear();this.scene.clear();}
  }

  function roofProfile(record,to) {
    const roof=record.roof, axis=roof?.axis==='x'?0:1;
    const points=(roof?.sections||[]).map(s=>[to([s.at,s.at])[axis],s.height]).sort((a,b)=>a[0]-b[0]);
    const height=p=>{
      if(!points.length)return record.height||2.60;
      const v=p[axis];
      if(v<=points[0][0])return points[0][1];
      for(let i=1;i<points.length;i++){
        const [x,y]=points[i], [prev,h]=points[i-1];
        if(v<=x)return mix(h,y,(v-prev)/(x-prev));
      }
      return points[points.length-1][1];
    };
    return {axis,points,height};
  }

  function clipAxis(polygon,axis,bound,sign) {
    const result=[];
    for(let i=0;i<polygon.length;i++) {
      const a=polygon[i],b=polygon[(i+1)%polygon.length];
      const fa=sign*(a[axis]-bound),fb=sign*(b[axis]-bound);
      if(fa>=0)result.push(a);
      if((fa>0 && fb<0)||(fa<0 && fb>0))result.push(along(a,b,fa/(fa-fb)));
    }
    return result;
  }

  function roofSurface(bld,group,outline,roof,mat,light) {
    if(!roof.points.length&&!light){bld.slab(group,outline,mat,roof.height,true);return;}
    const axis=roof.axis, bounds=[-Infinity,...roof.points.map(v=>v[0]),Infinity];
    const points=light?[...outline,...light]:outline;
    const vectors=poly=>poly.map(p=>new bld.T.Vector2(...p));
    const tris=bld.T.ShapeUtils.triangulateShape(vectors(outline),light?[vectors(light)]:[]);
    for(const indices of tris)for(let i=1;i<bounds.length;i++) {
      let face=indices.map(idx=>points[idx]);
      if(Number.isFinite(bounds[i-1]))face=clipAxis(face,axis,bounds[i-1],1);
      if(Number.isFinite(bounds[i]))face=clipAxis(face,axis,bounds[i],-1);
      if(face.length>=3&&Math.abs(signedArea(face))>.00001)bld.slab(group,face,mat,roof.height,true);
    }
  }

  function openingList(record,to) {
    const model=record.model,local=(arr,type)=>(arr||[]).map(s=>({segment:s.slice(0,2).map(to),type,
      ...(type==='door'&&s[2]?{hinge:to(s[0]),leafEnd:to(s[2])}:{})}));
    // Explicit opening records have precedence over the symbols on the 2D plan.
    return [...(record.openings||[]).map(o=>({...o,segment:o.segment.map(to)})),
      ...local(model.doors,'door'),...local(model.windows,'window'),...local(model.gaps,'gap')];
  }

  function finishHeight(id,record) {
    if(Number.isFinite(record.wallHeight))return record.wallHeight;
    if(id.startsWith('bano-')||id==='aseo')return record.height||2.5;
    if(id==='porche')return .85;
    if(id==='cocina')return 2.60;
    if(id==='trastero')return 1.35;
    if(id==='vestibulo')return .85;
    if(id==='terraza-entrada')return .12;
    if(id==='infantil'||id==='flexible')return .91;
    return .35;
  }

  function edgeWall(bld,group,room,edge) {
    const {id,record,to,roof,wallFinish,openings}=room;
    const {a,b,n,u,length}=edge;
    const option=(record.edges||[]).find(e=>e.segment&&projection(e.segment.map(to),a,b,.15));
    const facade=record.exterior && openings.some(o=>['window','slider','door','glazed'].includes(o.type)&&projection(o.segment,a,b,.15));
    const exteriorWall=option?.height??(record.exterior?(facade?(record.facadeHeight||2.62):(record.parapetHeight||record.height||1.02)):null);
    const atticSide=id==='terraza-buhardilla' && Math.abs(u[1])>.98;
    const terraceBox=atticSide?bounds(room.outline):null;
    const patioSide=id==='terraza-entrada' && Math.abs(u[1])>.98 && Math.abs(a[0]-room.outline[0][0])<.025;
    const patioWallStep=patioSide?to([198,810])[1]:0;
    function height(p) {
      if(patioSide) {
        return p[1]<patioWallStep?5.85:2.80;
      }
      return atticSide?mix(.95,2.25,(p[1]-terraceBox[1])/(terraceBox[3]-terraceBox[1])):(exteriorWall??roof.height(p));
    }
    const limit=bld.cutaway?.64:Infinity;
    const solid=room.exteriorWall??room.plaster;
    const trim=bld.finish('skirting',0xc3ac91);
    const cap=bld.finish('stone-coping',0xc9bdab);
    const thick=record.wallThickness||.095;
    const from=t=>plus(a,u,t);
    function revealDepth(mid) {
      const centre=from(mid);let best=Infinity;
      for(const q of bld.boundaries) {
        if(id===q.id || Math.abs(q.u[0]*u[1]-q.u[1]*u[0])>.035)continue;
        const x=centre[0]-q.a[0],z=centre[1]-q.a[1],t=x*q.u[0]+z*q.u[1];
        const d=x*n[0]+z*n[1];
        if(d>.018&&d<.60&&t>-.015&&t<q.length+.015)best=Math.min(best,d);
      }
      return Number.isFinite(best)?best:thick;
    }
    const spans=[];
    for(const o of openings) {
      const projected=projection(o.segment,a,b,.15);
      if(projected){
        if(o.type==='open'||o.type==='gap'){
          if(projected[0]<.07)projected[0]=0;
          if(length-projected[1]<.07)projected[1]=length;
        }
        spans.push({...o,range:projected});
      }
    }
    const finishSpans=(record.model.wall||[]).map(s=>projection(s.map(to),a,b,.15)).filter(Boolean);
    const marks=new Set([0,length,...spans.flatMap(s=>s.range),...finishSpans.flat()]);
    if(Math.abs(b[roof.axis]-a[roof.axis])>.001)for(const [v] of roof.points) {
      const t=length*(v-a[roof.axis])/(b[roof.axis]-a[roof.axis]);if(t>0&&t<length)marks.add(t);
    }
    if(patioSide)marks.add((patioWallStep-a[1])/u[1]);
    const limits=[...marks].sort((x,y)=>x-y);
    function solidPiece(start,end,low,top,decorate) {
      const p=from(start),q=from(end);
      const mid=(start+end)/2,surfaceSpan=finishSpans.some(([lo,hi])=>mid>=lo&&mid<=hi);
      const finishBase=['cocina','trastero'].includes(id)?.87:['infantil','flexible'].includes(id)?.70:0;
      // Preserve the actual backsplash above a desk or worktop in its own
      // wall section so that these finish choices remain visible in cutaway.
      const cut=surfaceSpan&&finishBase>limit?Math.min(finishHeight(id,record),1.25):limit;
      const topAt=point=>Math.min(top,height(point),cut);
      const h=patioSide?[topAt(from(mid)),topAt(from(mid))]:[topAt(p),topAt(q)];
      if(Math.max(...h)<low+.001)return;
      bld.strip(group,p,q,n,-thick,0,low,h,solid);
      if(decorate && low<.001){
        // Skirting returns around every solid pier. Ceramic finishes cover the
        // surveyed spans and stop at jambs and sill or worktop height.
        const band=wallFinish&&surfaceSpan,bottom=finishBase;
        if(band && Math.min(...h)>bottom) bld.strip(group,p,q,n,.001,.012,bottom,Math.min(...h,finishHeight(id,record)),wallFinish);
        if(!band&&!record.exterior)bld.strip(group,p,q,n,.001,.014,0,Math.min(...h,.085),trim);
      }
      if(atticSide && !bld.cutaway && top>=Math.max(...h)) {
        const projection=.80,fascia=.17;
        const border=[plus(p,n,-.20),plus(q,n,-.20),plus(q,n,projection),plus(p,n,projection)];
        const concrete=room.exteriorWall;
        const clay=bld.finish('roof-underlay',0xc6ad8c,{side:bld.T.DoubleSide});
        bld.slab(group,border,room.exteriorSoffit,v=>height(v)-fascia,true);
        bld.slab(group,border,clay,v=>height(v)+.012);
        const outer=plus(p,n,projection),end=plus(q,n,projection);
        bld.faces(group,[[atHeight(outer,h[0]-fascia),atHeight(end,h[1]-fascia),atHeight(end,h[1]+.015),atHeight(outer,h[0]+.015)]],concrete);
        for(const lateral of [-.13,projection-.065]) {
          const start=plus(p,n,lateral),finish=plus(q,n,lateral),count=Math.ceil(distance(p,q)/.31);
          const crown=lateral<0?.29:.022;
          if(lateral<0)bld.faces(group,[[atHeight(start,h[0]),atHeight(finish,h[1]),atHeight(finish,h[1]+crown),atHeight(start,h[0]+crown)]],concrete);
          for(let j=0;j<count;j++){
            const l=along(start,finish,j/count),r=along(start,finish,Math.min(1,(j+1.045)/count));
            roofTile(group,bld,atHeight(l,height(l)+crown),atHeight(r,height(r)+crown),.080,j);
          }
        }
      }else if(record.exterior && id!=="terraza-entrada" && height(p)<1.6&&!bld.cutaway && top>=height(p))
        bld.strip(group,p,q,n,-thick-.025,.022,h[0],h[0]+.043,cap);
    }
    for(let i=1;i<limits.length;i++){
      const lo=limits[i-1],hi=limits[i],mid=(lo+hi)/2;
      if(hi-lo<.001)continue;
      const opening=spans.find(s=>mid>s.range[0]&&mid<s.range[1]);
      if(!opening){solidPiece(lo,hi,0,Infinity,true);continue;}
      const isWindow=opening.type==='window';
      const sill=opening.sill??(isWindow?.92:0);
      const head=opening.head??(opening.type==='open'?Infinity:2.08);
      if(sill>0)solidPiece(lo,hi,0,sill,true);
      if(Number.isFinite(head))solidPiece(lo,hi,head,Infinity,false);
      const depth=revealDepth(mid),headLevel=Math.min(head,height(from(mid)));
      // Bridge the actual thickness between independently surveyed clear faces.
      // Stop half way across to allow different finishes either side of a door.
      if(sill<.02)bld.strip(group,from(lo),from(hi),n,-depth*.51,.002,-.04,-.001,room.floor);
      else if(sill<limit)bld.strip(group,from(lo),from(hi),n,-depth*.51,.001,sill-.022,sill,cap);
      if(!bld.cutaway && !(opening.type==='open' && headLevel>=height(from(mid))-.02) && headLevel<=height(from(mid))+.01 && headLevel>sill+.06) {
        bld.strip(group,from(lo),from(hi),n,-depth*.51,.002,headLevel,headLevel+.038,solid);
        for(const t of [lo,hi]) {
          const p=from(t),q=plus(p,n,-depth*.51);
          bld.faces(group,[[atHeight(p,sill),atHeight(q,sill),atHeight(q,headLevel),atHeight(p,headLevel)]],
            room.exteriorWall??bld.finish('reveal',0xe8e2d4,{side:bld.T.DoubleSide}));
        }
      }
    }
    const visited=[];
    for(const o of spans) {
      const [lo,hi]=o.range,mid=(lo+hi)/2;
      if(visited.some(([x,y])=>mid>=x&&mid<=y))continue;
      visited.push(o.range);
      if(['open','gap','rail'].includes(o.type))continue;
      addOpening(bld,group,id,record,{...o,a:from(lo),b:from(hi),n,u,range:[lo,hi],edge:a,roofHeight:height(from(mid))});
    }
  }

  function addOpening(bld,group,id,record,o) {
    const {a,b,n,u}=o,length=distance(a,b),from=t=>plus(a,u,t);
    const slider=['slider','glazed','glazed-door'].includes(o.type);
    const glazed=o.type==='window'||slider;
    const kitchen=id==='cocina'||(id==='terraza-entrada' && o.type!=='gate' && (o.shutters||(o.closed&&!o.sidelight)));
    const wood=kitchen?kitchenJoinery[bld.states.cocina?.wood||'miel']:null;
    const frame=bld.finish('joinery-'+wood,wood??0xaa7549,{roughness:.53});
    const frameEdge=bld.finish('joinery-edge-'+wood,wood?new bld.T.Color(wood).multiplyScalar(.73):0x835b3c,{roughness:.58});
    const track=bld.finish('aluminium',0x958f83,{metalness:.45,roughness:.42});
    const brass=bld.finish('antique-brass',0x9a8358,{metalness:.5,roughness:.37});
    const sill=o.sill??(o.type==='window'?.92:.014);
    const head=o.type==='gate'?(o.head??1.8):Math.min(o.head??2.08,o.roofHeight-.015);
    const limit=bld.cutaway?.64:Infinity;
    if(head<=sill+.06)return;
    if(o.type==='gate') {
      const iron=bld.finish('gate-iron',0x444844,{roughness:.65,metalness:.3});
      const h=Math.min(head,limit);
      bld.strip(group,a,b,n,-.05,-.015,.035,h,iron);
      for(let x=.12;x<length;x+=.105)bld.strip(group,from(x),from(x+.013),n,-.015,-.005,.06,h-.025,iron);
      return;
    }
    const jamb=(p,q,back,front,bot,top,material)=>{
      const h=Math.min(top,limit);if(h>bot)bld.strip(group,p,q,n,back,front,bot,h,material);
    };
    for(const [lo,hi] of [[-.042,.025],[length-.025,length+.042]]) {
      jamb(from(lo),from(hi),-.125,.017,Math.max(0,sill-.022),head+.055,frame);
      jamb(from(lo-.012),from(hi+.012),.017,.026,Math.max(0,sill-.022),head+.055,frameEdge);
    }
    jamb(from(-.052),from(length+.052),-.12,.022,head-.027,head+.062,frame);
    if(glazed) {
      if(!record.exterior){
        const p=plus(from(length*.5),n,.34);
        if(!bld.windows.has(id))bld.windows.set(id,[]);
        bld.windows.get(id).push([p[0],(sill+head)*.5,p[1]]);
      }
      jamb(from(-.04),from(length+.04),-.14,.036,Math.max(0,sill-.036),sill+.023,slider?track:frame);
      const middle=length*.5;
      const glass=bld.finish('window-glass',0xaecbd1,{transparent:true,opacity:.115,roughness:.15,metalness:.1,depthWrite:false,side:bld.T.DoubleSide});
      for(let i=0;i<2;i++){
        const lo=i*middle+.022,hi=(i+1)*middle-.022,side=-.056+i*.025;
        jamb(from(lo),from(hi),side,side+.026,sill+.026,sill+.062,frame);
        jamb(from(lo),from(hi),side,side+.026,head-.067,head-.027,frame);
        jamb(from(i?lo:hi-.024),from(i?lo+.024:hi),side,side+.026,sill+.03,head-.03,frame);
        if(!bld.cutaway && (i===1 || !slider)) {
          const p=plus(from(lo),n,side+.01),q=plus(from(hi),n,side+.01);
          bld.faces(group,[[atHeight(p,sill+.06),atHeight(q,sill+.06),atHeight(q,head-.055),atHeight(p,head-.055)]],glass,false);
        }
      }
      if(!bld.cutaway && ((!record.exterior && ['principal','infantil'].includes(id)) || o.shutters)) {
        // Garden-facing timber louvres are visible in the terrace inspection.
        // Leave the doorway clear and fold the leaves back against the facade.
        const shutter=bld.finish('shutter-'+(o.shutterColor||wood||'timber'),o.shutterColor||wood||0xb28550,{roughness:.72});
        const shutterDark=bld.finish('shutter-shadow-'+(o.shutterColor||'timber'),o.shutterColor?0xaea99b:0x755b37);
        const w=o.shutters?length*.5:Math.min(.57,length*.37),base=sill+.06,top=head-.015;
        for(const [start,end] of (o.shutters?[[.018,w],[w,length-.018]]:[[-.09-w,-.09],[length+.09,length+.09+w]])) {
          const p=from(start),q=from(end);
          // Courtyard shutters sit on the exterior face of its wall.
          const outer=record.exterior&&o.shutters?[-n[0],-n[1]]:n;
          // The light shutters in the three bedrooms are seen through the glass.
          // Keep the shadow backing behind the slats from this side as well.
          if(o.shutterColor && !record.exterior)bld.strip(group,p,q,outer,-.27,-.255,base,top,shutterDark);
          else bld.strip(group,p,q,outer,-.224,-.20,base,top,shutterDark);
          for(let y=base+.05;y<top-.03;y+=.057)bld.strip(group,p,q,outer,-.246,-.224,y,Math.min(y+.036,top),shutter,false);
          for(const [lo,hi] of [[start,start+.043],[end-.043,end]])
            bld.strip(group,from(lo),from(hi),outer,-.253,-.222,base,top,shutter);
          for(const y of [base,(base+top)/2,top-.045])bld.strip(group,p,q,outer,-.254,-.224,y,y+.044,shutter);
        }
      }
      return;
    }
    if(!o.closed && (o.leaf===false||!o.hinge||!o.leafEnd))return;
    const sideWidth=o.sidelight?Math.min(.22,length*.24):0;
    if(sideWidth) {
      const glazing=bld.finish('entry-sidelight',0x595c53,{roughness:.28,metalness:.15});
      jamb(from(length-sideWidth),b,-.05,-.03,.04,head-.04,glazing);
      jamb(from(length-sideWidth),from(length-sideWidth+.025),-.075,-.02,.04,head-.04,frame);
    }
    const hinge=o.closed?plus(a,n,-.042):o.hinge;
    const leafVec=o.closed?u:direction(hinge,o.leafEnd),leafNormal=[-leafVec[1],leafVec[0]];
    const start=plus(hinge,leafVec,.035),end=plus(hinge,leafVec,length-sideWidth-.037);
    const top=Math.min(head-.035,limit),slab=bld.finish('interior-door-'+wood,wood??0xc09668,{roughness:.6});
    bld.strip(group,start,end,leafNormal,-.017,.017,.023,top,slab);
    if(bld.cutaway)return;
    // Raised rails and a solid stile describe the leaf from either side.
    for(const side of [-1,1]){
      const inset=side*.018,lip=side*.024;
      const left=plus(start,leafVec,.083),right=plus(end,leafVec,-.083);
      for(const [low,high] of [[.20,.85],[1.02,head-.18]]){
        if(high<=low)continue;
        for(const y of [low,high-.018])bld.strip(group,left,right,leafNormal,inset,lip,y,y+.018,frame);
        for(const x of [left,plus(right,leafVec,-.018)])
          bld.strip(group,x,plus(x,leafVec,.018),leafNormal,inset,lip,low,high,frame);
      }
      const h=plus(end,leafVec,-.10);
      bld.strip(group,h,plus(h,leafVec,.036),leafNormal,side*.018,side*.047,.91,1.055,brass);
      bld.strip(group,plus(h,leafVec,-.08),plus(h,leafVec,.026),leafNormal,side*.046,side*.06,.981,1.005,brass);
    }
  }

  function roofTile(group,bld,a,b,radius,index) {
    // Lapped rounded tile visible at the head of the white barge boards.
    const u=direction([a[0],a[2]],[b[0],b[2]]),n=[-u[1],u[0]],faces=[];
    const curve=(p,t,r)=>[p[0]+n[0]*Math.cos(t)*r,p[1]+Math.sin(t)*r*.77,p[2]+n[1]*Math.cos(t)*r];
    for(let i=0;i<8;i++){
      const lo=i*Math.PI/8,hi=(i+1)*Math.PI/8;
      faces.push([curve(a,lo,radius),curve(b,lo,radius*.92),curve(b,hi,radius*.92),curve(a,hi,radius)]);
    }
    const colors=[0xb68b60,0xc49b70,0xb88e65,0xac825b];
    bld.faces(group,faces,bld.finish('roof-tile-'+(index%4),colors[index%4],{side:bld.T.DoubleSide}));
  }

  function frontElevation(bld,room) {
    const {record,to,exteriorWall:stucco,exteriorSoffit:soffit}=room;
    const group=bld.group(null),edges=record.edges.map(e=>e.segment.map(to));
    const oak=bld.finish('street-oak',0x9a774e);
    const shadow=bld.finish('shutter-recess',0x63513c),corbel=bld.finish('corbel',0x70553e);
    const cap=bld.finish('street-cornice',0xd6d0c3);
    const leftToRight=(s)=>s[0][0]<s[1][0]?s:[s[1],s[0]];
    function canopy(a,b,n,depth,h,underside=soffit) {
      const length=distance(a,b),u=direction(a,b),count=Math.max(2,Math.round(length/.154));
      const p=plus(a,n,depth),q=plus(b,n,depth);
      bld.slab(group,[a,b,q,p],underside,v=>h-.075-((v[0]-a[0])*n[0]+(v[1]-a[1])*n[1])*.16,true);
      for(let i=0;i<count;i++){
        const origin=plus(a,u,(i+.5)*length/count),front=plus(origin,n,depth);
        roofTile(group,bld,atHeight(origin,h+.015),atHeight(front,h-depth*.16),length/count*.55,i);
      }
      bld.strip(group,a,b,n,depth-.025,depth,h-.12-depth*.16,h-.035-depth*.16,cap);
    }
    function facade(seg,lo,hi,finish=stucco,underside=soffit) {
      const [a,b]=leftToRight(seg),u=direction(a,b),n=[-u[1],u[0]],L=distance(a,b),p=t=>plus(a,u,t*L);
      const h=5.44,sill=3.54,head=4.83,glass=bld.finish('shutter-glazing',0x5d594e);
      bld.strip(group,a,b,n,-.18,0,2.54,sill,finish);
      bld.strip(group,a,b,n,-.18,0,head,h,finish);
      bld.strip(group,a,p(lo),n,-.18,0,sill,head,finish);
      bld.strip(group,p(hi),b,n,-.18,0,sill,head,finish);
      bld.strip(group,p(lo),p(hi),n,-.08,-.035,sill,head,glass);
      bld.strip(group,p(lo),p(hi),n,.005,.033,sill,head,shadow);
      for(let y=sill+.055;y<head-.04;y+=.064)bld.strip(group,p(lo),p(hi),n,.031,.048,y,y+.036,oak,false);
      for(const f of [lo,(hi+lo)/2,hi]){
        const v=p(f);bld.strip(group,plus(v,u,-.032),plus(v,u,.032),n,.031,.057,sill,head,oak);
      }
      for(const y of [sill,head-.047])bld.strip(group,p(lo),p(hi),n,.025,.059,y,y+.047,oak);
      canopy(plus(a,u,-.025),plus(b,u,.025),n,.21,h+.03,underside);
    }
    for(const [index,id] of [[0,'invitados'],[2,'flexible']]) {
      const r=FloorSurvey.rooms[id],box=bounds(r.model.outline);
      const window=r.openings.find(o=>o.type==='window').segment;
      const lo=(window[0][0]-box[0])/(box[2]-box[0]),hi=(window[1][0]-box[0])/(box[2]-box[0]);
      facade(edges[index],Math.min(lo,hi),Math.max(lo,hi));
    }
    const [a,b]=edges[1],u=direction(a,b);
    bld.strip(group,a,b,[-u[1],u[0]],-.17,0,2.54,5.44,stucco);
    for(const o of record.openings.filter(o=>o.type==='door')) {
      const [left,right]=leftToRight(o.segment.map(to)),dir=direction(left,right),normal=[-dir[1],dir[0]];
      const p=plus(left,dir,-.22),q=plus(right,dir,.22),depth=o.sidelight?.54:.29,h=o.head+.28;
      canopy(p,q,normal,depth,h);
      for(const t of [.09,.91]){const v=along(p,q,t);bld.strip(group,v,plus(v,dir,.057),normal,.015,depth-.065,h-.18,h-.10,corbel);}
    }
    // The survey views towards the gate and the entry show a raised bed
    // and pierced white lattice continuing around the far corner.
    const wall=record.model.outline.map(to),near=wall[3],far=wall[4],gateEnd=wall[5];
    const gate=record.openings.find(o=>o.type==='gate').segment.map(to);
    const lattice=bld.finish('painted-lattice',0xefefed,{side:bld.T.DoubleSide});
    function trellis(a,b) {
      const length=distance(a,b),u=direction(a,b),point=(x,y)=>atHeight(plus(a,u,x),y);
      const base=.97,top=1.89,width=.011,spacing=.107;
      const faces=[];
      for(const slope of [-1,1]) {
        for(let x=-1.05;x<length+1.05;x+=spacing) {
          const start=clamp(slope>0?-x:x-length,0,top-base);
          const end=clamp(slope>0?length-x:x,0,top-base);
          if(end-start<.002)continue;
          const lo=x+slope*start,hi=x+slope*end;
          faces.push([point(lo-width,base+start),point(lo+width,base+start),
            point(hi+width,base+end),point(hi-width,base+end)]);
        }
      }
      bld.faces(group,faces,lattice,false);
      bld.strip(group,a,b,[-u[1],u[0]],-.018,.018,top-.026,top+.018,lattice);
    }
    const gateLeft=gate[0],gateRight=gate[1];
    const startOfReturn=to([417,674]),east=direction(near,far),inside=[-east[1],east[0]];
    // In the reverse inspection the neighbour's rendered return ends before
    // the white mesh starts. Its lean-to eave is visible above the planter.
    bld.strip(group,startOfReturn,far,inside,-.11,0,.965,[2.97,2.52],stucco);
    bld.strip(group,startOfReturn,far,inside,-.15,.095,[2.78,2.32],[3.02,2.57],stucco);
    trellis(near,startOfReturn);trellis(far,plus(gateRight,[1,0],.17));
    const gateOuter=plus(gateRight,[1,0],.22),side=plus(gateLeft,[-1,0],.008);
    bld.strip(group,gateEnd,side,[0,-1],-.13,.385,0,2.52,stucco);
    bld.strip(group,gateRight,gateOuter,[0,-1],-.13,.385,0,2.52,stucco);
    bld.strip(group,gateEnd,gateOuter,[0,-1],-.22,.39,2.52,2.78,stucco);
    bld.slab(group,[plus(side,[0,-1],.39),plus(gateRight,[0,-1],.39),
      plus(gateRight,[0,-1],-.22),plus(side,[0,-1],-.22)],soffit,2.519,true);
    for(const [depth,rise] of [[.33,.16],[.59,.08]])
      bld.strip(group,side,gateOuter,[0,-1],0,depth,0,rise,bld.finish('gate-step',0xb4afa3));
    // The continuous neighbouring elevation is visible past the planter. The
    // extra shutter belongs to the background, outside the surveyed kitchen.
    const start=edges[2][1],end=plus(start,[1,0],2.65);
    facade([start,end],.10,.59,bld.finish('neighbor-facade',0xe5e5e3),cap);
    const [mainA,mainB]=edges[0],mainDir=direction(mainA,mainB);
    const [inA,inB]=record.openings[0].segment.map(to);
    const jamb=plus(inA,mainDir,-.20),jamb2=plus(inB,mainDir,.20),normal=[0,1];
    for(const v of [jamb,jamb2])
      bld.strip(group,plus(v,mainDir,-.08),plus(v,mainDir,.08),normal,.016,.32,0,2.55,stucco);
    bld.strip(group,plus(jamb,mainDir,-.08),plus(jamb2,mainDir,.08),normal,.016,.32,2.19,2.53,stucco);
    return bld.bake(group,null);
  }

  function awning(bld,group,room) {
    const {outline,exteriorSoffit}=room;
    const [left,outer,right,wall]=bounds(outline),w=right-left;
    const cloth=bld.finish('awning-canvas',0xe8dfc7,{side:bld.T.DoubleSide,roughness:.96});
    const seam=bld.finish('awning-seam',0xd4cbb4);
    const metal=bld.finish('awning-enamel',0xe2ddd1,{roughness:.6});
    // IMG_2968 at 02:12 shows plaster between the shuttered window and
    // the awning cassette. The 40 cm projection is estimated from the photo.
    const rz=outer+.15,far=wall-.40,high=2.57,low=2.16;
    bld.slab(group,[[left,far],[right,far],[right,wall],[left,wall]],exteriorSoffit,high,true);
    bld.slab(group,[[left+.05,rz],[right-.05,rz],[right-.05,far],[left+.05,far]],cloth,p=>mix(low,high,(p[1]-rz)/(far-rz)),true);
    for(let i=1;i<6;i++) {
      const x=left+w*i/6;
      bld.faces(group,[[[x,low-.005,rz],[x+.009,low-.005,rz],[x+.009,high-.005,far],[x,high-.005,far]]],
        bld.finish('awning-stitch',0xd4cbb4,{side:bld.T.DoubleSide}));
    }
    const a=[left+.05,rz],b=[right-.05,rz];
    bld.strip(group,a,b,[0,1],-.017,.017,low-.028,low+.014,metal);
    bld.strip(group,a,b,[0,1],-.011,.011,low-.082,low-.028,seam,false);
    for(const x of [left+.45,right-.45]) {
      const brace=(a,b)=>{const dir=direction(a,b);
        bld.strip(group,a,b,[-dir[1],dir[0]],-.016,.016,low-.055,low-.032,metal);};
      const elbow=[x+(x<left+w/2?.49:-.49),mix(rz,far,.44)];
      brace([x,far],elbow);brace(elbow,[x,rz]);
    }
  }

  // Measured from the rail in the living-room scene, not a surveyed depth.
  const gardenDepth=3.92;
  function buildGarden(bld,group,room){
    const [left,rail,right]=bounds(room.outline),end=rail-gardenDepth;
    const strip=(from,to,finish)=>bld.slab(group,[[left,from],[right,from],[right,to],[left,to]],finish);
    if(room.state.toggles?.sueloContinuo && room.state.floor?.active){
      // Slabs share world-space UVs, so neither bond nor repeat restarts here.
      strip(rail,end,room.floor);
    }else{
      strip(rail,rail-.51,bld.finish('garden-stone',0xcac5bb));
      strip(rail-.51,end,bld.finish('garden-lawn',0x859950));
      bld.strip(group,[left,rail],[right,rail],[0,1],-.021,.021,0,.008,bld.finish('garden-rail',0x403e39));
    }
    const wall=bld.finish('garden-wall',0xeeeae1),height=bld.cutaway?.45:1.36;
    for(const x of [left,right]){
      bld.strip(group,[x,rail],[x,end],[x===left?-1:1,0],0,.15,-.145,height,wall);
    }
    bld.strip(group,[left-.15,end],[right+.15,end],[0,-1],0,.15,-.145,height,wall);
  }

  function buildRoom(bld,id,record,state) {
    const model=record.model,to=p=>FloorSurvey.position(id,p),outline=model.outline.map(to);
    const group=bld.group(id),roof=roofProfile(record,to),openings=openingList(record,to);
    const neutral=bld.finish(record.exterior?'existing-terrace':'existing-floor',record.exterior?0xb7aa95:0xb8a78d);
    const floorChoice=id==='salon' && state.floor?.active===false?{shape:'hexagono',color:'2B',bond:'vertical',active:true}:state.floor;
    const floor=bld.tile(floorChoice,neutral);
    const finishes=state.roomPaint??state.paint;
    const paint=RoomPaint.tones.get(finishes?.walls)?.color;
    const topPaint=RoomPaint.tones.get(finishes?.ceiling)?.color;
    const plaster=bld.finish('plaster-'+paint,paint??0xe8e2d4);
    const wallFinish=state.wall?.active && (model.wall||[]).length ? bld.tile(state.wall,null):null;
    const room={id,record,to,outline,roof,state,wallFinish,openings,floor,plaster};
    if(record.exterior){
      // The courtyard alone receives its photographed stucco grain.
      room.exteriorWall=bld.finish('exterior-wall-'+id,paint??0xe5e5e3,{side:bld.T.DoubleSide});
      room.exteriorSoffit=bld.finish('exterior-soffit-'+id,topPaint??0xf3efe4,{side:bld.T.DoubleSide});
    }
    bld.rooms.set(id,room);
    if(!model.steps&&!record.stairwell)bld.slab(group,outline,floor);
    if(id==='porche')buildGarden(bld,group,room);
    if(!bld.cutaway&&(!record.exterior||record.covered)&&!model.steps&&!record.stairwell){
      let well;
      if(record.skylight) {
        const [cx,cz]=to(record.skylight.at),[w,d]=record.skylight.size;
        well=[[cx-w/2,cz-d/2],[cx+w/2,cz-d/2],[cx+w/2,cz+d/2],[cx-w/2,cz+d/2]];
      }
      roofSurface(bld,group,outline,roof,bld.finish('ceiling-'+topPaint,topPaint??0xf3efe4,{side:bld.T.DoubleSide}),well);
      if(well) {
        const lining=bld.finish('rooflight-reveal',0xe8e3d6,{side:bld.T.DoubleSide});
        const trim=bld.finish('rooflight-window',0x9a8b76,{side:bld.T.DoubleSide});
        for(let i=0;i<4;i++){
          const a=well[i],b=well[(i+1)%4],y=roof.height(a),h=roof.height(b);
          bld.faces(group,[[atHeight(a,y),atHeight(b,h),atHeight(b,h+.16),atHeight(a,y+.16)]],lining);
          bld.faces(group,[[atHeight(a,y+.16),atHeight(b,h+.16),atHeight(b,h+.20),atHeight(a,y+.20)]],trim);
        }
      }
    }
    const sign=Math.sign(signedArea(outline));
    for(let i=0;i<outline.length;i++) {
      const a=outline[i],b=outline[(i+1)%outline.length],u=direction(a,b);
      const n=[-u[1]*sign,u[0]*sign];
      edgeWall(bld,group,room,{a,b,u,n,length:distance(a,b)});
      if(bld.cutaway && !(id==='porche' && i===0))bld.strip(group,a,b,n,-.093,0,-.145,0,bld.finish('section',0xc2b7a3));
    }
    for(const column of record.columns||[]) {
      const [x,z]=to(column.at),[w,d]=column.size,h=bld.cutaway?.64:roof.height([x,z]);
      const plaster=room.plaster,band=column.wallHeight||.1;
      const columnFinish=state.wall?.active?bld.tile(state.wall,plaster):plaster;
      for(const [low,high,material] of [[0,band,columnFinish],[band,h,plaster]]) {
        if(column.shape==='round') {
          const geom=new bld.T.CylinderGeometry(.5,.5,high-low,32),uv=geom.attributes.uv;
          // The two radii are equal on the documented cylindrical pier.
          const circumference=Math.PI*(w+d)/2;
          for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*circumference,low+uv.getY(i)*(high-low));
          const m=bld.mesh(group,geom,material);m.position.set(x,(low+high)/2,z);m.scale.set(w,1,d);
        }else bld.strip(group,[x-w/2,z],[x+w/2,z],[0,1],-d/2,d/2,low,high,material);
      }
    }
    if(id==='terraza-dormitorios'&&!bld.cutaway)awning(bld,group,room);
    if(id==='terraza-entrada'&&!bld.cutaway)bld.streetElevation=frontElevation(bld,room);
    bld.furnishings(group,id,model,state,to);
    bld.bake(group,id);
  }

  function buildStairs(bld,level,states) {
    for(const stair of FloorSurvey.stairs||[]) {
      if(stair.level!==level)continue;
      const id=stair.room,to=p=>FloorSurvey.position(id,p),group=bld.group(id);
      const state=states.escalera||states[id]||{};
      const wood=state.stairWood && window.houseRooms.find(r=>r.id==='escalera').treadWoods[state.stairWood];
      const stone=bld.finish('stair-timber',0x946546,{roughness:.65});
      const tread=wood?bld.finish('tread-'+state.stairWood,wood.color,{roughness:.78}):bld.tile(state.floor,stone);
      const hand=bld.finish('stair-rail',0x98633e,{roughness:.52});
      const finish=RoomPaint.balusterTones.get(state.balusterColor??'matte-black');
      const metal=bld.finish('balusters-'+finish.id,finish.color,{roughness:.72,metalness:.12});
      const rod=(start,end,radius,material)=>{
        const d=new bld.T.Vector3(...end).sub(new bld.T.Vector3(...start));
        const m=bld.mesh(group,new bld.T.CylinderGeometry(radius,radius,d.length(),12),material);
        m.position.set(...start).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new bld.T.Vector3(0,1,0),d.normalize());
      };
      const riser=wood?bld.finish('stair-white',RoomPaint.tones.get('neutral-white').color):state.wall?.active?bld.tile(state.wall,stone):stone;
      const tone=HouseRender.riserTone(state);
      const riserPaint=tone?bld.finish('riser-'+tone.id,tone.color):null;
      for(const flight of stair.flights||[]) {
        const a=to(flight.from),b=to(flight.to),u=direction(a,b),n=[-u[1],u[0]],half=flight.width/2;
        const railAt=t=>plus(along(a,b,t),n,half-.053);
        const rise=(flight.top-flight.bottom)/flight.steps;
        rod(atHeight(railAt(0),flight.bottom+rise+.89),atHeight(railAt(1),flight.top+rise+.89),.034,hand);
        const run=distance(a,b)/flight.steps,wireRadius=.0075;
        for(let i=0;i<flight.steps;i++){
          const start=along(a,b,i/flight.steps),end=along(a,b,(i+1)/flight.steps);
          const bottom=mix(flight.bottom,flight.top,i/flight.steps),top=mix(flight.bottom,flight.top,(i+1)/flight.steps);
          const points=[plus(start,n,half),plus(end,n,half),plus(end,n,-half),plus(start,n,-half)];
          if(wood){
            // La huella y la tabica comparten la misma cara frontal, sin vuelo.
            bld.strip(group,start,end,n,-half,half,bottom-.13,top-.022,riser,true,riserPaint);
            bld.strip(group,start,end,n,-half,half,top-.022,top,tread);
            bld.strip(group,start,end,n,-half,-half+.018,top,top+.065,riser);
          }else{
            bld.slab(group,points,tread,top);
            bld.strip(group,start,end,n,-half,half,Math.min(bottom,top)-.13,Math.max(bottom,top)-.004,riser,true,riserPaint);
          }
          const positionAt=f=>railAt((i+f)/flight.steps);
          const handHeight=f=>top+.89+rise*f;
          const upright=(f,from,to)=>rod(atHeight(positionAt(f),from),atHeight(positionAt(f),to),wireRadius,metal);
          const center=positionAt(.32);
          if(i===0||i===flight.steps-1){
            const w=.035;
            const profile=[[0,0],[w,0],[w,.14],[w*.70,.19],[w,.29],[w*.64,.39],[w*.64,.56],
              [w*.89,.64],[w*.60,.74],[w,.82],[w,.90+rise*.32],[0,.90+rise*.32]];
            const newel=bld.mesh(group,new bld.T.LatheGeometry(profile.map(p=>new bld.T.Vector2(...p)),10),hand);
            newel.position.set(center[0],top,center[1]);
          }else{
            // Open U with unequal legs meeting the sloping handrail and one foot on the tread.
            const radius=run*.17,footHeight=.115,bendHeight=top+footHeight+radius;
            upright(.15,bendHeight,handHeight(.15));
            upright(.49,bendHeight,handHeight(.49));
            const bendGeometry=new bld.T.TorusGeometry(radius,wireRadius,12,24,Math.PI);
            bendGeometry.rotateZ(Math.PI);
            const bend=bld.mesh(group,bendGeometry,metal);
            bend.rotation.y=-Math.atan2(u[1],u[0]);
            bend.position.set(center[0],bendHeight,center[1]);
            upright(.32,top,top+footHeight);
          }
          if(i<flight.steps-1)upright(.82,top,handHeight(.82));
        }
      }
      for(const landing of stair.landings||[])bld.slab(group,landing.outline.map(to),tread,landing.height);
      const outline=stair.outline.map(to),[l,z0,r,z1]=bounds(outline);
      const low=Math.min(0,...stair.flights.map(f=>Math.min(f.bottom,f.top)));
      const local=bld.rooms.get(id);
      const wallColor=RoomPaint.tones.get(state.paint?.walls)?.color;
      const ceilingColor=RoomPaint.tones.get(state.paint?.ceiling)?.color;
      const plaster=bld.finish('shaft-plaster-'+wallColor,wallColor??0xe7ded0);
      bld.slab(group,outline,plaster,low-.19);
      if(low<-.2)bld.voids.push(outline);
      const top=level==='attic'?local.roof.height:()=>Math.max(...stair.flights.map(f=>f.top))+2.54;
      const shell=[[[l,z0],[l,z1],[1,0]],[[r,z0],[l,z0],[0,1]],[[l,z1],[r,z1],[0,-1]],[[r,z1],[r,z0],[-1,0]]];
      for(const [i,[a,b,n]] of shell.entries()) {
        const bottom=(level==='ground'&&i===2)||i===3?2.54:low-.2;
        const head=[a,b].map(p=>bld.cutaway?.64:top(p));
        if(bottom<Math.min(...head))bld.strip(group,a,b,n,-.13,-.005,bottom,head,plaster);
      }
      if(!bld.cutaway)roofSurface(bld,group,outline,{...local.roof,height:top},bld.finish('shaft-ceiling-'+ceilingColor,ceilingColor??0xeae5da,{side:bld.T.DoubleSide}));
      bld.bake(group,id);
    }
  }

  function background(bld,extent) {
    const T=bld.T,scene=bld.scene;
    const [left,near,right,far]=extent,cx=(left+right)/2,cz=(near+far)/2;
    const span=Math.max(right-left,far-near,6);
    scene.background=new T.Color(bld.cutaway?0xece9df:0xd9e4e6);
    if(bld.cutaway) {
      const reach=span*7.5,ground=[[cx-reach,cz-reach],[cx+reach,cz-reach],[cx+reach,cz+reach],[cx-reach,cz+reach]];
      const vectors=poly=>poly.map(p=>new T.Vector2(...p)),vertices=[...ground,...bld.voids.flat()];
      const tris=T.ShapeUtils.triangulateShape(vectors(ground),bld.voids.map(vectors));
      const faces=tris.map(idx=>{const pts=idx.map(i=>vertices[i]);if(signedArea(pts)>0)pts.reverse();return pts.map(p=>atHeight(p,-.155));});
      bld.faces(scene,faces,bld.finish('presentation-ground',0xdfdace),false);
    }else if(bld.level==='cellar'){
      // The store opens to an enclosed communal garage. Only the return beyond
      // its door is shown; the garage footprint is absent from the source plan.
      scene.background=new T.Color(0x888781);
      const wall=bld.finish('garage-concrete',0xacaaa4);
      const group=bld.group(null),d=far+1.6;
      bld.slab(group,[[left-1,far-.01],[right+1,far-.01],[right+1,d],[left-1,d]],wall,-.018);
      bld.strip(group,[left-1,d],[right+1,d],[0,-1],-.08,0,-.02,2.4,wall);
      bld.bake(group,null);
    }else{
      // Distant colour and silhouettes give glazing a horizon. The landscape
      // is contextual and does not participate in building dimensions.
      const skymat=bld.own(new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{courtyard:{value:0}},
        vertexShader:'varying vec3 sight; void main(){sight=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`varying vec3 sight;
          uniform float courtyard;
          float h(float n){return fract(sin(n*37.97)*9758.214);}
          float noise1(float x){float t=fract(x);return mix(h(floor(x)),h(floor(x)+1.),t*t*(3.-2.*t));}
          float moss(vec2 x){vec2 t=fract(x); t=t*t*(3.-2.*t);vec2 i=floor(x);float s=dot(i,vec2(1.,67.));
            return mix(mix(h(s),h(s+1.),t.x),mix(h(s+67.),h(s+68.),t.x),t.y);}
          void main(){
            vec3 d=normalize(sight);
            float a=atan(d.x,d.z)+3.14159;
            vec3 sky=mix(vec3(.86,.91,.92),vec3(.39,.66,.85),smoothstep(.0,.83,d.y));
            float sun=pow(max(0.,dot(d,normalize(vec3(-.57,.51,-.69)))),40.);
            sky+=vec3(.15,.105,.05)*sun;
            float hill=-.032+.036*noise1(a*5.)+.009*noise1(a*19.);
            vec3 col=mix(vec3(.61,.68,.60),sky,smoothstep(hill-.001,hill+.008,d.y));
            float trees=-.065+.047*noise1(a*17.)+.016*noise1(a*46.)+.006*noise1(a*119.)+.003*noise1(a*347.);
            vec2 canopy=vec2(a*41.,d.y*51.);
            float leaves=.53*moss(canopy)+.31*moss(canopy*2.7)+.16*moss(canopy*6.4);
            col=mix(mix(vec3(.39,.46,.36),vec3(.55,.61,.49),leaves),col,smoothstep(trees-.004,trees+.004,d.y));
            col=mix(vec3(.55,.58,.48),col,smoothstep(-.30,-.10,d.y));
            vec3 overcast=mix(vec3(.84,.87,.90),vec3(.69,.75,.80),smoothstep(.0,.8,d.y));
            vec3 hedge=mix(vec3(.16,.21,.15),vec3(.30,.36,.25),leaves);
            vec3 streetSky=mix(hedge,overcast,smoothstep(.058,.073,d.y-.028*noise1(a*23.)));
            gl_FragColor=vec4(mix(col,streetSky,courtyard),1.);
          }`}));
      bld.skyMaterial=skymat;
      const sky=new T.Mesh(bld.own(new T.SphereGeometry(80,40,22)),skymat);sky.position.set(cx,1,cz);scene.add(sky);
    }
    const skyLight=new T.HemisphereLight(0xfffaf0,0xd7c8b7,bld.cutaway?1.56:1.75);
    scene.add(skyLight);
    const fill=new T.DirectionalLight(0xe2edff,bld.cutaway?.68:.5);
    fill.position.set(cx+5,7,cz+3);fill.target.position.set(cx,0,cz);scene.add(fill,fill.target);
    const sun=new T.DirectionalLight(0xffecc8,bld.cutaway?2.45:2.22);
    sun.position.set(cx-span*.72,span*(bld.cutaway?1.15:.66),cz-span*.84);
    sun.target.position.set(cx,0,cz);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
    sun.shadow.camera.left=sun.shadow.camera.bottom=-span*.72;
    sun.shadow.camera.right=sun.shadow.camera.top=span*.72;
    sun.shadow.camera.near=.1;sun.shadow.camera.far=span*4+10;
    sun.shadow.bias=-.00022;sun.shadow.normalBias=.018;
    scene.add(sun,sun.target);bld.resources.add(sun.shadow);
    bld.exteriorLights={skyLight,sun,fill};
    if(!bld.cutaway) {
      // Local diffuse light from an aperture plus a weaker bounce from the
      // room supplies the falloff that uniform environment lighting lacks.
      bld.bounce=new T.PointLight(0xffebcc,1,7,1.8);
      bld.daylight=new T.PointLight(0xf6f5ee,1,8,1.75);
      scene.add(bld.bounce,bld.daylight);
    }
  }

  function defaults(id) {
    const r=window.houseRooms?.find(r=>r.id===id)||{};
    return {
      paint:r.defaultPaint,
      floor:{shape:r.defaultShape||'cuadrado',color:r.defaultColor||'1A',second:r.defaultSecond,bond:r.defaultBond||'vertical',active:true},
      wall:{shape:r.defaultWallShape||'ta030',color:r.defaultWallColor||'1A',bond:r.defaultWallBond||'vertical',active:r.wallDefault??true},
      toggles:Object.fromEntries((r.toggles||[]).map(t=>[t.id,t.default])),layout:r.initialLayout||r.defaultLayout
    };
  }

  let patioPlasterGrain;
  async function applyPatioGrain(bld,room,state) {
    if(bld.grainApplied)return;
    const source=room.views.find(v=>v.image.endsWith('page-12-image67.jpg'));
    if(!source)return;
    if(!patioPlasterGrain)patioPlasterGrain=HouseRender.render(room,source,state,true).then(photo=>{
      // The unbroken white return to the right of the gate gives a native
      // stucco sample. Remove the lighting bias; the 3D lights supply shade.
      const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(photo,556,157,96,96,0,0,96,96);
      const data=ctx.getImageData(0,0,96,96).data,out=ctx.createImageData(192,192);
      let mean=0;for(let i=0;i<data.length;i+=4)mean+=data[i+1]/(96*96);
      for(let y=0;y<192;y++)for(let x=0;x<192;x++){
        const source=4*(Math.min(y,191-y)*96+Math.min(x,191-x));
        const grain=clamp(235+2.6*(data[source+1]-mean),180,255);
        out.data.set([grain,grain,grain,255],4*(192*y+x));
      }
      ctx.putImageData(out,0,0);return canvas;
    }).catch(error=>{patioPlasterGrain=null;throw error;});
    const sample=await patioPlasterGrain;
    if(bld.disposed||bld.grainApplied)return;
    const texture=bld.own(new bld.T.CanvasTexture(sample));
    texture.wrapS=texture.wrapT=bld.T.RepeatWrapping;texture.repeat.set(2.4,2.4);
    texture.colorSpace=bld.T.SRGBColorSpace;
    const plaster=bld.rooms.get('terraza-entrada').exteriorWall;
    plaster.map=texture;plaster.bumpMap=texture;plaster.bumpScale=.003;plaster.needsUpdate=true;
    bld.grainApplied=true;
  }

  // Photographs have different centres of projection. Use only a photo taken
  // at this station. Fix its rectilinear rays in world space so turning or
  // zooming never stretches it across an angle the original camera did not see.
  async function preparePhotoSector(bld,roomId,cameraIndex,state) {
    const record=FloorSurvey.rooms[roomId],anchor=record.cameras[cameraIndex];
    const room=window.houseRooms.find(r=>r.id===roomId);
    const view=anchor?.photoFov && !bld.cutaway && room?.views.find(v=>v.image===anchor.image);
    for(const sector of bld.photoSectors?.values()||[])sector.mesh.visible=false;
    bld.activePhoto=null;
    if(!view)return;
    bld.photoSectors??=new Map();
    let sector=bld.photoSectors.get(anchor.image);
    if(!sector){
      const [photo]=await Promise.all([HouseRender.render(room,view,state,false,2),applyPatioGrain(bld,room,state)]);
      if(bld.disposed)return;
      // The room can change while an offline photo bundle is loading.
      if(bld.photoSectors.has(anchor.image))sector=bld.photoSectors.get(anchor.image);
      else {
        const T=bld.T, image=bld.own(new T.CanvasTexture(photo));
        image.colorSpace=T.SRGBColorSpace;
        const seam={value:0};
        const material=bld.own(new T.MeshBasicMaterial({map:image,transparent:true,depthTest:false,
          depthWrite:false,toneMapped:false,side:T.FrontSide}));
        material.onBeforeCompile=shader=>{
          shader.uniforms.seam=seam;
          shader.fragmentShader='uniform float seam;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
            #include <map_fragment>
            vec2 boundary=min(vMapUv,1.0-vMapUv);
            diffuseColor.a*=smoothstep(-0.005,mix(-0.001,0.16,seam),min(boundary.x,boundary.y));`);
        };
        const aspect=photo.width/photo.height,half=Math.tan(anchor.photoFov*Math.PI/360);
        const size=bld.own(new T.PlaneGeometry(2*half*aspect,2*half));
        const mesh=new T.Mesh(size,material);
        const [x,z]=FloorSurvey.position(roomId,anchor.at), [tx,tz]=FloorSurvey.position(roomId,anchor.to);
        const y=anchor.eye??1.55,az=Math.atan2(tx-x,tz-z),el=anchor.pitch*Math.PI/180;
        const forward=new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
        const eye=new T.Vector3(x,y,z);
        mesh.position.copy(eye).add(forward);mesh.lookAt(eye);
        mesh.renderOrder=100;mesh.visible=false;bld.scene.add(mesh);mesh.updateMatrixWorld(true);
        const right=new T.Vector3(-Math.cos(az),0,Math.sin(az));
        sector={mesh,eye,forward,right,up:right.clone().cross(forward),aspect,half,seam,image:anchor.image};
        bld.photoSectors.set(anchor.image,sector);
      }
    }
    if(!bld.disposed&&active&&stage===bld&&currentId===roomId&&currentIndex===cameraIndex){
      sector.mesh.visible=true;bld.activePhoto=sector;
    }
  }

  // Keep the native photograph while all four screen corners are inside it.
  // As the view uncovers the model, feather the border and dissolve the
  // entire photograph over the first eight degrees to avoid a floating rectangle.
  function anchorOpacity(photo, dir) {
    const T=stage.T, hx=Math.tan(verticalFov*Math.PI/360)*camera.aspect;
    const hy=Math.tan(verticalFov*Math.PI/360);
    const right=new T.Vector3(-Math.cos(yaw),0,Math.sin(yaw));
    const up=right.clone().cross(dir);
    let extent=0;
    for(const x of [-hx,hx])for(const y of [-hy,hy]){
      const ray=dir.clone().addScaledVector(right,x).addScaledVector(up,y);
      const depth=ray.dot(photo.forward);
      if(depth<=0)return 0;
      extent=Math.max(extent,Math.abs(ray.dot(photo.right))/(depth*photo.half*photo.aspect),
        Math.abs(ray.dot(photo.up))/(depth*photo.half));
    }
    if(extent<=1.004)return 1;
    const turn=Math.acos(clamp(dir.dot(photo.forward),-1,1))*180/Math.PI;
    const angularFade=clamp((8-turn)/5,0,1);
    const edgeFade=clamp((1.36-extent)/.29,0,1);
    return Math.min(angularFade,edgeFade);
  }
  function photoCoverage() {
    const photo=stage?.activePhoto;
    if(!active||!photo?.mesh.visible||stage.cutaway)return null;
    const dir=new stage.T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
    if(anchorOpacity(photo,dir)>.5)return {image:photo.image,atCenter:true,kind:"anchor"};
    return PatioPhotos.atCenter(stage,photo.eye,dir);
  }

  function draw() {
    frame=0;if(!active||!stage||!camera)return;
    const rect=surface.getBoundingClientRect();
    const w=Math.round(rect.width||surface.parentElement?.clientWidth||800);
    const h=Math.round(rect.height||surface.parentElement?.clientHeight||480);
    const displayDensity=window.devicePixelRatio||1;
    const density=stage.activePhoto?displayDensity:Math.min(displayDensity,2);
    if(renderer.getPixelRatio()!==density)renderer.setPixelRatio(density);
    if(w!==renderWidth||h!==renderHeight) {
      renderer.setSize(w,h,false);renderWidth=w;renderHeight=h;
    }
    const aspect=w/h;
    if(stage.cutaway) {
      const [x0,z0,x1,z1]=stage.extent;
      const cw=Math.abs(Math.cos(yaw)),sw=Math.abs(Math.sin(yaw)),width=x1-x0,depth=z1-z0;
      const projectedW=width*cw+depth*sw;
      const projectedH=(width*sw+depth*cw)*Math.sin(pitch)+2.05*Math.cos(pitch);
      const fullHeight=Math.max(projectedH,projectedW/aspect)*1.12*orbit.zoom;
      camera.left=-fullHeight*aspect/2;camera.right=-camera.left;camera.top=fullHeight/2;camera.bottom=-camera.top;
      const distance=Math.max(width,depth)*2.1+9,flat=distance*Math.cos(pitch);
      camera.position.set(target.x+Math.sin(yaw)*flat,target.y+Math.sin(pitch)*distance,target.z+Math.cos(yaw)*flat);
      camera.lookAt(target);
    }else{
      camera.fov=verticalFov;camera.aspect=aspect;
      const photo=stage.activePhoto;
      if(photo){
        const alignment=photo.forward.x*Math.sin(yaw)*Math.cos(pitch)+photo.forward.y*Math.sin(pitch)+photo.forward.z*Math.cos(yaw)*Math.cos(pitch);
        photo.mesh.material.opacity=anchorOpacity(photo,new stage.T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)));
        photo.seam.value=clamp((1-alignment)*700 + Math.max(0,Math.tan(verticalFov*Math.PI/360)/photo.half-1)*8,0,1);
      }
      const flat=Math.cos(pitch);
      camera.lookAt(camera.position.x+Math.sin(yaw)*flat,camera.position.y+Math.sin(pitch),camera.position.z+Math.cos(yaw)*flat);
    }
    camera.updateProjectionMatrix();renderer.render(stage.scene,camera);
  }
  function invalidate() {if(active&&!frame)frame=requestAnimationFrame(draw);}
  function heading() {
    return {dx:Math.sin(yaw)*(stage?.cutaway?-1:1),dz:Math.cos(yaw)*(stage?.cutaway?-1:1),pitch,verticalFov:camera?.fov};
  }
  function changed() {
    invalidate();
    surface.dispatchEvent(new CustomEvent('floor-view-change',{detail:{...heading(),photo:photoCoverage()}}));
  }
  function zoom(factor) {
    if(stage.cutaway)orbit.zoom=clamp(orbit.zoom*factor,.36,2.4);
    else verticalFov=clamp(verticalFov*factor,35,stage.activePhoto?Math.max(90,2*Math.atan(stage.activePhoto.half)*180/Math.PI+12):90);
    changed();
  }
  function rotate(dx,dy) {
    yaw=(yaw+dx)%TAU;
    pitch=stage.cutaway?clamp(pitch+dy,.25,1.52):clamp(pitch+dy,-1.47,1.47);
    changed();
  }
  function pick(x,y) {
    if(!stage?.cutaway)return;
    const T=window.THREE,rect=surface.getBoundingClientRect();
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1),camera);
    const hit=ray.intersectObjects(stage.pickMeshes,false)[0];
    if(hit?.object.userData.roomId)surface.dispatchEvent(new CustomEvent('floor-room-select',{detail:{roomId:hit.object.userData.roomId}}));
  }

  function controls(canvas) {
    canvasListeners=new AbortController();const {signal}=canvasListeners;
    const listen=(target,type,fn,opts={})=>target.addEventListener(type,fn,{...opts,signal});
    canvas.style.touchAction='none';if(!canvas.hasAttribute('tabindex'))canvas.tabIndex=0;
    const pointers=new Map();
    let travelled=0,lastDistance=0;
    function separation() {
      const [a,b]=[...pointers.values()];return b?Math.hypot(a.x-b.x,a.y-b.y):0;
    }
    listen(canvas,'pointerdown',e=>{
      if(!active||e.button!==0)return;
      if(!pointers.size)travelled=0;
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pointers.size===2){lastDistance=separation();travelled=10;}
      canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
    });
    listen(canvas,'pointermove',e=>{
      const previous=pointers.get(e.pointerId);if(!active||!previous||!stage)return;
      const dx=e.clientX-previous.x,dy=e.clientY-previous.y;
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});travelled+=Math.hypot(dx,dy);
      if(pointers.size===2) {
        const d=separation();if(lastDistance>1&&d>1)zoom(lastDistance/d);lastDistance=d;
      }else if(pointers.size===1){
        const scale=stage.cutaway?.007:(verticalFov*Math.PI/180)/(renderHeight||400);
        rotate(dx*scale,dy*scale);
      }
    });
    listen(canvas,'pointerup',e=>{
      if(!pointers.has(e.pointerId))return;
      pointers.delete(e.pointerId);
      if(active&&!pointers.size&&travelled<5)pick(e.clientX,e.clientY);
    });
    listen(canvas,'lostpointercapture',e=>pointers.delete(e.pointerId));
    listen(canvas,'pointercancel',e=>pointers.delete(e.pointerId));
    listen(canvas,'wheel',e=>{
      if(!active||!stage)return;e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-150,150)*.0015));
    },{passive:false});
    listen(canvas,'keydown',e=>{
      if(!active||!stage)return;
      const step=e.shiftKey?.16:.075;
      switch(e.key){
        case 'ArrowLeft':rotate(step,0);break;
        case 'ArrowRight':rotate(-step,0);break;
        case 'ArrowUp':rotate(0,step);break;
        case 'ArrowDown':rotate(0,-step);break;
        case '+':case '=':zoom(.9);break;
        case '-':case '_':zoom(1.11);break;
        case 'Home':resetPose();changed();break;
        default:return;
      }
      e.preventDefault();
    });
    listen(canvas,'webglcontextlost',e=>{e.preventDefault();active=false;});
    listen(canvas,'webglcontextrestored',()=>{
      if(!stage)return;
      active=true;renderer.shadowMap.needsUpdate=true;invalidate();
    });
  }

  function mount(canvas) {
    if(renderer&&surface===canvas)return true;
    if(renderer){canvasListeners.abort();observer?.disconnect();renderer.dispose();stage?.dispose();stage=null;cameraKey=planKey=null;}
    surface=canvas;renderer=null;
    const T=window.THREE;
    try {
      renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    }catch(error){console.warn('Visor de plantas: WebGL no disponible.',error);return false;}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
    renderWidth=renderHeight=0;controls(canvas);observer=new ResizeObserver(invalidate);observer.observe(canvas);
    return true;
  }

  function resetPose() {
    const T=window.THREE,record=FloorSurvey.rooms[currentId];
    if(stage.streetElevation){
      const visible=currentId==='terraza-entrada';
      const {skyLight,sun,fill}=stage.exteriorLights;
      // The visit shows both doors, the paving and the side walls in patio
      // shade, with soft sky bounce. The rest of the floor uses its indoor rig.
      skyLight.color.setHex(visible?0xd4e1f4:0xfffaf0);
      skyLight.groundColor.setHex(visible?0xb8c1cc:0xd7c8b7);
      skyLight.intensity=visible?1.40:1.75;
      sun.color.setHex(visible?0xe8ecf1:0xffecc8);sun.intensity=visible?.88:2.22;
      fill.intensity=visible?.31:.50;
      if(stage.skyMaterial)stage.skyMaterial.uniforms.courtyard.value=visible?1:0;
      if(stage.streetElevation[0]?.visible!==visible)renderer.shadowMap.needsUpdate=true;
      for(const mesh of stage.streetElevation)mesh.visible=visible;
    }
    if(stage.cutaway) {
      const [left,near,right,far]=stage.extent;
      const wide=(surface.clientWidth||800)/(surface.clientHeight||480)>1.2;
      yaw=wide?1.06:.34;pitch=.91;orbit={zoom:1};
      target=new T.Vector3((left+right)/2,.4,(near+far)/2);
      camera=new T.OrthographicCamera(-1,1,1,-1,.03,160);
    }else{
      const c=record.cameras?.[currentIndex]||record.cameras?.[0];
      const roomForPosition=c?.positionRoom||currentId;
      const at=c?FloorSurvey.position(roomForPosition,c.at):[(stage.extent[0]+stage.extent[2])/2,(stage.extent[1]+stage.extent[3])/2];
      const to=c?FloorSurvey.position(roomForPosition,c.to):[at[0],at[1]+1];
      yaw=Math.atan2(to[0]-at[0],to[1]-at[1]);pitch=(c?.pitch??-5)*Math.PI/180;
      verticalFov=c?.photoFov??c?.fov??64;camera=new T.PerspectiveCamera(verticalFov,1,.028,160);
      camera.position.set(at[0],(c?.eye??record.eye??1.55)+(c?.heightOffset||0),at[1]);
      const local=stage.rooms.get(currentId)||stage.rooms.get(roomForPosition);
      if(local) {
        const [l,t,r,b]=bounds(local.outline);
        const mid=[(l+r)/2,(t+b)/2];
        const lights=stage.windows.get(local.id)||[];
        const wp=lights.sort((a,b)=>Math.hypot(a[0]-at[0],a[2]-at[1])-Math.hypot(b[0]-at[0],b[2]-at[1]))[0];
        stage.daylight.position.set(...(wp||[mid[0],local.record.height*.79,mid[1]]));
        stage.daylight.intensity=local.record.exterior?0:wp?3.5:2.4;
        stage.bounce.position.set(mix(mid[0],at[0],.26),1.01,mix(mid[1],at[1],.26));
        stage.bounce.intensity=local.record.exterior?0:1.35;
      }
    }
  }

  async function show(canvas,roomId,state,cameraIndex=0,overview=false,settingsForRoom) {
    if(!window.THREE||!window.FloorSurvey||!canvas)return false;
    const record=FloorSurvey.rooms[roomId];
    if(!record?.model?.outline||!mount(canvas))return false;
    const cameraRecord=record.cameras?.[cameraIndex];
    const level=(!overview && cameraRecord?.level)||record.level;
    const members=Object.entries(FloorSurvey.rooms).filter(([,r])=>r.level===level&&r.model?.outline);
    const states=Object.fromEntries(members.map(([id])=>[id,id===roomId?state:settingsForRoom?.(id)||defaults(id)]));
    if(level!=='cellar')states.escalera=roomId==='escalera'?state:settingsForRoom?.('escalera')||defaults('escalera');
    const key=JSON.stringify([level,!!overview,states]);
    const pose=JSON.stringify([level,!!overview,...(overview?[]:[roomId,cameraIndex])]);
    const ticket=++run;currentId=roomId;currentIndex=cameraIndex;active=true;
    if(key!==planKey) {
      const next=new Building(window.THREE,!!overview);
      try {
        next.level=level;next.states=states;
        next.boundaries=members.flatMap(([id,r])=>{
          const outline=r.model.outline.map(p=>FloorSurvey.position(id,p));
          return outline.map((a,i)=>{const b=outline[(i+1)%outline.length];return {id,a,u:direction(a,b),length:distance(a,b)};});
        });
        for(const [id,r] of members)buildRoom(next,id,r,states[id]||defaults(id));
        buildStairs(next,level,states);
        next.extent=bounds(members.flatMap(([id,r])=>r.model.outline.map(p=>FloorSurvey.position(id,p))));
        const porch=next.rooms.get('porche');
        if(porch)next.extent[1]=Math.min(next.extent[1],bounds(porch.outline)[1]-gardenDepth-.15);
        background(next,next.extent);
      }catch(error){
        next.dispose();console.error('No se pudo construir la planta.',error);
        if(ticket===run)active=false;return false;
      }
      const old=stage;stage=next;planKey=key;old?.dispose();
      renderer.shadowMap.needsUpdate=true;
    }
    if(cameraKey!==pose||!camera) {resetPose();cameraKey=pose;}
    else if(!overview && stage.bounce && !stage.bounce.userData.placed) {
      const orientation=[yaw,pitch,verticalFov];resetPose();[yaw,pitch,verticalFov]=orientation;
    }
    if(stage.bounce)stage.bounce.userData.placed=true;
    const current=stage;
    try {
      await Promise.all([...current.tileJobs,PatioPhotos.prepare(current,roomId,state),preparePhotoSector(current,roomId,cameraIndex,state)]);
      if(run!==ticket||stage!==current)return true;
      draw();return true;
    } catch(error) {
      if(run!==ticket||stage!==current)return true;
      console.warn('No se pudo preparar el material TERRA para esta planta.',error);
      stage.dispose();stage=null;planKey=cameraKey=null;active=false;return false;
    }
  }

  function hide() {active=false;++run;if(frame)cancelAnimationFrame(frame);frame=0;}
  function capture() {
    if(!stage||!surface||!active)return null;
    draw();return surface.toDataURL('image/jpeg',.98);
  }

  return {show,hide,stop:hide,capture,heading,photoCoverage};
})();
