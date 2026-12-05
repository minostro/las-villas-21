"use strict";

function kitchenGallery() {
  const root = "../../../../";
  const byId = id => document.getElementById(id);
  const views = visitCatalog.rooms.find(room => room.id === "cocina").angles;
  // Positions in the coordinate system of the original dimensioned sheet.
  // The trace reverses model X and puts the terrace (+Y) at the bottom.
  const positions = {
    "page-38-image178": {id:"coccion",pin:[459,722,125],photo:"coccion"},
    "page-31-im35": {id:"entrada",pin:[498,656,169],photo:"entrada"},
    "page-38-image180": {id:"lavado",pin:[528,773,-82],photo:"frente-opuesto"},
    "page-38-image179": {id:"ventana",pin:[506,694,-153],pose:["central",29,-12]},
    "page-28-image133": {id:"accesos",pin:[462,733,-12],pose:["ventana",165,-6]},
    "page-18-image90": {id:"detalle-ventana",pin:[514,777,179]},
    "2963-004-puerta-pasillo": {id:"pasillo",pin:[381,701,73]},
    "page-18-image91": {id:"patio",pin:[510,863,0]},
    "pag-03-frigorifico-horno": {id:"frigorifico",pin:[455,711,111],pose:["central",-54,-10]}
  };
  const photos=[], projections=[];
  const dialog=byId("lamina"), content=byId("lamina-contenido");
  function image(src,alt) { const img=new Image(); img.alt=alt; img.src=src; return img; }
  function show(title,node) {
    byId("lamina-titulo").textContent=title;
    content.replaceChildren(node);
    dialog.showModal();
  }
  byId("cerrar-lamina").onclick=()=>dialog.close();
  dialog.addEventListener("close",()=>content.replaceChildren());
  byId("ampliar-plano").onclick=()=>show("Plano original acotado",image(root+"plans/dimensioned-floor-plans.jpg","Lámina completa"));
  function figure(label,node,title) {
    const fig=document.createElement("figure"), caption=document.createElement("figcaption"), button=document.createElement("button");
    caption.textContent=label;
    button.type="button"; button.className="miniatura";
    button.setAttribute("aria-label","Ampliar "+label+" · "+title);
    button.append(node); fig.append(caption,button);
    button.onclick=()=>{
      let copy=node.cloneNode(true);
      if (node instanceof HTMLCanvasElement) copy.getContext("2d").drawImage(node,0,0);
      show(title+" · "+label,copy);
    };
    return fig;
  }
  function orientedPlan(pin,name) {
    const plan=byId("plano-original").cloneNode(true);
    plan.removeAttribute("id");
    plan.setAttribute("viewBox","340 560 271 333");
    plan.setAttribute("aria-label","Dirección aproximada · "+name);
    const arrow=document.createElementNS("http://www.w3.org/2000/svg","path");
    arrow.setAttribute("d","M0 -21 -7 0 0 -3 7 0Z M-3 3a3 3 0 1 0 6 0a3 3 0 1 0 -6 0");
    arrow.setAttribute("fill","#923e27"); arrow.setAttribute("stroke","white"); arrow.setAttribute("stroke-width","1");
    arrow.setAttribute("transform","translate("+pin[0]+" "+pin[1]+") rotate("+pin[2]+")");
    plan.append(arrow); return plan;
  }
  function sourceAction(actions,label,open) {
    const button=document.createElement("button");button.type="button";button.textContent=label;button.onclick=open;actions.append(button);
  }
  for (const view of views) {
    const stem=view.image.split("/").pop().split(".")[0], info=positions[stem] ?? {id:stem};
    const title=view.name;
    const article=document.createElement("article");article.id="foto-"+info.id;
    const heading=document.createElement("h3"); heading.textContent=title;
    const row=document.createElement("div"); row.className="vistas-comparadas";
    row.append(figure("Foto original",image(root+view.image,title+" · foto original"),title));
    if(info.photo || info.pose) {
      const canvas=document.createElement("canvas");
      canvas.setAttribute("role","img");canvas.setAttribute("aria-label",title+" · propuesta sin mesa ni sillas");
      if(info.photo) photos.push({canvas,id:info.photo});
      else {
        const [camera,yaw,pitch]=info.pose;canvas.width=1500;canvas.height=1000;
        const width=Math.tan(74*Math.PI/360);
        const render=KitchenMaterials.fixedView(canvas,{width,height:width/1.5,yaw:yaw*Math.PI/180,pitch:pitch*Math.PI/180});
        if(render) projections.push({render,camera,canvas});
        else {
          const fallback=image(camera==="ventana"?"modelo-inverso.jpg":"modelo-acceso.jpg","Modelo desde "+camera);
          row.append(figure("Modelo a escala · vista próxima",fallback,title));
        }
      }
      if(info.photo || projections.at(-1)?.canvas===canvas)
        row.append(figure(info.photo?"Estudio de diseño":"Modelo a escala · vista próxima",canvas,title));
    } else row.classList.add("solo-fuente");
    if(info.pin) row.append(figure("Plano original acotado",orientedPlan(info.pin,title),title));
    const actions=document.createElement("div");actions.className="fuentes-vista";
    const page=stem.match(/^page-(\d+)/)?.[1];
    if(page) actions.append((view.image.includes("appraisal")?"Tasación":"Inspección")+" · pág. "+Number(page));
    if(view.video) {
      sourceAction(actions,"Vídeo IMG_"+view.video+" · 0:04,2",()=>{
        const video=document.createElement("video");video.controls=true;video.playsInline=true;
        video.src=root+"site/walkthroughs/IMG_"+view.video+".mp4#t="+view.time;show(title,video);
      });
    }
    if(view.page===3) sourceAction(actions,"Lámina histórica · pág. 3",()=>show("Dossier · pág. 3",image(root+view.dossierImage,"Lámina original de cocina")));
    if(info.id==="coccion") sourceAction(actions,"Ver el fregadero de esquina",()=>show("Fregadero · cubeta junto a la placa y escurridor bajo la ventana",image("modelo-fregadero.jpg","Detalle del fregadero en L del modelo")));
    if(info.id==="entrada") sourceAction(actions,"Lámina histórica · propuesta de la pág. 31",()=>show("Dossier · pág. 31",image(root+view.dossierImage,"Propuesta de acabados del dossier")));
    article.append(heading,row,actions);byId("vistas-dossier").append(article);
  }
  // Trace the ceiling against the photographed cornices and tall cabinets.
  // Coordinates use a 960-pixel-wide reference for each native camera crop.
  const ceilingOutline={
    coccion:[[42,0],[960,0],[960,86],[593,166],[139,40],[139,31]],
    entrada:[[0,0],[806,0],[774,18],[774,48],[741,63],[747,75],[754,84],[754,97],
      [741,100],[741,118],[728,121],[728,124],[472,141],[236,99],[236,91],[20,42],[0,38]],
    "frente-opuesto":[[108,0],[960,0],[960,92],[758,92],[758,73],[377,77],[361,53],[196,55]]
  };
  function tintCeiling(canvas,id,tone) {
    const ctx=canvas.getContext("2d");ctx.save();ctx.beginPath();
    const scale=canvas.width/960;
    ceilingOutline[id].forEach(([x,y],i)=>ctx[i?"lineTo":"moveTo"](scale*x,scale*y));
    ctx.closePath();ctx.globalCompositeOperation="color";ctx.fillStyle=tone==="linen-white"?"#ede1d2":"#f4f4f4";
    ctx.fill();ctx.restore();
  }
  let ticket=0;
  return async s=>{
    const current=++ticket;
    await Promise.all([...projections.map(({render,camera})=>render(s,camera)),...photos.map(async ({canvas,id})=>{
      const result=await KitchenFinishes.picture(s,id);
      if(current===ticket) {
        canvas.width=result.width;canvas.height=result.height;
        canvas.getContext("2d").drawImage(result,0,0);
        tintCeiling(canvas,id,s.ceiling);
      }
      result.width=result.height=1;
    })]);
  };
}
