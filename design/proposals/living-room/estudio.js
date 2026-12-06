"use strict";

(() => {
  const byId = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  let camera = query.get("camara") === "corredera" ? "corredera" : "umbral";
  let layout = query.get("pufs") === "sin" ? "sin" : "con";
  const sceneName = (camera, layout, light) => camera + "-" + layout + (light === "neutra" ? "-neutra" : "");
  const stem = () => sceneName(camera, layout, state.light);
  const eye = () => camera === "umbral" ? [1.66, -3.235, 1.56] : [.04, 3.225, 1.56];
  const initial = () => camera === "umbral" ? -19.4 : 180;
  const defaultFloor = {shape:"hexagono", color:"2B", active:true};
  const floor = TerraPicker.normalize({
    shape:query.get("suelo"), color:query.get("color-suelo"), second:query.get("segundo-suelo"),
    bond:query.get("colocacion-suelo"), active:!query.has("activar-suelo") || query.get("activar-suelo") === "1"
  }, defaultFloor);
  const defaultPaint = "neutral-white";
  const paintKeys = {ceiling:"pintura-techo", walls:"pintura-paredes"};
  const paint = {};
  for (const [surface, key] of Object.entries(paintKeys)) {
    const tone = query.get(key);
    paint[surface] = SalonFinishes.paints.has(tone) ? tone : defaultPaint;
  }
  const state = {floor, paint, get layout() { return layout; },
    light:query.get("luz") === "calida" ? "calida" : "neutra"};
  const references = livingRoomReferences(state);
  const cameras = [...document.querySelectorAll("[data-camara]")], layouts = [...document.querySelectorAll("[data-pufs]")];
  const lights = [...document.querySelectorAll("[data-luz]")];
  const listeners = new Set();
  const sources = [
    {view:"acceso", image:"../../../site/video-stills/living-room/2962-001-umbral.jpg", caption:"Desde el umbral · IMG_2962, 0:01", direction:"Hacia el porche"},
    {view:"sofa", image:"../../../site/photos/appraisal/page-33-im41.jpg", caption:"Pared del sofá · tasación, foto 41 · vista oblicua", direction:"Hacia el sofá"},
    {view:"interior", image:"../../../site/photos/building-survey/page-24-image119.jpg", caption:"Pared del comedor · inspección, imagen 119 · encuadre parcial", direction:"Hacia el comedor"},
    {view:"chimenea", image:"../../../site/photos/building-survey/page-31-image147.jpg", caption:"Chimenea · inspección, imagen 147", direction:"Hacia la chimenea"}
  ];
  const windowSource={image:"../../../site/photos/building-survey/page-20-image100.jpg",caption:"Carpintería del ventanal · inspección, imagen 100",direction:"Hacia el porche"};
  let sourceIndex = -1;
  let pose = /^#vista=-?[\d.]+,-?[\d.]+,[\d.]+$/.test(location.hash) ? location.hash : "";
  function url(nextCamera, nextLayout, hash, light = state.light) {
    const search = new URLSearchParams({camara:nextCamera, pufs:nextLayout});
    if (light === "calida") search.set("luz", light);
    const floor = state.floor;
    if (floor.shape !== defaultFloor.shape || floor.color !== defaultFloor.color) {
      search.set("suelo", floor.shape);
      search.set("color-suelo", floor.preferredColor);
    }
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
    try { localStorage.setItem("villa21.living-room.floor-model.v1",JSON.stringify({
      floor:state.floor,paint:state.paint,toggles:{pufs:layout==="con"}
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
    const base="panorama/estudio/"+stem();
    byId("original").src=base+".jpg";
    byId("planta-base").src="panorama/estudio/planta-"+layout+".jpg";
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
  const planConfig = {...config, get stem(){return "planta-"+layout;}};
  SalonFinishes.planView(byId("planta-acabada"), planConfig).catch(error => status(true,"error",error));

  function renderFloor() {
    TerraPicker.render(byId("suelo"), state.floor, {
      label:"Suelo", toggle:"Probar suelo TERRA",
      note:state.floor.active ? null : "Suelo de la propuesta · TA018 en 2B.",
      onChange(patch) {
        state.floor = TerraPicker.change(state.floor, patch);
        renderFloor();
        references.updateFloor();
        apply();
      }
    });
  }
  function bindPaint(group) {
    const surface = group.dataset.paint;
    const title = group.querySelector("legend").textContent;
    const chips = document.createElement("div");
    chips.className = "paint-chips";
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "paint-reset";
    reset.textContent = "Restablecer";
    reset.setAttribute("aria-label", "Restablecer pintura de "+title.toLowerCase());
    function mark() {
      for (const chip of chips.children) chip.setAttribute("aria-pressed", String(chip.value === paint[surface]));
      reset.hidden = paint[surface] === defaultPaint;
    }
    function select(tone) {
      paint[surface] = tone;
      mark();
      apply();
    }
    for (const [id, tone] of SalonFinishes.paints) {
      const chip = document.createElement("button");
      chip.type = "button"; chip.value = id; chip.lang = "en";
      chip.style.setProperty("--paint-color", "rgb("+tone.rgb.join(" ")+")");
      chip.textContent = tone.name;
      chip.onclick = () => select(id);
      chips.append(chip);
    }
    reset.onclick = () => { select(defaultPaint); chips.firstElementChild.focus({preventScroll:true}); };
    group.append(chips, reset);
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
