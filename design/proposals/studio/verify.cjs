const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:1366,height:860}}),errors=[];
    p.setDefaultTimeout(7000);
    p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    const url=process.argv[2]||pathToFileURL(path.resolve(__dirname,'index.html')).href;
    await p.goto(url);
    assert.equal(await p.locator('#plan').count(),1,'editable plan missing');
    const q=s=>p.locator(s),click=s=>q(s).first().click(),input=async(s,x)=>{await q(s).fill(String(x));await q(s).press('Enter')};
    await q('#scene[data-ready]').waitFor();
    const original=await q('#scene').screenshot();
    await input('[data-prop=w]',85); assert.equal(await q('[data-prop=w]').inputValue(),'85');
    assert(!original.equals(await q('#scene').screenshot()));
    await click('#undo');assert.equal(await q('[data-prop=w]').inputValue(),'80');
    await click('#redo');await p.reload();assert.equal(await q('[data-prop=w]').inputValue(),'85');
    await click('#fork');await click('#nameDialog [type=submit]');
    await click('[data-tab=room]');await input('[data-room=w]',300);
    await click('[data-hole=door]');await input('[data-opening=w]',78);
    await click('[data-tab=items]');await click('#add');await click('[data-add=chair]');
    await click('#rotate');await click('#copy');await click('#remove');
    await click('[data-tab=finishes]');await click('[data-tone=neutral-white]');
    await click('#floor summary');assert.equal(await q('#floor [data-shape]').count(),25);
    await click('#floor [data-shape=cuadrado]');await click('#wall input[type=checkbox]');
    await click('#wall summary');assert.equal(await q('#wall [data-shape]').count(),25);
    for(const mode of ['plan','model','walk','elevation','photos','compare','split'])await click('[data-mode='+mode+']');
    assert.equal(await q('#versions option').count(),2);
    await q('#versions').selectOption('0');await click('[data-tab=room]');assert.equal(await q('[data-room=w]').inputValue(),'261');
    await p.setViewportSize({width:390,height:844});
    for(const mode of ['split','plan','model','walk','elevation','photos','compare']){
      await click('[data-mode='+mode+']');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390,mode);
    }
    assert.deepEqual(errors,[]); console.log('Studio views, editing, geometry, selection, history, versions, TERRA and mobile passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
