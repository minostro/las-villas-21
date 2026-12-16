"use strict";

window.HouseGallery = (() => {
  const root = "../../../";
  const sheet = root + "plans/dimensioned-floor-plans.jpg";
  const rooms = new Map(visitCatalog.rooms.map(room => [room.id, room]));
  const svgNS = "http://www.w3.org/2000/svg";
  let dialog, stage, dialogTitle, sizeButton, editor, selectPaint, roomPaint;
  let activeRoom, activeSettings, renderJob = Promise.resolve(), renderVersion = 0, pairs = [];

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function button(label, click, className) {
    const b = element("button", label, className);
    b.type = "button";
    b.addEventListener("click", click);
    return b;
  }
  function svgNode(tag, attrs) {
    const node = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  }

  function showInDialog(media, title, sizeAvailable = true) {
    closeEditor();
    if (!dialog) {
      dialog = element("dialog", "", "gallery-dialog");
      dialog.setAttribute("aria-labelledby", "gallery-zoom-title");
      const bar = element("div", "", "zoom-tools");
      dialogTitle = element("strong");
      dialogTitle.id = "gallery-zoom-title";
      sizeButton = button("Tamaño original", () => {
        const natural = dialog.classList.toggle("gallery-natural");
        sizeButton.setAttribute("aria-pressed", String(natural));
      });
      const close = button("Cerrar", () => dialog.close());
      close.autofocus = true;
      bar.append(dialogTitle, sizeButton, close);
      stage = element("div", "", "gallery-zoom-area");
      dialog.append(bar, stage);
      document.body.append(dialog);
      dialog.addEventListener("close", () => { if (!dialog.open) {
        closeEditor(); stage.replaceChildren();
        const url=new URL(location.href);
        if(url.searchParams.has("foto")){url.searchParams.delete("foto");history.replaceState(null,"",url);}
      } });
      dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
    }
    dialogTitle.textContent = title;
    sizeButton.hidden = !sizeAvailable;
    sizeButton.setAttribute("aria-pressed", "false");
    dialog.classList.remove("gallery-natural");
    stage.replaceChildren(media);
    stage.scrollTop = stage.scrollLeft = 0;
    if (!dialog.open) dialog.showModal();
  }
  function photo(src, label, rotation = 0, crop) {
    const image = element("img");
    image.alt = label;
    image.loading = "eager";
    image.decoding = "async";
    if (!rotation && !crop) {
      image.src = src;
      return image;
    }
    // Rotate the survey scan at its native pixel dimensions. Drawing locally
    // also works in a file:// page because the pixels never leave the canvas.
    const oriented = element("canvas");
    oriented.setAttribute("role", "img");
    oriented.setAttribute("aria-label", label);
    image.addEventListener("load", () => {
      if (crop) {
        const [x,y,w,h] = crop;
        oriented.width = w;
        oriented.height = h;
        oriented.getContext("2d").drawImage(image,x,y,w,h,0,0,w,h);
        return;
      }
      oriented.width = image.naturalHeight;
      oriented.height = image.naturalWidth;
      const ctx = oriented.getContext("2d");
      ctx.translate(oriented.width / 2, oriented.height / 2);
      ctx.rotate(rotation * Math.PI / 180);
      ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
    });
    image.src = src;
    return oriented;
  }
  function openImage(src, title, rotation = 0, crop) {
    showInDialog(photo(src, title, rotation, crop), title);
  }
  function showVideo(angle) {
    const player = element("iframe");
    player.title = "Visita original · IMG_" + angle.video;
    player.allowFullscreen = true;
    player.src = root + "site/angle-index/player.html?video=" + angle.video + "&t=" + angle.time +
      (Number.isFinite(angle.end) ? "&end=" + angle.end : "");
    showInDialog(player, player.title + " · " + time(angle.time), false);
  }
  function time(seconds) {
    const h = Math.round(seconds * 100);
    const fraction = String(h % 100).padStart(2, "0").replace(/0+$/, "");
    return String(Math.floor(h / 6000)).padStart(2, "0") + ":" +
      String(Math.floor(h / 100) % 60).padStart(2, "0") + (fraction ? "," + fraction : "");
  }
  function sourceLabel(angle) {
    if (angle.captureLabel) return angle.captureLabel;
    if (angle.video) return "IMG_" + angle.video + " · " + time(angle.time);
    const match = (angle.source || angle.image).match(/photos\/(building-survey|appraisal)\/page-(\d+)-(?:image|im)(\d+)/);
    if (match) return (match[1] === "appraisal" ? "Tasación" : "Inspección") + " · pág. " + Number(match[2]) + " · foto " + match[3];
    return angle.page ? "Archivo del dossier · pág. " + angle.page : "Fotografía de la visita";
  }
  function figure(media, title, caption, expand, className = "") {
    const f = element("figure", "", className);
    const imageButton = button("", expand, "gallery-image");
    imageButton.setAttribute("aria-label", "Ampliar · " + title);
    imageButton.append(media);
    f.append(imageButton, element("figcaption", caption));
    return f;
  }

  function planThumbnail(room, guide, full) {
    // Floor-plan coordinates are normalized to the same 1350 × 983 drawing
    // as room.planBox. Keep nearby dimensions around each camera in the crop.
    const firstStair = room.id === "escalera" && (guide.points?.[0] > 500);
    let box = firstStair ? [555,475,654,609] : room.planBox;
    if (room.id === "terraza-entrada") box = guide.patio ? [198,599,417,873] : [198,628,414,740];
    if (room.id === "porche") box = [199,96,417,207];
    const points = guide.points;
    const x = points?.[0], y = points?.[1], tx = points?.[2], ty = points?.[3];
    const tight = box ? [
      Math.min(box[0], x ?? Infinity, tx ?? Infinity) - 25,
      Math.min(box[1], y ?? Infinity, ty ?? Infinity) - 16,
      Math.max(box[2], x ?? -Infinity, tx ?? -Infinity) + 32,
      Math.max(box[3], y ?? -Infinity, ty ?? -Infinity) + 24
    ] : [156,60,1175,752];
    let extent = tight;
    if (full && box) {
      const col = box[0] > 850 ? [867,1179] : box[0] > 500 ? [495,837] : [153,498];
      extent = [col[0],62,col[1],guide.patio?901:759];
    }
    const w = extent[2] - extent[0], h = extent[3] - extent[1];
    const svg = svgNode("svg", {
      viewBox: [extent[0], extent[1], w, h].join(" "),
      width: Math.round(w * 1852 / 1350), height: Math.round(h * 1348 / 983),
      role: "img", "aria-label": "Plano acotado · " + room.name + ". " + guide.note
    });
    svg.append(svgNode("image", {href: sheet, x:0, y:0, width:1350, height:983}));
    if (guide.patio) {
      const outline=window.housePlanData[room.id].outline;
      svg.append(svgNode("polygon", {points:outline.map(p=>p.join(",")).join(" "),fill:"#fcfaf6",
        stroke:"#886744","stroke-width":1.5,"stroke-dasharray":"5 3"}));
      for (const [a,b] of window.housePlanData[room.id].doors)
        svg.append(svgNode("line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:"#644431","stroke-width":3}));
      svg.append(svgNode("line",{x1:232,y1:873,x2:267,y2:873,stroke:"#644431","stroke-width":3}));
    }
    if (box && !points && room.id !== "terraza-entrada") {
      svg.append(svgNode("rect", {x:box[0], y:box[1], width:box[2]-box[0], height:box[3]-box[1],
        fill:"#ae693415", stroke:"#9f5a37", "stroke-width":1.8}));
    }
    if (!points) return svg;
    const length = Math.hypot(tx-x, ty-y), dx = (tx-x)/length, dy = (ty-y)/length;
    const head = Math.min(7, length * 0.26);
    const polygon = [[tx,ty],[tx-dx*head-dy*head*.66,ty-dy*head+dx*head*.66],
      [tx-dx*head+dy*head*.66,ty-dy*head-dx*head*.66]].map(p=>p.join(",")).join(" ");
    svg.append(svgNode("line", {x1:x,y1:y,x2:tx,y2:ty,stroke:"white","stroke-width":5.5}),
      svgNode("line", {x1:x,y1:y,x2:tx,y2:ty,stroke:"#a23b25","stroke-width":2.8}),
      svgNode("polygon", {points:polygon,fill:"#a23b25",stroke:"#fff","stroke-width":.6}));
    if (!guide.facade && !guide.outside) svg.append(svgNode("circle", {cx:x,cy:y,r:3.2,fill:"#a23b25",stroke:"white","stroke-width":1.2}));
    return svg;
  }
  function planFigure(room, guide, title) {
    const text = room.id === "trastero" ? "La lámina acotada solo recoge las plantas sobre rasante." :
      guide.patio ? "Patio estimado en línea discontinua. Posición y dirección aproximadas." :
      guide.outside ? "Sentido desde el jardín. La cámara queda fuera de la planta dibujada." :
      guide.facade ? "Sentido respecto a la fachada. El patio queda fuera del dibujo." :
      guide.points ? "Posición y dirección aproximadas." :
      room.planBox ? "Estancia localizada. Orientación sin confirmar." : "La cámara queda fuera de la planta dibujada.";
    return figure(planThumbnail(room,guide,false),"Plano · "+title,text,
      ()=>showInDialog(planThumbnail(room,guide,true),"Plano acotado · "+title),"gallery-plan");
  }

  function archiveLinks(guides) {
    const group = element("div","","gallery-archives");
    for (const ref of guides) {
      const label = "Dossier · pág. " + ref.page + " · " + ref.label;
      const b = button("",()=>openImage(root+ref.file,label),"gallery-archive");
      const image = photo(root+ref.file,"");
      b.append(image,element("span",label));
      group.append(b);
    }
    return group;
  }
  function closeEditor() {
    editor?.panel.element.remove();
    editor?.toggle.remove();
    editor=null;
  }
  function originalPhoto(pair) {
    const {angle,guide,title}=pair;
    return photo(root+(angle.source || angle.image),title,angle.source ? 90 : guide.rotation ?? angle.rotation ?? 0);
  }
  function showEditorImage() {
    if(!editor || !dialog.open)return;
    const {pair,original,toggle}=editor;
    toggle.textContent=original?(pair.surfaces.walls||pair.surfaces.ceiling?"Ver pintura":"Ver propuesta"):"Ver foto original";
    dialogTitle.textContent=pair.title+" · "+(original?"Original":pair.figure.querySelector("figcaption").textContent);
    if(original){
      stage.replaceChildren(originalPhoto(pair));
      return;
    }
    const canvas=pair.figure.querySelector("canvas");
    if(!canvas){
      stage.replaceChildren(element("span",pair.figure.querySelector("button").textContent,"gallery-pending"));
      return;
    }
    const copy=element("canvas");copy.width=canvas.width;copy.height=canvas.height;
    copy.getContext("2d").drawImage(canvas,0,0);
    copy.setAttribute("role","img");copy.setAttribute("aria-label",dialogTitle.textContent);
    stage.replaceChildren(copy);
  }
  function openAngle(angle,original=false) {
    const pair=pairs.find(job=>job.angle.image===angle.image);
    if(!pair){
      const guide=window.houseCameraGuide[activeRoom.id]?.[angle.image.split("/").pop()] || {};
      openImage(root+(angle.source || angle.image),angle.name+" · "+sourceLabel(angle),angle.source?90:guide.rotation??angle.rotation??0);
      return;
    }
    showInDialog(element("span"),pair.title);
    const panel=RoomPaint.panel((surface,tone)=>{
      editor.original=false;
      selectPaint(surface,tone);
    });
    const toggle=button("",()=>{editor.original=!editor.original;showEditorImage();});
    dialog.querySelector(".zoom-tools").insertBefore(toggle,sizeButton);
    stage.after(panel.element);
    editor={pair,panel,toggle,original};
    panel.update(roomPaint,pair.surfaces);
    showEditorImage();
  }
  function photoStudy(room, angle, guide, title) {
    const view=room.views.find(v=>v.image===angle.image || v.visitFrame===angle.image);
    const masks=view?null:window.houseGalleryPaint?.[room.id]?.[angle.image];
    if(!view && !Object.keys(masks||{}).length)return null;
    const caption=view?"Propuesta con tus acabados":"Solo pintura · distribución original";
    const placeholder=element("span","Preparando propuesta…","gallery-pending");
    const f=figure(placeholder,title+" · "+caption,caption,()=>openAngle(angle),"gallery-study");
    f.querySelector("button").disabled=true;
    const surfaces=view?{walls:true,ceiling:true}:{walls:!!(masks.walls||masks.cladding),ceiling:!!masks.ceiling};
    pairs.push({view,masks,angle,guide,title,figure:f,surfaces});
    return f;
  }
  function angleCard(room, angle, showCamera) {
    const token = angle.image.split("/").pop();
    const guide = window.houseCameraGuide[room.id]?.[token] || {note:"Orientación pendiente de contraste con el plano."};
    const article = element("article","","gallery-angle");
    article.dataset.source = angle.image;
    const name = room.name + " · " + angle.name;
    const header = element("div","","gallery-angle-title");
    header.append(element("h3",angle.name));
    const camera = window.FloorSurvey?.rooms[room.id]?.cameras.findIndex(c=>c.image===angle.image);
    if (showCamera && camera>=0 && guide.referenceOnly) {
      header.append(button("Ver esta dirección en 3D",()=>showCamera(camera),"gallery-video"));
    }
    if (angle.video) header.append(button("Ver vídeo · "+sourceLabel(angle),()=>showVideo(angle),"gallery-video"));
    article.append(header);
    const grid = element("div","","gallery-comparison");
    const source = angle.source || angle.image;
    const rotation = (angle.source ? 90 : guide.rotation ?? angle.rotation) || 0;
    const thumbnail=photo(root+source,name,rotation);
    if(angle.archiveImage)thumbnail.loading="lazy";
    grid.append(figure(thumbnail,"Original · "+name, "Original · "+sourceLabel(angle),
      ()=>openAngle(angle,true)));
    const study = photoStudy(room,angle,guide,name);
    if (study) grid.append(study);
    else grid.classList.add("gallery-original-only");
    grid.append(planFigure(room,guide,name));
    article.append(grid);
    const note = element("p",guide.note,"gallery-landmark");
    if (!study && !guide.referenceOnly) note.append(" Esta toma se conserva como referencia sin edición.");
    article.append(note);
    if (guide.refs?.length || guide.plan || guide.study) {
      const references = archiveLinks(guide.refs || []);
      if (guide.study) {
        const [file,label,crop]=guide.study;
        const archive=button("",()=>openImage(root+file,label,0,crop),"gallery-archive");
        archive.append(photo(root+file,"",0,crop),element("span",label+" · archivo"));
        references.append(archive);
      }
      if (guide.plan) {
        const [file,label] = guide.plan;
        const showPlan = button("",()=>openImage(root+file,label),"gallery-archive");
        showPlan.append(photo(root+file,""),element("span",label));
        references.append(showPlan);
      }
      article.append(references);
    }
    return article;
  }

  async function renderStudies(room, settings, ticket, jobs) {
    for (const pair of jobs) {
      await new Promise(resolve=>setTimeout(resolve,0));
      if (ticket !== renderVersion) return;
      const {view,angle,figure:f}=pair;
      let state=settings,renderView=view,masks=pair.masks;
      let label=view?"Propuesta con tus acabados":"Solo pintura · distribución original";
      if(view?.visitFrame){
        if(view.visitFrame===angle.image)state={...settings,sitePhoto:false};
        else {
          renderView={...view,layouts:undefined,visitFrame:undefined};
          if(settings.toggles[room.furnitureToggle] && settings.layout!==room.defaultLayout){
            masks=view.paint;
            label="Solo pintura · mesa de la visita";
          } else label="Propuesta sobre la foto de la visita";
        }
      }
      if(renderView && !masks){
        const layout=HouseRender.layoutDescription(room,state,renderView);
        if(layout)label+=" · "+layout;
        const source=HouseRender.surfaceView(room,renderView,state);
        const paint=source.paint || {};
        pair.surfaces={walls:!!paint.walls || (room.paintReplacesTile && HouseRender.planeList(source,"wall").length>0),ceiling:!!paint.ceiling};
      }
      const note=f.closest("article").querySelector(".gallery-landmark");
      if(view?.visitFrame && view.image===angle.image){
        note.textContent=pair.guide.note;
        if(masks){
          const jump=button("Ver la mesa seleccionada desde la cámara frontal",()=>{
            const nearby=pairs.find(p=>p.angle.image===view.visitFrame);
            nearby?.figure.querySelector("button").focus();
          },"gallery-nearby");
          note.append(" ",jump);
        }
      }
      const paintKey=masks?JSON.stringify([settings.paint,!!(settings.paintedCladding && !settings.wall.active)]):null;
      if(paintKey && pair.paintKey===paintKey && pair.label===label){
        if(editor?.pair===pair && !editor.original)showEditorImage();
        continue;
      }
      const b = f.querySelector("button");
      b.disabled = true;
      f.setAttribute("aria-busy","true");
      try {
        let result;
        if(masks){
          result=await HouseRender.paintGalleryPhoto(room.id,angle.image,masks,state.paint,state.paintedCladding && !state.wall.active);
          // angle.image may already be the oriented copy of a sideways angle.source.
          const rotation=pair.guide.rotation??angle.rotation;
          if(rotation && !angle.source){
            const oriented=element("canvas");oriented.width=result.height;oriented.height=result.width;
            const ctx=oriented.getContext("2d");
            ctx.translate(oriented.width/2,oriented.height/2);ctx.rotate(rotation*Math.PI/180);
            ctx.drawImage(result,-result.width/2,-result.height/2);result=oriented;
          }
        }else result=await HouseRender.render(room,renderView,state,false,room.photographicTour?2:1);
        if (ticket !== renderVersion) { result.width = result.height = 1; return; }
        result.setAttribute("aria-label",label+" · "+angle.name);
        result.setAttribute("role","img");
        b.replaceChildren(result);
        b.setAttribute("aria-label","Ampliar · "+pair.title+" · "+label);
        pair.paintKey=paintKey;pair.label=label;
        b.disabled = false;
        f.querySelector("figcaption").textContent = label;
      } catch {
        if (ticket !== renderVersion) return;
        b.replaceChildren(element("span","No se pudo cargar el estudio.","gallery-pending"));
        f.querySelector("figcaption").textContent = "Propuesta no disponible";
        activeSettings = null;
      } finally {
        if (ticket === renderVersion){
          f.removeAttribute("aria-busy");
          if(editor?.pair===pair){
            editor.panel.update(settings.paint,pair.surfaces);
            if(!editor.original)showEditorImage();
          }
        }
      }
    }
  }
  function show(room, settings, changePaint, showCamera) {
    selectPaint=changePaint; roomPaint=settings.paint;
    const gallery = document.getElementById("room-gallery"), catalogRoom = rooms.get(room.id);
    if (!gallery) return Promise.resolve();
    if (room !== activeRoom || !gallery.firstElementChild) {
      if(editor){dialog.close();closeEditor();}
      ++renderVersion;
      activeRoom = room;
      activeSettings = null;
      pairs = [];
      gallery.replaceChildren();
      gallery.hidden = !catalogRoom;
      if (gallery.hidden) return Promise.resolve();
      const heading = element("div","","gallery-heading");
      heading.append(element("h2","Ángulos documentados"),element("span",catalogRoom.angles.length+" vistas"));
      gallery.append(heading);
      if (catalogRoom.note) gallery.append(element("p",catalogRoom.note,"gallery-room-note"));
      const angles=[...catalogRoom.angles].sort((a,b)=>Number(!!b.visitCover)-Number(!!a.visitCover));
      for (const angle of angles) gallery.append(angleCard(room,angle,showCamera));
    }
    if (gallery.hidden) return Promise.resolve();
    const signature = JSON.stringify(settings);
    if(editor)editor.panel.update(settings.paint,editor.pair.surfaces);
    if (signature === activeSettings) {
      if(editor)showEditorImage();
      return renderJob;
    }
    activeSettings = signature;
    const ticket = ++renderVersion;
    const first=editor?.pair;
    renderJob = renderStudies(room,JSON.parse(signature),ticket,first?[first,...pairs.filter(p=>p!==first)]:pairs);
    return renderJob;
  }
  function thumbnail(image) {
    return pairs.find(p=>p.angle.image===image)?.figure.querySelector("canvas");
  }
  return {show,openAngle,openImage,showVideo,sourceLabel,thumbnail};
})();
