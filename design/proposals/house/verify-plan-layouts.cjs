const assert = require("node:assert/strict");
const test = require("node:test");

global.window = {};
require("./plans-data.js");
const plans = window.housePlanData;

test("the documented patio doors sit on separate façade faces", () => {
  const patio = plans["terraza-entrada"];
  const doors = [...(patio.doors ?? [])].sort((a, b) => a[0][0] - b[0][0]);
  assert.equal(doors.length, 2, "front door and kitchen door");
  const [front, kitchen] = doors;
  assert.ok(front[0][1] > kitchen[0][1], "the main entrance projects toward the gate");
  for (const [hinge, closed] of doors) {
    assert.ok(patio.outline.some(([x, y], i) => {
      const [nextX, nextY] = patio.outline[(i + 1) % patio.outline.length];
      return y === hinge[1] && nextY === y && closed[1] === y &&
        Math.min(x, nextX) <= hinge[0] && Math.max(x, nextX) >= closed[0];
    }), "each door opens through a drawn façade face");
  }
});

test("the hall kitchen door opens from the upper jamb at its physical leaf length", () => {
  const hall = plans.vestibulo;
  const door = hall.doors.find(([hinge, closed]) => hinge[0] === 292 && Math.max(hinge[1], closed[1]) === 510);
  assert.ok(door);
  const [hinge, closed, opened] = door;
  assert.ok(hinge[1] < closed[1]);
  assert.equal(opened[1], hinge[1]);
  assert.ok(opened[0] > hinge[0]);
  const radius = ([x, y]) => Math.hypot((x - hinge[0]) * hall.sx, (y - hinge[1]) * hall.sy);
  assert.ok(Math.abs(radius(opened) - radius(closed)) < 0.01);
});

test("both glazed leaves meet in the middle and open into the living room", () => {
  const leaves = plans.vestibulo.doors.filter(([hinge]) => hinge[1] === 435)
    .sort((a, b) => a[0][0] - b[0][0]);
  assert.equal(leaves.length, 2);
  assert.deepEqual(leaves[0][1], leaves[1][1]);
  for (const [hinge, , opened] of leaves) {
    assert.equal(opened[0], hinge[0]);
    assert.ok(opened[1] < hinge[1]);
  }
});

test("guest-room passage is limited by the fixed shelf and radiator at the bed feet", () => {
  const guest = plans.invitados;
  const bed = guest.things.find(o => o.kind === "bed");
  const shelf = guest.things.find(o => o.kind === "shelf");
  const radiator = guest.things.find(o => o.kind === "radiator");
  const runner = guest.things.find(o => o.kind === "rug");
  assert.ok(shelf && radiator, "show both documented projections");
  const wallX = Math.max(...guest.outline.map(p => p[0])) * guest.sx;
  for (const piece of [radiator, shelf]) {
    assert.ok(Math.abs(piece.x * guest.sx + piece.w / 2 - wallX) < 0.01, "mounted on the wall across from the beds");
  }
  const floorWidth = wallX - (bed.x * guest.sx + bed.d / 2);
  assert.ok(floorWidth > runner.w);
  assert.ok(floorWidth - shelf.w < runner.w, "clear width at shelf height differs from the floor width");
});

test("the WC photo finish continues onto the return behind the toilet", () => {
  const wc = plans.aseo;
  const right = Math.max(...wc.outline.map(p => p[0]));
  assert.ok(wc.wall.some(([a, b]) => Math.abs(a[0]-right) <= 2 && a[0] === b[0] && Math.abs(a[1]-b[1]) > 25));
});

test("the suite radiator and its tiled wall sit to the left when entering", () => {
  const suite = plans["bano-suite"];
  const right = Math.max(...suite.outline.map(p => p[0]));
  const radiator = suite.things.find(o => o.kind === "radiator");
  assert.ok(radiator);
  assert.ok(Math.abs((right - radiator.x) * suite.sx - radiator.w / 2) < 0.01);
  assert.ok(suite.wall.some(([a, b]) => Math.abs(a[0]-right) <= 2 && a[0] === b[0] &&
    Math.min(a[1], b[1]) < radiator.y && Math.max(a[1], b[1]) > radiator.y));
});

