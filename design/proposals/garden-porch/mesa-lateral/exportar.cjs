const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const dest=__dirname;
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:1250,height:850}});
  const error=[];p.on('pageerror',e=>error.push(String(e)));
  const ready=async()=>{
   await p.waitForFunction(()=>!document.querySelector('#pictures')?.hasAttribute('aria-busy')&&
     (document.querySelector('#error')?.hidden===false || document.querySelector('#download')?.getAttribute('href')?.startsWith('blob:')));
   assert(await p.locator('#error').isHidden(),await p.locator('#error').textContent());
  };
  await p.goto(pathToFileURL(path.resolve(dest,'../../house/index.html')).href+'#porche');await ready();
  await fs.mkdir(dest+'/terra',{recursive:true});
  for(const [v,angle] of Object.entries({jardin:'Hacia el salón',salon:'Hacia el jardín',planta:'En planta'})){
   await p.locator('#views').getByRole('button',{name:angle,exact:true}).click();await ready();
   for(const [l,title] of Object.entries({actual:'Mesa en su posición actual',lateral:'Mesa junto a la pared',madera:'Mesa de madera del dossier'})){
    await p.locator('#proposals').getByRole('button',{name:title,exact:true}).click();await ready();
    assert((await p.locator('#caption').textContent()).includes('TA005 7A'));
    const str=await p.locator('#current').evaluate(c=>c.toDataURL('image/jpeg',.965).split(',')[1]);
    await fs.writeFile(dest+'/terra/'+l+'-'+v+'.jpg',Buffer.from(str,'base64'));
   }
  }
  assert.deepEqual(error,[]);
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
