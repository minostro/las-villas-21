"use strict";

// Coordinates in the room files refer to the displayed, EXIF-oriented source.
const HouseRender = (() => {
  const root = "../../../";
  const kitchen = "../kitchen/selector/";
  const houseBase = new URL(".", document.currentScript.src);
  const revision = new URL(document.currentScript.src).search;
  const pictures = new Map(), textures = new Map();
  const {formats, colors, dual} = TerraPicker;

  const offline = location.protocol==="file:";
  const bundles=new Map(), photoKeys=new WeakMap();
  window.houseFiles=Object.create(null);
  function openBundle(name) {
    if(!offline)return Promise.resolve();
    if(!bundles.has(name))bundles.set(name,new Promise((resolve,reject)=>{
      const script=document.createElement("script");script.src=new URL("offline/"+name+".js",houseBase);
      script.onload=()=>{script.remove();resolve();};
      script.onerror=()=>{script.remove();bundles.delete(name);reject(Error("Falta el paquete "+name));};
      document.head.append(script);
    }));
    return bundles.get(name);
  }
  function cached(map,key,limit,load) {
    if (map.has(key)) {
      const item=map.get(key); map.delete(key); map.set(key,item); return item;
    }
    const item=load(); map.set(key,item);
    if (map.size>limit) map.delete(map.keys().next().value);
    item.catch(()=>{if(map.get(key)===item)map.delete(key);});
    return item;
  }
  function image(url) {
    return cached(pictures,url,20,async()=>{
      const img=new Image(); img.src=window.houseFiles[url]??url; await img.decode(); photoKeys.set(img,url);return img;
    });
  }
  function canvas(w,h) {
    const node=document.createElement("canvas"); node.width=w;node.height=h;return node;
  }
  function bitmap(img,w=img.naturalWidth ?? img.width,h=img.naturalHeight ?? img.height) {
    const c=canvas(w,h),ctx=c.getContext("2d",{willReadFrequently:true});
    ctx.drawImage(img,0,0,w,h);return c;
  }
  let pitches;
  function getPitches() {
    if(window.housePitches)return Promise.resolve(window.housePitches);
    if (!pitches) pitches=fetch(new URL(kitchen+"formas/repeticiones.json",houseBase)).then(r=>{
      if(!r.ok)throw Error("No se pudo leer el catálogo TERRA.");
      return r.json();
    }).catch(e=>{pitches=null;throw e;});
    return pitches;
  }

  function material(sel) {
    const key=[sel.shape,sel.color,sel.second??"",sel.bond].join("/");
    return cached(textures,key,8,async()=>{
      const format=formats.get(sel.shape);
      if(offline)await openBundle("materiales");
      const sample=path=>image(offline?path:new URL(path,houseBase).href);
      const [grain,form,pitches]=await Promise.all([sample("materials/arcilla.webp"+(offline?"":revision)),
        sample("materials/"+format.ref+".png"),getPitches()]);
      const geo=bitmap(form), g=geo.getContext("2d").getImageData(0,0,geo.width,geo.height).data;
      const tile=grain.naturalWidth/6;
      const chip=i=>{
        const c=canvas(tile,tile),ctx=c.getContext("2d");
        ctx.drawImage(grain,(i%6)*tile,Math.floor(i/6)*tile,tile,tile,0,0,tile,tile);
        return ctx.getImageData(0,0,tile,tile).data;
      };
      const paired=colors.filter(code=>TerraPicker.photographed.get(code)===2);
      function faces(code){
        const first=chip(colors.indexOf(code)),other=paired.indexOf(code);
        return [first,other<0?first:chip(colors.length+other)];
      }
      const a=faces(sel.color),b=sel.second?faces(sel.second):a;
      const c=canvas(geo.width,geo.height),ctx=c.getContext("2d"),buf=ctx.createImageData(c.width,c.height);
      const [pw,ph]=pitches[format.ref],width=2*pw,height=2*ph;
      function grainAt(cm) {
        const pos=(cm/15)%2; return Math.min(tile-1,Math.floor(tile*(pos<=1?pos:2-pos)));
      }
      const xgrain=Array.from({length:c.width},(_,x)=>grainAt(width*x/c.width));
      for(let y=0;y<c.height;y++){
        const gy=grainAt(height*y/c.height)*tile;
        const running=sel.bond==="trabada";
        const shiftX=running&&pw>=ph&&y>=c.height/2 ? Math.round(c.width/4) : 0;
        for(let x=0;x<c.width;x++){
          const shiftY=running&&ph>pw&&x>=c.width/2 ? Math.round(c.height/4) : 0;
          const i=4*(y*c.width+x),j=4*(((y+shiftY)%c.height)*c.width+(x+shiftX)%c.width);
          const which=(g[j+2]>127?b:a)[g[j+1]<128?0:1];
          const source=4*(gy+xgrain[(x+shiftX)%c.width]);
          const joint=g[j]/255, tone=.994+(g[j+1]-128)*.00045;
          for(let k=0;k<3;k++){
            const clay=which[source+k]*tone;
            const grout=[173,155,134][k];
            buf.data[i+k]=clay*(1-joint)+grout*joint;
          }
          buf.data[i+3]=255;
        }
      }
      ctx.putImageData(buf,0,0);
      const levels=[buf];
      let prev=c;
      while(prev.width>6&&prev.height>6){
        const next=bitmap(prev,Math.ceil(prev.width/2),Math.ceil(prev.height/2));
        levels.push(next.getContext("2d").getImageData(0,0,next.width,next.height));prev=next;
      }
      return {width,height,levels,rotate:sel.bond==="horizontal"};
    });
  }

  // Solve the four-point projective mapping from the photograph to centimetres.
  function homography(quad,cm,w,h) {
    const dst=[[0,0],[cm[0],0],[cm[0],cm[1]],[0,cm[1]]], rows=[];
    quad.forEach(([nx,ny],i)=>{
      const x=nx*w,y=ny*h,[u,v]=dst[i];
      rows.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]);
    });
    for(let i=0;i<8;i++){
      let p=i;
      for(let k=i+1;k<8;k++) if(Math.abs(rows[k][i])>Math.abs(rows[p][i])) p=k;
      [rows[i],rows[p]]=[rows[p],rows[i]];
      const div=rows[i][i];if(Math.abs(div)<1e-10)throw Error("La calibración de esta vista es singular.");
      for(let j=i;j<9;j++)rows[i][j]/=div;
      for(let k=0;k<8;k++)if(k!==i){
        const f=rows[k][i];for(let j=i;j<9;j++)rows[k][j]-=f*rows[i][j];
      }
    }
    return rows.map(row=>row[8]);
  }
  function trace(ctx,poly,w,h,dx=0,dy=0) {
    ctx.beginPath();poly.forEach(([x,y],i)=>ctx[i?"lineTo":"moveTo"](x*w-dx,y*h-dy));ctx.closePath();
  }
  function planeList(s,key) {return s[key+"s"]??(s[key]?[s[key]]:[]);}
  function exposeLawn(ctx,sc,box,w,h,x0,y0){
    const [[l,t],[r,b]]=box;
    const x=Math.round(l*w)-x0,y=Math.round(t*h)-y0;
    const patch=sc.getImageData(x,y,Math.round((r-l)*w),Math.round((b-t)*h));
    const rgb=patch.data;
    // The grass behind the olive and chair backs is darker and less yellow
    // than the olive leaves. Restrict this test to gaps traced in that photo.
    for(let j=0;j<patch.height;j++)for(let i=0;i<patch.width;i++){
      const k=4*(j*patch.width+i),red=rgb[k],green=rgb[k+1],blue=rgb[k+2];
      if(green>red+6 && green<107 && green>blue+24){
        ctx.fillRect(x+i,y+j,1,1);sc.fillRect(x+i,y+j,1,1);
      }
    }
  }
  const geometry=new Map();
  function prepare(photo,plane,coverage,w,h,continuous=false) {
    const garden=continuous && plane.garden;
    const key=[photoKeys.get(photo),w,h,JSON.stringify(plane),!!garden].join("|");
    if(geometry.has(key))return geometry.get(key);
    const points=plane.mask.concat(garden||[]).flat(), xs=points.map(p=>p[0]*w),ys=points.map(p=>p[1]*h);
    const x0=Math.max(0,Math.floor(Math.min(...xs))-1),y0=Math.max(0,Math.floor(Math.min(...ys))-1);
    const width=Math.min(w,Math.ceil(Math.max(...xs))+1)-x0,height=Math.min(h,Math.ceil(Math.max(...ys))+1)-y0;
    const mask=canvas(width,height),ctx=mask.getContext("2d",{willReadFrequently:true});
    ctx.fillStyle="#fff";for(const poly of plane.mask){trace(ctx,poly,w,h,x0,y0);ctx.fill();}
    ctx.globalCompositeOperation="destination-out";
    for(const poly of plane.holes??[]){trace(ctx,poly,w,h,x0,y0);ctx.fill();}
    if(coverage){
      if(coverage.naturalWidth!==photo.naturalWidth||coverage.naturalHeight!==photo.naturalHeight)throw Error("La máscara de suelo no coincide con la vista.");
      ctx.globalCompositeOperation="copy";
      ctx.drawImage(coverage,-x0,-y0,w,h);
    }
    // Normalized low-frequency light retains contact shadows without baking in
    // old grout. Mask before filtering to exclude walls, beds and other objects.
    const source=canvas(width,height),sc=source.getContext("2d",{willReadFrequently:true});
    sc.drawImage(photo,-x0,-y0,w,h);
    if(garden){
      // Restore outdoor daylight before filtering so neither the dark rail nor
      // the lawn is baked into the clay as a shadow. Keep one grout projection.
      ctx.globalCompositeOperation="source-over";
      const sky=sc.createLinearGradient(0,0,0,height);
      sky.addColorStop(0,plane.photographic?"#898989":"#cecece");
      sky.addColorStop(.28,plane.photographic?"#777777":"#c6c6c6");
      sky.addColorStop(1,plane.photographic?"#606060":"#adadad");
      sc.fillStyle=sky;
      if(plane.lawnGaps)exposeLawn(ctx,sc,plane.lawnGaps,w,h,x0,y0);
      for(const poly of garden){
        for(const target of [ctx,sc]){trace(target,poly,w,h,x0,y0);target.fill();}
      }
    }
    const alpha=ctx.getImageData(0,0,width,height).data;
    const rgb=sc.getImageData(0,0,width,height).data;
    const nativeStep=Math.max(5,Math.round(Math.max(photo.naturalWidth,photo.naturalHeight)/145));
    const step=Math.max(1,Math.round(nativeStep*w/photo.naturalWidth)),gw=Math.ceil(width/step),gh=Math.ceil(height/step);
    const light=new Float32Array(gw*gh),weight=new Float32Array(gw*gh);
    let sum=0,support=0;
    for(let y=0;y<height;y+=2)for(let x=0;x<width;x+=2){
      const i=4*(y*width+x),a=alpha[i+3]/255;if(a===0)continue;
      const j=Math.floor(y/step)*gw+Math.floor(x/step);
      const lum=(rgb[i]*.26+rgb[i+1]*.62+rgb[i+2]*.12)*a;
      light[j]+=lum;weight[j]+=a;sum+=lum;support+=a;
    }
    const average=Math.max(8,sum/Math.max(1,support)), smooth=new Float32Array(light.length);
    for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){
      let total=0,n=0;
      for(let yy=Math.max(0,y-1);yy<=Math.min(gh-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(gw-1,x+1);xx++){
        const j=yy*gw+xx;total+=light[j];n+=weight[j];
      }
      smooth[y*gw+x]=Math.min(1.24,Math.max(.43,.88*Math.pow((n?total/n:average)/average,.72)));
    }
    // En una foto la luz puntual y las sombras de las patas pertenecen al lugar.
    let daylight;
    if(plane.photographic){
      // Sample only the floor when extracting illumination. Old joints and
      // clay grain disappear in the blur. Strong sunlight boundaries keep
      // their position even where they run close to the chair legs.
      sc.globalCompositeOperation="destination-in";
      sc.drawImage(mask,0,0);
      const soft=canvas(width,height),blur=soft.getContext("2d",{willReadFrequently:true});
      blur.filter="blur("+Math.max(2,Math.round(h/210))+"px)";
      blur.drawImage(source,0,0);
      const filtered=blur.getImageData(0,0,width,height).data;
      daylight=new Uint8ClampedArray(width*height);
      for(let i=0;i<daylight.length;i++){
        const j=i*4, raw=.26*rgb[j]+.62*rgb[j+1]+.12*rgb[j+2];
        const smoothLight=.26*filtered[j]+.62*filtered[j+1]+.12*filtered[j+2];
        const edge=Math.min(1,Math.max(0,(Math.abs(raw-smoothLight)/average-.27)*4));
        const luminance=smoothLight+(raw-smoothLight)*edge;
        daylight[i]=Math.max(28,Math.min(255,118*Math.pow(luminance/average,.94)));
      }
    }
    const mesh={x0,y0,width,height,mask,alpha,smooth,step,gw,gh,daylight,transform:homography(plane.quad,plane.cm,w,h)};
    geometry.set(key,mesh);if(geometry.size>10)geometry.delete(geometry.keys().next().value);return mesh;
  }
  function paint(ctx,mesh,tex) {
    const {x0,y0,width,height,alpha,smooth,step=1,gw=1,gh=1,transform:t}=mesh;
    const out=canvas(width,height),oc=out.getContext("2d"),result=oc.createImageData(width,height),rgba=result.data;
    let [a,b,c,d,e,f,g,h]=t;
    if(tex.rotate){[a,d]=[d,a];[b,e]=[e,b];[c,f]=[f,c];}
    a/=tex.width;b/=tex.width;c/=tex.width;d/=tex.height;e/=tex.height;f/=tex.height;
    const top=tex.levels[0];
    for(let y=0;y<height;y++){
      const py=y0+y+.5,gy=Math.max(0,y/step-.5),iy=Math.min(gh-1,Math.floor(gy)),fy=gy-iy;
      const row1=iy*gw,row2=Math.min(gh-1,iy+1)*gw;
      for(let x=0;x<width;x++){
        const idx=4*(y*width+x),coverage=alpha[idx+3];if(!coverage)continue;
        const px=x+x0+.5,den=g*px+h*py+1;
        if(Math.abs(den)<1e-8)continue;
        const u=(a*px+b*py+c)/den,v=(d*px+e*py+f)/den;
        const footprint=Math.max(Math.abs(a-g*u)*top.width,Math.abs(b-h*u)*top.width,
          Math.abs(d-g*v)*top.height,Math.abs(e-h*v)*top.height)/Math.abs(den);
        const level=tex.levels[Math.max(0,Math.min(tex.levels.length-1,Math.floor(Math.log2(Math.max(1,footprint)))))];
        const xx=(u-Math.floor(u))*level.width,yy=(v-Math.floor(v))*level.height;
        const col=Math.floor(xx),row=Math.floor(yy),fx=xx-col,ty=yy-row;
        const j=4*(row*level.width+col),right=4*(row*level.width+(col+1)%level.width);
        const below=4*(((row+1)%level.height)*level.width+col),corner=4*(((row+1)%level.height)*level.width+(col+1)%level.width);
        const gx=Math.max(0,x/step-.5),ix=Math.min(gw-1,Math.floor(gx)),sx=gx-ix,nx=Math.min(gw-1,ix+1);
        const exposure=mesh.daylight?mesh.daylight[y*width+x]/128:(smooth[row1+ix]*(1-sx)+smooth[row1+nx]*sx)*(1-fy)+(smooth[row2+ix]*(1-sx)+smooth[row2+nx]*sx)*fy;
        for(let k=0;k<3;k++){
          const p=level.data;
          rgba[idx+k]=exposure*((p[j+k]*(1-fx)+p[right+k]*fx)*(1-ty)+(p[below+k]*(1-fx)+p[corner+k]*fx)*ty);
        }
        rgba[idx+3]=coverage;
      }
    }
    oc.putImageData(result,0,0);ctx.drawImage(out,x0,y0);
  }
  // Registered kitchen maps store exposure in grey and visible clay in alpha.
  function photographicPlane(image,x0,y0,transform) {
    const c=bitmap(image),{width,height}=c;
    const alpha=c.getContext("2d").getImageData(0,0,width,height).data;
    const daylight=new Uint8Array(width*height);
    for(let i=0;i<daylight.length;i++)daylight[i]=alpha[i*4];
    const mesh={x0,y0,width,height,alpha,daylight,transform};
    return (ctx,texture)=>paint(ctx,mesh,texture);
  }
  function rug(ctx,photo,view,meshes,roomId) {
    if(!view.rug||!meshes.length)return;
    const {width:w,height:h}=ctx.canvas;
    const q=view.rug.quad, size=view.rug.cm??[140,200],t=homography(q,size,w,h);
    const fabric=canvas(w,h),fc=fabric.getContext("2d");
    const textile=window.housePlanData[roomId].things.find(item=>item.when==="rug");
    trace(fc,q,w,h);fc.fillStyle=textile.color;fc.fill();
    const [a,b,c,d,e,f,g,j]=t, x0=Math.max(0,Math.floor(Math.min(...q.map(p=>p[0]))*w)),y0=Math.max(0,Math.floor(Math.min(...q.map(p=>p[1]))*h));
    const rw=Math.min(w,Math.ceil(Math.max(...q.map(p=>p[0]))*w))-x0,rh=Math.min(h,Math.ceil(Math.max(...q.map(p=>p[1]))*h))-y0;
    if(rw<=0||rh<=0)return;
    const pixels=fc.getImageData(x0,y0,rw,rh);
    const pc=canvas(rw,rh),bc=pc.getContext("2d");bc.drawImage(photo,-x0,-y0,w,h);
    const base=bc.getImageData(0,0,rw,rh).data;
    for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){
      const i=4*(y*rw+x);if(!pixels.data[i+3])continue;
      const X=x0+x,Y=y0+y,den=g*X+j*Y+1,u=(a*X+b*Y+c)/den,v=(d*X+e*Y+f)/den;
      const edge=Math.min(u,v,size[0]-u,size[1]-v);
      const thread=.98+.026*Math.sin(u*4.6)+.02*Math.sin(v*7.3);
      const shade=(.86+.17*(base[i]+base[i+1]+base[i+2])/525)*thread*(edge>1.3&&edge<2.8?.73:1);
      for(let k=0;k<3;k++)pixels.data[i+k]*=shade;
    }
    fc.putImageData(pixels,x0,y0);
    const clip=canvas(w,h),cc=clip.getContext("2d");
    for(const mesh of meshes)cc.drawImage(mesh.mask,mesh.x0,mesh.y0);
    fc.globalCompositeOperation="destination-in";fc.drawImage(clip,0,0);
    ctx.drawImage(fabric,0,0);
  }
  function treat(ctx,photo,spec) {
    const {width:w,height:h}=ctx.canvas,points=spec.mask.flat();
    const feather=spec.plaster?Math.max(.7,h/300):0;
    const margin=Math.ceil(feather*3)+1;
    const x0=Math.max(0,Math.floor(Math.min(...points.map(p=>p[0]))*w)-margin);
    const y0=Math.max(0,Math.floor(Math.min(...points.map(p=>p[1]))*h)-margin);
    const ww=Math.min(w,Math.ceil(Math.max(...points.map(p=>p[0]))*w)+margin)-x0;
    const hh=Math.min(h,Math.ceil(Math.max(...points.map(p=>p[1]))*h)+margin)-y0;
    if(ww<=0||hh<=0)return;
    const c=canvas(ww,hh),cc=c.getContext("2d",{willReadFrequently:true});
    for(const poly of spec.mask){trace(cc,poly,w,h,x0,y0);cc.fill();}
    cc.globalCompositeOperation="destination-out";
    for(const poly of spec.holes??[]){trace(cc,poly,w,h,x0,y0);cc.fill();}
    if(feather){
      const mask=bitmap(c,ww,hh);
      cc.globalCompositeOperation="copy";
      cc.filter="blur("+feather+"px)";
      cc.drawImage(mask,0,0);
      cc.filter="none";
    }
    const layer=cc.getImageData(0,0,ww,hh);
    cc.globalCompositeOperation="copy";
    cc.drawImage(photo,-x0,-y0,w,h);
    const detail=cc.getImageData(0,0,ww,hh).data;
    const lumen=(data,i)=>.28*data[i]+.59*data[i+1]+.13*data[i+2];
    const tone=[1,3,5].map(i=>parseInt(spec.color.slice(i,i+2),16));
    if(spec.plaster){
      // Keep the photographed exposure and a little reflected light from the wood.
      for(let i=0;i<layer.data.length;i+=4){
        if(!layer.data[i+3])continue;
        const light=Math.pow(lumen(detail,i)/255,.83);
        for(let k=0;k<3;k++)layer.data[i+k]=.90*tone[k]*light+.10*detail[i+k];
      }
    }else{
      cc.filter="blur("+Math.max(1.1,Math.max(w,h)/320)+"px)";
      cc.drawImage(photo,-x0,-y0,w,h);
      const soft=cc.getImageData(0,0,ww,hh).data;
      let sum=0,count=0;
      for(let i=0;i<layer.data.length;i+=4)if(layer.data[i+3]>125){sum+=lumen(soft,i);count++;}
      const average=Math.max(32,sum/Math.max(1,count));
      for(let i=0;i<layer.data.length;i+=4){
        if(!layer.data[i+3])continue;
        const blurred=lumen(soft,i),sharp=lumen(detail,i);
        const shadow=.57+.38*Math.pow(sharp/average,.77);
        for(let k=0;k<3;k++)layer.data[i+k]=tone[k]*Math.min(1.18,shadow)+(sharp-blurred)*.08;
      }
    }
    cc.putImageData(layer,0,0);ctx.drawImage(c,x0,y0);
  }
  function applyPhotoPaint(ctx,photo,surfaces,selection) {
    for(const [surface,mask] of Object.entries(surfaces??{})){
      const tone=RoomPaint.tones.get(selection?.[surface]);
      if(tone)treat(ctx,photo,{...mask,color:tone.color,plaster:true});
    }
  }
  async function paintGalleryPhoto(roomId,path,masks,selection,paintedCladding=false) {
    if(offline)await openBundle("gallery-"+roomId);
    const key=root+path;
    const source=await image(offline?key:new URL(key,houseBase).href);
    const result=bitmap(source),ctx=result.getContext("2d");
    applyPhotoPaint(ctx,source,masks,selection);
    if(paintedCladding && masks.cladding)applyPhotoPaint(ctx,source,{walls:masks.cladding},selection);
    return result;
  }
  async function existingPorchFloor() {
    return cached(textures,"porche-pavimento-actual",8,async()=>{
      const img=await image(root+"design/proposals/garden-porch/mesa-lateral/fotografias/pavimento-actual.webp");
      let c=bitmap(img);const levels=[];
      while(c.width>=4){
        levels.push(c.getContext("2d").getImageData(0,0,c.width,c.height));
        c=bitmap(c,Math.floor(c.width/2),Math.floor(c.height/2));
      }
      return {width:75,height:71,levels,rotate:false};
    });
  }
  function objectVisible(room,view,id) {
    return Boolean(view.off?.[id] || view.overlays?.[id] || view.treatments?.[id] ||
      (id==="rug" && view.rug) || ((id===room.furnitureToggle || id==="sueloContinuo") && view.layouts));
  }
  function layoutDescription(room,settings,view) {
    if(room.layouts){
      const garden=settings.toggles.sueloContinuo?" · Jardín embaldosado":"";
      if(!settings.toggles[room.furnitureToggle])return "Porche despejado"+garden;
      const model=window.FloorSurvey.rooms[room.id].model;
      const seats=window.housePlanItems(model,settings).filter(item=>item.kind==="chair").length;
      return room.layouts[settings.layout]+" · "+(seats===6?"seis":seats===4?"cuatro":seats)+" sillas"+garden;
    }
    return (room.toggles??[]).filter(t=>objectVisible(room,view,t.id))
      .map(t=>t.name+" "+(settings.toggles[t.id]?"✓":"—")).join(" · ");
  }
  function usesSitePhoto(room,view,settings) {
    return view.layouts && view.off?.[room.furnitureToggle] && settings.sitePhoto &&
      (settings.layout===room.defaultLayout || !settings.toggles[room.furnitureToggle]);
  }
  function originalImage(room,view,settings) {
    return usesSitePhoto(room,view,settings)?view.image:(view.visitFrame??view.image);
  }
  function surfaceView(room,view,settings) {
    if(view.woodImages?.[settings.stairWood]){
      return {...view,image:view.woodImages[settings.stairWood],paint:view.woodPaint,floors:[],walls:[]};
    }
    if(view.layouts&&!usesSitePhoto(room,view,settings)){
      const chosen=settings.toggles[room.furnitureToggle]?settings.layout:"vacio";
      return {...view,...view.layouts[chosen]};
    }
    let source=view;
    for(const option of room.toggles??[]){
      if(!settings.toggles[option.id]&&view.off?.[option.id])source={...source,...view.off[option.id]};
    }
    return source;
  }
  function riserTone(settings) {
    return RoomPaint.tones.get(settings.riserPaint) ?? (settings.stairWood ? RoomPaint.tones.get("neutral-white") : null);
  }
  async function render(room,view,settings,original=false,finishScale=1) {
    await Promise.all([openBundle(room.id),openBundle("materiales")]);
    if(original)return bitmap(await image(root+originalImage(room,view,settings)));
    const source=surfaceView(room,view,settings);
    const visitFloor=source.photographic&&!settings.floor.active&&settings.layout===room.defaultLayout&&settings.toggles[room.furnitureToggle];
    const photo=await image(root+(visitFloor?view.visitFrame:source.image));
    // Sample the tile lattice at delivery density. The original, clean plate and
    // lighting all use the same normalized frame as the traced boundaries.
    const output=bitmap(photo,Math.round(photo.naturalWidth*finishScale),Math.round(photo.naturalHeight*finishScale));
    const tile=settings.floor;
    const ctx=output.getContext("2d"),meshes={};
    const continuous=tile.active && settings.toggles.sueloContinuo;
    if(!continuous&&!visitFloor&&source.floor?.exterior){
      const {image:strip,top}=source.floor.exterior;
      const edge=await image(root+strip);
      ctx.drawImage(edge,0,Math.round(output.height*top),edge.naturalWidth*finishScale,edge.naturalHeight*finishScale);
    }
    applyPhotoPaint(ctx,photo,visitFloor?(view.visitPaint??source.paint):source.paint,settings.paint);
    for(const type of ["wall","floor"]){
      const paintedCladding=type==="wall" && settings.paintedCladding && !settings.wall.active;
      if(type==="wall"&&!settings.wall.active&&!paintedCladding)continue;
      if(type==="floor"&&visitFloor)continue;
      const planes=visitFloor?(view.visitWalls??[]):planeList(source,type);
      meshes[type]=await Promise.all(planes.map(async p=>prepare(photo,p,p.coverage?await image(root+p.coverage):null,output.width,output.height,continuous)));
      const existing=source.photographic&&type==="floor"&&!tile.active;
      if(paintedCladding){
        const {rgb}=RoomPaint.tones.get(settings.paint.walls);
        const flat={width:1,height:1,levels:[{width:1,height:1,data:[...rgb,255]}]};
        for(const mesh of meshes.wall)paint(ctx,mesh,flat);
        continue;
      }
      if(!planes.length||(!settings[type].active&&!existing))continue;
      const m=existing?await existingPorchFloor():await material(settings[type]);
      for(const mesh of meshes[type])paint(ctx,mesh,m);
    }
    if(settings.toggles.rug)rug(ctx,photo,source,meshes.floor,room.id);
    const riser=riserTone(settings);
    if(riser && view.woodRisers){
      const mask=settings.stairWood?view.woodRisers:planeList(source,"wall").filter(p=>!p.sideReturn).flatMap(p=>p.mask);
      treat(ctx,photo,{mask,color:riser.color});
    }
    for(const [id,spec] of Object.entries(source.treatments??{}))if(settings.toggles[id])treat(ctx,photo,spec);
    for(const [id,overlay] of Object.entries(source.overlays??{})){
      if(!settings.toggles[id])continue;
      const im=await image(root+overlay.image),[x,y,w,h]=overlay.rect;
      ctx.drawImage(im,x*output.width,y*output.height,w*output.width,h*output.height);
    }
    return output;
  }
  return {render,objectVisible,layoutDescription,applyPhotoPaint,paintGalleryPhoto,material,photographicPlane,dual,formats,colors,planeList,surfaceView,usesSitePhoto,originalImage,riserTone};
})();
