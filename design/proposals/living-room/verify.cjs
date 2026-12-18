const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

async function main() {
  const entry = process.argv[2] || pathToFileURL(path.join(__dirname, "index.html")).href;
  const browser = await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try {
    const page = await browser.newPage({viewport:{width:980,height:810}});
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("response", r => { if(r.status()>=400) errors.push(r.status()+" "+r.url()); });
    const main = page.locator("#vista");
    const ready = () => page.locator("#vista[data-acabado=ready]:visible").waitFor();
    const pose = async () => new URL(await page.locator("[data-pufs=sin]").getAttribute("href"), entry).hash;
    const screenshot = async el => {
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      return el.screenshot();
    };
    // Reproduce the owner's camera bookmark and sample the two painted surfaces.
    const bookmark = new URL(entry);
    bookmark.search = "camara=umbral&pufs=sin&pintura-techo=neutral-white&pintura-paredes=neutral-white";
    bookmark.hash = "vista=48.212,4.339,0.795";
    await page.goto(bookmark.href); await ready();
    async function paintSamples(points = [[.68,.53],[.16,.13]], radius = 4) {
      const bytes = await screenshot(main);
      return page.evaluate(async ({src,points,radius}) => {
        const image = new Image(); image.src = src; await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext("2d"); ctx.drawImage(image, 0, 0);
        return points.map(([x,y]) => {
          const pixels = ctx.getImageData(Math.round(x*image.width)-radius,Math.round(y*image.height)-radius,2*radius+1,2*radius+1).data;
          return [0,1,2].map(channel => {
            const values = [];
            for (let i=channel;i<pixels.length;i+=4) values.push(pixels[i]);
            return values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
          });
        });
      }, {src:"data:image/png;base64,"+bytes.toString("base64"), points, radius});
    }
    const lighting = mode => page.locator('[data-luz="'+mode+'"]');
    const corniceView = new URL(bookmark);
    corniceView.hash = "vista=-53.939,-4.803,0.65";
    await page.goto(corniceView.href); await ready();
    // In this bookmarked pose the 3 × 3 patch lies entirely on the crown above the fireplace.
    const crownSamples = () => paintSamples([[190/604,145/471]],1).then(colors=>colors[0]);
    const crownWhite = await crownSamples();
    assert.ok(Math.max(...crownWhite)-Math.min(...crownWhite)<=4,"Neutral White crown: "+crownWhite);
    const corniceWalls = page.getByRole("group",{name:"Paredes",exact:true});
    await corniceWalls.getByRole("button",{name:"Linen White",exact:true}).click(); await ready();
    const crownLinen = await crownSamples();
    assert.ok(crownLinen[0]-crownLinen[2]>16,"Crown follows wall paint: "+crownLinen);
    await page.getByRole("group",{name:"Techo",exact:true}).getByRole("button",{name:"Linen White",exact:true}).click(); await ready();
    assert.deepEqual(await crownSamples(),crownLinen,"Ceiling paint leaves the crown on the wall setting");
    await page.goto(bookmark.href); await ready();
    const lightStudy = new URL(bookmark);
    lightStudy.searchParams.set("camara","corredera");
    lightStudy.hash = "vista=-180,-4,1";
    await page.goto(lightStudy.href); await ready();
    const [rim, wood, clay] = await paintSamples([[280/604,140/471],[196/604,396/471],[394/604,395/471]],2);
    assert.ok(Math.max(...rim)-Math.min(...rim)<=4, "Reverse view crown should follow Neutral White: "+rim);
    const doorPoints = [[203/604,210/471],[377/604,281/471],[188/604,198/471],[350/604,218/471]];
    const doors = await paintSamples(doorPoints,1);
    for (const rgb of doors) assert.ok(Math.max(...rgb)-Math.min(...rgb)<=5,"Door lacquer should be Neutral White: "+rgb);
    await corniceWalls.getByRole("button",{name:"Linen White",exact:true}).click(); await ready();
    assert.deepEqual(await paintSamples(doorPoints,1),doors,"Door lacquer is independent of wall paint");
    assert.ok(wood[1]<180 && clay[1]<200, "Soft daylight retains midtones in the wood and terracotta: "+wood+" / "+clay);
    lightStudy.searchParams.set("camara","umbral");
    lightStudy.searchParams.set("suelo","hexagono");
    lightStudy.searchParams.set("color-suelo","T2");
    lightStudy.hash = "vista=-15,-5,1";
    await page.goto(lightStudy.href); await ready();
    const [litTile, shadedTile] = await paintSamples([[377/604,355/471],[508/604,451/471]],2);
    assert.ok(Math.max(...litTile)<249, "Sunlit TERRA T2 must retain highlight detail: "+litTile);
    assert.ok(litTile[1]-shadedTile[1]>15,"The shadow beneath the sofa must survive the T2 finish");
    await page.goto(bookmark.href); await ready();
    const neutralSamples = await paintSamples();
    for (const rgb of neutralSamples) {
      assert.ok(Math.max(...rgb)-Math.min(...rgb)<=4,"White plaster should be chromatically neutral: "+rgb);
    }
    await lighting("calida").click(); await ready();
    assert.equal(await pose(), bookmark.hash);
    for (const rgb of await paintSamples()) assert.ok(rgb[0]-rgb[2]>15,"Warm light should be visible");
    await page.reload(); await ready();
    assert.equal(await lighting("calida").getAttribute("aria-current"), "page");
    await page.locator("[data-camara=corredera]").click(); await ready();
    assert.match(await page.locator("#original").evaluate(img=>new URL(img.src).pathname),/corredera-sin\.jpg$/);
    await lighting("neutra").click(); await ready();
    assert.match(await page.locator("#original").evaluate(img=>new URL(img.src).pathname),/corredera-sin-neutra\.jpg$/);
    const selected=await page.evaluate(()=>localStorage.getItem("villa21.living-room.floor-model.v1"));
    await page.goto(entry+"?foto=2026-12-10%2013.14.54#salon"); await ready();
    assert.equal(await page.evaluate(()=>localStorage.getItem("villa21.living-room.floor-model.v1")),selected,
      "A gallery link keeps the selected layout, lighting, paint and floor");
    await page.goto(entry+"?pufs=con&suelo=hexagono&color-suelo=2B&luz=neutra&pintura-techo=neutral-white&pintura-paredes=neutral-white");
    await ready();
    await page.evaluate(()=>window.sameRoomDocument = true);
    assert.equal(await page.locator("#original").evaluate(im=>im.naturalWidth),5120);
    await page.locator("#comparar").click();
    assert.match(await page.locator("#visita img").getAttribute("src"),/13\.15\.14\.webp$/);
    await page.locator("#visita img").evaluate(im=>im.decode());
    await page.locator("#comparar").click();
    const ceilingPaint = page.getByRole("group",{name:"Techo",exact:true});
    const wallPaint = page.getByRole("group",{name:"Paredes",exact:true});
    const tones = ["Neutral White","Linen White"];
    const pickPaint = async (group, tone) => { await group.getByRole("button",{name:tone,exact:true}).click(); await ready(); };
    const baseRoom = await screenshot(main);
    for (const group of [ceilingPaint, wallPaint]) {
      assert.deepEqual(await group.locator(".paint-chips button").allTextContents(),tones);
      const appearances = new Set();
      for (const tone of tones) {
        await pickPaint(group,tone);
        const photo = await screenshot(main);
        appearances.add(createHash("sha256").update(photo).digest("hex"));
      }
      assert.equal(appearances.size,tones.length,"Each paint must render a distinct finish");
      await group.getByRole("button",{name:/Restablecer/}).click(); await ready();
      assert.ok(baseRoom.equals(await screenshot(main)),"Reset restores the original proposal pixels");
    }
    await pickPaint(ceilingPaint,"Neutral White");
    await pickPaint(wallPaint,"Linen White");
    await main.focus(); await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowDown");
    const before = await pose();
    await page.locator("#comparar").click(); await page.locator("#comparar").click();
    assert.equal(await pose(),before);
    await page.locator("[data-pufs=sin]").click(); await ready();
    assert.equal(await pose(),before);
    assert.match(await page.locator("#original").getAttribute("src"),/umbral-sin/);
    assert.match(await page.locator("#planta-base").getAttribute("src"),/planta-sin/);
    await page.locator("[data-camara=corredera]").click(); await ready();
    const reverse = await pose();
    assert.notEqual(before,reverse);
    await page.locator("#comparar").click();
    assert.match(await page.locator("#visita img").getAttribute("src"),/13\.14\.45\.webp$/);
    await page.locator("#visita img").evaluate(im=>im.decode());
    await page.locator("#comparar").click();
    const bare = await screenshot(main);
    await page.locator("[data-pufs=con]").click(); await ready();
    assert.equal(await pose(),reverse);
    assert.ok(!bare.equals(await screenshot(main)),"Switching the poufs must change the rendered room");
    const floor = page.locator("#suelo");
    assert.equal(await page.locator("#pared").count(),0);
    const plan = page.locator("#planta-acabada[data-acabado=ready]:visible");
    await plan.waitFor();
    const shape = async (control, id) => {
      await control.locator(".picker summary").click();
      assert.equal(await control.locator("[data-shape]").count(), 25);
      await control.locator('[data-shape="'+id+'"]').click(); await ready();
    };
    const color = (control, code, slot="color") => control.locator('[data-slot="'+slot+'"] [data-color="'+code+'"]').click();
    const planBox = await page.locator("#planta").boundingBox(), blueprint = await page.locator("#ampliar-plano").boundingBox();
    assert.ok(blueprint.x >= planBox.x + planBox.width, "Plans open side by side on entry");
    const rendered = await main.boundingBox(), tools = await page.locator(".ajustes").boundingBox();
    assert.ok(tools.x >= rendered.x + rendered.width, "Layout and finishes sit to the right of the panorama");
    await shape(floor,"cuadrado"); await color(floor,"1A"); await ready(); await plan.waitFor();
    const plainPlan = await screenshot(plan);
    await floor.getByRole("button",{name:"Damero",exact:true}).click(); await color(floor,"T1","second");
    await ready(); await plan.waitFor();
    assert.ok(!plainPlan.equals(await screenshot(plan)), "Checker pattern reaches the plan");
    await page.reload(); await ready(); await plan.waitFor();
    for (const [group,tone] of [[ceilingPaint,"Neutral White"],[wallPaint,"Linen White"]])
      assert.equal(await group.getByRole("button",{name:tone,exact:true}).getAttribute("aria-pressed"),"true");
    assert.equal(await floor.locator('[data-slot=second] [aria-pressed=true]').getAttribute("data-color"),"T1");
    const beforeWall = await screenshot(main);
    const legacy = new URL(page.url());
    legacy.searchParams.set("pared", "ta030");
    legacy.searchParams.set("color-pared", "7A");
    await page.goto(legacy.href); await ready(); await plan.waitFor();
    assert.ok(beforeWall.equals(await screenshot(main)), "Old ceramic wall bookmarks leave the painted walls visible");
    assert.equal(await pose(),reverse);
    const planBefore = await screenshot(plan);
    await color(floor,"6B"); await ready(); await plan.waitFor();
    assert.ok(!planBefore.equals(await screenshot(plan)),"Floor choices should change the overhead plan");
    await page.evaluate(()=>window.sameRoomDocument = true);
    for (const [control,pano] of [["[data-pufs=sin]","corredera-sin"],["[data-camara=umbral]","umbral-sin"]]) {
      await page.locator(control).click(); await ready();
      assert.match(await page.locator("#original").getAttribute("src"),new RegExp(pano));
      assert.equal(await floor.locator("[data-slot=color] [aria-pressed=true]").getAttribute("data-color"),"6B");
    }
    const bay = page.locator("#hueco-tv");
    assert.match(await bay.innerText(),/2,12 m/);
    assert.match(await bay.innerText(),/1,52 m/);
    assert.deepEqual(await bay.locator("rect").evaluate(r=>[r.width.baseVal.value,r.height.baseVal.value]),[212,152]);
    const span = page.locator("#cota-tv line");
    assert.ok(await page.locator("#cota-tv").isVisible());
    const length = await span.evaluate(el=>el.getTotalLength());
    assert.ok(Math.abs(length*765/1160-212)<.01,"plan uses centimetres at the orthographic camera scale");
    assert.equal(await page.locator("#chimenea a[href='#hueco-tv']").count(),1);
    const articles = page.locator("#vistas-dossier article");
    assert.equal(await articles.count(),8);
    assert.equal(await page.locator("#vistas-dossier :is(#hueco,#paso)").count(),0);
    assert.equal(await page.locator("#referencias select, details#referencias").count(),0);
    assert.ok(await page.locator("#referencias").evaluate(section =>
      Boolean(section.compareDocumentPosition(document.getElementById("planos")) & Node.DOCUMENT_POSITION_FOLLOWING)));
    await page.locator("#referencias img").evaluateAll(images => Promise.all(images.map(img => img.decode())));
    const planFile = "../../../plans/dimensioned-floor-plans.jpg";
    const pins = await articles.evaluateAll(rows => rows.map(row => {
      const plan = row.querySelector("svg"), pin = plan.querySelector(".camara-foto");
      return {plan:plan.querySelector("image").getAttribute("href"), visible:getComputedStyle(pin).display !== "none",
        transform:pin.getAttribute("transform"), frames:row.querySelectorAll(".miniatura").length};
    }));
    assert.ok(pins.every(p => p.plan === planFile && p.visible && p.frames === 3));
    assert.equal(new Set(pins.map(p => p.transform)).size,8);
    assert.ok(await page.locator("#porche svg").evaluate(plan => {
      const pin = plan.querySelector(".camara-foto"), box = plan.viewBox.baseVal;
      const bounds = pin.getBBox(), matrix = pin.transform.baseVal.consolidate().matrix;
      return [bounds.x,bounds.x+bounds.width].every(x => [bounds.y,bounds.y+bounds.height].every(y => {
        const point = new DOMPoint(x,y).matrixTransform(matrix);
        return point.x >= box.x && point.x <= box.x+box.width && point.y >= box.y && point.y <= box.y+box.height;
      }));
    }));
    assert.equal(await articles.getByText("Detalle de inspección",{exact:true}).count(),0);
    async function checkRows() {
      assert.ok(await articles.evaluateAll(rows => rows.every(row => {
        const [a,b,c] = [...row.querySelectorAll(".miniatura")].map(btn=>btn.getBoundingClientRect());
        return a.width > 0 && a.height > 0 && a.right <= b.left && b.right <= c.left &&
          Math.abs(a.top-b.top)<1 && Math.abs(a.top-c.top)<1;
      })), "All three pictures share a row for every camera");
    }
    await checkRows();
    await page.setViewportSize({width:390,height:844}); await checkRows();
    assert.ok((await page.locator(".ajustes").boundingBox()).x >= (await main.boundingBox()).x + (await main.boundingBox()).width);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    await page.locator("#comparar").click();
    await page.locator("#credito").click();
    const modal = page.locator("#lamina");
    assert.equal(await modal.locator("img").getAttribute("src"),await page.locator("#visita img").getAttribute("src"));
    await page.keyboard.press("Escape");
    await page.locator("#diagonal [data-modo=estudio]").click();
    assert.match(await modal.locator("img").evaluate(img=>new URL(img.src).pathname),/vistas\/diagonal-con\.jpg$/);
    await page.keyboard.press("Escape");
    await page.locator("#porche [data-modo=plano]").click();
    assert.equal(await modal.locator(".camara-foto").getAttribute("transform"),"translate(426 191) rotate(180)");
    await page.keyboard.press("Escape");
    await page.locator("#acceso").getByRole("button",{name:/Vídeo/}).click();
    assert.match(await modal.locator("video").getAttribute("src"),/IMG_2962.mp4#t=1$/);
    await page.keyboard.press("Escape");
    await page.locator("#chimenea").getByRole("button",{name:"Probar mi suelo en la foto"}).click();
    await modal.locator("canvas:visible").waitFor();
    assert.match(await page.locator("#foto-pie").textContent(),/6B/);
    await page.keyboard.press("Escape");
    assert.equal(await page.getByRole("heading",{name:"Referencias del diseño"}).count(),0);
    assert.equal(await page.locator("#referencias iframe").count(),0);
    await page.locator("#comedor").getByRole("button",{name:"Ver página 65 del dossier"}).click();
    assert.match(await modal.locator("img").getAttribute("src"),/dossier-65/);
    await modal.locator("img").evaluate(img => img.decode());
    await page.keyboard.press("Escape");
    await page.locator("#ampliar-plano").click(); assert.ok(await page.locator("#lamina").isVisible());
    await page.keyboard.press("Escape"); assert.ok(await page.locator("#lamina").isHidden());
    assert.ok(await page.evaluate(()=>window.sameRoomDocument));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    await page.goto(entry+"?camara=corredera#vista=0,-4,1"); await ready();
    await page.locator("#comparar").click();
    await page.locator("#credito").click();
    assert.match(await modal.locator("img").getAttribute("src"),/page-20-image100/);
    await page.keyboard.press("Escape");
    await page.goto(entry+"?pintura-paredes=ivory&pintura-techo=linen-white"); await ready();
    assert.equal(await wallPaint.getByRole("button",{name:"Neutral White",exact:true}).getAttribute("aria-pressed"),"true");
    assert.equal(await ceilingPaint.getByRole("button",{name:"Linen White",exact:true}).getAttribute("aria-pressed"),"true");
    await page.goto(entry+"#chimenea");
    await page.waitForFunction(() => Math.abs(document.getElementById("chimenea")?.getBoundingClientRect().top) < 16);
    await page.locator("#chimenea").getByRole("button",{name:"Ver imagen 3D con luz cálida"}).click();
    const render = page.locator("#lamina img");
    await render.evaluate(img=>img.decode());
    assert.equal(await render.evaluate(img=>img.naturalWidth),1650);
    await page.keyboard.press("Escape");
    await page.locator("#chimenea a[href='#hueco-tv']").click();
    await page.waitForFunction(()=>Math.abs(document.getElementById("hueco-tv").getBoundingClientRect().top)<16);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    await page.goto(new URL("angulos.html#diagonal",entry).href);
    await page.waitForURL("**/living-room/index.html#diagonal");
    await page.waitForFunction(() => Math.abs(document.getElementById("diagonal")?.getBoundingClientRect().top) < 16);
    // A single selection must reach the native-resolution study for every camera,
    // including the small patch of indoor floor seen through the porch doors.
    await page.goto(entry + "?suelo=cuadrado&color-suelo=T2&pufs=con&pintura-techo=neutral-white&pintura-paredes=neutral-white#acceso");
    const galleryReady = () => page.waitForFunction(() =>
      document.querySelectorAll(".estudio-capas[data-acabado=ready]").length === 8);
    await galleryReady();
    const points = {acceso:[.621,.836], comedor:[.736,.727], diagonal:[.664,.764], chimenea:[.367,.877],
      sofa:[.112,.864], interior:[.221,.836], porche:[.505,.57], distribuidor:[.42,.90]};
    const galleryPixels = () => page.evaluate(points => {
      function pixel(id, x, y) {
        const c = document.querySelector("#" + id + " .estudio-capas canvas");
        return Array.from(c.getContext("2d").getImageData(Math.floor(x*c.width), Math.floor(y*c.height),1,1).data);
      }
      return {floors:Object.entries(points).map(([id,xy]) => pixel(id,...xy)),
        wall:pixel("acceso",.23,.36), ceiling:pixel("acceso",.44,.16), door:pixel("acceso",.017,.719),
        oak:pixel("acceso",.30,.59),
        protected:[pixel("acceso",.14,.60),pixel("acceso",.49,.41),pixel("porche",.80,.86),pixel("distribuidor",.46,.61)]};
    }, points);
    const lightFloor = await galleryPixels();
    const projection = () => page.locator("#chimenea .estudio-capas canvas").evaluate(c=>
      Array.from(c.getContext("2d").getImageData(.73*c.width,.5*c.height,1,1).data));
    const projected=await projection();
    await page.locator("#cine-switch").uncheck();
    await page.waitForFunction(previous=>{
      const c=document.querySelector("#chimenea .estudio-capas canvas");
      const rgb=c.getContext("2d").getImageData(.73*c.width,.5*c.height,1,1).data;
      return previous.some((v,i)=>v!==rgb[i]);
    },projected);
    assert.deepEqual(await galleryPixels(),lightFloor,"the projector changes only the wall image");
    await page.locator("#cine-switch").check();
    await page.waitForFunction(previous=>{
      const c=document.querySelector("#chimenea .estudio-capas canvas");
      const rgb=c.getContext("2d").getImageData(.73*c.width,.5*c.height,1,1).data;
      return previous.every((v,i)=>v===rgb[i]);
    },projected);
    assert.ok(lightFloor.floors.every(rgba => rgba[3] === 255));
    assert.equal(lightFloor.oak[3],255,"the oak cabinet has its own editable layer");
    assert.ok(lightFloor.protected.every(rgba => rgba[3] === 0), "Furniture, garden, porch and hall must stay original");
    await pickPaint(wallPaint,"Linen White"); await galleryReady();
    const linenWall = await galleryPixels();
    assert.notDeepEqual(linenWall.wall,lightFloor.wall);
    for (const key of ["ceiling","floors","door","oak","protected"]) assert.deepEqual(linenWall[key],lightFloor[key]);
    await pickPaint(ceilingPaint,"Linen White"); await galleryReady();
    const linenCeiling = await galleryPixels();
    assert.notDeepEqual(linenCeiling.ceiling,linenWall.ceiling);
    assert.deepEqual(linenCeiling.wall,linenWall.wall);
    await color(floor,"T1"); await galleryReady();
    const darkFloor = await galleryPixels();
    assert.ok(darkFloor.floors.every((rgba,i) => rgba[0]+25 < lightFloor.floors[i][0]));
    await floor.getByRole("button",{name:"Damero",exact:true}).click();
    await color(floor,"T2","second"); await galleryReady();
    const region = node => {
      const c=node.querySelector("canvas");
      return Array.from(c.getContext("2d").getImageData(.70*c.width,.78*c.height,50,40).data);
    };
    const tilePatch = await page.locator("#acceso .estudio-capas").evaluate(region);
    assert.ok(Math.max(...tilePatch.filter((_,i)=>i%4===0)) - Math.min(...tilePatch.filter((_,i)=>i%4===0)) > 60);
    await page.locator("#acceso [data-modo=estudio]").click();
    assert.deepEqual(await modal.locator(".estudio-capas").evaluate(region),tilePatch);
    assert.ok(await modal.locator(".estudio-capas").evaluate(n => n.querySelector("canvas").width === n.querySelector("img").naturalWidth));
    await page.keyboard.press("Escape");
    await shape(floor,"hexagono"); await galleryReady();
    assert.notDeepEqual(await page.locator("#acceso .estudio-capas").evaluate(region),tilePatch);
    await floor.getByRole("checkbox").uncheck(); await galleryReady();
    assert.ok((await galleryPixels()).floors.every(rgba => rgba[3] === 0));
    await floor.getByRole("checkbox").check(); await galleryReady();
    const pouchPoints = {acceso:[.248,.85],comedor:[.518,.909],diagonal:[.391,.873],
      chimenea:[.076,.891],sofa:[.882,.859],interior:[.57,.641],porche:[.448,.566]};
    const floorAtPoufs = () => page.evaluate(points => Object.entries(points).map(([id,[x,y]]) => {
      const canvas = document.querySelector("#" + id + " .estudio-capas canvas");
      return canvas.getContext("2d").getImageData(Math.floor(x*canvas.width), Math.floor(y*canvas.height), 1, 1).data[3];
    }), pouchPoints);
    const layoutReady = layout => page.waitForFunction(value =>
      document.querySelectorAll('.estudio-capas[data-acabado="ready"][data-distribucion="'+value+'"]').length === 8, layout);
    const sourceStudy = page.locator("#acceso [data-modo=estudio]");
    const studyPixels = async () => {
      const png = await screenshot(sourceStudy.locator(".estudio-capas"));
      return page.evaluate(async data => {
        const image = new Image(); image.src = "data:image/png;base64,"+data; await image.decode();
        // Compare the photograph inside the thumbnail's rounded, subpixel-aligned frame.
        const canvas = document.createElement("canvas");
        canvas.width = image.width-4; canvas.height = image.height-4;
        canvas.getContext("2d").drawImage(image,-2,-2);
        return canvas.toDataURL();
      },png.toString("base64"));
    };
    const galleryWithPoufs = await studyPixels();
    assert.deepEqual(await floorAtPoufs(),Array(7).fill(0));
    await page.locator("a[data-pufs=sin]").click(); await layoutReady("sin");
    assert.notEqual(galleryWithPoufs,await studyPixels());
    assert.deepEqual(await floorAtPoufs(),Array(7).fill(255),"The chosen tile must fill the newly visible floor in every camera");
    assert.equal(await page.locator("#distribuidor .fondo-sin-pufs").evaluate(el=>getComputedStyle(el).backgroundImage),"none");
    await sourceStudy.click();
    assert.match(await modal.locator(".fondo-sin-pufs").evaluate(el=>getComputedStyle(el).backgroundImage),/vistas\/acceso-sin\.jpg/);
    await page.keyboard.press("Escape");
    await page.locator("a[data-pufs=con]").click(); await layoutReady("con");
    assert.deepEqual(await floorAtPoufs(),Array(7).fill(0));
    assert.equal(await sourceStudy.locator(".fondo-sin-pufs").evaluate(el=>getComputedStyle(el).backgroundImage),"none");
    assert.equal(galleryWithPoufs,await studyPixels(),"Restoring the poufs must restore the exact study and finishes");
    await page.locator("a[data-pufs=sin]").click(); await layoutReady("sin");
    await page.reload(); await layoutReady("sin");
    assert.deepEqual(await floorAtPoufs(),Array(7).fill(255));
    assert.deepEqual(errors,[]);
    await page.goto(entry+"?foto=IMG_2962-36s-rincon-ventanal"); await ready();
    const exactPhoto=page.locator("#lamina");
    await exactPhoto.locator('[data-paint=walls] [data-tone=neutral-white]').click();
    const photo=exactPhoto.locator('canvas[data-tono-pared=neutral-white]'); await photo.waitFor();
    const read=(canvas,x,y)=>canvas.evaluate((c,[x,y])=>Array.from(c.getContext("2d").getImageData(c.width*x,c.height*y,1,1).data),[x,y]);
    const wallBefore=await read(photo,.85,.35), artBefore=await read(photo,.45,.23);
    await exactPhoto.locator('[data-paint=walls] [data-tone=linen-white]').click();
    const warmer=exactPhoto.locator('canvas[data-tono-pared=linen-white]'); await warmer.waitFor();
    assert.notDeepEqual(await read(warmer,.85,.35),wallBefore);
    assert.deepEqual(await read(warmer,.45,.23),artBefore);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator('#pintura [data-paint=walls] [data-tone=linen-white]').getAttribute("aria-pressed"),"true");
    const expectedPhotos = await page.evaluate(() => {
      const originals = new Set([...document.querySelectorAll("#vistas-dossier article")].map(row => {
        const source = row.querySelector("[data-probar-pintura]")?.dataset.probarPintura;
        return source ? new URL("../../../"+source,location.href).href : row.querySelector("[data-modo=original] img").src;
      }));
      return visitCatalog.rooms.find(room=>room.id==="salon").angles.map(a=>a.image)
        .filter(src=>!originals.has(new URL("../../../"+src,location.href).href));
    });
    assert.deepEqual(await page.locator('#fotos-inspeccion [data-foto-catalogo]').evaluateAll(
      nodes => nodes.map(node=>node.dataset.fotoCatalogo)),expectedPhotos);
    const bearings=page.locator("#fotos-inspeccion").getByText("Ver dirección en el plano",{exact:true});
    assert.equal(await bearings.count(),9);
    await bearings.first().click();
    assert(await exactPhoto.locator("svg .camara-foto").isVisible());
    console.log("Verified entrance and reverse views, originals, camera pose, poufs, floor TERRA catalog, wall and ceiling paints, furnished plan, eight eager gallery triptychs with oriented blueprints, dossier, video, photo finishes, full blueprint, mobile width and legacy bookmarks.");
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
