// Coordinates are observations on the original photos, independent of the traced masks.
// Each camera has its own proof size, visible floor, protected objects, and visible wall.
// Missing wall samples indicate the particular finish is outside that camera's field.
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const shots = {
  vestibulo: [
    [[600,336], [[421,320]], [[299,244]], [[448,250]]],
    [[512,910], [[151,840]], [[330,673]], [[72,533]]],
    [[382,518], [[218,499]], [[215,410]], []],
    [[378,496], [[100,475]], [[201,352]], []],
    [[512,910], [[190,536],[180,661]], [[291,694],[96,605]], []],
  ],
  principal: [
    [[360,640], [[275,611]], [[300,435],[125,540]], []],
    [[360,640], [[269,479]], [[90,439]], [[300,342]]],
    [[360,640], [[200,603]], [[325,400]], [[142,525]]],
  ],
  infantil: [
    [[360,640], [[243,560]], [[119,432],[145,306]], [[168,283]]],
    [[360,640], [[94,578]], [[221,432]], []],
    [[640,483], [[436,458]], [[415,311]], [[351,240]]],
  ],
  invitados: [
    [[360,640], [[165,561]], [[219,463]], [[111,468]]],
    [[360,640], [[105,554]], [[273,370]], [[144,452]]],
    [[640,358], [[193,347]], [[250,311]], []],
  ],
  flexible: [
    [[360,640], [[201,558]], [[172,350]], []],
    [[640,480], [[412,457]], [[347,336]], [[371,274]]],
    [[360,640], [[251,596]], [[129,500]], []],
  ],
  vestidor: [
    [[360,640], [[176,557]], [[200,299]], [[109,412]]],
    [[360,640], [[146,586]], [[135,381],[86,429]], [[213,467]]],
  ],
  aseo: [
    [[375,500], [[233,449]], [[250,333],[159,208]], [[267,173],[151,253]]],
    [[281,500], [[247,479]], [[129,340],[118,212]], [[240,175],[91,265]]],
  ],
  "bano-suite": [
    [[480,269], [[207,251]], [[243,185],[66,237]], [[169,83],[326,49]]],
    [[480,360], [[391,328]], [[283,144],[370,252]], [[228,95],[247,282]]],
  ],
  "bano-familiar": [
    [[480,361], [[245,330]], [[258,157],[101,205]], [[51,123],[355,99],[142,257]]],
    [[281,500], [[196,452]], [[131,306],[69,420]], [[132,153]]],
  ],
  pasillo: [
    [[281,500], [[152,475]], [[125,209]], [[191,320]]],
    [[281,500], [[144,457]], [[79,322]], [[110,280]]],
  ],
  escalera: [
    [[374,500], [[172,422]], [[160,435],[296,285]], [[170,457]]],
    [[281,500], [[180,455]], [[232,351],[97,310]], [[205,333],[252,360]]],
  ],
  buhardilla: [
    [[446,500], [[230,433]], [[99,270],[367,338]], [[128,446]]],
    [[480,269], [[279,238]], [[165,203]], []],
    [[480,444], [[306,401]], [[369,289]], [[422,374]]],
  ],
  "terraza-entrada": [
    [[600,336], [[365,312]], [[171,256],[240,228]], [[105,283]]],
    [[682,512], [[316,401]], [[457,331],[78,392]], [[558,430]]],
    [[581,774], [[300,710],[375,552],[341,612]], [[202,592],[317,598],[465,481],[545,620],[574,593],[574,648]], [[44,602]]],
    [[512,910], [[300,859],[335,460],[420,598]], [[443,594],[180,496],[300,389],[495,464]], [[23,519]]],
    [[682,512], [[308,243],[435,246],[370,302],[370,183]], [[372,246],[425,248],[369,193]], []],
  ],
  "terraza-dormitorios": [
    [[577,433], [[290,375]], [[190,268]], [[349,251]]],
    [[550,412], [[316,373]], [[388,274],[258,188]], [[171,240]]],
  ],
  "terraza-buhardilla": [
    [[600,336], [[331,277]], [[531,157]], [[379,151]]],
    [[630,473], [[247,352]], [[385,233]], [[204,259]]],
  ],
  trastero: [
    [[626,846], [[268,765]], [[285,448],[356,353]], [[314,326]]],
    [[600,336], [[274,281]], [[386,242],[300,144]], [[405,158]]],
  ],
  // The dossier perspectives crop out both covered side walls when facing the lawn.
  porche: [
    [[630,1122], [[425,1035]], [[226,380],[88,933],[199,949],[348,824]], []],
    [[630,1122], [[525,1003]], [[291,579]], [[57,729]]],
  ],
};

