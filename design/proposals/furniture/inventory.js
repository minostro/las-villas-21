"use strict";
(() => {
  const en = new URLSearchParams(location.search).get("lang") === "en";
  const t = (es, english) => (en ? english : es);
  const $ = (s) => document.querySelector(s);
  const esc = (v) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  if (en) {
    document.documentElement.lang = "en";
    document.title = "Villa 21 · Furniture inventory";
    document.querySelectorAll("[data-en]").forEach((el) => (el.textContent = el.dataset.en));
    $("#language").textContent = "Español";
    $("#language").lang = "es";
    $("#query").placeholder = "Search";
    for (const [id, label] of Object.entries({
      nav: "Rooms",
      rooms: "Room",
      status: "Stage",
      layer: "Image type",
      zoom: "Image",
    }))
      $("#" + id).setAttribute("aria-label", label);
  }
  $("#query").setAttribute("aria-label", t("Buscar en toda la casa", "Search all rooms"));
  const words = {
    "Ground floor": "Planta baja",
    "First floor": "Primera planta",
    Attic: "Buhardilla",
    Basement: "Sótano",
    "Salón & dining": "Salón y comedor",
    Cloakroom: "Aseo",
    "Guest bedroom": "Invitados",
    Landing: "Rellano",
    "Family bathroom": "Baño familiar",
    Entrance: "Entrada",
    "Main bedroom": "Dormitorio principal",
    "En suite": "Baño principal",
    Workshop: "Taller",
    "Child’s room": "Dormitorio infantil",
    "Bedroom 2": "Dormitorio 2",
    Kitchen: "Cocina",
    "Dressing room": "Vestidor",
    "Template on site": "Hacer plantilla",
    Trial: "Prueba",
    "Fit inside wardrobe": "Ajustar al armario",
    "Keep footprint": "Conservar tamaño",
    "Keep actual size": "Conservar tamaño",
    Estimate: "Estimación",
    Model: "Modelo",
    "Fit to table": "Ajustar a la mesa",
    "Fit to KT01": "Ajustar a KT01",
    "Measure first": "Por medir",
    "Fit to ledge": "Ajustar a la repisa",
    "Keep glass size": "Conservar cristal",
    Build: "Construir",
    Remodel: "Reformar",
    Adapt: "Adaptar",
    Optional: "Opcional",
    Proposed: "Propuesta",
    Selected: "Elegido",
    Measuring: "Medición",
    "In progress": "En curso",
    Finished: "Terminado",
    "On hold": "En pausa",
    "Passed over": "Descartado",
  };
  const tr = (k) => (en ? k : words[k] || k);
  const localise = (x) => (en ? x : { ...x, ...x.es });
  const rooms = furnitureCatalog.rooms.map(localise),
    items = furnitureCatalog.items.map(localise),
    photos = furnitureCatalog.photos;
  const room = (id) => rooms.find((x) => x.id === id),
    item = (id) => items.find((x) => x.id === id);
  const terr = { PT: "KT02", GP: "KT02", BT: "KT02", RT: "AT05" };
  const entries = (id) => items.filter((x) => id === "all" || x.room === id);
  const special = { DN: "salon", AW: "buhardilla" };
  const route = (r) => (r.id === "LD" && location.hash === "#pasillo" ? "pasillo" : special[r.id] || r.slug);
  const picture = (x) => (x.id === "SL03" ? "dcorner" : x.id === "SL02" ? "dhearth" : "d" + room(x.room).design);
  const stageNames = [
    "Proposed",
    "Optional",
    "Selected",
    "Measuring",
    "In progress",
    "Finished",
    "On hold",
    "Passed over",
  ];
  // Keep IDs and stage values stable across languages and offline backups.
  const key = "villa21-furniture-v1";
  let edits = {},
    local = true,
    current = "SL",
    layout = "grid",
    active,
    shown = [];
  const record = (x) => ({
    qty: x.qty,
    stage: x.mode === "Optional" ? "Optional" : "Proposed",
    measure: "",
    notes: "",
    ...edits[x.id],
  });
  function validate(v) {
    if (!v || Array.isArray(v) || typeof v !== "object") throw Error("Wrong file");
    for (const [id, m] of Object.entries(v)) {
      if (
        !item(id) ||
        !m ||
        !stageNames.includes(m.stage) ||
        !Number.isInteger(m.qty) ||
        m.qty < 1 ||
        m.qty > 999 ||
        typeof m.measure !== "string" ||
        typeof m.notes !== "string" ||
        m.notes.length > 5000 ||
        m.measure.length > 240
      )
        throw Error("Invalid project");
    }
    return v;
  }
  try {
    edits = validate(JSON.parse(localStorage.getItem(key) || "{}"));
  } catch {
    local = false;
  }
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify(edits));
      local = true;
    } catch {
      local = false;
    }
  }
  const caption = (k) =>
    ({
      ref: t("Referencia comercial", "Product reference"),
      study: t("Propuesta", "Design study"),
      house: t("Foto de la casa", "House photo"),
    })[photos[k].kind];
  function source(k) {
    const p = photos[k],
      url = p.url || "../../../" + p.original + (k.startsWith("2968-") ? "#t=" + k.slice(5) : "");
    return (
      '<a href="' +
      esc(url) +
      '" target="_blank" rel="noopener noreferrer">' +
      esc(en ? p.title : p.title.replace("10 Dec · photo", "10 dic · foto").replace(" at ", " · ")) +
      " ↗</a>"
    );
  }
  const img = (k, full = false) => {
    const p = photos[k];
    return (
      '<img loading="' +
      (full ? "eager" : "lazy") +
      '" src="' +
      (full && p.original && !p.original.endsWith(".mp4") ? "../../../" + p.original : p.src) +
      '" alt="' +
      esc(p.title) +
      '">'
    );
  };
  const tag = (t) =>
    '<span class="chip ' +
    (t === "Optional" || t === "On hold"
      ? "red"
      : t === "Finished"
        ? "done"
        : t === "Passed over"
          ? ""
          : "green") +
    '">' +
    tr(t) +
    "</span>";
  const chip = (k) => '<button data-zoom="' + k + '">' + img(k) + "<span>" + caption(k) + " ↗</span></button>";
  const number = (n) => n + (n === 1 ? t(" ficha", " entry") : t(" fichas", " entries"));
  const options = (val) =>
    stageNames
      .map((x) => '<option value="' + x + '" ' + (x === val ? "selected" : "") + ">" + tr(x) + "</option>")
      .join("");
  const close = '<button class="close" data-close aria-label="' + t("Cerrar", "Close") + '">✕</button>';
  const status = $("#status"),
    layer = $("#layer"),
    query = $("#query"),
    picker = $("#rooms");
  const house = t("Toda la casa", "Whole house");
  function nav() {
    let floor = "",
      html = '<button class="all" data-room="all">' + house + "<b>" + items.length + "</b></button>",
      str = '<option value="all">' + house + "</option>";
    for (const r of rooms) {
      if (r.floor !== floor) {
        str += (floor ? "</optgroup>" : "") + '<optgroup label="' + tr(r.floor) + '">';
        floor = r.floor;
        html += "<small>" + tr(floor) + "</small>";
      }
      const n = entries(r.id).length;
      html += '<button data-room="' + r.id + '">' + r.title + "<b>" + (n || "↗") + "</b></button>";
      str += '<option value="' + r.id + '">' + r.title + (n ? " · " + n : "") + "</option>";
    }
    $("#nav").innerHTML = html;
    picker.innerHTML = str + "</optgroup>";
    status.innerHTML = '<option value="">' + t("Todos los estados", "All stages") + "</option>" + options();
  }
  function roomLinks(r) {
    if (!r)
      return '<a href="../../../index.html#estancias">' + t("Recorrer la casa", "Explore the house") + " →</a>";
    const id = route(r),
      links = ['<a href="' + VillaNav.roomURL(id) + '">' + t("Ver estancia", "View room") + " →</a>"];
    const sibling = { SL: "DN", DN: "SL", AT: "AW", AW: "AT" }[r.id];
    if (sibling) links.push('<a href="#' + room(sibling).slug + '">' + room(sibling).title + " →</a>");
    if (["flexible", "invitados"].includes(id))
      links.push('<a href="../studio/index.html?room=' + id + '">' + t("Editor 3D", "3D editor") + " →</a>");
    if (r.id === "SL")
      links.push(
        '<a href="../living-room/rincon/' +
          t("index", "en") +
          '.html">' +
          t("Rincón del sofá", "Sofa corner") +
          " →</a>",
      );
    return links.join("");
  }
  function card(x) {
    const m = record(x),
      k = layer.value === "wood" ? x.loc[0] : "p" + x.ref;
    const fit =
      layer.value === "ref" &&
      ["11052", "6928", "11107", "6240", "6605", "11171", "1869", "9149", "1005"].includes(x.ref);
    const size = m.measure
      ? t("Medida", "Measured") + " · " + m.measure + (/cm/i.test(m.measure) ? "" : " cm")
      : tr(x.fit) + (x.size !== "—" ? " · " + x.size + " cm" : "");
    return `<button class="card" data-item="${x.id}" aria-label="${x.title}">
  <div class="cover ${fit ? "contain" : ""}">${img(k)}<span class="tag">${caption(k)}</span></div>
  <div class="cardBody">
  <div class="row spread"><span class="label">${x.id}　/　${x.mode === "Optional" ? t("Variante", "Option") : tr(x.mode)}</span>${tag(m.stage)}</div>
  <h3>${x.title}</h3>
  <div class="meta fine"><strong class="dark">${t("Cant.", "Qty")} ${m.qty}${x.unit ? t(" lote", " set") : ""}</strong><span>·</span><span>${esc(size)}</span></div>
  <div class="origin">${img(x.loc[0])}<div><span>${t("Origen · ", "From ")}${tr(x.from)}</span>${x.src}</div><span aria-hidden="true">→</span></div>
  <div class="printNote">${x.finish}<br>${x.check}<br>${esc(m.notes)}</div></div></button>`;
  }
  const match = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  function render() {
    const q = match(query.value.trim()),
      scope = q ? "all" : current,
      single = scope !== "all",
      r = room(scope);
    picker.value = scope;
    const scene = r ? route(r) : "";
    $("#angle-index").hash = scene;
    $("#furniture-index").href = location.href;
    $("#language").href = (en ? "index.html" : "index.html?lang=en") + location.hash;
    document.querySelectorAll("#nav button").forEach((b) => {
      b.classList.toggle("active", b.dataset.room === scope);
      b.setAttribute("aria-current", b.dataset.room === scope ? "page" : "false");
    });
    shown = entries(scope).filter(
      (x) =>
        (!status.value || status.value === record(x).stage) &&
        (!q ||
          match(
            [
              room(x.room).title,
              tr(room(x.room).floor),
              x.id,
              x.src,
              tr(x.from),
              x.title,
              x.plan,
              x.finish,
              x.add,
              x.alt1,
              x.alt2,
              record(x).notes,
              photos["p" + x.ref].title,
            ].join(" "),
          ).includes(q)),
    );
    const optional = shown.filter((x) => record(x).stage === "Optional").length,
      selected = shown.filter((x) =>
        ["Selected", "Measuring", "In progress", "Finished"].includes(record(x).stage),
      ).length;
    const lead = q
      ? t(
          "Busca por nombre, estancia, mueble original, acabado o nota.",
          "Search by project, room, source, finish or note.",
        )
      : single
        ? r.brief
        : t(
            "Conservamos la mesa de comedor entera. Desmontamos la librería y el aparador para aprovechar primero las tablas macizas más largas.",
            "Keep the dining table whole, dismantle the wall unit and sideboard, and allocate the longest sound boards first.",
          );
    $("#intro").innerHTML =
      `<div class="hero"><div><small>Villa 21　 /　 ${q ? t("Búsqueda", "Search") : single ? tr(r.floor) : t("Todas las plantas", "All floors")}</small>
  <h1>${q ? t("Resultados", "Search results") : single ? r.title : house}</h1><p>${lead}</p>
  <div class="tags row"><span class="chip">${terr[scope] ? t("Uso compartido", "Shared pieces") : number(shown.length)}</span>
  ${optional ? '<span class="chip red">' + optional + t(optional === 1 ? " opcional" : " opcionales", " optional") + "</span>" : ""}
  ${selected ? '<span class="chip green">' + selected + t(selected === 1 ? " elegido" : " elegidos", " chosen") + "</span>" : ""}</div>
  <div class="room-links">${roomLinks(r)}</div></div>
  <div class="pair">${chip(r?.photo || "salon0")}${chip(single ? "d" + r.design : "dmain")}</div></div>`;
    const grid = (arr) =>
      '<div class="grid ' + (layout === "list" ? "tabular" : "") + '">' + arr.map(card).join("") + "</div>";
    let out = "";
    if (terr[scope]) {
      const shared = item(terr[scope]);
      out =
        '<div class="notice">' +
        t(
          "Esta pieza se cuenta y se exporta solo en su estancia de origen",
          "This piece is counted and exported only in its home room",
        ) +
        ' · <a href="#' +
        room(shared.room).slug +
        '">' +
        room(shared.room).title +
        " →</a></div>" +
        grid([shared]);
    } else if (!shown.length)
      out =
        '<div class="empty"><h3>' +
        t("Sin resultados", "No matching entries") +
        '</h3><br><button class="btn" data-act="clear">' +
        t("Borrar filtros", "Clear filters") +
        "</button></div>";
    else if (single) out = grid(shown);
    else
      for (const rm of rooms) {
        const part = shown.filter((x) => x.room === rm.id);
        if (part.length)
          out +=
            '<div class="section row spread"><button data-room="' +
            rm.id +
            '">' +
            rm.title +
            " ↗</button><b>" +
            tr(rm.floor) +
            " · " +
            number(part.length) +
            "</b></div>" +
            grid(part);
      }
    $(".bar").hidden = Boolean(terr[scope]);
    $("#cards").innerHTML = out;
    $("#foot").innerHTML =
      t(
        "Abre una ficha para ver fotos, medidas y alternativas. Las referencias comerciales ilustran piezas similares. ",
        "Open a project for photos, dimensions and alternatives. The product references illustrate comparable pieces. ",
      ) +
      (local
        ? t("Los cambios se guardan en este navegador.", "Edits stay in this browser.")
        : t("Exporta una copia antes de cerrar.", "Export a backup before closing.")) +
      ' <button data-act="guide"><u>' +
      t("Guía", "Guide") +
      "</u></button>";
  }
  function go(id) {
    current = id;
    query.value = "";
    status.value = "";
    render();
    window.scrollTo(0, 0);
    const b = $("#nav .active");
    if (b.offsetParent) b.scrollIntoView({ block: "nearest" });
  }
  function navigate(id) {
    const hash = "#" + (room(id)?.slug || "all");
    if (hash === location.hash) go(id);
    else location.hash = hash;
  }
  function visit() {
    if ($("#detail").open) $("#detail").close();
    const slug = location.hash.slice(1);
    go(slug === "all" ? "all" : slug === "pasillo" ? "LD" : rooms.find((r) => r.slug === slug)?.id || "SL");
  }
  function show(d) {
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  }
  function selectPic(k) {
    const p = photos[k];
    $("#image").innerHTML =
      '<button class="large" data-zoom="' +
      k +
      '">' +
      img(k) +
      '<span class="tag">' +
      caption(k) +
      ' ↗</span></button><div class="caption fine">' +
      source(k) +
      "</div>";
    document.querySelectorAll("[data-pic]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.pic === k));
    $("#borrow").textContent =
      p.kind === "ref"
        ? active.detail
        : p.kind === "study"
          ? t(
              "Estudio de Villa 21 para comparar el ambiente y las proporciones.",
              "A Villa 21 concept for atmosphere and proportions.",
            )
          : t(
              "Imagen original de Villa 21. Comprobar medidas y estado en la casa.",
              "Original Villa 21 view. Confirm measurements and condition on site.",
            );
  }
  function zoom(k) {
    const d = $("#zoom");
    d.innerHTML = img(k, true) + '<div class="row spread">' + source(k) + close + "</div>";
    show(d);
  }
  function openItem(id) {
    const x = item(id),
      m = record(x),
      r = room(x.room),
      d = $("#detail"),
      idx = shown.indexOf(x);
    active = x;
    const pics = [
      ["p" + x.ref, t("Referencia", "Reference")],
      ...x.loc.map((k, i) => [k, i ? t("Detalle ", "Detail ") + i : t("Origen", "Source")]),
      [picture(x), t("Propuesta", "Study")],
    ];
    if (!x.loc.includes(r.photo)) pics.push([r.photo, t("Estancia", "Room")]);
    if (id === "SL01") pics.push(["dmain", "Dossier"]);
    const desc = [
      [t("Cantidad inicial", "Initial quantity"), x.qty + (x.unit ? t(" lote", " set") : "")],
      [t("Origen", "Source"), tr(x.from) + " · " + x.src],
      [
        t("Medidas", "Size"),
        x.size === "—"
          ? tr(x.fit)
          : x.size + " cm · " + tr(x.fit).toLowerCase() + t(" (ancho × fondo × alto)", " (W × D × H)"),
      ],
      [t("Acabado", "Finish"), x.finish],
      [t("Material extra", "Also needed"), x.add],
    ];
    const prev = shown[(idx + shown.length - 1) % shown.length],
      next = shown[(idx + 1) % shown.length];
    d.innerHTML = `<div class="dialogtop row spread"><button data-jump="${r.id}">${r.title} ↗</button><div class="row">
 ${idx >= 0 && shown.length > 1 ? `<button aria-label="${t("Anterior", "Previous")}" class="round" data-item="${prev.id}">←</button><span class="fine">${idx + 1} / ${shown.length}</span><button aria-label="${t("Siguiente", "Next")}" class="round" data-item="${next.id}">→</button>` : ""}${close}</div></div>
 <div class="detail"><div class="visuals"><div id="image"></div><div class="thumbs">
 ${pics.map(([k, name]) => '<button data-pic="' + k + '">' + img(k) + name + "</button>").join("")}</div><div id="borrow" class="notice"></div></div>
 <div class="summary"><small>${x.id}　/　${tr(x.mode)}　/　${t("Catálogo", "Catalogue")} ${x.n}</small><h2 id="project-title">${x.title}</h2>
 <p>${x.plan}</p><dl class="sheet">${desc.map(([k, v]) => "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>").join("")}</dl>
 <div class="notice"><strong>${t("Antes de cortar", "Before cutting")}</strong><br>${x.check}</div>
 <details><summary>${t("Dos alternativas", "Two alternatives")}</summary><p><strong>B</strong>　${x.alt1}</p><p><strong>C</strong>　${x.alt2}</p>
 <p class="fine">${t("Anota tu opción preferida. Reserva cada pieza de madera una sola vez.", "Record your preferred option below. Allocate each source only once.")}</p></details>
 <div class="form"><h3>${t("Ficha de taller", "Workshop record")}</h3><div class="fields">
 <label>${t("Estado", "Stage")}<select id="stage">${options(m.stage)}</select></label>
 <label>${t("Cantidad", "Quantity")}<input type="number" id="qty" min="1" max="999" value="${m.qty}"></label>
 <label class="span">${t("Medidas reales en cm", "Measured size in cm")}<input maxlength="240" id="measure" placeholder="${t("Ancho × fondo × alto", "Width × depth × height")}" value="${esc(m.measure)}"></label>
 <label class="span">${t("Notas", "Notes")}<textarea id="notes" rows="3" maxlength="5000" placeholder="${t("Tablas, acabado u opción elegida…", "Board lengths, finish or preferred option…")}">${esc(m.notes)}</textarea></label>
 </div><div id="saveState" aria-live="polite" class="fine"></div></div></div></div>`;
    const warn = t("Exporta una copia antes de cerrar.", "Session only. Export a backup before closing.");
    function save() {
      let qty = Number($("#qty").value);
      const ok = $("#qty").validity.valid && qty > 0;
      if (!ok) qty = record(x).qty;
      edits[x.id] = {
        stage: $("#stage").value,
        qty,
        measure: $("#measure").value.trim(),
        notes: $("#notes").value,
      };
      persist();
      $("#saveState").textContent = !ok
        ? t(
            "Indica un número entero entre 1 y 999. Se mantiene la cantidad anterior.",
            "Enter a whole number from 1 to 999. Previous quantity retained.",
          )
        : local
          ? t("Guardado en este navegador.", "Saved in this browser.")
          : warn;
    }
    d.querySelectorAll("input,select,textarea").forEach((el) => (el.oninput = save));
    $("#saveState").textContent = local
      ? t("Los cambios se guardan en este navegador.", "Edits save in this browser.")
      : warn;
    selectPic(layer.value === "wood" ? x.loc[0] : "p" + x.ref);
    show(d);
  }
  $("#detail").onclose = render;
  function panel(title, content) {
    const d = $("#panel");
    d.innerHTML =
      '<div class="dialogtop row spread"><small>Villa 21　/　' +
      t("Inventario", "Inventory") +
      "</small>" +
      close +
      '</div><div class="panel"><h2 id="tool-title">' +
      title +
      "</h2>" +
      content +
      "</div>";
    show(d);
  }
  function guide() {
    panel(
      t("Guía del inventario", "Inventory guide"),
      t(
        `<p>Elige la estancia donde irá el mueble. Cambia de Referencias a Muebles actuales para ver las piezas que se aprovecharán. Cada ficha ofrece una idea principal y dos alternativas. Las terrazas comparten piezas con el interior.</p>
 <h3>Madera maciza</h3><p>Los propietarios confirman que los muebles son de madera maciza. Anota longitud útil, ancho, grosor, veta y defectos de cada tabla. Prueba el acabado en una zona oculta. El roble claro es una referencia de color.</p>
 <p>Conserva la mesa de comedor entera. Reserva las baldas para SL01, los paneles bajos para SL02 y los cristales para AW02. La tapa del aparador va a EN01 y los cajones a MB02.</p>
 <h3>Ficha de taller</h3><p>Las medidas del modelo son orientativas. Introduce las medidas reales en centímetros. El recuento de elegidos incluye los que están en medición, en curso o terminados. AT05 y AT06 son alternativas entre sí para la mesa grande.</p>
 <p>Las notas y decisiones se guardan en tu navegador. Para recuperar los cambios del inventario local, entra en Exportar e importa la copia JSON.</p>
 <p class="fine">Las imágenes de referencia de fabricantes y tiendas pueden incluir fotografías y recreaciones. Cada imagen enlaza con su fuente. Las fotos de la casa y las propuestas proceden del archivo de Villa 21.</p>`,
        `<p>Choose the room where the piece will live. Switch from References to Source furniture to see the original pieces. Each record offers a main proposal and two alternatives. Outdoor areas share pieces with the interior.</p>
 <h3>Solid wood</h3><p>The owner confirms solid wood. Record usable length, width, thickness, grain and defects for each board. Test a hidden patch. Pale oak is a colour reference.</p>
 <p>Keep the dining table whole. Reserve the widest shelves for SL01, the lower panels for SL02 and the glazing for AW02. The sideboard top goes to EN01 and the drawers to MB02.</p>
 <h3>Workshop record</h3><p>Model sizes are for planning only. Enter actual dimensions in centimetres. The chosen count includes pieces being measured, built or finished. AT05 and AT06 are alternatives for the larger table.</p>
 <p>Notes and decisions stay in your browser. To bring over edits from the local inventory, open Export and import its JSON backup.</p>
 <p class="fine">Product references from makers and retailers may include staged or rendered imagery. Each image links to its source. House photos and design studies come from the Villa 21 archive.</p>`,
      ),
    );
  }
  function saveFile(name, body, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function csv(arr) {
    const cell = (x) => {
      let s = String(x ?? "");
      if (/^\s*[=+@-]/.test(s)) s = "'" + s;
      return '"' + s.replaceAll('"', '""') + '"';
    };
    const rows = [
      t(
        "Planta|Estancia|ID|Proyecto|Cantidad inicial|Cantidad actual|Unidad|Trabajo|Estado|Ancho × fondo × alto (cm)|Tipo de medida|Medidas reales (cm)|Procedencia|Mueble original|Propuesta|Acabado|Material extra|Comprobar|Alternativa B|Alternativa C|Notas de taller|Referencia|Enlace|Foto|Estudio|ID de catálogo",
        "Level|Room|ID|Project|Proposed quantity|Current quantity|Unit|Work|Stage|Planning W × D × H (cm)|Size basis|Measured size (cm)|Source room|Source furniture|Plan|Finish|Also needed|Check|Alternative B|Alternative C|Workshop notes|Product reference|Reference link|Source photo|Design study|Original catalogue ID",
      ).split("|"),
    ];
    const url = (k) => new URL("../../../" + photos[k].original, location.href).href;
    for (const x of arr) {
      const r = room(x.room),
        m = record(x),
        p = photos["p" + x.ref];
      rows.push([
        tr(r.floor),
        r.title,
        x.id,
        x.title,
        x.qty,
        m.qty,
        x.unit ? t("lote", "set") : t("pieza", "piece"),
        tr(x.mode),
        tr(m.stage),
        x.size,
        tr(x.fit),
        m.measure,
        tr(x.from),
        x.src,
        x.plan,
        x.finish,
        x.add,
        x.check,
        x.alt1,
        x.alt2,
        m.notes,
        p.title,
        p.url,
        url(x.loc[0]),
        url(picture(x)),
        x.n,
      ]);
    }
    saveFile(
      "Villa-21-" + (arr === items ? "inventory" : query.value ? "matches" : current) + "-furniture.csv",
      "\ufeff" + rows.map((row) => row.map(cell).join(",")).join("\r\n"),
      "text/csv;charset=utf-8",
    );
  }
  function exp() {
    panel(
      t("Exportar inventario", "Export inventory"),
      `<p>${t("El CSV incluye descripciones, enlaces, medidas y notas.", "The spreadsheet includes descriptions, source links, measurements and notes.")}</p>
 <div><button class="btn primary" data-act="csvAll">${house} · ${number(items.length)} ↓ CSV</button></div>
 ${shown.length ? '<div><button class="btn" data-act="csv">' + t("Vista actual", "Current view") + " · " + number(shown.length) + " ↓ CSV</button></div>" : ""}
 <div><button class="btn" data-act="print">${t("Imprimir esta vista", "Print this view")}</button></div>
 <h3>${t("Trasladar los cambios", "Move your edits")}</h3>
 <p>${t("La ficha de taller se guarda en este navegador. Usa una copia JSON para llevar los cambios a otro dispositivo.", "Workshop records stay in this browser. Use a JSON backup to take edits to another device.")}</p>
 <div class="row"><button class="btn" data-act="backup">${t("Guardar copia", "Save backup")} ↓</button>
 <button class="btn" data-act="import">${t("Importar copia", "Import backup")}</button></div><p class="fine" role="status" id="report"></p>`,
    );
  }
  $("#import").onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      const a = JSON.parse(await f.text());
      if (a.format !== "villa21-1") throw Error();
      const v = validate(a.edits),
        n = number(Object.keys(v).length);
      if (
        !confirm(
          t(
            "¿Importar " + n + "? Se sustituirán las fichas coincidentes.",
            "Merge " + n + "? Matching records will be replaced.",
          ),
        )
      )
        return;
      edits = { ...edits, ...v };
      persist();
      render();
      $("#report").textContent = t("Importación completada · ", "Imported · ") + n;
    } catch {
      $("#report").textContent = t(
        "Selecciona una copia JSON de Villa 21. No se importó ningún cambio.",
        "Choose a Villa 21 inventory backup. No changes imported.",
      );
    }
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) {
      if (e.target.matches("dialog")) {
        const rect = e.target.getBoundingClientRect();
        if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
          e.target.close();
      }
      return;
    }
    const d = b.dataset;
    if ("close" in d) b.closest("dialog").close();
    if (d.room) navigate(d.room);
    if (d.jump) {
      $("#detail").close();
      navigate(d.jump);
    }
    if (d.mode) {
      layout = d.mode;
      document.querySelectorAll("[data-mode]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      render();
    }
    if (d.item) openItem(d.item);
    if (d.pic) selectPic(d.pic);
    if (d.zoom) zoom(d.zoom);
    switch (d.act) {
      case "guide":
        guide();
        break;
      case "clear":
        go(current);
        break;
      case "export":
        exp();
        break;
      case "csvAll":
        csv(items);
        break;
      case "csv":
        csv(shown);
        break;
      case "print":
        $("#panel").close();
        window.print();
        break;
      case "backup":
        saveFile(
          "Villa-21-workshop.json",
          JSON.stringify({ format: "villa21-1", edits }, null, 2),
          "application/json",
        );
        break;
      case "import":
        $("#import").click();
        break;
    }
  });
  picker.onchange = () => navigate(picker.value);
  query.oninput = () => {
    if (terr[current] && !query.value) status.value = "";
    render();
    window.scrollTo(0, 0);
  };
  status.onchange = layer.onchange = render;
  window.addEventListener("hashchange", visit);
  nav();
  visit();
})();
