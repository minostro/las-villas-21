let layout='JK',view='place';
const pair=document.querySelector('#pair'), modal=document.querySelector('dialog');
function dim(x,y,x2,y2,cm){
 const X=(x+x2)/2,Y=(y+y2)/2,deg=x===x2?-90:0,l=Math.hypot(x-x2,y-y2)/2,r=cm<100?46:58;
 return '<g transform="translate('+X+' '+Y+') rotate('+deg+')"><path stroke="#243c33" fill="none" stroke-width="4" d="M-'+l+' -14v28m0 -14H'+l+'m0 -14v28"/><rect x="-'+r+'" y="-25" width="'+(2*r)+'" height="50" rx="6" fill="#2e453a"/><text text-anchor="middle" font-family="Arial,sans-serif" font-size="27" font-weight="bold" fill="white" y="10">'+cm+' cm</text></g>';
}
const isPlus = id => 'EFGH'.includes(id);
const atRight = id => 'GH'.includes(id);
const stowed = id => 'FH'.includes(id);
const newViews = ['whole','service','reverse'];
const isPair = () => layout==='FE' || layout==='HG';
const heatViews=['place','finish','wall','angle','whole'];
const isHeat = id => 'JKLM'.includes(id);
const isActive = id => isHeat(id)||isPlus(id);
const hasScreen = id => 'LM'.includes(id);
const farRight = id => 'KM'.includes(id);
const finishes = () => ['JL','KM'].includes(layout);
function plusMarks(id){
 const heat=isHeat(id),moved=heat||atRight(id),inside=stowed(id);
 let lines='';
 if(view==='whole'){
  const x=y=>(3.55-y)*1000/7.1,y=x0=>(3.55-x0)*1000/7.1;
  const far=farRight(id),panel=hasScreen(id),left=(moved?(far?-2.065:-1.5625):2.965)+(panel ? .05 : 0);
  const w=panel?1.1:1,d=panel ? .228 : .14;
  lines='<rect x="'+(x(left)-5)+'" y="'+(y(2.8)-5)+'" width="'+(x(left-w)-x(left)+10)+'" height="'+(y(2.8-d)-y(2.8)+10)+'" rx="4" fill="none" stroke="#a44924" stroke-width="6"/>';
  if(moved) lines+=dim(916,y(2.8-d),916,y(1.29),panel?128:137)+dim(x(-.81),49,x(left),49,Math.round((-0.81-left)*100+0.0001));
  else lines+=dim(339,y(1.46),339,y(.79),67);
 }else if(view==='plan'){
  const x=y=>(3.545-y)*1000/2.91,y=x0=>(3.075-x0)*1000/2.91;
  const right=moved?2.28:1.82,front=moved?2.16:1.43;
  const left=x(right+.96),end=x(right);
  lines=dim(left,y(front+(moved ? .5 : 0))+(moved?-64:65),end,y(front+(moved ? .5 : 0))+(moved?-64:65),96);
  lines+=dim(end+68,y(front+.50),end+68,y(front),50);
  if(!inside) lines+=dim(end+68,y(front)+2,end+68,y(front-.44),44);
  if(!moved) lines+=dim(303,y(2.66),303,y(1.93),73);
 }else return '';
 return '<svg viewBox="0 0 1000 1000" aria-hidden="true">'+lines+'</svg>';
}
function overlay(id){
 if(isActive(id))return plusMarks(id);
 if(view!=='plan')return '';
 const [w,d,front]=({A:[92,96,62],B:[94,104,48],C:[96,104,48],D:[103.5,108,50],0:[44,40,44]})[id];
 const X=y=>1000*(3.408-y)/2.03,Y=x=>1000*(2.982-x)/2.03;
 const bottom=Y(id==='0'?1.725:1.72),top=Y((id==='0'?1.725:1.72)+d/100),end=X(id==='0'?2.26:2.28);
 const marks=dim(end-front*10/2.03,bottom+68,end,bottom+68,front)+dim(end+97,top,end+97,bottom,d)+(id==='0'?'':dim(end-w*10/2.03,45,end,45,Math.round(w)))+
     (id==='D'?dim(48,Y(2.80),48,Y(1.96),84):'');
 return '<svg viewBox="0 0 1000 1000" aria-hidden="true">'+marks+'</svg>';
}
function draw(){
 const heat=isHeat(layout[0]),oak=isPlus(layout[0]),modern=heat||oak;
 const show=(id,visible)=>document.getElementById(id).hidden=!visible;
 show('info',modern);show('shelfNotes',oak);show('radiatorNotes',heat);
 show('positions',heat);show('bookcase',oak);show('earlier',!modern);
 show('optical',!heat);show('heating',heat);
 const toggle=(id,visible)=>document.getElementById(id).setAttribute('aria-pressed',visible);
 toggle('heat',heat);toggle('oak',oak);toggle('archive',!modern);
 document.querySelector('#archive').setAttribute('aria-expanded',!modern);
 document.querySelector('#heading').textContent=headings[heat?(finishes()?1:0):oak?2:3];
 document.querySelector('nav').classList.toggle('active',oak);
 for(const b of document.querySelectorAll('[data-view]')){
    b.hidden=(b.hasAttribute('data-new')&&!modern)||(b.hasAttribute('data-original')&&heat)||(b.hasAttribute('data-heat')&&!heat)||(b.hasAttribute('data-book')&&!oak);
 }
 if(heat&&!heatViews.includes(view))view='place';
 if(!heat&&heatViews.includes(view)&&view!=='whole')view='full';
 if(!modern&&newViews.includes(view))view='full';
 if(layout==='0'&&view==='open')view='room';
 document.querySelectorAll('[data-layout]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.layout===layout));
 document.querySelectorAll('[data-view]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.view===view);b.disabled=b.dataset.view==='open'&&layout==='0'});
 pair.classList.toggle('solo',layout.length===1);
 pair.classList.toggle('portrait',view==='full');
 const fragment='#'+layout+'/'+view;
 if(location.hash!==fragment)history.replaceState(null,'',fragment);
 document.getElementById('lang').hash=fragment;
 pair.replaceChildren();
 for(const id of layout){
  const f=document.createElement('figure'),[name,summary,dims]=heat?radiatorCopy(id):oak?plusCopy(id):choices[id];
  const copy=details[id]?.[view] || summary;
  f.innerHTML='<button class="photo" ><img alt="'+names[view]+' · '+name+'">'+overlay(id)+'</button><figcaption><span class="letter">'+(heat?(id===layout[0]?'01':'02'):oak?'D+':id==='0'?'·':id)+'</span><div><h2>'+name+'</h2><p>'+copy+'</p><div class="dims">'+dims+'</div></div></figcaption>';
  const img=f.querySelector('img');
  img.src='images/salon-'+id+'-'+view+'.jpg';
  const ratios={full:.795,place:1.51,finish:1.3,wall:2.06,angle:1.26,wide:modern?1.71:1.73,room:1.065,open:1.043,reverse:1.22,service:1.12};
  img.style.setProperty('--ratio',ratios[view]||1);
  f.querySelector('button').setAttribute('aria-label',zoomLabel+' · '+img.alt+' · '+dims);
  f.querySelector('button').onclick=()=>{
   modal.querySelector('span').textContent=name+' · '+names[view];
   modal.querySelector('div').innerHTML=f.querySelector('button').innerHTML;
   modal.showModal();
  };
  pair.appendChild(f);
 }
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;draw()});
document.querySelectorAll('[data-layout]').forEach(b=>b.onclick=()=>{layout=b.dataset.layout;draw()});
document.querySelector('#close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal)modal.close()};
const form=document.querySelector('#fit'),report=document.querySelector('#results');
function calculate(){
 if(!form.checkValidity()){report.textContent=terms[0];return}
 const [w,d,h,c,span]=['rw','rd','rh','rc','span'].map(id=>form.querySelector('#'+id).valueAsNumber);
 const format=new Intl.NumberFormat(document.documentElement.lang,{maximumFractionDigits:2});
 const row=([key,gap])=>{
   const t=Math.round(100*gap)/100;
   const value=t>0?format.format(t)+' cm':(t===0?terms[1]:format.format(-t)+terms[2]);
   return '<div><dt>'+terms[key]+'</dt><dd class="'+(t>0?'':'issue')+'">'+value+'</dd></div>';
 };
 const card=(key,rows)=>'<article><h2>'+terms[key]+'</h2><dl>'+rows.map(row).join('')+'</dl></article>';
 const middle=(span-w)/2;
 report.innerHTML=card(3,[[4,middle],[5,middle-5],[6,151-d],[7,span/2]])+
   card(8,[[9,span-25-w],[10,25],[11,20],[6,151-d]])+
   card(12,[[13,87-d],[14,154.5-c-w],[15,110-12-h]]);
}
form.oninput=calculate;
form.onsubmit=e=>{e.preventDefault();calculate()};
form.onreset=()=>setTimeout(calculate,0);
calculate();
for (const [id,l,v] of [['archive','CD','full'],['heat','JK','place'],['oak','HG','full']]){
 document.getElementById(id).onclick=()=>{layout=l;view=v;draw()};
}
function openStudy(){
 const [requested,angle]=location.hash.slice(1).split('/');
 const valid=(field,value)=>Array.from(document.querySelectorAll('[data-'+field+']')).some(b=>b.dataset[field]===value);
 layout=valid('layout',requested)?requested:'JK';
 view=valid('view',angle)?angle:(isHeat(layout[0])?'place':'full');
 draw();
}
document.querySelectorAll('.references button').forEach(button=>button.onclick=()=>{
 const img=button.querySelector('img');
 modal.querySelector('span').textContent=img.alt;
 modal.querySelector('div').replaceChildren(img.cloneNode());
 modal.showModal();
});
window.addEventListener('hashchange',openStudy);
openStudy();
