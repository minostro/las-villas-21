const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

(async () => {
  const url = process.argv[2] || pathToFileURL(path.join(__dirname, 'index.html')).href;
  const browser = await chromium.launch({channel: 'chrome', args: ['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage();
    await page.goto(url + '?vista=page-33-im40#terraza-entrada');
    await page.waitForFunction(() => document.querySelector('#download').hasAttribute('href'));
    for (const canasta of [true, false]) {
      const result = await page.evaluate(async canasta => {
        const room = houseRooms.find(r => r.id === 'terraza-entrada');
        const view = room.views[0];
        const state = JSON.parse(localStorage.getItem('villa21.room-studies.v1.' + room.id)).settings;
        state.toggles.canasta = canasta;
        const native = await HouseRender.render(room, view, state);
        const dense = await HouseRender.render(room, view, state, false, 2);
        const original = await HouseRender.render(room, view, state, true, 2);
        const plain = await HouseRender.render(room, view, {
          ...state, floor: {...state.floor, active: false}, wall: {...state.wall, active: false}
        });
        function enlarged(source) {
          const enlarged = document.createElement('canvas');
          enlarged.width = native.width * 2;
          enlarged.height = native.height * 2;
          const ctx = enlarged.getContext('2d');
          ctx.drawImage(source, 0, 0, enlarged.width, enlarged.height);
          return enlarged;
        }
        function compare(a, b, x, y, w, h) {
          const read = canvas => canvas.getContext('2d').getImageData(x*2, y*2, w*2, h*2).data;
          const first = read(a), second = read(b);
          let distinct = 0;
          for (let i=0; i<first.length; i+=4) if (Math.abs(first[i]-second[i])>4) distinct++;
          return distinct / (w*h*4);
        }
        // The extra samples should follow the very same joints. Compare
        // area averages of the far paving to catch a shifted or rescaled grid.
        function pavingBlocks(canvas) {
          const scale = canvas.width/native.width;
          const block = 8*scale, width = 20*block, height = 3*block;
          const pixels = canvas.getContext('2d').getImageData(250*scale, 300*scale, width, height).data;
          const reds = new Float32Array(60);
          for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
            reds[Math.floor(y/block)*20 + Math.floor(x/block)] += pixels[(y*width+x)*4] / (block*block);
          }
          return reds;
        }
        const originalBlocks = pavingBlocks(native), refinedBlocks = pavingBlocks(dense);
        let blockError = 0;
        for (let i=0; i<originalBlocks.length; i++) blockError += Math.abs(originalBlocks[i]-refinedBlocks[i]);
        return {
          blockError: blockError / 60,
          native: [native.width, native.height], dense: [dense.width, dense.height],
          original: [original.width, original.height],
          newFloorDetail: compare(dense, enlarged(native), 250, 300, 160, 24),
          changedShutters: compare(dense, enlarged(plain), 350, 78, 40, 35),
          changedHoop: canasta ? compare(dense, enlarged(plain), 154, 80, 36, 20) : 0
        };
      }, canasta);
      assert.deepEqual(result.dense, result.native.map(n => 2*n), 'tile material must be resampled at the requested pixel density');
      assert.deepEqual(result.original, result.native, 'source photographs retain their original resolution');
      assert(result.newFloorDetail > .12, 'at least 12% of the patterned floor must resolve additional edge or texture detail');
      assert(result.blockError < 4, 'the high-density tile grid must retain its photographed scale and position: ' + result.blockError);
      assert.equal(result.changedShutters, 0, 'the finish must preserve original shutter detail');
      assert.equal(result.changedHoop, 0, 'the finish must preserve the backboard detail');
      console.log(`Canasta ${canasta ? 'visible' : 'retirada'}: ${Math.round(100*result.newFloorDetail)}% of sampled tile pixels resolve further detail.`);
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
