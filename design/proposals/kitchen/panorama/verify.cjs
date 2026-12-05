const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

async function main() {
  const local = pathToFileURL(path.join(__dirname, "index.html")).href;
  const entry = process.argv[2] || local;
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(entry + "#lavado");
    const viewport = page.locator("#vista");
    await viewport.waitFor({ state: "visible" });
    assert.equal(await page.locator("#original").getAttribute("src"), "cocina-fotografica.jpg");
    await page.getByRole("button", { name: "Acercar" }).click();
    await viewport.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowDown");
    const pose = new URL(await page.locator('[data-mesa="sin"]').getAttribute("href"), entry).hash;
    await page.getByRole("button", { name: "Ver original" }).click();
    const inspection = page.locator("#foto-original img");
    await inspection.evaluate(image => image.decode());
    assert.match(await inspection.getAttribute("src"), /page-38-image180\.jpg$/);
    await page.getByRole("button", { name: "Volver a la propuesta" }).click();
    assert.equal(new URL(await page.locator('[data-mesa="sin"]').getAttribute("href"), entry).hash, pose);

    const states = [
      ['[data-mesa="sin"]', "cocina-fotografica-sin-mesa.jpg"],
      ['[data-acabado="modelo"]', "cocina-sin-mesa.jpg"],
      ['[data-mesa="con"]', "cocina-360.jpg"],
      ['[data-acabado="foto"]', "cocina-fotografica.jpg"]
    ];
    for (const [control, filename] of states) {
      if (control.startsWith("[data-acabado")) await page.locator("#modelo summary").click();
      await page.locator(control).click();
      await viewport.waitFor({ state: "visible" });
      assert.equal(new URL(page.url()).hash, pose, "The camera moved when the finish or furniture changed");
      const size = await page.locator("#original").evaluate(async image => {
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
      });
      assert(size[0] >= 5120 && size[0] === size[1] * 2, "Expected a native, full-sphere texture");
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.locator("#descargar").click()
      ]);
      assert.equal(download.suggestedFilename(), filename);
      const source = await fs.readFile(path.join(__dirname, filename));
      assert(source.includes('GPano:ProjectionType="equirectangular"'), "Missing spherical metadata");
      assert.deepEqual(await fs.readFile(await download.path()), source);
      assert((await page.locator("#foto-visita").getAttribute("href")).endsWith("#lavado"));
      const noTable = filename.includes("sin-mesa");
      await page.getByText("Vista en planta amueblada", { exact: true }).click();
      const plan = page.locator("#planta-mesa");
      assert.equal(await plan.getAttribute("src"), noTable ? "planta-sin-mesa.jpg" : "planta-mobiliario.jpg");
      await plan.evaluate(image => image.decode());
      assert.match(await page.locator("#paso").textContent(), noTable ? /1,99 m/ : /77 cm/);
      assert.equal(new URL(await page.locator("#selector").getAttribute("href")).searchParams.get("mesa"), noTable ? "sin" : "con");
    }
    await page.locator("#foto-visita").click();
    assert.equal(new URL(page.url()).hash, "#lavado");
    await page.locator("#lavado img").evaluate(image => image.decode());
    const corner = page.getByRole("region", { name: "El fregadero de esquina" });
    for (const src of ["page-38-image178.jpg", "modelo-fregadero.jpg"]) {
      await corner.locator('img[src$="' + src + '"]').evaluate(async image => {
        image.loading = "eager";
        await image.decode();
      });
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    assert.deepEqual(errors, []);
    console.log("Verified proposal, original photo and return pose, all four 360° panoramas, downloads, both furnished plans, clearances, selector state and mobile width.");
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
