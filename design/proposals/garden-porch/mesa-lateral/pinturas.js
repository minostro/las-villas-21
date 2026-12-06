"use strict";

// SVG can project the full-resolution study on disk as well as over HTTP.
// Keep the original file link and apply the same luminance curve as HouseRender.
const PorchStudyPaint=(()=>{
  let serial=0;
  const svg=(tag,attrs={})=>{
    const node=document.createElementNS("http://www.w3.org/2000/svg",tag);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
    return node;
  };
  function angle(layout,direction){
    if(direction==="salon")return ExteriorPaint.towardGarden(layout);
    if(direction==="jardin")return ExteriorPaint.towardHouse(layout);
    return null;
  }
  const storageKey="villa21.room-studies.v1.porche";
  const displayed=new Map();
  const detail=document.getElementById("paint-detail");
  let record={},lastRead,large;
  function readSaved(){
    try{
      // Older versions kept every room in one record. Migrate just this room
      // when a paint choice is first saved from the side study.
      const raw=localStorage.getItem(storageKey)??JSON.stringify(
        JSON.parse(localStorage.getItem("villa21.room-studies.v1"))?.rooms?.porche??{});
      if(raw!==lastRead){
        const saved=JSON.parse(raw);
        record=saved && typeof saved==="object"?saved:{};
        lastRead=raw;
      }
    }catch{}
  }
  function selected(){
    const paint=record.settings?.paint;
    return {walls:RoomPaint.tones.has(paint?.walls)?paint.walls:"linen-white",
      ceiling:RoomPaint.tones.has(paint?.ceiling)?paint.ceiling:"neutral-white"};
  }
  function redraw(){
    for(const [img,surfaces] of displayed)show(img,surfaces);
    if(large)panel.update(selected(),displayed.get(large));
  }
  const panel=RoomPaint.panel((surface,tone)=>{
    readSaved();
    const paint={...record.settings?.paint,...selected(),[surface]:tone};
    // A first visit opens on the lateral arrangement in the house selector.
    const settings=record.settings??{layout:"lateral",sitePhoto:false};
    record={...record,settings:{...settings,paint}};
    try{
      const raw=JSON.stringify(record);
      localStorage.setItem(storageKey,raw);
      lastRead=raw;
    }catch{}
    redraw();
  });
  detail.querySelector("aside").append(panel.element);
  detail.addEventListener("close",()=>{
    displayed.delete(large);large=null;
    detail.querySelector(".paint-detail-photo").replaceChildren();
  });
  const restore=()=>{readSaved();redraw();};
  addEventListener("pageshow",restore);
  addEventListener("storage",e=>{if(e.key===storageKey || e.key===null)restore();});
  readSaved();
  function show(img,surfaces){
    let frame=img.parentElement;
    if(!frame.classList.contains("paint-frame")){
      frame=document.createElement("span");frame.className="paint-frame";img.replaceWith(frame);frame.append(img);
    }
    frame.querySelector("svg")?.remove();
    const link=frame.closest("a");
    if(link)link.onclick=null;
    if(!surfaces){displayed.delete(img);return;}
    displayed.set(img,surfaces);
    const overlay=svg("svg",{viewBox:"0 0 1 1",preserveAspectRatio:"none","aria-hidden":"true"});
    const defs=svg("defs");overlay.append(defs);
    const paint=selected(),id="study-paint-"+(++serial);
    for(const [key,surface] of Object.entries(surfaces)){
      const mask=svg("mask",{id:id+key,maskUnits:"userSpaceOnUse",x:0,y:0,width:1,height:1});
      for(const [polys,fill] of [[surface.mask,"white"],[surface.holes,"black"]])
        for(const polygon of polys)mask.append(svg("polygon",{points:polygon.map(p=>p.join(",")).join(" "),fill}));
      const filter=svg("filter",{id:id+key+"-tone","color-interpolation-filters":"sRGB",x:0,y:0,width:"100%",height:"100%"});
      filter.append(svg("feColorMatrix",{type:"matrix",values:".28 .59 .13 0 0  .28 .59 .13 0 0  .28 .59 .13 0 0  0 0 0 1 0"}));
      const transfer=svg("feComponentTransfer",{result:"tinted"});
      RoomPaint.tones.get(paint[key]).rgb.forEach((value,i)=>transfer.append(svg("feFunc"+"RGB"[i],{type:"gamma",exponent:.83,amplitude:value/255})));
      filter.append(transfer,svg("feComposite",{in:"tinted",in2:"SourceGraphic",operator:"arithmetic",k2:".90",k3:".10"}));
      defs.append(mask,filter);
      overlay.append(svg("image",{href:img.src,x:0,y:0,width:1,height:1,preserveAspectRatio:"none",mask:"url(#"+id+key+")",filter:"url(#"+id+key+"-tone)"}));
    }
    frame.append(overlay);
    if(link)link.onclick=e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      large=new Image();large.src=img.src;large.alt=img.alt;
      detail.querySelector(".paint-detail-photo").replaceChildren(large);
      show(large,surfaces);panel.update(selected(),surfaces);detail.showModal();
    };
  }
  return {angle,show};
})();
