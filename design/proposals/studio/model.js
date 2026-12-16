"use strict";
// Centimetres, clockwise from plan north. x,y are centres, z is above the floor.
// Wall offsets increase to the right on horizontal walls, down on vertical ones.
window.StudioModel=(()=>{
  const copy=o=>structuredClone(o);
  const clamp=(v,l,h)=>Math.min(h,Math.max(l,v)), rad=a=>a*Math.PI/180;
  const uid=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16)).join("-");
  function direction(record,[x,y,u,v]){
    const [[x0,y0],[x1],[,y1]]=record.model.outline;
    return {x:(x-x0)/(x1-x0),y:(y-y0)/(y1-y0),dx:(u-x)/(x1-x0),dy:(v-y)/(y1-y0)};
  }
  function cameras(record){
    return record.cameras.filter(c=>!c.positionRoom).map(c=>({
      ...c,eye:100*c.eye,...direction(record,[...c.at,...c.to])
    }));
  }
  const kinds={
    bed:["Cama",90,190,75], double:["Cama doble",150,200,90], table:["Mesilla",40,38,51],
    cabinet:["Armario",120,56,217], shelves:["Estantería",80,32,190],
    desk:["Escritorio",110,55,74],chair:["Silla",44,48,83], armchair:["Butaca",68,72,81],
    rug:["Alfombra",100,150,1], lamp:["Lámpara",34,34,143],
    partition:["Tabique",120,10,255], radiator:["Radiador",85,12,54],
    shelf:["Repisa y espejo",120,18,112], fan:["Ventilador",103,103,24],art:["Cuadro",65,3,68]
  };
  const walls=["Entrada","Radiador","Ventana","Cabeceros"];
  const make=kind=>{
    const [label,w,d,h]=kinds[kind];
    return {id:uid(),kind,label,w,d,h,x:0,y:0,z:0,a:0,finish:'original'};
  };
  function guest(record,settings={}){
    const {model,openings}=record,[[left,north],[east],[,south]]=model.outline;
    const X=x=>Math.round((x-left)*model.sx),Y=y=>Math.round((y-north)*model.sy);
    const [[hinge],[end]]=model.doors[0],[[lo],[hi]]=model.windows[0];
    const opening=openings.find(o=>o.type==="window");
    const s={w:X(east),d:Y(south),h:Math.round(record.height*100),thick:10,
      paint:{walls:"linen-white",ceiling:"neutral-white",...settings.paint},
      floor:settings.floor||{shape:"hexagono",color:"1A",active:true,bond:"vertical"},
      wall:settings.wall||{shape:"ta006",color:"T2",active:false,bond:"vertical"},
      holes:[
        {id:"door",kind:"door",side:0,start:X(end),w:X(hinge-end+left),sill:0,h:204,reverse:true},
        {id:"window",kind:"window",side:2,start:X(lo),w:X(hi-lo+left),sill:Math.round(opening.sill*100),h:Math.round((opening.head-opening.sill)*100),reverse:false}
      ],items:[]};
    for(const [i,item] of model.things.entries()){
      if(item.kind==="curtain"||item.when&&!settings.toggles?.[item.when])continue;
      const k=item.kind, fixed=["cabinet","radiator","shelf","art","fan"].includes(k);
      const o={...make(k),id:'base-'+i,x:X(item.x),y:Y(item.y),w:item.w,d:item.d,
        a:item.rotation||0,fixed,label:fixed||k==="rug"?kinds[k][0]:item.label};
      if(k==="radiator"||k==="shelf"){o.w=item.d;o.d=item.w;o.a=90;}
      s.items.push(o);
    }
    return fit(s);
  }
  function axes(o){const c=Math.cos(rad(o.a)),s=Math.sin(rad(o.a));return [[c,s],[-s,c]]}
  function corners(o){
    const [[a,b],[c,d]]=axes(o);
    return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
      [o.x+i*a*o.w/2+j*c*o.d/2,o.y+i*b*o.w/2+j*d*o.d/2]);
  }
  const distance=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]);
  const extents=o=>{
    const [[c,s]]=axes(o);
    return [(Math.abs(c)*o.w+Math.abs(s)*o.d)/2,(Math.abs(s)*o.w+Math.abs(c)*o.d)/2];
  };
  function place(s,o,x,y,snap=false){
    const [a,b]=extents(o);
    function align(n,r,limit,key,index){
      if(2*r>limit+.001)return limit/2;
      if(snap){
        const anchors=[r,limit-r,limit/2];
        for(const p of s.items){
          if(p.id===o.id||p.fixed||p.kind==='rug')continue;
          const t=extents(p)[index];
          anchors.push(p[key]-t-r,p[key]+t+r,p[key]);
        }
        n=anchors.find(v=>Math.abs(v-n)<4)??n;
      }
      return clamp(n,r,limit-r);
    }
    o.x=align(x,a,s.w,"x",0);o.y=align(y,b,s.d,"y",1);
    return o;
  }
  const length=(s,side)=>side%2?s.d:s.w;
  function fit(s){
    if(![s.w,s.d,s.h,s.thick].every(Number.isFinite)||s.w<150||s.d<150||s.h<200||s.w>1500||s.d>1500||s.h>500||s.thick<4||s.thick>60)
      throw Error('Revisa las medidas de la habitación.');
    for(const h of s.holes){
      const l=length(s,h.side);
      h.w=clamp(h.w,30,l);h.start=clamp(h.start,0,l-h.w);
      h.sill=h.kind==='door'?0:clamp(h.sill,0,s.h-30);
      h.h=clamp(h.h,h.kind==='door'?150:30,s.h-h.sill);
    }
    for(const o of s.items){
      if(o.kind==='radiator'||o.kind==='shelf'){o.x=s.w-o.d/2;o.z=o.kind==='shelf'?73:19}
      if(o.kind==='fan')o.z=s.h-o.h-2;
      if(o.kind==='art'){o.x=o.d/2;o.z=120}
      if(o.kind==='partition')o.h=s.h;
      if(!o.locked)place(s,o,o.x,o.y);
    }
    return s;
  }
  function opening(s,o,u=0,v=0){
    const t=o.start+u;
    return [[t,v],[s.w-v,t],[t,s.d-v],[v,t]][o.side];
  }
  function sector(s,o){
    const base=o.reverse?o.w:0,dir=o.reverse?-1:1;
    return [opening(s,o,base),...Array.from({length:33},(_,i)=>
      opening(s,o,base+dir*Math.cos(i*Math.PI/64)*o.w,Math.sin(i*Math.PI/64)*o.w))];
  }
  function overlap(a,b){
    for(const p of [a,b]){
      for(let i=0;i<p.length;i++){
        const [x,y]=p[i],[x1,y1]=p[(i+1)%p.length],len=distance([x,y],[x1,y1]);
        const dot=([u,v])=>(u*(y-y1)+v*(x1-x))/len;
        const aa=a.map(dot),bb=b.map(dot);
        if(Math.max(...aa)<=Math.min(...bb)+.01||Math.max(...bb)<=Math.min(...aa)+.01)return false;
      }
    }
    return true;
  }
  function apertures(s){
    return s.holes.map(h=>({
      lo:h.sill,hi:h.sill+h.h,
      points:h.kind==="door"?sector(s,h):[opening(s,h),opening(s,h,h.w),opening(s,h,h.w,4),opening(s,h,0,4)],
      warning:h.kind==="door"?" invade el giro de la puerta.":" tapa la ventana."
    }));
  }
  function issues(s){
    const openings=apertures(s);
    const notes=[];
    const parts=s.items.map(corners);
    for(const [i,o] of s.items.entries()){
      if(parts[i].some(([x,y])=>x<-.01||y<-.01||x>s.w+.01||y>s.d+.01)||o.h+o.z>s.h+.01)
        notes.push(o.label+' sobresale de la habitación.');
      if(o.kind==='rug')continue;
      for(let j=0;j<i;j++){
        const p=s.items[j];
        if(p.kind==='rug'||o.z>=p.z+p.h||p.z>=o.z+o.h)continue;
        if(overlap(parts[i],parts[j]))notes.push(o.label+' se solapa con '+p.label+'.');
      }
      for(const h of openings){
        if(o.z<h.hi&&o.z+o.h>h.lo&&overlap(parts[i],h.points))notes.push(o.label+h.warning);
      }
    }
    for(const [i,h] of s.holes.entries()){
      if(s.holes.slice(i+1).some(p=>p.side===h.side&&p.start<h.start+h.w&&p.start+p.w>h.start))notes.push('Hay dos huecos solapados.');
    }
    return [...new Set(notes)];
  }
  function gaps(s,o){
    const [u,v]=extents(o);
    const g={left:o.x-u,right:s.w-o.x-u,top:o.y-v,bottom:s.d-o.y-v};
    for(const p of s.items){
      if(p.id===o.id||['rug','art','fan'].includes(p.kind))continue;
      const [r,t]=extents(p),x=p.x-o.x,y=p.y-o.y;
      if(Math.abs(y)<t+v) {
        const key=x>0?'right':'left';g[key]=Math.min(g[key],Math.abs(x)-r-u);
      }
      if(Math.abs(x)<r+u){
        const key=y>0?'bottom':'top';g[key]=Math.min(g[key],Math.abs(y)-t-v);
      }
    }
    return Object.fromEntries(Object.entries(g).map(([k,v])=>[k,Math.max(0,Math.round(v))]));
  }
  // Test only the newcomer against precomputed obstacles. Looking at the
  // total number of warnings misses two objects with the same label.
  function insert(s,o,point,snap=true){
    if(point)place(s,o,...point,snap);
    else {
      const [a,b]=extents(o);
      const obstacles=o.kind==="rug"?[]:[
        ...s.items.filter(p=>p.kind!=="rug"&&o.z<p.z+p.h&&p.z<o.z+o.h).map(corners),
        ...apertures(s).filter(p=>o.z<p.hi&&o.z+o.h>p.lo).map(p=>p.points)
      ].map(points=>{
        const x=points.map(p=>p[0]),y=points.map(p=>p[1]);
        const axisAligned=points.length===4&&new Set(x).size===2&&new Set(y).size===2;
        return {points,axisAligned,left:Math.min(...x),right:Math.max(...x),top:Math.min(...y),bottom:Math.max(...y)};
      });
      const candidates=(r,len,start,end)=>{
        const values=new Set([r,len-r,len/2]);
        for(const p of obstacles){values.add(p[start]-r);values.add(p[end]+r)}
        for(let x=r;x<len-r;x+=Math.max(8,len/60))values.add(x);
        return [...values].filter(x=>x>=r-.001&&x<=len-r+.001).sort((x,y)=>x-y);
      };
      const xs=candidates(a,s.w,"left","right"),ys=candidates(b,s.d,"top","bottom");
      const rectangular=o.a%90===0;
      let free=false;
      search:for(const y of ys)searchPoint:for(const x of xs){
        o.x=x;o.y=y;
        for(const p of obstacles){
          if(x+a<=p.left+.01||x-a>=p.right-.01||y+b<=p.top+.01||y-b>=p.bottom-.01)continue;
          if((rectangular&&p.axisAligned)||overlap(corners(o),p.points))continue searchPoint;
        }
        free=true;break search;
      }
      if(!free)place(s,o,s.w/2,s.d/2);
    }
    s.items.push(o);
  }
  function validate(s){
    const bad=()=>{throw Error("El diseño no tiene un formato válido.")};
    const numeric=(o,keys)=>keys.every(k=>Number.isFinite(o[k])&&Math.abs(o[k])<=3000);
    if(!s||!Array.isArray(s.items)||s.items.length>80||!Array.isArray(s.holes)||s.holes.length>12)bad();
    const ids=new Set();
    for(const o of [...s.holes,...s.items]){
      if(typeof o.id!=="string"||!/^[\w-]{1,60}$/.test(o.id)||ids.has(o.id))bad();
      ids.add(o.id);
    }
    for(const o of s.holes)if(typeof o.reverse!=="boolean"||![0,1,2,3].includes(o.side)||!['door','window'].includes(o.kind)||!numeric(o,['w','start','sill','h']))bad();
    for(const o of s.items)if(typeof o.kind!=="string"||!Object.hasOwn(kinds,o.kind)||
      o.locked!=null&&typeof o.locked!=="boolean"||o.fixed!=null&&typeof o.fixed!=="boolean"||
      Math.max(o.w,o.d)>1500||o.h>500||o.w<10||o.d<({bed:75,double:75,art:1,partition:4}[o.kind]??10)||typeof o.label!=="string"||o.label.length>100||
      !numeric(o,['x','y','z','w','d','h','a'])||Math.min(o.w,o.d,o.h)<=0||o.z<0||!['original','linen','sage','clay','oak','walnut'].includes(o.finish))bad();
    if(!s.paint||!['walls','ceiling'].every(k=>['linen-white','neutral-white'].includes(s.paint[k])))bad();
    for(const surface of [s.floor,s.wall]){
      if(!surface||typeof surface.shape!=='string'||typeof surface.color!=='string')bad();
      if(window.TerraPicker||typeof TerraPicker!=='undefined'){
        if(!TerraPicker.formats.has(surface.shape))bad();
        Object.assign(surface,TerraPicker.normalize(surface,{shape:'hexagono',color:'1A',active:true}));
      }
    }
    s.floor.active=true;
    return fit(s);
  }
  function book(reference,saved){
    const initial={active:0,designs:[{name:'Propuesta A',room:copy(reference)}]};
    let data=initial;
    if(saved?.designs?.length&&saved.designs.length<=24&&saved.designs[saved.active]&&Number.isInteger(saved.active)){
      for(const d of saved.designs){
        if(typeof d.name!=='string'||!d.name.trim()||d.name.length>60)throw Error('Nombre no válido');
        validate(d.room);
      }
      data=saved;
    }
    const stacks=new WeakMap();
    const design=()=>data.designs[data.active];
    function history(){
      if(!stacks.has(design()))stacks.set(design(),{back:[],next:[]});
      return stacks.get(design());
    }
    const swap=(from,to)=>{if(from.length){to.push(design().room);design().room=from.pop()}};
    return {data,reference:copy(reference),get current(){return design().room},
      get canUndo(){return history().back.length>0},get canRedo(){return history().next.length>0},
      commit(room){
        const next=validate(copy(room));
        if(JSON.stringify(design().room)===JSON.stringify(next))return;
        const h=history();h.back.push(design().room);if(h.back.length>80)h.back.shift();h.next=[];
        design().room=next;
      },
      undo(){swap(history().back,history().next)},redo(){swap(history().next,history().back)},
      select(i){if(data.designs[i])data.active=i},
      fork(name,room=design().room){
        if(data.designs.length>=24)throw Error("Ya hay 24 propuestas. Exporta una antes de eliminarla.");
        data.designs.push({name,room:validate(copy(room))});data.active=data.designs.length-1;
      }};
  }
  return {guest,cameras,direction,make,place,insert,kinds,walls,fit,validate,issues,book,distance,corners,extents,sector,opening,length,gaps,rad,clamp,uid};
})();