test("the suite bidet taps back onto the entry partition beside the radiator wall", () => {
  const suite=plans["bano-suite"],bidet=suite.things.find(o=>o.kind==="bidet");
  const radiator=suite.things.find(o=>o.kind==="radiator");
  assert.ok(bidet,"IMG_2968 at 00:53 shows the bidet");
  const entryY=suite.doors[0][0][1], rightWall=Math.max(...suite.outline.map(p=>p[0]));
  assert.equal(bidet.rotation??0,0,"tap side points to the dressing-room partition");
  assert.ok(Math.abs((bidet.y-entryY)*suite.sy-bidet.d/2)<2,"back flush with entry partition");
  assert.ok((rightWall-bidet.x)*suite.sx<45,"in the entry corner alongside the radiator wall");
  assert.ok(bidet.x>Math.max(...suite.doors[0].map(p=>p[0])),"outside the open door's sweep");
  assert.ok((radiator.y-bidet.y)*suite.sy>bidet.d/2,"radiator lies beyond the bowl on the adjoining wall");
});

require("./rooms/fireplace.js");
require("./floor-model/survey.js");
const survey=window.FloorSurvey;
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<.001,actual+" vs "+expected);
const distance=(room,a,b)=>{
  const p=survey.position(room,a),q=survey.position(room,b);
  return Math.hypot(p[0]-q[0],p[1]-q[1]);
};

test("connected rooms use one metric frame per floor and retain the printed spans",()=>{
  for(const [a,b] of [["cocina","porche"],["vestidor","invitados"],["buhardilla","terraza-buhardilla"]]){
    for(const p of [[600,201],[620,534],[645,697]])assert.deepEqual(survey.position(a,p),survey.position(b,p));
  }
  close(distance("salon",[197,207],[418,207]),6.05);
  close(distance("salon",[197,207],[197,435]),7);
  close(distance("cocina",[299,435],[299,612]),5.30);
  close(distance("terraza-entrada",[299,612],[299,705]),3.10);
  close(distance("invitados",[557,612],[557,713]),3.40);
  close(distance("terraza-buhardilla",[916,210],[916,325]),3.15);
  close(distance("buhardilla",[916,325],[916,711]),12.25);
  assert.equal(survey.rooms["terraza-entrada"].model,plans["terraza-entrada"],"one courtyard outline for both plans");
});

test("kitchen sink, drainer and dishwasher retain the documented corner handedness",()=>{
  const units=survey.rooms.cocina.model.things, pick=kind=>units.find(o=>o.kind===kind);
  const p=o=>survey.position("cocina",[o.x,o.y]);
  const [sinkX,sinkZ]=p(pick("sink")), [drainX,drainZ]=p(pick("drainer"));
  const [hobX,hobZ]=p(pick("hob")), [machineX,machineZ]=p(pick("dishwasher"));
  assert.ok(Math.abs(sinkX-hobX)<.04 && sinkZ>hobZ,"bowl sits on the hob run");
  assert.ok(drainZ>sinkZ && Math.abs(machineZ-drainZ)<.04,"drainer follows the under-window run");
  assert.ok(machineX<drainX && drainX<sinkX,"drainer points from bowl towards dishwasher");
  const counter=units.find(o=>o.cutout),[cx,cz]=p(counter);
  close(cx+counter.cutout.x/100,sinkX);close(cz+counter.cutout.z/100,sinkZ);
  assert.ok(!units.some(o=>o.kind==="chair"||o.kind==="dining-table"),"approved breakfast ledge and chairs removed");
});

