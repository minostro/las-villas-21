const assert=require('node:assert/strict'), test=require('node:test');
global.window=global;
for(const f of ['plans-data','rooms/fireplace','floor-model/survey'])require('../house/'+f+'.js');
require('./model.js');
const M=global.StudioModel;
const guest=()=>M.guest(FloorSurvey.rooms.invitados);
test('guest room matches the floor survey and entrance',()=>{
  assert.ok(M,'Room engine is missing');
  const s=guest();
  assert.deepEqual([s.w,s.d,s.h],[261,310,255]);
  assert.deepEqual(s.holes.map(o=>[o.kind,o.side,o.w]),[['door',0,72],['window',2,159]]);
  assert.equal(s.items.filter(o=>o.kind==='bed').length,2);
  assert.equal(s.items.find(o=>o.kind==='radiator').x,s.w-6);
  assert.deepEqual(M.issues(s),[]);
});
test('clearances use rotated corners and the shelf at the foot of the bed',()=>{
  assert.ok(M);
  const s=guest(),b=s.items.find(o=>o.kind==='bed');
  assert.equal(M.gaps(s,b).right,52);
  b.a=45; M.place(s,b,2,-4);
  assert(M.corners(b).every(([x,y])=>x>=-.01&&y>=-.01));
  b.a=-90; M.place(s,b,97,130,true);
  assert.equal(b.x,95);
});
test('moving a wall preserves the radiator return and constrains openings',()=>{
  assert.ok(M);
  const s=guest();s.w=290;M.fit(s);
  assert.equal(s.items.find(o=>o.kind==='shelf').x,281);
  const [door,win]=s.holes;
  win.start=500;win.h=300;M.fit(s);
  assert(win.start+win.w<=s.w&&win.h+win.sill<=s.h);
  win.side=door.side;win.start=door.start;assert(M.issues(s).some(t=>t.includes('huecos')));
  s.w=140;assert.throws(()=>M.fit(s));
});
test('door arcs, rotated overlaps, walls and rugs are distinguished',()=>{
  assert.ok(M);
  const s=guest(),o=M.make('table');s.items.push(o);o.a=23;
  M.place(s,o,209,40);assert(M.issues(s).some(t=>t.includes('giro')));
  M.place(s,o,110,127);assert(M.issues(s).some(t=>t.includes('Cama')));
  s.items.pop();o.kind='rug';s.items.push(o);assert.deepEqual(M.issues(s),[]);
  assert(M.distance([0,0],[30,40])===50);
});
test('saved alternatives have independent histories, immutable baseline and validated import',()=>{
  assert.ok(M);
  const s=guest(),book=M.book(s);
  book.commit({...s,h:265});book.fork('B');book.commit({...s,h:290});book.undo();
  assert.equal(book.current.h,265);book.redo();assert.equal(book.current.h,290);
  book.select(0);assert.equal(book.current.h,265);assert.equal(book.reference.h,255);
  const reopened=M.book(s,JSON.parse(JSON.stringify(book.data)));
  assert.equal(reopened.current.h,265);
  assert.throws(()=>M.validate({...s,w:Infinity}));
  assert.throws(()=>M.validate({...s,items:[{kind:'bed',w:-1}]}));
  assert.throws(()=>M.validate({...s,holes:[{...s.holes[0],side:'<b>'}]}));
});
test('camera positions follow the same survey as the room',()=>{
  const views=M.cameras(FloorSurvey.rooms.invitados);
  assert.equal(views.length,3);
  assert.deepEqual(views.map(o=>[o.eye,o.fov]),[[155,74],[155,64],[155,64]]);
  assert.equal(Math.round(views[0].x*261),203);
  assert.equal(Math.round(views[1].y*310),266);
  assert(views[0].dy>0&&views[1].dy<0);
});
test('invalid and undersized furniture is rejected before building a mesh',()=>{
  for(const patch of [{w:0},{d:9},{h:-1},{kind:['bed']},{a:NaN},{locked:'yes'},{w:2600}]){
    const s=guest();Object.assign(s.items[0],patch);assert.throws(()=>M.validate(s));
  }
});
test('a new piece can use the last few centimetres of a run',()=>{
  const s=guest();s.items=[];s.holes=[];
  const block={...M.make("cabinet"),w:220,d:310,x:110,y:155};
  s.items.push(block);M.insert(s,M.make("table"));
  assert.deepEqual(M.issues(s),[]);
});
test('the fitted wardrobe, ceiling fan and default paint agree with the house study',()=>{
  const s=guest();
  assert(s.items.find(o=>o.kind==="cabinet").fixed);
  assert.equal(s.items.find(o=>o.kind==="fan").z,229);
  assert.deepEqual(s.paint,{walls:"linen-white",ceiling:"neutral-white"});
});
test('auto placement avoids the door even when an existing warning has the same text',()=>{
  const s=guest();s.items=[];s.holes=[{...s.holes[0],start:0,w:100}];
  const first={...M.make("table"),x:80,y:50};s.items.push(first);
  M.insert(s,M.make("table"));s.items.shift();
  assert.deepEqual(M.issues(s),[]);
});
