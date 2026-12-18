"use strict";
(() => {
  const {formats,planeList}=HouseRender;
  const rooms=window.houseRooms;
  const $=id=>document.getElementById(id);
  const storageKey="villa21.room-studies.v1";
  const objects=Object.fromEntries(rooms.map(r=>[r.id,r]));
  const copy=value=>JSON.parse(JSON.stringify(value));
  function readSaved(key) {
    try {return JSON.parse(localStorage.getItem(key));}catch{return null;}
  }
  const saved=readSaved(storageKey)??{};
  const downloads=new Map();
  let room,viewIndex=0,settings,pinned,original=false,version=0,zoomTarget,showPinned=false,sphere=false;
  let zoomPaint;
  let modelMode="",modelCamera=0,comparisonView=null,expandVisit=false;
  const survey=id=>window.FloorSurvey.rooms[id];
  let salonLayout;
  function roomSettings(id) {
    if(id==="cocina"){
      const k=KitchenFinishes, choice=k.restored(readSaved(k.storageKey)?.selection)??k.initial;
      const floor=TerraPicker.normalize(null,{shape:choice.floorShape,active:true,
        color:k.isChecker(choice)?k.firstColor(choice):k.singleColor(choice),second:k.isChecker(choice)?k.secondColor(choice):null});
      const wall=TerraPicker.normalize(null,{shape:choice.wallShape,color:k.wallColor(choice),bond:k.wallBond(choice),active:choice.wallTiled!==false});
      return {...choice,floor,wall,toggles:{},roomPaint:{
        walls:choice.walls??"linen-white",ceiling:choice.ceiling??"neutral-white"
      }};
    }
    if(id==="salon"){
      const native=readSaved(objects.salon.modelKey);
      const surface=room?.id===id?settings:native;
      return {floor:TerraPicker.normalize(surface?.floor,{shape:"hexagono",color:"2B",active:true}),
        paint:surface?.paint??{ceiling:"neutral-white",walls:"neutral-white"},
        ...(salonLayout??{cinema:window.salonFireplace.selection(native?.cinema),toggles:{pufs:native?.toggles?.pufs??true}})};
    }
    if(room?.id===id)return settings;
    const record=readSaved(storageKey+"."+id)??roomState[id];
    return objects[id]?normalize(objects[id],record?.settings):null;
  }
  const roomState=saved.rooms&&typeof saved.rooms==="object"?saved.rooms:{};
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
  function normalize(r,value) {
    const floor=TerraPicker.normalize(value?.floor,{shape:validShape(r.defaultShape,"cuadrado"),color:r.defaultColor??"1A",second:r.defaultSecond,active:true,bond:r.defaultBond??"vertical"});
    const wall=TerraPicker.normalize(value?.wall,{shape:validShape(r.defaultWallShape,"ta030"),color:r.defaultWallColor??"1A",active:r.wallDefault??true,bond:r.defaultWallBond??"vertical"});
    const toggles=Object.fromEntries((r.toggles??[]).map(t=>[t.id,typeof value?.toggles?.[t.id]==="boolean"?value.toggles[t.id]:t.default]));
    const state={floor,wall,toggles};
    if(r.treadWoods){
      state.stairWood=Object.hasOwn(r.treadWoods,value?.stairWood)?value.stairWood:null;
      state.riserPaint=RoomPaint.tones.has(value?.riserPaint)?value.riserPaint:null;
      state.balusterColor=RoomPaint.balusterTones.has(value?.balusterColor)?value.balusterColor:"matte-black";
      if(!Object.hasOwn(value??{},"riserPaint")){
        if(value?.whiteRisers===true)state.riserPaint="neutral-white";
        if(value?.whiteRisers===false && state.stairWood)state.riserPaint="linen-white";
      }
    }
    if(r.defaultPaint){
      state.paint=Object.fromEntries(Object.entries(r.defaultPaint).map(([surface,fallback])=>
        [surface,RoomPaint.tones.has(value?.paint?.[surface])?value.paint[surface]:fallback]));
    }
    if(r.paintReplacesTile)state.paintedCladding=!wall.active && value?.paintedCladding===true;
    if(r.layouts){
      const initial=value==null?(r.initialLayout??r.defaultLayout):r.defaultLayout;
      state.layout=Object.hasOwn(r.layouts,value?.layout)?value.layout:initial;
      state.sitePhoto=value?.sitePhoto??(value!=null&&!Object.hasOwn(value,"layout"));
    }
    return state;
  }
  function remember() {
    // A floor is a destination, not a preference for the room used to open it.
    const previous=readSaved(storageKey+"."+room.id)??roomState[room.id];
    const level=modelMode==="level";
    roomState[room.id]={settings,viewIndex,pinned,
      sphere:level?(previous?.sphere??(room.id==="porche")):sphere,
      modelMode:level?previous?.modelMode:modelMode,modelCamera,hasWallChoice:true};
    // Independent keys keep a tab editing one room from overwriting another.
    try{
      localStorage.setItem(storageKey+"."+room.id,JSON.stringify(roomState[room.id]));
      localStorage.setItem(storageKey+".current",JSON.stringify(room.id));
      if(room.id==="salon"){
        const key=room.modelKey;
        localStorage.setItem(key,JSON.stringify({...readSaved(key),...salonLayout,paint:settings.paint,
          floor:settings.floor,photoToggles:settings.toggles}));
      }
    }catch{}
  }
  function setRoom(id,requestedMode) {
    room=objects[id]??rooms[0];if(!room)return;
    expandVisit=false;
    const prev=readSaved(storageKey+"."+room.id)??roomState[room.id];
    // Before optional wainscots were added, older room records saved a default
    // wall.active=true even where no wall controls or ceramic surfaces existed.
    if(prev && !prev.hasWallChoice && room.wallDefault===false){
      for(const choice of [prev.settings,prev.pinned?.settings]){
        if(choice?.wall)choice.wall.active=false;
      }
    }
    settings=normalize(room,prev?.settings);
    if(room.id==="salon"){
      salonLayout=null;
      const native=readSaved(room.modelKey);
      if(native)settings=normalize(room,{...settings,paint:native.paint??settings.paint,
        floor:native.floor??settings.floor,toggles:native.photoToggles??settings.toggles});
    }
    pinned=prev?.pinned?{settings:normalize(room,prev.pinned.settings),original:!!prev.pinned.original}:null;
    if(pinned?.settings.stairWood && !Object.hasOwn(prev.pinned.settings,"riserPaint") && !Object.hasOwn(prev.pinned.settings,"whiteRisers"))pinned.settings.riserPaint="linen-white";
    original=false;showPinned=false;viewIndex=Number.isInteger(prev?.viewIndex)&&room.views[prev.viewIndex]?prev.viewIndex:room.openingView??0;
    const url=new URL(location.href), layout=url.searchParams.get("mesa");
    const wood=url.searchParams.get("madera");
    if(room.treadWoods && Object.hasOwn(room.treadWoods,wood)){
      settings.stairWood=wood;
      url.searchParams.delete("madera");
    }
    const requestedRiser=url.searchParams.get("tabica");
    if(room.treadWoods && (requestedRiser==="blanco-puro" || RoomPaint.tones.has(requestedRiser))){
      settings.riserPaint=requestedRiser==="blanco-puro"?"neutral-white":requestedRiser;
      url.searchParams.delete("tabica");
    }
    if(room.layouts&&Object.hasOwn(room.layouts,layout)){
      settings.layout=layout;settings.sitePhoto=false;settings.toggles[room.furnitureToggle]=true;original=false;
      if(room.views[viewIndex].originalLabel)viewIndex=0;
      url.searchParams.delete("mesa");history.replaceState(null,"",url);
    }
    const garden=room.id==="porche" && url.searchParams.get("jardin")==="baldosas";
    if(garden){
      settings.toggles.sueloContinuo=true;
      settings.floor.active=true;
      HousePorch360.faceGarden();
      url.searchParams.delete("jardin");
    }
    sphere=room.id==="porche" && (garden || (prev?.sphere??true)) && !url.searchParams.has("vista") && !layout;
    const previousMode=prev?.modelMode==="level"?undefined:prev?.modelMode;
    const defaultMode=["porche","salon"].includes(room.id)?"":"room";
    modelMode=survey(room.id)&&!garden?(previousMode??defaultMode):"";
    if(url.searchParams.get("modelo")==="sala")modelMode="room";
    if(url.searchParams.get("modelo")==="planta")modelMode="level";
    if(requestedMode!==undefined)modelMode=requestedMode;
    if(layout || url.searchParams.has("vista"))modelMode="";
    if(room.id==="salon" && modelMode){
      if(modelMode==="room"){location.assign("../living-room/index.html");return;}
      url.searchParams.delete("modelo");history.replaceState(null,"",url);
      setRoom("vestibulo","level");return;
    }
    if(modelMode)sphere=false;
    modelCamera=survey(room.id)?.cameras[prev?.modelCamera]?prev.modelCamera:0;
    url.searchParams.delete("modelo");
    if(url.searchParams.has("vista")){
      const target=url.searchParams.get("vista");
      const camera=survey(room.id)?.cameras.findIndex(c=>c.id===target)??-1;
      if(camera>=0){modelCamera=camera;modelMode="room";sphere=false;}
      const requested=room.views.findIndex(v=>(v.id??v.image.split("/").pop().replace(/\.[^.]+$/,""))===target);
      if(requested>=0){
        viewIndex=requested;original=false;
        if(room.views[requested].visitFrame)settings.sitePhoto=url.searchParams.get("base")==="visita";
      }
      url.searchParams.delete("base");
      url.searchParams.delete("vista");history.replaceState(null,"",url);
    }
    for (const picker of document.querySelectorAll(".terra-surface .picker")) picker.open = false;
    const details=visitCatalog.rooms.find(r=>r.id===room.id)?.angles.filter(a=>a.detailLabel)??[];
    $("visit-details").replaceChildren(...details.map(angle=>{
      const control=node("button",angle.detailLabel);control.type="button";
      control.onclick=()=>HouseGallery.openAngle(angle,true);
      return control;
    }));
    $("room").value=room.id;
    const visit=url.searchParams.get("seccion")==="visita";
    if(visit)url.searchParams.delete("seccion");
    url.hash=room.id; history.replaceState(null,"",url);refresh();
    const token=url.searchParams.get("foto");
    if(token){
      const angle=visitCatalog.rooms.find(r=>r.id===room.id)?.angles.find(a=>a.image.split("/").pop().replace(/\.[^.]+$/,"")===token);
      if(angle)HouseGallery.openAngle(angle);
    }
    if(visit)requestAnimationFrame(()=>VillaNav.jump($("room-gallery")));
    $("salon-link").hidden=room.id!=="salon";
    $("studio-link").hidden=!["invitados","flexible"].includes(room.id);
    $("studio-link").href="../studio/index.html"+(room.id==="flexible"?"?room=flexible":"");
  }
  function change(action) {action();original=false;showPinned=false;refresh();}
  function setPhoto(index) {
    viewIndex=index;sphere=false;modelMode="";showPinned=false;
  }
  function objectVisible(view,id) {
    return HouseRender.objectVisible(room,view,id);
  }
  function alternateCamera(matches) {
    if(modelMode || sphere || matches(room.views[viewIndex])) return -1;
    return room.views.findIndex(matches);
  }
  function cameraHint(container,index) {
    if(index<0)return;
    const hint=button("Ver en «"+room.views[index].name+"»",()=>{
      setPhoto(index);original=false;refresh();
    });
    hint.className="camera-hint";container.append(hint);
  }
  function renderSurface(type, visible) {
    const section = $(type);
    section.hidden = !visible;
    if (!visible) { section.replaceChildren(); return; }
    const floor = type === "floor";
    const alternate=alternateCamera(v=>planeList(HouseRender.surfaceView(room,v,settings),type).length>0);
    TerraPicker.render(section, settings[type], {
      label: floor ? "Suelo" : room.wallLabel ?? "Pared",
      toggle: floor ? "Probar suelo TERRA" : room.toggleWall && (room.wallToggleLabel ?? "Mostrar el revestimiento"),
      note: !modelMode && !sphere && !planeList(HouseRender.surfaceView(room,room.views[viewIndex],settings),type).length && "Esta superficie se aprecia desde otro ángulo.",
      onChange: patch => change(() => {
        if(alternate>=0)setPhoto(alternate);
        settings[type]=TerraPicker.change(settings[type],patch);
        if(floor && !settings.floor.active && settings.toggles.sueloContinuo)settings.toggles.sueloContinuo=false;
        if(type==="wall" && room.paintReplacesTile)settings.paintedCladding=false;
      })
    });
    cameraHint(section,alternate);
  }
  function titleFor(s,type){
    const material=s[type],form=formats.get(material.shape);
    return form.ref+" "+material.color+(material.second?" / "+material.second:"");
  }
  function caption(s,photo,view) {
    const angle=room.photographicTour && visitAngle(view.image);
    if(photo)return view.originalLabel??(angle?"Foto original · "+HouseGallery.sourceLabel(angle):"Foto original");
    const items=[];
    if(s.stairWood)items.push("Huellas de "+s.stairWood+" mate · zanca blanca · canto a ras");
    const source=HouseRender.surfaceView(room,view,s);
    if(planeList(source,"floor").length)items.push(s.floor.active?"Suelo "+titleFor(s,"floor"):"Suelo actual");
    const riser=HouseRender.riserTone(s);
    if(riser)items.push("Tabicas · "+riser.name);
    else if(planeList(source,"wall").length&&s.wall.active)items.push((room.wallLabel??"Pared")+" "+titleFor(s,"wall"));
    if(s.paint){
      if(source.paint?.walls || (s.paintedCladding && planeList(source,"wall").length))items.push("Paredes · "+RoomPaint.tones.get(s.paint.walls).name);
      if(source.paint?.ceiling && s.paint.ceiling)items.push("Techo · "+RoomPaint.tones.get(s.paint.ceiling).name);
    }
    if(view.layouts){
      const cover=view.layouts[s.toggles[room.furnitureToggle]?s.layout:"vacio"];
      items.push(HouseRender.usesSitePhoto(room,view,s)?"Base de la visita":cover.photographic?"Estudio fotográfico":"Modelo a escala");
    }else if(s.stairWood)items.push("Estudio a partir de la visita");
    else items.push(angle?"Foto de la visita · "+HouseGallery.sourceLabel(angle):"Propuesta sobre la foto de origen");
    const layout=HouseRender.layoutDescription(room,s,view);
    if(layout)items.push(layout);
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
    return normalize(room,{paint:settings.paint,balusterColor:settings.balusterColor,floor:surface("floor"),wall:surface("wall"),
      toggles:{...base.toggles,...patch.toggles}});
  }
  function setModel(mode,index) {
    if(room.photographicTour){
      if(mode==="" && modelMode==="room"){
        const image=(original?comparisonView:modelReference())?.image;
        const match=room.views.findIndex(v=>v.image===image);
        if(match>=0)viewIndex=match;
      }else if(mode==="room" && !modelMode && index===undefined){
        const match=survey(room.id).cameras.findIndex(c=>c.image===room.views[viewIndex].image);
        if(match>=0)index=match;
      }
    }
    modelMode=mode;modelCamera=index??modelCamera;sphere=false;original=false;showPinned=false;refresh();
  }
  function visitAngle(image){
    return visitCatalog.rooms.find(r=>r.id===room.id)?.angles.find(a=>a.image===image);
  }
  function tourCaption(event){
    if(!room.photographicTour || modelMode!=="room" || original)return;
    const coverage=event?.detail?event.detail.photo:HouseFloor3D.photoCoverage?.();
    const camera=survey(room.id).cameras[modelCamera];
    const angle=coverage?.atCenter && visitAngle(coverage.image);
    const label=coverage?.kind==="surface"?[coverage.label,...coverage.sources].join(" · ")
      :coverage?.atCenter?"Foto de la visita con tus acabados · "+(angle?HouseGallery.sourceLabel(angle):camera.source)
      :"Reconstrucción 3D";
    const text=label+" · "+camera.name;
    if($("caption").textContent!==text)$("caption").textContent=text;
  }
  function cameraButton(view,select,pressed){
    const control=button(view.name,select,pressed);
    if(room.photographicTour){
      const miniature=node("img");
      miniature.alt="";miniature.src="../../../"+view.image;
      control.dataset.photo=view.image;control.prepend(miniature);
    }
    return control;
  }
  function modelReference() {
    const record=survey(room.id);
    const coverage=room.photographicTour && modelMode==="room" && HouseFloor3D.photoCoverage?.();
    if(coverage?.kind==="surface")return {name:coverage.label,image:coverage.original,
      originalLabel:["Fuente de la visita",coverage.label,...coverage.sources].join(" · ")};
    if(coverage?.atCenter){
      const camera=record.cameras[modelCamera],angle=visitAngle(coverage.image);
      return {name:camera.name,image:coverage.image,originalLabel:["Foto original",camera.name,
        angle?HouseGallery.sourceLabel(angle):camera.source].filter(Boolean).join(" · ")};
    }
    const heading=HouseFloor3D.heading();
    const selected=record.cameras[modelCamera];
    const origin=FloorSurvey.position(selected.positionRoom??room.id,selected.at);
    const catalog=visitCatalog.rooms.find(r=>r.id===room.id);
    let best,score=-Infinity;
    for(const camera of record.cameras){
      if((camera.level??record.level)!==(selected.level??record.level))continue;
      const basis=camera.positionRoom??room.id;
      const from=FloorSurvey.position(basis,camera.at),to=FloorSurvey.position(basis,camera.to);
      const dx=to[0]-from[0],dz=to[1]-from[1],length=Math.hypot(dx,dz)||1;
      const pitch=(camera.pitch??0)*Math.PI/180;
      const alignment=(heading.dx*dx+heading.dz*dz)/length*Math.cos(heading.pitch)*Math.cos(pitch)+Math.sin(heading.pitch)*Math.sin(pitch);
      const distance=Math.hypot(from[0]-origin[0],from[1]-origin[1]);
      const rank=alignment-.035*Math.min(distance,5);
      if(rank>score){best={camera,alignment};score=rank;}
    }
    const camera=best.camera, source=catalog.angles.find(a=>a.image===camera.image);
    const label=camera.reconstructed?"Referencia del acceso desde el garaje · Contracampo reconstruido":best.alignment>.73?"Foto de dirección aproximada":"Sin toma en esta dirección · Foto de referencia";
    return {name:camera.name,image:camera.image,originalLabel:[label,source?.name??camera.name,
      source?HouseGallery.sourceLabel(source):camera.source].filter(Boolean).join(" · ")};
  }
  function paintVisible(view,surface) {
    const source=HouseRender.surfaceView(room,view,settings);
    return source.paint?.[surface] || (surface==="walls" && room.paintReplacesTile && planeList(source,"wall").length);
  }
  function changePaint(surface,tone) {
    change(()=>{
      settings.paint[surface]=tone;
      if(surface==="walls" && room.paintReplacesTile){
        settings.wall.active=false;
        settings.paintedCladding=true;
      }
    });
  }
  const paintGroups=Array.from($("paint").querySelectorAll("fieldset"),group=>{
    const surface=group.dataset.paint;
    return {group,surface,mark:RoomPaint.bind(group,tone=>changePaint(surface,tone))};
  });
  const markRiser=RoomPaint.bind($("riser-choices"),tone=>change(()=>{settings.riserPaint=tone;}));
  const balusterCamera=()=>survey("escalera").cameras.findIndex(c=>c.id==="barandilla");
  $("baluster-detail").onclick=()=>setModel("room",balusterCamera());
  const markBaluster=RoomPaint.bind($("baluster-choices"),tone=>{
    settings.balusterColor=tone;
    setModel("room",modelMode==="room" && !original?modelCamera:balusterCamera());
  },RoomPaint.balusterTones);
  const tiledRiser=button("Revestimiento",()=>change(()=>{settings.riserPaint=null;}));
  $("riser-choices").querySelector(".paint-chips").append(tiledRiser);
  let resizeTimer;
  const writeCabinet=cabinetControls($("room-cabinet"),size=>{
    const {cinema,toggles}=roomSettings("salon");
    salonLayout={cinema:{...cinema,...size},toggles};
    showSize(salonLayout.cinema);
    remember();
    // Keep the live controls in place while the room geometry rebuilds.
    $("save-model").disabled=true;
    clearTimeout(resizeTimer);
    resizeTimer=setTimeout(refresh,90);
  });
  function showSize(cinema){
    writeCabinet(cinema);
    cabinetClearance($("oak-fit"),cinema.bottom-cinema.height);
  }
  function renderTools(view) {
    const projectionRoom=room.id==="salon" && modelMode==="room" && !original;
    $("oak-section").hidden=!projectionRoom;
    $("stair-finishes").hidden=!room.treadWoods;
    if(room.treadWoods){
      const finish=(key,label)=>button(label,()=>change(()=>{settings.stairWood=key;}),settings.stairWood===key);
      $("stair-choices").replaceChildren(finish(null,"Cerámica"),
        ...Object.entries(room.treadWoods).map(([key,wood])=>finish(key,wood.name)));
      const tone=HouseRender.riserTone(settings);
      markRiser(tone?.id);
      markBaluster(settings.balusterColor);
      $("baluster-detail").hidden=modelMode==="room" && modelCamera===balusterCamera() && !original;
      tiledRiser.hidden=Boolean(settings.stairWood);
      tiledRiser.setAttribute("aria-pressed",String(!tone));
    }
    $("proposal-section").hidden=projectionRoom || !room.proposals.length || !!settings.stairWood;
    for(const {group,surface,mark} of paintGroups){
      const available=!!settings.paint[surface];
      group.hidden=!available;
      mark(settings.paint[surface]);
      group.querySelector(".photo-visibility")?.remove();
      if(available && !modelMode && !sphere && !paintVisible(view,surface)){
        const note=node("p",surface==="ceiling"?"El techo queda fuera de este encuadre. ":"En este encuadre no se ve pared para pintar. ","tip photo-visibility");
        const other=alternateCamera(v=>paintVisible(v,surface));
        if(other>=0)cameraHint(note,other);
        else if(survey(room.id))note.append(button("Ver en 360°",()=>setModel("room")));
        group.append(note);
      }
    }
    const note=room.id==="terraza-dormitorios"?"El techo corresponde al alero de la fachada. El toldo conserva su lona.":
      room.paintReplacesTile && settings.wall.active?"Selecciona un color de pared para ver la alternativa pintada al alicatado.":
      ["terraza-entrada","terraza-buhardilla"].includes(room.id)?"La pintura del techo se aplica bajo los aleros.":"";
    $("paint-note").textContent=note;
    $("paint-note").hidden=!note;
    $("proposals").replaceChildren(...room.proposals.map(([title,patch])=>{
      const choice=preset(patch);
      return button(title,()=>change(()=>{
        const changed=(room.toggles??[]).filter(t=>choice.toggles[t.id]!==settings.toggles[t.id]);
        const other=alternateCamera(view=>changed.some(t=>objectVisible(view,t.id)));
        if(other>=0)setPhoto(other);
        settings=choice;
      }),!original&&JSON.stringify(choice)===JSON.stringify(settings));
    }));
    const views=room.views.map((v,i)=>cameraButton(v,()=>{
      setPhoto(i);original=false;refresh();
    },!modelMode && !sphere && viewIndex===i));
    if(room.id==="porche") views.unshift(button("Modelo 360°",()=>{
      modelMode="";sphere=true;original=false;showPinned=false;refresh();
    },sphere));
    const record=survey(room.id), modes=[];
    if(room.id==="salon"){
      modes.push(button("Modelo 360°",()=>location.assign("../living-room/index.html")),
        button("Proyección en 3D",()=>setModel("room",record.cameras.findIndex(c=>c.id==="cine-sofa")),modelMode==="room"),
        button("Ajustar proyección",()=>location.assign("../living-room/index.html#proyeccion")),
        button("Radiador y librería D+",()=>location.assign("../living-room/rincon/index.html")),
        button("Planta en 3D",()=>setRoom("vestibulo","level")),button("Fotografías",()=>setModel(""),!modelMode));
    }else if(record){
      if(room.id!=="porche")modes.push(button("Modelo 360°",()=>setModel("room"),modelMode==="room"));
      modes.push(button("Planta en 3D",()=>setModel("level"),modelMode==="level"));
      if(room.id!=="porche")modes.push(button("Fotografías",()=>setModel(""),!modelMode&&!sphere));
    }
    $("model-modes").replaceChildren(...modes);
    $("model-cameras").replaceChildren(...(modelMode==="room"?record.cameras.map((camera,i)=>
      cameraButton(camera,()=>setModel("room",i),i===modelCamera)):[]));
    if(modelMode==="level"){
      const choices=node("select");
      choices.setAttribute("aria-label","Entrar en una estancia de esta planta");
      const prompt=node("option","Entrar en una estancia…");prompt.value="";choices.append(prompt);
      for(const {id,name} of visitCatalog.rooms){
        if(survey(id)?.level!==record.level)continue;
        choices.append(new Option(name,id));
      }
      choices.onchange=()=>{if(choices.value)enterModeledRoom(choices.value);};
      $("model-cameras").append(choices);
    }
    $("views").classList.toggle("photo-angles",!!room.photographicTour);
    $("model-cameras").classList.toggle("photo-angles",!!room.photographicTour && modelMode==="room");
    $("views").hidden=!!modelMode && room.id!=="porche";
    $("views").replaceChildren(...views);
    $("objects").replaceChildren();$("objects").hidden=!(room.toggles?.length);
    if(projectionRoom){
      const {cinema,toggles}=roomSettings("salon");
      showSize(cinema);
      $("objects").hidden=false;
      $("objects").append(node("h2","Distribución"),
        checkbox("Proyección encendida",cinema.on,on=>change(()=>{salonLayout={cinema:{...roomSettings("salon").cinema,on},toggles};})),
        checkbox("Dos pufs",toggles.pufs,pufs=>change(()=>{salonLayout={cinema:roomSettings("salon").cinema,toggles:{pufs}};})),
        node("p",cinema.diagonal+"″ · Mueble de roble de "+cinema.height+" cm de alto."));
    }else if(room.toggles?.length) {
      $("objects").append(node("h2","Elementos"));
      for(const t of room.toggles){
        const index=alternateCamera(v=>objectVisible(v,t.id));
        $("objects").append(checkbox(t.name,settings.toggles[t.id],v=>change(()=>{
          if(index>=0)setPhoto(index);
          settings.toggles[t.id]=v;
          if(t.id==="sueloContinuo" && v)settings.floor.active=true;
        })));
        if(t.hint)$("objects").append(node("p",t.hint));
        cameraHint($("objects"),index);
      }
      if(!modelMode&&!sphere&&view.layouts&&view.off?.[room.furnitureToggle]&&(settings.layout===room.defaultLayout||!settings.toggles[room.furnitureToggle])){
        $("objects").append(checkbox("Probar el suelo en la foto real",settings.sitePhoto,v=>change(()=>{setPhoto(viewIndex);settings.sitePhoto=v;})));
      }
    }
    for(const type of ["floor","wall"])renderSurface(type,!settings.stairWood && !(type==="wall" && HouseRender.riserTone(settings)) && room.views.some(v=>planeList(v,type).length));
    $("pin").textContent=pinned?"Cerrar comparación":"Fijar y comparar";$("pin").setAttribute("aria-expanded",String(!!pinned));
    $("original").textContent=original?"Ver propuesta":!sphere&&view.originalLabel==="Plano original"?"Ver plano original":"Ver foto original";$("original").setAttribute("aria-pressed",String(original));
    $("reference").hidden=!showPinned;
    $("pictures").classList.toggle("show-pinned",showPinned);
    $("show-pinned").hidden=!pinned || sphere || !!modelMode;
    $("show-pinned").textContent=showPinned?"Volver a la selección actual":"Ver selección fijada";
    $("show-pinned").setAttribute("aria-pressed",String(showPinned));
    $("pin").hidden=sphere || !!modelMode;
    $("floor-model").hidden=!modelMode || original;
    $("save-model").hidden=$("floor-model").hidden;
    $("download").hidden=!$("floor-model").hidden;
    if(modelMode==="level" && record.level!=="cellar")$("original").textContent="Ver plano original";
    $("porch-sphere").hidden=!sphere || original;
    $("current").hidden=(sphere || !!modelMode) && !original;
    $("current").closest(".frame").querySelector(".expand").hidden=$("current").hidden;
    $("caption").textContent=(pinned?"B · ":"")+caption(settings,original,view);
    if(sphere && !original)$("caption").textContent="Modelo a escala en 360° · "+HouseRender.layoutDescription(room,settings,view);
    if(modelMode && !original){
      const modeLabel=modelMode==="level"?(FloorSurvey.levels[record.level].name??room.level):record.cameras[modelCamera].name;
      const tone=HouseRender.riserTone(settings),risers=tone && "Tabicas · "+tone.name;
      const balusters=RoomPaint.balusterTones.get(settings.balusterColor);
      const detail=modelMode==="room" && record.cameras[modelCamera].id==="barandilla";
      $("caption").textContent=[modeLabel,settings.stairWood && "Huellas de "+settings.stairWood+" · zanca blanca",risers,
        balusters && "Balaustres · "+balusters.name,modelMode==="level"?"Arrastra para girar la planta. Selecciona una habitación para entrar.":detail?record.cameras[modelCamera].note:record.note].filter(Boolean).join(" · ");
    }
    if(pinned)$("reference").querySelector("figcaption").textContent="A · "+caption(pinned.settings,pinned.original,view);
  }
  function currentView(){
    if(modelMode && original)return comparisonView??modelReference();
    if(room.photographicTour && modelMode==="room"){
      const image=survey(room.id).cameras[modelCamera].image;
      return room.views.find(v=>v.image===image)??room.views[viewIndex];
    }
    return sphere&&original?HousePorch360.originalView(room):room.views[viewIndex];
  }
  function selectDownload() {
    const link=$("download"), file=downloads.get(showPinned?"pinned":"current");
    if(file){link.href=file.url;link.download=file.name;}
    else {link.removeAttribute("href");link.removeAttribute("download");}
  }
  function updateVisitSize(){
    $("pictures").style.setProperty("--pixel-density",window.devicePixelRatio||1);
    $("pictures").classList.toggle("enlarged-visit",expandVisit);
    $("photo-size").setAttribute("aria-pressed",String(expandVisit));
    $("photo-size").textContent=expandVisit?"Volver al tamaño nativo":"Ampliar al espacio disponible";
  }
  $("photo-size").onclick=()=>{expandVisit=!expandVisit;updateVisitSize();};
  window.addEventListener("resize",updateVisitSize);
  function refresh() {
    clearTimeout(resizeTimer);
    const ticket=++version,view=currentView();
    const level=modelMode==="level", floor=survey(room.id)?.level;
    const title=level?FloorSurvey.levels[floor].name:room.name;
    document.title=title+(level?" en 3D":"")+" · Villa 21";
    $("level").textContent=level?"Planta en 3D":room.level;
    $("level").hidden=!level&&room.level===title;
    $("title").textContent=title;
    $("brief").textContent=level?"Selecciona una estancia en la planta o en la lista para entrar. Los acabados, las fotos y las medidas corresponden a "+room.name+".":
      room.id==="salon" && modelMode==="room" && !original
        ?"El BenQ TK705i está junto al brazo del sofá más cercano al porche. Cambia el ancho, el fondo y el alto en «Mueble de roble». Para probar otro tamaño de imagen, elige «Ajustar proyección»."
        :room.brief;
    VillaNav.update(room.id,level);
    const url=new URL(location.href);
    if(level)url.searchParams.set("modelo","planta");
    else url.searchParams.delete("modelo");
    if(url.href!==location.href)history.replaceState(null,"",url);
    renderTools(view);remember();
    const photographic=room.photographicTour && modelMode!=="level";
    $("pictures").classList.toggle("native-visit",!!photographic);
    const originalHome=photographic?$("visit-tools"):$("current").closest(".frame");
    if($("original").parentElement!==originalHome)originalHome.prepend($("original"));
    $("visit-tools").hidden=!photographic;
    updateVisitSize();
    const fitNote=settings.toggles[room.furnitureToggle] && room.layoutNotes?.[settings.layout];
    $("fit-note").hidden=!fitNote;$("fit-note").textContent=fitNote||"";
    const snapshot=copy(settings);
    $("error").hidden=true;$("pictures").setAttribute("aria-busy","true");$("download").removeAttribute("href");
    for(const file of downloads.values())URL.revokeObjectURL(file.url);
    downloads.clear();
    for(const b of document.querySelectorAll(".expand"))b.disabled=true;
    async function draw(id,state,photo) {
      const density=room.photographicTour && !photo?2:1;
      const out=await HouseRender.render(room,view,state,photo,density);if(ticket!==version)return;
      const c=$(id);c.width=out.width;c.height=out.height;c.style.maxWidth=out.width+"px";c.getContext("2d").drawImage(out,0,0);
      if(room.photographicTour && modelMode!=="level"){
        const frame=c.closest(".frame");
        frame.style.setProperty("--photo-width",out.width/density+"px");
        c.dataset.sourceWidth=String(out.width/density);
        frame.style.setProperty("--photo-aspect",out.width/out.height);
      }
      if(id==="current" && zoomTarget==="current" && $("zoom").open){
        const big=$("large");big.width=c.width;big.height=c.height;big.getContext("2d").drawImage(c,0,0);
        zoomPaint?.update(settings.paint,{walls:paintVisible(view,"walls"),ceiling:paintVisible(view,"ceiling")});
      }
      c.setAttribute("aria-label",room.name+" · "+view.name+" · "+caption(state,photo,view));out.width=out.height=1;
      const blob=await new Promise(resolve=>c.toBlob(resolve,"image/jpeg",.98));
      if(ticket!==version)return;
      if(!blob)throw Error("La imagen no se pudo exportar.");
      const riser=HouseRender.riserTone(state);
      const tags=photo?["original"]:[...["floor","wall"].filter(key=>planeList(HouseRender.surfaceView(room,view,state),key).length&&state[key].active && !(key==="wall" && riser)).map(key=>titleFor(state,key).replaceAll(" / ","-").replaceAll(" ","-")+"-"+state[key].bond),
        ...Object.entries(state.paint??{}).map(([surface,tone])=>surface+"-"+tone),
        ...(state.stairWood?[state.stairWood]:[]),
        ...(riser?["tabicas-"+riser.id]:[]),
        ...(state.layout && state.toggles[room.furnitureToggle]?[state.layout]:[]),
        ...(room.toggles??[]).map(t=>(state.toggles[t.id]?"con-":"sin-")+t.id)];
      const camera=(sphere || modelMode) && photo?view.image.split("/").pop().replace(/\.[^.]+$/,""):viewIndex+1;
      const name=["Villa21",room.id,camera,...tags].join("-")+".jpg";
      downloads.set(id,{url:URL.createObjectURL(blob),name});
      selectDownload();
    }
    const list=[draw("current",snapshot,original)];
    $("save-model").disabled=true;
    if(modelMode && !original){
      list.push(HouseFloor3D.show($("floor-model"),room.id,room.id==="salon"?roomSettings("salon"):snapshot,modelCamera,modelMode==="level",roomSettings).then(ok=>{
        if(ticket!==version)return;
        if(ok){$("save-model").disabled=false;tourCaption();return;}
        modelMode="";renderTools(view);$("caption").textContent=caption(snapshot,false,view)+" · Vista fotográfica disponible en este dispositivo";
      }));
    }else HouseFloor3D.hide();
    if(pinned && !sphere && !modelMode)list.push(draw("pinned",copy(pinned.settings),pinned.original));
    if(sphere && !original)list.push(HousePorch360.show($("porch-sphere"),snapshot).then(supported=>{
      if(!supported && ticket===version){
        sphere=false;renderTools(view);
        $("caption").textContent=caption(snapshot,false,view)+" · Vista fotográfica disponible en este dispositivo";
      }
    }));
    list.push(HouseGallery.show(room,snapshot,changePaint,index=>{
      setModel("room",index);
      $("floor-model").focus({preventScroll:true});
      $("pictures").scrollIntoView({block:"center"});
    }).then(()=>{
      if(ticket!==version || !room.photographicTour || original)return;
      for(const button of document.querySelectorAll(".photo-angles button[data-photo]")){
        const preview=HouseGallery.thumbnail(button.dataset.photo);
        if(!preview)continue;
        const thumb=node("canvas");thumb.setAttribute("aria-hidden","true");
        thumb.width=192;thumb.height=Math.round(192*preview.height/preview.width);
        thumb.getContext("2d").drawImage(preview,0,0,thumb.width,thumb.height);
        button.querySelector("img").hidden=true;button.prepend(thumb);
      }
    }),HousePlans.show(room,snapshot,view));
    $("medidas").hidden=room.id==="salon";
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
  VillaNav.picker($("room"),id=>navigateRoom(id));
  $("pin").onclick=()=>{pinned=pinned?null:{settings:copy(settings),original};showPinned=false;refresh();};
  $("show-pinned").onclick=()=>{showPinned=!showPinned;renderTools(room.views[viewIndex]);selectDownload();};
  $("download").onclick=event=>{
    if(!sphere || original)return;
    event.preventDefault();
    const a=document.createElement("a");
    a.download="Villa21-porche-360.jpg";a.href=HousePorch360.capture();a.click();
  };
  $("save-model").onclick=()=>{
    const a=document.createElement("a");
    a.download=["Villa21",room.id,modelMode==="level"?"planta-3D":"360-"+(modelCamera+1)].join("-")+".jpg";
    a.href=HouseFloor3D.capture();a.click();
  };
  function navigateRoom(id,mode){
    const url=VillaNav.roomURL(id);
    if(id==="salon"||id==="cocina"){location.assign(url);return;}
    if(room.id!==id || modelMode==="level")history.pushState(null,"",url);
    setRoom(id,mode);
    window.scrollTo(0,0);
  }
  function enterModeledRoom(id){
    if(!survey(id))return;
    navigateRoom(id,id==="porche"?"":"room");
    if(id==="porche"){sphere=true;refresh();}
  }
  $("floor-model").addEventListener("floor-view-change",tourCaption);
  $("floor-model").addEventListener("floor-room-select",event=>enterModeledRoom(event.detail.roomId));
  $("original").onclick=()=>{
    if(modelMode==="level" && survey(room.id).level!=="cellar"){HousePlans.openLevel(survey(room.id).level);return;}
    comparisonView=!original && modelMode?modelReference():null;
    original=!original;
    refresh();
  };
  $("reset").onclick=()=>change(()=>{
    settings=normalize(room);
    if(room.id==="salon" && modelMode==="room")salonLayout={cinema:window.salonFireplace.selection(),toggles:{pufs:true}};
  });
  for(const btn of document.querySelectorAll(".expand"))btn.onclick=()=>{
    zoomTarget=btn.dataset.target;const src=$(zoomTarget),dst=$("large");dst.width=src.width;dst.height=src.height;dst.getContext("2d").drawImage(src,0,0);
    if(zoomTarget==="current" && !modelMode && !sphere){
      zoomPaint=RoomPaint.panel(changePaint);
      zoomPaint.update(settings.paint,{walls:paintVisible(currentView(),"walls"),ceiling:paintVisible(currentView(),"ceiling")});
      $("zoom").append(zoomPaint.element);
    }
    $("zoom-title").textContent=room.name+" · "+currentView().name;$("zoom").classList.remove("natural");$("zoom-size").setAttribute("aria-pressed","false");$("zoom").showModal();
  };
  $("zoom-size").onclick=()=>{const v=$("zoom").classList.toggle("natural");$("zoom-size").setAttribute("aria-pressed",String(v));};
  $("zoom-close").onclick=()=>$("zoom").close();$("zoom").onclose=()=>{zoomPaint?.element.remove();zoomPaint=null;zoomTarget=null;$("large").width=$("large").height=1;};
  window.addEventListener("popstate",()=>{
    const id=location.hash.slice(1);
    if(objects[id])setRoom(id);
  });
  window.addEventListener("pageshow",event=>{
    if(event.persisted && room){
      $("room").value=room.id;
      setRoom(room.id);
    }
  });
  if(rooms.length)setRoom(objects[location.hash.slice(1)]?location.hash.slice(1):readSaved(storageKey+".current")??saved.current);
})();