test("each room has distinct positions, identifiable source images and unobstructed camera centres",()=>{
  const fs=require("node:fs"),path=require("node:path"),root=path.resolve(__dirname,"../../..");
  function inside([x,z],outline){
    let inward=false;
    for(let i=0,j=outline.length-1;i<outline.length;j=i++){
      const [x0,z0]=outline[j],[x1,z1]=outline[i];
      if((z0>z)!==(z1>z)&&x<(x1-x0)*(z-z0)/(z1-z0)+x0)inward=!inward;
    }
    return inward;
  }
  const overhead=new Set(["rug","art","mirror","shelf","fan","curtain","mini-split","hood","upper","vitrine"]);
  for(const [id,room] of Object.entries(survey.rooms)){
    assert.ok(new Set(room.cameras.map(c=>c.at.join(","))).size>=2,id+" has distinct camera stations");
    for(const c of room.cameras){
      const owner=c.positionRoom??id,model=survey.rooms[owner].model;
      const at=survey.position(owner,c.at),toward=survey.position(owner,c.to);
      const label=id+" / "+c.name;
      assert.ok(inside(at,model.outline.map(p=>survey.position(owner,p))),label+" lies within its recorded space");
      assert.ok(Math.hypot(at[0]-toward[0],at[1]-toward[1])>.10,label+" has a horizontal sightline");
      assert.ok(c.source&&fs.existsSync(path.join(root,c.image)),label+" identifies a real local source");
      if(c.reconstructed)assert.ok(c.note,label+" explains the reverse source");
      for(const o of model.things){
        if(overhead.has(o.kind)||o.base>=100)continue;
        if(id==="salon" && c.id==="cine-sofa" && o.kind==="sofa"){
          assert.deepEqual(c.at,[o.x,o.y]);
          assert.equal(c.eye,1.12,"seated eye height, above the cushions");
          continue;
        }
        const [cx,cz]=survey.position(owner,[o.x,o.y]),a=(o.rotation??0)*Math.PI/180;
        const dx=(at[0]-cx)*100,dz=(at[1]-cz)*100;
        const localX=dx*Math.cos(a)+dz*Math.sin(a),localZ=-dx*Math.sin(a)+dz*Math.cos(a);
        assert.ok(Math.abs(localX)>=o.w/2||Math.abs(localZ)>=o.d/2,label+" inside "+o.label);
      }
    }
  }
});

test("dressing-room tile bands stay on the wardrobe return and the bathroom door pier",()=>{
  const plan=plans.vestidor, [wardrobeEnd,doorPier]=plan.wall;
  for(const band of plan.wall){
    assert.ok(plan.outline.some(([x,z],i)=>{
      const [x2,z2]=plan.outline[(i+1)%plan.outline.length];
      return band.every(([px,pz])=> Math.abs((x2-x)*(pz-z)-(z2-z)*(px-x))<.001 &&
        px>=Math.min(x,x2)&&px<=Math.max(x,x2)&&pz>=Math.min(z,z2)&&pz<=Math.max(z,z2));
    }),"the applied band lies on the drawn wall face");
  }
  assert.equal(wardrobeEnd[0][0],wardrobeEnd[1][0]);
  assert.ok(Math.abs(distance("vestidor",...wardrobeEnd)-.46)<.015,"46 cm exposed side beside the walk-through");
  assert.equal(doorPier[0][1],doorPier[1][1]);
  assert.ok(doorPier[1][0]<plan.doors[1][0][0],"keep the finish off the wood door jamb");
  assert.ok(Math.abs(distance("vestidor",...doorPier)-.24)<.012,"24 cm between doorways");
  assert.deepEqual(plans.vestidor.gaps,plans.principal.gaps,"uninterrupted walk-through between bedroom and dressing room");
});

test("the visit places the attic sofa opposite the TV and the desk alongside the stair rail",()=>{
  const plan=plans.buhardilla,items=plan.things;
  const find=kind=>items.find(i=>i.kind===kind);
  const sofa=find("sofa"),tv=find("cabinet"),desk=find("desk");
  assert.equal(sofa.rotation,-90);
  assert.ok(find("console").x<sofa.x && sofa.x<find("coffee-table").x && find("coffee-table").x<tv.x);
  assert.ok(Math.abs(tv.y-sofa.y)*plan.sy<10);
  const seats=items.filter(i=>i.kind==="recliner");
  assert.equal(seats.length,2);
  assert.ok(seats.every(i=>i.rotation===180 && i.y>sofa.y && i.x<tv.x));
  assert.equal(desk.rotation,90);
  const rail=items.find(i=>i.kind==="rail" && i.d>i.w);
  assert.ok(desk.w>desk.d && desk.x>rail.x && desk.y>rail.y);
  const nearEdge=desk.x-desk.d/2/plan.sx;
  assert.ok(desk.x+desk.d/2/plan.sx<=1007);
  for(const pillar of survey.rooms.buhardilla.columns){
    assert.ok(pillar.at[0]+pillar.size[0]*50/plan.sx<nearEdge,"the worktop clears the pillars");
  }
  for(const piece of items)assert.ok(survey.rooms.buhardilla.model.things.includes(piece));
});

