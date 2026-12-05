"use strict";
(() => {
  const root = "../../../";
  const still = root + "site/video-stills/living-room/";
  const survey = root + "site/photos/building-survey/";
  const pdf = root + "design/dossiers/villa-21-current.pdf#page=";
  const clip = (film, sec) => root + "site/walkthroughs/IMG_" + film + ".mp4#t=" + sec;
  const video = (film, time, sec) => ["Vídeo IMG_" + film + " · " + time, clip(film, sec)];
  const views = [
    {id:"acceso", name:"Desde el umbral hacia el jardín", point:[492,584,-7],
      image:still+"2962-001-umbral.jpg", source:video(2962,"0:01",1),
      note:"Desde la puerta se ve el comedor antes de llegar al estar. La mesa y las dos peras dejan el paso hacia la corredera a un lado."},
    {id:"comedor", name:"Desde el comedor hacia el ventanal", point:[453,518,-3],
      image:still+"2962-024-hacia-porche.jpg", source:video(2962,"0:24",24),
      proposed:root+"design/dossier-images/current/page-65-01.png", kind:"Diseño original · página 65",
      note:"La última lámina sitúa el sofá enfrente de la chimenea y las dos peras mirando al jardín. El vídeo muestra la misma dirección desde un punto más lateral y recoge el porche cubierto.", evidence:["Abrir la página 65",pdf+65]},
    {id:"diagonal",name:"Diagonal junto al comedor",point:[439,485,-31],
      image:still+"2962-021-diagonal.jpg",source:video(2962,"0:21,6",21.6),
      note:"En el giro de la visita aparecen la chimenea y el ventanal en el mismo encuadre. Permite comparar el mueble oscuro actual con el hogar despejado de la propuesta."},
    {id:"chimenea",name:"De frente a la chimenea",point:[517,439,-86],
      image:survey+"page-31-image147.jpg",source:["Foto de inspección · imagen 147",survey+"page-31-image147.jpg"],
      note:"La fotografía localiza la chimenea dentro de la biblioteca. En la propuesta el televisor queda sobre la repisa. La pieza baja de roble y la butaca quedan del lado del porche."},
    {id:"sofa",name:"Desde la chimenea hacia el sofá",point:[292,433,87],
      image:root+"site/photos/appraisal/page-33-im41.jpg",source:["Tasación · foto 41",root+"site/photos/appraisal/page-33-im41.jpg"],
      note:"La tasación documenta la pared larga, hoy ocupada en parte por el comedor. La reconstrucción gira hacia ella para ver el sofá de frente y las dos peras en su extremo."},
    {id:"interior",name:"Desde el ventanal hacia el comedor",point:[424,308,178],
      image:survey+"page-24-image119.jpg",source:["Foto de inspección · imagen 119",survey+"page-24-image119.jpg"],
      note:"La foto de inspección recoge parcialmente las puertas del fondo. El giro del vídeo confirma la posición de la chimenea junto a la puerta acristalada. La vista completa desde el ventanal es una reconstrucción.",
      evidence:["Comprobar el giro del vídeo · 0:10,6",clip(2962,10.6)]},
    {id:"porche",name:"Desde el porche hacia el salón",point:[426,191,180],
      image:root+"site/video-stills/garden-porch/vuelta.jpg",source:video(2962,"≈ 1:36,6",96.6),
      note:"El contracampo exterior recoge el ancho del hueco, la reja plegable, el ventilador y la mesa del porche. Los muebles exteriores ocultan parte del salón."},
    {id:"distribuidor",name:"Salida al distribuidor",point:[369,544,185],
      image:still+"2963-000-distribuidor.jpg",source:video(2963,"0:00",0),
      note:"El segundo vídeo empieza dentro del salón. Esta vista muestra cómo se encuentran el panal propuesto, las puertas acristaladas en blanco cálido y el suelo que sigue por el distribuidor."},
    {id:"hueco",name:"Detalle del hueco al porche",point:[439,332,-26],
      image:still+"2962-047-ventanal.jpg",source:video(2962,"0:47",47),
      proposed:survey+"page-20-image100.jpg",kind:"Fotografía de inspección · carpintería actual",
      note:"El vídeo y la inspección muestran la corredera, la persiana y la reja plegable. El ancho útil con la hoja abierta se tiene que medir en la casa.",evidence:["Abrir la foto de inspección",survey+"page-20-image100.jpg"]},
    {id:"paso",name:"Detalle del paso entre muebles",point:[422,373,174],
      image:survey+"page-29-image137.jpg",source:["Foto de inspección · imagen 137",survey+"page-29-image137.jpg"],
      proposed:survey+"page-29-image138.jpg",kind:"Fotografía de inspección · pie de la chimenea",
      note:"La inspección muestra el paso entre la mesa actual y los asientos, y el resalte delante de la chimenea. Son dos puntos donde conviene comprobar las distancias antes de encargar los muebles.",evidence:["Abrir el detalle de la chimenea",survey+"page-29-image138.jpg"]}
  ];
  const el = id => document.getElementById(id);
  const select = el("view");
  const links = views.map((view, index) => {
    const option = new Option(view.name, view.id);
    select.add(option);
    const button = document.createElement("button");
    button.type = "button";
    const image = new Image(); image.src = view.image; image.alt = ""; image.loading = "lazy";
    const name = document.createElement("span"); name.textContent = view.name;
    button.append(image, name);
    button.addEventListener("click", () => {show(index); el("view").scrollIntoView({block:"start"});});
    el("filmstrip").append(button);
    return button;
  });
  let current = 0;
  function link(parent, text, href) {
    const a = document.createElement("a");
    a.href = href; a.textContent = text; parent.append(a);
  }
  function show(index) {
    current = (index + views.length) % views.length;
    const v = views[current], render = v.proposed ?? "images/" + v.id + ".webp";
    select.value = v.id; el("note").textContent = v.note;
    links.forEach((b, n) => b.setAttribute("aria-pressed", String(n === current)));
    el("actual-label").textContent = "Casa actual · " + (v.source[0].startsWith("Vídeo") ? "fotograma" : "fotografía");
    el("study-label").textContent = v.kind ?? "Diseño · reconstrucción de este ángulo";
    el("actual").src = v.image; el("actual").alt = "Estado actual · " + v.name;
    el("study").src = render; el("study").alt = el("study-label").textContent + " · " + v.name;
    el("actual-open").href = v.image; el("study-open").href = render;
    el("actual-source").replaceChildren(); link(el("actual-source"), ...v.source);
    el("study-source").replaceChildren();
    if(v.evidence) link(el("study-source"), ...v.evidence);
    else link(el("study-source"), "Ver esta imagen a tamaño completo", render);
    const [x,y,a] = v.point;
    el("pin").setAttribute("transform", "translate(" + x + " " + y + ") rotate(" + a + ")");
    // The panorama stays in the center of the room and turns toward the same wall.
    const heading = Math.round(((a % 360) + 360) % 360 / 90) % 4;
    document.querySelector(".tour").href = "panorama/index.html#" + ["ventanal","sofa","comedor","chimenea"][heading];
    history.replaceState(null, "", "#" + v.id);
  }
  select.addEventListener("change", () => show(select.selectedIndex));
  el("prev").addEventListener("click", () => show(current - 1));
  el("next").addEventListener("click", () => show(current + 1));
  function showLinkedView() {
    const index = views.findIndex(v => v.id === location.hash.slice(1));
    show(index < 0 ? 0 : index);
  }
  window.addEventListener("hashchange", showLinkedView);
  showLinkedView();
})();
