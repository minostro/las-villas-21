"use strict";
(() => {
  const {formats,dual,planeList}=HouseRender;
  const rooms=window.houseRooms;
  const $=id=>document.getElementById(id);
  const selector="../kitchen/selector/",root="../../../",storageKey="villa21.room-studies.v1";
  const objects=Object.fromEntries(rooms.map(r=>[r.id,r]));
  const names={"2B":"Arcilla clara",T2:"Marfil","10B":"Crema","9A":"Ocre","7A":"Arcilla rojiza","6B":"Castaño","1A":"Arena","8B":"Terracota",T3:"Gris cálido","3B":"Tierra oscura",T1:"Carbón"};
  const copy=value=>JSON.parse(JSON.stringify(value));
  let saved={};
  try {saved=JSON.parse(localStorage.getItem(storageKey))||{};}catch{}
  let room,viewIndex=0,settings,pinned,original=false,version=0,blobURL,zoomTarget;
  const roomState=saved.rooms&&typeof saved.rooms==="object"?saved.rooms:{};
  const openFormats={floor:false,wall:false};
  const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
  function button(label,callback,pressed) {
    const b=node("button",label);b.type="button";b.addEventListener("click",callback);
    if(pressed!==undefined)b.setAttribute("aria-pressed",String(pressed));return b;
  }
  function checkbox(title,checked,change) {
    const label=node("label",null,"check"),input=node("input");input.type="checkbox";input.checked=checked;
    input.addEventListener("change",()=>change(input.checked));label.append(input,document.createTextNode(title));return label;
  }
  function validShape(value,fallback) {return formats.has(value)?value:fallback;}
  function normalizeSurface(surface,def) {
    const shape=validShape(surface?.shape,def.shape),form=formats.get(shape);
    const choose=(choice,fallback)=>[choice,choice?.replace(/F$/,""),fallback,"1A","T2",...form.colors].find(code=>form.colors.includes(code));
    const requestedColor=surface?.preferredColor??surface?.color??def.color;
    const preferredColor=HouseRender.colors.includes(requestedColor)?requestedColor:def.color;
    const color=choose(preferredColor,def.color);
    const requestedSecond=surface&&Object.hasOwn(surface,"preferredSecond")?surface.preferredSecond:surface?surface.second:def.second;
    const preferredSecond=HouseRender.colors.includes(requestedSecond)?requestedSecond:null;
    let second=preferredSecond&&dual.has(form.ref)?choose(preferredSecond,form.colors.find(c=>c!==color)):null;
    if(second===color)second=form.colors.find(c=>c!==color)??null;
    return {shape,color,second,preferredColor,preferredSecond,active:typeof surface?.active==="boolean"?surface.active:def.active,
      bond:form.group==="Rectangulares"&&["horizontal","vertical","trabada"].includes(surface?.bond??def.bond)?(surface?.bond??def.bond):"vertical"};
  }
  function normalize(r,value) {
    const floor=normalizeSurface(value?.floor,{shape:validShape(r.defaultShape,"cuadrado"),color:r.defaultColor??"1A",second:r.defaultSecond,active:true,bond:r.defaultBond??"vertical"});
    const wall=normalizeSurface(value?.wall,{shape:validShape(r.defaultWallShape,"ta030"),color:r.defaultWallColor??"1A",active:r.wallDefault??true,bond:r.defaultWallBond??"vertical"});
    const toggles=Object.fromEntries((r.toggles??[]).map(t=>[t.id,typeof value?.toggles?.[t.id]==="boolean"?value.toggles[t.id]:t.default]));
    const state={floor,wall,toggles};
    if(r.layouts){
      const initial=value==null?(r.initialLayout??r.defaultLayout):r.defaultLayout;
      state.layout=Object.hasOwn(r.layouts,value?.layout)?value.layout:initial;
      state.sitePhoto=value?.sitePhoto??(value!=null&&!Object.hasOwn(value,"layout"));
    }
    return state;
  }
  function remember() {
    roomState[room.id]={settings,viewIndex,pinned,original};
    try{localStorage.setItem(storageKey,JSON.stringify({current:room.id,rooms:roomState}));}catch{}
  }
  function setRoom(id) {
    room=objects[id]??rooms[0];if(!room)return;
    const prev=roomState[room.id];settings=normalize(room,prev?.settings);
    pinned=prev?.pinned?{settings:normalize(room,prev.pinned.settings),original:!!prev.pinned.original}:null;
    original=!!prev?.original;viewIndex=Number.isInteger(prev?.viewIndex)&&room.views[prev.viewIndex]?prev.viewIndex:0;
    const url=new URL(location.href), layout=url.searchParams.get("mesa");
    if(room.layouts&&Object.hasOwn(room.layouts,layout)){
      settings.layout=layout;settings.sitePhoto=false;settings.toggles[room.furnitureToggle]=true;original=false;
      if(room.views[viewIndex].originalLabel)viewIndex=0;
      url.searchParams.delete("mesa");history.replaceState(null,"",url);
    }
    if(url.searchParams.has("vista")){
      const target=url.searchParams.get("vista");
      const requested=room.views.findIndex(v=>(v.id??v.image.split("/").pop().replace(/\.[^.]+$/,""))===target);
      if(requested>=0){
        viewIndex=requested;original=false;
        if(room.views[requested].visitFrame)settings.sitePhoto=url.searchParams.get("base")==="visita";
      }
      url.searchParams.delete("base");
      url.searchParams.delete("vista");history.replaceState(null,"",url);
    }
    openFormats.floor=openFormats.wall=false;
    $("room").value=room.id;$("level").textContent=room.level;$("title").textContent=room.name;$("brief").textContent=room.brief;
    $("plan-wrap").hidden=!room.planBox;
    const study=$("room-study");
    study.replaceChildren();study.hidden=!(room.layoutStudy||room.id==="salon");
    if(room.layoutStudy){
      const link=node("a",room.layoutStudy.label,"layout-study");link.href=room.layoutStudy.href;
      const thumb=node("img");thumb.src=room.layoutStudy.thumbnail;thumb.alt="";link.prepend(thumb);study.append(link);
      if(room.layoutStudy.angles){
        const angles=node("a","Todos los ángulos del porche");angles.href=room.layoutStudy.angles;study.append(angles);
      }
    }else if(room.id==="salon")study.append(sourceLink("Explorar el salón en 360° con y sin pufs ↗","../living-room/index.html"));
    $("angle-index").href="../../../site/angle-index/index.html#"+room.id;
    document.title=room.name+" · Villa 21";
    history.replaceState(null,"","#"+encodeURIComponent(room.id));refresh();if($("sources").open)drawPlan();
  }
  function change(action) {action();original=false;refresh();}
  function selectSurface(type,patch) {
    const last=settings[type],next={...last,...patch};
    if(Object.hasOwn(patch,"color"))next.preferredColor=patch.color;
    if(Object.hasOwn(patch,"second"))next.preferredSecond=patch.second;
    settings[type]=normalizeSurface(next,last);original=false;refresh();
  }
  function renderSurface(type,visible) {
    const section=$(type);section.replaceChildren();section.hidden=!visible;if(!visible)return;
    const state=settings[type],fmt=formats.get(state.shape),label=type==="floor"?"Suelo":room.wallLabel??"Pared";
    section.append(node("h2",label));
    if(!planeList(room.views[viewIndex],type).length)
      section.append(node("p","Esta superficie se aprecia desde otro ángulo.","tip"));
    if(type==="floor"||room.toggleWall) {
      const title=type==="floor"?"Probar suelo TERRA":room.wallToggleLabel??"Mostrar el revestimiento";
      section.append(checkbox(title,state.active,v=>selectSurface(type,{active:v})));
      if(!state.active)return;
    }
    const picker=node("details",null,"picker");picker.open=openFormats[type];
    picker.addEventListener("toggle",()=>{if(picker.isConnected)openFormats[type]=picker.open;});
    const summary=node("summary"),icon=node("img");icon.src=selector+"formas/"+fmt.ref+".svg";icon.alt="";
    summary.append(icon,document.createTextNode(fmt.name+" · "+fmt.size+" · "+fmt.ref));picker.append(summary);
    const options=node("div",null,"format-list");options.setAttribute("aria-label","Formas TERRA de "+label.toLowerCase());
    for(const f of formats.values()){
      const b=button("",()=>{openFormats[type]=false;selectSurface(type,{shape:f.id});},f.id===fmt.id);
      b.dataset.shape=f.id;b.title=b.ariaLabel=f.name+" · "+f.size+" · "+f.ref;
      const icon=node("img");icon.src=selector+"formas/"+f.ref+".svg";icon.alt="";b.append(icon,document.createTextNode(f.ref));options.append(b);
    }
    picker.append(options);section.append(picker);
    if(state.preferredColor!==state.color)section.append(node("p",state.preferredColor+" sin ficha en "+fmt.ref+" · se muestra "+state.color+".","tip"));
    if(fmt.group==="Rectangulares"||dual.has(fmt.ref)){
      const seg=node("div",null,"segments");section.append(node("h3",fmt.group==="Rectangulares"?"Colocación":"Patrón"),seg);
      if(fmt.group==="Rectangulares") for(const [id,title] of [["vertical","Longitudinal"],["horizontal","Transversal"],["trabada","A matajunta"]])
        seg.append(button(title,()=>selectSurface(type,{bond:id}),state.bond===id));
      else {
        seg.append(button("Unicolor",()=>selectSurface(type,{second:null}),!state.second));
        seg.append(button(fmt.group==="Cuadrados"?"Damero":"Dos colores",()=>selectSurface(type,{second:state.second??fmt.colors.find(c=>c!==state.color)}),!!state.second));
      }
    }
    for(const [key,title] of state.second?[["color","Baldosa A"],["second","Baldosa B"]]:[["color","Color"]]){
      section.append(node("h3",title+" · "+state[key]));const chips=node("div",null,"chips");
      for(const color of fmt.colors){
        const b=button("",()=>selectSurface(type,{[key]:color}),state[key]===color);b.className="chip";
        if(state.second&&color===state[key==="second"?"color":"second"])b.disabled=true;
        b.title=b.ariaLabel=color+" · "+(names[color]??"Flow");b.dataset.color=color;
        const im=node("img");im.src=selector+"muestras/"+color+".webp";im.alt="";b.append(im,document.createTextNode(color));chips.append(b);
      }
      section.append(chips);
    }
    const link=node("a","Ficha TERRA "+fmt.ref+" · "+state.color+" ↗","source-link");link.href="https://terra-tiles.com/es/"+fmt.ref.toLowerCase()+"-"+state.color.toLowerCase();link.target="_blank";link.rel="noreferrer";section.append(link);
    if(fmt.ref==="TA023")section.append(node("p","El despiece pentagonal es orientativo.","tip"));
  }
  function titleFor(s,type){
    const material=s[type],form=formats.get(material.shape);
    return form.ref+" "+material.color+(material.second?" / "+material.second:"");
  }
  function caption(s,photo,view) {
    if(photo)return view.originalLabel??"Foto original";
    const items=[];
    if(planeList(view,"floor").length)items.push(s.floor.active?"Suelo "+titleFor(s,"floor"):"Suelo actual");
    if(planeList(view,"wall").length&&s.wall.active)items.push((room.wallLabel??"Pared")+" "+titleFor(s,"wall"));
    if(room.layouts && s.toggles[room.furnitureToggle])items.push(room.layouts[s.layout]);
    if(view.layouts){
      const cover=view.layouts[s.toggles[room.furnitureToggle]?s.layout:"vacio"];
      items.push(HouseRender.usesSitePhoto(room,view,s)?"Base de la visita":cover.photographic?"Estudio fotográfico":"Modelo a escala");
    }else items.push("Propuesta sobre la foto de origen");
    for(const t of room.toggles??[])if(t.id!==room.furnitureToggle||!s.toggles[t.id])items.push(t.name+" "+(s.toggles[t.id]?"✓":"—"));
    return items.join(" · ");
  }
  function preset(patch) {
    if(room.layouts){
      return normalize(room,{...settings,layout:patch.layout??room.defaultLayout,
        sitePhoto:false,toggles:{...settings.toggles,[room.furnitureToggle]:true}});
    }
    const base=normalize(room);
    function surface(key) {
      const spec=patch[key]??{},value={...base[key],...spec};
      if(Object.hasOwn(spec,"color"))value.preferredColor=spec.color;
      if(Object.hasOwn(spec,"second"))value.preferredSecond=spec.second;
      return value;
    }
    return normalize(room,{floor:surface("floor"),wall:surface("wall"),
      toggles:{...base.toggles,...patch.toggles}});
  }
  function renderTools(view) {
    $("proposals").replaceChildren(...room.proposals.map(([title,patch])=>{
      const choice=preset(patch);
      return button(title,()=>change(()=>{settings=choice;}),!original&&JSON.stringify(choice)===JSON.stringify(settings));
    }));
    $("views").replaceChildren(...room.views.map((v,i)=>button(v.name,()=>{viewIndex=i;refresh();},viewIndex===i)));
    $("objects").replaceChildren();$("objects").hidden=!(room.toggles?.length);
    if(room.toggles?.length) {
      $("objects").append(node("h2","Elementos"));
      for(const t of room.toggles)$("objects").append(checkbox(t.name,settings.toggles[t.id],v=>change(()=>settings.toggles[t.id]=v)));
      if(view.layouts&&view.off?.[room.furnitureToggle]&&(settings.layout===room.defaultLayout||!settings.toggles[room.furnitureToggle])){
        $("objects").append(checkbox("Probar el suelo en la foto real",settings.sitePhoto,v=>change(()=>settings.sitePhoto=v)));
      }
    }
    for(const type of ["floor","wall"])renderSurface(type,room.views.some(v=>planeList(v,type).length));
    $("pin").textContent=pinned?"Cerrar comparación":"Fijar y comparar";$("pin").setAttribute("aria-expanded",String(!!pinned));
    $("original").textContent=original?"Ver propuesta":view.originalLabel==="Plano original"?"Ver plano original":"Ver foto original";$("original").setAttribute("aria-pressed",String(original));
    $("reference").hidden=!pinned;$("pictures").classList.toggle("compare",!!pinned);
    $("caption").textContent=(pinned?"B · ":"")+caption(settings,original,view);
    if(pinned)$("reference").querySelector("figcaption").textContent="A · "+caption(pinned.settings,pinned.original,view);
  }
  function provenance(view) {
    $("scale").textContent=room.scale;
    const plan=view.originalLabel==="Plano original",sourceImage=HouseRender.originalImage(room,view,settings);
    const src=root+sourceImage;
    $("source-title").textContent=plan?"Plano de origen":"Foto de origen";
    $("source-action").textContent=plan?"Ampliar el dibujo original ↗":"Ampliar la foto original ↗";
    $("source-link").href=src;
    const preview=$("source-preview");
    preview.hidden=plan;
    if(!plan&&preview.getAttribute("src")!==src)preview.src=src;
    const credit=sourceImage===view.visitFrame?view.visitSource:view.source;
    $("credit").textContent=[credit,view.note].filter(Boolean).join(" ");
    for(const [label,path] of view.references??[])$("credit").append(" · ",sourceLink(label,root+path));
    $("fit-study").hidden=room.id!=="salon";
    $("fit-plan").hidden=plan||!room.views.some(v=>v.originalLabel==="Plano original");
    const fitNote=settings.toggles[room.furnitureToggle]&&room.layoutNotes?.[settings.layout];
    $("fit-note").hidden=!fitNote;
    $("fit-note").textContent=fitNote||"";
    const box=$("inspiration");if(box.dataset.room===room.id)return;
    box.dataset.room=room.id;box.replaceChildren();
    const pages=room.pages??[];$("design-reference").hidden=!pages.length;if(!pages.length)return;
    const pdf=root+"design/dossiers/villa-21-current.pdf#page=";
    const p=node("p");p.append("Inspiración del dossier · ");
    pages.forEach((v,i)=>{if(i)p.append(" · ");p.append(sourceLink("Pág. "+v,pdf+v));});box.append(p);
    if(room.inspiration){
      const page=Number(room.inspiration.match(/page-(\d+)/)?.[1])||pages[0];
      const a=sourceLink("",pdf+page),im=node("img");im.loading="lazy";im.src=root+room.inspiration;im.alt="Referencia de diseño del dossier para "+room.name;a.append(im);box.append(a);
    }
  }
  function sourceLink(text,href){const a=node("a",text);a.href=href;a.target="_blank";a.rel="noreferrer";return a;}
  async function drawPlan(){
    const region=room.planBox,roomId=room.id;
    if(!region)return;
    const img=new Image();img.src=root+"plans/dimensioned-floor-plans.jpg";await img.decode();
    if(room.id!==roomId)return;
    const c=$("plan"),ctx=c.getContext("2d");const [left,top,right,bottom]=region;
    // Plan boxes are measured on the 1350 × 983 reference preview.
    const inset=50,x=Math.max(0,left-inset),y=Math.max(0,top-inset),w=Math.min(1350,right+inset)-x,h=Math.min(983,bottom+inset)-y;
    const sx=img.width/1350,sy=img.height/983;
    c.width=Math.floor(w*sx);c.height=Math.floor(h*sy);
    ctx.drawImage(img,x*sx,y*sy,c.width,c.height,0,0,c.width,c.height);
    ctx.strokeStyle="#a44d31";ctx.fillStyle="#a44d311a";ctx.lineWidth=3;
    ctx.fillRect((left-x)*sx,(top-y)*sy,(right-left)*sx,(bottom-top)*sy);ctx.strokeRect((left-x)*sx,(top-y)*sy,(right-left)*sx,(bottom-top)*sy);
  }
  function refresh() {
    const ticket=++version,view=room.views[viewIndex];
    renderTools(view);provenance(view);remember();
    $("error").hidden=true;$("pictures").setAttribute("aria-busy","true");$("download").removeAttribute("href");
    if(blobURL){URL.revokeObjectURL(blobURL);blobURL=null;}
    for(const b of document.querySelectorAll(".expand"))b.disabled=true;
    async function draw(id,state,photo) {
      const out=await HouseRender.render(room,view,state,photo);if(ticket!==version)return;
      const c=$(id);c.width=out.width;c.height=out.height;c.style.maxWidth=out.width+"px";c.getContext("2d").drawImage(out,0,0);
      c.setAttribute("aria-label",room.name+" · "+view.name+" · "+caption(state,photo,view));out.width=out.height=1;
      if(id==="current"){
        const blob=await new Promise(resolve=>c.toBlob(resolve,"image/jpeg",.98));
        if(ticket!==version)return;
        if(!blob)throw Error("La imagen no se pudo exportar.");
        blobURL=URL.createObjectURL(blob);$("download").href=blobURL;
        const tags=photo?["original"]:[...["floor","wall"].filter(key=>planeList(view,key).length&&state[key].active).map(key=>titleFor(state,key).replaceAll(" / ","-").replaceAll(" ","-")+"-"+state[key].bond),
          ...(state.layout && state.toggles[room.furnitureToggle]?[state.layout]:[]),
          ...(room.toggles??[]).map(t=>(state.toggles[t.id]?"con-":"sin-")+t.id)];
        $("download").download=["Villa21",room.id,viewIndex+1,...tags].join("-")+".jpg";
      }
    }
    const list=[draw("current",copy(settings),original)];if(pinned)list.push(draw("pinned",copy(pinned.settings),pinned.original));
    Promise.all(list).then(()=>{
      if(ticket!==version)return;
      $("pictures").removeAttribute("aria-busy");$("status").textContent=$("current").getAttribute("aria-label");
      for(const b of document.querySelectorAll(".expand"))b.disabled=false;
    },error=>{
      if(ticket!==version)return;
      $("pictures").removeAttribute("aria-busy");$("error").hidden=false;
      $("error").textContent="No se pudo cargar esta vista. "+error.message;
      console.error(error);
    });
  }
  for(const level of [...new Set(rooms.map(r=>r.level))]){
    const group=node("optgroup");group.label=level;
    for(const r of rooms.filter(r=>r.level===level)){const option=node("option",r.name);option.value=r.id;group.append(option);}
    $("room").append(group);
  }
  $("room").onchange=()=>{
    if ($("room").value==="salon") location.assign("../living-room/index.html");
    else setRoom($("room").value);
  };
  $("pin").onclick=()=>{pinned=pinned?null:{settings:copy(settings),original};refresh();};
  $("original").onclick=()=>{original=!original;refresh();};
  $("fit-plan").onclick=()=>{
    viewIndex=room.views.findIndex(v=>v.originalLabel==="Plano original");
    original=false;refresh();
    $("views").querySelector('[aria-pressed="true"]').focus();
  };
  $("reset").onclick=()=>{settings=normalize(room);original=false;refresh();};
  $("sources").ontoggle=()=>{if($("sources").open)drawPlan();};
  for(const btn of document.querySelectorAll(".expand"))btn.onclick=()=>{
    zoomTarget=btn.dataset.target;const src=$(zoomTarget),dst=$("large");dst.width=src.width;dst.height=src.height;dst.getContext("2d").drawImage(src,0,0);
    $("zoom-title").textContent=room.name+" · "+room.views[viewIndex].name;$("zoom").classList.remove("natural");$("zoom-size").setAttribute("aria-pressed","false");$("zoom").showModal();
  };
  $("zoom-size").onclick=()=>{const v=$("zoom").classList.toggle("natural");$("zoom-size").setAttribute("aria-pressed",String(v));};
  $("zoom-close").onclick=()=>$("zoom").close();$("zoom").onclose=()=>{$("large").width=$("large").height=1;};
  window.addEventListener("hashchange",()=>{if(objects[location.hash.slice(1)])setRoom(location.hash.slice(1));});
  if(rooms.length)setRoom(objects[location.hash.slice(1)]?location.hash.slice(1):saved.current);
})();
