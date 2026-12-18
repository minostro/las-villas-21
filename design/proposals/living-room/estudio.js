"use strict";

(() => {
  const byId = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  let camera = query.get("camara") === "corredera" ? "corredera" : "umbral";
  // A link to an original or a camera is a partial selection, not a new layout.
  const modelKey=window.salonPhotoRoom.modelKey;
  let stored = {};
  try {stored = JSON.parse(localStorage.getItem(modelKey)) ?? {};} catch {}
  const pufs = query.get("pufs") ?? (stored.toggles?.pufs === false ? "sin" : "con");
  let layout = pufs === "sin" ? "sin" : "con";
  const sceneName = (camera, layout, light) => camera + "-" + layout + (light === "neutra" ? "-neutra" : "");
  const stem = () => sceneName(camera, layout, state.light);
  const eye = () => camera === "umbral" ? [1.66, -3.235, 1.56] : [.04, 3.225, 1.56];
  const initial = () => camera === "umbral" ? -19.4 : 180;
  const {defaultShape,defaultColor}=window.salonPhotoRoom;
  const defaultFloor = {shape:defaultShape, color:defaultColor, active:true};
  const specifiedFloor = ["suelo","color-suelo","segundo-suelo","colocacion-suelo","activar-suelo"].some(key=>query.has(key));
  const floor = TerraPicker.normalize(specifiedFloor ? {
    shape:query.get("suelo"), color:query.get("color-suelo"), second:query.get("segundo-suelo"),
    bond:query.get("colocacion-suelo"), active:!query.has("activar-suelo") || query.get("activar-suelo") === "1"
  } : stored.floor, defaultFloor);
  const defaultPaint = "neutral-white";
  const paintKeys = {ceiling:"pintura-techo", walls:"pintura-paredes"};
  const paint = {};
  for (const [surface, key] of Object.entries(paintKeys)) {
    const tone = query.get(key) ?? stored.paint?.[surface];
    paint[surface] = SalonFinishes.paints.has(tone) ? tone : defaultPaint;
  }
  const photoToggles=Object.fromEntries(window.salonPhotoRoom.toggles.map(t=>
    [t.id,typeof stored.photoToggles?.[t.id]==="boolean"?stored.photoToggles[t.id]:t.default]));
  const state = {floor, paint, photoToggles, cinema:window.salonFireplace.selection(stored.cinema), get layout() { return layout; },
    light:(query.get("luz") ?? stored.light) === "calida" ? "calida" : "neutra"};
  const paintMarks = {};
  function selectPaint(surface,tone) {
    paint[surface] = tone;
    paintMarks[surface]();
    apply();
  }
  const references = livingRoomReferences(state,selectPaint,saveFloorModel);
  const cameras = [...document.querySelectorAll("[data-camara]")], layouts = [...document.querySelectorAll("[data-pufs]")];
  const lights = [...document.querySelectorAll("[data-luz]")];
  const listeners = new Set();
  const visit=(time,direction)=>({
    image:"../../../site/photos/visit-2026-12-10/web/2026-12-10 13."+time+".webp",
    caption:"Visita del 10/12/2026 · 13:"+time.replace(".",":")+" · Dirección aproximada",direction
  });
  const sources = [
    visit("15.14","Hacia el porche"),
    visit("15.11","Hacia la pared del sofá propuesto"),
    visit("14.45","Hacia las puertas interiores"),
    visit("14.54","Hacia la chimenea")
  ];
  const windowSource={image:"../../../site/photos/building-survey/page-20-image100.jpg",caption:"Carpintería del ventanal · inspección, imagen 100",direction:"Hacia el porche"};
  let sourceIndex = -1;
  let pose = /^#vista=-?[\d.]+,-?[\d.]+,[\d.]+$/.test(location.hash) ? location.hash : "";
  function url(nextCamera, nextLayout, hash, light = state.light) {
    const search = new URLSearchParams({camara:nextCamera, pufs:nextLayout});
    const photo = new URLSearchParams(location.search).get("foto");
    if (photo) search.set("foto",photo);
    search.set("luz", light);
    const floor = state.floor;
    search.set("suelo", floor.shape);
    search.set("color-suelo", floor.preferredColor);
    if (!floor.active) search.set("activar-suelo","0");
    if (floor.preferredSecond) search.set("segundo-suelo",floor.preferredSecond);
    if (floor.bond !== "vertical") search.set("colocacion-suelo",floor.bond);
    for (const [surface, key] of Object.entries(paintKeys)) {
      if (paint[surface]) search.set(key, paint[surface]);
    }
    return "?" + search.toString() + hash;
  }
  function updateLinks(yaw, nextPose) {
    pose = nextPose;
    for (const a of layouts) a.href=url(camera,a.dataset.pufs,pose);
    for (const a of cameras) a.href=url(a.dataset.camara,layout,a.dataset.camara===camera ? pose : "");
    for (const a of lights) a.href=url(camera,layout,pose,a.dataset.luz);
    const index = ((Math.round(yaw/90)%4)+4)%4;
    if (index!==sourceIndex) { sourceIndex=index; showSource(); }
  }
  function showSource() {
    const info=camera==="corredera" && sourceIndex===0 ? windowSource : sources[sourceIndex], original=!byId("visita").hidden;
    byId("estado").textContent=original ? "Casa original · "+info.direction : "Propuesta en 360° · "+info.direction;
    if (original) {
      const img=byId("visita").querySelector("img");
      img.src=info.image; img.alt=info.caption;
      byId("credito").textContent=info.caption;
      byId("credito").setAttribute("aria-controls",info.view ? "referencias" : "lamina");
      byId("credito").onclick=()=>references.openSource(info);
    }
  }
  byId("comparar").hidden=false;
  byId("comparar").onclick=()=>{
    const panel=byId("visita"); panel.hidden=!panel.hidden;
    byId("comparar").setAttribute("aria-expanded",String(!panel.hidden));
    byId("comparar").textContent=panel.hidden?"Ver original":"Volver a la propuesta";
    byId("vista").inert=!panel.hidden;
    showSource();
  };
  function markCurrent(link, current) {
    if (current) link.setAttribute("aria-current","page"); else link.removeAttribute("aria-current");
  }
  function saveFloorModel() {
    try { localStorage.setItem(modelKey,JSON.stringify({
      floor:state.floor,paint:state.paint,light:state.light,cinema:state.cinema,photoToggles,toggles:{pufs:layout==="con"}
    })); } catch {}
  }
  function showLayout() {
    saveFloorModel();
    for (const a of lights) markCurrent(a,a.dataset.luz===state.light);
    for (const a of cameras) markCurrent(a,a.dataset.camara===camera);
    for (const a of layouts) markCurrent(a,a.dataset.pufs===layout);
    byId("paso-sillas").textContent=layout==="con"
      ?"Con los pufs, entre las dos sillas recogidas y los pufs más próximos quedan unos 23 y 18 cm en el modelo."
      :"Al retirar los dos pufs, queda libre el espacio que ocupaban delante de esas dos sillas. La mesa y las cuatro sillas conservan su posición.";
    byId("original").src=SalonFinishes.asset(stem()+".jpg");
    byId("planta-base").src=SalonFinishes.asset("planta-"+layout+".jpg");
    byId("cotas-pufs").toggleAttribute("hidden",layout==="sin");
    byId("planta-base").alt="Planta del salón "+(layout==="con"?"con los dos pufs":"sin pufs")+", con el porche arriba";
  }
  showLayout();

  const statuses={};
  function status(plan, result, error) {
    statuses[plan?"planta":"360°"]=result;
    byId(plan?"planta-acabada":"vista").dataset.acabado=result;
    const message = Object.entries(statuses).find(([,v])=>v==="error");
    byId("acabado-estado").textContent=message ? "No se pudo aplicar el acabado en "+message[0]+". Vuelve a elegirlo para reintentar." : Object.values(statuses).includes("loading") ? "Aplicando el acabado…" : "";
    if(error) console.error(error);
    if(plan && result==="ready") byId("planta-base").hidden=true;
  }
  const config={get eye(){return eye();},state,get stem(){return stem();},status,listen:fn=>listeners.add(fn)};
  let updateGallery;
  window.salonCinema={state,listen:config.listen,showMedia:references.showMedia,
    select(selection) {
      state.cinema=selection;
      saveFloorModel();
      config.project?.();
      planConfig.project?.();
      clearTimeout(updateGallery);
      updateGallery=setTimeout(references.updateStudies,140);
    }};
  const planConfig = {...config, get stem(){return "planta-"+layout;}};
  SalonFinishes.planView(byId("planta-acabada"), planConfig).catch(error => status(true,"error",error));

  function changeFloor(next) {
    state.floor = next;
    renderFloor();
    references.updateFloor();
    apply();
  }
  const restoreFloor = byId("restore-floor");
  restoreFloor.onclick=()=>{
    changeFloor(TerraPicker.normalize(defaultFloor,defaultFloor));
    document.querySelector(".selected-floor a").focus({preventScroll:true});
  };
  function renderFloor() {
    const current=state.floor;
    restoreFloor.hidden=current.active && current.shape===defaultShape &&
      current.color===defaultColor && !current.second;
    TerraPicker.render(byId("suelo"), state.floor, {
      label:"Suelo", toggle:"Probar suelo TERRA",
      note:state.floor.active ? null : "Suelo elegido · TA018 en 2B.",
      onChange(patch) {
        changeFloor(TerraPicker.change(state.floor, patch));
      }
    });
  }
  function bindPaint(group) {
    const surface = group.dataset.paint;
    const title = group.querySelector("legend").textContent;
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "paint-reset";
    reset.textContent = "Restablecer";
    reset.setAttribute("aria-label", "Restablecer pintura de "+title.toLowerCase());
    const markChips=RoomPaint.bind(group,tone=>selectPaint(surface,tone));
    function mark() {
      markChips(paint[surface]);
      reset.hidden = paint[surface] === defaultPaint;
    }
    paintMarks[surface] = mark;
    reset.onclick = () => { selectPaint(surface,defaultPaint); group.querySelector("[data-tone]").focus({preventScroll:true}); };
    group.append(reset);
    mark();
  }
  for (const group of byId("pintura").querySelectorAll("[data-paint]")) bindPaint(group);

  function apply() {
    saveFloorModel();
    references.updateStudies();
    if (!byId("visita").hidden) byId("comparar").click();
    for(const listener of listeners) listener();
    updateLinks(sourceIndex*90,pose);
    history.replaceState(null,"",url(camera,layout,pose));
  }
  renderFloor();
  function bindViewer(viewer) {
    let desiredCamera=camera, desiredLayout=layout, desiredLight=state.light, change=0;
    for (const link of [...cameras,...layouts,...lights]) link.addEventListener("click", async event=>{
      if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button!==0) return;
      event.preventDefault();
      desiredCamera=link.dataset.camara ?? desiredCamera;
      desiredLayout=link.dataset.pufs ?? desiredLayout;
      desiredLight=link.dataset.luz ?? desiredLight;
      const ticket=++change, nextCamera=desiredCamera, nextLayout=desiredLayout, nextLight=desiredLight;
      if(nextCamera===camera && nextLayout===layout && nextLight===state.light) { for(const listener of listeners) listener(); viewer.update(); return; }
      status(false,"loading");
      try {
        const image=await SalonFinishes.photo(sceneName(nextCamera,nextLayout,nextLight),"image");
        if(ticket!==change) return;
        const moved=nextCamera!==camera;
        viewer.setImage(image);
        const layoutChanged = nextLayout !== layout;
        camera=nextCamera; layout=nextLayout; state.light=nextLight;
        if (layoutChanged) references.updateStudies();
        showLayout();
        if(!byId("visita").hidden) byId("comparar").click();
        if(moved) viewer.reset(); else viewer.update();
        showSource();
        for(const listener of listeners) listener();
        history.replaceState(null,"",url(camera,layout,pose));
      } catch(error) {
        if(ticket===change) { desiredCamera=camera; desiredLayout=layout; desiredLight=state.light; status(false,"error",error); }
      }
    });
  }
  const hashYaw=Number(pose.slice("#vista=".length).split(",")[0]);
  updateLinks(pose&&Number.isFinite(hashYaw)?hashYaw:initial(),pose);
  window.villa21Panorama={
    baseImage:()=>SalonFinishes.photo(stem(),"image"), onReady:bindViewer,
    horizontalFov:74,initialPitch:-4,defaultView:"inicio",bearings:{get inicio(){return initial();},ventanal:0,sofa:90,comedor:180,chimenea:-90},
    updateLinks, finishes:{shader:SalonFinishes.shader,connect:(gl,program,draw)=>SalonFinishes.connect(gl,program,draw,config)}
  };
})();
