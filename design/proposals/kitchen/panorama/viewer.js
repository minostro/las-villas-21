"use strict";

(() => {
  const id = key => document.getElementById(key);
  const K = KitchenFinishes, M = KitchenMaterials;
  const query = new URLSearchParams(location.search);
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(K.storageKey)) || {}; } catch {}
  if (query.has("seleccion")) {
    try {
      const incoming=K.restored(JSON.parse(query.get("seleccion")));
      if (incoming) {
        saved.selection=Object.fromEntries(Object.keys(K.initial).map(key=>[key,incoming[key]]));
        try { localStorage.setItem(K.storageKey,JSON.stringify(saved)); } catch {}
      }
    } catch { /* Invalid finish links fall back to the saved selection. */ }
    const clean=new URL(location.href);
    clean.searchParams.delete("seleccion");
    history.replaceState(null,"",clean);
  }
  let state = {...K.initial,...K.restored(saved.selection),
    finish:query.get("acabado")==="modelo"?"modelo":"foto"};
  let camera = query.get("camara")==="ventana"?"ventana":"central";
  let orientation=location.hash, side, mainPainter, renderer, lastImage, revision=0;
  const directions = {ventana:0,lavado:90,accesos:180,coccion:-90};
  const sourceSides = [
    ["ventana","10.27","Ventana y fregadero"],["lavado","10.28","Vitrina y lavado"],
    ["accesos","10.34","Accesos interiores"],["coccion","06.53","Cocción y frigorífico"]
  ];
  const original=id("original"), overlay=id("foto-original"), toggle=id("alternar-original");
  const controls=K.mountControls(patch=>change(patch));
  const gallery=kitchenGallery(
    () => ({paint:{walls:state.walls,ceiling:state.ceiling},paintedCladding:!state.wallTiled}),
    (surface,tone) => change(surface==="walls"?{walls:tone,wallTiled:false}:{ceiling:tone})
  ), plan=id("planta-actual");
  plan.width=1150;plan.height=1587;
  const renderPlan=M.fixedView(plan);
  let galleryState="", galleryTask=Promise.resolve(), planState="", planTask=Promise.resolve();
  function link(nextCamera,hash) {
    const url=new URL(location.href);
    url.searchParams.delete("mesa");
    url.searchParams.set("camara",nextCamera);
    url.hash=hash;return url;
  }
  function updateLinks(yaw,pose) {
    orientation=pose;
    const sector=((Math.round(yaw/90)%4)+4)%4;
    side=sourceSides[sector];
    id("estado").textContent=(overlay.hidden?(state.finish==="modelo"?"Modelo en 360°":"Propuesta en 360°"):"Foto original")+" · "+side[2];
    const stamp="2026-12-10 13."+side[1];
    id("foto-visita").href="#foto-"+stamp.replace(" ","-");
    id("foto-visita").textContent="Visita del 10/12/2026 · Dirección aproximada";
    if(!overlay.hidden) {
      const photo=overlay.querySelector("img");
      photo.src="../../../../site/photos/visit-2026-12-10/web/"+stamp+".webp";
      photo.alt=side[2]+" · visita del 10/12/2026";
    }
    for(const a of document.querySelectorAll("[data-camara]")) {
      const nextCamera=a.dataset.camara;
      a.href=link(nextCamera,nextCamera===camera?pose:nextCamera==="ventana"?"#accesos":"#ventana");
      if(nextCamera===camera) a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    }
  }
  function applyOriginal(visible) {
    overlay.hidden=!visible;id("vista").inert=visible;
    toggle.textContent=visible?"Volver a la propuesta":"Ver original";
    toggle.setAttribute("aria-expanded",String(visible));
  }
  toggle.hidden=false;
  toggle.onclick=()=>{applyOriginal(overlay.hidden);updateLinks(directions[side[0]],orientation);};
  id("foto-visita").onclick=()=>applyOriginal(false);
  function change(patch) {
    state={...state,...patch};
    applyOriginal(false);
    try { localStorage.setItem(K.storageKey,JSON.stringify({...saved,selection:state})); } catch {}
    updateLinks(directions[side[0]],orientation);
    refresh();
  }
  for(const a of document.querySelectorAll("[data-camara]")) a.onclick=event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
    event.preventDefault();
    const target=new URL(a.href);
    const next=a.dataset.camara;
    const moved=camera!==next;
    camera=next;applyOriginal(false);
    history.replaceState(null,"",target);
    if(moved) {
      config.defaultView=camera==="ventana"?"accesos":"ventana";
      renderer?.reset();
    }
    updateLinks(moved?directions[config.defaultView]:directions[side[0]],moved?target.hash:orientation);
    refresh();
  };
  id("restablecer").onclick=()=>change(K.initial);
  async function refresh() {
    const ticket=++revision, snapshot=state, position=camera;
    controls(snapshot);
    const stem=M.sphereName(position,snapshot);
    if(original.getAttribute("src")!==stem+".jpg") original.src=stem+".jpg";
    id("error").hidden=true;id("vista").dataset.acabado="loading";
    try {
      const key=JSON.stringify(snapshot);
      if(galleryState!==key) {galleryState=key;galleryTask=gallery(snapshot);}
      const work=[galleryTask];
      if(renderPlan && planState!==key) {
        planState=key;
        planTask=renderPlan(snapshot,"central").then(updated=>{if(updated) plan.hidden=false;});
      }
      work.push(planTask);
      if(mainPainter&&renderer) work.push(mainPainter(snapshot,position,img=>{
        if(img!==lastImage){renderer.setImage(img);lastImage=img;}
      }));
      await Promise.all(work);
      if(ticket===revision && renderer) id("vista").dataset.acabado="ready";
    } catch(error) {
      if(ticket!==revision)return;
      galleryState=planState=""; id("vista").dataset.acabado="error";
      id("error").textContent="No se pudo cargar un acabado de la cocina.";id("error").hidden=false;
      console.error(error);
    }
  }
  const config=window.villa21Panorama={
    defaultView:camera==="ventana"?"accesos":"ventana",initialPitch:-8,horizontalFov:74,bearings:directions,
    baseImage:()=>M.sphere(camera,state),updateLinks,
    finishes:{shader:M.shader,connect(gl,program,draw){mainPainter=M.painter(gl,program,draw,false);}},
    onReady(api){renderer=api;refresh();}
  };
  updateLinks(directions[config.defaultView],orientation);
  refresh();
  const anchor=id(location.hash.slice(1));if(anchor)anchor.scrollIntoView();
})();
