"use strict";

function livingRoomViews(root) {
  const still = root + "site/video-stills/living-room/";
  const survey = root + "site/photos/building-survey/";
  const clip = (film, sec) => root + "site/walkthroughs/IMG_" + film + ".mp4#t=" + sec;
  const video = (film, time, sec) => ["Vídeo IMG_" + film + " · " + time, clip(film, sec)];
  return [
    {id:"acceso", name:"Desde el umbral hacia el jardín", point:[492,584,-19.4],
      image:still+"2962-001-umbral.jpg", source:video(2962,"0:01",1),
      note:"Desde la puerta se ve el comedor antes de llegar al estar. La mesa y las dos peras dejan el paso hacia la corredera a un lado."},
    {id:"comedor", name:"Desde el comedor hacia el ventanal", point:[445,554,-9],
      image:still+"2962-024-hacia-porche.jpg", source:video(2962,"0:24",24),
      note:"El sofá queda frente a la chimenea y el proyector junto al brazo del lado del porche. La página 65 conserva la propuesta inicial.", dossier:"images/dossier-65.webp"},
    {id:"diagonal",name:"Diagonal junto al comedor",point:[458,533,-42],
      image:still+"2962-021-diagonal.jpg",source:video(2962,"0:21,6",21.6),
      note:"En el giro de la visita aparecen la chimenea y el ventanal en el mismo encuadre. Permite comparar el mueble oscuro actual con el hogar despejado de la propuesta."},
    {id:"chimenea",name:"De frente a la chimenea",point:[490,424,-89],
      image:survey+"page-31-image147.jpg",source:["Foto de inspección · imagen 147",survey+"page-31-image147.jpg"],
      note:"La visita muestra el televisor a la derecha de la chimenea. La propuesta libera la repisa y reserva la pared del lado del porche para proyectar sobre el mueble bajo."},
    {id:"sofa",name:"Desde la chimenea hacia el sofá",point:[334,453,78],
      image:root+"site/photos/appraisal/page-33-im41.jpg",source:["Tasación · foto 41",root+"site/photos/appraisal/page-33-im41.jpg"],
      note:"La tasación documenta la pared larga, hoy ocupada en parte por el comedor. En la vista frontal del sofá se ve el BenQ sobre su soporte, a la izquierda."},
    {id:"interior",name:"Desde el ventanal hacia el comedor",point:[425,307,-178],
      image:survey+"page-24-image119.jpg",source:["Foto de inspección · imagen 119",survey+"page-24-image119.jpg"],
      note:"La foto de inspección recoge parcialmente las puertas del fondo. El giro del vídeo confirma la posición de la chimenea junto a la puerta acristalada. La vista completa desde el ventanal es una reconstrucción.",
      evidence:["Comprobar el giro del vídeo · 0:10,6",clip(2962,10.6)]},
    {id:"porche",name:"Desde el porche hacia el salón",point:[426,191,180],
      image:root+"site/video-stills/garden-porch/vuelta.jpg",source:video(2962,"≈ 1:36,6",96.6),
      note:"El contracampo exterior recoge el ancho del hueco, la reja plegable, el ventilador y la mesa del porche. Los muebles exteriores ocultan parte del salón."},
    {id:"distribuidor",name:"Salida al distribuidor",point:[369,544,185],
      image:still+"2963-000-distribuidor.jpg",source:video(2963,"0:00",0),
      note:"El segundo vídeo empieza dentro del salón. Esta vista muestra cómo se encuentran el panal propuesto, las puertas acristaladas en blanco cálido y el suelo que sigue por el distribuidor."}
  ];
}

