"use strict";

const TerraPicker = (() => {
  const assets = new URL(".", document.currentScript.src);
  const formats = new Map(tileFormats.map(format => [format.id, format]));
  const colors = formats.get("cuadrado").colors;
  const photographed = new Map(Object.entries({"2B":2,"10B":2,"9A":1,"T2":1,"T3":2,"7A":2}));
  const dual = new Set(["TA002", "TA003", "TA004", "TA018", "TA019", "TA021", "TA022"]);
  const names = {"2B":"Arcilla clara", T2:"Marfil", "10B":"Crema", "9A":"Ocre", "7A":"Arcilla rojiza",
    "6B":"Castaño", "1A":"Arena", "8B":"Terracota", T3:"Gris cálido", "3B":"Tierra oscura", T1:"Carbón"};

  function normalize(surface, base) {
    const shape = formats.has(surface?.shape) ? surface.shape : base.shape;
    const format = formats.get(shape);
    const choose = (choice, fallback) => [choice, choice?.replace(/F$/, ""), fallback, "1A", "T2", ...format.colors]
      .find(code => format.colors.includes(code));
    const requested = surface?.preferredColor ?? surface?.color ?? base.color;
    const preferredColor = colors.includes(requested) ? requested : base.color;
    const color = choose(preferredColor, base.color);
    const requestedSecond = surface && Object.hasOwn(surface, "preferredSecond") ? surface.preferredSecond : surface ? surface.second : base.second;
    const preferredSecond = colors.includes(requestedSecond) ? requestedSecond : null;
    const alternate = format.colors.find(code => code !== color);
    let second = preferredSecond && dual.has(format.ref) ? choose(preferredSecond, alternate) : null;
    if (second === color) second = alternate ?? null;
    const placement = surface?.bond ?? base.bond;
    return {shape, color, second, preferredColor, preferredSecond,
      active: typeof surface?.active === "boolean" ? surface.active : base.active,
      bond: format.group === "Rectangulares" && ["horizontal","vertical","trabada"].includes(placement) ? placement : "vertical"};
  }

  function change(state, patch) {
    const next = {...state, ...patch};
    if (Object.hasOwn(patch, "color")) next.preferredColor = patch.color;
    if (Object.hasOwn(patch, "second")) next.preferredSecond = patch.second;
    return normalize(next, state);
  }

  function element(tag, text, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function button(text, pressed, run, key) {
    const node = element("button", text);
    node.type = "button";
    node.dataset.control = key;
    node.setAttribute("aria-pressed", String(pressed));
    node.onclick = run;
    return node;
  }
  function icon(path) {
    const img = element("img");
    img.src = new URL(path, assets).href;
    img.alt = "";
    return img;
  }

  function render(section, state, {label, toggle, note, onChange,
    twoColors = dual.has(formats.get(state.shape).ref), placement = true, swap = false}) {
    const fmt = formats.get(state.shape);
    const oldPicker = section.querySelector(".picker");
    const focus = section.contains(document.activeElement) ? document.activeElement.dataset.control : null;
    const open = oldPicker?.open ?? false;
    section.classList.add("terra-surface");
    section.replaceChildren(element("h2", label));
    if (note) section.append(element("p", note, "tip"));
    if (toggle) {
      const row = element("label", null, "check");
      const check = element("input");
      check.type = "checkbox"; check.checked = state.active; check.dataset.control = "active";
      check.onchange = () => onChange({active:check.checked});
      row.append(check, document.createTextNode(toggle));
      section.append(row);
    }
    if (state.active) {
      const picker = element("details", null, "picker");
      const summary = element("summary");
      summary.dataset.control = "shape";
      summary.append(icon("formas/"+fmt.ref+".svg"), document.createTextNode(fmt.name+" · "+fmt.size+" · "+fmt.ref));
      const options = element("div", null, "format-list");
      options.setAttribute("role", "group");
      options.setAttribute("aria-label", "Formas TERRA de "+label.toLowerCase());
      for (const f of formats.values()) {
        const b = button("", f.id === state.shape, () => {
          picker.open = false;
          summary.focus({preventScroll:true});
          onChange({shape:f.id});
        }, "shape-"+f.id);
        b.dataset.shape = f.id;
        b.title = b.ariaLabel = f.name+" · "+f.size+" · "+f.ref;
        b.append(icon("formas/"+f.ref+".svg"), document.createTextNode(f.ref));
        options.append(b);
      }
      picker.open = open;
      picker.append(summary, options); section.append(picker);
      if (state.preferredColor && state.preferredColor !== state.color)
        section.append(element("p", state.preferredColor+" sin ficha en "+fmt.ref+" · se muestra "+state.color+".", "tip"));
      if (fmt.group === "Rectangulares" && placement) {
        const row = element("div", null, "segments");
        for (const [bond, title] of [["vertical","Longitudinal"],["horizontal","Transversal"],["trabada","A matajunta"]])
          row.append(button(title, state.bond===bond, () => onChange({bond}), bond));
        section.append(element("h3","Colocación"), row);
      } else if (twoColors) {
        const row = element("div", null, "segments");
        row.append(button("Unicolor", !state.second, () => onChange({second:null}), "unicolor"),
          button(fmt.group === "Cuadrados" ? "Damero" : "Dos colores", !!state.second,
            () => onChange({second:state.second ?? fmt.colors.find(code => code !== state.color)}), "dual"));
        section.append(element("h3","Patrón"), row);
      }
      for (const [key, title] of state.second ? [["color","Baldosa A"],["second","Baldosa B"]] : [["color","Color"]]) {
        const chips = element("div", null, "chips");
        chips.dataset.slot = key;
        chips.setAttribute("role","group"); chips.setAttribute("aria-label", title+" de "+label.toLowerCase());
        for (const code of fmt.colors) {
          const b = button("", state[key]===code, () => onChange({[key]:code}), key+"-"+code);
          b.className = "chip"; b.dataset.color = code;
          b.disabled = !!state.second && code === state[key === "color" ? "second" : "color"];
          const physical=photographed.has(code);
          b.ariaLabel=code+" · "+(names[code]??"Flow");
          b.title=b.ariaLabel+" · "+(physical?"Muestra fotografiada":"Catálogo");
          b.append(icon("muestras/"+(physical?"fisicas/":"")+code+".webp"), document.createTextNode(code));
          chips.append(b);
        }
        section.append(element("h3", title+" · "+state[key]), chips);
        const link = element("a", "Ficha TERRA "+fmt.ref+" · "+state[key]+" ↗", "source-link");
        link.href = "https://terra-tiles.com/es/"+fmt.ref.toLowerCase()+"-"+state[key].toLowerCase();
        link.target = "_blank"; link.rel = "noreferrer";
        section.append(link);
      }
      const samples=element("a","Comparar muestras físicas y catálogo","source-link");
      const code=[state.color,state.second].find(id=>photographed.has(id));
      samples.href=new URL("muestras/fisicas/index.html"+(code?"#"+code:""),assets).href;
      section.append(samples);
      if (swap && state.second) {
        const b = element("button","Intercambiar A y B","swap");
        b.type = "button"; b.dataset.control = "swap"; b.onclick = () => onChange({color:state.second, second:state.color});
        section.append(b);
      }
      if (fmt.ref === "TA023") section.append(element("p","El despiece pentagonal es orientativo.","tip"));
    }
    if (focus) section.querySelector('[data-control="'+focus+'"]')?.focus({preventScroll:true});
  }
  return {formats, colors, dual, photographed, normalize, change, render};
})();
