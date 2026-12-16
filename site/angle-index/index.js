"use strict";
(() => {
  const {rooms,videos}=visitCatalog;
  const root="../../";
  const byRoom=new Map(rooms.map(r=>[r.id,r]));
  const byVideo=new Map(videos.map(v=>["IMG_"+v.number,v]));
  const $=id=>document.getElementById(id);
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
  const link=(text,href,cls)=>{const a=el("a",text,cls);a.href=href;return a;};
  const timestamp=t=>Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0")+
    (Number.isInteger(t)?"":","+String(Math.round((t%1)*100)).padStart(2,"0").replace(/0$/,""));
  const fileTime=(v,t,end)=>"player.html?video="+v.number+"&t="+t+(end===undefined?"":"&end="+end);
  const dossier=p=>root+"design/dossiers/villa-21-current.pdf#page="+p;
  const frame=(angle,href,label)=>{
    const a=link("",href,"frame"),img=el("img");
    img.loading="lazy";img.decoding="async";img.alt=label;img.src=root+angle.image;
    if(angle.rotation===90)img.className="rotate";
    a.append(img);return a;
  };
  function sourceName(a){
    if(a.captureLabel)return a.captureLabel;
    if(a.video)return "IMG_"+a.video+" · "+timestamp(a.time);
    const photo=(a.source??a.image).match(/photos\/(building-survey|appraisal)\/page-(\d+)-(?:image|im)(\d+)/);
    if(photo)return (photo[1]==="appraisal"?"Tasación":"Inspección")+" · pág. "+Number(photo[2])+" · foto "+photo[3];
    return a.page?"Archivo del dossier · pág. "+a.page:"Fotografía de la visita";
  }
  function card(a,room,showRoom){
    const c=el("article",null,"card"),links=el("div",null,"links");
    const token=encodeURIComponent(a.image.split("/").pop().replace(/\.[^.]+$/,""));
    const editor=room.id==="cocina"?"kitchen/panorama":room.id==="salon"?"living-room":"house";
    const href=root+"design/proposals/"+editor+"/index.html?foto="+token+"#"+room.id;
    c.append(frame(a,href,"Abrir foto en la estancia · "+a.name),el("h3",a.name),el("p",sourceName(a),"meta"));
    links.append(link("Foto original",root+a.image));
    if(showRoom)links.append(link(room.name,"#"+room.id));
    if(a.video)links.append(link("Vídeo "+timestamp(a.time),fileTime(byVideo.get("IMG_"+a.video),a.time)));
    if(a.source)links.append(link("Foto de origen",root+a.source));
    if(a.proposal)links.append(link(a.proposalLabel??"Ver propuesta",root+a.proposal));
    if(a.published)links.append(link("Vista publicada",root+a.published));
    if(a.page)links.append(link("Dossier · pág. "+a.page,dossier(a.page)));
    c.append(links);return c;
  }
  function summaryCard(title,description,angle,target){
    const c=el("article",null,"card"),h=el("h3");
    h.append(link(title,"#"+target,"cover-title"));
    c.append(frame(angle,"#"+target,title),h,el("p",description,"count"));return c;
  }
  const roomAngles=rooms.flatMap(room=>room.angles.map(angle=>({room,angle})));
  function inVideo(v){
    // A doorway can belong to both rooms. Count the same still once in the film strip.
    const found=new Map();
    for(const entry of roomAngles.filter(e=>e.angle.video===v.number)){
      const key=entry.angle.image,prev=found.get(key);
      if(!prev||(!prev.angle.proposal&&entry.angle.proposal))found.set(key,entry);
    }
    return [...found.values()].sort((a,b)=>a.angle.time-b.angle.time);
  }
  function roomDetail(room){
    const selected=$("status").value;
    const visible=room.angles.filter(a=>selected==="all"||(selected==="design")===Boolean(a.proposal));
    $("section-title").textContent=room.name;
    const count=room.angles.filter(a=>a.proposal).length;
    $("context").textContent=room.level+" · "+room.angles.length+" vistas · "+count+" con propuesta de reforma · "+(room.angles.length-count)+" sin propuesta de reforma.";
    const links=$("detail-links");
    for(const pg of room.pages)links.append(link("Pág. "+pg,dossier(pg)));
    if(room.note)$("content").append(el("p",room.note,"meta"));
    if(!visible.length){$("content").append(el("p","No hay vistas con este filtro."));return;}
    const grid=el("div",null,"grid");
    for(const a of visible)grid.append(card(a,room,false));
    $("content").append(grid);
  }
  function videoDetail(v){
    $("section-title").textContent=v.name;
    $("context").textContent="IMG_"+v.number+" · "+timestamp(Math.floor(v.duration))+" · "+v.chapters.length+" tramos. Las marcas de inicio sitúan los cambios de estancia o dirección.";
    $("detail-links").append(link("Abrir vídeo completo",root+v.file));
    const entries=inVideo(v);
    v.chapters.forEach((ch,i)=>{
      const end=v.chapters[i+1]?.start??v.duration,section=el("section",null,"chapter"),links=el("div",null,"links");
      const heading=el("h3",ch.name);
      links.append(link(timestamp(ch.start)+" – "+timestamp(v.chapters[i+1]?.start??Math.floor(end)),fileTime(v,ch.start,end)),link(byRoom.get(ch.room).name,"#"+ch.room));
      section.append(heading,links);
      const grid=el("div",null,"grid");
      for(const {room,angle} of entries.filter(e=>e.angle.time>=ch.start&&e.angle.time<end))grid.append(card(angle,room,true));
      if(grid.children.length)section.append(grid);
      $("content").append(section);
    });
  }
  function render(){
    const id=location.hash.slice(1),v=byVideo.get(id),room=byRoom.get(id),filmMode=id==="videos"||Boolean(v);
    const sel=$("choose"),mode=filmMode?"videos":"estancias";
    document.title=(room?.name??v?.name??"Índice de vistas")+" · Villa 21";
    $("rooms-mode").setAttribute("aria-current",filmMode?"false":"page");$("videos-mode").setAttribute("aria-current",filmMode?"page":"false");
    $("choose-label").textContent=filmMode?"Vídeo":"Estancia";sel.replaceChildren(new Option(filmMode?"Todos los vídeos":"Todas las estancias",mode));
    for(const item of filmMode?videos:rooms)sel.add(new Option(filmMode?"IMG_"+item.number+" · "+item.name:item.name,filmMode?"IMG_"+item.number:item.id));
    sel.value=(room||v)?id:mode;$("status-field").hidden=!room;
    $("detail-links").replaceChildren();$("content").replaceChildren();
    if(room){roomDetail(room);return;}if(v){videoDetail(v);return;}
    $("section-title").textContent=filmMode?"Vídeos de la visita":"Estancias de la casa";
    $("context").textContent=filmMode?videos.length+" originales con sus nombres de cámara y los tramos que recorre cada uno.":"Fotografías y fotogramas de las "+rooms.length+" estancias, con sus fuentes y propuestas publicadas.";
    const grid=el("div",null,"grid");
    if(filmMode){for(const video of videos)grid.append(summaryCard(video.name,"IMG_"+video.number+" · "+timestamp(Math.floor(video.duration))+" · "+video.chapters.length+" tramos",inVideo(video)[0].angle,"IMG_"+video.number));}
    else for(const r of rooms){
      const missing=r.angles.filter(a=>!a.proposal).length;
      grid.append(summaryCard(r.name,r.level+" · "+r.angles.length+" vistas · "+missing+" sin propuesta de reforma",r.angles.find(a=>a.visitCover)??r.angles[0],r.id));
    }
    $("content").append(grid);
  }
  $("choose").onchange=()=>{location.hash=$("choose").value;};
  $("status").onchange=render;
  window.addEventListener("hashchange",()=>{$("status").value="all";render();window.scrollTo(0,0);});
  render();
})();
