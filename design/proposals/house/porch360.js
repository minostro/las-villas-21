"use strict";

// The panoramic camera and material planes use the coordinates in the living-room scene.
const HousePorch360 = (() => {
  const layouts = new Map(), tiles = new Map();
  let renderer, revision = 0;
  let yaw = -1.28, pitch = -.17, zoom = .90;
  const halfTurn = Math.PI;
  const assetDir = "media/porch360/";
  function faceGarden(){yaw=-.40;pitch=-.35;zoom=.90;}

  // Silhouettes in the garden crop (670,647) of a 2400 × 1200 panorama.
  // The garden boundary itself is projected in metres, independently of the chairs.
  function gardenVisibility(layout){
    const mask=document.createElement("canvas");
    mask.width=743*2;mask.height=210*2;
    const ctx=mask.getContext("2d");
    ctx.scale(2,2);
    ctx.fillStyle="white";ctx.fillRect(0,0,743,210);
    const furniture={
      lateral:"M0 0 H160 L152 59 L154 60 L150 67 L138 81 L156 99 L153 100 L136 84 L129 94 H0 Z M132 80 L135 82 L132 83 Z",
      actual:"M0 0 H100 V48 L161 72 L166 44 L204 55 L197 86 L244 103 L251 68 L307 80 L299 153 L290 169 H0 Z M365 181 L371 168 L379 171 L374 186 Z",
      madera:"M0 0 H144 L144 64 L158 70 L161 39 L201 49 L202 89 L241 102 L242 62 L310 76 V210 H0 Z"
    };
    ctx.fillStyle="black";
    if(furniture[layout])ctx.fill(new Path2D(furniture[layout]),"evenodd");
    return mask;
  }

  async function image(src) {
    const img = new Image(); img.src=src; await img.decode(); return img;
  }
  async function loadLayout(layout) {
    if (location.protocol !== "file:") {
      return Promise.all([".jpg",".mask.webp",".light.webp",".paint.webp"].map(ext=>image(assetDir+layout+ext)));
    }
    await new Promise((resolve,reject)=>{
      const script=document.createElement("script"); script.src=assetDir+layout+".local.js";
      script.onload=()=>{script.remove();resolve();}; script.onerror=()=>{script.remove();reject(Error("Falta la panorámica del porche."));};
      document.head.append(script);
    });
    const data=window.porchSources[layout]; delete window.porchSources[layout];
    return Promise.all(data.map(image));
  }
  function cache(map,key,create,limit) {
    if(!map.has(key)){
      const job=create();map.set(key,job);
      if(map.size>limit)map.delete(map.keys().next().value);
      job.catch(()=>{if(map.get(key)===job)map.delete(key);});
    }
    return map.get(key);
  }
  function tile(surface) {
    const key=[surface.shape,surface.color,surface.second,surface.bond].join("/");
    return cache(tiles,key,()=>RoomSurfaceGL.tile(surface),8);
  }
  function build(canvas) {
    const gl=canvas.getContext("webgl",{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true});
    if(!gl)return null;
    const program=RoomSurfaceGL.screenProgram(gl,`precision highp float;
      varying vec2 uv;
      uniform sampler2D panorama,coverage,illumination,floorTile,wallTile,paintable,garden;
      uniform vec3 wallsTint,ceilingTint;
      uniform vec2 projection,turn,floorRepeat,wallRepeat;
      uniform bool floorOn,wallOn,continuous;
      const float pi=3.14159265359;
      ${RoomSurfaceGL.tileLight}
      void main(){
        vec2 screen=(uv*2.-1.)*projection;
        vec3 r=normalize(vec3(screen.x,1.,-screen.y));
        float f=r.y*cos(turn.y)-r.z*sin(turn.y);
        vec3 d=vec3(r.x*cos(turn.x)+f*sin(turn.x), f*cos(turn.x)-r.x*sin(turn.x), r.z*cos(turn.y)+r.y*sin(turn.y));
        vec2 st=vec2(fract(.5+atan(d.x,d.y)/(2.*pi)),.5-asin(clamp(d.z,-1.,1.))/pi);
        vec3 base=texture2D(panorama,st).rgb, mask=texture2D(coverage,st).rgb;
        float luma=dot(base,vec3(.2126,.7152,.0722));
        vec2 paint=texture2D(paintable,st).rg;
        float light=pow(dot(base,vec3(.28,.59,.13)),.83);
        if(wallsTint.r>0.)base=mix(base, .9*wallsTint*light+.1*base,paint.r);
        if(ceilingTint.r>0.)base=mix(base,.9*ceilingTint*light+.1*base,paint.g);
        const vec3 eye=vec3(1.76,4.12,1.56);
        if(floorOn && (mask.r>.001 || continuous) && d.z<0.){
          vec2 pos=eye.xy+d.xy*(-.0035-eye.z)/d.z;
          float strength=mask.r, brightness=texture2D(illumination,st).r;
          if(continuous && pos.y>6.27){
            // The lawn in the reference lies 15.5 mm below the tile plane.
            vec2 footprint=eye.xy+(pos-eye.xy)*mix(1.,1.579/1.5635,step(6.87,pos.y));
            float side=mix(2.90,2.93,step(6.465,pos.y));
            float edge=min(side-abs(footprint.x),10.3025-footprint.y);
            vec2 crop=(st*vec2(2400.,1200.)-vec2(670.,647.))/vec2(743.,210.);
            float yard=texture2D(garden,crop).r*smoothstep(-.035,-.002,edge);
            yard*=smoothstep(6.27,6.33,pos.y);
            float sun=.69+.074*smoothstep(6.4,8.6,pos.y)-.105*exp(-9.*max(0.,edge));
            brightness=mix(brightness,sun,yard);
            strength=max(strength,yard);
          }
          if(strength>.001){
            vec3 clay=texture2D(floorTile,pos/floorRepeat).rgb;
            base=mix(base,litClay(clay,clamp(brightness,.15,.87)),strength);
          }
        }
        if(wallOn && max(mask.g,mask.b)>.001){
          bool facade=mask.b>mask.g;
          float t=facade?(3.495-eye.y)/d.y:((d.x>0.?2.90:-2.90)-eye.x)/d.x;
          vec3 p=eye+t*d;
          if(t>0. && p.z>=-.008 && p.z<=.85 && p.y>=3.49 && p.y<=6.385){
            vec2 wall=vec2(facade?p.x:p.y,-p.z);
            vec3 clay=texture2D(wallTile,wall/wallRepeat).rgb;
            base=mix(base,litClay(clay,clamp(luma,.20,.88)),max(mask.g,mask.b));
          }
        }
        gl_FragColor=vec4(base,1.);
      }`);
    const loc=name=>gl.getUniformLocation(program,name);
    const setImage=RoomSurfaceGL.sampler(gl,program,"panorama",0,false);
    const setMask=RoomSurfaceGL.sampler(gl,program,"coverage",1,false);
    const setLight=RoomSurfaceGL.sampler(gl,program,"illumination",4,false);
    const setFloor=RoomSurfaceGL.sampler(gl,program,"floorTile",2,true);
    const setWall=RoomSurfaceGL.sampler(gl,program,"wallTile",3,true);
    const setPaint=RoomSurfaceGL.sampler(gl,program,"paintable",5,false);
    const setGarden=RoomSurfaceGL.sampler(gl,program,"garden",6,false);
    let activeLayout, prevFloor, prevWall;
    function draw() {
      if(canvas.hidden || !activeLayout)return;
      const w=Math.max(1,Math.round(canvas.clientWidth*devicePixelRatio));
      const h=Math.max(1,Math.round(canvas.clientHeight*devicePixelRatio));
      if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
      gl.viewport(0,0,w,h);
      const halfWidth=Math.tan(37*Math.PI/180)/zoom;
      gl.uniform2f(loc("projection"),halfWidth,halfWidth*h/w);
      gl.uniform2f(loc("turn"),yaw,pitch);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    function rotate(dx,dy) {
      yaw=(yaw+dx)%(2*halfTurn);pitch=Math.max(-halfTurn/2,Math.min(halfTurn/2,pitch+dy));draw();
    }
    const pointers=new Map();
    const distance=()=>{const [a,b]=pointers.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;};
    function magnify(ratio){zoom=Math.max(.65,Math.min(3,zoom*ratio));draw();}
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});};
    canvas.onpointermove=e=>{
      const prev=pointers.get(e.pointerId);if(!prev)return;
      const before=distance();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(before){magnify(distance()/before);return;}
      const scale=1.3/(Math.max(1,canvas.clientWidth)*zoom);
      rotate((prev.x-e.clientX)*scale,(e.clientY-prev.y)*scale);
    };
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
    canvas.addEventListener("wheel",e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0015));},{passive:false});
    canvas.onkeydown=e=>{
      const moves={ArrowLeft:[-.10,0],ArrowRight:[.10,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]};
      if(moves[e.key]){e.preventDefault();rotate(...moves[e.key]);}
      if(e.key==="+" || e.key==="-"){e.preventDefault();magnify(e.key==="+"?1.15:1/1.15);}
    };
    new ResizeObserver(draw).observe(canvas);
    return {
      draw,
      set(layout,images,floor,wall,paint,continuous){
        if(layout!==activeLayout){
          setImage(images[0]);setMask(images[1]);setLight(images[2]);setPaint(images[3]);
          setGarden(gardenVisibility(layout));activeLayout=layout;
        }
        gl.uniform1i(loc("continuous"),Number(!!continuous));
        for(const [name,texture,previous,upload] of [["floor",floor,prevFloor,setFloor],["wall",wall,prevWall,setWall]]){
          gl.uniform1i(loc(name+"On"),Number(!!texture));
          if(texture && texture!==previous){upload(texture.image);gl.uniform2fv(loc(name+"Repeat"),texture.metres);}
        }
        for(const surface of ["walls","ceiling"]){
          const rgb=RoomPaint.tones.get(paint?.[surface])?.rgb;
          gl.uniform3fv(loc(surface+"Tint"),rgb?rgb.map(v=>v/255):[0,0,0]);
        }
        prevFloor=floor;prevWall=wall;draw();
      }
    };
  }
  async function show(canvas,state){
    const stamp=++revision;
    renderer??=build(canvas);
    if(!renderer)return false;
    const layout=state.toggles.comedor?state.layout:"vacio";
    const [images,floor,wall]=await Promise.all([
      cache(layouts,layout,()=>loadLayout(layout),4),
      state.floor.active && tile(state.floor),state.wall.active && tile(state.wall)
    ]);
    if(stamp===revision)renderer.set(layout,images,floor,wall,state.paint,state.toggles.sueloContinuo);
    return true;
  }
  function capture(){renderer.draw();return document.getElementById("porch-sphere").toDataURL("image/jpeg",.97);}
  function originalView(room){
    const angles=visitCatalog.rooms.find(r=>r.id===room.id).angles;
    let best, bestDot=-Infinity;
    for(const photo of room.panoramaPhotos){
      const guide=window.houseCameraGuide[room.id][photo.image.split("/").pop()];
      const [x,y,tx,ty]=guide.points;
      // Positive model Y points toward the garden, up the dimensioned drawing.
      const heading=Math.atan2(tx-x,y-ty), tilt=photo.pitch*Math.PI/180;
      const dot=Math.cos(pitch)*Math.cos(tilt)*Math.cos(yaw-heading)+Math.sin(pitch)*Math.sin(tilt);
      if(dot>bestDot){best=photo;bestDot=dot;}
    }
    const angle=angles.find(a=>a.image===best.image);
    // Beyond half the standard 74° field of view, the reference no longer
    // covers the model's central sightline.
    const relation=bestDot>=Math.cos(37*Math.PI/180)?"Foto de dirección aproximada":
      "Sin foto documentada en esta dirección. Referencia más cercana";
    return {image:angle.image,name:angle.name,originalLabel:relation+" · "+angle.name+" · "+HouseGallery.sourceLabel(angle)};
  }
  return {show,capture,originalView,faceGarden};
})();
