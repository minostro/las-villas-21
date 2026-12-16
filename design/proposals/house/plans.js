"use strict";

window.HousePlans = (() => {
  const fullSheet = "../../../plans/dimensioned-floor-plans.jpg";
  let sheetPromise, version=0, lastKey, lastResult, viewer;
  const ink="#44433a", paper="#faf8f1", wood="#b89c7c";
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
  function canvas(w,h) {const c=el("canvas");c.width=w;c.height=h;return c;}
  function sheet() {
    if(!sheetPromise){
      const img=new Image();img.src=fullSheet;
      sheetPromise=img.decode().then(()=>img).catch(e=>{sheetPromise=null;throw e;});
    }
    return sheetPromise;
  }
  function path(ctx,points,close=false) {
    ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(close)ctx.closePath();
  }
  function line(ctx,points,color,width) {
    ctx.strokeStyle=color;ctx.lineWidth=width;path(ctx,points);ctx.stroke();
  }
  function rect(ctx,x,y,w,h,fill,r=0,stroke=ink,weight=1.5) {
    ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2));
    ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=weight;ctx.stroke();}
  }
  function oval(ctx,x,y,rx,ry,fill,stroke=ink) {
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI);
    ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.lineWidth=1.4;ctx.strokeStyle=stroke;ctx.stroke();}
  }
  function texture(ctx,mat) {
    const data=mat.levels[Math.min(2,mat.levels.length-1)],im=canvas(data.width,data.height);
    im.getContext("2d").putImageData(data,0,0);
    const pat=ctx.createPattern(im,"repeat");
    pat.setTransform(new DOMMatrix().rotate(mat.rotate?90:0).scale(mat.width/im.width,mat.height/im.height));
    return pat;
  }
  function tone(mat) {
    if(!mat)return "#ece8dc";
    const pixels=mat.levels.at(-1).data,rgb=[0,0,0];
    for(let i=0;i<pixels.length;i+=4)for(let k=0;k<3;k++)rgb[k]+=pixels[i+k];
    return "rgb("+rgb.map(v=>Math.round(v*4/pixels.length)).join(",")+")";
  }
  function layer(ctx,thing,toggles) {
    const {w,d,kind}=thing,l=-w/2,t=-d/2;
    switch(kind){
      case "rug":
        rect(ctx,l,t,w,d,thing.color,2,"#8d775c",1);
        ctx.save();ctx.setLineDash([2.5,2]);ctx.strokeStyle="#f1e7d4";ctx.lineWidth=1.6;
        ctx.strokeRect(l+4,t+4,w-8,d-8);ctx.restore();break;
      case "bed": {
        const cover=toggles.linen?"#eee7d7":"#bc9e7c";
        rect(ctx,l-1,t-2,w+2,d+4,wood,3);
        rect(ctx,l,t+3,w,d-4,cover,6);
        const count=w>115?2:1,tw=(w-14)/count;
        for(let i=0;i<count;i++)rect(ctx,l+6+i*tw,t+8,tw-3,33,"#faf7ed",7,"#938776",1.3);
        line(ctx,[[l+1,t+50],[-w/4,t+52],[w/4,t+49],[w/2-1,t+51]],"#928775",1.5);
        if(!toggles.linen){
          ctx.save();ctx.globalAlpha=.35;
          for(let y=t+62;y<t+d-4;y+=10)line(ctx,[[l+4,y],[w/2-4,y]],"#fff2d6",2);
          ctx.restore();
        }break;
      }
      case "low-storage": case "shelved-radiator": case "rail": case "console": case "stereo": case "coffee-table":
      case "cabinet": case "desk": case "table":
        rect(ctx,l,t,w,d,kind==="cabinet"?"#c9b89d":wood,2);
        if(kind==="cabinet"){
          const n=Math.max(1,Math.round(Math.max(w,d)/55));
          for(let i=1;i<n;i++)line(ctx,w>d?[[l+i*w/n,t+2],[l+i*w/n,t+d-2]]:[[l+2,t+i*d/n],[l+w-2,t+i*d/n]],"#8b7763",1);
        }else if(kind==="desk")rect(ctx,l+w*.34,t+d*.28,w*.32,d*.42,"#e8e0cb",2,"#9f937a",1);
        break;
      case "recliner": case "reading-chair":
        rect(ctx,l,t,w,d,"#535779",9);rect(ctx,l+7,t+16,w-14,d-22,"#767da0",6);break;
      case "utility-sink":
        rect(ctx,l,t,w,d,"#dfded6",2);rect(ctx,-26,t+10,52,d-16,"#fcfaf5",6);break;
      case "sofa":
        rect(ctx,l,t,w,d,"#535779",9);rect(ctx,l+7,t+11,w-14,d-22,"#8588a8",5);
        line(ctx,[[0,t+13],[0,t+d-13]],"#998e7c",1.4);break;
      case "chair": rect(ctx,l,t,w,d,"#b99e81",4);rect(ctx,l,t,w,7,"#96795f",2);break;
      case "basin":
        rect(ctx,l,t,w,d,"#c9b9a2",3);oval(ctx,0,0,w*.35,d*.32,"#f8f6ea");break;
      case "bidet":
        oval(ctx,0,0,w*.48,d*.48,"#faf8ed");oval(ctx,0,d*.05,w*.29,d*.32,"#e1e2d7","#a9aa9f");break;
      case "wc":
        oval(ctx,0,d*.05,w*.44,d*.40,"#faf8ed");oval(ctx,0,d*.1,w*.26,d*.23,"#e1e2d7","#a9aa9f");
        rect(ctx,l,t,w,d*.23,"#f4f2e7",3);break;
      case "bath":
        rect(ctx,l,t,w,d,"#efeee0",3);rect(ctx,l+5,t+6,w-10,d-12,"#d1dcd7",12,"#9ba89e");break;
      case "radiator":
        rect(ctx,l,t,w,d,"#e8e5da",1,ink,1);
        for(let y=t+5;y<t+d-2;y+=5)line(ctx,[[l+1,y],[l+w-1,y]],"#aaa89b",1);
        break;
      case "shelf":
        // The contour shows the overhang while keeping the radiator below visible.
        ctx.strokeStyle="#795e43";ctx.lineWidth=2;ctx.strokeRect(l,t,w,d);break;
      case "ac": case "rack":
        rect(ctx,l,t,w,d,kind==="ac"?"#e2dfd2":"#f2ede0",2);
        for(let x=l+5;x<l+w-3;x+=7)line(ctx,[[x,t+3],[x,t+d-3]],"#938d7f",1.4);
        break;
      case "hose":
        for(let i=0;i<4;i++)oval(ctx,0,0,w/2-i*4,d/2-i*4,i%2?"#adc0aa":"#71866b");break;
      case "planter":
        rect(ctx,l,t,w,d,"#cfbc9d",3);for(let y=t+18;y<t+d-11;y+=28)oval(ctx,0,y,w*.36,17,"#819172","#6d7f62");break;
      case "hoop":
        rect(ctx,l,t,w,d,"#969b92",4);rect(ctx,l-5,t,w+10,7,"#d7d1c5",2);oval(ctx,0,t+13,11,11,"#d5a58d");break;
      case "boxes":
        rect(ctx,l,t,w*.58,d*.7,"#c5af89",2);rect(ctx,l+w*.46,t+d*.31,w*.54,d*.69,"#d1bd98",2);break;
    }
  }
  function drawRoom(model,state,mat) {
    const orient=([x,y])=>[x*model.sx,y*model.sy];
    const outline=model.outline.map(orient);
    const extents=[...outline,...(model.context??[]).flatMap(c=>c.shape.map(orient)),...(model.doors??[]).flatMap(d=>d.map(orient))];
    const xs=extents.map(p=>p[0]),ys=extents.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    const width=Math.round(Math.max(310,Math.min(1150,510*(x1-x0)/(y1-y0)+72)));
    const out=canvas(width,620),ctx=out.getContext("2d"),center=width/2;
    ctx.fillStyle=paper;ctx.fillRect(0,0,out.width,out.height);
    const scale=Math.min((width-60)/(x1-x0),492/(y1-y0));
    ctx.save();ctx.translate(center-(x1+x0)*scale/2,281-(y1+y0)*scale/2);ctx.scale(scale,scale);
    const floor=mat.wood?.color??(mat.floor?texture(ctx,mat.floor):"#f3efe3");
    const wall=mat.riser?.color??(mat.wall?texture(ctx,mat.wall):null);
    const visible=(model.things??[]).filter(o=>!o.when||state.toggles[o.when]);
    for(const c of model.context??[]){
      const points=c.shape.map(orient);path(ctx,points,true);ctx.fillStyle="#ece7d9";ctx.fill();
      ctx.strokeStyle="#aaa79b";ctx.lineWidth=2;ctx.stroke();
      const xx=points.map(p=>p[0]),yy=points.map(p=>p[1]);
      ctx.fillStyle="#716e62";ctx.font=(Math.min(16/scale,14))+"px sans-serif";ctx.textAlign="center";
      ctx.fillText(c.label,(Math.min(...xx)+Math.max(...xx))/2,(Math.min(...yy)+Math.max(...yy))/2+4);
    }
    path(ctx,outline,true);ctx.fillStyle=model.schematic?tone(mat.floor):floor;ctx.fill();
    ctx.strokeStyle=ink;ctx.lineWidth=6/scale;ctx.lineJoin="round";
    if(model.schematic)ctx.setLineDash([9/scale,6/scale]);ctx.stroke();ctx.setLineDash([]);
    if(model.steps) {
      // The turning treads and straight flight follow the ground-floor original.
      const tread=(a,b)=>line(ctx,[orient(a),orient(b)],ink,1.3/scale);
      for(let y=513;y<611;y+=8.7)tread([207,y],[240,y]);
      for(const q of [[207,479],[207,493],[207,510],[221,478]])tread([240,512],q);
      if(wall)for(let y=513;y<611;y+=8.7){
        line(ctx,[orient([208,y]),orient([239,y])],wall,4/scale);
      }
    }
    for(const segment of model.gaps??[])line(ctx,segment.map(orient),paper,8/scale);
    for(const segment of model.windows??[]){
      const p=segment.map(orient);line(ctx,p,"#766f5f",8/scale);line(ctx,p,"#e4ece7",5/scale);
      line(ctx,p,"#97a49c",1/scale);
    }
    for(const [h,c,o] of model.doors??[]){
      const [hinge,closed,opened]=[h,c,o].map(orient);
      line(ctx,[hinge,closed],paper,8/scale);
      const dx=closed[0]-hinge[0],dy=closed[1]-hinge[1],ox=opened[0]-hinge[0],oy=opened[1]-hinge[1];
      ctx.save();ctx.translate(...hinge);ctx.scale(Math.abs(dx||ox),Math.abs(dy||oy));
      ctx.beginPath();ctx.arc(0,0,1,Math.atan2(dy,dx),Math.atan2(oy,ox),dx*oy-dy*ox<0);
      ctx.restore();ctx.strokeStyle="#8e897b";ctx.lineWidth=1.8/scale;ctx.stroke();
      line(ctx,[hinge,opened],"#716c5f",2.5/scale);
    }
    for(const segment of model.wall??[])if(wall) {
      line(ctx,segment.map(orient),"#645742",7/scale);
      line(ctx,segment.map(orient),wall,4.5/scale);
    }
    // Clip furnishings at the clear wall faces. Their footprints and printed
    // floor texture use the same local centimetres as the scale bar.
    ctx.save();path(ctx,outline,true);ctx.clip();
    for(const o of visible){
      ctx.save();ctx.translate(...orient([o.x,o.y]));ctx.rotate((o.rotation??0)*Math.PI/180);layer(ctx,o,state.toggles);ctx.restore();
    }
    ctx.restore();
    for(const [x,y,text] of model.edges??[]){
      const p=orient([x,y]);ctx.font=(16/scale)+"px sans-serif";ctx.textAlign="center";ctx.fillStyle=ink;ctx.fillText(text,...p);
    }
    ctx.restore();
    if(!model.schematic){
      const cm=scale*100,half=cm/2,x=center-half;const y=574;
      ctx.fillStyle=ink;ctx.fillRect(x,y,half,6);ctx.strokeStyle=ink;ctx.lineWidth=1.6;ctx.strokeRect(x,y,cm,6);
      ctx.font="20px sans-serif";ctx.textAlign="center";ctx.fillText("0",x,y+28);ctx.fillText("1 m",x+cm,y+28);
    }else{
      ctx.font="20px sans-serif";ctx.fillStyle="#746e61";ctx.textAlign="center";ctx.fillText("Esquema de posición · sin escala",center,586);
    }
    return out;
  }
  function cropSheet(img,[l,t,r,b]){
    const sx=img.naturalWidth/1350,sy=img.naturalHeight/983;
    const out=canvas(Math.round((r-l)*sx),Math.round((b-t)*sy));
    out.getContext("2d").drawImage(img,l*sx,t*sy,(r-l)*sx,(b-t)*sy,0,0,out.width,out.height);return out;
  }
  function wallState(room,state){
    return state.wall.active&&room.views.some(v=>HouseRender.planeList(v,"wall").length);
  }
  async function porchDiagram(room,state,mat){
    const plan=room.views.find(v=>v.originalLabel==="Plano original");
    const out=await HouseRender.render(room,plan,{...state,sitePhoto:false},false);
    if(mat.wall){
      const ctx=out.getContext("2d");ctx.save();ctx.scale(out.width/690,out.height/449);
      // Orthographic reference at 6.90 m width. The lateral strips stop at the
      // garden rail. The two façade strips end exactly at the sliding opening.
      const pattern=texture(ctx,mat.wall);
      for(const seg of [[[55,84],[55,377],[212,377]],[[477,377],[635,377],[635,84]]]){
        line(ctx,seg,"#655740",7);line(ctx,seg,pattern,4.8);
      }
      ctx.restore();
    }
    return out;
  }
  function enlarged(title,image){
    if(!viewer){
      viewer=el("dialog","room-plan-viewer");document.body.append(viewer);
      const bar=el("div","zoom-tools"),name=el("strong"),close=el("button",null,"Cerrar"),size=el("button",null,"Tamaño original");
      name.id="room-plan-zoom-title";viewer.setAttribute("aria-labelledby",name.id);
      close.type="button";close.onclick=()=>viewer.close();
      size.type="button";size.className="room-plan-size";
      size.onclick=()=>size.setAttribute("aria-pressed",String(viewer.classList.toggle("actual-pixels")));
      bar.append(name,size,close);viewer.append(bar,el("div","room-plan-large"));
    }
    viewer.classList.remove("actual-pixels");viewer.querySelector(".room-plan-size").setAttribute("aria-pressed","false");
    viewer.querySelector("strong").textContent=title;
    const copy=canvas(image.width??image.naturalWidth,image.height??image.naturalHeight);
    copy.getContext("2d").drawImage(image,0,0);copy.setAttribute("role","img");copy.setAttribute("aria-label",title);
    viewer.lastElementChild.replaceChildren(copy);viewer.showModal();
  }
  function card(title,description){
    const fig=el("figure"),name=el("h3",null,title),open=el("button","room-plan-image");
    open.type="button";open.setAttribute("aria-label","Ampliar · "+title);open.disabled=true;
    const cap=el("figcaption",null,description);
    fig.append(name,open,cap);
    return {fig,paint(im){
      im.setAttribute("role","img");im.setAttribute("aria-label",title+". "+description);
      open.replaceChildren(im,el("span","room-plan-zoom","⤢"));open.disabled=false;open.onclick=()=>enlarged(title,im);
    }};
  }
  function materialLabel(material){
    const f=TerraPicker.formats.get(material.shape);
    return [f.ref,material.color,material.second?"/ "+material.second:""].filter(Boolean).join(" ");
  }
  function sample(label,material,mat){
    const row=el("span","room-plan-sample");
    if(mat){
      const im=canvas(100,48),ctx=im.getContext("2d");ctx.scale(1.7,1.7);ctx.fillStyle=texture(ctx,mat);ctx.fillRect(0,0,60,30);row.append(im);
    }
    row.append(document.createTextNode(label+(mat?" · "+materialLabel(material):"")));return row;
  }
  function caption(room,model,state){
    if(room.id==="porche")return !state.toggles.comedor?"Porche despejado.":room.layouts[state.layout]+(state.layout==="madera"?" · cuatro sillas.":" · seis sillas.");
    if(model.steps)return "Huellas del tramo inferior y giro hacia el rellano.";
    const objects=[...new Set(model.things.filter(x=>!x.when||state.toggles[x.when]).map(x=>x.label))];
    if(state.toggles.linen)objects.push("Colcha de lino crudo");
    if(!objects.length)return "Superficie libre de mobiliario.";
    return objects.join(" · ")+".";
  }
  function show(room,state,view){
    const target=document.getElementById("room-plans");if(!target)return Promise.resolve();
    const model=window.housePlanData[room.id];
    const key=JSON.stringify([room.id,state.floor,state.wall,state.paint,state.paintedCladding,state.layout,state.toggles,state.stairWood,state.riserPaint,state.balusterColor]);
    if(key===lastKey&&target.childElementCount)return lastResult;
    const ticket=++version;lastKey=key;
    if(!model){target.replaceChildren();lastResult=Promise.resolve();return lastResult;}
    const current=card(model.title??"Planta de distribución",caption(room,model,state));
    const original=card(model.original??"Recorte del plano acotado","Lámina original de Villa 21 · "+room.level+".");
    const pair=el("div","room-plan-pair");pair.append(current.fig,original.fig);
    const notes=el("div","plan-notes"),samples=el("div","room-plan-materials");
    notes.append(el("p",null,model.note));
    if(room.id==="porche"&&wallState(room,state))notes.append(el("p",null,"Las bandas señalan el zócalo de 85 cm en ambos laterales y a los lados de la corredera."));
    if(model.wallNote&&wallState(room,state))notes.append(el("p",null,model.wallNote));
    if(model.panorama){
      const p=model.panorama,detail=el("details","room-plan-panorama"),link=el("button","room-plan-sheet","Ver el tramo de "+p.source);
      link.type="button";link.onclick=()=>HouseGallery.showVideo({video:p.video,time:p.start,end:p.end});
      detail.append(el("summary",null,"Medidas por confirmar en la casa"),el("p",null,p.observed),el("p",null,p.missing),link);
      notes.append(detail);
    }
    const open=el("button","room-plan-sheet","Ver lámina completa");open.type="button";open.disabled=true;notes.append(open);
    target.replaceChildren(pair,samples,notes);target.setAttribute("aria-busy","true");
    const failure=which=>{
      if(ticket!==version)return;
      lastKey=null;notes.append(el("p",null,"No se pudo cargar "+which+". Vuelve a abrir la estancia para reintentar."));
    };
    const originalJob=sheet().then(im=>{
      if(ticket!==version)return;original.paint(cropSheet(im,model.crop));open.disabled=false;
      open.onclick=()=>enlarged("Plano acotado completo · Villa 21",im);
    }).catch(()=>failure("el plano original"));
    const wood=room.treadWoods?.[state.stairWood];
    const riser=HouseRender.riserTone(state);
    const drawingJob=Promise.all([!wood&&state.floor.active?HouseRender.material(state.floor):null,!wood&&!riser&&wallState(room,state)?HouseRender.material(state.wall):null]).then(async([floor,wall])=>{
      if(ticket!==version)return;
      const mat={floor,wall,wood,riser};
      const drawing=room.id==="porche"?await porchDiagram(room,state,mat):drawRoom(model,state,mat);
      if(ticket!==version)return;
      current.paint(drawing);
      if(wood)samples.append(sample("Huellas de "+state.stairWood+" · zanca blanca",null,null));
      else samples.append(sample(floor?"Suelo TERRA":room.id==="porche"?"Suelo actual":"Suelo actual · sin textura en planta",state.floor,floor));
      if(wall)samples.append(sample(room.wallLabel??"Pared",state.wall,wall));
      for(const [label,tone] of [["Tabicas",riser],["Balaustres",RoomPaint.balusterTones.get(state.balusterColor)]]){
        if(!tone)continue;
        const chip=el("span","room-plan-sample room-plan-paint",label+" · "+tone.name);
        chip.style.setProperty("--paint-color",tone.color);samples.append(chip);
      }
      for(const [surface,id] of Object.entries(state.paint??{})){
        const label=surface==="walls"?"Paredes":"Techo";
        if(surface==="walls" && room.paintReplacesTile && !state.paintedCladding)continue;
        const tone=RoomPaint.tones.get(id);
        const chip=el("span","room-plan-sample room-plan-paint",label+" · "+tone.name);
        chip.style.setProperty("--paint-color",tone.color);samples.append(chip);
      }
    }).catch(error=>{console.error(error);failure("la planta de distribución");});
    lastResult=Promise.all([originalJob,drawingJob]).finally(()=>{if(ticket===version)target.removeAttribute("aria-busy");});
    return lastResult;
  }
  async function openLevel(level) {
    const crops={ground:[125,62,460,812],first:[495,65,834,817],attic:[842,70,1190,807]};
    const labels={ground:"Planta baja",first:"Primera planta",attic:"Buhardilla"};
    enlarged(labels[level]+" · Plano original acotado",cropSheet(await sheet(),crops[level]));
  }
  return {show,openLevel};
})();
