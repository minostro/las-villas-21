"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const en = new URLSearchParams(location.search).get("lang") === "en";
  const t = (es, english) => en ? english : es;
  const furniture = "../furniture/index.html" + (en ? "?lang=en" : "");
  const sample = code => "../kitchen/selector/muestras/" + code + ".webp";
  const photo = name => "../furniture/images/" + name + ".webp";
  const room = id => "../house/index.html#" + id;
  if (en) {
    document.documentElement.lang = "en";
    document.title = "Villa 21 · Interior design guide";
    document.querySelectorAll("[data-en]").forEach(el => el.textContent = el.dataset.en);
    document.querySelectorAll("[data-alt]").forEach(el => el.alt = el.dataset.alt);
    document.querySelector(".chapters").setAttribute("aria-label", "Design guide");
    $("language").textContent = "Español";
    $("language").lang = "es";
    $("inventory").href = furniture;
  }
  function languageLink() {
    $("language").href = (en ? "index.html" : "?lang=en") + location.hash;
  }
  languageLink();
  window.addEventListener("hashchange", languageLink);

  // These are read-only exports. Comparing them must not alter a saved room.
  function study(id, prefix, label, options) {
    const view = $(id);
    view.className = "study";
    view.innerHTML = `
      <figure><a target="_blank" rel="noopener"><img loading="lazy" alt=""></a></figure>
      <div>
        <p class="kicker">${label}</p>
        <div aria-live="polite" aria-atomic="true"><h3></h3><p></p></div>
        <div class="choices" role="group" aria-label="${label}"></div>
      </div>`;
    const list = view.querySelector(".choices");
    const image = view.querySelector("figure img");
    const src = file => "images/" + prefix + "-" + file + ".webp";
    function show(index) {
      const [file, heading, copy] = options[index];
      image.src = src(file);
      image.alt = label + " · " + heading + " · " + t("Ampliar", "Enlarge");
      image.parentElement.href = image.src;
      view.querySelector("h3").textContent = heading;
      view.querySelector("[aria-live] p").textContent = copy;
      [...list.children].forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    }
    options.forEach(([file, title], i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.innerHTML = `<img loading="lazy" alt="" src="${src(file)}"><span>${title}</span>`;
      button.onclick = () => show(i);
      list.append(button);
    });
    show(0);
  }
  study("salon-options", "salon", t("Comparar desde el comedor", "Compare from the dining table"), [
    ["linen", "2B · Linen White", t("Suelo elegido y pintura propuesta. La pared cálida suaviza la transición entre el sofá y el yeso. Techo y puertas en Neutral White.",
      "Chosen floor with the proposed wall paint. The warmer wall softens the transition from sofa to plaster. Keep ceiling and doors in Neutral White.")],
    ["clay", "2B · Neutral White", t("El mismo suelo con paredes más frías a la sombra del porche. Probar esta pintura si Linen White se ve demasiado rosado junto al barro.",
      "The same floor with cooler walls in the shade of the porch. Try this white if Linen White looks too pink against the clay.")],
    ["cream", "10B · Neutral White", t("Alternativa anterior. Aclara el comedor, pero el sofá y la chimenea pierden contraste. Reservaría el 10B para las terrazas superiores.",
      "Earlier alternative. The paler floor brightens the dining end but softens the outlines of the sofa and hearth. Save 10B for the upper terraces.")],
    ["alt", "2B + 10B · Neutral White", t("El panal de dos colores atrae la mirada al suelo. En el salón interesa que la vista llegue hasta el jardín. El contraste funciona mejor en la cocina.",
      "Two-tone rows draw the eye down. A quieter floor lets the view run to the garden. Save the contrast for the kitchen.")]
  ]);
  study("kitchen-options", "cocina", t("Comparar desde la placa", "Compare the cooking wall"), [
    ["ideal",t("Damero T2 y 1A", "T2 and 1A checks"),t("Primera opción. Cuadrados TA003 de 15 × 15 cm en diagonal y pared T2 horizontal con TA030 de 15 × 5 cm. El marfil separa el granito de la madera.",
      "First choice. Diagonal TA003 squares, 15 × 15 cm, with horizontal T2 in TA030, 15 × 5 cm. Ivory separates the granite from the timber.")],
    ["plain", t("Arena 1A", "Sand 1A"), t("Cuadrado TA003 liso y la misma pared. La opción más tranquila si se prefiere concentrar el dibujo en el patio.",
      "Plain TA003 squares with the same wall. A quieter choice if you prefer to concentrate pattern in the courtyard.")],
    ["warm", t("Damero 10B y 1A", "10B and 1A checks"), t("La combinación de la página 31 se ve más amarilla junto al marco de miel. Compararla con piezas sueltas.",
      "The pairing on dossier page 31 pulls yellow beside the honey frame. Compare loose pieces first.")],
    ["red", t("Pared rojiza 7A", "Red clay wall 7A"), t("La pared vertical 7A y la encimera oscura forman una franja pesada. Reservaría el rojo para el porche.",
      "The vertical 7A wall and dark counter form a heavy band. Save this red for the porch.")],
    ["terrazzo", t("Terrazo W3S", "W3S terrazzo"), t("El terrazo, el granito y el damero suman tres dibujos. Conservar el granito y prescindir del terrazo.",
      "The terrazzo, flecked granite and checks create three competing patterns. Retain the granite and skip the terrazzo.")],
    ["oct", t("Hexágono ocre 9A", "Ochre hexagon 9A"), t("El hexágono TA018 ocre repite el color de la ventana. El damero aporta más contraste.",
      "The ochre TA018 hexagon repeats the window colour. The pale checkerboard brings more contrast.")]
  ]);

  function stories(id, items) {
    for (const [key, title, body, src, caption, href, action] of items) {
      const article = document.createElement("article");
      if (key) article.id = key;
      if (src) article.innerHTML = `<figure><a href="${src}" target="_blank" rel="noopener">
          <img src="${src}" loading="lazy" alt="${title} · ${t("Ampliar","Enlarge")}"></a>
          <figcaption>${caption}</figcaption></figure>`;
      article.insertAdjacentHTML("beforeend", `<h3>${title}</h3><p>${body}</p>`);
      if (href) article.insertAdjacentHTML("beforeend", `<a class="detail" href="${href}">${action || t("Ver estancia", "Open room")} →</a>`);
      $(id).append(article);
    }
  }
  stories("living-notes", [
    ["comedor", t("La mesa familiar","The family table"),
      t("Conservar el tablero oscuro, la base y las sillas curvas. Probar un asiento de lino avena antes de retapizar el resto. Aplazar la rejilla si exige cortar la madera.",
        "Keep the dark top, its base and the curved chair frames. Try one oatmeal linen seat before reupholstering the others. Skip cane inserts if they require cutting the frame."),
      photo("38"), t("Mesa actual · Visita del 10 de diciembre","Original table · December visit"), furniture+"#comedor", t("Ver las sillas","See the chairs")],
    ["sofa", t("Un solo sofá","One long sofa"),
      t("Frente a la chimenea, un sofá crudo y una mesa baja de 156 × 64 × 40 cm con las baldas de la librería. Probar una alfombra plana de lana de 200 × 300 cm. Al comer, apartar los pufs. El modelo deja solo 18–23 cm hasta las sillas y 3 cm detrás del otro par.",
        "Face the fireplace with one flax sofa. Reuse bookcase shelves for a 156 × 64 × 40 cm coffee table and try a 200 × 300 cm flat wool rug. Move the poufs at meals. The model leaves just 18–23 cm to the chairs and 3 cm behind the opposite pair."),
      "../living-room/images/sofa.webp", t("Estudio de tapicería y mesa baja","Upholstery and coffee table study"), "../living-room/index.html#medidas", t("Comprobar el paso","Check the clearances")],
    ["chimenea", t("La chimenea despejada","A clear fireplace wall"),
      t("Desmontar y numerar la librería. Mantener el radiador. Antes de fabricar, probar una imagen de 80 pulgadas desde el sofá en el hueco de 212 × 152 cm. Si hace falta almacenaje, elegir el mueble de 38 cm de alto a la derecha y dejar la repisa libre.",
        "Label the bookcase parts before dismantling. Leave the radiator in place. Trial an 80-inch image from the sofa in the 212 × 152 cm opening before building. If storage is needed, choose the 38 cm cabinet on the right and leave the mantel clear."),
      "images/chimenea.webp", t("Estado actual · Inspección 147","Existing wall · Survey 147"), "../living-room/index.html#proyeccion", t("Estudio de proyección","Projection study")]
  ]);

  const swatches = [
    ...["linen-white","neutral-white"].map(key => {
      const tone = RoomPaint.tones.get(key);
      return [tone.name,tone.color.toUpperCase(),tone.color];
    }),
    ["1A", t("Arena · catálogo","Sand · catalogue"), sample("1A")],
    ["2B", t("Arcilla clara · muestra","Pale clay · sample"), sample("fisicas/2B")],
    ["9A", t("Ocre · muestra","Ochre · sample"), sample("fisicas/9A")],
    ["7A", t("Rojizo · muestra","Red clay · sample"), sample("fisicas/7A")],
    [t("Lino","Flax"), t("Sofá","Sofa"),"#cfc1a8"],
    [t("Oliva","Olive"),t("Butaca","Chair"),"#787a4f"],
    [t("Azul tinta","Ink blue"),t("Cuadros","Art"),"#344f58"],
    [t("Madera oscura","Dark timber"),t("Mesa","Table"),"#644033"],
    ["T2",t("Marfil · muestra","Ivory · sample"),sample("fisicas/T2")],
    ["10B",t("Crema · muestra","Cream · sample"),sample("fisicas/10B")]
  ];
  $("swatches").innerHTML = swatches.map(([name, detail, src]) => `
    <figure>${src.startsWith("#") ? `<span style="background:${src}"></span>` : `<img alt="" src="${src}" loading="lazy">`}
      <figcaption>${name}<small>${detail}</small></figcaption></figure>`).join("");
  stories("materials", [
    ["pintura",t("Pintura y texturas","Paint and texture"),
      t("Probar Linen White mate en las paredes y cornisas. Techo en Neutral White mate y puertas del salón en el Neutral White elegido, con satinado suave. Combinar roble mate, lino tupido y lana con la veta de la madera antigua.",
        "Try matte Linen White on walls and cornices. Keep ceilings flat Neutral White and the chosen Neutral White living room doors in soft satin. Pair matte oak, tightly woven linen and wool with older timber.")],
    ["iluminacion",t("Luz a la altura de la mesa","Light the table"),
      t("Probar una lámpara de lino de 55–65 cm a unos 75–85 cm sobre la mesa, una lámpara cerámica junto al sofá y focos regulables. Ensayar 2700 K para descansar y 3000 K al trabajar, con reproducción cromática de 90 o más.",
        "Mock up a 55–65 cm linen pendant about 75–85 cm above the table. Add a ceramic lamp by the sofa and dimmable spots. Try 2700 K for relaxing and 3000 K for work, with CRI 90 or higher.")],
    ["cortinas",t("Vistas y detalles","Views and details"),
      t("Recoger las cortinas de lino a los lados, lejos de la reja y del radiador. Probar el proyector de día antes de añadir un estor opaco. Elegir una pieza de barro vidriado por superficie y reservar el azul intenso para el arte.",
        "Stack full-length linen curtains clear of the grille and radiator. Test daytime projection before adding a blackout layer. Use one glazed vessel on a surface and save deeper blues for the artwork.")]
  ]);
  stories("kitchen-notes", [
    ["frentes",t("Frentes lisos","Flat fronts"),
      t("Blanco cálido satinado, tiradores cepillados y vidrio esmerilado. Conservar la madera miel y el estor de lino. Comprobar el tabique interior antes de encargar los cajones anchos a la izquierda del horno.",
        "Warm white satin, brushed pulls and frosted glass. Retain the honey timber and linen blind. Check the internal divider before ordering wide drawers to the left of the oven."),
      "images/cocina-door.webp", t("Desde la entrada · Primera opción","From the entrance · First choice")],
    ["encimera",t("Una pared tranquila","A quiet wall"),
      t("Continuar el T2 en horizontal detrás de la placa y bajo la ventana. Evitar el blanco hueso brillante, el zellige 1122 y los bajos de color. Usar luz difusa bajo los armarios para evitar reflejos puntuales en el granito.",
        "Run horizontal T2 behind the hob and under the window. Skip glossy bone-white, Zellige 1122 and coloured lower cabinets. Diffuse the under-cabinet light to avoid bright spots in the granite."),
      "images/cocina-opposite.webp", t("Frente opuesto · Primera opción","Opposite wall · First choice")],
    ["paso",t("El paso libre","A clear aisle"),
      t("Dejar libre el recorrido entre la cocina y el patio. Recuperar el carrito de bebidas solo si se puede aparcar fuera del paso. Una bandeja extraíble sirve para llevar el desayuno a cualquiera de las dos terrazas.",
        "Keep the route between kitchen and patio clear. Reuse the trolley only if it parks outside the aisle. A removable tray can carry breakfast to either terrace."),
      photo("53"), t("Antes de retirar el tablero · Visita","Before removing the ledge · Site visit"),furniture+"#cocina", t("Ver el carrito y la bandeja","See trolley and tray")]
  ]);


  const visit = t("Foto de la casa","Site photograph");
  const dossier = n => t("Propuesta · Dossier, pág. ","Design study · Dossier p. ") + n;
  stories("rooms", [
    ["terraza-entrada",t("Patio de entrada","Entrance courtyard"),
      t("Conservar las contraventanas y guiar la buganvilla sobre cables. El carrete 9A de un tono deja ver la sombra de las hojas. Probar la mesa redonda y cuatro sillas a la derecha antes de añadir el banco. Dejar libre el paso central.",
        "Keep the shutters and train bougainvillea on cables. Single-colour 9A spools let the leaf shadows show. Trial the round table and four chairs on the right before adding a bench. Leave the centre clear."),
      "images/carrete.webp",dossier(27),room("terraza-entrada")],
    ["vestibulo",t("Vestíbulo","Entrance hall"),
      t("Ensayar un banco de 90 × 32 × 43 cm con zapatero tejido y cojín de lino. Si interfiere con la puerta, conservar solo la consola y una bandeja para las llaves. Evitar un zócalo cerámico y probar sin pasillera.",
        "Mock up a 90 × 32 × 43 cm bench with woven shoe storage and a linen cushion. If the door catches, keep just the console and a key tray. Skip the ceramic wall band and start without a runner."),
      photo("vestibulo0"),visit,room("vestibulo")],
    ["escalera",t("Escalera de roble","Oak staircase"),
      t("El roble mate enlaza mejor con el pasamanos original que el haya rosada. Conservar el poste y el pasamanos más oscuros. Probar tabicas, zanca y balaustres en Neutral White. Evitar el panal cortado en cada escalón.",
        "Matte oak connects better with the original handrail than peach-toned beech. Keep the darker handrail and newel. Try Neutral White risers, stringer and balusters. Avoid cutting hexagons across every step."),
      "../house/media/upper/escalera-madera/tramo-roble.webp",t("Estudio del roble","Oak study"),"../house/media/upper/escalera-madera/estudio.pdf",t("Comparar roble y haya","Compare oak and beech")],
    ["porche",t("Porche y jardín","Porch and garden"),
      t("Girar la mesa de cristal hacia la pared lateral, mantener el césped y orientar el 7A hacia el jardín. En el modelo, al sacar las sillas 30 cm quedan 11 cm detrás. Probar las seis plazas antes de descartar la mesa de madera de cuatro.",
        "Turn the glass table along the side wall, keep the lawn and run 7A towards the garden. Pulling the wall-side chairs out 30 cm leaves just 11 cm behind in the model. Trial all six seats before ruling out the four-seat wood table."),
      "../garden-porch/mesa-lateral/fotografias/seis-plazas.webp",t("Propuesta lateral · Foto de inspección 115","Side layout study · Survey photo 115"),"../garden-porch/mesa-lateral/index.html#seis-plazas",t("Comparar las mesas","Compare tables")],
    ["aseo",t("Aseo de cortesía","Cloakroom"),
      t("Mantener el lavabo, el mueble curvo y las conexiones. Si se renueva el revestimiento, limitar el 2B a la pared del lavabo y añadir una toalla verde oscuro.",
        "Retain the basin, curved cabinet and connections. If retiling, limit 2B to the basin wall and add a deep green hand towel."),
      photo("aseo1"),visit,room("aseo")],
    ["pasillo",t("Pasillo de dormitorios","Bedroom landing"),
      t("Continuar el hexágono arena 1A sin cenefas hasta los cuatro dormitorios y el vestidor. Conservar la mesa de la lámpara solo si no estorba al girar en la escalera.",
        "Run sand 1A hexagons through all four bedrooms and the dressing room without borders. Retain the shaped lamp table only if it leaves the stair turn clear."),
      photo("landing"),visit,room("pasillo")],
    ["principal",t("Dormitorio principal","Main bedroom"),
      t("Conservar el cuadro azul y rojo. Añadir dos paneles de lino al cabecero, algodón crudo, colcha oliva y un detalle óxido. Probar la alfombra de lana de 200 × 250 cm sin invadir la salida a la terraza.",
        "Keep the blue and red painting. Add two linen pads to the headboard, off-white cotton, an olive coverlet and one rust accent. Test a 200 × 250 cm wool rug clear of the terrace route."),
      "images/arte.webp",t("Cuadro actual · IMG_2968, 01:31","Existing artwork · IMG_2968, 01:31"),room("principal")],
    ["vestidor",t("Vestidor","Dressing room"),
      t("Conservar los frentes de armario, probar bandejas extraíbles en un módulo y renovar la silla curva en lino oliva. El espejo del aparador puede reutilizarse con un marco fino.",
        "Keep the wardrobe fronts, try removable trays in one bay and re-cover the curved chair in olive linen. Reframe the sideboard mirror with a slim timber edge."),
      photo("vestidor2"),visit,room("vestidor")],
    ["bano-suite",t("Baño principal","En suite"),
      t("Conservar la curva del mueble, el espejo y la bañera. Usar bandejas extraíbles a ambos lados de las tuberías, toallas color piedra y un cuenco de cerámica. Mantener los revestimientos en buen estado.",
        "Keep the curved vanity, mirror and bath. Add lift-out trays around the pipes, stone-coloured towels and a glazed bowl. Retain sound finishes."),
      photo("bano-suite2"),visit,room("bano-suite")],
    ["invitados",t("Dormitorio de invitados","Guest room"),
      t("Probar las dos camas actuales sin espejo ni repisa, con una mesilla compartida. El paso estimado es de 52 cm hasta la repisa actual. Con una cama abatible abierta solo quedan 38 cm al radiador y unos 34 cm junto al armario.",
        "Trial the existing twins without the mirror and shelf. Share one bedside chest. The current shelf leaves about 52 cm at the bed ends. An open folding bed leaves only 38 cm to the radiator and about 34 cm beside the wardrobe."),
      photo("d60-03"),dossier(60),"../studio/index.html",t("Probar distribuciones","Try layouts")],
    ["flexible",t("Dormitorio 2","Bedroom 2"),
      t("Conservar el escritorio de la ventana, pintar las bases y vestir la cama como diván con funda avena y almohadón alargado. Comprobar las hojas del armario. El paso estimado de 50 cm corresponde al armario cerrado.",
        "Keep the window desk, paint the bases and dress the existing bed as a daybed with an oatmeal cover and bolster. Test the wardrobe doors. The estimated 50 cm gap assumes they are closed."),
      photo("d61-02"),dossier(61),"../studio/index.html?room=flexible",t("Probar distribuciones","Try layouts")],
    ["infantil",t("Dormitorio infantil","Child’s room"),
      t("Conservar el escritorio, las estanterías y el paisaje. Cambiar la cenefa por un estor sencillo, usar una funda lavable con ribete teja y probar la silla de cocina solo si permite apoyar los pies.",
        "Keep the desk, book towers and landscape. Replace the valance with a simple blind, use a washable cover with rust piping and try a kitchen chair only if the child can rest both feet comfortably."),
      photo("d59-02"),dossier(59),room("infantil")],
    ["bano-familiar",t("Baño familiar","Family bathroom"),
      t("Mejorar la luz a la altura de la cara antes de cambiar la cerámica. Si se reforma, probar T2 detrás del lavabo y 1A en el suelo. El paño de arcilla completo pesa demasiado en este espacio estrecho.",
        "Improve the mirror light at face height first. If renovating, try T2 behind the basin and 1A on the floor. The full clay wall feels heavy in this narrow room."),
      photo("15"),visit,room("bano-familiar")],
    ["terraza-dormitorios",t("Terraza de dormitorios","Bedroom terrace"),
      t("Reservar espacio para tender y una silla plegable. Mantener el acceso a las persianas y al aire acondicionado. Si se cambia el suelo, probar el cuadrado 10B.",
        "Keep space for drying clothes and a folding chair. Leave access to shutters and air conditioning. If renewing the floor, try a plain 10B square."),
      photo("terraza-dormitorios3"),visit,room("terraza-dormitorios")],
    ["buhardilla",t("Buhardilla","Attic"),
      t("Colocar libros y discos en módulos bajos bajo la pendiente. Mantener accesibles los radiadores, dejar libre la vista a la terraza y elegir una sola mesa de juegos con tablero extraíble.",
        "Give books and records low storage under the slope. Keep radiators accessible, leave the terrace view open and choose one games table with a removable board."),
      photo("d62-01"),dossier(62),room("buhardilla")],
    ["buhardilla-estudio",t("Estudio","Attic study"),
      t("Aprovechar el tablero largo y comprobar la altura libre en los dos puestos. Priorizar una lámpara de trabajo y cajones cerrados antes de añadir una vitrina.",
        "Save the long desktop and check headroom at both seats. Choose a task lamp and closed drawers before adding a display cabinet."),
      photo("d63-03"),dossier(63),furniture+"#buhardilla-estudio",t("Ver el escritorio","See desk")],
    ["terraza-buhardilla",t("Terraza superior","Roof terrace"),
      t("Mesa pequeña y dos asientos móviles de exterior. Conservar el acceso a la manguera y al desagüe. Evitar usar fuera la madera de interior recuperada.",
        "Choose a small outdoor table and two movable seats. Keep the hose and drain accessible. Reserve salvaged interior wood for indoor use."),
      photo("terraza-buhardilla0"),visit,room("terraza-buhardilla")],
    ["trastero",t("Trastero","Basement storage"),
      t("Despejar el centro, guardar herramientas detrás de los frentes retirados de la cocina y reservar una muestra de cada acabado. Medir antes de fabricar. Falta el plano del sótano.",
        "Keep the middle clear, store tools behind retired kitchen doors and save a repair strip for each finish. Measure before cutting. The basement plan is missing."),
      photo("trastero1"),visit,room("trastero")]
  ]);


  // Use catalogue dimensions and links, never infer availability from a render.
  const finishes = [
    ["salon", t("Salón y comedor · Elegido","Living and dining · Chosen"),"TA018",["2B"],t("Unicolor. Probar junta arena","One colour. Test sand grout")],
    ["vestibulo", t("Vestíbulo y pasillo","Entrance and hall"),"TA018",["2B"],t("Prolongar el suelo del salón","Continue the living room floor")],
    ["terraza-entrada", t("Patio de entrada","Entrance courtyard"),"TA021",["9A"],t("Carrete unicolor","Single-colour spool")],
    ["cocina", t("Cocina · suelo","Kitchen floor"),"TA003",["T2","1A"],t("Damero en diagonal","Diagonal checkerboard")],
    ["cocina", t("Cocina · pared y salpicadero","Kitchen wall and backsplash"),"TA030",["T2"],t("Horizontal, juntas alineadas","Horizontal, aligned joints")],
    ["porche", t("Porche","Porch"),"TA005",["7A"],t("A media pieza hacia el césped","Half bond towards lawn")],
    ["pasillo", t("Rellano, dormitorios y buhardilla","Landing, bedrooms and attic"),"TA018",["1A"],t("Panal continuo con junta al tono","Continuous hexagon, tonal grout")],
    ["bano-suite", t("Baños · suelo si se renueva","Bath floors if renewed"),"TA003",["1A"],t("Cuadrícula recta","Straight grid")],
    ["bano-familiar", t("Baños · pared si se renueva","Bath walls if renewed"),"TA006",["T2"],t("Horizontal, junta suave","Horizontal, tonal grout")],
    ["aseo", t("Aseo · si se renueva","Cloakroom if renewed"),"TA006",["2B"],t("Solo pared del lavabo","Basin wall only")],
    ["terraza-dormitorios", t("Terraza de dormitorios","Bedroom terrace"),"TA003",["10B"],t("Alinear con el umbral","Align with threshold")],
    ["terraza-buhardilla", t("Terraza superior","Roof terrace"),"TA002",["10B"],t("Cuadrado de mayor tamaño","Larger square")]
  ];
  const headings = [t("Zona","Area"), t("Formato","Format"), t("Color","Colour"), t("Colocación","Layout")];
  $("tiles").innerHTML = `<table><thead><tr>${headings.map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead>
    <tbody>${finishes.map(([id, title, ref, codes, finish]) => {
      const format = tileFormats.find(item => item.ref === ref);
      const colours = codes.map(code => {
        if (!format.colors.includes(code)) throw new Error(ref + " / " + code);
        return `<a href="https://terra-tiles.com/es/${ref.toLowerCase()}-${code.toLowerCase()}">${code}</a>`;
      });
      return `<tr class="${id==="salon" ? "chosen" : ""}"><th scope="row"><a href="#${id}">${title}</a></th>
        <td>${ref} · ${format.size}</td><td>${colours.join(" / ")}</td><td>${finish}</td></tr>`;
    }).join("")}</tbody></table>`;

  // The ranking is editorial. Project names, IDs and destinations belong to the inventory.
  const priority = new Set("SL01 DN01 DN02 EN03 LD01 KT02 MB01 MB04 DR01 DR02 GU02 B201 B204 CH01 CH02 AT01 AT02 AT05 AW01 WS02".split(" "));
  const notes = {
    SL:t("Reservar las baldas más largas para la mesa baja.","Reserve the longest shelves for the coffee table."),
    DN:t("Probar una silla y mantener intacto el tablero.","Try one chair and keep the tabletop intact."),
    EN:t("Comprobar el banco antes de cortar el aparador.","Mock up the bench before cutting the sideboard."),
    KT:t("Primero la bandeja. El carro depende del paso.","Make the tray first. The trolley needs a parking spot."),
    LD:t("Comprobar el giro en la escalera.","Check the turn at the stairs."),
    MB:t("Conservar las mesillas fijas si las hay.","Keep bedsides if attached to the bed."),
    DR:t("Probar los interiores en un módulo.","Trial inserts in one bay."),
    GU:t("Separar los cabeceros solo si hay una unión.","Split headboards only at an existing joint."),
    B2:t("Mantener la cama y el escritorio.","Retain the bed and desk."),
    CH:t("Comprobar la altura de la silla.","Check the chair height."),
    AT:t("Elegir AT05 o AT06. Evitar duplicar la mesa de juegos.","Choose AT05 or AT06. One games table is enough."),
    AW:t("Reservar el tablero largo para dos puestos.","Save the long desktop for two workstations."),
    WS:t("Aprovechar las puertas solo si se sustituyen.","Use the cabinet doors only if replaced.")
  };
  for (const group of furnitureCatalog.rooms) {
    const items = furnitureCatalog.items.filter(item => item.room === group.id);
    if (!items.length) continue;
    const section = document.createElement("details");
    const note = notes[group.id] || t("Comprobar tuberías, puertas y acceso antes de cortar.","Check pipework, doors and access before cutting.");
    const title = en ? group.title : group.es.title;
    section.innerHTML = `<summary><strong>${title}</strong><span>${note}</span></summary><div class="projects"></div>`;
    for (const first of [true,false]) {
      const selected = items.filter(item => priority.has(item.id) === first);
      if (!selected.length) continue;
      const col = document.createElement("div");
      const label = first ? t("Conservar o probar primero","Keep or trial first") : t("Según espacio y necesidad","Conditional or defer");
      col.innerHTML = `<div class="kicker">${label}</div>`;
      for (const item of selected) {
        const link = document.createElement("a");
        link.href = furniture + "#" + group.slug;
        link.dataset.project = item.id;
        link.textContent = item.id + " · " + (en ? item.title : item.es.title) + " →";
        col.append(link);
      }
      section.querySelector(".projects").append(col);
    }
    $("workshop").append(section);
  }
  stories("trials", [
    ["muestra", t("01 · A la luz del día","01 · In the light"),
      t("Comparar las dos piezas 2B con una muestra física de 1A, roble y una junta arena. Apoyar los dos blancos en la pared. Volver a mirarlos de noche con las lámparas encendidas.",
        "Compare both 2B pieces with a physical 1A sample, oak and sand grout. Stand both paint boards against the wall. Look again after dark with the lamps on."),
      sample("fisicas/2B-2"), t("2B · Segunda pieza fotografiada","2B · Second photographed piece"),"../kitchen/selector/muestras/fisicas/index.html#2B",t("Comparar muestras","Compare samples")],
    ["prueba-mesa",t("02 · Alrededor de la mesa","02 · Around the table"),
      t("Marcar con cinta el sofá y la mesa. Sentar a cuatro personas y luego a seis. Abrir las puertas y llevar una bandeja hasta el porche. Repetir allí antes de fijar la lámpara o encargar la mesa baja.",
        "Tape out the sofa and table. Seat four people, then six. Open the doors and carry a tray to the porch. Test the outdoor table too before fixing the pendant or ordering the coffee table."),
      "../living-room/panorama/modelo-inverso.jpg",t("Modelo desde la corredera","Model from the slider"),"../living-room/index.html#medidas",t("Ver medidas","See measurements")],
    ["prueba-taller",t("03 · En el taller","03 · At the workshop"),
      t("Aprobar un frente de cocina junto al granito, un panel de damero rejuntado y una silla retapizada. Ensayar la proyección desde el brazo del sofá antes de hacer el mueble. Numerar la madera recuperada.",
        "Approve a cabinet door against the granite, a grouted checkerboard panel and one re-covered chair. Trial the projector beside the sofa before making the cabinet. Label all reclaimed timber."),
      photo("p11004"), t("Referencia para la mesa SL01","SL01 coffee table reference"),furniture+"#salon", t("Abrir el inventario","Open inventory")]
  ]);

  // Room anchors come from the shared navigation and may refer to content built above.
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  const chapters = [...document.querySelectorAll(".chapters a")];
  const sections = chapters.map(a => document.querySelector(a.hash));
  function highlight() {
    const current = sections.findLastIndex(el => el.getBoundingClientRect().top <= 124);
    chapters.forEach((a,i) => {
      if (i === current) a.setAttribute("aria-current","location");
      else a.removeAttribute("aria-current");
    });
  }
  highlight();
  window.addEventListener("scroll", highlight, {passive:true});
})();