test("the patio sink returns along the side wall between the kitchen and the planter",()=>{
  const plan=plans["terraza-entrada"];
  const sink=plan.things.find(i=>i.kind==="utility-sink");
  assert.equal(sink.rotation,90);
  assert.ok(Math.abs((417-sink.x)*plan.sx-sink.d/2)<2);
  assert.ok((sink.y-plan.windows[0][0][1])*plan.sy>=sink.w/2);
  const planter=plan.things.find(i=>i.kind==="planter");
  assert.ok((planter.y-sink.y)*plan.sy>(planter.d+sink.w)/2);
});

test("all December photos have a recorded direction and each room has one cover",()=>{
  const fs=require("node:fs"), vm=require("node:vm"), path=require("node:path");
  const catalog=vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../../../site/angle-index/catalog.js"),"utf8")+";visitCatalog");
  require("./gallery-data.js");
  let n=0, rooms=0;
  for(const room of catalog.rooms){
    const photos=room.angles.filter(a=>a.archiveImage?.endsWith(".jpg"));
    if(!photos.length)continue;
    rooms++;
    assert.equal(photos.filter(a=>a.visitCover).length,1,room.id);
    for(const photo of photos){
      const guide=window.houseCameraGuide[room.id]?.[path.basename(photo.image)];
      if(["salon","cocina"].includes(room.id))assert.equal(photo.detailPin?.length,3,photo.name);
      else {
        assert.equal(guide?.points.length,4,photo.name);
        const [x,y,tx,ty]=guide.points;
        assert.ok(Math.hypot(x-tx,y-ty)>0,photo.name);
      }
      n++;
    }
    const cameras=survey.rooms[room.id].cameras.filter(c=>c.id?.startsWith("visita-"));
    assert.equal(cameras.length,new Set(cameras.map(c=>c.id)).size);
    for(const c of cameras){
      const source=photos.find(a=>a.image===c.image);
      assert.ok(source,c.name);
      if(!["salon","cocina"].includes(room.id)){
        assert.equal(source.proposal,"design/proposals/house/index.html?vista="+c.id+"#"+room.id);
      }
    }
  }
  assert.equal(rooms,10);assert.equal(n,74);
});

test("porch layouts retain their correct table, orientations and seats",()=>{
  const model=survey.rooms.porche.model;
  const pieces=(layout,comedor)=>window.housePlanItems(model,{layout,toggles:{comedor}});
  for(const layout of ["actual","lateral","madera"]){
    assert.deepEqual(pieces(layout,false).map(t=>t.kind),["fan"],"clearing furniture preserves the ceiling fan");
    const visible=pieces(layout,true),table=visible.find(t=>t.kind==="dining-table");
    const chairs=visible.filter(t=>t.kind==="chair");
    assert.equal(chairs.length,layout==="madera"?4:6);
    assert.equal(visible.length,chairs.length+2);
    assert.equal(table.rotation,layout==="lateral"?-90:0);
    assert.deepEqual([table.w,table.d],[170,85]);
    const counts=[0,0,0,0];
    for(const chair of chairs)counts[((chair.rotation-table.rotation+360)%360)/90]++;
    assert.deepEqual(counts,layout==="madera"?[2,0,2,0]:[2,1,2,1]);
  }
});

