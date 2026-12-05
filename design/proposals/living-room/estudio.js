"use strict";

(() => {
  const byId = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const camera = query.get("camara") === "corredera" ? "corredera" : "umbral";
  const layout = query.get("pufs") === "sin" ? "sin" : "con";
  const stem = camera + "-" + layout;
  const eye = camera === "umbral" ? [1.66, -3.235, 1.56] : [.04, 3.225, 1.56];
  const initial = camera === "umbral" ? -19.4 : 180;
  const formats = HouseRender.formats;
  const formatOr = (key, fallback) => formats.has(query.get(key)) ? query.get(key) : fallback;
  const validColor = (shape, value, fallback) => {
    const choices = formats.get(shape).colors;
    return choices.includes(value) ? value : choices.includes(fallback) ? fallback : choices[0];
  };
  const floor = formatOr("suelo", "hexagono"), wall = formatOr("pared", "estuco");
  const state = {
    floor, floorColor: validColor(floor,query.get("color-suelo"),"2B"),
    wall, wallColor: wall === "estuco" ? "1A" : validColor(wall,query.get("color-pared"),"1A")
  };
  const cameras = [...document.querySelectorAll("[data-camara]")], layouts = [...document.querySelectorAll("[data-pufs]")];
  const listeners = new Set();
  const sources = [
    {view:"acceso", image:"../../../site/video-stills/living-room/2962-001-umbral.jpg", caption:"Desde el umbral · IMG_2962, 0:01", direction:"Hacia el porche"},
    {view:"sofa", image:"../../../site/photos/appraisal/page-33-im41.jpg", caption:"Pared del sofá · tasación, foto 41 · vista oblicua", direction:"Hacia el sofá"},
    {view:"interior", image:"../../../site/photos/building-survey/page-24-image119.jpg", caption:"Pared del comedor · inspección, imagen 119 · encuadre parcial", direction:"Hacia el comedor"},
    {view:"chimenea", image:"../../../site/photos/building-survey/page-31-image147.jpg", caption:"Chimenea · inspección, imagen 147", direction:"Hacia la chimenea"}
  ];
  if (camera==="corredera") sources[0]={view:"hueco",image:"../../../site/photos/building-survey/page-20-image100.jpg",caption:"Carpintería del ventanal · inspección, imagen 100",direction:"Hacia el porche"};
  let sourceIndex = -1;
  let pose = /^#vista=-?[\d.]+,-?[\d.]+,[\d.]+$/.test(location.hash) ? location.hash : "";
  function url(nextCamera, nextLayout, hash) {
    const search = new URLSearchParams({camara:nextCamera, pufs:nextLayout});
    if (state.floor !== "hexagono" || state.floorColor !== "2B") {
      search.set("suelo",state.floor); search.set("color-suelo",state.floorColor);
    }
    if (state.wall !== "estuco") {
      search.set("pared",state.wall); search.set("color-pared",state.wallColor);
    }
    return "?" + search.toString() + hash;
  }
  function updateLinks(yaw, nextPose) {
    pose = nextPose;
    for (const a of layouts) a.href=url(camera,a.dataset.pufs,pose);
    for (const a of cameras) a.href=url(a.dataset.camara,layout,a.dataset.camara===camera ? pose : "");
    const index = ((Math.round(yaw/90)%4)+4)%4;
    if (index!==sourceIndex) { sourceIndex=index; showSource(); }
  }
  function showSource() {
    const info=sources[sourceIndex], original=!byId("visita").hidden;
    byId("estado").textContent=original ? "Casa original · "+info.direction : "Propuesta en 360° · "+info.direction;
    if (original) {
      const img=byId("visita").querySelector("img");
      img.src=info.image; img.alt=info.caption;
      byId("credito").href="angulos.html#"+info.view; byId("credito").textContent=info.caption;
    }
  }
  byId("comparar").hidden=false;
  byId("comparar").onclick=()=>{
    const panel=byId("visita"); panel.hidden=!panel.hidden;
    byId("comparar").setAttribute("aria-expanded",String(!panel.hidden));
    byId("comparar").textContent=panel.hidden?"Ver original":"Volver a la propuesta";
    byId("vista").inert=!panel.hidden; byId("acciones").inert=!panel.hidden;
    showSource();
  };
  for (const a of cameras) if (a.dataset.camara===camera) a.setAttribute("aria-current","page");
  for (const a of layouts) if (a.dataset.pufs===layout) a.setAttribute("aria-current","page");
  byId("paso").textContent=layout==="con"
    ?"Con los pufs, entre las dos sillas recogidas y los pufs más próximos quedan unos 23 y 18 cm en el modelo."
    :"Al retirar los dos pufs, queda libre el espacio que ocupaban delante de esas dos sillas. La mesa y las cuatro sillas conservan su posición.";
  const base="panorama/estudio/"+stem;
  byId("original").src=base+".jpg";
  byId("descargar").href=base+".jpg"; byId("descargar").download=stem+".jpg";
  byId("planta-base").src="panorama/estudio/planta-"+layout+".jpg";
  byId("cotas-pufs").toggleAttribute("hidden",layout==="sin");
  byId("planta-base").alt="Planta del salón "+(layout==="con"?"con los dos pufs":"sin pufs")+", con el porche arriba";

  const statuses={};
  function status(plan, result, error) {
    statuses[plan?"planta":"360°"]=result;
    byId(plan?"planta-acabada":"vista").dataset.acabado=result;
    const message = Object.entries(statuses).find(([,v])=>v==="error");
    byId("acabado-estado").textContent=message ? "No se pudo aplicar el acabado en "+message[0]+". Vuelve a elegirlo para reintentar." : Object.values(statuses).includes("loading") ? "Aplicando el acabado…" : "";
    if(error) console.error(error);
    if(plan && result==="ready") byId("planta-base").hidden=true;
  }
  const config={eye,state,stem,status,listen:fn=>listeners.add(fn)};
  let planReady;
  byId("planta").addEventListener("toggle",()=>{
    if(!byId("planta").open || planReady) return;
    const planConfig={...config,stem:"planta-"+layout};
    planReady=SalonFinishes.planView(byId("planta-acabada"),planConfig).catch(e=>{status(true,"error",e);planReady=null;});
  });

  function bindSurface(id, shapeKey, colorKey, optional) {
    const shape=byId(id+"-forma"), color=byId(id+"-color");
    if(optional) shape.add(new Option("Estuco de la propuesta","estuco"));
    for(const f of formats.values()) shape.add(new Option(f.ref+" · "+f.name+" · "+f.size,f.id));
    shape.value=state[shapeKey];
    function colors() {
      const active=shape.value!=="estuco";
      color.replaceChildren();color.disabled=!active;
      if(!active)return;
      const f=formats.get(shape.value);
      for(const value of f.colors) color.add(new Option(value,value));
      state[colorKey]=validColor(f.id,state[colorKey],optional?"1A":"2B");
      color.value=state[colorKey];
    }
    colors();
    shape.onchange=()=>{state[shapeKey]=shape.value;colors();apply();};
    color.onchange=()=>{state[colorKey]=color.value;apply();};
  }
  function apply() {
    for(const listener of listeners) listener();
    updateLinks(sourceIndex*90,pose);
    history.replaceState(null,"",url(camera,layout,pose));
  }
  bindSurface("suelo","floor","floorColor",false);bindSurface("pared","wall","wallColor",true);
  const hashYaw=Number(pose.slice(6).split(",")[0]);
  updateLinks(pose&&Number.isFinite(hashYaw)?hashYaw:initial,pose);
  window.villa21Panorama={
    basename:base, baseImage:()=>SalonFinishes.photo(stem,"image"),
    horizontalFov:74,initialPitch:-4,defaultView:"inicio",bearings:{inicio:initial,ventanal:0,sofa:90,comedor:180,chimenea:-90},
    updateLinks, finishes:{shader:SalonFinishes.shader,connect:(gl,program,draw)=>SalonFinishes.connect(gl,program,draw,config)}
  };
})();
