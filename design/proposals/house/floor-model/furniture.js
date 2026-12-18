"use strict";

// Furniture footprints are in centimetres, with the origin on the floor.
// A bed's head, a chair's back and a cabinet's wall side face local -Z.
(() => {
  const caches = new WeakMap();
  const tau = 2 * Math.PI;
  const grain = {
    oak: ["#bd966d", "#8c6747"], honey: ["#ad733e", "#86502e"],
    cherry: ["#80533d", "#583525"], walnut: ["#634234", "#473023"],
    maple: ["#d0ac83", "#aa805c"]
  };
  const colors = {
    cotton:"#f4ebde", ecru:"#ded1bb", linen:"#e9dfcd", piping:"#c4b8a2",
    cream:"#e4d7bf", olive:"#7f815a", sage:"#9c9b73", moss:"#565d40",
    indigo:"#505674", mustard:"#efb847", ochre:"#e6a439", gold:"#b79959",
    wine:"#864543", ink:"#343433", screen:"#233039", steel:"#aab1ae",
    ivory:"#efebdc", ceramic:"#eee8df", enamel:"#f6f7f3", basin:"#e6e9e5",
    mirror:"#aebcbb", water:"#a2babb", tileApron:"#c7b49d",
    stone:"#d7c7af", glass:"#adc8be", rubber:"#474641", toasted:"#927556",
    lacquer:"#f4f3ef", warmLacquer:"#eaddc9", sandLacquer:"#bda58e", plaster:"#e7deca", brick:"#a77656", soot:"#343335", terracotta:"#b88665",
    paper:"#dcd4b9", foliage:"#66774f", leaf:"#829269", forest:"#4f6549",
    granite:"#645a4f", cardboard:"#b89972", tape:"#ceb98c", blue:"#677586", milk:"#f5f0e2",
    amber:"#be8c59", clay:"#a97463", charcoal:"#494744", frost:"#c3ccbd"
  };
  function resources(T) {
    if (!caches.has(T)) caches.set(T, {geometry:new Map(), materials:new Map(), textures:new Map()});
    return caches.get(T);
  }
  function acquire(map, key, make) {
    if (!map.has(key)) {
      const value = make();
      value.userData.houseFurnitureShared = true;
      map.set(key, value);
    }
    return map.get(key);
  }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const fract = x => x - Math.floor(x);
  const rgb = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16));
  const mix = (a,b,t) => a.map((v,i) => v + (b[i]-v)*t);
  const florals = new Set(["principal", "flexible", "invitados", "infantil", "drape", "valance", "stripe"]);
  // IMG_2968 (01:31), IMG_2967 (00:05), IMG_2964 (00:21) and IMG_2965 (00:01).
  // The cover patterns distinguish the four photographed beds even in a top view.
  function textilePixel(key,u,v) {
    const weave = ((Math.floor(u*256)%2) - (Math.floor(v*256)%2))*3;
    if(key==="stripe"){
      const bands=[[42,54,104],[74,107,154],[163,187,88],[217,191,93],[94,126,82],[52,66,116]];
      return bands[Math.floor(fract(u*4)*bands.length)].map(c=>c+weave);
    }
    let base = [234,226,205];
    if (key === "infantil") {
      const stripe = fract(v*13);
      base = stripe < .36 ? [232,171,66] : stripe < .58 ? [248,215,131] : [197,120,52];
      if (stripe>.65 && stripe<.85 && Math.cos(u*58*Math.PI + Math.cos(v*82*Math.PI))>.38) base=[244,204,120];
    } else {
      const guest = key==="invitados", flexible=key==="flexible";
      const repeat = guest ? 19 : flexible ? 10 : 14;
      const row = Math.floor(v*repeat*1.35);
      const x = fract(u*repeat + (row%2)*.5)-.5, y=fract(v*repeat*1.35)-.5;
      const stem = .13*Math.sin(y*7);
      if (Math.abs(x-stem)<.025 && Math.abs(y)<.36) base=[125,137,93];
      for (const sign of [-1,1]) {
        const a=x-sign*.14, b=y-sign*.12;
        if ((a+sign*b)**2/.033+(a-sign*b)**2/.008<1) base=flexible?[120,146,101]:[150,153,106];
      }
      if ((x+.09)**2+(y+.2)**2<.009) base=flexible ? [186,112,83] : guest?[139,82,72]:[190,160,119];
      if (key==="drape") {
        if(u>.944) base=[132,69,65];
        else if(u>.92 && u<.93) base=[166,122,90];
      }
      if (guest) {
        const hem=Math.min(u,1-u,v,1-v);
        if(hem>.055 && hem<.091) base=[129,63,59];
        if(hem>.061 && hem<.083 && fract((u+v)*100)<.3) base=[178,117,95];
        if(hem>.1 && hem<.106) base=[144,91,73];
      }
    }
    return base.map(n=>n+weave);
  }
  function texture(T,key) {
    return acquire(resources(T).textures,key,()=>{
      const size=256, pixels=new Uint8Array(size*size*4), wood=grain[key];
      const first=wood && rgb(wood[0]), second=wood && rgb(wood[1]);
      for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
        const u=(x+.5)/size,v=(y+.5)/size;
        let c;
        if(wood) {
          const waves = Math.sin(tau*(u*1.7 + v*1.1))*1.6 + Math.sin(tau*(u*.9-v*.8))*.7;
          const fibers = Math.sin(tau*v*18 + waves + 1.4*Math.sin(tau*v*3));
          const pores = Math.cos(v*tau*85+waves*.9)*.055;
          c=mix(first,second,clamp(.19+.17*fibers+.10*Math.cos(tau*v*32+waves)+pores,0,.62));
        } else if(key==="granite"){
          const chip=fract(Math.sin(x*92.73+y*71.37)*43758),broad=Math.cos(u*32+Math.sin(v*18))*2;
          const glint=chip>.91 ? (chip-.91)*530 : 0;
          c=[75+broad+glint+chip*23,69+broad+glint+chip*22,62+broad+glint+chip*20];
        } else if (florals.has(key)) {
          c=textilePixel(key,u,v);
        } else {
          const thread=((x%3===0 ? -1 : .6)+(y%3===0 ? -.7 : .5))*7;
          const variation=Math.sin(x*3.1+y*7.7)*3;
          c=[248+thread+variation,247+thread+variation,245+thread+variation];
        }
        const i=(y*size+x)*4;
        for(let j=0;j<3;j++)pixels[i+j]=clamp(Math.round(c[j]),0,255);
        pixels[i+3]=255;
      }
      const result=new T.DataTexture(pixels,size,size,T.RGBAFormat);
      result.colorSpace=T.SRGBColorSpace;
      result.wrapS=result.wrapT=T.RepeatWrapping;
      result.magFilter=T.LinearFilter;
      result.minFilter=T.LinearMipmapLinearFilter;
      result.generateMipmaps=true;
      result.needsUpdate=true;
      return result;
    });
  }
  function material(T,key) {
    return acquire(resources(T).materials,key,()=>{
      const wood=key in grain, cover=florals.has(key), fabric=key.startsWith("weave:");
      const color=fabric?key.slice(6):key;
      const opts={color:wood || cover ? 0xffffff : (colors[color]||color),roughness:.82};
      if(key==="granite"){opts.color=0xffffff;opts.map=texture(T,key);opts.roughness=.38;}
      if(key==="drape")opts.side=T.DoubleSide;
      if(key==="sheer")Object.assign(opts,{color:0xfcf5e8,side:T.DoubleSide,transparent:true,opacity:.54,depthWrite:false});
      if(key==="bulb")Object.assign(opts,{color:0xfff4de,emissive:0xfff1d7,emissiveIntensity:.8});
      if(wood || cover || fabric) opts.map=texture(T,wood || cover ? key : "weave");
      if(key==="steel") Object.assign(opts,{metalness:.6,roughness:.32});
      if(key==="glass") Object.assign(opts,{transparent:true,opacity:.23,depthWrite:false,roughness:.15,side:T.DoubleSide});
      if(key==="enamel" || key==="ceramic" || key==="basin") opts.roughness=.28;
      if(key==="frost") Object.assign(opts,{color:0xcdd1c8,transparent:true,opacity:.76,depthWrite:false,roughness:.6});
      if(key==="mirror") Object.assign(opts,{color:0xcbd6d3,metalness:.06,roughness:.23});
      if(["lacquer","warmLacquer","sandLacquer"].includes(key)) opts.roughness=.38;
      const m=new T.MeshStandardMaterial(opts);
      m.name="Villa 21 · "+key;
      return m;
    });
  }

  // Rounded edges keep their radius in centimetres on long slender boards.
  // The central quad of each face spans its full flat region.
  function board(T,w,h,d,r) {
    r=Math.min(r,w/2,h/2,d/2);
    return acquire(resources(T).geometry,["board",w,h,d,r].join("/"),()=>{
      if(r<.1) return new T.BoxGeometry(w,h,d);
      const shape=new T.BoxGeometry(2,2,2,5,5,5), p=shape.attributes.position;
      const n=shape.attributes.normal, uv=shape.attributes.uv;
      const half=[w/2,h/2,d/2], normal=new T.Vector3();
      for(let i=0;i<p.count;i++){
        const point=[p.getX(i),p.getY(i),p.getZ(i)];
        const face=[n.getX(i),n.getY(i),n.getZ(i)];
        const curved=point.map(v=>Math.sign(v)*Math.max(0,(Math.abs(v)-.201)/.799));
        normal.fromArray(curved).normalize();
        const xyz=point.map((v,j)=>Math.sign(v)*(half[j]-r)+normal.getComponent(j)*r);
        p.setXYZ(i,...xyz);n.setXYZ(i,normal.x,normal.y,normal.z);
        const [x,y,z]=xyz;
        if(face[1]) uv.setXY(i,.5+x/w,.5-z/d);
        else if(face[0]) uv.setXY(i,.5+z/d,.5+y/h);
        else uv.setXY(i,.5+x/w,.5+y/h);
      }
      return shape;
    });
  }
  function meshGeometry(T,positions,uv,indices) {
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);g.computeVertexNormals();
    return g;
  }
  // Rolls a cross-section through outer wall, rim and hollow interior. A high
  // exponent gives the bath its rectangular rim; exponent 2 gives an oval.
  function ringSurface(T,key,rings,steps=32) {
    return acquire(resources(T).geometry,key,()=>{
      const p=[],uv=[],indices=[];
      const sewn=key.startsWith("sewn/");
      const maxX=sewn?Math.max(...rings.map(r=>r[0])):1,maxZ=sewn?Math.max(...rings.map(r=>r[1])):1;
      for(let j=0;j<rings.length;j++){
        const [rx,rz,y,power=2,offset=0]=rings[j];
        for(let k=0;k<steps;k++){
          const a=k*tau/steps,c=Math.cos(a),s=Math.sin(a);
          p.push(Math.sign(c)*Math.abs(c)**(2/power)*rx,y,offset+Math.sign(s)*Math.abs(s)**(2/power)*rz);
          if(sewn)uv.push(.5+p[p.length-3]/(2*maxX),.5+p[p.length-1]/(2*maxZ));
          else uv.push(k/steps,j/(rings.length-1));
          if(j+1<rings.length){
            const i=j*steps+k,next=j*steps+(k+1)%steps;
            indices.push(i,i+steps,next,next,i+steps,next+steps);
          }
        }
      }
      return meshGeometry(T,p,uv,indices);
    });
  }
  class Parts {
    constructor(T,group=new T.Group()) { this.T=T;this.group=group; }
    layer(x=0,y=0,z=0,turn=0) {
      const p=new Parts(this.T);
      p.group.position.set(x,y,z);p.group.rotation.y=turn;this.group.add(p.group);
      return p;
    }
    add(geometry,finish,x,y,z) {
      const mesh=new this.T.Mesh(geometry,material(this.T,finish));
      mesh.position.set(x,y,z);mesh.castShadow=finish!=="glass";mesh.receiveShadow=true;
      this.group.add(mesh);return mesh;
    }
    box(w,h,d,x,y,z,finish,r=0) { return this.add(board(this.T,w,h,d,r),finish,x,y,z); }
    cone(top,bottom,height,x,y,z,finish,segments=16) {
      const geo=acquire(resources(this.T).geometry,["cone",top,bottom,height,segments].join("/"),
        ()=>new this.T.CylinderGeometry(top,bottom,height,segments));
      return this.add(geo,finish,x,y,z);
    }
    oval(w,h,d,x,y,z,finish) {
      const g=acquire(resources(this.T).geometry,"orb",()=>new this.T.SphereGeometry(.5,16,10));
      const m=this.add(g,finish,x,y,z);m.scale.set(w,h,d);return m;
    }
    rod(a,z,r,finish,rTop=r) {
      const v=new this.T.Vector3(z[0]-a[0],z[1]-a[1],z[2]-a[2]);
      const g=acquire(resources(this.T).geometry,["rod",r,rTop].join("/"),
        ()=>new this.T.CylinderGeometry(rTop,r,1,8));
      const m=this.add(g,finish,(z[0]+a[0])/2,(z[1]+a[1])/2,(z[2]+a[2])/2);
      m.scale.y=v.length();m.quaternion.setFromUnitVectors(new this.T.Vector3(0,1,0),v.normalize());
      return m;
    }
    profile(key,rings,finish,x=0,y=0,z=0,n=32) {
      return this.add(ringSurface(this.T,key,rings,n),finish,x,y,z);
    }
  }
  const sides=[-1,1];
  function legs(b,w,d,h,thick,finish,splay=0,y=0) {
    for(const i of sides)for(const j of sides) {
      b.rod([i*w/2,y+.24,j*d/2],[i*(w/2-splay),h+y,j*(d/2-splay)],thick*.38,finish,thick*.5);
    }
  }
  function handle(b,x,y,z,width=10) {
    b.rod([x-width/2,y,z],[x-width/2,y,z+1.5],.55,"steel");
    b.rod([x-width/2-.4,y,z+1.5],[x+width/2+.4,y,z+1.5],.7,"steel");
    b.rod([x+width/2,y,z],[x+width/2,y,z+1.5],.55,"steel");
  }
  function vase(b,x,y,z,size,finish="ivory") {
    const r=size*.23;
    return b.profile("vase/"+size,[[r*.48,r*.48,0],[r,r,size*.18],[r*.9,r*.9,size*.47],
      [r*.37,r*.37,size*.74],[r*.38,r*.38,size*.81],[r*.25,r*.25,size*.81]],finish,x,y,z,18);
  }
  function lamp(b,x,y,z,h=39) {
    const scale=h/39,stand=b.layer(x,y,z);stand.group.scale.setScalar(scale);
    stand.cone(6.6,7.2,2,0,1,0,"walnut");
    stand.profile("lamp-stem",[[2.9,2.9,1],[4,4,4],[2.5,2.5,8],[1,1,15],[1.6,1.6,24]],"gold");
    stand.cone(6,11.4,14,0,28.5,0,"weave:ivory",24);
    stand.cone(6.2,6.2,.7,0,35.6,0,"ecru",24);
  }
  function quilt(b,w,d,drop,finish) {
    const T=b.T,key=["cover",w,d,drop].join("/");
    const g=acquire(resources(T).geometry,key,()=>{
      const positions=[],uv=[],indices=[],cols=36,rows=28;
      const head=-d/2+27,footLine=d/2-5.8;
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const u=i/cols,v=j/rows,side=Math.abs(2*u-1);
        const edge=clamp((side-.88)/.12,0,1),foot=clamp((v-.93)/.07,0,1);
        const sag=Math.max(edge,foot);
        const wrinkles=Math.sin(v*18+u*5)+.42*Math.sin(v*49-u*14);
        const x=Math.sign(u-.5)*((w/2-5.6)*Math.min(1,side/.88)+4.2*Math.sin(edge*Math.PI/2)+.55*edge*Math.sin(v*53));
        const z=head+(footLine-head)*Math.min(1,v/.93)+4.5*Math.sin(foot*Math.PI/2)+.5*foot*Math.sin(u*43);
        const y=49 - drop*sag**1.25 + .65*wrinkles + (1-sag)*.6*Math.cos(u*23-v*7) + edge*.85*Math.sin(v*48);
        positions.push(x,y,z);uv.push(u,1-v);
        if(i<cols&&j<rows){
          const a=j*(cols+1)+i,c=a+cols+1;
          indices.push(a,c,a+1,c,c+1,a+1);
        }
      }
      return meshGeometry(T,positions,uv,indices);
    });
    b.add(g,finish,0,0,0);
  }
  function pillow(b,w,d,h,x,y,z,finish) {
    const bands=[[.015,-.51],[.6,-.46],[.87,-.33],[.972,-.15],[1,-.027],[.985,.045],[.968,.16],[.88,.34],[.65,.46],[.32,.52],[.005,.53]];
    return b.profile(["sewn",w,d,h].join("/"),bands.map(([size,height])=>
      [size*w/2,size*d/2,h*height,3.8]),finish,x,y,z,32);
  }
  function bed(b,w,d,room,state) {
    const wood=room==="infantil"||room==="flexible"?"honey":"walnut";
    const linen=state?.toggles?.linen && room!=="invitados", finish=linen?"weave:linen":room;
    const pillowFinish=linen?"weave:cotton":room==="infantil"?"weave:mustard":"weave:ecru";
    legs(b,w-17,d-20,15,7,wood);
    b.box(w-10,17,d-13,0,20,0,wood,2);
    b.box(w-11,21,d-15,0,36,0,"weave:cotton",5);
    const head=d*-0.5+2.5, h=room==="invitados"?75:room==="principal"?95:78;
    b.box(w, h-9, 4.5,0,h/2+4.5,head,wood,1.6);
    b.box(w-9,h*.31,1.5,0,h*.79,head+2.7,room==="principal"?"cherry":wood,2);
    b.box(w,3.8,5.2,0,h-2,head+.1,wood,1.1);
    quilt(b,w,d,room==="invitados"?30:room==="principal"?25:19,finish);
    const pillows=w>115?2:1,each=(w-10)/pillows;
    for(let i=0;i<pillows;i++) {
      const x=each*(i-(pillows-1)/2);
      const bedding=pillow(b,each-5,38,12,x,51.3,-d/2+24,
        room==="invitados"&&!linen?"invitados":pillowFinish);
      bedding.rotation.x=.14;
      bedding.rotation.y=i===0?.025:-.03;
    }
    if(linen) b.box(w*.89,3.6,12,0,51,-d/2+41,"weave:linen",1.7);
  }
  function drawer(b,w,h,x,y,z,wood,knob=false) {
    b.box(w,h,1.8,x,y,z,wood,.65);
    if(knob)b.oval(2,2.3,1.8,x,y,z+1.5,"gold");
    else handle(b,x,y,z+1,Math.min(11,w*.35));
  }
  function nightstand(b,w,d,room,item) {
    const wood=room==="principal"?"cherry":"honey";
    const p=b.layer(0,0,0,room==="infantil"?Math.PI/2:-Math.PI/2);
    legs(p,d-7,w-7,9,5,wood);
    p.box(d-3,40,w-4,0,28,-1,wood,1.2);
    for(let i=0;i<2;i++) drawer(p,d-5,17,0,18+i*19,w/2-3,wood,true);
    p.box(d,3,w,0,49,0,wood,1.2);
    if(room!=="flexible" || item.label.includes("escritorio"))lamp(p,0,51,-w*.16);
  }
  function hallTable(b,item,room) {
    // Appraisal 30/34 shows the mirror over the entry console. The console on
    // the landing carries a shaded lamp in the archived stairs/rellano frame.
    const {w,d}=item,span=Math.max(w,d),depth=Math.min(w,d);
    if(d>w)b=b.layer(0,0,0,-Math.PI/2);
    const h=77, wood="cherry";
    legs(b,span-10,depth-8,h-7,4.6,wood,.5);
    b.box(span-5,8,depth-4,0,h-7,-.5,wood,1.8);
    b.box(span,3.8,depth,0,h-2,0,wood,1.6);
    if(room==="vestibulo"){
      mirror(b,Math.min(span-12,73),78,0,131,-depth/2+1.6,"walnut");
      vase(b,-span*.22,h,0,15,"ivory");vase(b,span*.22,h,-1,12,"ceramic");
    }else lamp(b,-span*.16,h,0,41);
  }
  function chair(b,w,d,style="dining") {
    const outside=style==="patio",office=style==="office",arm=style==="arm";
    const frame=outside?"ivory":office?"charcoal":style==="wardrobe"?"honey":"oak";
    const h=outside?43:arm?34:44, seatH=arm?9:4;
    legs(b,w-7,d-7,h-1,4.1,frame,2.2);
    b.box(w-3,seatH,d-5,0,h,1,arm?"weave:cream":office?"weave:indigo":outside?"ivory":"weave:ecru",seatH*.45);
    const back=arm?73:85;
    for(const side of sides) {
      b.rod([side*(w*.42),h,-d*.29],[side*(w*.43),back,-d*.43],2,frame,1.8);
      if(arm||outside){
        b.rod([side*(w*.44),h,d*.34],[side*(w*.44),h+17,d*.25],1.6,frame);
        b.rod([side*(w*.44),h+17,d*.25],[side*(w*.41),back-8,-d*.40],1.7,frame,2);
      }
    }
    if(outside){
      const sling=b.box(w*.77,32,1.8,0,65,-d*.38,"weave:ivory",.86);
      sling.rotation.x=-.14;
      for(const sign of sides){
        b.rod([sign*w*.43,.9,-d*.35],[sign*w*.43,h+13,d*.27],1,"ivory");
        b.rod([sign*w*.43,.9,d*.34],[sign*w*.43,h+11,-d*.29],1,"ivory");
      }
    }else if(arm||office){
      b.box(w*.82,back-h-2,7,0,(back+h)/2,-d*.365,arm?"weave:cream":"weave:indigo",3.3).rotation.x=-.12;
    }else{
      b.box(w*.85,20,2.8,0,back-12,-d*.405,frame,1.3).rotation.x=-.14;
      b.box(w*.73,15,1.6,0,back-12,-d*.405+1.5,"weave:#b99a72",.7).rotation.x=-.14;
    }
  }
  function desk(b,w,d,room,item) {
    if(room==="flexible" && item.rotation===undefined) b=b.layer(0,0,0,Math.PI);
    const wood=room==="trastero"?"oak":room==="buhardilla"?"cherry":"honey", h=item.h??74;
    b.box(w,3.5,d,0,h-1.75,0,wood,1);
    for(const side of sides)b.box(2.4,h-4,d-4,side*(w/2-2.8),(h-4)/2,-.4,wood,.4);
    b.box(w-7,15,2,0,h-11,-d/2+2,wood);
    // 10 December, 13:46:42. Drawers and two closed units flank the chair recess.
    const child=room==="infantil";
    const drawerW=child?26:Math.min(39,w*.24);
    const x=child?-w*.205:(room==="buhardilla"?-1:1)*(w/2-drawerW*.55-2);
    if(child){
      for(const side of sides){
        const left=side<0,span=left?w/2+x-drawerW/2-5:w*.30;
        const center=side*(w/2-span/2-4);
        b.box(span,h-5,d-5,center,(h-5)/2,0,wood,.55);
        drawer(b,span-2,h-12,center,h/2,d/2-2,wood,true);
      }
    }
    b.box(drawerW,59,d-7,x,41,-.5,wood,.6);
    for(let i=0;i<3;i++) drawer(b,drawerW-1,17.4,x,22+i*18.6,d/2-3.8,wood,true);
    if(room==="infantil" || room==="flexible"){
      const seat=b.layer(-w*.035,0,d*.06,Math.PI);
      const seatWood="weave:#9e684b";
      seat.cone(3,3,33,0,23,0,"ink");
      for(let j=0;j<5;j++){
        const a=tau*j/5,x=Math.sin(a)*16,z=Math.cos(a)*15;
        seat.rod([0,8,0],[x,4,z],1.6,"ink");seat.oval(4,4,4,x,2.2,z,"rubber");
      }
      seat.box(39,5,d*.68,0,42,0,seatWood,2.4);
      seat.rod([0,40,-d*.23],[0,62,-d*.36],1.9,"ink");
      seat.box(34,21,4,0,59,-d*.36,seatWood,1.9);
      if(room==="flexible"){
        for(const sign of sides){
          const width=w*.176,side=b.layer(sign*(w/2-width/2),h,0);
          const height=123;
          for(const j of sides)side.box(2.4,height,d*.67,j*(width/2-1.3),height/2,-d*.15,wood,.5);
          for(let j=1;j<=3;j++)side.box(width,2.4,d*.67,0,height*j/3-1.2,-d*.15,wood,.5);
          for(let j=0;j<4;j++)side.box(2.8,14+j,10,j*3.1-width*.27,50+j/2,-d*.15,["paper","blue","ink","paper"][j],.3);
        }
      }
    }
    if(room==="buhardilla"){
      const x=-w*.37;
      b.cone(7,8,2,x,h+1,0,"ink");
      b.rod([x,h+1,0],[x,h+24,-5],.9,"ink");
      b.oval(13,14,13,x,h+26,-4,"#bc3930");
      b.box(105,2,18,-w*.19,132,-d*.5+9,"cherry",.7);
      for(const s of sides)b.box(3,11,3,-w*.19+44*s,126,-d*.5+2,"steel");
    }
    if(room==="trastero")b.box(w*.46,2,d*.4,-w*.18,h+1,1,"charcoal",.5);
  }
  function shelves(b,w,d,h,wood,storage=false,decor=true) {
    const t=storage?2.2:3;
    if(!storage) b.box(w,h,1.6,0,h/2,-d/2+1,wood);
    for(const side of sides) {
      if(storage)for(const z of sides)b.box(t,h,t,side*(w/2-t/2),h/2,z*(d/2-t/2),"steel");
      else b.box(t,h,d,side*(w/2-t/2),h/2,0,wood,.55);
    }
    const levels=storage?[8,62,116,169,h-2]:h<150?[h*.32,h*.64,h-2]:[7,70,111,150,h-2];
    for(let i=0;i<levels.length;i++){
      const y=levels[i];b.box(w,t,d,0,y,0,wood,.5);
      if(i===levels.length-1 || !decor)continue;
      if(storage){
        for(let j=0;j<3;j++){
          const cw=w*.20, ch=16+(i+j)%3*3, cx=(j-1)*w*.29;
          b.box(cw,ch,d*.69,cx,y+t/2+ch/2,0,j%2?"cardboard":"toasted",.8);
          b.box(3,.5,d*.69,cx,y+t/2+ch+.2,0,"tape");}
      } else if(i===1||i===3){
        const bw=Math.min(3.2,w*.053);
        for(let j=0;j<5;j++) {
          const bookH=12+((j*7+i)%9);
          b.box(bw,bookH,Math.min(15,d*.6),-w*.31+bw*1.12*j,y+t/2+bookH/2,-d*.04,
            ["blue","paper","clay","moss","paper"][j],.35);
        }
      } else if(i>0) vase(b,w*.13,y+t/2,-d*.06,21,"ceramic");
    }
  }
  function wardrobe(b,w,d,wood,h=217) {
    const n=Math.max(1,Math.round(w/48));
    b.box(w-1,h-6,d-4,0,h/2-1,-1.7,wood,.9);
    const each=(w-2)/n, z=d/2-3.5;
    for(let i=0;i<n;i++){
      const x=each*(i-(n-1)/2);
      b.box(each-1.4,h-14,2,x,h/2+1,z,wood,.8);
      for(const [center,height] of [[h*.42,h*.66],[h*.875,h*.14]]) {
        b.box(each-9,height,1.3,x,center,z+1.3,"maple",.65);
        b.box(each-12,height-3,1.3,x,center,z+1.9,wood,.6);
      }
      const hx=x+(i%2===0?1:-1)*each*.35;
      b.rod([hx,h*.45,z+2.6],[hx,h*.51,z+2.6],.65,"gold");
    }
    b.box(w,5,d,0,h-2.5,0,wood,.7);
    b.box(w-2,7,d-2,0,3.5,-.4,wood,.65);
  }
  function dresser(b,w,d,tv=false) {
    const h=74,wood="cherry";
    b.box(w-4,h-6,d-6,0,h/2,-1,wood,1);
    for(let i=0;i<3;i++)drawer(b,w-6,19.5,0,16+i*20.8,d/2-3.4,wood,true);
    b.box(w,3.5,d,0,h,0,wood,1.1);
    if(tv) {
      const width=Math.min(w*.82,71),p=b.layer(0,h+1.8,-d*.12);
      p.box(width*.37,1.5,10,0,.75,0,"rubber",.65);
      p.box(4,4,3,0,3.1,0,"ink");
      p.box(width,width*.59,3.1,0,width*.295+4,0,"ink",1);
      p.box(width-2.8,width*.59-2.8,.4,0,width*.295+4,1.7,"screen");
    }
  }
  function radiator(b,w,d) {
    const h=54, y=19+h/2;
    b.box(w-2,h-4,d*.54,0,y,-d*.15,"ivory",1.2);
    const n=Math.max(3,Math.round(w/5));
    for(let i=0;i<n;i++)
      b.box((w-2)/n*.88,h,d*.73,(i-(n-1)/2)*(w-2)/n,y,.4,"enamel",1.6);
    for(const s of sides)b.rod([s*(w*.37),9,-d*.1],[s*(w*.37),20,-d*.1],1.2,"ivory");
  }
  function shelfOver(b,w,d) {
    b.box(w,3.6,d,0,87,0,"honey",.8);
    for(const s of sides){
      b.box(3,13,2.5,s*w*.31,79,-d*.33,"honey",.5);
      b.rod([s*w*.31,73,-d*.33],[s*w*.31,85,d*.26],1.3,"honey");
    }
  }
  function cabinet(b,item,room) {
    let {w,d}=item;
    if(d>w){
      b=b.layer(0,0,0,room==="principal"?Math.PI/2:-Math.PI/2);
      [w,d]=[d,w];
    }
    const label=item.label.toLowerCase();
    if(label.includes("radiador") && label.includes("repisa")) {radiator(b,w,Math.min(12,d));shelfOver(b,w,d);}
    else if(label.includes("radiador")) radiator(b,w,d);
    else if(label.includes("televisor")) dresser(b,w,d,true);
    else if(item.baseHeight) shelves(b.layer(0,item.baseHeight,0),w,d,211-item.baseHeight,"honey");
    else if(label.includes("estanter")) shelves(b,w,d,room==="trastero"?211:199,room==="trastero"?"steel":"honey",room==="trastero");
    else if(room==="infantil" && label.includes("armario")) wardrobe(item.rotation===undefined?b.layer(0,0,0,Math.PI):b,w,d,"honey");
    else if(room==="buhardilla") mediaShelves(b,w,d,190,"cherry");
    else wardrobe(b,w,d,"honey");
  }
  function faucet(b,x,y,z,h=12,reach=10) {
    b.cone(2.2,2.7,1,x,y+.5,z,"steel");
    b.rod([x,y+1,z],[x,y+h-1,z],1.45,"steel");
    b.rod([x,y+h-1,z],[x,y+h+1,z+reach*.67],1.3,"steel");
    b.rod([x,y+h+1,z+reach*.67],[x,y+h-1,z+reach],1.3,"steel");
    b.rod([x,y+h+2,z],[x+3.4,y+h+3.3,z-1],.8,"steel");
  }
  function mirror(b,w,h,x,y,z,wood="steel") {
    b.box(w,h,1.8,x,y,z,wood,.75);
    b.box(w-2.8,h-2.8,.65,x,y,z+1,"mirror",.26);
  }
  function basin(b,w,d,room) {
    const h=82, width=w*.92, depth=d*.75, insideW=w*.35, insideD=d*.32;
    const frame=room==="aseo"?"cherry":"ivory";
    b.box(width-8,8,depth-8,0,4,-d*.10,frame,1.1);
    b.box(width-2,h-18,depth-3,0,(h-18)/2+7,-d*.10,frame,2.4);
    for(const s of sides)b.box(3,9,depth-5,s*(width/2-3),75.5,-d*.10,frame,.5);
    for(let i=0;i<2;i++){
      const dw=width/2-2,x=(i-.5)*width/2;
      b.box(dw,h-22,2.1,x,h*.51,d*.28,frame,1.1);
      handle(b,x+(i===0?1:-1)*dw*.27,h*.67,d*.28+1.3,4);
    }
    // Inspection 36/170–171 shows the convex lip and the flush ceramic bowl.
    b.profile("vanity/"+w+"/"+d,[
      [w*.48,d*.46,0,4], [w*.5,d*.5,2,4], [w*.495,d*.494,4.4,4],
      [insideW,insideD,4.6,2.2,2], [insideW*.91,insideD*.88,3.8,2.2,2],
      [insideW*.65,insideD*.63,-3,2,2], [3,3,-7,2,2], [.01,.01,-7,2,2]
    ],"enamel",0,h-2,0);
    b.cone(1.7,1.7,.3,0,h-8.8,2,"steel");faucet(b,0,h+2.7,-d*.37,10,9);
    const wall=-d/2+1.2;
    if(room==="aseo"){
      b.box(w*.87,65,1.4,0,132,wall,"mirror",.6);
      b.oval(w*.87,37,1.4,0,164,wall,"mirror");
      for(const s of sides){
        const x=s*w*.25;
        b.rod([x,186,wall],[x,192,wall+10],.85,"steel");
        b.cone(3,5.5,5,x,190,wall+10,"steel");
        b.oval(8,4,8,x,187,wall+10,"bulb");
      }
    }else{
      mirror(b,w*.93,81,0,141,wall);
      if(room==="bano-familiar"){
        b.box(w,3,15,0,184,wall+6,"ivory",.6);
        for(const k of [-3,-1,1,3]){
          b.cone(3,3,1.5,k*w*.118,181.8,wall+9,"steel");
          b.cone(2.5,2.5,.6,k*w*.118,180.8,wall+9,"bulb");
        }
      }
    }
    if(w>75){
      b.cone(2.4,2.5,8,w*.37,h+6.6,-d*.25,"ivory");b.cone(1.3,1.3,1.3,w*.37,h+11.2,-d*.25,"steel");
    }
  }
  function toilet(b,w,d,isBidet) {
    const basinDepth=isBidet ? d*.49 : d*.369, center=isBidet?0:d*.116;
    b.profile(["foot",w,d,isBidet].join("/"),[
      [w*.27,basinDepth*.61,0,2.5],[w*.32,basinDepth*.65,3,2.5],
      [w*.22,basinDepth*.51,16,2],[w*.35,basinDepth*.8,29,2.2],
      [w*.44,basinDepth*.92,35,2.3]
    ],"ceramic",0,0,center);
    b.profile(["bowl",w,d,isBidet].join("/"),[
      [w*.27,basinDepth*.63,24,2.2],[w*.425,basinDepth*.9,31,2.2],
      [w*.486,basinDepth,36.8,2.4],[w*.48,basinDepth*.998,39,2.4],
      [w*.32,basinDepth*.66,39.4,2.2,1.5],[w*.27,basinDepth*.54,35.8,2,1.5],
      [w*.13,basinDepth*.23,29,2,1.5],[.01,.01,28,2,1.5]
    ],"enamel",0,0,center);
    if(isBidet) {
      faucet(b,0,39,-d*.345,8,7);
      b.cone(1.6,1.6,.4,0,28.5,center+1.5,"steel");
    } else {
      const z=-d*.35;
      b.box(w*.90,32,d*.26,0,54,z,"enamel",4);
      b.box(w*.94,2.8,d*.28,0,70.5,z,"ceramic",1.3);
      b.oval(5,.45,3,0,72,z,"steel");
      b.profile("seat/"+w+"/"+d,[[w*.43,basinDepth*.92,39.6],
        [w*.45,basinDepth*.94,40.5],[w*.44,basinDepth*.93,41.8],
        [w*.31,basinDepth*.62,42],[w*.29,basinDepth*.60,40.4]],
      "cotton",0,0,center+.7);
    }
  }
  function bath(b,w,d,family) {
    const h=53;
    b.profile("tub/"+w+"/"+d,[
      [w*.49,d*.493,0,18],[w*.495,d*.497,h-4,18],[w*.5,d*.5,h-2,18],
      [w*.499,d*.497,h,18],[w*.424,d*.468,h+.3,5],
      [w*.403,d*.447,h-1,4],[w*.37,d*.396,h-12,3.5],
      [w*.31,d*.335,15,3],[w*.25,d*.31,13,3],[.01,.01,13,3]
    ],"enamel",0,0,0,48);
    b.box(1.5,h-4,d-1.6,w/2-1.1,(h-4)/2,0,"tileApron",.55);
    b.cone(2.7,2.7,.45,0,13.4,d*.25,"steel");
    b.rod([-4,h+12,d*.478],[4,h+12,d*.478],1.75,"steel");
    b.rod([0,h+12,d*.478],[0,h+10,d*.398],1.25,"steel");
    {
      const x=w*.477,length=d*(family?.48:.40),z=d*.5-length/2-1,high=130;
      b.box(1,high,length,x,h+high/2,z,family?"frost":"glass",.3);
      for(const end of sides)b.box(1.8,high,2,x,h+high/2,z+end*(length/2-.9),"steel",.6);
      b.box(2.1,2.3,length,x,h+high,z,"steel",.6);
      if(family){
        b.box(1.7,high,1.4,x,h+high/2,z,"steel",.55);
        b.box(3,29,55,w*.49,h-12,-d*.24,"weave:#d78f78",1.45);
        b.box(.6,1.8,53,w*.504,h-23,-d*.24,"weave:#edbfa4",.6);
      }else{
        const railX=-w*.465, width=38;
        b.rod([railX,h+72,-width/2],[railX,h+72,width/2],1.1,"steel");
        b.box(2.2,38,31,railX+1,h+54,0,"weave:ecru",1);
        b.box(2.1,2.1,31,railX+1.6,h+39,0,"weave:linen",.8);
      }
      b.rod([-w*.23,h+15,d*.476],[-w*.23,h+121,d*.476],.85,"steel");
      b.rod([-w*.23,h+118,d*.476],[-w*.23,h+122,d*.42],1.0,"steel");
      b.oval(7,2.7,7,-w*.23,h+121,d*.415,"steel");
    }
  }
  function sofa(b,w,d,room) {
    const attic=room==="buhardilla",n=attic?2:3;
    const cloth=attic?"weave:indigo":"weave:cream",edge=attic?"stripe":"weave:ecru";
    legs(b,w-20,d-17,9,6.4,"walnut");
    b.box(w-7,17,d-7,0,17,0,cloth,4);
    b.box(w-6,9,d-7,0,22.5,0,cloth,4);
    const arm=Math.max(9,w*.044), each=(w-2*arm-3)/n;
    for(const s of sides)b.box(arm,47,d,s*(w/2-arm/2),31.5,0,cloth,arm*.35);
    b.box(w-2*arm,49,d*.18,0,45,-d*.40,cloth,5);
    for(let i=0;i<n;i++){
      const x=each*(i-(n-1)/2);
      b.box(each-1,12,d*.70,x,33,d*.115,cloth,5.9);
      const back=b.box(each-.8,42,d*.188,x,53,-d*.295,edge,7.3);
      back.rotation.x=-.14;
    }
    const xs=attic?[-.32,.32]:[-.34,-.20,.20,.34];
    xs.forEach((f,i)=>{
      const p=pillow(b,attic?29:38,attic?28:40,14,w*f,52,-d*.148,
        attic?"stripe":i%3===0?"weave:ecru":"weave:olive");
      p.rotation.x=Math.PI/2-.24;p.rotation.z=f<0?.12:-.15;
    });
  }
  function shelvedRadiator(b,{w,d,h=190}){
    radiator(b.layer(0,0,-d*.20),w-10,12);
    for(const s of sides)b.box(3,h,d,s*(w/2-1.5),h/2,0,"cherry",.55);
    for(const y of [83,118,153,h-2])b.box(w,3,d,0,y,0,"cherry",.6);
    for(let i=0;i<3;i++){
      const bw=3.5, start=-w/2+7+(i===1?w*.28:0);
      for(let j=0;j<Math.floor(w*.13);j++){
        const height=17+(j*7+i)%10;
        b.box(bw,height,17,start+j*4.1,84.5+35*i+height/2,0,["walnut","paper","indigo","moss","wine"][(i+j)%5],.3);
      }
    }
  }
  function mediaShelves(b,w,d,h,wood) {
    const lw=w*.22,cw=w-lw*2-4;
    b.box(w-2,h-4,2.5,0,h/2,-d/2+1.5,wood);
    shelvedRadiator(b.layer(-w/2+lw/2,0,0),{w:lw,d,h});
    shelves(b.layer(w/2-lw/2,0,0),lw,d,h,wood);
    b.box(cw,56,d-2,0,28,0,wood,1.4);
    for(const s of sides)drawer(b,cw*.47,45,s*cw*.25,28,d/2-1.7,wood,true);
    b.box(cw,3,d,0,57,0,wood,.65);
    b.box(cw*.46,3,17,0,60,2,"ink",1);
    b.box(12,6,4,0,63,0,"ink");
    b.box(106,61,5,0,96,0,"ink",2);
    b.box(102,57,1,0,96,2.8,"screen",.44);
    for(let j=-1;j<=1;j++){
      const x=j*36;
      b.oval(21,21,21,x,h+10,0,"ivory");
      b.oval(7,6,2,x,h+10,10,"ink");
      b.oval(6,6,3,x+6,h+16,5,"ink");
    }
    b.box(cw,3,d,0,h-2,0,wood,.65);
    b.box(cw,3,d,0,136,0,wood,.65);
    for(let i=0;i<12;i++){
      const height=21+(i*5)%8;
      b.box(4,height,17,cw*.43-i*4.4,137.5+height/2,1,["paper","walnut","indigo","wine"][i%4],.3);
    }
  }
  // Visit 13:51:17–42. These pieces sit on the same footprints in plan and orbit.
  function atticSeat(b,{w,d,kind}){
    const open=kind==="reading-chair",cloth=open?"stripe":"weave:#3b4177";
    if(open){
      legs(b,w-9,d-10,57,4,"honey",2);
      for(const s of sides)b.box(6,4,d-5,s*(w/2-4),58,0,"honey",1.8);
    }else{
      b.box(w-9,9,d-16,0,5,0,"ink",3);
      b.box(w-3,33,d-6,0,23,1,cloth,7);
      for(const s of sides)b.box(13,50,d-7,s*(w/2-6.5),35,1,cloth,6);
    }
    b.box(w-(open?12:25),12,d*.72,0,41,d*.12,cloth,5.9);
    const back=b.box(w-12,open?40:60,open?8:16,0,open?63:69,-d*.33,cloth,open?4:7.8);
    back.rotation.x=-.16;
    if(!open)b.box(w-20,25,17,0,91,-d*.31,cloth,8);
  }
  function stereo(b,{w,d}){
    b.box(w,47,d-4,0,24,-1,"cherry",1);
    for(let j=0;j<5;j++)drawer(b,w/5-1.4,40,(j-2)*w/5,24,d/2-2.4,"cherry",true);
    for(const s of sides){
      const x=s*(w/2-19);
      b.box(32,52,32,x,74,0,"ink",.6);
      for(const [y,r] of [[65,11],[89,5]]){
        b.rod([x,y,16],[x,y,17],r,"steel");
        b.rod([x,y,17],[x,y,19],r*.88,"rubber",r*.61);
        b.oval(r*.69,r*.69,2,x,y,19,"ink");
      }
    }
    for(let i=0;i<3;i++){
      const y=54+i*12;
      b.box(46,11,32,0,y,0,"charcoal",.7);
      b.box(27,5,1,-6,y,16,"screen");
      b.rod([17,y,16],[17,y,18],3,"steel");
    }
  }
  function pendant(b,{base,h}){
    b.rod([0,base+10,0],[0,base+h,0],1,"ink");
    b.cone(6,3,5,0,base+h-2,0,"ink");
    for(let i=0;i<5;i++){
      const arm=b.layer(0,base,0,tau*i/5);
      arm.rod([0,31,0],[19,21,0],.75,"ink");
      arm.rod([19,21,0],[25,14,0],.75,"ink");
      arm.rod([0,10,0],[25,14,0],.75,"ink");
      arm.cone(3,8,11,25,8,0,"#d88c2c");
      arm.oval(10,5,10,25,2.6,0,"bulb");
    }
  }
  function atticTable(b,{w,d,kind}){
    const consoleTable=kind==="console",h=consoleTable?72:45;
    legs(b,w-7,d-7,h-3,4.5,"cherry");
    for(const s of sides){
      b.box(w,6,4,0,h-3,s*(d/2-2),"cherry",.7);
      b.box(4,6,d,s*(w/2-2),h-3,0,"cherry",.7);
    }
    b.box(w-7,1.3,d-7,0,h-1,0,"glass");
    b.box(w-7,2.5,d-7,0,consoleTable?35:15,0,"cherry",.6);
  }
  function utilitySink(b,{w,d}){
    // 13:04:11. Leave the kitchen end open below the slab and the bowl unobstructed.
    const h=90;
    for(const s of sides){
      b.box(4,h-4,d-3,s*(w/2-2),43,0,"lacquer");
      b.box(w/2-25,4,d,s*(w/4+12.5),88,0,"ceramic",.5);
      b.box(50,4,(d-38)/2,0,88,s*(d+38)/4,"ceramic",.5);
      b.box(36,80,3,w/4+s*18.5,43,d/2-2,"lacquer",.7);
      const x=-w/4+s*16;
      b.cone(14,14,46,x,24,0,"#b64c24");
      b.cone(7,14,8,x,51,0,"#b64c24");
      b.cone(5,5,8,x,59,0,"charcoal");
    }
    b.box(3,h-24,d-5,0,33,0,"lacquer");
    sink(b,{w:54,d:42,base:h});
    faucet(b,0,h,-24,22,20);
  }
  function mediaCabinet(b,item,room,state) {
    const {width:w,depth:d,height:h}=window.salonFireplace.cabinetSize(state?.cinema??{width:item.w,depth:item.d,height:item.h});
    b.box(w-19,6.6,d-12,0,3.3,0,"walnut",.4);
    b.box(w-1.8,h-6.8,d-2.5,0,(h+6.4)/2,-1.25,"ink",.3);
    for(const y of [7.6,h-1.2]) b.box(w,2.4,d,0,y,0,"oak",.5);
    for(const side of sides) {
      b.box(2.3,h-11.2,d,(w/2-1.15)*side,(h+5.8)/2,0,"oak",.35);
      b.box(w/3-3.2,h-13.2,2.2,(w/3-1.1)*side,(h+5.8)/2,d/2-1.1,"oak",.25);
    }
    const count=Math.round(w/7.5), pitch=w/(3*count);
    for(let i=0;i<count;i++) b.box(1.7,h-13.2,2.2,(i+.5-count/2)*pitch,(h+5.8)/2,d/2-1.1,"oak",.2);
  }
  function projector(b,{w,d},room,state) {
    const {bottom:y,on}=window.salonFireplace.selection(state?.cinema);
    b.box(w-5,3,d-5,0,1.8,0,"ink",1);
    b.rod([0,2.4,0],[0,y-10,0],2.7,"ink");
    b.box(w,2.4,d,0,y-9.6,0,"oak",.6);
    b.box(22.92,16.82,24.97,0,y,0,"ink",2.4);
    b.box(20.3,.65,22,0,y+8.2,0,"rubber",.3);
    b.rod([0,y,-11],[0,y,-13],3.9,on?"paper":"screen");
    for(let i=0;i<19;i++) b.box(.2,6.5,.3,-11.5,y-1.5,8.4-i*.9,"rubber");
  }
  function projection(b,item,room,state) {
    const model=window.salonFireplace, choice=model.selection(state?.cinema);
    if(!choice.on)return;
    const {w,h,shadow,left,right}=model.image(choice), T=b.T;
    const art=acquire(resources(T).materials,"projection",()=>{
      const map=typeof document==="undefined"?null:acquire(resources(T).textures,"projection",()=>{
        const tex=new T.CanvasTexture(model.art());
        tex.colorSpace=T.SRGBColorSpace;
        return tex;
      });
      return new T.MeshBasicMaterial({map,toneMapped:false,transparent:true,opacity:.87,depthWrite:false});
    });
    function strip(start,end,cut) {
      if(end<=start)return;
      const surface=acquire(resources(T).geometry,"projection/"+[w,h,start,end,cut],()=>{
        const g=new T.PlaneGeometry(w*(end-start),h-cut),uv=g.attributes.uv;
        for(let i=0;i<uv.count;i++){
          uv.setX(i,uv.getX(i)===0?start:end);
          if(uv.getY(i)===0)uv.setY(i,cut/h);
        }
        return g;
      });
      const image=new T.Mesh(surface,art);
      image.position.set(w*(start+end-1)/2,choice.bottom+(h+cut)/2,0);
      b.group.add(image);
    }
    if(!shadow) strip(0,1,0);
    else { strip(0,left,0);strip(left,right,shadow);strip(right,1,0); }
  }
  function fireplace(b,{d,mantel,hearth}) {
    const back=-d/2, opening=111;
    b.box(hearth.width,hearth.top,d,0,hearth.top/2,0,"stone",.9);
    b.box(opening,89,3,0,51,back+1.5,"soot",.9);
    for(const side of sides){
      b.box(22,96,35,side*66.5,54,back+17.5,"ivory",1.2);
      b.box(4.8,93,4.5,side*74.9,58,back+36.4,"stone",.45);
      b.box(29,9.4,38.5,side*67.2,13,back+19.25,"stone",.6);
    }
    for(const [width,depth,height,y] of [
      [127,34.5,6.1,93.1],[155,37,11,99.9],[158,38.5,4.3,106.9],
      [164,41.5,4.1,110.6],[mantel.width,mantel.depth,3.8,mantel.top-1.9]
    ]) b.box(width,height,depth,0,y,back+depth/2,"stone",.55);
    b.box(opening*.85,4,23,0,hearth.top+2,0,"soot",.9);
    for(const i of [-1,0,1]){
      const x=opening*i*.18;
      b.rod([x-9,14,1],[x+8,18,4],2.7,"walnut");
    }
  }
  function diningTable(b,w,d,room,layout) {
    const patio=room==="porche",outdoorWood=patio&&layout==="madera";
    const wood=patio&&!outdoorWood?"ivory":"oak",h=75;
    legs(b,w-15,d-14,h-3,7,wood);
    if(!patio || outdoorWood) b.box(w-9,7,d-10,0,h-7,0,wood,1);
    else for(const s of sides){
      b.box(w,4,3.8,0,h-2,s*(d/2-2),"ivory",.8);
      b.box(3.8,4,d,s*(w/2-2),h-2,0,"ivory",.8);
    }
    if(outdoorWood) {
      const n=Math.max(5,Math.round(d/8)),each=d/n;
      for(let i=0;i<n;i++) b.box(w,4,each-1,0,h-1,(i-(n-1)/2)*each,wood,1);
    }else if(patio) {
      b.box(w-5,1.1,d-5,0,h-.6,0,"glass",.45);
    } else b.box(w,6,d,0,h-1,0,wood,1.2);
    if(!patio) {
      vase(b,0,h+2,0,21,"ceramic");
      for(let i=0;i<4;i++){
        const end=[(i-1.5)*5,h+32+i*2,(i%2-.5)*7];
        b.rod([0,h+15,0],end,.38,"walnut");
        b.oval(5,1.2,3,end[0],end[1],end[2],"sage").rotation.z=.3*i;
      }
    }
  }
  function coffeeTable(b,w,d,room) {
    if(d>w){b=b.layer(0,0,0,Math.PI/2);[w,d]=[d,w];}
    b.box(w,6,d,0,37,0,"oak",1.3);
    for(const s of sides)b.box(7,34,d-3,s*w*.39,17,0,"oak",1);
    b.box(w*.74,7,5,0,30,0,"oak",.65);
    if(room==="salon") b.cone(9,6,4,0,42,0,"walnut");
    else {
      b.box(24,2.2,15,-w*.18,41.1,-d*.12,"paper",.55);
      vase(b,w*.12,40,0,18,"ceramic");
    }
  }
  function pouf(b,w,d) {
    const shape=[[.35,.017],[.76,.045],[.98,.14],[1,.22],[.95,.35],[.78,.53],[.58,.69],[.35,.84],[.16,.94],[.005,.96]];
    b.profile("beanbag/"+w+"/"+d,shape.map(([r,y])=>[w*.498*r,d*.485*r,79*y,2.1,-d*.09*y*y]),"weave:olive",0,-1.34,0,36);
  }
  function rug(b,w,d,color) {
    const trim=Math.min(3,w*.035,d*.035);
    b.box(w,.8,d,0,.55,0,"weave:"+color,.39);
    const stripe="weave:#d8cab1";
    for(const s of sides){
      b.box(w-trim*2,.13,.85,0,1.01,s*(d/2-trim),stripe,.05);
      b.box(.85,.13,d-trim*2,s*(w/2-trim),1.01,0,stripe,.05);
    }
  }
  function ac(b,w,d,inside=false,h=55) {
    const y=inside?196:5;
    b.box(w-2,h,d-2,0,y+h/2,-.5,"ivory",inside?3.5:2);
    if(inside) {
      for(let i=0;i<3;i++)b.box(w-8,1,1.1,0,y+3+i*1.6,d/2-.65,"steel");
      return;
    }
    for(const s of sides)b.box(7,5,d,s*w*.35,2.5,0,"rubber");
    const fan=b.layer(-w*.15,y+h*.51,d/2-.8);
    fan.oval(h*.75,h*.75,2,0,0,0,"rubber");
    for(let i=0;i<6;i++) {
      const r=h*(.10+i*.03);
      const geo=acquire(resources(b.T).geometry,"guard/"+r,()=>new b.T.TorusGeometry(r,.47,4,28));
      fan.add(geo,"steel",0,0,.7);
    }
    for(let i=0;i<6;i++)b.box(w*.15,1.1,1,w*.35,y+h*.33+i*3,d/2-.65,"steel");
  }
  function hose(b,w,d) {
    for(const s of sides){
      b.rod([s*w*.42,4,d*.38],[s*w*.42,47,-d*.27],1.2,"charcoal");
      const wheel=b.cone(5,5,2,s*w*.41,5,d*.30,"rubber");
      wheel.rotation.z=Math.PI/2;
    }
    b.rod([-w*.42,47,-d*.27],[w*.42,47,-d*.27],1.4,"rubber");
    for(let i=-3;i<=3;i++){
      const r=Math.min(w*.33,d*.36);
      const g=acquire(resources(b.T).geometry,"hose/"+r,()=>new b.T.TorusGeometry(r,1.6,6,24));
      b.add(g,"forest",i*3.1,r+5,0).rotation.y=Math.PI/2;
    }
  }
  function rack(b,w,d) {
    const y=84,h=12;
    for(let i=0;i<11;i++)b.rod([-w*.48,y,-d*.47+i*d*.094],[w*.48,y,-d*.47+i*d*.094],.42,"steel");
    for(const s of sides){
      b.rod([s*w*.48,y,-d*.47],[s*w*.48,y,d*.47],.9,"ivory");
      b.rod([s*w*.38,y,-d*.39],[s*w*.38,y+h,-d*.44],.85,"steel");
      b.rod([s*w*.38,y-17,-d*.39],[s*w*.38,y,d*.37],.85,"steel");
    }
  }
  function planter(b,w,d) {
    const soil=w*.8;
    b.box(w,34,d,0,17,0,"terracotta",2);
    b.box(w-5,2,d-5,0,34,0,"walnut",.8);
    const count=Math.max(1,Math.floor(d/36));
    for(let i=0;i<count;i++){
      const z=(i+.5)*d/count-d/2;
      for(let j=0;j<7;j++){
        const a=tau*j/7+i;
        const top=[Math.cos(a)*soil*.40,49+9*Math.sin(a*2.7),z+Math.sin(a)*14];
        b.rod([0,33,z],top,.65,"forest");
        const leaf=b.oval(7,16,6,top[0],top[1]+4,top[2],["foliage","leaf","forest"][j%3]);
        leaf.rotation.z=-Math.cos(a)*.5;leaf.rotation.x=Math.sin(a)*.4;
      }
    }
  }
  function hoop(b,w,d) {
    const back=-d*.24, boardY=304, rimY=286, boardH=w*.64;
    b.box(w*.54,9,d*.85,0,4.5,-d*.015,"rubber",3.9);
    b.rod([0,9,back],[0,boardY-4,back],2.65,"charcoal");
    for(const s of sides)b.rod([s*w*.23,8,d*.32],[0,41,back],1.3,"charcoal");
    b.box(w,boardH,3.8,0,boardY,back+2.8,"ink",1.65);
    const faceZ=back+5;
    for(const s of sides){
      b.box(w-6,.85,.7,0,boardY+s*(boardH/2-3),faceZ,"ivory");
      b.box(.85,boardH-6,.7,s*(w/2-3),boardY,faceZ,"ivory");
      b.box(33,.75,.7,0,rimY+10+s*9,faceZ,"ivory");
      b.box(.75,18,.7,s*16.5,rimY+10,faceZ,"ivory");
    }
    const r=Math.min(w*.265,d*.244),z=faceZ+r;
    const geo=acquire(resources(b.T).geometry,"hoop/"+r,()=>new b.T.TorusGeometry(r,.95,6,32));
    b.add(geo,"clay",0,rimY,z).rotation.x=Math.PI/2;
    for(let i=0;i<10;i++){
      const a=i*tau/10;
      for(const sign of sides)b.rod([Math.cos(a)*r,rimY-1,z+Math.sin(a)*r],
        [Math.cos(a+sign*.37)*r*.58,rimY-24,z+Math.sin(a+sign*.37)*r*.58],.32,"cotton");
    }
  }

  function boxes(b,w,d) {
    for(const [x,z,cw,cd,h,y] of [[-.20,-.13,.53,.64,33,0],[.22,.13,.48,.60,27,0],[-.20,-.13,.43,.50,22,33]]){
      b.box(w*cw,h,d*cd,w*x,y+h/2,d*z,"cardboard",1);
      b.box(4,.3,d*cd,w*x,y+h+.16,d*z,"tape");
    }
  }
  function counterTop(b,w,d,top,cutout) {
    const slab=(x,z,width,depth)=>{
      if(width>.01&&depth>.01)b.box(width,3.8,depth,x,top-1.9,z,"granite",.45);
    };
    if(!cutout){slab(0,0,w,d);return;}
    const left=clamp(cutout.x-cutout.w/2,-w/2,w/2),right=clamp(cutout.x+cutout.w/2,-w/2,w/2);
    const back=clamp(cutout.z-cutout.d/2,-d/2,d/2),front=clamp(cutout.z+cutout.d/2,-d/2,d/2);
    slab((-w/2+left)/2,0,left+w/2,d);slab((right+w/2)/2,0,w/2-right,d);
    slab((left+right)/2,(-d/2+back)/2,right-left,back+d/2);
    slab((left+right)/2,(d/2+front)/2,right-left,d/2-front);
  }
  function lacquer(state,lower) {
    if(state?.paint==="calido")return "warmLacquer";
    if(lower && state?.paint==="bicolor")return "sandLacquer";
    return "lacquer";
  }
  function counter(b,item,room,state) {
    const {w,d}=item,top=(item.base||0)+(item.h||91.5);
    counterTop(b,w,d,top,item.cutout);
    let span=w,depth=d;
    if(d>w){
      b=b.layer(0,0,0,-Math.PI/2);span=d;depth=w;
    }else if(item.rotation===undefined && item.front!=="south"){
      b=b.layer(0,0,0,Math.PI);
    }
    const finish=lacquer(state,true), y=item.base||0, height=top-y-4;
    // Leave the sink volume open beneath the worktop, all the way to its drain.
    b.box(span-3,7,depth-8,0,y+3.5,-1.2,"steel",.6);
    b.box(span-3,2,depth-5,0,y+8.1,-.9,"ivory");
    b.box(span-3,height-8,2,0,y+(height+8)/2,-depth/2+1.4,"ivory");
    for(const s of sides)b.box(2.1,height-8,depth-5,s*(span/2-1.6),y+(height+8)/2,-.4,finish);
    const gaps=(item.frontGaps||[]).slice().sort((a,b)=>a.x-b.x);
    const runs=[];let start=-span/2;
    for(const gap of gaps){runs.push([start,gap.x-gap.w/2]);start=gap.x+gap.w/2;}
    runs.push([start,span/2]);
    if(item.label.includes("frente de lavado")) microwave(b,12.5,top,-4);
    for(const [left,right] of runs){
      if(right-left<2)continue;
      const doors=Math.max(1,Math.round((right-left)/49)),each=(right-left)/doors;
      for(let i=0;i<doors;i++){
        const x=left+(i+.5)*each;
        b.box(each-1.1,height-10,2,x,y+(height+8)/2,depth/2-3,finish,.65);
        handle(b,x,top-14,depth/2-2,Math.min(16,each*.42));
      }
    }
  }
  function microwave(b,x,y,z) {
    b.box(43,29.4,34.9,x,y+14.7,z,"enamel",1.3);
    b.box(30.8,20.5,1.1,x-3.1,y+14.2,z+17.6,"screen",.48);
    b.box(1.3,14,1.9,x+13.3,y+14,z+17.9,"steel",.6);
    for(const dy of [-3.6,3.6])b.oval(2.4,2.4,1.5,x+18.1,y+14+dy,z+17.8,"steel");
  }
  function glazedCabinet(b,item,state,y,h,finish) {
    const {w,d}=item, z=d/2-2.7;
    const vertical=item.frontStyle==="vertical" || (item.frontStyle===undefined && item.label.includes("lavado"));
    if(vertical && w>95){
      // Inspection 38/180 and kitchen/panorama/scene.py preserve two vertical
      // glass leaves, a solid cupboard, then an open end facing the aisle.
      const display=w*.525,solid=w*.322,end=w-display-solid;
      glazedCabinet(b.layer((display-w)/2),{...item,w:display},state,y,h,finish);
      kitchenUnit(b.layer(-w/2+display+solid/2),{...item,w:solid,kind:"upper"},"cocina",state);
      const side=b.layer((w-end)/2);
      side.box(end,h,2,0,y+h/2,-d/2+1,finish);
      for(const hy of [2,h*.46,h-2])side.box(end,3.2,d*.94,0,y+hy,0,finish,1.3);
      vase(side,0,y+h*.46+1.6,0,15,"ivory");
      return;
    }
    const cols=vertical?2:1,rows=vertical?1:2,dw=w/cols,dh=h/rows;
    b.box(w,h,1.8,0,y+h/2,-d/2+1,"ivory");
    for(const sign of sides){
      b.box(2.4,h,d,sign*(w/2-1.2),y+h/2,0,finish,.45);
      b.box(w,2.4,d,0,y+h/2+sign*(h/2-1.2),0,finish,.45);
    }
    const glass=state?.glass==="transparente"?"glass":"frost";
    for(let i=0;i<2;i++){
      const shelfY=y+3+i*h*.49;
      if(i)b.box(w-5,1.8,d-3,0,shelfY,0,"ivory",.5);
      const plates=b.layer(-w*.18,shelfY+.9,0);
      for(let j=0;j<4;j++) {
        const diameter=Math.min(w*.33,21);
        plates.cone(diameter/2,diameter*.40,1.6,0,j*1.72+.9,0,"enamel",20);
      }
      for(let j=0;j<2;j++){
        const x=w*.16+j*7.5;
        b.cone(3.1,2.5,7.8,x,shelfY+4.9,d*.045,"ceramic");
        b.cone(2.5,2.5,.4,x,shelfY+8.9,d*.045,"stone");
      }
    }
    for(let j=0;j<cols;j++)for(let k=0;k<rows;k++){
      const x=dw*(j-(cols-1)/2),cy=y+dh*(k+.5);
      for(const sign of sides){
        b.box(2.6,dh-1.4,2,x+sign*(dw/2-1.6),cy,z,finish,.65);
        b.box(dw-5.3,2.6,2,x,cy+sign*(dh/2-1.75),z,finish,.65);
      }
      b.box(dw-5.5,dh-6,.55,x,cy,z+.25,glass);
      if(vertical){
        const hx=x+(j===0?1:-1)*dw*.35;
        b.rod([hx,cy-5,z+1.6],[hx,cy+5,z+1.6],.7,"steel");
      }else handle(b,x,cy-dh/2+3.1,z+.8,Math.min(16,dw*.38));
    }
  }
  function kitchenUnit(b,item,room,state) {
    const {kind,w,d}=item;
    const h=item.h || ({fridge:185,upper:70,vitrine:70,laundry:86,dishwasher:87,oven:58,hood:24}[kind]);
    const y=item.base ?? (kind==="upper"||kind==="vitrine"||kind==="hood"?148:0);
    if(kind==="vitrine"){
      glazedCabinet(b,item,state,y,h,lacquer(state,false));
    }else if(kind==="upper"){
      const finish=lacquer(state,false),z=d/2-3;
      b.box(w-1,h,d-5,0,y+h/2,-2,"ivory",.75);
      b.box(w-1,h-1.4,1.9,0,y+h/2,z,finish,.75);
      handle(b,0,y+4.1,z+1,Math.min(15,w*.45));
    } else if (kind==="hood") {
      b.box(w,6,d,0,y+3,0,"steel",1.7);
      b.box(w*.65,h-5,d*.61,0,y+h/2+2,-d*.13,"steel",1.5);
      b.box(w*.76,.6,d*.54,0,y+.34,d*.05,"charcoal");
    } else if(kind==="fridge"){
      b.box(w-1,h,d-4,0,y+h/2,-1,"steel",2.4);
      const z=d/2-3.1;
      for(const [frac,cx] of [[.46,-.263],[.52,.234]]){
        b.box(w*frac,h-2.6,4,w*cx,y+h/2,z,"steel",1.9);
      }
      for(const cx of [-.08,.038]){
        b.rod([w*cx,y+h*.32,d/2-.4],[w*cx,y+h*.77,d/2-.4],.85,"charcoal");
      }
    } else if(kind==="oven"){
      b.box(w-1.1,h-1.1,d-2,0,y+h/2,-.3,"steel",1.2);
      b.box(w*.89,h*.65,1.2,0,y+h*.43,d/2-1,"screen",.55);
      b.box(w*.67,2.4,1.6,0,y+h*.76,d/2-.55,"steel",.75);
      for(const s of sides)b.oval(3.2,3.2,1.8,s*w*.31,y+h*.89,d/2-.15,"rubber");
      b.box(w*.27,3,1,0,y+h*.89,d/2-.24,"screen",.4);
    }else{
      b.box(w-1,h-1,d-2,0,y+h/2,-.5,"enamel",1.3);
      b.box(w-3,6.2,1.4,0,y+h-5,d/2-1.3,"ivory",.6);
      if(kind==="laundry"){
        const unitH=Math.min(84,h*.42);
        for(let i=0;i<2;i++){
          const by=y+unitH*i+1;
          b.box(w-3.5,unitH-1,2.1,0,by+unitH/2,d/2-1.6,"cotton",1);
          b.box(w-5,14,1.4,0,by+unitH-10,d/2-.95,"milk",.65);
          b.box(12,2.8,.7,-w*.19,by+unitH-8,d/2-.2,"screen",.3);
          b.oval(5,5,1.5,w*.30,by+unitH-9,d/2-.35,"steel");
          if(i===0){
            b.oval(w*.65,w*.65,2.8,0,by+unitH*.47,d/2-1,"steel");
            b.oval(w*.50,w*.50,2.7,0,by+unitH*.47,d/2-.5,"screen");
          }else b.box(w*.79,unitH*.58,1.7,0,by+unitH*.40,d/2-.6,"ivory",.8);
        }
        b.box(w-3,h-2*unitH-6,2,0,y+(h+2*unitH)/2,d/2-1.5,"enamel",.8);
        handle(b,0,y+2*unitH+6,d/2-2,14);
      }else{
        b.box(w*.32,2.7,1.2,0,y+h-9,d/2-.7,"charcoal",.55);
        b.box(6,2.5,.9,w*.31,y+h-5,d/2-.4,"screen",.3);
      }
    }
  }
  function sink(b,item) {
    const {w,d}=item,h=item.base ?? 91.5;
    b.profile("kitchen-sink/"+w+"/"+d,[
      [w*.499,d*.499,0,6],[w*.497,d*.497,1.3,6],[w*.395,d*.358,1.5,5],
      [w*.38,d*.35,0,4], [w*.34,d*.31,-11,4], [w*.29,d*.26,-15,3],
      [2,2,-15.5],[.01,.01,-15.5]
    ],"enamel",0,h,0,48);
    b.cone(2.1,2.1,.4,0,h-15.15,0,"steel");
  }
  function hob(b,item) {
    const {w,d}=item,base=item.base ?? 91.5;
    b.box(w,1.15,d,0,base+.6,0,"ink",.55);
    for(const i of sides)for(const j of sides) {
      const r=Math.min(w,d)*(i===j?.153:.128),x=i*w*.232,z=j*d*.23;
      b.cone(r,r,.6,x,base+1.5,z,"charcoal",26);
      const g=acquire(resources(b.T).geometry,"burner/"+r,()=>new b.T.TorusGeometry(r*.81,.38,4,28));
      b.add(g,"steel",x,base+1.86,z).rotation.x=Math.PI/2;
    }
  }
  function fan(b,w,d,base=220,bladeFinish="maple") {
    const r=Math.min(w,d)/2;
    b.cone(6.6,4.8,4,0,base+22,0,"ivory");
    b.rod([0,base+10,0],[0,base+21,0],1.2,"steel");
    b.oval(15,9,15,0,base+9,0,"ivory");
    b.oval(10,6,10,0,base+4.4,0,"milk");
    for(let i=0;i<3;i++){
      const blade=b.layer(0,base+8,0,i*tau/3);
      blade.box(r*.84,1.7,Math.min(12,r*.25),r*.54,0,0,bladeFinish,.8).rotation.x=.12;
    }
  }
  function roller(b,item,room,state) {
    const {w,d,base,h}=item;
    if(room==="cocina" && state?.wood==="blanca"){
      const slats=Math.max(2,Math.round(h/3.5));
      for(let i=0;i<slats;i++) {
        const slat=b.box(w,1.3,d*.84,0,base+(i+.5)*h/slats,0,"lacquer",.55);
        slat.rotation.x=-.35;
      }
      return;
    }
    const panels=room==="cocina"?1:2,span=w/panels;
    const finish=room==="infantil"?"weave:#d4a045":room==="flexible"?"valance":"weave:linen";
    for(let i=0;i<panels;i++){
      const p=b.layer((i-(panels-1)/2)*span,base,0);
      p.box(span-1.6,h-2,1.7,0,h/2,-d*.20,finish,.75);
      for(let j=0;j<3;j++){
        const roll=p.box(span-1.2,2.4,d*.54,0,2.2+j*3,-d*.02,finish,1.18);
        roll.rotation.x=.06;
      }
      if(room==="infantil")for(const sign of sides){
        p.box(3,h-2,.65,sign*span*.42,h/2,-d*.20+1,"weave:wine",.28);
        p.box(3,3,d*.53,sign*span*.42,2.5,d*.03,"weave:wine",1.3);
      }
    }
  }
  function curtains(b,item) {
    const {w,d}=item,h=item.h||155,base=item.base||76;
    for(const side of sides){
      const key=["drape",w,d,h,side,item.sheer].join("/");
      const g=acquire(resources(b.T).geometry,key,()=>{
        const columns=24,rows=12,p=[],uv=[],indices=[];
        for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
          const u=i/columns,v=j/rows,pleat=Math.sin(u*tau*4+.3*Math.sin(v*4));
          const width=w*(item.sheer ? .49 : .19+.055*v-.045*Math.sin(v*Math.PI));
          const x=side*(w*.493-u*width);
          const z=d*(.02+.32*pleat);
          const y=h-.8-(h-1)*v+.6*v*Math.cos(u*17);
          p.push(x,y,z);uv.push(u,1-v);
          if(i<columns&&j<rows){
            const a=j*(columns+1)+i,c=a+columns+1;
            if(side>0)indices.push(a,a+1,c,c,a+1,c+1);
            else indices.push(a,c,a+1,c,c+1,a+1);
          }
        }
        return meshGeometry(b.T,p,uv,indices);
      });
      b.add(g,item.sheer?"sheer":"drape",0,base,0);
    }
    if(item.sheer){
      b.box(w,4,5,0,base+h,0,"honey",1);
      return;
    }
    const valanceH=15;
    b.box(w,valanceH,d*.49,0,base+h-valanceH/2,d*.17,"weave:wine",1.4);
    b.box(w-1,1.3,1,0,base+h-valanceH+2,d*.42,"weave:gold",.6);
  }
  // Indexed colour rectifications from the original room studies. Each row is
  // stored bottom-up for a synchronous WebGL texture, including offline use.
  const paintings={
    // site/video-stills/primary-bedroom/lado-cama.jpg · source quadrilateral (58, 157, 79, 366, 251, 371, 253, 140)
    principal:{w:64,h:74,colors:"a8b19199a490a4966b8c95837b9eac7896a37d909b6490a498866680867772899f7286866888986782945c84994585a697775c85765f767a73777163607d96657c8163748464736c547a97557a8952749054717d48789148708a3b799f397093916457826359716a66706161586b7e5c6a695962775f606646699147687643608a455f73396788306890395e82315e878a54517654535f54624d546c7a47497b3a4256475b59394d3e58793d51743157802f507d3c486a2c47712f3e5d293555",rows:[
      "qoooooooftv6766tttfftffePPPfcsuuuuppppsu76qu76v7uoq6677777777777",
      "qoooqqootffv6vvttteeefePePefsu76644ppsv677797777qu7uq6677v6777qu",
      "qoqqqqaooefsssftttfeeePPPPef69744uussu6667996797799qu6vvqov777q6",
      "qoooYaaYoefsuvsttttePPPPPPPc6u445usssvsss796u776uquuuvvvvvq797q6",
      "4oooUo46veetv6vtfetePPPPPPcsuYp457usvsffu799766uqddu6vov7vo7/9q7",
      "qoqqoq77vfeft676feePPPPfPPPs4prrr46vvssfsu69996u47quuoo67vv799u7",
      "qoqoev6veeeftvvvtPPPPPPccHHc55pppuvstfftvuu6u6udr54udov7tfev7777",
      "4qqfPP6oPefttttfeHHPePPcPHEHp4prrssfeeftvusu9uuaYuupqduufPPtv797",
      "4vsfPe7tefftvttteHHHHOcccOHOdrrrrdfffffffss694uaOqdadaddttPtfv97",
      "4qtfPPfteetttttePPPPPcccOHOZbprpppfffffsYYduuaOYddaaddddtfeffo67",
      "4vvffeeePftvttfePPPPPccOHEHZbbprrpsfffsu6udsdaYddaaddddsvfeeeev6",
      "4qvtsvePPtttPeeePPPPPPHHHEFVbVbb4ustfcds7udu4aadadadaadsvtPeePv7",
      "4qttssYPetfPPPeePPHPPcHEHHVVVbpZuvfeffd79uad4aaaYaOUZbddseeeeef6",
      "4qssqoYPefePPeePHHHHPcHFHHVLLbbdu6sccfsu99ZZpZFMUaZNbbNddPePeefu",
      "4qvuqqdofvfPPffHEEEEHcFMUHNLLVbduuusudds44MOMKEEKWbVVVNZdPPeetec",
      "4q6sooov66uePPPHEEHHEOKLWEFLLLNZdaYq4ad6udUZKUMFEKbWVGGNpOHetttd",
      "4u7qYou7777oPefHEEOYMMWiWFFVbVUOOOUrkUd6udOMNbNFEGVWLBGGNUHPttvs",
      "4676qv79799uosfEEEEdpKLWLLLVZNUdZMUmkaZOdOKMVbEAEVkWkGGFKZOcsv6u",
      "5vq66669uo66YoYEEEENkMNLLVLKMMWbZZkdaZZZbZNMbVEGEKWVXLEMZZbdu79u",
      "5qou774qYYq6YYOYaMFNmkkVGLXmkNVWNZrudZZkWmWLbVFFMMNGDSGMpkzzk455",
      "9qYq7554qqqucOYkmmLGVWmWGDSlWEGXimpaUWWWWkkVpNGNLVVGDSiWmz22mqq5",
      "5qq7uq4444qqYHOkzXBBGLmVGDDVVVLS2ykZkmGNWmkNKGLVLVNNGSnkm22nmr8z",
      "4o77uq44ummaHHaakKAGNVWVGGLSnyBBWmmWWLAKbkmWGEWnLVWWLkzzzmmWWz83",
      "9797674uqmykYcqoUEGWbkkrWGVXSLGGiinmVGEVbmmmVVniGGNWWmnmz2nWWzz2",
      "997v6uuqqzzqYoqqKENNNFKVWkWLGGXnyjGGGLVbbWz2in2LBEWmWm8mm33nmz22",
      "977vvqYoqqoooqmmKMVNGEGLWVLLLLjjynLGGVWNZMVnxxJBEGbUUb8232ny3333",
      "9767uoYOaYooqz2yWWWNGLLVLGLGVy30nWLEBLmmZZFGijiSSXbHZr233yy33333",
      "96v74qqUHcoYoz2mWmmmWWSLDLGLS332XVGGSinkZrpLVXy33zzbNz2222x33323",
      "9uq58885oqqoq4kUWyy2ynjyiDJj030jSSxxyyWObr5kmkn2ymrMGy322nSh3323",
      "4qq48++5qqou55qaWm232jijSn33110hJh110nZZpr5zmklnWkkNGi33yiXSnzz2",
      "mq55888554q888kWmzniijyjS230000xhhw112nrmrrzrkm22zWVVWXly3yn22zz",
      "85855+++8zz888mWmymSSix00111wQx0xhx033ynzrmmmkzzyyVLbVVix3xy3322",
      "888zr8+88zz88zWWVXmijjx01111QCgwg0x223iXzry22nzzn2SVVLLSx30xx323",
      "8888555zz2z8zijSLLVj2301111ww01ww11032iXmzz232mninSLXXSJiyjjjjj3",
      "888+8z888zzz22yiLVLjx1000hww111ww0111xj3ymmmnyXiiJVXXnXJXlnnjyyy",
      "55588z222zzzyyynXljxxhhhRgx0w1w0xxx00jj2ymzy32Xj3iXXSXXXXlllxxxj",
      "4qq822zz8zzzn22nSVihxiSTRQhxxhjxyyJJjnnnnlnnynXlnSXXSiiillllx00x",
      "4uq832zrzz2ynyjiSLXhhTThhhhTTSSTiiJDJXXXyXSSSSSSXSXXXijjjjnx0111",
      "854zynmz22yniSRRJDJIRRRRRTTRTJIRTTTJDJiy3jJDXiRRSSXlXijxxxx00w11",
      "zzrpmz2222niXJAABBACIIICIRRJJRIRRRICDTTJTiiiiThhTinXXijx00111110",
      "zzrppkmnillSDBAAABBCCCCCCCCCIIIRQCCCCRRTTTh0gIIRhjTJTTThxx001100",
      "mkdpdObbVVVDBDDJSSTRCACCCCCICIQICCCCRCCIRgw1gQwQgRDDJJRRxxhhhww0",
      "bZcddZdZMZVLXXXSJRRCCACCCCCQRIQCCAACCCAQw11111wwwQIICIIR00hRhh00",
      "rpddbbdccZLLlXSJCCIICCCCAAACRQQCCCCACACIgw1wwwww10hRRIQgwwxhxxxx",
      "pdcZmnbdsbiiSJJIIICCBBRRCCCCACICCCCACICCQw11wgggwhRRIIRhhhRRhRRh",
      "pddbnjxynjxTJSTTjhCCRRTIICIQRhggQQCCCCCCQwwgwhRIRIJJRRRhRRRRRIIT",
      "pssbWihhhTTjxhhhjjTSSTjRIAACCCQwgQCICCCQwhQIRIIIIIRJIRRIIRRRRRJR",
      "rssupbbbVVlyjjhRTjnnihhgIACQQgwwgQCCCCQhRICCICIIRhRRRRTIIRRRRRIJ",
      "r4r4usscZbpbVlnXSLl2lJIQCCCCIg0wwggRIh0IIDIIICIIRRRRRRRIQRQQRIDD",
      "rrrrrrpppppbbppr5mpmkXJDCCACQg0100xhRRRIRRTIIRRRRRRIRgggwwgQRRJJ",
      "8rrlzrpppppbpppprrkUp8znjCCQ0011110ghRIIRTTTTTTTTRJIhwgwwwwgRRRR",
      "zzllllXVllllbbZZbkr4588mlSIIRh01w11whhIIIRTjjiTTTRRhhhwwwwggghhR",
      "zzlllllllllXbbpbNNWZk48kNVSiSShh00wwhIIJRTTjjjTTRRhhhhhhhggggwhx",
      "zzllzllllXXXprpkVLMKU54kkkkmXniTh0xxxyyjiiijThhxxwwgghhhhhgwwwgh",
      "88zzllllXXlnlVLLLGWZZZk5zrkkXXXij23333322yyxxx0000wwwwwhhhgwwwhh",
      "++//88+zz8+mLLBBBGNbZMr++8ynjjjy222222222333333000wwwwwgghhhhhhh",
      "/////+++/+rXSJJLLVZZZZm8+2300w00xjjjjjiTxhRQQQggQQgwwwwggghgQQgh",
      "////////+pVVLLVVLLLVbp88zyxgQQgwwggQQQQQQQQICQQQCCCCCCCCCIIICIIQ",
      "+++/////pZZbbbbVVLLWWm+zzznhhhggwwwgggggggggggQQQQQCCCCCCCCCCCIQ",
      "++++////8pZMMKVkpbWkmn8zkWVVLVSJJRRRRRRRRIRRRhhRRQQQQIIIIIICCCCI",
      "8445+////8kGGBBVkKGWnyzzKEEEEEBBBBBGGGGGGGGGGLLGEBBBBAAAAAAAAAAB",
      "545++/////8NGGGGGGGWinz8bFFFFFEEEEEFFFEFFGGGFEEEEEEEEEEEEAAAAEEE",
      "4458+//////rKGGGGKKWnnzzbKFFGFFFFFFFFFFEFFFFFEEEEEEEEEEEEEEEEEEE",
      "8++8+////++kKKKKGKKWmnzrNFFFFFFKKKKFGFFFFFFFFEEEEEEEEEEEEEFFFEHH",
      "88+/++///+pKKKKGFKNNkzkNKKFFFKKKKKKKFFFFFFFFFFFEEEEEEEEEFFHHHHHH",
      "55++++89++4UKKKKKKNMUWNKKKKKKKMMMKKKKKKGGKGGGFEEEEEEEFFFFFEEHHHH",
      "5548+944usddUKKKKKMNNMKKKMKKKKKKMMMMMKKKKKKKKKFFEEEEEFFFFHHHMOOO",
      "8958+954dYYaYMMNNMMMNMKKMMMKKKKKMOOOMMKKKKMMKMMMKEEFMMMMMOOOOOYY",
      "+/++++95qdaYYUUUUNMNUNMMMMMMMUOOOOYYOMMMMNNNMMNNMKNUUOMMMOUUOOYa",
      "++/++++84daYYYYYUNNUUUUOUUOOOUYYYYYYOMMNNUUUOOUYYUZZYUOMMOUYYYaa",
      "+//+++++5daaYYaYUUUUYaaYUUUYOOYccYYYYOUUUUUUOOYYYOUaaaUOOUYaaadd",
      "//++++994dcacddaYYUYYYYYYYYcYYYYccccYYaYUUUUYaYaaYYaaaaaaaaaaddd",
      "//+++854ussddddaaaadaaaaaYacccYcccaccYYYYYYaaaaaaaaaaaaaaaaaaadd",
      "////+8zzrrrrpppmkmmmmmkkkkbbbbbbbkkbkkkkkkkkkmkkkkkkmkkkkkkkkkpm",
    ]},
    // site/video-stills/index/IMG_2964-13s-dos-camas.jpg · source quadrilateral (33, 234, 54, 360, 134, 358, 120, 222)
    invitados:{w:46,h:60,colors:"c7c6c9b9b2b29fb7c89facafaea2a09d9d988f9ca97d9dbaa08d8b8e8c8c9880808880717e8a987c7d7e6788a4617d968e747b7974708c637179666c6d75836b6d776c646a6a5d6756729654698744709a4469935c60714f5f78436288435d837e516b6c516a5f5468604d6353567454545e534d69524c576e435f5d435b53455f514251643b57523a5062315550304c435576395374474a64384b6b45435a453d52394262383d5b41365141354534375332334a3e2e473b29432d2d452e263c",rows:[
      "8994rjjjrrrt55555555XLKLLXnlWXll18799++859////",
      "998rjhTXjppr5rrv55v5nTRRRXrrnnllr047+/9548////",
      "998rjjXjrt55rjptvvv5tXRLLLLWlXXin14+//9418////",
      "++5njjhpv5155nppt555rRJJJKIKLTTTn47+//8tt8////",
      "++5njjXr555595rttvv9rNJFJLLKLLLLn8++/95ttv9///",
      "+74njjin557789vttuutjJFFJJIILLLLn87//1pstt9///",
      "+70iilnn557555vtuussXFDFFFFILLLLl77+5jjsst9///",
      "+70cilnn557555vussssTEEFEEFILLLLl114lijsst9///",
      "71liinnn158515vsssosQEEFEEILTLLLl100lipssv9948",
      "40cclnnn015511tsososTEEFFFLLLLLIl1001ljpsv5qcq",
      "40icllnn011111tsooosQEEFFFKLLLLIW5111nXjp5rcVm",
      "4ycVllln0111r1tsooosQFEBBEILRRLIW5nn1nljnrnicq",
      "1lUUllln011rrrtpoossQFEBBFLTTRLWn5Xclnrnnllikq",
      "1lUUcllnrrnnrrrpoospQFEBBITXWLRlrnVNFFXrnlVUUk",
      "1lUUcllnrpjprrrpoospQIEEEKRXXTWn1rRFBEX10VUUMU",
      "1lVVlllnpppptrpjjptpTQIEILTWWXXnrlNFBJ04cMPPMU",
      "1ncWlllnpppptpojpptpjXLFLRRTWQTXXlUFFN0kPPHHMP",
      "1niXlnnnpposshggpttrXXXRRTLWRIIJXlVMMUydZPHHMH",
      "trljnnrrpoosgSSgpttrTLXTRRLTKEBJiNMMMMUUZMGMMH",
      "trrrr11rpogSKKQSshQWQLRRWRLLIEBNcGGMGGMPPGGGHH",
      "tpqrrrrpTgSIIIKgSEEIJRWRWRRWKIIRNGGCCDUdMGDCCG",
      "tppqqqjhTSQKKISgIBBEILRRNRXXKIQNJMCAAGmZMCAACG",
      "tppqqqjhgSSKQSgSIEBBEKKJJRWTKIKFJDAACMMUMAAACU",
      "tpqqqmjhhogSSSShREAAESXTRXRKIKIJJDACMcUUGDDGMc",
      "0qqqmmihooggSKQXiFAAKSgsrTKJKIKNNMMVUUcVMGBBDM",
      "10ymkkigSSggSQQXlJEIooggSIEEBBFVlUVcUUUVJBAAAD",
      "32ywZZcTKKSggQRicihgggSSKEBBAAF10VVUMMNNJBAAAA",
      "2zzwZPZcQIQTXVckcljgSSSKIEBAAAFlVNUUMNRVRFAAAA",
      "zwwweYYdVNNckdZddljgIESKBBBAAABNVUVVWTFITJFBBE",
      "wfxxfefwkckcdZPPZclXIELKEEBAAABJNUWWTQIKQKKKTs",
      "fefxfefedddPUZPPMNNNQRRNJBBBAADJJFJNQKIIQLQTou",
      "eeebZeeZZZUUdkkVUUJIINVVUGBDFBINFBEFRTLKKKTsuu",
      "eeeewwZYZwkyymmcVVJEBBGVkMDGNJQWNBAELLKKQgosuu",
      "feeexwZZdyy0ymmmlWFBABGkyPGGMNTTXFADNNLRpgQQSg",
      "eebbeffdwyymmmyylWJAAAGmmPGGGUWTRJNVVRNNXRKIIS",
      "ebbbbewxwwwkkkkmcVVFDJVlcMGCGccVJJVcNNNNJNNEEK",
      "ebbeffxzzzwdddZUUVUNNWjjWGCCGVVWWVUcUMNJJMNDAE",
      "xwfwwxzzzxwffwwUMNUJNXhoWEAAGUcjTJNddMMMMMMMBD",
      "zzzzxzzzzwwffwwZMMUJRhooTIBABNijKFUkdPMMUdZZZc",
      "2zzzz22zzxwfffddUMUVXhgooXIBJVicUUdZePOOPfefx2",
      "63222222zwwwfffZUUcl1qhotrQQXjiy32zfeeYYeeefxz",
      "633333332wwwfffZUddk01qjrrNKXji33zxeabbbbbbfxz",
      "633333633zzxwddZZdwky3ymmqVThhi23zeaaabbaaafxz",
      "663333333222ywkdZdyyy2yymkiiikky3xaaaabbaaafxw",
      "6666663333300ykkdkmkkyyymkkkkkdwzfYOaaaaaaaxxz",
      "6666663333111qmmmkcckwzwkdddZffwfbHHOOaaaabxz2",
      "6666633334414qhimmcckyzkZdwfbbffeOHHHHOYYaex26",
      "666632222344vqhhjmikkkwkddfbabbebPHCCCHHOabfx3",
      "666662yyy04vvshpqjhhkkyywwfbaaabaYHCCCHHOaefw2",
      "7777632yy04vvusvvphhhmymwzxeaaaaYHCCCCHOOYbfx2",
      "7777663ymq4vvuusuphhgkmkkzzeaaaYHHCCCCHOOYYfz2",
      "+767766600vvuuuoooogghhky2xbaaaOHHHCCCHOOYYfzz",
      "7777766644vvvuuoggoogSUk2zxbYYYOHHHCCCHOOPYfxz",
      "7777+766488vvvuogosogSUkzxfbaaYOHCCCCCHOOPYfxz",
      "+++7++77888vvvusouuogghmmzeaaaaOHHCCCCCHHOPZww",
      "++++++++7998vvvussoggghkmzfbaaaYOHHCCCCHHHOYZd",
      "+++++++++998vvvuuogggghm2xfbaaaYOOHCCCCHHHOYZd",
      "+++++/++79988vuusoggghcy2zfbaaaYOOHCCCCCHHOYYZ",
      "+//////+9998vvvuusoghhk22zfbaaaYOOHCCCCCDGOPYZ",
      "17775777858tttvusohhhmmyyydZYYYYPMGGDDDDGGMUVc",
    ]},
    // site/photos/appraisal/page-26-im21.jpg · source quadrilateral (24, 17, 48, 168, 166, 150, 161, 46)
    infantil:{w:64,h:50,colors:"b1a48a979c87a9867e90857a838e857e82797f777369755987695a73655069667567662f5163734462755a642848603b71534962533e5a55485949324d555c4d532f4e46464e46193f565f3d4b543e531a3d4a2c42444732444841432637432058392d4a3a214339253d3c2f3d3226373b39363a1c3632383630182b3a372b32362e361b2a311b2c2b2e212a2a2a2a122129152f231f24211e1e211e1e22122a18151f17171b1a151b1212151f181418121515121014111411110e110f0e0b0b",rows:[
      "quuquuzysjrrrejmfmrrkjrjjkmeeeVejbbcblpucjjeiThoohhTWccjtqx14/44",
      "utzutuzzsmevmeeemmnltskjkrmeeeVebblbbllulbjiohhokkkWWWWlt221Tg11",
      "tquzqtu5tjrmjeeiieljjsmVermfeeeejstlpppzpcmihikkTicWlnntyy1kgggg",
      "nqqnqqqupssksjiieikjmsmVermjjjjjkytdZduupltjiTjkjjnUccntngkx1ogg",
      "cnqqqlpuquzsuskkjjlpsrjVjkjjjjjjnuqdZdqppWWjokkjlZcdngQIQQQQIQRg",
      "ccdqlqpuuppuzuttntnllnlclccWcWWllqpdZZqpqljjkjcpdqnnDCACCCCIICCQ",
      "tlltplcpplpplptncnlccdlcclclnlcnlquqdZpddqntncUdttjSgIAACCACIICI",
      "llcllcPccWlnnuqnnnUUccdlcclccccccldccZZdqddqt7yjSSRIIQiQCCCCCIIC",
      "tpbbbpswsjWcccdnqqlcUUWUddddZUUUUUUMUZZdcnz3vVJLIIJLOPS4oJIICCCC",
      "ttrrpsw0ykJQWWSWnjkklllcdqqpZZUZddqntu36+0maaOLXOLDLarvavoXLLJID",
      "z5wsww50xSJQJTRIGJQSnxSSKKUccnccnuyy27060raOOOOLOOOOOOaaaOOXamXO",
      "tuputpppzSSIQJIJTko1kJJIGJJkyncWWtt29vmVafraaaXXOLLLOOOOOLOXXaaa",
      "lcpWHcuuuzjlctzqWSGj1TQIIIIItttntkWkxovmVfaaafaaaaXLLOOOOLOOXaaO",
      "665zny0w000jlzwweVOXIACCAAACnyyyxgQQkJDSVRVSVfbPaaaOOaaaXaaOLOaO",
      "mfeovmaaOOaamaaaaaaaVHHQKUWnnxxjSDGJIggWWJDGWcPllPPbSVaamaaOOOOO",
      "OOOOOOOaaaOOOOOOOOabbZcZqnyz2xSSGCCGJRSSSnyuUKKcZKccMHSPbaaaaaaa",
      "LLOObPPltpbbbVVVbrlZZUUZcSHEBGJIQTgJQIQSKUlqZUUUUZZYUZlqupfaaraa",
      "RLVWSSjTTTWjtwzuuzzztqntlWSJGICACCCAAAGSUWcdqnUZqdddYZqdYdbfffam",
      "tjytcTRRRQhv08+3336/+49+8////2cWJGCCCGSSScZndZMMctcUZcUMKKMWTXXX",
      "7+//8yWIQi40753yy297529/+85z3qqtyvxkWSUWSQSUUUKKJJQDBKKZUMUSRXLL",
      "yz3+77z3/43zu0wyxk29/+9944xTgkogJGGIISJQGQQIDJJJQQQQDGKcKUWWQJLL",
      "z76+/8znz3yyz74411999/ztjeICCCAACCACCDJQCDICIRSDDKKGGJKKJJFJIJLL",
      "3987766z3308+7+994449/yjeVJDDDIJIDLRRRRJIJIILVjWltnnjktykRWWo0XJ",
      "43z333000660ww6ww00y66z/79/7411vhvvoXooXXXooTT0/941/109/xg2xv0vR",
      "35z5633yztmmmvvomXmv0022388+422xv0oXOLLLXLLoXT707oTv0x7444t7ut6/",
      "3855+83773wwwwoVLVv00344963ky/oOTooXOLOOTRLXXfs070ovk0722298+/85",
      "++56+8+/7//6733006600563nxyjy7oXhgRWWWiiWWRX4/s0vy/7js993ytt39zz",
      "9+6799979+9+/+//++6zzz883xkx49/uWQQIKUUKUcjvvy3mS0/30x24ytn2423+",
      "7++8+//89+//+++88/8++2//441x2/8tnggKGUUEMuzwv40vWs9970y244242x2y",
      "/+88+727779/77z56///9/42xx1x2zzpcUncZNYMZujvmvvv/422y4444442nk2j",
      "7/+++92y497777zy77944/1xhoox15uqqZdpddddplv1hovvv0444yxxt69tnnlW",
      "y38++74479993793343441oooooo49zupdddpdpddbo1hTovov02222yz8zcZMKS",
      "3z556539888+9777973yyyvxvww03655udpddppddVXXXXooXov0ox4988qYFKMH",
      "33zz5533z8+899777600v04v0z56665555dYZZYddbhTTOmXXXXvomy28uYMHHFA",
      "005uu68768+8999976w0svvw3yzz3z3z5lMdYYYYYPVXXoXXXXXovvw9yUKFBAAA",
      "vwwuz889788+7+733z0srssw555z5555uYNNNNMNNYPVXXXOXXOXm0/66SAABABB",
      "vwww556995z6668600www060w6655z5uZNNNNNNNNNMHVXXOLOXXXXo33mAABABA",
      "hv0055z330wrsrw0wsrrr00sw0sw5udMNNNNNNNNNMMKSRXXXXXXOXoyyvAADFBA",
      "gXmvw5555srrvmefmrfmmrrrvmjszzYMYYNNNNNMMNNNUSLXXXXXXXoo0RABBBBA",
      "hmmmvw55zsrffeememmvvvrmmVmzudMNUUNMMMMMMMYUFBGTXXOOXXXXOBABBBBB",
      "jefmms0vmrmmmoomfmvvvmeemrspZNMMNMMNMMMUUMEBBDDQXXXOOXXXJDBDEFBB",
      "WWbfmmfaaaavmememvvvrsmrvupUMNNMNNNMMUUFFBBBBFBIXXXXXXXmJBEEEEEF",
      "WUUbrfXXOLOfffvmeovohomkjdUMNNNNNNYZZKBBEEFBBEFEGLXOXXooHFEEEFFK",
      "ZZZUbbfvmmem00vvvoomiejWUMMNNNNNNYZMEABFFFEDEEFKFDLOOOXJEFFFFKFE",
      "ZYYUUUPVmwwwvvvrvohiVSUMMNNMNNNMYdKBABEDEEFDDEEEEFDDLIIBBBBBEEEE",
      "cUMUUYdZUUbrmorswroijSMMNNNNMMMZKBEDBBBEEEFEBBBFEEEDBDDFEEEEEEEE",
      "cUUUMYYYYYUUcjemrbVijSUUYYYUZUSFADBBBABFFEFBBBBEGBFFFGKFFKKKKKKM",
      "ZUYZYZYUUUdZUUcPSSWSSUHSSJHHHDAACDEDDEEFEBBBFFEFEFKEEEEEEEFKEFMM",
      "cUZZZZZUUUUSHHHHGGFFDBDBAAAAAAABBGKKGGKKKKKKKKEKGFFEFKKKKKKKKKKM",
      "KKKKGGKFFEBBEBBBAAAABBBDDDEGGGGDFGKKKKKKKKFKFGKKFKKKUKUUWUcccccn",
    ]},
    // site/video-stills/bedrooms/flexible-original.jpg · source quadrilateral (152, 247, 160, 358, 253, 353, 252, 251)
    flexible:{w:50,h:54,colors:"9a957f95917d968f79938f78968c74938c749588709287718e8c748c89718e87718b8770858a788787717e8b7e7b877c8c846f87836c84836c808270847f6a7e7e6b817b67807766798279777e747a7c6d727c757878697675676d77706e756a79716270726769716c6a7066766a5e6b695e736155696158636d686069676165605a646560615d5e5d58555f5f545c5c69574b664f415857535b4e445056554f4f4c4b524c434e415c473a4c473d5141364e3b3043463c384538383d323b352b",rows:[
      "//++999++/+98899999++++++++++//9233302232289999999",
      "///++++///+88888888+/+++99988++93232y2385118999399",
      "/////+8655555877668513983++89+++323115876zz59++9+9",
      "/77/76zwz4466774x465tct5yz1ty151ly+5znn6777665z558",
      "7w7/74zwz677764wx447wcl565ynt58tTg575mw44xmw4zwmkn",
      "4k64z6x4666674x4xm67mkz///65777zwwzwzzwwwmkmwwwxmk",
      "4mwmkwxxzxmkw4x4xx74wz66776776644xmXXmxmkmwxxkkw47",
      "6xmkkmwmwzwgkxxx4x4wx4wwzzz4zmwxwwmgUm4wmxxx4mXXx7",
      "74xz4zwmnw76zwkkmgmmwwmmmmkwzmkmnkkknzxxxxxxxxxw46",
      "74666wnzyt5851lgdkmmkkmmgXgnzwnyzlTl5444xx46447766",
      "76655115511138111tknnnnztchy11139328+666xx67/76446",
      "/765558831233388881555888nt98388+++95564xz677644xz",
      "778553332222233223332399+8y5511y3+985zzzzwwzzzzwww",
      "4z1yyyyttsssv02yytnslq2832llnhddnytlllkggdchnnkkgg",
      "znttssqqqojjsssssjddchy32ndVVVVTcdcaacaaaacdlkgkkk",
      "ztttsqqqqjjjqsqlldcWVdttlgWVVVacdhhgkkllllllnlnttt",
      "ystsqqqjjjhhlllkcWWWWWgXUUUSRRVlllnnnnnnlllnnntttt",
      "yqsqsqjhhhcTddXUKHKKKKJIHGGEEFCQRUXXgklnlnnnnnnnnn",
      "nllssqlhhgUUXXWQHHGGGHGGGGGEEECCCEFFEKRUXggkgdccdk",
      "khlnsqnkdXRRWWUHHHGGGGGGGGGFEEECCCCFECCAACCFDCCBDI",
      "kglnnlldRQQKKKHGGGGGGGGEEEEEEEEFEDDFDCAACAAACAAABD",
      "kgnnldVRKKHHFHGGGGEEEEEEEEECCCCBBBBBAAAAAAAAAABBBB",
      "gWmlgRIIFHHHEEEEEGFFFEEEEEECCCBAAAAAAAAAAABBAABBBB",
      "XIUWUKKHHHHHHEEGFHFFEEEEEEECCCBBAAAAAAAAAABDFIDDAA",
      "XLQKKKKHHHHHHKQQKHHHHFFEEECCCCCCBAAAAAAAABBDHKIBAA",
      "XUWURQKHHHQQQRQQQKKKKKKFFCCCCCCBAAABCCBBBBBDFDBBBA",
      "XUWWURQKKKQQQQKKKKKKKKKHFEECCCCCCCCDDDDBBBBBDBBBBA",
      "XRUURQKKKKKQLKKKKKKKKKKIFFFDDDFFFFFIIDDDBBBBDBBBBB",
      "XQRRRQKKKKKKKKLKJKKKKKKIKKFFFFFFFFFFIFDDDDDDDDBBBB",
      "XKRRQLLLQLKKQQLLKLLLKKJJKKJIIIIFFFFIJFFDDDDDIDDBBB",
      "UKQQLQQLQQQRRRRNNLLLLJJJJJJJJJJIIIIJLJJJIIIIIIIDDB",
      "UQQRQQRRRUUWWWSNRNLLLLLLJLLJJJJJJJJJLLLLRRLLMMMMMM",
      "WRRRUURUUWWWWWUSSRRNNRRLJLLLLJJJJJIJJJJNNNNNNNMMMT",
      "XWWWXXWWWWWWXWUSSSRRSSSSRLLJLJJJJJJJNNNNNNNNNNMMMM",
      "gXgggggXXXWWWWUSSSSSSSUUUUSNLJJMMMMMMMMMMMMMMMMMMO",
      "kgkgggggXXWWWVVSSSSSSSSWWUUSSNNMMMMMMMOOMMMOOOOOOO",
      "mgkgggggXcWVVVVVVVSSTSRUUUVUSNNMMMMOOOOOOOOOOOOOPP",
      "kggggddddccVcccVVVTTSSSUUUUVSTTMMMOOOOOOOOOOOOOPPP",
      "khhddddccccdddcccaVVTSSSUSUUSTTTMOOOOOOOPOOOOPPPPY",
      "khhhhhhhhhhhhddcaaaaVVUUUSSUSTTTYPOOPOOPPPPPPYPPPY",
      "lhjjjhhhhhhhhhddcaaaaaVVVVTTTTTTYYPPPPPPPPPPYYYYYY",
      "nhjjjjjhhhhhhhddcaaaZaTaaTTTTTTTYYYYYYYYYYYYYYYYPP",
      "njjjjjffjffhhhhcaaaaaaaaaaaTTZZZZZZZYYYYYYZYYYYYYY",
      "ljooojiiijihhhhdccacaaaaaaaaZZZbbbbbZbbbZZZZYYYYYY",
      "loooooiiiiifhffccccfffeffffebebeeeeeeeeebbbZbZbZYY",
      "qqpooooiiiiiiiffffffffijiiifeeeeeeeeeeeebbbZZZbbYY",
      "surpppoopppoooooiiiiiijjiiiiiiieeeiieeeeeebbbbbbbb",
      "tuurrrrrrrrrpppppppoooiioiiiiiiiiiiifiifeeeeeeebbb",
      "vuurruuruuurrrrrrrppppooooooooooiiiiiiiiiiieeeeebb",
      "0vuvvuuuuuuuuuuurrrrrrppppoooooooooooooooooiiiiiee",
      "100000000vvvvvvvuuuuuurrrppppppppppppppppppppppppo",
      "1000000000vvvvvvvvvvvvuuuruurrrrpprruurrrrrrrrrrrp",
      "1100000000000000vvvv00vvuuvvvuuuuuuvvvvuuuuuuuurrr",
      "511111111111100000000000yyyyyyyyyyyy0000vvvvvvvvvv",
    ]},
  };

  function artwork(b,w,d,item) {
    const key=item.artwork,sample=paintings[key];
    if(!sample)return;
    const h=item.h||w*.76,y=(item.base??122)+h/2;
    const guest=key==="invitados",frame=guest?"toasted":key==="principal"?"steel":"walnut";
    const innerW=w*(guest?.72:.942),innerH=h*(guest?.78:.95);
    b.box(w,h,d,0,y,0,frame,.65);
    if(guest)b.box(w*.87,h*.87,.4,0,y,d/2-.16,"ecru",.19);
    const mat=acquire(resources(b.T).materials,"picture/"+key,()=>{
      const map=acquire(resources(b.T).textures,"picture/"+key,()=>{
        const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        const colors=sample.colors.match(/.{6}/g).map(hex=>rgb("#"+hex));
        const pixels=new Uint8Array(sample.w*sample.h*4);
        for(let row=0;row<sample.h;row++)for(let col=0;col<sample.w;col++){
          const color=colors[alphabet.indexOf(sample.rows[row][col])];
          pixels.set([...color,255],4*(row*sample.w+col));
        }
        const t=new b.T.DataTexture(pixels,sample.w,sample.h,b.T.RGBAFormat);
        t.colorSpace=b.T.SRGBColorSpace;t.minFilter=t.magFilter=b.T.LinearFilter;t.needsUpdate=true;
        return t;
      });
      const paint=new b.T.MeshStandardMaterial({map,roughness:.93});
      paint.name="Villa 21 · cuadro "+key;
      return paint;
    });
    const geometry=acquire(resources(b.T).geometry,["canvas",innerW,innerH].join("/"),
      ()=>new b.T.PlaneGeometry(innerW,innerH));
    const canvas=new b.T.Mesh(geometry,mat);
    canvas.position.set(0,y,d/2+.1);canvas.receiveShadow=true;b.group.add(canvas);
  }
  function rail(b,w,d,h=93) {
    if(d>w){b=b.layer(0,0,0,Math.PI/2);[w,d]=[d,w];}
    const n=Math.max(2,Math.ceil(w/13));
    for(let i=0;i<n;i++){
      const x=(i/(n-1)-.5)*(w-5);
      b.rod([x,3,0],[x,h-3,0],1.6,"honey");
      b.oval(5.1,11,5.1,x,h*.43,0,"honey");
    }
    b.box(w,4,Math.min(d,6),0,3,0,"honey",1);
    b.box(w,5,Math.min(d,7),0,h-2.5,0,"honey",1.7);
  }
  function mountedStrip(b,item,room,which) {
    let {w,d}=item;
    if(d>w){
      const onLeft=room==="principal"||room==="flexible";
      b=b.layer(0,0,0,onLeft?Math.PI/2:-Math.PI/2);[w,d]=[d,w];
    } else if(room==="bano-familiar") b=b.layer(0,0,0,Math.PI);
    if(which==="radiator") radiator(b,w,d);
    else {
      shelfOver(b,w,d);
      if(room==="invitados"&&item.includeMirror!==false) mirror(b,Math.min(w-8,90),91,0,139,-d/2+2,"walnut");
      // Four small red figures and framed miniatures on the radiator side (13:46:42).
      if(room==="infantil"){
        for(const x of [-36,-12,12,36]){
          b.oval(10,1.6,8,x,89.6,0,"walnut");
          b.cone(2.8,4.2,11,x,95,0,"#a63027");
          b.oval(6,6,6,x,103,0,"ink");
          b.rod([x-3,99,0],[x+4,98,3],.9,"gold");
        }
        for(const x of [-25,25]){
          b.box(26,32,2,x,152,-d/2+1.3,"ink",.6);
          b.box(22,28,.7,x,152,-d/2+2.6,"ivory");
          b.box(16,20,.5,x,152,-d/2+3.1,x<0?"sage":"blue");
        }
      }
    }
  }
  const makers={
    bed:(b,i,r,s)=>bed(b,i.w,i.d,r,s),
    table:(b,i,r)=>i.label.startsWith("Mesilla")?nightstand(b,i.w,i.d,r,i):hallTable(b,i,r),
    "dining-table":(b,i,r,s)=>diningTable(b,i.w,i.d,r,i.layout||s?.layout),
    "coffee-table":(b,i,r)=>r==="buhardilla"?atticTable(b,i):coffeeTable(b,i.w,i.d,r),
    "low-storage":(b,{w,d})=>{
      b.box(w,56,d-4,0,29,-2,"cherry",1);
      for(let i=0;i<4;i++)drawer(b,w/4-1,49,(i-1.5)*w/4,29,d/2-2.6,"cherry",true);
    },
    console:atticTable,"shelved-radiator":shelvedRadiator,stereo,pendant,recliner:atticSeat,"reading-chair":atticSeat,"utility-sink":utilitySink,
    chair:(b,i,r,s)=>chair(b,i.w,i.d,r==="porche"?((i.layout||s?.layout)==="madera"?"arm":"patio"):r==="vestidor"?"wardrobe":["infantil","flexible","buhardilla"].includes(r)?"office":"dining"),
    armchair:(b,i)=>chair(b,i.w,i.d,"arm"), pouf:(b,i)=>pouf(b,i.w,i.d),
    cabinet, desk:(b,i,r)=>desk(b,i.w,i.d,r,i), shelf:(b,i,r)=>mountedStrip(b,i,r,"shelf"),
    radiator:(b,i,r)=>mountedStrip(b,i,r,"radiator"),
    rug:(b,i)=>rug(b,i.w,i.d,i.color||"#c6b49a"),
    sofa:(b,i,r)=>sofa(b,i.w,i.d,r), fireplace, "media-cabinet":mediaCabinet, projector, projection,
    basin:(b,i,r)=>basin(r==="bano-suite"&&i.rotation===undefined?b.layer(0,0,0,Math.PI):b,i.w,i.d,r),
    bath:(b,i,r)=>bath(b,i.w,i.d,r==="bano-familiar"),
    wc:(b,i)=>toilet(b,i.w,i.d,false),bidet:(b,i)=>toilet(b,i.w,i.d,true),
    "mini-split":(b,i)=>ac(b.layer(0,(i.base??196)-196,0),i.w,i.d,true,i.h||27),
    ac:(b,i)=>ac(b,i.w,i.d,false,i.h), rack:(b,i)=>rack(b,i.w,i.d),
    hose:(b,i)=>hose(b,i.w,i.d),planter:(b,i)=>planter(b,i.w,i.d),
    hoop:(b,i)=>hoop(b,i.w,i.d),boxes:(b,i)=>boxes(b,i.w,i.d),
    mirror:(b,i,r)=>mirror(b,i.w,i.h||70,0,(i.base??105)+(i.h||70)/2,0,r==="invitados"?"walnut":"honey"),
    curtain:curtains,roller,art:(b,i)=>artwork(b,i.w,i.d,i),fan:(b,i,r)=>fan(b,i.w,i.d,i.base,["invitados","flexible"].includes(r)?"ivory":"maple"),
    rail:(b,i)=>rail(b,i.w,i.d,i.h),banister:(b,i)=>rail(b,i.w,i.d,i.h),
    counter,sink,hob,drainer:(b,i)=>{
      const h=i.base??91.5;
      b.box(i.w,1.5,i.d,0,h+.7,0,"enamel",.7);
      const n=Math.max(3,Math.round(i.w/4));
      for(let j=0;j<n;j++)b.box(1.3,.6,i.d*.75,(j-(n-1)/2)*i.w/(n+1),h+1.7,0,"basin",.29);
    },
    tap:(b,i)=>faucet(b,0,i.base??92,-i.d*.34,i.h||18,i.d*.74),
    upper:kitchenUnit,vitrine:kitchenUnit,hood:kitchenUnit,fridge:kitchenUnit,
    oven:kitchenUnit,laundry:kitchenUnit,dishwasher:kitchenUnit
  };
  function build(T,item,{roomId,state}={}) {
    const maker=makers[item.kind];
    if(!maker)return null;
    const b=new Parts(T);
    b.group.name=item.label||item.kind;
    maker(b,item,roomId,state);
    return b.group;
  }
  function dispose(T) {
    const cache=caches.get(T);
    if(!cache)return;
    for(const set of Object.values(cache))for(const resource of set.values())resource.dispose();
    caches.delete(T);
  }
  window.HouseFurniture={build,dispose};
})();
