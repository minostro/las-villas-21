const assert=require('node:assert/strict'), test=require('node:test');
global.window=global;
for(const f of ['plans-data','rooms/fireplace','floor-model/survey'])require('../house/'+f+'.js');
require('./model.js');
const M=global.StudioModel;
const guest=()=>M.guest(FloorSurvey.rooms.invitados);
test('the wall beds open independently along the original headboard wall',()=>{
  const base=guest(),original=structuredClone(base);
  const proposal=M.rooms.invitados.proposals.find(p=>p.key==="camas-abatibles");
  const s=M.proposalRoom(base,proposal);
  const beds=s.items.filter(o=>o.kind==="wallbed");
  assert.equal(beds.length,2);
  assert.deepEqual(beds.map(o=>[o.y,o.down]),[[131,false],[232,true]]);
  assert(!s.items.some(o=>["bed","shelf","art","mirror"].includes(o.kind)));
  for(const kind of ["radiator","cabinet","fan"])
    assert.deepEqual(s.items.find(o=>o.kind===kind),base.items.find(o=>o.kind===kind));
  for(const a of [false,true])for(const b of [false,true]){
    beds[0].down=a;beds[1].down=b;
    M.validate(s);
    for(const bed of beds){
      assert.equal(bed.x*2,bed.down?211:40);
      assert.equal(M.gaps(s,bed).right,bed.down?38:209);
      assert.deepEqual([bed.w,bed.h,bed.a],[96.6,208.5,-90]);
      assert.equal(M.canRemove(bed,false),false);
    }
    assert.deepEqual(M.issues(s),[]);
    assert.deepEqual(M.validate(JSON.parse(JSON.stringify(s))),s);
  }
  assert.deepEqual(base,original);
  beds[0].down="no";
  assert.throws(()=>M.validate(s));
});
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
const bedroom=options=>M.fromSurvey("flexible",FloorSurvey.rooms.flexible,options);
test('Bedroom 2 uses the side door, its survey window, and a single bed facing left',()=>{
  const s=bedroom(),[door,window]=s.holes,bed=s.items.find(o=>o.kind==="bed");
  assert.equal(s.roomId,"flexible");
  assert.deepEqual([s.w,s.d,s.h],[304,312,255]);
  assert.deepEqual([door.side,door.start,door.w,door.reverse],[3,12,70,false]);
  assert.deepEqual(M.sector(s,door)[0],[0,12]);
  assert.deepEqual([window.side,window.start,window.w,window.sill],[2,81,165,85]);
  assert.deepEqual([bed.w,bed.d,bed.a],[90,190,90]);
  assert.equal(s.items.filter(o=>o.kind==="table").length,2);
  assert.equal(M.wardrobeGap(s,bed),50);
  assert.equal(M.gaps(s,bed).top,3); // Nearest bedside table is closer than the wardrobe.
  // Approximate 70 cm leaf and 68 cm to the wardrobe. Keep the warning.
  assert.match(M.issues(s)[0],/Armario.*giro.*70 cm.*68 cm/);
  door.w=73;
  assert.match(M.issues(s)[0],/73 cm.*68 cm/);
  door.w=67;
  assert.deepEqual(M.issues(s),[]);
});
test('Bedroom 2 has its own fixtures and ceramic span below the window',()=>{
  const s=bedroom({toggles:{linen:true,rug:true}});
  const piece=k=>s.items.find(o=>o.kind===k);
  assert.equal(piece("bed").finish,"linen");
  assert.deepEqual([piece("rug").w,piece("rug").d],[120,45]);
  assert(piece("desk").fixed);
  assert.deepEqual([piece("desk").w,piece("desk").d,piece("desk").h],[218,49,74]);
  assert.equal(piece("shelf").h,16);
  assert.deepEqual(M.band(s),{side:2,start:81,end:246,low:70,high:85});
  s.w+=20;s.d+=18;M.fit(s);
  assert.equal(piece("radiator").x,5.5);
  assert.equal(piece("shelf").x,10);
  assert.equal(piece("art").x,s.w-1.5);
  assert.equal(piece("desk").y,s.d-28);
  assert.match(M.issues(s)[0],/Armario.*giro.*70 cm.*68 cm/);
  assert.equal(M.cameras(FloorSurvey.rooms.flexible).length,4);
});
test('elevations separate opposite built-ins without hiding them in the open model',()=>{
  const s=bedroom(),find=k=>s.items.find(o=>o.kind===k);
  for(const [side,fixture] of ["cabinet","art","desk","shelf"].entries()){
    const o=find(fixture);
    assert.ok(M.visibleInElevation(s,o,side));
    assert.ok(!M.visibleInElevation(s,o,(side+2)%4));
  }
  const chair=M.make("chair");chair.x=42;chair.y=45;
  assert.ok(M.visibleInElevation(s,chair,0));
  assert.ok(!M.visibleInElevation(s,chair,2));
  assert.ok(M.visibleInElevation(s,find("bed"),1));
  const g=guest();
  assert.ok(!M.visibleInElevation(g,g.items.find(o=>o.kind==="cabinet"),2));
});
test('old guest proposals remain readable and imports cannot cross rooms',()=>{
  const old=guest();delete old.roomId;
  const b=M.book(guest());b.fork("Original",old);
  assert.equal(b.current.roomId,"invitados");
  assert.throws(()=>b.fork("Wrong room",bedroom()));
  assert.throws(()=>M.book(bedroom(),b.data));
});

