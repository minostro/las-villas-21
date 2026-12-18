"use strict";
// The index, tour and dedicated viewers share room destinations and ordering.
window.VillaNav = (() => {
  const root = new URL("../../",document.currentScript.src);
  const url = file => new URL(file,root).href;
  const page = document.body.dataset.page;
  const english = (page==="interiors" || page==="furniture") && new URLSearchParams(location.search).get("lang")==="en";
  const label = (es,en) => english ? en : es;
  const home = page==="home" ? "" : url("index.html");
  const index = url("site/angle-index/index.html");
  function furnitureURL(id) {
    const urlPath = url("design/proposals/furniture/index.html");
    return id ? urlPath+"#"+id : urlPath;
  }
  const editor = id => id==="cocina" ? "kitchen/panorama" : id==="salon" ? "living-room" : "house";
  function roomURL(id,photo) {
    const route = new URL(url("design/proposals/"+editor(id)+"/index.html"));
    if(photo) route.searchParams.set("foto",photo.split("/").pop().replace(/\.[^.]+$/,""));
    if(editor(id)==="house" || photo) route.hash=id;
    return route.href;
  }
  function link(text,href) {
    const a=document.createElement("a");
    a.textContent=text;a.href=href;return a;
  }
  const header=document.querySelector("body > header");
  const brand=link("Villa 21",home || "#inicio");
  brand.className="villa-logo";
  const avatar=new Image(36,36);avatar.src=url("site/room-tour/villa-21-avatar.jpg");avatar.alt="";
  brand.prepend(avatar);
  const nav=document.createElement("nav");
  nav.setAttribute("aria-label",label("Navegación principal","Main navigation"));
  const photos=link(label("Índice de vistas","Photo index"),index);
  photos.id="angle-index";
  if(page==="selector")photos.href=index+"#cocina";
  if(page==="porch")photos.href=index+"#porche";
  if(page==="index")photos.setAttribute("aria-current","page");
  const more=document.createElement("details"),summary=document.createElement("summary");
  summary.textContent=label("Menú","Menu");more.append(summary);
  const extra=document.createElement("div");
  const guide=link(label("Interiorismo","Interiors"),url("design/proposals/interiors/index.html")+(english?"?lang=en":""));
  if(page==="interiors")guide.setAttribute("aria-current","page");
  if(page==="selector")guide.hash="cocina";
  if(page==="porch")guide.hash="porche";
  const furniture=link(label("Muebles","Furniture"),furnitureURL()+(english?"?lang=en":""));
  furniture.id="furniture-index";
  if(page==="furniture") furniture.setAttribute("aria-current","page");
  if(page==="selector") furniture.href=furnitureURL("cocina");
  if(page==="porch") furniture.href=furnitureURL("porche");
  extra.append(guide,furniture,link(label("Plantas en 3D","3D floors"),home+"#plantas-3d"),
    link(label("Muestras TERRA","TERRA samples"),url("design/proposals/kitchen/selector/muestras/fisicas/index.html")),
    link(label("Planos","Plans"),url("plans/dimensioned-floor-plans.pdf")),link("Dossier",url("design/dossiers/villa-21-current.pdf")));
  const narrow=matchMedia("(max-width: 850px)");
  function collapse() {
    more.open=!narrow.matches;
    summary.hidden=!narrow.matches;
  }
  collapse(); narrow.addEventListener("change",collapse);
  more.append(extra);
  nav.append(link(label("Estancias","Rooms"),home+"#estancias"),photos,more);
  header.className="villa-header";
  header.replaceChildren(brand,nav);
  document.addEventListener("click",e=>{
    if(narrow.matches && !summary.contains(e.target))more.open=false;
  });
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape" && narrow.matches && more.open){more.open=false;summary.focus();}
  });
  more.addEventListener("focusout",e=>{
    if(narrow.matches && e.relatedTarget && !more.contains(e.relatedTarget))more.open=false;
  });

  function picker(select,onchange) {
    const groups=new Map();
    for(const r of visitCatalog.rooms){
      if(!groups.has(r.level)){
        const group=document.createElement("optgroup");
        group.label=r.level;groups.set(r.level,group);select.append(group);
      }
      groups.get(r.level).append(new Option(r.name,r.id));
    }
    select.onchange=()=>onchange(select.value);
  }

  function jump(target) {
    if(!target)return;
    target.tabIndex=-1;target.focus({preventScroll:true});
    target.scrollIntoView({block:"start"});
  }
  function sectionButtons() {
    const row=document.createElement("nav");
    row.className="villa-sections";
    row.setAttribute("aria-label","Secciones de la estancia");
    document.querySelector("main").appendChild(row);
    const actions=page==="house" ? ["#pictures","#room-gallery","#medidas"] : [".visor","#referencias","#planos"];
    for(const [i,label] of ["Vista","Fotos","Medidas y planos"].entries()){
      const button=document.createElement("button");
      button.type="button";button.textContent=label;
      button.onclick=()=>jump(document.querySelector(actions[i]));
      row.append(button);
    }
    const floor=link("Planta en 3D",roomURL("vestibulo"));
    const inventory=link("Muebles",furnitureURL());
    inventory.className="room-furniture";
    row.append(inventory,floor);
    const end=document.createElement("nav");
    end.className="villa-end";end.setAttribute("aria-label","Recorrido por las estancias");
    document.querySelector("main").append(end);
    let current;
    return (id,levelMode=false)=>{
      if(current===id+"-"+levelMode)return;
      current=id+"-"+levelMode;
      const rooms=visitCatalog.rooms,i=rooms.findIndex(r=>r.id===id);
      const r=rooms[i];
      photos.href=index+"#"+id;
      inventory.href=furniture.href=furnitureURL(id);
      guide.hash=id;
      row.children[1].textContent="Fotos · "+r.angles.length;
      row.children[2].hidden=id==="salon" && page==="house";
      const toFloor=new URL(roomURL(editor(id)==="house"?id:"vestibulo"));
      toFloor.searchParams.set("modelo","planta");
      floor.href=toFloor.href;
      if(page==="house" && levelMode){
        floor.textContent="Ver estancia";floor.href=roomURL(id);
      }else floor.textContent="Planta en 3D";
      end.replaceChildren();
      if(i>0)end.append(link("← "+rooms[i-1].name,roomURL(rooms[i-1].id)));
      const top=document.createElement("button");
      top.type="button";top.textContent="Volver arriba ↑";top.onclick=()=>jump(document.querySelector("main"));
      end.append(top);
      if(i<rooms.length-1)end.append(link(rooms[i+1].name+" →",roomURL(rooms[i+1].id)));
    };
  }
  let update;
  if(page==="house" || page==="salon" || page==="cocina"){
    update=sectionButtons();
    const bar=document.querySelector(".villa-sections");
    if(page==="house")document.getElementById("brief").after(bar);
    else {
      const h=document.querySelector("h1"),group=document.createElement("div");
      group.className="villa-heading";h.before(group);
      const select=document.createElement("select"),label=document.createElement("label");
      picker(select,id=>location.assign(roomURL(id)));
      select.value=page;
      label.append("Cambiar de estancia",select);
      group.append(h,label);group.after(bar);
      window.addEventListener("pageshow",()=>{select.value=page;});
      update(page);
    }
  }
  return {roomURL,furnitureURL,picker,jump,update};
})();