// A floor sample under a rug or a removable object must respond after clearing
// it. Linen covers a bed in both settings and is checked for its own on/off change.
const objects = {
  vestibulo: [["rug",0,[365,225]]],
  principal: [["rug",1,[243,566]], ["linen",0,[106,505]]],
  infantil: [["rug",0,[14,601]], ["linen",2,[209,389]]],
  invitados: [["rug",1,[110,540]]],
  flexible: [["rug",2,[225,568]], ["linen",0,[168,367]]],
  vestidor: [["rug",0,[232,460]]],
  "bano-suite": [["alfombrilla",1,[223,346]]],
  pasillo: [["rug",1,[132,322]]],
  buhardilla: [["rug",0,[241,315]]],
  "terraza-entrada": [["canasta",0,[204,282]],["canasta",2,[202,592]],["canasta",3,[180,496]]],
  "terraza-dormitorios": [["tendedero",1,[171,295]]],
  "terraza-buhardilla": [["manguera",0,[517,176]]],
  trastero: [["bultos",0,[278,457]]],
  porche: [["comedor",1,[293,790]]],
};
const distance = (x,y) => x.reduce((n, v, k) => n + Math.abs(v-y[k]), 0) / x.length;

async function run() {
  const url = process.argv[2] || pathToFileURL(path.join(__dirname, "index.html")).href;
  const filter = process.argv.slice(3);
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ viewport: { width: 1300, height: 900 } });
    const ready = async () => {
      await page.waitForFunction(() => !document.querySelector("#pictures").hasAttribute("aria-busy") &&
        (!document.querySelector("#error").hidden || document.querySelector("#download").href.startsWith("blob:")));
      assert(await page.locator("#error").isHidden(), await page.locator("#error").textContent());
    };
    async function shape(surface, id) {
      const area = page.locator("#" + surface);
      if (await area.locator("details").getAttribute("open") === null) await area.locator("summary").click();
      await area.locator('[data-shape="' + id + '"]').click();
      await ready();
    }
    async function color(surface, id) {
      await page.locator('#' + surface + ' [data-slot="color"] [data-color="' + id + '"]').click();
      await ready();
    }
    async function angle(index) {
      await page.locator("#views button").filter({hasNotText:"360°"}).nth(index).click();
      await ready();
    }
    function sample(size, groups) {
      return page.locator("#current").evaluate((canvas, {size, groups}) => {
        const ctx = canvas.getContext("2d");
        return groups.map(points => points.map(([x, y]) => {
          const cx = Math.round(x * canvas.width / size[0]);
          const cy = Math.round(y * canvas.height / size[1]);
          const {data} = ctx.getImageData(cx - 1, cy - 1, 3, 3);
          return Array.from(data).filter((_, i) => i % 4 !== 3);
        }));
      }, {size, groups});
    }
    // A three-pixel patch tolerates one anti-aliased edge pixel in the original.
    async function capture(frames) {
      const results = [];
      for (const [index, [size, floor, protectedObjects, wall]] of frames.entries()) {
        await angle(index);
        results.push(await sample(size, [floor, protectedObjects, wall]));
      }
      return results;
    }
    // Compare fine contrast in the same clear, sunlit patch behind the near chair.
    // Shadows are broad here; the sharp lines in the 7A photograph are old grout.
    async function porchDetail() {
      return page.locator("#current").evaluate(canvas => {
        const w=Math.round(canvas.width*.25), h=Math.round(canvas.height*.22);
        const pixels=canvas.getContext("2d").getImageData(Math.round(canvas.width*.71),Math.round(canvas.height*.72),w,h).data;
        const light=(x,y)=>{
          const i=4*(y*w+x); return pixels[i]*.26+pixels[i+1]*.62+pixels[i+2]*.12;
        };
        const fine=[];
        for(let y=5;y<h-5;y+=2)for(let x=5;x<w-5;x+=2)
          fine.push(light(x,y)-(light(x-4,y)+light(x+4,y)+light(x,y-4)+light(x,y+4))/4);
        return fine;
      });
    }
    const failures = [];
    let rooms = 0, cameras = 0, probes = 0, toggles = 0;
    for (const [id, frames] of Object.entries(shots)) {
      if (filter.length && !filter.includes(id)) continue;
      await page.goto(url + "#" + id);
      if(id!=="porche")await page.locator("#model-modes").getByRole("button",{name:"Fotografías",exact:true}).click();
      await page.locator("#views button").filter({hasNotText:"360°"}).first().click();
      await ready();
      const toggle = page.locator('#wall [data-control="active"]');
      if (!await toggle.count()) {
        failures.push(id + ": falta el control de pared");
        continue;
      }
      await toggle.check(); await ready();
      await shape("wall", "ta006"); await color("wall", "10B");
      await shape("floor", "cuadrado");
      const single = page.locator('#floor [data-control="unicolor"]');
      if (await single.count()) { await single.click(); await ready(); }
      await color("floor", "10B");
      const a = await capture(frames);
      await shape("floor", "hexagono"); await color("floor", "7A");
      const b = await capture(frames);
      await shape("wall", "ta010"); await color("wall", "7A");
      const c = await capture(frames);
      for (const [i, frame] of frames.entries()) {
        for (const [group, points] of frame.slice(1).entries()) {
          for (const [j, point] of points.entries()) {
            const floorDelta = distance(a[i][group][j], b[i][group][j]);
            const wallDelta = distance(b[i][group][j], c[i][group][j]);
            if ((group === 0 ? floorDelta < 5 : floorDelta !== 0) ||
                (group === 2 ? wallDelta < 5 : wallDelta !== 0))
              failures.push(id + " · cámara " + (i+1) + " · " + ["suelo","objeto","pared"][group] + " " + point +
                " · cambio suelo " + floorDelta.toFixed(1) + ", pared " + wallDelta.toFixed(1));
            probes++;
          }
        }
      }
      for (const [object, i, point] of objects[id] || []) {
        await angle(i);
        const label = await page.evaluate(({id,object}) =>
          window.houseRooms.find(r=>r.id===id).toggles.find(t=>t.id===object).name, {id,object});
        const control = page.getByLabel(label,{exact:true});
        const atObject = async () => (await sample(frames[i][0], [[point]]))[0][0];
        await control.check(); await ready();
        const present = await atObject();
        await control.uncheck(); await ready();
        const removed = await atObject();
        if (distance(present,removed) < 5) failures.push(id+" · "+label+" sin efecto en "+point);
        if (object !== "linen") {
          await color("floor","10B");
          if (distance(removed,await atObject()) < 5) failures.push(id+" · suelo oculto tras retirar "+label+" en "+point);
          await color("floor","7A");
        }
        await control.check(); await ready();
        if (distance(present,await atObject()) !== 0) failures.push(id+" · "+label+" no recupera la vista");
        toggles++;
      }
      if (id === "porche") {
        await page.locator("#reset").click(); await ready();
        await angle(0);
        const originalJoints = await porchDetail();
        await shape("floor","ta010"); await color("floor","10B");
        const newJoints = await porchDetail();
        let cross=0, oldEnergy=0, newEnergy=0;
        for(const [i,old] of originalJoints.entries()) {
          cross+=old*newJoints[i]; oldEnergy+=old*old; newEnergy+=newJoints[i]*newJoints[i];
        }
        const correlation=cross/Math.sqrt(oldEnergy*newEnergy);
        if(correlation>.25)failures.push("Porche: las juntas del TA005 todavía aparecen en el triángulo ("+correlation.toFixed(2)+")");
        await angle(1);
        // Keep the photographed dossier floor while changing only the wall.
        await page.locator("#reset").click(); await ready();
        await page.locator('#wall [data-control="active"]').check(); await ready();
        for(const [layout, wallPoint, chair] of [
          ["Mesa en su posición actual",[489,746],[68,734]],
          ["Mesa junto a la pared",[63,725],[434,713]],
          ["Mesa de madera del dossier",[481,739],[85,770]],
        ]) {
          await page.locator("#proposals").getByRole("button",{name:layout,exact:true}).click();
          await ready(); await angle(1);
          await color("wall","10B");
          const before=await sample([630,1122],[[wallPoint,chair,[500,1030]]]);
          await color("wall","7A");
          const after=await sample([630,1122],[[wallPoint,chair,[500,1030]]]);
          if (distance(before[0][0],after[0][0])<5 || distance(before[0][1],after[0][1])!==0 ||
              distance(before[0][2],after[0][2])!==0) failures.push("Zócalo del porche · "+layout);
        }
        await page.locator("#reset").click(); await ready();
        const layouts=page.locator("#proposals button"), furniture=page.locator("#objects input").first();
        const pave=page.getByLabel("Embaldosar todo el jardín",{exact:true});
        async function checkPaving(size,points,protectedPoint,label){
          await pave.check();await ready();
          const [grey,unchanged]=await sample(size,[points,[protectedPoint]]);
          await color("floor","7A");
          const [red,protectedRed]=await sample(size,[points,[protectedPoint]]);
          for(const [i,p] of points.entries()){
            if(distance(red[i],grey[i])<5)failures.push("Falta baldosa en "+label+" · "+p);
          }
          if(distance(unchanged[0],protectedRed[0])!==0)failures.push("El suelo invade el muro en "+label);
          await pave.uncheck();await ready();
        }
        for(const layout of ["actual","lateral","madera","vacio"]){
          if(layout==="vacio") await furniture.uncheck();
          else await layouts.nth(["actual","lateral","madera"].indexOf(layout)).click();
          await ready();
          for(const [view, outside, inside] of [[0,[400,378],[395,500]],[1,[20,735],[355,685]]]){
            await angle(view); await color("floor","7A");
            const [red]=await sample([420,748],[[outside,inside]]);
            await color("floor","T1");
            const [grey]=await sample([420,748],[[outside,inside]]);
            if(distance(red[0],grey[0])!==0 || distance(red[1],grey[1])<5 || red[0][0]-red[0][2]>45)
              failures.push("Límite del raíl · "+layout+" · cámara "+(view+1));
            await checkPaving([420,748],view?[outside,[24,698]]:[outside,[385,365],[377,321],[405,398]],
              view?[375,440]:[370,265],layout+" · "+view);
          }
          await angle(2);await color("floor","T1");
          await checkPaving([690,449],[[431,15],[431,60],[431,84]],[40,30],layout+" · planta");
        }
        await layouts.first().click(); await ready(); await angle(0);
        await page.locator('#floor [data-control="active"]').uncheck(); await ready();
        const snapshot=()=>page.locator("#current").evaluate(c=>c.toDataURL());
        const garden=await snapshot();
        await angle(1);
        const visitPoints=[[220,360],[170,825],[250,1040],[487,751]];
        const [visitBefore]=await sample([630,1122],[visitPoints]);
        await page.locator('#wall [data-control="active"]').check(); await ready(); await angle(0);
        if(await snapshot()!==garden) failures.push("La pared fuera de campo cambia la foto hacia el jardín");
        await angle(1);
        const [visitAfter]=await sample([630,1122],[visitPoints]);
        if(visitBefore.slice(0,3).some((value,i)=>distance(value,visitAfter[i])!==0) ||
            distance(visitBefore[3],visitAfter[3])<5)
          failures.push("El zócalo de la visita debe conservar cielo, silla y suelo actual");

        await page.locator("#reset").click(); await ready(); await layouts.first().click(); await ready();
        await angle(0); await page.getByLabel("Probar el suelo en la foto real").check(); await ready();
        for(const chairs of [true,false]){
          await furniture.setChecked(chairs); await ready();
          for(const [view,size,outer,inner] of [[0,[600,336],[430,295],[440,328]],[1,[512,910],[26,898],[350,843]]]){
            await angle(view); await color("floor","7A"); const [before]=await sample(size,[[outer,inner]]);
            await color("floor","T1"); const [after]=await sample(size,[[outer,inner]]);
            if(distance(before[0],after[0])!==0 || distance(before[1],after[1])<5)
              failures.push("Raíl de la foto real · cámara "+(view+1)+" · sillas "+chairs);
            await checkPaving(size,view?[outer,[43,888]]:[outer,[432,317],[485,210]],
              view?[352,590]:[480,155],"visita · "+view+" · sillas "+chairs);
          }
        }
      }
      rooms++; cameras += frames.length;
    }
    assert(failures.length === 0, failures.join("\n"));
    console.log(rooms + " estancias, " + cameras + " cámaras y " + probes + " puntos de suelo, pared y objetos y " + toggles + " controles de mobiliario verificados desde los selectores.");
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