test("renovation permits removing a fitted piece without unlocking or moving others",()=>{
  for(const s of [guest(),bedroom()]){
    const reference=structuredClone(s),cabinet=s.items.find(o=>o.kind==="cabinet");
    assert.equal(M.canRemove(cabinet,false),false);
    assert.equal(M.canRemove(cabinet,true),true);
    assert.equal(M.canRemove({...s.items[0],locked:true},true),false);
    s.items=s.items.filter(o=>o!==cabinet);
    assert.equal(M.wardrobeGap(s,s.items.find(o=>o.kind==="bed")),null);
    assert.equal(M.issues(s).length,0);
    assert.deepEqual(M.missing(s,reference),[cabinet]);
    M.recover(s,reference,cabinet.id);
    assert.deepEqual(s,reference);
    assert.notEqual(s.items.find(o=>o.id===cabinet.id),reference.items.find(o=>o.id===cabinet.id));
  }
});
test("clearing is a single reversible edit that leaves the shell, finishes and comparison intact",()=>{
  for(const base of [guest(),bedroom()]){
    const b=M.book(base),s=structuredClone(base);
    const panel=M.make("partition");M.insert(s,panel);
    s.paint.walls="neutral-white";
    s.items[0].locked=true;
    b.commit(s);
    const before=structuredClone(b.current),empty=structuredClone(before);
    M.emptyRoom(empty);b.commit(empty);
    assert.deepEqual(b.current,{...before,items:before.items.filter(o=>o.kind==="partition"),dressing:false});
    assert.deepEqual(b.reference,base);
    b.undo();assert.deepEqual(b.current,before);
    b.redo();assert.deepEqual(b.current,empty);
    const reloaded=M.book(base,JSON.parse(JSON.stringify(b.data)));
    assert.deepEqual(reloaded.current,empty);
    const restored=structuredClone(reloaded.current);
    M.recover(restored,reloaded.reference);
    assert.equal(restored.dressing,true);
    assert.equal(restored.items.length,base.items.length+1);
    assert.equal(restored.paint.walls,"neutral-white");
    assert.deepEqual(restored.holes,base.holes);
  }
});
test("recovering originals keeps other edits and older proposals still show curtains",()=>{
  const s=bedroom(),reference=structuredClone(s);
  delete s.dressing;M.validate(s);
  assert.equal(s.dressing,true);
  M.emptyRoom(s);
  s.d+=20;
  const chair=M.make("chair");M.insert(s,chair);
  const desk=reference.items.find(o=>o.kind==="desk");
  M.recover(s,reference,desk.id);M.fit(s);
  assert.equal(s.items.length,2);
  assert.equal(s.items.find(o=>o.id===desk.id).y,s.d-28);
  assert.equal(s.dressing,false);
  M.recover(s,reference,desk.id);
  assert.equal(s.items.length,2);
  assert.throws(()=>M.validate({...s,dressing:"yes"}));
});

test("guest mirror and shelf can be removed and recovered independently of the radiator",()=>{
  const ref=guest(),s=structuredClone(ref),bed=s.items.find(o=>o.kind==="bed");
  const piece=kind=>s.items.find(o=>o.kind===kind);
  const mirror=piece("mirror"),shelf=piece("shelf"),radiator=structuredClone(piece("radiator"));
  assert.ok(mirror?.fixed&&shelf.fixed);
  assert.equal(mirror.y,shelf.y);
  assert.deepEqual([mirror.w,mirror.h,mirror.z],[90,91,93.5]);
  assert.deepEqual([shelf.h,shelf.z],[16,73]);
  assert.equal(M.attachedSide(s,mirror),1);
  assert.equal(M.issues(s).length,0);
  s.items=s.items.filter(o=>o!==shelf);
  assert.equal(M.gaps(s,bed).right,58);
  assert.deepEqual(piece("radiator"),radiator);
  assert.equal(piece("mirror"),mirror);
  M.recover(s,ref,shelf.id);s.items=s.items.filter(o=>o!==mirror);
  M.validate(s);
  assert.equal(piece("mirror"),undefined);
  assert.equal(M.gaps(s,bed).right,52);
  M.recover(s,ref,mirror.id);M.fit(s);
  assert.deepEqual(s,ref);
  s.w+=22;M.fit(s);
  assert.equal(piece("mirror").x,mirror.x+22);
  assert(!bedroom().items.some(o=>o.kind==="mirror"));
});
test("old combined shelf proposals split once and never resurrect a removed mirror",()=>{
  const legacy=guest();
  delete legacy.roomId;delete legacy.dressing;
  legacy.items=legacy.items.filter(o=>o.kind!=="mirror");
  const shelf=legacy.items.find(o=>o.kind==="shelf");
  Object.assign(shelf,{h:112,label:"Repisa y espejo"});
  legacy.items[0].x=99;
  const s=M.validate(legacy);
  assert.equal(s.items[0].x,99);
  assert.equal(shelf.label,"Repisa");
  assert.equal(shelf.h,16);
  M.validate(s);
  assert.equal(s.items.filter(o=>o.kind==="mirror").length,1);
  s.items=s.items.filter(o=>o.kind!=="mirror");
  assert(!M.validate(s).items.some(o=>o.kind==="mirror"));
});
