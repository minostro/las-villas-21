const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");

(async () => {
  const entry=process.argv[2] || pathToFileURL(path.join(__dirname,"index.html")).href;
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try {
    const page=await browser.newPage({viewport:{width:1250,height:800}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("response",r=>{if(r.status()>=400)errors.push(r.status()+" "+r.url());});
    const find=s=>page.locator(s);
    const ready=()=>find("#vista[data-acabado=ready]:visible").waitFor();
    await page.goto(entry+"?mesa=con#lavado"); await ready();
    assert.equal(await find("[data-mesa],#table,iframe,#modelo,#descargar,a[data-acabado]").count(),0);
    assert.equal(await find("#referencias + #medidas .planos-comparados").count(),1);
    const ids=await find("#vistas-dossier article").evaluateAll(cards=>cards.map(card=>card.id));
    assert.equal(ids.length,24);
    assert.equal(new Set(ids).size,ids.length,"Each visit photo must have its own deep link");
    assert.equal(await find("#vistas-dossier article svg path[transform]").count(),24);
    assert.equal(await find("#vistas-dossier canvas:not(.foto-acabada)").count(),6);
    assert.equal(await find("#vistas-dossier canvas.foto-acabada").count(),8);
    await find("#vistas-dossier img").evaluateAll(imgs=>Promise.all(imgs.map(img=>{img.loading="eager";return img.decode();})));
    assert.match(await find("#planta-mesa").getAttribute("src"),/sin-mesa/);
    assert.match(await find("#paso").textContent(),/1,99 m/);
    const pose=()=>find("a[data-camara][aria-current=page]").evaluate(a=>new URL(a.href).hash);
    await find("#vista").focus(); await page.keyboard.press("ArrowRight");
    for(let i=0;i<5;i++) await page.keyboard.press("ArrowDown");
    const start=await pose();
    await find("#alternar-original").click();
    assert.match(await find("#foto-original img").getAttribute("src"),/13\.10\.28\.webp$/);
    const target=await find("#foto-visita").getAttribute("href");
    assert.equal(await page.evaluate(id=>document.getElementById(id.slice(1)).querySelector("img").src===document.querySelector("#foto-original img").src,target),true);
    await find("#alternar-original").click(); assert.equal(await pose(),start);
    const rows=["#vista","#foto-entrada canvas:not(.foto-acabada)","#foto-lavado canvas:not(.foto-acabada)","#planta-actual"];
    async function samples() {
      const shots=[];
      for (const selector of rows) shots.push(await find(selector).screenshot());
      return shots;
    }
    // Sample the kitchen side of the door and the adjoining living-room floor.
    const thresholdPixels = () => find("#planta-actual").evaluate(canvas => {
      const gl = canvas.getContext("webgl");
      return [-2.32, -2.433, -2.448, -2.53].map(y => {
        const sample = new Uint8Array(4);
        const u = .5 - .3 * 1.38 / 5.75, v = .5 - y / 5.75;
        gl.readPixels(Math.floor(u * canvas.width), canvas.height - 1 - Math.floor(v * canvas.height),
          1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sample);
        return Array.from(sample);
      });
    });
    await find('#suelo [data-control="unicolor"]').click(); await ready();
    const initialPixels = await thresholdPixels();
    const before=await samples();
    await find('#suelo [data-control="color-7A"]').click(); await ready();
    const changedPixels = await thresholdPixels();
    for (let i=0; i<3; i++)
      assert.ok(changedPixels[i].some((v,c) => Math.abs(v-initialPixels[i][c]) > 12), `Kitchen floor sample ${i} must change: ${initialPixels[i]} → ${changedPixels[i]}`);
    assert.deepEqual(changedPixels[3], initialPixels[3], "Tile must end at the kitchen door");
    const after=await samples();
    for(const [i,shot] of after.entries()) assert.ok(!shot.equals(before[i]),"Floor selection must change "+rows[i]);
    for(const [selector,choice] of [["#pared","ta022"],["#suelo","ta033"]]){
      assert.equal(await find(selector+" [data-shape]").count(),25);
      await find(selector+" summary").click();await find(selector+' [data-shape="'+choice+'"]').click();await ready();
    }
    await find("#wood [data-value=blanca]").click();await ready();
    await find("#glass [data-value=transparente]").click();await ready();
    await find("#paint [data-value=bicolor]").click();await ready();
    assert.equal(await find(".room-paint fieldset[data-paint] button[data-tone]").count(),4);
    const modelPaint = () => find("#vista").screenshot();
    const tiledWall = await modelPaint();
    await find('[data-paint=walls] [data-tone=neutral-white]').click();await ready();
    assert.equal(await find('#pared [data-control=active]').isChecked(),false);
    const whiteWall = await modelPaint();
    assert.ok(!whiteWall.equals(tiledWall),"Paint must replace wall ceramic in the panorama");
    await find('[data-paint=walls] [data-tone=linen-white]').click();await ready();
    assert.ok(!whiteWall.equals(await modelPaint()),"Wall tone must change independently");
    await find("#techo [data-value=linen-white]").click();await ready();assert.equal(await pose(),start);
    assert.equal(await find('[data-paint=walls] [data-tone=linen-white]').getAttribute('aria-pressed'),'true');
    await find('#pared [data-control=active]').check();await ready();
    assert.equal(await find('#pared [data-shape=ta022]').getAttribute('aria-pressed'),'true');
    await find("#foto-coccion").getByRole("button",{name:"Ver el fregadero de esquina"}).click();
    await find("dialog img").evaluate(img=>img.decode());await page.keyboard.press("Escape");
    await find("#foto-frigorifico").getByRole("button",{name:/Lámina histórica/}).click();
    await find("dialog img").evaluate(img=>img.decode());await page.keyboard.press("Escape");
    for(const camera of ["central","ventana"]) {
      await find('[data-camara="'+camera+'"]').click(); await ready();
      const file=await find("#original").getAttribute("src");
      assert.match(file,/cocina-fotografica-sin-mesa/);
      assert.equal(file.includes("-ventana"),camera==="ventana");
      const size=await find("#original").evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight];});
      assert.deepEqual(size,[5120,2560]);
    }
    assert.equal(await find("aside #vidrios #glass button").count(),2);
    for (const [camera, angle] of [["central",-72],["ventana",-113]]) {
      await page.goto(entry+"?camara="+camera+"#vista="+angle+",7,0.82"); await ready();
      const glassImage = () => find("#vista").screenshot();
      await find("#glass [data-value=esmerilado]").click(); await ready();
      const frosted = await glassImage();
      await find("#glass [data-value=transparente]").click(); await ready();
      assert.ok(!frosted.equals(await glassImage()),"Changing the cabinet glass should change the "+camera+" panorama");
      const wallImage = await glassImage();
      await find('#backsplash [data-value="w3s"]').click(); await ready();
      const terrazzo = await glassImage();
      assert.ok(!wallImage.equals(terrazzo),"Visible W3S backsplash from "+camera);
      await find('#backsplash [data-value="zellige-1122"]').click(); await ready();
      const zellige = await glassImage();
      assert.ok(!zellige.equals(terrazzo) && !zellige.equals(wallImage),"Visible zellige from "+camera);
      await find('#backsplash [data-value="w3s"]').click(); await ready();
      assert.deepEqual(await glassImage(),terrazzo,"Restoring terrazzo from "+camera);
      await find('#backsplash [data-value="wall"]').click(); await ready();
      assert.deepEqual(await glassImage(),wallImage,"Restoring the wall finish from "+camera);

      const {floorCoverage,wallEdgeLevels,returnCoverage} = await page.evaluate(async camera => {
        const stem = camera==="central" ? "pano-sin" : "ventana-sin";
        const img = new Image();
        img.src = location.protocol==="file:" ? window.kitchenMaps[stem].surfaces : "acabados/"+stem+"-surfaces.webp";
        await img.decode();
        const canvas = document.createElement("canvas");
        canvas.width=img.width; canvas.height=img.height;
        const ctx=canvas.getContext("2d"); ctx.drawImage(img,0,0);
        const [cx,cy] = camera==="central" ? [-.04,-.74] : [.44,2.02];
        const floorCoverage = [-2.433, -2.448, -2.53].map(y => {
          const dx=-.3-cx, dy=y-cy;
          const u=.5+Math.atan2(dx,dy)/(2*Math.PI);
          const v=.5-Math.atan2(.0028-1.55,Math.hypot(dx,dy))/Math.PI;
          return ctx.getImageData(Math.floor(u*img.width),Math.floor(v*img.height),1,1).data[0];
        });
        // Read at native resolution: browser interpolation can hide a two-sample
        // mask while leaving the projected blind and door frames visibly jagged.
        const pixels=ctx.getImageData(img.width/4,img.height/3,img.width/2,img.height/3).data;
        const levels=new Set();
        for(let i=1;i<pixels.length;i+=4) if(pixels[i]>0 && pixels[i]<255) levels.add(pixels[i]);
        const band = new Image();
        band.src = location.protocol==="file:" ? window.kitchenMaps[stem].backsplash : "acabados/"+stem+"-backsplash.webp";
        await band.decode();
        canvas.width=band.width; canvas.height=band.height; ctx.drawImage(band,0,0);
        const returnCoverage = [[.24,1.04],[.33,1.04],[.26,1.13],[.26,1.10]].map(([x,z]) => {
          const dx=x-cx, dy=2.465-.0029-cy;
          const u=.5+Math.atan2(dx,dy)/(2*Math.PI);
          const v=.5-Math.atan2(z-1.55,Math.hypot(dx,dy))/Math.PI;
          return ctx.getImageData(Math.floor(u*band.width),Math.floor(v*band.height),1,1).data[0];
        });
        return {floorCoverage,wallEdgeLevels:levels.size,returnCoverage};
      }, camera);
      assert.ok(wallEdgeLevels>=32,"Subpixel wall coverage from "+camera+" (got "+wallEdgeLevels+" levels)");
      assert.deepEqual(returnCoverage,[255,0,0,255],"Backsplash ends at the upstand and underside of the sill from "+camera);
      assert.deepEqual(floorCoverage,[255,255,0],"Kitchen threshold coverage from "+camera);
    }
    await page.setViewportSize({width:390,height:844});await ready();
    assert.ok(await find(".ajustes").evaluate(el=>el.getBoundingClientRect().left>=document.querySelector(".marco").getBoundingClientRect().right));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    await page.reload();await ready();assert.equal(await find("#wood [data-value=blanca]").getAttribute("aria-pressed"),"true");
    await page.goto(entry+"?foto=page-18-image90"); await ready();
    const modal=find("#lamina");
    await modal.locator('[data-paint=walls] [data-tone=neutral-white]').click();
    const photo=modal.locator('canvas[data-tono-pared=neutral-white]');
    await photo.waitFor();
    assert.equal(await modal.locator('[data-paint=ceiling]').isVisible(),false);
    const sample=(canvas,x,y)=>canvas.evaluate((c,[x,y])=>Array.from(c.getContext("2d").getImageData(c.width*x,c.height*y,1,1).data),[x,y]);
    const plaster=await sample(photo,.965,.53), frame=await sample(photo,.52,.62);
    await modal.locator('[data-paint=walls] [data-tone=linen-white]').click();
    const warmer=modal.locator('canvas[data-tono-pared=linen-white]'); await warmer.waitFor();
    assert.notDeepEqual(await sample(warmer,.965,.53),plaster);
    assert.deepEqual(await sample(warmer,.52,.62),frame);
    await modal.locator('[data-ver-original]').click();
    assert.match(await modal.locator("img").getAttribute("src"),/page-18-image90/);
    await page.keyboard.press("Escape");
    assert.deepEqual(errors,[]);
    console.log("Verified two 5120px camera positions, 24 angles, photo comparison, same-page finishes, clear kitchen layouts and mobile.");
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
