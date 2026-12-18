const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const base = process.argv[2] || pathToFileURL(__dirname + '/').href;

(async () => {
  const browser = await chromium.launch({channel: 'chrome'});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(response.url());
    });
    const fits = async () => assert.ok(await page.evaluate(() =>
      document.documentElement.scrollWidth <= window.innerWidth), page.url());
    const files = new Set();
    async function checkPair(layout, view) {
      assert.equal(new URL(page.url()).hash, '#' + layout + '/' + view);
      const actual = await page.locator('#pair img').evaluateAll(async images => {
        await Promise.all(images.map(img => img.decode()));
        return images.map(img => img.getAttribute('src'));
      });
      assert.deepEqual(actual, [...layout].map(id => 'images/salon-' + id + '-' + view + '.jpg'));
      actual.forEach(file => files.add(file));
      assert.doesNotMatch(await page.locator('#pair').textContent(), /undefined|NaN/);
      await fits();
    }
    const click = selector => page.locator(selector).click({timeout:5000});
    const layouts = ['JK','LM','JL','KM','EG','HG','FE','D','C','B','A','CD','AB','ABCD','0'];
    for (const [lang,width] of [['es',1320],['en',375]]) {
      files.clear();
      await page.setViewportSize({width,height:840});
      await page.goto(new URL(lang === 'es' ? 'index.html' : 'en.html', base).href);
      await checkPair('JK','place');
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      await click('#check summary');
      const gap = page.locator('#results dd').first();
      assert.equal(await gap.innerText(), lang === 'es' ? '75,25 cm' : '75.25 cm');
      await page.fill('#rw','300');
      assert.match(await gap.innerText(),/solape|overlap/);
      await page.fill('#rw','');
      assert.equal(await page.locator('#results article').count(),0);
      await click('#fit button');
      await gap.waitFor();
      assert.equal(await page.inputValue('#rw'),'100');
      await fits();
      await click('#check summary');
      await click('#evidence summary');
      await page.locator('.references img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
      await page.locator('.references .photo').last().click();
      await page.locator('dialog img').evaluate(img => img.decode());
      await page.keyboard.press('Escape');
      await click('#evidence summary');
      for (const layout of layouts) {
        if (layout === 'EG') await click('#oak');
        if (layout === 'D') await click('#archive');
        await click('[data-layout="' + layout + '"]');
        const views = await page.locator('[data-view]:visible:enabled').evaluateAll(
          buttons => buttons.map(b => b.dataset.view));
        for (const view of views) {
          await click('[data-view="' + view + '"]');
          await checkPair(layout,view);
        }
      }
      assert.equal(files.size,76);
      await click('#heat');
      await click('[data-layout="JL"]');
      await click('[data-view="whole"]');
      await page.locator('#pair .photo').first().click();
      assert.equal(await page.locator('dialog svg').count(),1);
      await click('#close');
      await click('#lang');
      // The new document can have its URL before the deferred viewer has run.
      await page.waitForLoadState('domcontentloaded');
      await checkPair('JL','whole');
      assert.notEqual(await page.locator('html').getAttribute('lang'),lang);
      await page.setViewportSize({width:320,height:710});
      await click('#oak');
      await checkPair('HG','full');
      await page.reload();
      await checkPair('HG','full');
      await click('#archive');
      await checkPair('CD','full');
      await click('#heat');
      await checkPair('JK','place');
    }
    assert.deepEqual(errors, []);
    console.log('Verified all 76 images in Spanish and English, mobile and desktop, direct links, original frames, zoom and measurement checks.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
