"use strict";
const KitchenFinishes = (() => {
  const assetRoot = new URL(".",document.currentScript.src);
  const el = id => document.getElementById(id);
  const paints = [
    { id: "blanco", name: "Blanco neutro", sample: "#f4f3ef" },
    { id: "calido", name: "Blanco cálido", sample: "#eaddc9" },
    { id: "bicolor", name: "Blanco y arena", sample: "linear-gradient(90deg, #f4f3ef 50%, #bda58e 50%)" },
  ];
  const woods = [
    { id: "miel", name: "Miel actual", sample: "#ad6828" },
    { id: "claro", name: "Natural claro", sample: "#c5a27e" },
    { id: "nogal", name: "Nogal", sample: "#73513a" },
    { id: "blanca", name: "Blanco liso", sample: "#f4f4f4" },
  ];
  const menus = {paint: paints, wood: woods, backsplash: [
    {id:"wall", name:"Igual que la pared", sample:"transparent"},
    {id:"w3s", name:"Terrazo W3S", sample:`url("${new URL("muestras/w3s.webp",assetRoot)}") center / cover`},
    {id:"zellige-1122", name:"Zellige 1122 · 5 × 15 cm", sample:`url("${new URL("muestras/zellige-1122.webp",assetRoot)}") left center / 340% auto`},
  ]};
  const formatsById = Object.fromEntries(tileFormats.map(format => [format.id, format]));
  const buttonGroups = {
    glass: { esmerilado: "Esmerilado", transparente: "Transparente" },
    wallPattern: { vertical: "Vertical", horizontal: "Horizontal", trabada: "A matajunta" },
    wallShape: Object.fromEntries(tileFormats.map(format => [format.id, format.name])),
    floorShape: Object.fromEntries(tileFormats.map(format => [format.id, format.name])),
    squarePattern: { damero: "Damero", unicolor: "Unicolor" },
  };
  const initial = { wall: "1A", first: "T2", second: "1A", paint: "blanco", wood: "miel", glass: "esmerilado",
    walls:"linen-white", ceiling:"neutral-white", wallTiled:true, backsplash:"wall",
    wallPattern: "vertical", wallShape: "ta030", floorShape: "cuadrado", squarePattern: "damero", single: null };
  const storageKey = "villa21.kitchen-selector.v1";
  function restored(candidate) {
    if (!candidate || typeof candidate !== "object") return null;
    const state = { ...initial, ...candidate };
    delete state.table; // Retired layout in older saved comparisons.
    for (const surface of ["walls","ceiling"]) {
      if (!RoomPaint.tones.has(state[surface])) state[surface] = initial[surface];
    }
    if (typeof state.wallTiled !== "boolean") state.wallTiled = initial.wallTiled;
    if (!menus.backsplash.some(option => option.id === state.backsplash)) state.backsplash = initial.backsplash;
    const supported = Object.entries(menus).every(([key, options]) =>
      options.some(option => option.id === state[key])
    ) && Object.entries(buttonGroups).every(([key, options]) => Object.hasOwn(options,state[key]));
    const validTiles = [state.wall,state.first,state.second,state.single ?? state.first].every(code => TerraPicker.colors.includes(code));
    return supported && validTiles && state.first !== state.second ? state : null;
  }

  function floorFormat(state) { return formatsById[state.floorShape]; }
  function isSquare(state) { return floorFormat(state).group === "Cuadrados"; }
  function isChecker(state) { return isSquare(state) && state.squarePattern === "damero"; }
  function usesFloorLayer(state) { return !["cuadrado", "hexagono"].includes(state.floorShape); }

  // Preserve the user's preferred colours when moving through a format with a
  // smaller palette. Only the effective colours are rendered or linked.
  function availableColor(colors, preferred, exclude) {
    return [preferred, preferred?.replace(/F$/, ""), "1A", "T2", ...colors]
      .find(color => colors.includes(color) && color !== exclude);
  }
  function firstColor(state) { return availableColor(floorFormat(state).colors, state.first); }
  function secondColor(state) { return availableColor(floorFormat(state).colors, state.second, firstColor(state)); }
  function singleColor(state) { return availableColor(floorFormat(state).colors, state.single ?? state.first); }
  function wallFormat(state) { return formatsById[state.wallShape]; }
  function wallColor(state) { return availableColor(wallFormat(state).colors, state.wall); }
  const sampledWall=state=>state.wallTiled && TerraPicker.photographed.has(wallColor(state));
  const sampledFloor=state=>(isChecker(state)?[firstColor(state),secondColor(state)]:[singleColor(state)])
    .some(code=>TerraPicker.photographed.has(code));
  function wallBond(state) { return wallFormat(state).group === "Rectangulares" ? state.wallPattern : ""; }
  function wallCaption(state) {
    if (!state.wallTiled) return RoomPaint.tones.get(state.walls).name;
    const format = wallFormat(state);
    return [format.ref, buttonGroups.wallPattern[wallBond(state)] ?? format.name, wallColor(state)].join(" · ");
  }
  function floorCaption(state) {
    const format = floorFormat(state);
    const title = isChecker(state) ? "Damero " + firstColor(state) + "/" + secondColor(state)
      : format.name + " " + singleColor(state);
    return title + " · " + format.ref;
  }

  const cameras = { coccion: "Zona de cocción", entrada: "Desde la entrada", "frente-opuesto": "Frente opuesto" };
  // Embedded assets also work when the selector is opened directly from disk.
  window.villa21Scans = Object.create(null);
  const pending = new Map();
  function bundle(key) {
    if (window.villa21Scans[key]) return Promise.resolve(window.villa21Scans[key]);
    if (pending.has(key)) return pending.get(key);
    const request = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const version = key.startsWith("salpicadero/") ? "zellige1122" : "native1";
      script.src = new URL("catalogo/" + key + ".js?v=" + version, assetRoot).href;
      function done() {
        script.remove();
        pending.delete(key);
        const scans = window.villa21Scans[key];
        if (scans) resolve(scans);
        else reject(new Error("No se pudo abrir " + key));
      }
      script.onload = script.onerror = done;
      document.head.append(script);
    });
    pending.set(key, request);
    return request;
  }

  function angleLayers(state, view) {
    const prefix = "angulos/"+view+"-";
    const layers = [[prefix+"base","base"], ...extraSurfaces(state, view)];
    if (state.wallTiled && !sampledWall(state) && state.wallShape === "ta030" && (state.wallPattern !== "trabada" || wallColor(state) !== "1A")) {
      layers.push([prefix+"pared-"+state.wallPattern,wallColor(state)]);
    }
    if (state.paint !== "blanco") layers.push([prefix+"muebles",state.paint]);
    if (state.wood !== "blanca") layers.push([prefix+"madera",state.wood]);
    if (state.glass !== "transparente") layers.push([prefix+"cristal",state.glass]);
    return layers;
  }

  function cookingLayers(state) {
    const layers = [["cocina/base","base"], ...extraSurfaces(state,"coccion")];
    const wall = wallColor(state);
    if (state.wallTiled && !sampledWall(state) && state.wallShape === "ta030" && (wall !== "1A" || state.wallPattern !== "vertical")) {
      const bond = state.wallPattern === "vertical" ? "pared" : state.wallPattern;
      layers.push(["cocina/pared-"+bond,wall]);
    }
    if (state.paint !== "blanco") layers.push(["cocina/muebles",state.paint]);
    if (state.wood !== "miel") layers.push(["cocina/madera",state.wood]);
    return layers;
  }

  function extraSurfaces(state, view) {
    const layers = [];
    if (state.wallTiled && !sampledWall(state) && state.wallShape !== "ta030") {
      const key = "paredes/"+view+"-";
      const pattern = [state.wallShape,wallBond(state)].filter(Boolean).join("-");
      layers.push([key+"material",wallColor(state)], [key+"juntas",pattern]);
    }
    return layers;
  }

  function withoutTableLayers(state, view) {
    const key = "sin-mesa/"+view+"-";
    const layers = [[key+"escena","base"]];
    if (view !== "coccion") {
      if (state.paint !== "blanco") layers.push([key+"escena",state.paint]);
      if (state.wood !== "blanca") layers.push([key+"escena",state.wood]);
      if (state.wallTiled && !sampledWall(state) && state.wallShape !== "ta030") {
        const bond = [state.wallShape,wallBond(state)].filter(Boolean).join("-");
        layers.push([key+"pared-material",wallColor(state)], [key+"pared-juntas",bond]);
      } else if (state.wallTiled && !sampledWall(state) && (state.wallPattern !== "trabada" || wallColor(state) !== "1A")) {
        layers.push([key+"pared-"+state.wallPattern,wallColor(state)]);
      }
    }
    if(sampledFloor(state))return layers;
    const checker = isChecker(state);
    // The angle photographs already contain TA018 in 8B. Tint their tile
    // faces for solid finishes, keeping the photographed joints in place.
    if (view !== "coccion" && state.floorShape === "hexagono" && !singleColor(state).endsWith("F")) {
      if (singleColor(state) !== "8B") layers.push([key+"hexagono",singleColor(state)]);
      return layers;
    }
    const originalChecker = view === "coccion" && checker && state.floorShape === "cuadrado"
      && firstColor(state) === "T2" && secondColor(state) === "1A";
    if (!originalChecker) {
      layers.push([key+"material",checker ? firstColor(state) : singleColor(state)]);
      if (checker) layers.push([key+floorFormat(state).ref.toLowerCase()+"-b",secondColor(state)]);
      layers.push([key+"juntas",state.floorShape]);
    }
    return layers;
  }

  async function decodeLayer([key,id]) {
    const choices = await bundle(key);
    const [x,y,data] = choices[id];
    const image = new Image();
    image.src = "data:image/webp;base64,"+data;
    await image.decode();
    return {image,x,y};
  }
  const samplePlanes=new Map();
  async function projectSamples(ctx,view,surface,selection) {
    const key=view+"/"+surface;
    if(!samplePlanes.has(key)){
      const job=bundle("muestras/"+view).then(maps=>Promise.all(maps[surface].map(async plane=>{
        const image=new Image();
        image.src="data:image/webp;base64,"+plane.image;
        await image.decode();
        return HouseRender.photographicPlane(image,plane.x,plane.y,plane.transform);
      })));
      samplePlanes.set(key,job);
      job.catch(()=>samplePlanes.delete(key));
    }
    const [planes,texture]=await Promise.all([samplePlanes.get(key),HouseRender.material(selection)]);
    for(const draw of planes)draw(ctx,texture);
  }

  function newCanvas(width,height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  // Trace the ceiling against the photographed cornices and tall cabinets.
  // Coordinates use a 960-pixel-wide reference for each native camera crop.
  const ceilingOutline={
    coccion:[[42,0],[960,0],[960,86],[593,166],[139,40],[139,31]],
    entrada:[[0,0],[806,0],[774,18],[774,48],[741,63],[747,75],[754,84],[754,97],
      [741,100],[741,118],[728,121],[728,124],[472,141],[236,99],[236,91],[20,42],[0,38]],
    "frente-opuesto":[[108,0],[960,0],[960,92],[758,92],[758,73],[377,77],[361,53],[196,55]]
  };
  function paintCeiling(canvas, view, tone) {
    // The native photographic proposal supplies Neutral White under the room lighting.
    if (tone === initial.ceiling) return;
    const ctx = canvas.getContext("2d");
    ctx.save();
    const scale = canvas.width/960;
    ctx.beginPath();
    ceilingOutline[view].forEach(([x,y],i) => ctx[i ? "lineTo" : "moveTo"](x*scale,y*scale));
    ctx.closePath();
    ctx.globalCompositeOperation = "multiply";
    const rgb = RoomPaint.tones.get(tone).rgb;
    const white = RoomPaint.tones.get(initial.ceiling).rgb;
    ctx.fillStyle = "rgb("+rgb.map((v,i)=>Math.min(255,Math.round(v*255/white[i]))).join(",")+")";
    ctx.fill();
    ctx.restore();
  }

  async function paintWall(ctx, view, tone) {
    const {image,x,y} = await decodeLayer(["paredes/"+view+"-pintura","luz"]);
    const layer = newCanvas(image.width,image.height);
    const paint = layer.getContext("2d");
    paint.fillStyle = RoomPaint.tones.get(tone).color;
    paint.fillRect(0,0,layer.width,layer.height);
    paint.globalCompositeOperation = "multiply";
    paint.drawImage(image,0,0);
    paint.globalCompositeOperation = "destination-in";
    paint.drawImage(image,0,0);
    ctx.drawImage(layer,x,y);
    layer.width = layer.height = 1;
  }

  async function picture(state, view) {
    const paths = view === "coccion" ? cookingLayers(state) : angleLayers(state,view);
    paths.push(...withoutTableLayers(state,view));
    const layers = await Promise.all(paths.map(decodeLayer));
    const photo = layers[0].image;
    const native = newCanvas(photo.naturalWidth,photo.naturalHeight);
    const context = native.getContext("2d");
    for (const {image,x,y} of layers) context.drawImage(image,x,y);
    if(sampledFloor(state)){
      const checker=isChecker(state);
      await projectSamples(context,view,"floor",{shape:state.floorShape,color:checker?firstColor(state):singleColor(state),
        second:checker?secondColor(state):null,bond:"vertical"});
    }
    if(sampledWall(state))await projectSamples(context,view,"wall",{shape:state.wallShape,color:wallColor(state),bond:state.wallPattern});
    if (!state.wallTiled) await paintWall(context,view,state.walls);
    if (state.backsplash !== "wall" && view !== "frente-opuesto") {
      const {image,x,y} = await decodeLayer(["salpicadero/"+view,state.backsplash]);
      context.drawImage(image,x,y);
    }
    paintCeiling(native,view,state.ceiling);

    // The window and clear glass have registered close-up photographs. Scale
    // the finished wide shot just once, then draw those from their own masters.
    const details = [];
    if (view === "coccion" && state.wood === "blanca") details.push(["cocina/detalles","blanca",1036,860]);
    if (view === "coccion" && state.glass === "transparente") details.push(["cocina/detalles","transparente",1548,990]);
    if (view === "entrada") {
      details.push(["angulos/entrada-detalle-ventana","estor"]);
      if (state.wood === "blanca") details.push(["angulos/entrada-detalle-ventana","lamas"]);
    }
    if (!details.length) return native;
    const large = newCanvas(native.width*2,native.height*2);
    const ctx = large.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(native,0,0,large.width,large.height);
    native.width = native.height = 1;
    for (const [key,id,width,height] of details) {
      const {image,x,y} = await decodeLayer([key,id]);
      ctx.drawImage(image,x*2,y*2,width ?? image.naturalWidth,height ?? image.naturalHeight);
    }
    return large;
  }

  function name(key, id) {
    return menus[key].find((item) => item.id === id).name;
  }

  // Keep the original bundle and export names for the original frosted finish.
  function glassSuffix(state) { return state.glass === "esmerilado" ? [] : [state.glass]; }
  function glassCaption(state) { return "Cristal " + state.glass; }

  function caption(state) {
    return ["Pared " + wallCaption(state), ...(state.backsplash !== "wall" ? ["Salpicadero " + name("backsplash",state.backsplash)] : []),
      "Techo " + RoomPaint.tones.get(state.ceiling).name, floorCaption(state),
      name("paint", state.paint), glassCaption(state), name("wood", state.wood)].join(" · ");
  }

  function swatch(key, option, onChange) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice";
    button.dataset.value = option.id;
    button.title = button.ariaLabel = option.name;
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.setAttribute("aria-hidden", "true");
    chip.style.background = option.sample;
    button.append(chip, document.createTextNode(option.name));
    button.addEventListener("click", () => {
      onChange({[key]: option.id});
    });
    return button;
  }

  function renderSurfaces(selection, onChange) {
    TerraPicker.render(el("pared"), {
      active:selection.wallTiled, shape:selection.wallShape, color:wallColor(selection),
      preferredColor:selection.wall, bond:selection.wallPattern
    }, {
      label:"Revestimiento de pared", toggle:"Usar cerámica TERRA", twoColors:false,
      onChange(patch) {
        if (Object.hasOwn(patch,"active")) onChange({wallTiled:patch.active});
        else if (patch.shape) onChange({wallShape:patch.shape});
        else if (patch.color) onChange({wall:patch.color});
        else if (patch.bond) onChange({wallPattern:patch.bond});
      }
    });
    const checker = isChecker(selection);
    TerraPicker.render(el("suelo"), {
      active:true, shape:selection.floorShape, color:checker ? firstColor(selection) : singleColor(selection),
      preferredColor:checker ? selection.first : selection.single ?? selection.first,
      second:checker ? secondColor(selection) : null
    }, {
      label:"Suelo", twoColors:isSquare(selection), placement:false, swap:true,
      onChange(patch) {
        if (patch.shape) onChange({floorShape:patch.shape});
        else if (patch.second === null) onChange({squarePattern:"unicolor"});
        else if (!checker && patch.second) onChange({squarePattern:"damero", first:singleColor(selection), second:patch.second});
        else if (checker) onChange({first:patch.color ?? firstColor(selection), second:patch.second ?? secondColor(selection)});
        else if (patch.color) onChange({single:patch.color});
      }
    });
  }

  function mountControls(onChange) {
    for (const [key, choices] of Object.entries(menus)) {
      for (const option of choices) el(key).append(swatch(key, option, onChange));
    }
    for (const button of el("glass").querySelectorAll("button")) {
      button.onclick = () => onChange({glass:button.dataset.value});
    }
    const walls = RoomPaint.bind(document.querySelector('[data-paint="walls"]'), tone => onChange({walls:tone,wallTiled:false}));
    const ceiling = RoomPaint.bind(document.querySelector('[data-paint="ceiling"]'), tone => onChange({ceiling:tone}));
    return selection => {
      walls(selection.walls);
      ceiling(selection.ceiling);
      for (const key of ["paint","wood","glass","backsplash"]) {
        for (const button of el(key).querySelectorAll("button"))
          button.setAttribute("aria-pressed", String(selection[key] === button.dataset.value));
      }
      renderSurfaces(selection, onChange);
    };
  }
  const backsplashTexture = id => decodeLayer(["salpicadero/textura",id]).then(layer => layer.image);
  return {usesFloorLayer, wallBond, glassSuffix, initial, storageKey, restored, buttonGroups, cameras, mountControls, picture, caption, wallCaption, floorCaption, name, glassCaption, wallColor, isChecker, firstColor, secondColor, singleColor, backsplashTexture};
})();