function livingRoomReferences(state,selectPaint,saveFloorModel) {
  const root = "../../../";
  const views = livingRoomViews(root);
  const studies = SalonPhotoStudies.gallery(state);
  const byId = id => document.getElementById(id);
  const gallery = byId("vistas-dossier");
  const dialog = byId("lamina");
  const content = byId("lamina-contenido");
  const furniture = byId("foto-muebles");
  const room = window.salonPhotoRoom;
  let activePhoto, version = 0;

  function image(src, alt) {
    const img = document.createElement("img");
    img.alt = alt;
    img.src = src;
    return img;
  }

  function showMedia(title, node) {
    activePhoto = null;
    furniture.hidden = true;
    byId("lamina-titulo").textContent = title;
    content.replaceChildren(node);
    dialog.showModal();
  }
  const catalog = visitCatalog.rooms.find(room => room.id==="salon").angles;
  const photoEditor = galleryPhotoEditor({roomId:"salon",root,angles:catalog,show:showMedia,
    getSelection:()=>({paint:state.paint}),select:selectPaint});
  byId("cerrar-lamina").onclick = () => dialog.close();
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    activePhoto = null;
    content.replaceChildren();
  });
  byId("ampliar-plano").onclick = () => showMedia("Plano original acotado",
    image(byId("plano-original").querySelector("image").getAttribute("href"), "Lámina completa con las cotas de las tres plantas"));

  function photoFigure(label, node, viewName, mode, sourcePath) {
    const figure = document.createElement("figure");
    const caption = document.createElement("figcaption");
    caption.textContent = label;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "miniatura";
    button.dataset.modo = mode;
    const title = label + " · " + viewName;
    button.setAttribute("aria-label", "Ampliar " + title);
    button.onclick = sourcePath ? () => photoEditor.open(sourcePath,true) : () => showMedia(title, studies.enlarge(node));
    button.append(node);
    figure.append(caption, button);
    if (sourcePath) photoEditor.attach(figure,sourcePath);
    return figure;
  }

  function orientedPlan(view) {
    const plan = byId("plano-original").cloneNode(true);
    plan.removeAttribute("id");
    plan.setAttribute("viewBox", "166 145 508 505");
    plan.setAttribute("aria-label", "Plano acotado con la dirección de la toma · " + view.name);
    const [x, y, angle] = view.point;
    const pin = plan.querySelector(".camara-foto");
    pin.removeAttribute("hidden");
    pin.setAttribute("transform", "translate(" + x + " " + y + ") rotate(" + angle + ")");
    return plan;
  }

  async function updateFloor() {
    if (!activePhoto || !dialog.open) return;
    const ticket = ++version;
    const caption = byId("foto-pie");
    caption.textContent = "Aplicando el suelo a la foto…";
    try {
      const rendered = await HouseRender.render(room, activePhoto, {
        floor:state.floor, paint:state.paint, wall:{active:false},
        toggles:state.photoToggles
      });
      if (ticket !== version || !activePhoto || !dialog.open) return;
      rendered.setAttribute("role","img");
      rendered.setAttribute("aria-label","Foto de la casa con el suelo y la pintura seleccionados");
      content.replaceChildren(rendered);
      const floor = state.floor;
      caption.textContent = floor.active ? "Suelo TERRA " + HouseRender.formats.get(floor.shape).ref + " · " +
        [floor.color,floor.second].filter(Boolean).join(" / ") : "Suelo original";
    } catch {
      if (ticket === version && activePhoto) caption.textContent = "No se pudo aplicar el suelo a esta foto.";
    }
  }
  for (const [control,option] of [["foto-mesa","mesa"],["foto-madera","carpinteria"]]) {
    const input=byId(control);
    input.checked=state.photoToggles[option];
    input.onchange=()=>{
      state.photoToggles[option]=input.checked;
      saveFloorModel();
      updateFloor();
    };
  }

  function action(label, callback) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.onclick = callback;
    return button;
  }
  // The survey gives width and height, but no sill elevation. Keep the
  // dimensioned elevation independent of the proposed furniture and floor.
  const {tvBay, bayText, centreY, mantel} = window.salonFireplace;
  const {width, height} = tvBay;
  const elevation = byId("alzado-tv");
  elevation.setAttribute("viewBox",[-40,-40,width+44,height+44].join(" "));
  const rect = elevation.querySelector("rect");
  rect.setAttribute("width",width);
  rect.setAttribute("height",height);
  elevation.querySelector("path").setAttribute("d",
    'M0 -16V-4H'+width+'V-16 M-16 0H-4V'+height+'H-16');
  const [horizontal,vertical] = elevation.querySelectorAll("text");
  horizontal.setAttribute("x",width/2);
  vertical.setAttribute("x",-height/2);
  horizontal.textContent = width+" cm";
  vertical.textContent = height+" cm";
  byId("medida-tv").textContent = bayText;
  byId("hueco-tv").hidden = false;

  // Orthographic camera in panorama/scene.py, looking down from Y = 6 cm.
  // Draw the width towards the porch, starting at the mantel's right end.
  const span = byId("cota-tv");
  const units = span.viewBox.baseVal.height / 765;
  const bottom = (765/2 + 6 - centreY - mantel.width/2) * units;
  const top = bottom - width*units;
  const measure = span.querySelector("line");
  measure.setAttribute("y1",bottom);
  measure.setAttribute("y2",top);
  span.querySelector("path").setAttribute("d",'M34 '+top+'H81 M34 '+bottom+'H81');
  const label = span.querySelector("text");
  label.setAttribute("transform",'translate(59 '+((top+bottom)/2)+') rotate(-90)');
  label.textContent = horizontal.textContent;
  span.removeAttribute("hidden");

  for (const view of views) {
    const article = document.createElement("article");
    article.id = view.id;
    article.tabIndex = -1;
    const title = document.createElement("h3");
    title.textContent = view.name;
    const row = document.createElement("div");
    row.className = "vistas-comparadas";
    const modeled=window.salonFireplace.cinema.gallery[view.id];
    const study = modeled ? "Modelo 3D" : "Estudio de diseño";
    const path = modeled ? SalonPhotoStudies.galleryAsset(view.id+"-con.jpg") : "images/"+view.id+".webp";
    const photo = studies.frame(view.id, image(path, view.name + " · " + study));
    row.append(
      photoFigure("Foto original", image(view.image, view.name + " · " + view.source[0]), view.name, "original",view.image.slice(root.length)),
      photoFigure(study, photo, view.name, "estudio"),
      photoFigure("Plano original acotado", orientedPlan(view), view.name, "plano")
    );
    const actions = document.createElement("div");
    actions.className = "fuentes-vista";
    const video = [view.source, view.evidence].find(item => item && item[1].includes(".mp4"));
    if (video) actions.append(action(video[0], () => {
      const player = document.createElement("video");
      player.controls = true;
      player.playsInline = true;
      player.src = video[1];
      showMedia(video[0] + " · " + view.name, player);
    }));
    else actions.append(view.source[0]);
    if (view.id === "chimenea") {
      const link = document.createElement("a");
      link.href = "#hueco-tv";
      link.textContent = "Medidas del hueco de TV · " + width + " × " + height + " cm";
      actions.append(link, action("Ver imagen 3D con luz cálida", () =>
        showMedia("Chimenea · Propuesta con luz cálida · Mueble inicial de 180 × 36 × 38 cm", image("panorama/modelo-chimenea.jpg",
          "Repisa despejada y mueble bajo de roble en el lado del porche"))));
    }
    if (view.dossier) {
      const title = "Página 65 del dossier";
      const button = action("Ver página 65 del dossier", () => showMedia(title, image(view.dossier, title)));
      button.id = "dossier";
      actions.append(button);
    }

    const sourcePhoto = room.views.find(v => view.image === root + v.image);
    if (sourcePhoto) actions.append(action("Probar mi suelo en la foto", () => {
      showMedia("Suelo TERRA · " + view.name, image(view.image, view.name));
      activePhoto = sourcePhoto;
      furniture.hidden = false;
      updateFloor();
    }));
    article.append(title, row, actions);
    gallery.append(article);
  }

  const shown = new Set(views.map(view=>view.image.slice(root.length)));
  for (const angle of catalog.filter(angle=>!shown.has(angle.image))) {
    const figure = document.createElement("figure");
    const button = document.createElement("button");
    button.type = "button"; button.className = "miniatura";
    button.dataset.fotoCatalogo = angle.image;
    button.setAttribute("aria-label",(photoEditor.hasSurface(angle.image)?"Probar pintura":"Ver foto")+" · "+angle.name);
    const original = image(root+angle.image,angle.name);
    if(angle.archiveImage)original.loading = "lazy";
    button.append(original);
    button.onclick = () => photoEditor.open(angle.image);
    const caption = document.createElement("figcaption"); caption.textContent = angle.name;
    figure.append(button,caption);
    if(angle.detailPin){
      const plan=orientedPlan({point:angle.detailPin,name:angle.name});
      const label="Dirección aproximada · "+angle.name;
      figure.append(action("Ver dirección en el plano",()=>showMedia(label,plan)));
    }
    photoEditor.attach(figure,angle.image,angle.name+" · Solo pintura");
    byId("fotos-inspeccion").append(figure);
  }
  photoEditor.openBookmark();

  function openSource(info) {
    if (!info.view) {
      photoEditor.open(info.image.slice(root.length),true);
      return;
    }
    const target = byId(info.view);
    target.scrollIntoView({block:"start"});
    target.querySelector('[data-modo="original"]').focus({preventScroll:true});
  }
  function openBookmark() {
    const id = location.hash.slice(1);
    if (id === "medidas") byId(id).open = true;
    else if (id === "hueco" || id === "paso") byId("referencias").scrollIntoView();
    else if (views.some(view => view.id === id)) byId(id).focus();
  }
  openBookmark();
  window.addEventListener("hashchange",openBookmark);
  studies.update();
  photoEditor.refresh();
  return {showMedia, openSource, updateFloor, updateStudies(){photoEditor.refresh();studies.update();}};
}
