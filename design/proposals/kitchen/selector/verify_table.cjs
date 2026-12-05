const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");

(async () => {
  const b=await chromium.launch({channel:"chrome"});
  try {
    const p=await b.newPage();
    const url=pathToFileURL(path.join(__dirname,"index.html")).href;
    const ready=()=>p.waitForFunction(()=>!document.getElementById("current-image").hasAttribute("aria-busy") &&
      document.getElementById("download").href.startsWith("blob:"));
    await p.goto(url);await ready();
    await p.evaluate(()=>{
      const k="villa21.kitchen-selector.v1", saved=JSON.parse(localStorage.getItem(k));
      saved.selection.table="con"; saved.pinned={...saved.selection};localStorage.setItem(k,JSON.stringify(saved));
    });
    await p.goto(url+"?mesa=con");await ready();
    assert.equal(await p.locator("#table,[data-mesa]").count(),0);
    for(const [view,x,y] of [["coccion",.95,.99],["entrada",.58,.87],["frente-opuesto",.85,.94]]) {
      await p.locator('#camera [data-value="'+view+'"]').click();await ready();
      const sample=()=>p.locator("#current-image").evaluate((c,[x,y])=>Array.from(c.getContext("2d")
        .getImageData(Math.round(c.width*x),Math.round(c.height*y),12,12).data),[x,y]);
      const old=await sample();
      await p.locator('#suelo [data-control="color-T1"]').click();await ready();
      assert.notDeepEqual(await sample(),old,view+" must show the selected tile in the cleared floor area");
      assert.match(await p.locator("#download").getAttribute("download"),/-sin-mesa\.jpg$/);
      await p.locator("#reset").click();await ready();
      assert.deepEqual(await sample(),old);
    }
    const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem("villa21.kitchen-selector.v1")));
    assert.equal(saved.selection.table,undefined);assert.equal(saved.pinned.table,undefined);
    console.log("Verified permanent removal across three photos, exposed floor finishes, pinned comparisons, reset, old URLs and saved layouts.");
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
