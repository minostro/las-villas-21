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
  // Londres vertical, 80 × 190. Use the full cabinet width for clearance checks.
  const wallBed={w:96.6,h:208.5,closed:40,open:211,mattressW:80,mattressD:190};
  const kinds={
    bed:["Cama",90,190,75], double:["Cama doble",150,200,90], table:["Mesilla",40,38,51],
    cabinet:["Armario",120,56,217], shelves:["Estantería",80,32,190],
    desk:["Escritorio",110,55,74],chair:["Silla",44,48,83], armchair:["Butaca",68,72,81],
    rug:["Alfombra",100,150,1], lamp:["Lámpara",34,34,143],
    partition:["Tabique",120,10,255], radiator:["Radiador",85,12,54],
    shelf:["Repisa",120,18,16],mirror:["Espejo",90,2.2,91], fan:["Ventilador",103,103,24],art:["Cuadro",65,3,68],
    wallbed:["Cama abatible",wallBed.w,wallBed.closed,wallBed.h]
  };
  const rooms={
    invitados:{
      proposals:[
        {key:"sin-espejo-ni-repisa",name:"Sin espejo ni repisa",omit:["mirror","shelf"]},
        {key:"camas-abatibles",name:"Camas abatibles",omit:["mirror","shelf","art"],wallBeds:true}
      ],
      title:"Dormitorio de invitados",dressing:"Cortinas",walls:["Entrada","Pared derecha","Ventana","Pared izquierda"],
      directions:["Desde la entrada","Desde la ventana hacia la entrada","Hacia la pared derecha"],
      minute:"50",photos:[["23","Desde la entrada"],["26","Camas y armario"],["21","Desde el umbral"],["33","Paso entre las camas"],["35","Ventana y espejo"]],
      tileLabel:"Zócalo de 35 cm junto al radiador",yaw:-.52
    },
    flexible:{
      title:"Dormitorio 2",dressing:"Cenefa de la ventana",walls:["Pared superior","Pared derecha","Ventana","Entrada"],
      directions:["Desde el umbral","Hacia la ventana","Hacia el rellano","Hacia la escalera"],
      minute:"44",photos:[["37","Desde la entrada"],["34","Cama y mesillas"],["30","Hacia el rellano"],["29","Radiador y repisa"],["25","Escritorio y ventana"],["20","Cuadro y cabecero"],["19","Junto al armario"]],
      tileLabel:"Cerámica entre escritorio y ventana",yaw:-1.24
    }
  };
  function band(s){
    if(s.roomId==="flexible"){
      const win=s.holes.find(o=>o.id==="window"&&o.side===2);
      if(!win||win.sill<=70)return null;
      return {side:2,start:win.start,end:win.start+win.w,low:70,high:Math.min(win.sill,91)};
    }
    return {side:1,start:64,end:s.d-51,low:0,high:35};
  }
  const make=kind=>{
    const [label,w,d,h]=kinds[kind];
    return {id:uid(),kind,label,w,d,h,x:0,y:0,z:0,a:0,finish:'original'};
  };
  // The house mesh centres the guest mirror 139 cm above the floor over this shelf.
  function guestMirror(shelf){
    const mirror=make("mirror");
    return {...mirror,id:"base-mirror",fixed:true,y:shelf.y,a:90,z:139-mirror.h/2};
  }
  function fromSurvey(roomId,record,settings={}){
    const {model,openings}=record,[[left,north],[east],[,south]]=model.outline;
    const X=x=>Math.round((x-left)*model.sx),Y=y=>Math.round((y-north)*model.sy);
    function aperture(id,[[x0,y0],[x1,y1]]){
      const side=x0===x1?(x0===left?3:1):(y0===north?0:2);
      const [a,b]=side%2?[y0,y1]:[x0,x1],scale=side%2?model.sy:model.sx;
      const window=id==="window"&&openings.find(o=>o.type==="window");
      return {id,kind:id,side,start:(side%2?Y:X)(Math.min(a,b)),w:Math.round(Math.abs(b-a)*scale),
        sill:window?Math.round(window.sill*100):0,h:window?Math.round((window.head-window.sill)*100):204,reverse:a>b};
    }
    const bedroom2=roomId==="flexible";
    const s={roomId,dressing:true,w:X(east),d:Y(south),h:Math.round(record.height*100),thick:10,
      paint:{walls:"linen-white",ceiling:"neutral-white",...settings.paint},
      floor:settings.floor||{shape:"hexagono",color:"1A",active:true,bond:"vertical"},
      wall:settings.wall||{shape:"ta006",color:"T2",active:false,bond:"vertical"},
      holes:[aperture("door",model.doors[0]),aperture("window",model.windows[0])],items:[]};
    for(const [i,item] of model.things.entries()){
      const k=item.kind;
      if(k==="curtain"||k==="roller"||item.when&&!settings.toggles?.[item.when])continue;
      const fixed=["cabinet","radiator","shelf","art","fan","desk"].includes(k);
      const o={...make(k),id:'base-'+i,x:X(item.x),y:Y(item.y),w:item.w,d:item.d,
        h:item.h??kinds[k][3],a:item.rotation||0,fixed,label:k==="rug"?kinds[k][0]:item.label};
      if(k==="radiator"||k==="shelf"){o.w=item.d;o.d=item.w;o.a=bedroom2?-90:90}
      if(k==="shelf"&&!bedroom2)o.label=kinds.shelf[0];
      if(k==="bed"&&settings.toggles?.linen)o.finish="linen";
      s.items.push(o);
      if(k==="shelf"&&!bedroom2)s.items.push(guestMirror(o));
    }
    return fit(s);
  }
  const guest=(record,settings)=>fromSurvey("invitados",record,settings);
  function proposalRoom(reference,preset){
    const room=copy(reference);
    room.items=room.items.filter(o=>!preset.omit.includes(o.kind));
    if(preset.wallBeds){
      for(const o of room.items.filter(p=>p.kind==="bed")){
        const windowSide=o.y>room.d/2;
        Object.assign(o,{kind:"wallbed",down:windowSide,label:"Abatible · "+(windowSide?"Ventana":"Armario")});
      }
    }
    return fit(room);
  }
  function attachedSide(s,o){
    if(o.kind==="mirror")return 1;
    if(o.kind==="art")return s.roomId==="flexible"?1:3;
    if(o.kind==="radiator"||o.kind==="shelf")return s.roomId==="flexible"?3:1;
    if(o.kind==="desk"&&o.fixed)return 2;
  }
  function visibleInElevation(s,o,side){
    if(o.kind==="fan")return false;
    const wall=o.fixed&&o.kind==="cabinet"?0:attachedSide(s,o);
    if(wall!==undefined)return wall===side;
    // Keep furniture crossing the centre line, remove pieces entirely in the foreground.
    const [a,b]=extents(o);
    return [o.y-b<=s.d/2,o.x+a>=s.w/2,o.y+b>=s.d/2,o.x-a<=s.w/2][side];
  }
  function wardrobeGap(s,bed){
    const cabinet=s.items.find(o=>o.fixed&&o.kind==="cabinet");
    if(!cabinet||bed?.kind!=="bed"||bed.a%90!==0)return null;
    const [a,b]=extents(bed);
    if(Math.abs(bed.x-cabinet.x)>=a+cabinet.w/2||bed.y<cabinet.y)return null;
    return Math.max(0,Math.round(bed.y-b-cabinet.y-cabinet.d/2));
  }
  function axes(o){
    const angle=rad(o.a),clean=v=>Math.abs(v)<1e-12?0:v;
    const c=clean(Math.cos(angle)),s=clean(Math.sin(angle));
    return [[c,s],[-s,c]];
  }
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
      if(o.kind==="wallbed"){
        // Hinge stays at x=0 even if a resized room is too short for the bed.
        const d=o.down?wallBed.open:wallBed.closed;
        Object.assign(o,{fixed:true,w:wallBed.w,h:wallBed.h,d,x:d/2,a:-90,z:0});
        continue;
      }
      const side=attachedSide(s,o);
      if(side===1||side===3)o.x=side===1?s.w-o.d/2:o.d/2;
      if(side===2)o.y=s.d-28;
      if(o.kind==='radiator'||o.kind==='shelf')o.z=o.kind==='shelf'?73:19;
      if(o.kind==='fan')o.z=s.h-o.h-2;
      if(o.kind==='art')o.z=120;
      if(o.kind==='mirror'){o.x=s.w-2;o.z=139-o.h/2}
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
      hole:h,lo:h.sill,hi:h.sill+h.h,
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
        if(o.z>=h.hi||o.z+o.h<=h.lo||!overlap(parts[i],h.points))continue;
        const door=h.hole;
        // For the left entrance, the fully opened leaf faces the wardrobe edge.
        if(door.kind==="door"&&door.side===3&&o.fixed&&o.kind==="cabinet"&&o.a===0&&
          Math.abs(h.points[0][1]-o.y)<=o.d/2){
          const reach=Math.round(o.x-o.w/2);
          notes.push(o.label+" · Posible roce durante el giro. La hoja mide unos "+Math.round(door.w)+
            " cm y hay unos "+reach+" cm desde la bisagra hasta el armario. Comprueba ambas medidas en la habitación.");
        }else notes.push(o.label+h.warning);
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
      if(p.id===o.id||['rug','art','fan','mirror'].includes(p.kind))continue;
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
  // A full legacy proposal may gain one item when its mirror is separated.
  const itemLimit=s=>s.roomId==="invitados"?81:80;
  function canRemove(o,renovation){
    return !!o&&!o.locked&&(!o.fixed||renovation===true);
  }
  function emptyRoom(s){
    s.items=s.items.filter(o=>o.kind==="partition");
    s.dressing=false;
  }
  function missing(s,reference){
    const ids=new Set(s.items.map(o=>o.id));
    return reference.items.filter(o=>o.kind!=="partition"&&!ids.has(o.id));
  }
  // Reinsert by original ID and draw order. Preserve edits to surviving pieces.
  function recover(s,reference,id){
    const pieces=missing(s,reference).filter(o=>id===undefined||o.id===id);
    if(s.items.length+pieces.length>itemLimit(s))throw Error("Retira alguna pieza antes de recuperar otras.");
    const order=new Map(reference.items.map((o,i)=>[o.id,i]));
    const rank=o=>order.get(o.id)??order.size;
    s.items.push(...copy(pieces));
    s.items.sort((a,b)=>rank(a)-rank(b));
    if(id===undefined)s.dressing=reference.dressing;
  }
  function validate(s,expected){
    const bad=()=>{throw Error("El diseño no tiene un formato válido.")};
    const numeric=(o,keys)=>keys.every(k=>Number.isFinite(o[k])&&Math.abs(o[k])<=3000);
    if(!s||!Array.isArray(s.items)||!Array.isArray(s.holes)||s.holes.length>12)bad();
    // Version 1 guest files predate the room field.
    s.roomId??="invitados";
    if(s.dressing===undefined)s.dressing=true;
    if(typeof s.dressing!=="boolean")bad();
    if(typeof s.roomId!=="string"||!Object.hasOwn(rooms,s.roomId)||expected&&s.roomId!==expected)bad();
    if(s.items.length>itemLimit(s))bad();
    // Only the combined legacy mesh has this height. A standalone shelf must
    // never recreate a mirror that was deliberately removed.
    const combined=s.roomId==="invitados"&&s.items.find(o=>o?.kind==="shelf"&&o.fixed&&o.h===112);
    if(combined){
      if(s.items.length>=itemLimit(s))bad();
      Object.assign(combined,{h:kinds.shelf[3],label:kinds.shelf[0]});
      s.items.splice(s.items.indexOf(combined)+1,0,guestMirror(combined));
    }
    const ids=new Set();
    for(const o of [...s.holes,...s.items]){
      if(typeof o.id!=="string"||!/^[\w-]{1,60}$/.test(o.id)||ids.has(o.id))bad();
      ids.add(o.id);
    }
    for(const o of s.holes)if(typeof o.reverse!=="boolean"||![0,1,2,3].includes(o.side)||!['door','window'].includes(o.kind)||!numeric(o,['w','start','sill','h']))bad();
    for(const o of s.items)if(typeof o.kind!=="string"||!Object.hasOwn(kinds,o.kind)||
      o.kind==="wallbed"&&(s.roomId!=="invitados"||typeof o.down!=="boolean")||
      o.locked!=null&&typeof o.locked!=="boolean"||o.fixed!=null&&typeof o.fixed!=="boolean"||
      Math.max(o.w,o.d)>1500||o.h>500||o.w<10||o.d<({bed:75,double:75,art:1,mirror:1,partition:4}[o.kind]??10)||typeof o.label!=="string"||o.label.length>100||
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
        validate(d.room,reference.roomId);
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
        const next=validate(copy(room),reference.roomId);
        if(JSON.stringify(design().room)===JSON.stringify(next))return;
        const h=history();h.back.push(design().room);if(h.back.length>80)h.back.shift();h.next=[];
        design().room=next;
      },
      undo(){swap(history().back,history().next)},redo(){swap(history().next,history().back)},
      select(i){if(data.designs[i])data.active=i},
      fork(name,room=design().room){
        if(data.designs.length>=24)throw Error("Ya hay 24 propuestas. Exporta una antes de eliminarla.");
        data.designs.push({name,room:validate(copy(room),reference.roomId)});data.active=data.designs.length-1;
      }};
  }
  return {guest,fromSurvey,rooms,proposalRoom,wallBed,band,attachedSide,visibleInElevation,wardrobeGap,cameras,direction,make,place,insert,kinds,fit,canRemove,emptyRoom,missing,recover,validate,issues,book,distance,corners,extents,sector,opening,length,gaps,rad,clamp,uid};
})();
