"use strict";
(()=>{
  const M=StudioModel,P=StudioPlan,{esc,fmt}=P;
  const $=id=>document.getElementById(id),all=s=>document.querySelectorAll(s);
  const params=new URLSearchParams(location.search),request=params.get("room");
  const roomId=Object.hasOwn(M.rooms,request)?request:"invitados";
  $("furniture-inventory").hash=roomId;
  const config=M.rooms[roomId],record=FloorSurvey.rooms[roomId];
  const plan=$("plan"),canvas=$("scene"),editor=$("editor"),key="villa21.studio."+roomId+".v1";
  document.title="Diseño 3D · "+config.title+" · Villa 21";
  for(const [value,room] of Object.entries(M.rooms))$("room").add(new Option(room.title,value,false,value===roomId));
  $("room").onchange=e=>{
    const url=new URL(location.href);
    url.searchParams.delete("propuesta");
    url.searchParams.set("room",e.target.value);
    location.assign(url);
  };
  window.addEventListener("pageshow",()=>{$("room").value=roomId});
  const paths={
    move:"M12 2V22M2 12H22M9 5L12 2 15 5M9 19L12 22 15 19M5 9L2 12 5 15M19 9L22 12 19 15",resize:"M4 20L20 4M11 4H20V13M4 11V20H13",
    plus:"M12 5V19M5 12H19",minus:"M5 12H19",menu:"M3 7H10L12 4H21V20H3ZM3 9H21",
    undo:"M9 4 3 10 9 16M3 10H15Q21 10 21 16V19",redo:"M15 4 21 10 15 16M21 10H9Q3 10 3 16V19",
    split:"M3 4H21V20H3ZM12 4V20",plan:"M10 3H3V21H21V3H16M3 14H11V21M15 12H21",
    cube:"M12 2 22 7.5V16.5L12 22 2 16.5V7.5ZM2 7.5 12 13 22 7.5M12 13V22",
    eye:"M2 12Q12 -2 22 12 12 26 2 12ZM15 12a3 3 0 1 0 -6 0 3 3 0 1 0 6 0",
    wall:"M2 20H22M4 20V4H20V20M8 9H16V15H8ZM12 9V15",
    photo:"M3 4H21V20H3ZM3 17 9 11 13 15 16 12 21 17M17 8a1 1 0 1 0 -2 0 1 1 0 1 0 2 0",
    compare:"M2 5H9V19H2ZM15 5H22V19H15ZM12 2V22",
    help:"M22 12a10 10 0 1 1 -20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3Q12 13 12 14M12 17H12.1",
    ruler:"M2 16 16 2 22 8 8 22ZM6 12 9 15M10 8 12 10M14 4 17 7",
    magnet:"M4 3H9V13a3 3 0 0 0 6 0V3H20V13a8 8 0 0 1 -16 0ZM4 8H9M15 8H20",
    fit:"M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15",
    turn:"M4 4V10H10M4 10a8.5 8.5 0 1 1 1 7",
    check:"M22 12a10 10 0 1 1 -20 0 10 10 0 1 1 20 0M7.5 12 11 15.5 17 9",
    sheet:"M5 2H14L19 7V22H5ZM14 2V7H19M9 12H15M9 16H13",
    chair:"M6 12V3H18V12M4 12H20V16H4ZM6 16V21M18 16V21",
    paint:"M3 3H18V10H3ZM18 6H21V13H11V16M10 16H12V22H10Z",
    close:"M5 5 19 19M19 5 5 19",warning:"M12 3 22 21H2ZM12 9V14M12 17H12.1"
  };
  const icon=k=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
  all("[data-icon]").forEach(b=>b.insertAdjacentHTML("afterbegin",icon(b.dataset.icon)));
  let timeout;
  function notify(message){
    clearTimeout(timeout);$("toast").textContent=message;$("toast").hidden=false;
    timeout=setTimeout(()=>$("toast").hidden=true,3400);
  }
  const base=M.validate(M.fromSurvey(roomId,record));
  function restore(){
    try{
      const stored=localStorage.getItem(key);
      if(stored)return M.book(base,JSON.parse(stored));
      const study=JSON.parse(localStorage.getItem("villa21.room-studies.v1."+roomId));
      if(study?.settings){
        const b=M.book(M.validate(M.fromSurvey(roomId,record,study.settings)));
        b.reference=structuredClone(base);return b;
      }
    }catch{notify("No se pudo leer el diseño local. Se muestra la distribución de referencia.")}
    return M.book(base);
  }
  const book=restore(),data=book.data,design=()=>data.designs[data.active];
  const initial=()=>book.current.items.find(o=>o.kind==="bed")?.id??
    book.current.items.find(o=>!o.fixed&&o.kind!=="partition")?.id;
  let renovation=false;
  let id=initial(),tab="items",mode="split",view=0,wall=null,against=-1,scene;
  let photoDirection,transform="move",catalog=false,snap=true,measure=false,ruler=[],zoom=1,cx=0,cy=0,drag=null;
  const item=s=>s.items.find(o=>o.id===id),hole=s=>s.holes.find(o=>o.id===id);
  const movable=o=>o&&!o.fixed&&!o.locked;
  const option=(v,name,sel)=>`<option value="${esc(v)}"${v===sel?' selected':''}>${esc(name)}</option>`;
  const press=(b,v)=>b.setAttribute("aria-pressed",String(v));
  function save(){
    try{
      localStorage.setItem(key,JSON.stringify(data));$("saved").textContent="Guardado local";
    }catch{$("saved").textContent="Sin guardar";notify("No se ha podido guardar en el navegador. Exporta tu diseño.")}
  }
  function versions(){
    $("versions").innerHTML=data.designs.map((d,i)=>option(i,d.name,data.active)).join("");
    if(against===data.active||!data.designs[against])against=-1;
    $("against").innerHTML=option(-1,"Distribución original",against)+data.designs.map((d,i)=>i===data.active?"":option(i,d.name,against)).join("");
  }
  try{scene=StudioScene(canvas,roomId)}catch(e){console.error(e);$("noGL").hidden=false;$("orbit").hidden=true}
  const textures=new Map();
  function tile(sel){
    if(!sel?.active)return;
    const k=JSON.stringify(sel);
    if(!textures.has(k)){
      textures.set(k,null);
      RoomSurfaceGL.tile(sel).then(({image,metres})=>{
        if(!textures.has(k))return;
        textures.set(k,{image,key:k,w:metres[0]*100,d:metres[1]*100,src:image.toDataURL("image/jpeg",.85)});
        redraw();
      }).catch(e=>{console.error(e);notify("No se pudo cargar la textura TERRA.")});
      if(textures.size>10)textures.delete(textures.keys().next().value);
    }
    return textures.get(k);
  }
  const area=s=>"≈ "+(s.w*s.d/10000).toFixed(2).replace(".",",")+" m²";
  let frame;
  function redraw(){
    cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>draw(drag?.draft||book.current));
  }
  function draw(s){
    const tiles={floor:tile(s.floor),wall:tile(s.wall)};
    const bedGap=$("bed-gap");
    if(bedGap){
      const message=bedClearance(s);
      if(bedGap.textContent!==message)bedGap.textContent=message;
    }
    const compare=mode==="compare"?(data.designs[against]?.room||book.reference):null;
    if(!$("draft").hidden){
      $("plan-title").textContent=mode==="compare"?design().name:"Planta · cm";
      $("area").textContent=area(s);
      P.draw(plan,s,{id,tab,wall,zoom,cx,cy,ruler,floor:tiles.floor,compare,ray:mode==="photos"?photoDirection:null});
    }
    if(!$("preview").hidden)scene?.set(s,id,mode,view,tiles,drag?.kind==="object"&&!!drag.draft);
    if(compare){
      const other=compare;
      $("otherArea").textContent=area(other);
      P.draw($("secondPlan"),other,{readonly:true,zoom,cx,cy,compare:s,floor:tile(other.floor)});
    }
    const issues=M.issues(s);
    $("issues").classList.toggle("warn",!!issues.length);
    $("issues").innerHTML=issues.length?icon("warning")+issues.length+(issues.length===1?" aviso":" avisos"):icon("check")+"Sin cruces";
    const gesture=transform==="rotate"?"Arrastra una pieza de lado a lado para girarla":transform==="resize"?"Arrastra en horizontal para el ancho y en vertical para el fondo":"";
    const editing=tab==="items"&&["split","model","plan"].includes(mode);
    const fixedHint=renovation?"Elemento fijo · Pulsa Supr para retirarlo":"Elemento fijo · Activa Modo reforma para retirarlo";
    $("hint").textContent=measure&&!$("draft").hidden?"Marca dos puntos en el plano · Esc para salir":
      editing&&item(s)?.fixed?fixedHint:editing&&!s.items.some(o=>o.kind!=="partition")?"Añade muebles o recupera los originales":
      gesture&&!$("transform").hidden?gesture:
      ({walk:"Arrastra para mirar · WASD para caminar",elevation:"Alzado sin muebles en primer plano · Arrastra para encuadrar",photos:"Flecha de cámara aproximada · Pulsa la foto para ampliar",compare:"Misma escala · Edita la propuesta activa",model:"Arrastra un mueble para moverlo o el fondo para girar"})[mode]||
      (tab==="room"?"Arrastra un muro o un hueco en el plano":"Arrastra para mover · Esquinas para cambiar el tamaño");
    $("undo").disabled=!book.canUndo;$("redo").disabled=!book.canRedo;
  }
  function refresh(){versions();inspector();redraw()}
  // Preserve the control under the pointer when a number commits on blur.
  // Replacing the inspector there also discards the following click or Tab.
  function wardrobeText(s,o){
    const gap=M.wardrobeGap(s,o);
    return gap==null?"":"Paso junto al armario cerrado · ≈ "+gap+" cm";
  }
  function updateFields(s){
    if($("wardrobe"))$("wardrobe").textContent=wardrobeText(s,item(s));
    for(const input of editor.querySelectorAll('input[type=number]')){
      const {prop,room,opening}=input.dataset;
      const n=room?s[room]:prop?item(s)?.[prop]:hole(s)?.[opening];
      if(n!=null)input.value=Number(n.toFixed(1));
    }
    const o=item(s);
    if(o){
      const values=Object.values(M.gaps(s,o));
      editor.querySelectorAll(".gap b").forEach((el,i)=>el.textContent=values[i]);
    }
    for(const b of editor.querySelectorAll("[data-hole]")){
      const h=s.holes.find(p=>p.id===b.dataset.hole);
      if(h)b.textContent=(h.kind==="door"?"Puerta":"Ventana")+" · "+fmt(h.w);
    }
    for(const b of editor.querySelectorAll("[data-panel]")){
      const p=s.items.find(obj=>obj.id===b.dataset.panel);
      if(p)b.textContent="Tabique · "+fmt(p.w)+" × "+fmt(p.d)+" cm";
    }
  }
  function edit(fn,updateNumbers=false){
    const s=structuredClone(book.current);
    try{fn(s);book.commit(s);save()}
    catch(e){notify(e.message)}
    if(updateNumbers)updateFields(book.current);else inspector();
    redraw();
  }
  function step(direction){
    book[direction]();save();refresh();
  }
  $("undo").onclick=()=>step("undo");$("redo").onclick=()=>step("redo");
  function switchDesign(){
    renovation=false;id=initial();catalog=false;tab="items";editor.scrollTop=0;fitPlan();save();refresh();
  }
  $("versions").onchange=e=>{book.select(Number(e.target.value));switchDesign()};
  $("against").onchange=e=>{against=Number(e.target.value);redraw()};
  const views=M.cameras(record);
  const {photos,minute}=config;
  $("photos").innerHTML=photos.map(([n,label])=>option(n,label,photos[0][0])).join("");
  function photo(){
    const n=$("photos").value,stamp="2026-12-10 13."+minute+"."+n;
    const guide=houseCameraGuide[roomId][stamp+".webp"];
    photoDirection=guide.points?{...M.direction(record,guide.points),id:n}:null;
    $("photo").src="../../../site/photos/visit-2026-12-10/web/"+stamp+".webp";
    $("photo").alt=config.title+" · "+$("photos").selectedOptions[0].textContent;
    $("source").textContent="10 dic 2026 · 13:"+minute+":"+n+" · "+guide.note;
    redraw();
  }
  $("photos").onchange=photo;
  function tool(name){
    transform=name;
    all("[data-transform]").forEach(b=>press(b,b.dataset.transform===transform));
    redraw();
  }
  all("[data-transform]").forEach(b=>b.onclick=()=>tool(b.dataset.transform));
  function setMode(next){
    mode=next;view=0;tool("move");$("transform").hidden=!["split","model"].includes(mode);
    all("[data-mode]").forEach(b=>press(b,b.dataset.mode===mode));
    $("panes").classList.toggle("dual",["split","photos","compare"].includes(mode));
    $("draft").hidden=["model","walk","elevation"].includes(mode);
    $("preview").hidden=["plan","photos","compare"].includes(mode);
    $("evidence").hidden=mode!=="photos";$("other").hidden=mode!=="compare";
    if(mode==="photos")photo();
    // Furniture may be gone in the proposal. Original captions stay with the source photo.
    const cameras=mode==="walk"?views.map((c,i)=>config.directions[i]||c.name):mode==="elevation"?config.walls:[];
    $("showSource").hidden=mode!=="walk";
    $("camera").hidden=!cameras.length;
    $("camera").innerHTML=cameras.map((name,i)=>option(i,name,view)).join("");
    $("view-title").textContent=mode==="walk"?"Recorrido":mode==="elevation"?"Alzado":"Modelo 3D";
    redraw();
  }
  all("[data-mode]").forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
  $("camera").onchange=e=>{view=Number(e.target.value);redraw()};
  for(const [k,dir] of [["left",-1],["right",1]]){
    $(k).onclick=()=>{
      if(mode==="elevation"){view=(view+dir+4)%4;$("camera").value=view;redraw()}
      else scene?.turn(dir*(mode==="walk"?40:62),0);
    };
  }
  function approach(k){
    if(mode==="walk")scene?.move(0,k>1?18:-18);
    else scene?.scale(k);
  }
  $("far").onclick=()=>approach(1/1.16);$("near").onclick=()=>approach(1.16);
  $("resetView").onclick=()=>scene?.reset();
  canvas.onwheel=e=>{e.preventDefault();approach(e.deltaY>0?.93:1/.93)};
  function fitPlan(){zoom=1;cx=0;cy=0;ruler=[];redraw()}
  function scalePlan(factor){zoom=M.clamp(zoom*factor,.6,4);redraw()}
  all("[data-zoom]").forEach(b=>b.onclick=()=>b.dataset.zoom==="fit"?fitPlan():scalePlan(b.dataset.zoom==="in"?1.2:1/1.2));
  plan.onwheel=e=>{e.preventDefault();scalePlan(e.deltaY>0?.93:1/.93)};
  function measuring(on){
    measure=on;ruler=[];press($("measure"),on);plan.classList.toggle("measuring",on);redraw();
  }
  $("measure").onclick=()=>measuring(!measure);
  $("snap").onclick=()=>{snap=!snap;press($("snap"),snap);notify(snap?"Ajuste magnético activado":"Movimiento libre")};

  const numeric=(type,obj,fields,disabled=false)=>`<div class="fields">${fields.map(([k,label])=>
    `<label>${label}<div class="num"><input type="number" step="any" inputmode="decimal" data-${type}="${k}" value="${Number(obj[k].toFixed(1))}" ${disabled?"disabled":""}><span>${k==="a"?"°":"cm"}</span></div></label>`).join("")}</div>`;
  const action=(name,label,cls="",disabled=false)=>`<button id="${name}" class="${cls}" ${disabled?"disabled":""}>${label}</button>`;
  const finishes={original:"Original",linen:"Lino",sage:"Salvia",clay:"Arcilla",oak:"Roble",walnut:"Nogal"};
  const units=[["w","Ancho"],["d","Fondo"],["h","Alto"],["a","Giro"],["x","Centro X"],["y","Centro Y"]];
  function furniture(s,o){
    const isPanel=o.kind==="partition";
    if(o.fixed){
      const detail=o.kind==="desk"?
        `<p>Tablero de ${fmt(o.w)} × ${fmt(o.d)} cm a ${fmt(o.h)} cm del suelo.</p>
        <p class="hint">Con las dos estanterías laterales, la altura estimada es de ${fmt(o.h+123)} cm. Mide los laterales y la apertura de la ventana antes de modificar el conjunto.</p>`:
        `<p>${fmt(o.w)} × ${fmt(o.d)} × ${fmt(o.h)} cm</p><p class="hint">Altura al suelo de ${fmt(o.z)} cm.</p>`;
      return `<div class="block"><h3>${esc(o.label)} · Fijo</h3>${detail}
        ${renovation?action("remove","Retirar de la propuesta","danger",o.locked):
          '<p class="hint">Activa <b>Modo reforma</b> para retirar esta pieza.</p>'}</div>`;
    }
    const gaps=M.gaps(s,o);
    return `<div class="block"><div class="row"><h2>${isPanel?"Tabique":M.kinds[o.kind][0]}</h2>
      ${action("lock",o.locked?"Desbloquear":"Bloquear")}</div>
      ${numeric("prop",o,isPanel?units.filter(([k])=>k!=="h"):units,o.locked)}
      <div class="actions">${action("rotate",icon("turn")+"90°","",o.locked)}${action("copy","Duplicar")}
${action("remove","Eliminar","danger",o.locked)}</div></div>
      ${isPanel?"":`<div class="block"><div class="row"><h3>Acabado</h3><span class="hint">${finishes[o.finish]}</span></div>
      <div class="swatches">${Object.entries(finishes).map(([k,label])=>
        `<button data-finish="${k}" aria-pressed="${o.finish===k}" title="${label}" aria-label="${label}" style="background:${P.colors[k]||'linear-gradient(120deg,#e9dfcf 48%,#ac725b 49%)'}"></button>`).join("")}</div></div>`}
      <div class="block"><h3>Espacio libre · cm</h3><div class="gap">
        ${["Izq.","Dcha.","Arriba","Abajo"].map((label,i)=>`<span>${label}<b>${Object.values(gaps)[i]}</b></span>`).join("")}
      </div><p id="wardrobe">${wardrobeText(s,o)}</p><p class="hint">Distancias aproximadas desde los bordes de la pieza, según los ejes del plano.</p></div>`;
  }
  function renovationPanel(s,count){
    const hasWindow=s.holes.some(h=>h.kind==="window");
    const missing=M.missing(s,book.reference).length+Number(hasWindow&&!s.dressing);
    return `<div class="renovation">
      <button type="button" id="renovation" role="switch" aria-checked="${renovation}">Modo reforma</button>
      ${renovation?`<p class="hint">Puedes retirar elementos fijos de esta propuesta. El original se conserva.</p>
        ${hasWindow?`<label><input id="dressing" type="checkbox" ${s.dressing?"checked":""}>${config.dressing}</label>`:""}
        ${action("empty","Vaciar habitación","danger",!count&&!(hasWindow&&s.dressing))}`:""}
      ${missing?action("recover",icon("undo")+"Recuperar originales ("+missing+")"):""}
    </div>`;
  }
  function bedClearance(s){
    const gaps=s.items.filter(o=>o.kind==="wallbed").map(o=>M.gaps(s,o).right);
    return gaps.length?"Paso mínimo frente a las camas · ≈ "+Math.min(...gaps)+" cm":"";
  }
  function bedControls(s){
    const beds=s.items.filter(o=>o.kind==="wallbed");
    if(!beds.length)return "";
    return `<div class="block wall-beds">
      <div class="row"><h3>Camas abatibles</h3><span class="tag">Propuesta</span></div>
      ${beds.map(o=>`<div class="row"><span>${esc(o.label)}</span>
        <button data-fold="${o.id}" aria-label="${o.down?"Subir":"Bajar"} · ${esc(o.label)}">${o.down?"Subir":"Bajar"}</button></div>`).join("")}
      <p id="bed-gap" aria-live="polite">${bedClearance(s)}</p>
      <p class="hint"><a href="https://www.mueblesraquel.es/tienda/cama-abatible-vertical-modelo-londres/" target="_blank" rel="noopener noreferrer">Londres · 80 × 190 cm</a> · Fondo de 40 cm plegada y 211 cm abierta. Hay que retirar el cuadro y comprobar la pared, el ventilador y las puertas del armario.</p>
    </div>`;
  }
  function inventory(s){
    const choices=s.items.filter(o=>o.kind!=="partition");
    const current=choices.find(o=>o.id===id);
    const top=(catalog?"":bedControls(s))+`<div class="block">${action("add",icon(catalog?"close":"plus")+(catalog?"Cerrar catálogo":"Añadir mueble"),"primary")}
      ${catalog?"":renovationPanel(s,choices.length)}
      ${catalog?`<p class="hint">Pulsa para colocar o arrastra al plano o al modelo 3D.</p><div class="catalog">
        ${Object.keys(M.kinds).slice(0,10).map(k=>{
          const [name,w,d]=M.kinds[k];
          return `<button data-add="${k}" draggable="true">${P.icon(k)}${name}<span>${w} × ${d} cm</span></button>`;
        }).join("")}</div>`:`<div class="row"><span class="tag">Selección</span><span class="hint">${choices.length} ${choices.length===1?"elemento":"elementos"}</span></div>
        <select id="objects" aria-label="Elemento seleccionado" ${choices.length?"":"disabled"}>${option("",choices.length?"Seleccionar…":"Sin muebles",current?"-":"")}${choices.map(o=>option(o.id,o.label+(o.fixed?" · Fijo":o.locked?" · Bloqueado":""),id)).join("")}</select>`}</div>`;
    if(catalog)return top;
    if(current)return top+furniture(s,current);
    return top+`<p class="hint">${choices.length?"Selecciona un mueble en el plano o en el modelo para ajustarlo.":"Añade un mueble del catálogo o recupera las piezas originales."}</p>`;
  }
  const sides=side=>config.walls.map((name,i)=>option(i,name,side)).join("");
  function architecture(s){
    const selected=hole(s),panel=item(s);
    const list=s.holes.map(h=>`<button data-hole="${h.id}" class="${h.id===id?"active":""}">${h.kind==="door"?"Puerta":"Ventana"} · ${fmt(h.w)}</button>`);
    return `<div class="block"><h2>Estancia</h2><p class="hint">Medidas interiores estimadas del plano. Los cambios se guardan solo en esta propuesta.</p>
      ${numeric("room",s,[["w","Ancho"],["d","Fondo"],["h","Altura"],["thick","Grosor de muro"]])}
      <p class="hint">Arrastra un muro en el plano para cambiar sus dimensiones. Comprueba después los huecos.</p></div>
      <div class="block"><h3>Puertas y ventanas</h3><div class="actions">${list.join("")}</div>
      ${selected?`<label>Pared<select id="side">${sides(selected.side)}</select></label>
        ${numeric("opening",selected,[["start",selected.side%2?"Desde arriba":"Desde la izquierda"],["w","Ancho"],["h","Altura"],...(selected.kind==="window"?[["sill","Antepecho"]]:[])])}
        <div class="actions">${selected.kind==="door"?action("hinge","Invertir giro"):""}${action("remove","Quitar hueco","danger")}</div>`:""}
        <div class="actions">${action("door","+ Puerta") + action("window","+ Ventana")}</div>
      </div><div class="block"><h3>Divisiones interiores</h3>
      ${action("partition",icon("plus")+" Añadir tabique")}
      ${s.items.filter(o=>o.kind==="partition").map(o=>`<button data-panel="${o.id}" class="${o.id===id?"active":""}">Tabique · ${fmt(o.w)} × ${fmt(o.d)} cm</button>`).join("")}</div>
      ${panel?.kind==="partition"?furniture(s,panel):""}`;
  }
  let paint;
  function surfaces(s){
    if(!$("floor")){
      editor.innerHTML=`<div class="block room-paint"><h2>Pintura</h2><fieldset data-paint="walls"><legend>Paredes</legend></fieldset><fieldset data-paint="ceiling"><legend>Techo</legend></fieldset></div><div id="floor"></div><div id="wall"></div>`;
      paint={};
      for(const el of all("[data-paint]")){
        const k=el.dataset.paint;paint[k]=RoomPaint.bind(el,tone=>edit(d=>d.paint[k]=tone));
      }
    }
    for(const k of ["walls","ceiling"])paint[k](s.paint[k]);
    for(const k of ["floor","wall"])TerraPicker.render($(k),s[k],{
      label:k==="floor"?"Suelo TERRA":"Pared TERRA",toggle:k==="wall"?config.tileLabel:undefined,
      onChange:patch=>edit(d=>d[k]=TerraPicker.change(d[k],patch))
    });
  }
  function inspector(){
    all("[data-tab]").forEach(b=>press(b,b.dataset.tab===tab));
    const scroll=editor.scrollTop,s=book.current;
    if(tab==="finishes")surfaces(s);
    else editor.innerHTML=tab==="room"?architecture(s):inventory(s);
    editor.scrollTop=scroll;
  }
  function select(next,section=tab){
    if(section!==tab)tool("move");
    id=next;tab=section;catalog=false;editor.scrollTop=0;inspector();redraw();
  }
  all("[data-tab]").forEach(b=>b.onclick=()=>{
    const t=b.dataset.tab;
    const o=item(book.current);
    select(t==="room"?(hole(book.current)?.id||null):t==="items"?(o&&o.kind!=="partition"?id:initial()):null,t);
  });
  function add(kind,point,copy){
    const o=copy?{...copy,id:M.uid(),locked:false}:M.make(kind);
    if(kind==="partition")o.h=book.current.h;
    const stem=copy?o.label.replace(/ · \d+$/,""):o.label;
    let n=2;while(book.current.items.some(p=>p.label===o.label))o.label=stem.slice(0,90)+" · "+n++;
    edit(s=>M.insert(s,o,point,snap));
    if(book.current.items.some(p=>p.id===o.id))select(o.id,kind==="partition"?"room":"items");
  }
  function remove(){
    const o=item(book.current);
    if(!M.canRemove(o,renovation)&&!hole(book.current))return;
    edit(s=>{s.items=s.items.filter(p=>p.id!==id);s.holes=s.holes.filter(p=>p.id!==id)});
    select(tab==="items"&&!o?.fixed?initial():null);
  }
  function rotate(){
    if(movable(item(book.current)))edit(s=>item(s).a=(item(s).a+90)%360);
  }
  function newOpening(kind){
    const side=wall??(kind==="door"?0:2),length=M.length(book.current,side);
    const o={id:M.uid(),kind,side,start:Math.round((length-80)/2),w:80,h:kind==="door"?204:115,sill:kind==="door"?0:85,reverse:false};
    edit(s=>s.holes.push(o));select(o.id,"room");
  }
  editor.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b||b.disabled)return;
    const {add:kind,finish,hole:opening,panel}=b.dataset;
    if(b.dataset.fold){
      const bedId=b.dataset.fold;
      edit(s=>{
        const bed=s.items.find(o=>o.id===bedId&&o.kind==="wallbed");
        if(bed)bed.down=!bed.down;
      });
      editor.querySelector('[data-fold="'+bedId+'"]')?.focus({preventScroll:true});
      return;
    }
    if(kind)return add(kind);
    if(finish)return edit(s=>item(s).finish=finish);
    if(opening||panel)return select(opening||panel,"room");
    switch(b.id){
      case "add":catalog=!catalog;editor.scrollTop=0;inspector();break;
      case "rotate":rotate();break;
      case "lock":edit(s=>item(s).locked=!item(s).locked);break;
      case "copy":add(item(book.current).kind,null,item(book.current));break;
      case "remove":remove();break;
      case "renovation":
        renovation=!renovation;inspector();$("renovation").focus({preventScroll:true});break;
      case "empty":confirmEmpty();break;
      case "recover":showRecovery();break;
      case "hinge":edit(s=>hole(s).reverse=!hole(s).reverse);break;
      case "door":case "window":newOpening(b.id);break;
      case "partition":add("partition");break;
    }
  });
  editor.addEventListener("keydown",e=>{
    if(e.key==="Enter"&&e.target.type==="number"){e.preventDefault();e.target.blur()}
  });
  editor.addEventListener("change",e=>{
    const el=e.target,{prop,room,opening}=el.dataset;
    if(el.id==="objects")return select(el.value,"items");
    if(el.id==="dressing"&&renovation){
      edit(s=>s.dressing=el.checked);$("dressing").focus({preventScroll:true});return;
    }
    if(el.id==="side")return edit(s=>hole(s).side=wall=Number(el.value));
    if(!prop&&!room&&!opening)return;
    const value=el.valueAsNumber;
    edit(s=>{
      if(!Number.isFinite(value))throw Error("Introduce una medida.");
      if(prop)item(s)[prop]=prop==="a"?value%360:value;
      if(room)s[room]=value;
      if(opening)hole(s)[opening]=value;
    },true);
  });
  const transfer="application/x-villa21";
  editor.ondragstart=e=>{
    const b=e.target.closest("[data-add]");
    if(b){e.dataTransfer.setData(transfer,b.dataset.add);e.dataTransfer.effectAllowed="copy"}
  };
  for(const el of [plan,canvas]){
    el.ondragover=e=>{if(e.dataTransfer.types.includes(transfer))e.preventDefault()};
    el.ondrop=e=>{
      e.preventDefault();
      const k=e.dataTransfer.getData(transfer);
      if(!Object.keys(M.kinds).slice(0,10).includes(k))return;
      if(el===canvas&&mode!=="model"&&mode!=="split")return notify("Para colocar muebles, elige Plano o 3D.");
      add(k,el===plan?P.point(plan,e):scene?.floor(e));
    };
  }

  // The draft only becomes one history entry on pointerup. Keep the starting
  // screen transform so the plan can change size during a wall drag.
  function begin(el,e,kind,point,extra={}){
    el.setPointerCapture(e.pointerId);
    drag={el,kind,point,pointer:e.pointerId,x:e.clientX,y:e.clientY,cx,cy,...extra};
  }
  plan.onpointerdown=e=>{
    if(e.button!==0||drag)return;
    const point=P.point(plan,e);
    if(measure){
      ruler=ruler.length===1?[ruler[0],point]:[point];redraw();return;
    }
    const group=e.target.closest("[data-id]"),edge=e.target.closest("[data-wall]");
    const s=book.current,inv=plan.getScreenCTM().inverse();
    if(edge&&tab==="room"){
      wall=Number(edge.dataset.wall);select(null,"room");
      return begin(plan,e,"wall",point,{inv});
    }
    if(group){
      const next=group.dataset.id,o=s.items.find(p=>p.id===next);
      const section=!o||o.kind==="partition"?"room":"items";
      const canMove=tab===section&&(movable(o)||!o);
      select(next,section);
      if(canMove)begin(plan,e,o?"object":"opening",point,{inv,resize:e.target.dataset.handle});
    }else begin(plan,e,"pan",point,{inv});
  };
  canvas.onpointerdown=e=>{
    if(!scene||e.button!==0||drag)return;
    const next=["split","model"].includes(mode)&&scene.pick(e);
    if(next){
      const o=book.current.items.find(p=>p.id===next);
      const section=o.kind==="partition"?"room":"items",move=tab===section&&movable(o);
      select(next,section);
      if(move)return begin(canvas,e,"object",scene.floor(e),{transform});
    }
    begin(canvas,e,"turn");
  };
  function movePointer(e){
    const g=drag;
    if(!g||g.pointer!==e.pointerId)return;
    if(g.kind==="turn"){
      scene.turn(e.clientX-g.x,e.clientY-g.y);g.x=e.clientX;g.y=e.clientY;return;
    }
    const p=g.inv?new DOMPoint(e.clientX,e.clientY).matrixTransform(g.inv):null;
    const xy=p?[p.x,p.y]:scene.floor(e);if(!xy||!g.point)return;
    const [x,y]=xy,dx=Math.round(x-g.point[0]),dy=Math.round(y-g.point[1]);
    if(g.kind==="pan"){cx=g.cx-dx;cy=g.cy-dy;redraw();return}
    const s=structuredClone(book.current);
    if(g.kind==="wall"){
      const k=wall%2?"w":"d",delta=[-dy,dx,dy,-dx][wall];
      const diff=M.clamp(s[k]+delta,150,1500)-s[k];s[k]+=diff;
      if(wall===0||wall===3){
        for(const o of s.items)if(!o.locked)o[wall?"x":"y"]+=diff;
        for(const h of s.holes)if(h.side%2!==wall%2)h.start+=diff;
      }
    }else if(g.kind==="opening"){
      const h=hole(s);h.start+=h.side%2?dy:dx;
    }else{
      const o=item(s);
      if(g.transform==="rotate"){
        const step=snap&&!e.altKey?15:1;
        o.a=Math.round((o.a+e.clientX-g.x)/step)*step%360;
      }else if(g.transform==="resize"){
        o.w=M.clamp(Math.round(o.w+e.clientX-g.x),20,1500);
        o.d=M.clamp(Math.round(o.d+g.y-e.clientY),o.kind==="partition"?4:["bed","double"].includes(o.kind)?75:12,1500);
      }else if(g.resize){
        const c=Math.cos(M.rad(o.a)),sn=Math.sin(M.rad(o.a));
        o.w=M.clamp(Math.round(2*Math.abs((x-o.x)*c+(y-o.y)*sn)),20,1500);
        o.d=M.clamp(Math.round(2*Math.abs((y-o.y)*c-(x-o.x)*sn)),o.kind==="partition"?4:["bed","double"].includes(o.kind)?75:12,1500);
      }else M.place(s,o,o.x+dx,o.y+dy,snap&&!e.altKey);
    }
    g.draft=M.fit(s);
    updateFields(s);
    redraw();
  }
  function end(e,keep){
    if(!drag||e&&drag.pointer!==e.pointerId)return;
    const g=drag;drag=null;
    if(g.el.hasPointerCapture(g.pointer))g.el.releasePointerCapture(g.pointer);
    if(g.draft&&keep){
      try{book.commit(g.draft);save()}catch(err){notify(err.message)}
    }
    if(g.draft){inspector();redraw()}
  }
  for(const el of [plan,canvas]){
    el.onpointermove=movePointer;el.onpointerup=e=>end(e,true);
    el.onpointercancel=el.onlostpointercapture=e=>end(e,false);
  }
  document.addEventListener("keydown",e=>{
    if(document.querySelector("dialog[open]")||e.target.matches("input,select,textarea"))return;
    if(e.key==="Escape"){end(null,false);measuring(false);return}
    if(drag)return;
    const k=e.key.toLowerCase();
    if(e.ctrlKey||e.metaKey){
      if(k==="z"||k==="y"){e.preventDefault();step(e.shiftKey||k==="y"?"redo":"undo")}
      return;
    }
    if(mode==="walk"){
      const delta={w:[0,12],a:[-12,0],s:[0,-12],d:[12,0],arrowup:[0,12],arrowdown:[0,-12],arrowleft:[-12,0],arrowright:[12,0]}[k];
      if(delta){e.preventDefault();scene?.move(...delta)}
      return;
    }
    if(!id||tab==="finishes")return;
    if(k==="backspace"||k==="delete"){e.preventDefault();remove();return}
    if(!movable(item(book.current)))return;
    if(k==="r")return rotate();
    const n=e.shiftKey?10:1,delta={arrowleft:[-n,0],arrowright:[n,0],arrowup:[0,-n],arrowdown:[0,n]}[k];
    if(delta){
      e.preventDefault();edit(s=>{const o=item(s);M.place(s,o,o.x+delta[0],o.y+delta[1])});
    }
  });

  function dialog(title,html,wide=false){
    $("dialogTitle").textContent=title;$("body").innerHTML=html;
    $("dialog").classList.toggle("wide",wide);$("dialog").showModal();
  }
  all("[data-close]").forEach(b=>b.onclick=()=>b.closest("dialog").close());
  function confirmEmpty(){
    if(!renovation)return;
    const locked=book.current.items.some(o=>o.kind!=="partition"&&o.locked);
    dialog("Vaciar habitación",`<p>Se retirarán los muebles y los elementos fijos de «${esc(design().name)}».${locked?" Esto incluye las piezas bloqueadas.":""}</p>
      <p class="hint">Se conservan los muros, tabiques, puertas, ventanas y acabados. La distribución original queda intacta. Para conservar también tus cambios actuales, cancela y pulsa + para duplicar la propuesta.</p>
      <div class="row">${action("cancelEmpty","Cancelar")}${action("confirmEmpty","Vaciar habitación","danger")}</div>`);
    $("cancelEmpty").onclick=()=>$("dialog").close();
    $("confirmEmpty").onclick=()=>{
      $("dialog").close();edit(M.emptyRoom);select(null,"items");
    };
  }
  function showRecovery(){
    const missing=M.missing(book.current,book.reference);
    const dressing=!book.current.dressing&&book.current.holes.some(h=>h.kind==="window");
    const row=(label,id)=>`<button data-recover="${id}"><span>${esc(label)}</span>${icon("plus")}</button>`;
    dialog("Recuperar originales",`<p class="hint">Elige una pieza para devolverla a su posición original. Se mantienen los demás cambios. Revisa los posibles solapes.</p>
      <div class="recover-list">${missing.map(o=>row(o.label,o.id)).join("")}${dressing?row(config.dressing,""):""}</div>
      ${action("recoverAll","Recuperar todos los originales","primary")}`);
    function restorePiece(pieceId){
      $("dialog").close();
      edit(s=>{if(pieceId==="")s.dressing=true;else M.recover(s,book.reference,pieceId)});
      select(pieceId||initial(),"items");
    }
    for(const b of all("#body [data-recover]"))b.onclick=()=>restorePiece(b.dataset.recover);
    $("recoverAll").onclick=()=>restorePiece();
  }
  $("issues").onclick=()=>{
    const notes=M.issues(book.current);
    dialog("Comprobación de espacio",notes.map(n=>`<p class="alert">${esc(n)}</p>`).join("")+
      (notes.length?"":"<p>No se detectan solapes entre las piezas ni con el giro de la puerta.</p>")+
      '<p class="hint">Comprobación geométrica aproximada. Verifica los pasos, la apertura de armarios y las medidas reales antes de comprar.</p>');
  };
  $("help").onclick=()=>dialog("Cómo usar el editor",`
    <p><b>Muebles</b> · Arrastra una pieza en planta o 3D. En el plano, las esquinas cambian su tamaño. Usa las flechas para mover 1 cm, Mayús para 10 cm y R para girar.</p>
    <p><b>Modo reforma</b> · En Muebles puedes retirar piezas fijas o vaciar la habitación. Deshacer revierte el último cambio. Recuperar originales repone las piezas de partida sin cambiar los demás muebles. Al salir del modo se mantienen tus cambios.</p>
    <p><b>Estancia</b> · Arrastra muros, puertas y ventanas en planta. Las medidas son estimaciones y los cambios solo afectan a tu diseño.</p>
    <p><b>Vistas</b> · Arrastra el fondo del plano para desplazarte o el del modelo para girar. Usa la rueda para el zoom. En Recorrido, usa WASD o las flechas.</p>
    <p><b>Propuestas</b> · Pulsa + para conservar una copia. Para empezar de nuevo, abre la carpeta y pulsa <b>Recuperar distribución original</b>. Solo se restablece la propuesta activa. Puedes deshacer el cambio antes de recargar.</p>
    <a href="../house/index.html#${roomId}">Volver a ${config.title}</a>`);
  $("enlarge").onclick=()=>dialog($("photo").alt,`<img alt="${esc($("photo").alt)}" src="${esc($("photo").src)}">`,true);
  $("showSource").onclick=()=>{
    const c=views[view];
    dialog(c.name,'<img alt="'+esc(c.name)+'" src="../../../'+esc(c.image)+'"><p>'+esc(c.source)+
      ' · Cámara inicial aproximada a '+fmt(c.eye)+' cm del suelo · Campo vertical de '+c.fov+'°</p>',true);
  };
  $("blueprint").onclick=()=>{
    const path="../../../plans/dimensioned-floor-plans.jpg";
    const [x,y,u,v]=record.model.crop;
    dialog("Plano original y propuesta",`<div class="pair">
      <div><h3>Primera planta · Original</h3><svg viewBox="${x} ${y} ${u-x} ${v-y}"><image width="1350" height="983" href="${path}"/></svg></div>
      <div><h3>${esc(design().name)} · ${area(book.current)}</h3><svg id="modalPlan"></svg></div></div>
      <p class="hint">Las cotas interiores se estiman a partir del plano y las fotos. Compruébalas en la vivienda.</p>
      <a href="${path}" target="_blank" rel="noopener">Ver el plano completo ↗</a>`,true);
    P.draw($("modalPlan"),book.current,{readonly:true,floor:tile(book.current.floor)});
  };
  function naming(rename=false){
    $("nameTitle").textContent=rename?"Cambiar nombre":"Duplicar propuesta";
    $("name").value=rename?design().name:"Propuesta "+String.fromCharCode(65+data.designs.length);
    $("nameDialog").showModal();$("name").select();
    $("nameDialog").querySelector("form").onsubmit=e=>{
      e.preventDefault();
      const name=$("name").value.trim();if(!name)return;
      $("nameDialog").close();
      try{
        if(rename){design().name=name;save();refresh()}
        else {book.fork(name);switchDesign()}
      }catch(err){notify(err.message)}
    };
  }
  $("fork").onclick=()=>naming();
  $("files").onclick=()=>{
    const alternative=config.proposals?.find(p=>p.key===design().preset);
    dialog("Mis diseños",`<p>Se guardan en este navegador. Exporta una propuesta para llevarla a otro dispositivo.</p>
      ${action("export","Exportar propuesta · JSON","primary") + action("import","Importar como propuesta nueva") +
        action("rename","Cambiar nombre") + action("restore","Recuperar distribución original") +
        (alternative?action("resetAlternative","Restablecer «"+alternative.name+"»"):"") +
        action("delete","Eliminar propuesta","danger",data.designs.length===1)}
      ${config.proposals?`<h3>Alternativas del dormitorio</h3>
        ${config.proposals.map(p=>`<a href="?room=${roomId}&amp;propuesta=${p.key}">${p.name}</a>`).join("")}`:""}
      <a href="../house/index.html#${roomId}">Volver a ${config.title}</a>`);
    const bind=(name,fn)=>$(name).onclick=()=>{$("dialog").close();fn()};
    bind("rename",()=>naming(true));
    bind("import",()=>$("file").click());
    const resetRoom=room=>{edit(s=>Object.assign(s,room));select(initial(),"items");fitPlan()};
    bind("restore",()=>resetRoom(structuredClone(book.reference)));
    if(alternative)bind("resetAlternative",()=>resetRoom(M.proposalRoom(book.reference,alternative)));
    bind("delete",()=>{
      dialog("Eliminar propuesta",`<p>Se eliminará «${esc(design().name)}» de este navegador. Esta acción no se puede deshacer.</p>${action("confirmDelete","Eliminar","danger")}`);
      bind("confirmDelete",()=>{
        data.designs.splice(data.active,1);against=-1;book.select(0);switchDesign();
      });
    });
    bind("export",()=>{
      const link=document.createElement("a");
      const contents={version:1,name:design().name,roomId,room:book.current};
      link.href=URL.createObjectURL(new Blob([JSON.stringify(contents,null,2)],{type:"application/json"}));
      link.download="villa21-"+roomId+"-"+design().name.replace(/[^\w-]+/g,"-")+".json";
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
    });
  };
  $("file").onchange=async e=>{
    const f=e.target.files[0];e.target.value="";if(!f)return;
    try{
      if(f.size>250000)throw Error("El archivo es demasiado grande.");
      const d=JSON.parse(await f.text());
      if(d.version!==1||d.roomId!==roomId||typeof d.name!=="string"||!d.name.trim())throw Error("Elige una propuesta de "+config.title+".");
      book.fork(d.name.trim().slice(0,60),d.room);switchDesign();
    }catch(err){notify(err instanceof SyntaxError?"Archivo JSON no válido.":err.message)}
  };
  $("saved").textContent="En este navegador";
  const preset=config.proposals?.find(p=>p.key===params.get("propuesta"));
  if(preset){
    // Open a separate alternative once, keeping both the original and the owner's edits.
    const existing=data.designs.findIndex(d=>d.preset===preset.key);
    try{
      if(existing>=0)book.select(existing);
      else{
        book.fork(preset.name,M.proposalRoom(book.reference,preset));
        design().preset=preset.key;
      }
      id=initial();save();
    }catch(e){notify(e.message)}
    if(location.protocol!=="file:"){
      const url=new URL(location.href);url.searchParams.delete("propuesta");
      history.replaceState(history.state,"",url);
    }
  }
  setMode("split");refresh();
})();
