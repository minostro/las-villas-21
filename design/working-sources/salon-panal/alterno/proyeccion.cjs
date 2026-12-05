const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const dir = 'tmp/salon-panal/alterno';
const sampleDir = 'tmp/pdfs';
const scenePath = 'generated_images/exec-bb00770e-a0bf-4e0a-b3d7-31e4d80c53c8.png';
const palettes = [['A','7A','10B'],['B','8B','10B'],['C','6B','10B'],['D','7A','T2'],['E','2B','10B'],['F','2B','8B']];
const size=1254, root3=Math.sqrt(3), radius=20/root3;
// Occlusion boundaries measured on the square background plate. Preserve the room and let
// the measured surface illumination stay visible on the drafted floor.
const floorMask = `<svg xmlns="http://www.w3.org/2000/svg" width="1254" height="1254" viewBox="0 0 1254 1254">
<path fill="white" d="M0 634 L26 612 L66 612 L222 471 L223 447 L297 386 L339 386 L342 389 Q379 392 421 389 L425 386 L441 385 L814 385 L834 389 L851 390 L854 418 L893 456 L1078 456 L1114 474 L1172 513 L1254 547 L1254 1254 L0 1254 Z"/>
<path fill="black" d="M258 711 L258 565 Q258 555 265 547 L319 479 Q324 470 336 470 L350 470 Q354 457 365 455 L1008 452 Q1011 445 1018 446 L1053 446 Q1063 447 1066 454 L1080 454 Q1103 453 1109 477 L1187 542 Q1198 548 1199 563 L1199 707 Q1199 730 1186 730 L1179 731 L1177 735 L1142 735 L1140 731 L313 731 L311 735 L276 735 L272 730 Q258 729 258 711 Z"/>
<path fill="black" d="M523 405 C524 366 777 364 786 403 Q789 426 754 435 L754 455 L556 455 L556 436 Q523 430 523 410 Z"/>
<path fill="black" d="M1103 453 Q1108 432 1156 429 L1254 423 L1254 604 L1248 605 Q1246 614 1198 612 L1196 551 L1109 490 Z"/>
</svg>`;
function cubeRound(q,r) {
 const s=-q-r; let x=Math.round(q), y=Math.round(r), z=Math.round(s);
 const a=Math.abs(q-x), b=Math.abs(r-y), c=Math.abs(s-z);
 if(a>b && a>c) x=-y-z; else if(b>c) y=-x-z;
 return [x,y];
}
function sampleFor(code){
 const p=path.join(sampleDir,'paleta-B-'+code+'.webp');
 return fs.existsSync(p)?p:path.join(sampleDir,'terra-'+code+'.webp');
}
function colorSlot(q,r){const col=q+Math.floor(r/2);return (col+r)&1}
for(let r=-50;r<60;r++) for(let q=-40;q<40;q++) {
 if(colorSlot(q,r)===colorSlot(q+1,r)) throw Error('Broken alternating row');
}
(async()=>{
 const scene=await sharp(scenePath).removeAlpha().raw().toBuffer();
 const mask=await sharp(Buffer.from(floorMask)).ensureAlpha().raw().toBuffer();
 const tex={};
 for(const c of new Set(palettes.flatMap(p=>p.slice(1)))) {
   tex[c]=await sharp(sampleFor(c)).resize(400,400).removeAlpha().raw().toBuffer();
 }
 const n=size*size;
 const choose=new Uint8Array(n), index=new Int32Array(n), tileMix=new Float32Array(n), light=new Float32Array(n), alpha=new Float32Array(n);
 const grout=[178,160,142];
 for(let y=382;y<size;y++) {
   const depthY=y-112;const pxToCm=150/depthY;
   const z=930*pxToCm+2;
   for(let x=0;x<size;x++){
     const i=y*size+x;const m=mask[i*4]/255*mask[i*4+3]/255;
     if(!m)continue;
     const xx=(x-625)*pxToCm+3;
     const [q,r]=cubeRound((xx/root3-z/3)/radius, (2*z/3)/radius);
     const localX=xx-20*(q+r/2), localZ=z-1.5*radius*r;
     const dist=10-Math.max(Math.abs(localX),Math.abs(localX)*.5+Math.abs(localZ)*root3*.5);
     const dw=Math.max(.055,.60*pxToCm*Math.max(1,930/depthY*.75));
     tileMix[i]=Math.max(0,Math.min(1,(dist-.115)/dw+.5));
     const seed=(((q*73856093)^(r*19349663))>>>0);
     const u=(seed&1)?-localX:localX, v=(seed&2)?-localZ:localZ;
     const tx=(seed&4?209:16)+Math.min(168,Math.max(0,Math.floor((u/20+.5)*169)));
     const ty=(seed&8?209:16)+Math.min(168,Math.max(0,Math.floor((v/(2*radius)+.5)*169)));
     index[i]=(ty*400+tx)*3;choose[i]=colorSlot(q,r);
     const k=3*i;
     const illumination=(scene[k]*.2126+scene[k+1]*.7152+scene[k+2]*.0722)/191;
     light[i]=Math.max(.26,Math.min(1.23,Math.pow(illumination,.92)));
     alpha[i]=m;
   }
 }
 for(const [letter,first,second] of palettes){
   for(let swap=0;swap<2;swap++){
     const out=Buffer.from(scene), ink=swap?[tex[second],tex[first]]:[tex[first],tex[second]];
     for(let i=382*size;i<n;i++)if(alpha[i]){
        const v=ink[choose[i]],j=index[i],f=tileMix[i],a=alpha[i],g=light[i],k=i*3;
        for(let c=0;c<3;c++){
          const col=(f*v[j+c]+(1-f)*grout[c])*g;
          out[k+c]=Math.max(0,Math.min(255,Math.round(a*col+(1-a)*scene[k+c])));
        }
     }
     await sharp(out,{raw:{width:size,height:size,channels:3}}).jpeg({quality:94,mozjpeg:true}).toFile(path.join(dir,letter+'-'+swap+'.jpg'));
   }
 }
 await sharp(path.join(dir,'A-0.jpg')).resize(670).jpeg().toFile(path.join(dir,'revision.jpg'));
})().catch(err=>{console.error(err);process.exit(1)});