test("the cabinet and projection face the projector beside the sofa in both layouts",()=>{
  const model=survey.rooms.salon.model;
  const {width,height}=model.tvBay;
  assert.deepEqual([width,height],[212,152]);
  const z=point=>survey.position("salon",point)[1]*100;
  const porch=z(model.outline[0]);
  for(const pufs of [true,false]){
    const items=window.housePlanItems(model,{toggles:{pufs}});
    const mantel=items.find(i=>i.kind==="fireplace");
    const shelf=items.find(i=>i.kind==="media-cabinet");
    const sofa=items.find(i=>i.kind==="sofa"), projector=items.find(i=>i.kind==="projector");
    const picture=items.find(i=>i.kind==="projection");
    assert(!items.some(i=>["armchair","bookcase","tv"].includes(i.kind)));
    assert.deepEqual([shelf.w,shelf.d,shelf.h],[180,36,38]);
    assert.equal(picture.y,shelf.y);
    const clearance=z([sofa.x,sofa.y])-sofa.w/2-z([projector.x,projector.y])-projector.w/2;
    assert.ok(Math.abs(clearance-3)<.01,"stand clears the porch-side sofa arm");
    const x=p=>survey.position("salon",p)[0]*100;
    const distance=x([projector.x,projector.y])-12.5-x(model.outline[0]);
    assert.ok(Math.abs(distance-460)<.01,"lens distance to the projection wall");
    const edge=z([mantel.x,mantel.y])-mantel.w/2;
    assert.equal(mantel.rotation,-90);
    assert.equal(mantel.w,172);
    assert.ok(Math.abs(edge-porch-width)<1,"clear span matches the survey within a centimetre");
    const centre=z([shelf.x,shelf.y]);
    assert.ok(centre+shelf.w/2<=edge && centre-shelf.w/2>=edge-width);
  }
});

test("the resized oak cabinet stays centred with a fixed back and leaves the source plan intact",()=>{
  const model=survey.rooms.salon.model;
  const shelf=cinema=>window.housePlanItems(model,{cinema,toggles:{pufs:false}}).find(i=>i.kind==="media-cabinet");
  const base=shelf();
  const x=p=>survey.position("salon",p)[0]*100;
  for(const [width,depth,height] of [[80,20,20],[121,63,66],[212,65,80]]){
    const item=shelf({width,depth,height});
    assert.deepEqual([item.w,item.d,item.h],[width,depth,height]);
    assert.equal(item.y,base.y);
    assert.ok(Math.abs(x([item.x,item.y])-depth/2-x(model.outline[0])-3.2)<.01);
  }
  assert.deepEqual(shelf({width:213,depth:-1,height:null}),base);
  assert.deepEqual([shelf().w,shelf().d,shelf().h],[180,36,38]);
  assert.equal(shelf({height:52}).h,52);
  const {cinema,centre,limits}=window.salonFireplace;
  for(const cam of Object.values(cinema.cameras)){
    const front=cam.distance-cinema.cabinet.setback-limits.depth[1];
    const halfSpan=cam.span/2*front/cam.distance;
    assert.ok(Math.abs(centre-cam.centreY)+limits.width[1]/2<halfSpan,"full width fits the frame");
    assert.ok(cam.eye<halfSpan*9/16,"base stays in frame at maximum depth");
  }
});

test("hiding living-room poufs leaves the table and four chairs in place",()=>{
  const model=survey.rooms.salon.model;
  const visible=pufs=>window.housePlanItems(model,{toggles:{pufs}});
  assert.equal(visible(true).filter(t=>t.kind==="pouf").length,2);
  assert.deepEqual(visible(false),visible(true).filter(t=>t.kind!=="pouf"));
  assert.equal(visible(false).filter(t=>t.kind==="chair").length,4);
});

test("the children's shelving rests on the desktop and the cellar rack clears the bench",()=>{
  const model=plans.infantil,desk=model.things.find(t=>t.kind==="desk");
  const shelves=model.things.filter(t=>t.baseHeight);
  assert.equal(shelves.length,2);
  for(const shelf of shelves){
    assert.equal(shelf.baseHeight,desk.h);
    assert.ok(Math.abs(shelf.x-desk.x)*model.sx+shelf.w/2<=desk.w/2);
    assert.ok(Math.abs(shelf.y-desk.y)*model.sy+shelf.d/2<=desk.d/2);
  }
  const rack=plans.trastero.things.find(t=>t.kind==="cabinet");
  const bench=plans.trastero.things.find(t=>t.kind==="desk");
  assert.ok((bench.x-rack.x)*plans.trastero.sx>=(rack.w+bench.w)/2);
});
