// Bundle local image sources by room so a file:// canvas can read and export
// the same source pixels as the HTTP preview. Chrome isolates local files.
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const base=__dirname, root=path.resolve(base,"../../.."), out=path.join(base,"offline");
const context=vm.createContext({window:{houseRooms:[]}});
for(const camera of ["salon","jardin","planta"])vm.runInContext(fs.readFileSync(path.join(base,"../garden-porch/mesa-lateral/bases/camara-"+camera+".js"),"utf8"),context);
for(const f of ["fireplace","ground","bedrooms","upper","service","exterior-paint"])vm.runInContext(fs.readFileSync(path.join(base,"rooms",f+".js"),"utf8"),context);
for(const f of ["plans-data.js","gallery-data.js","floor-model/survey.js","floor-model/patio-gate.js","floor-model/patio-facade.js"])
  vm.runInContext(fs.readFileSync(path.join(base,f),"utf8"),context);
fs.mkdirSync(out,{recursive:true});
const types={".jpg":"image/jpeg",".png":"image/png",".webp":"image/webp"};
function encode(file){return "data:"+types[path.extname(file)]+ ";base64,"+fs.readFileSync(file).toString("base64");}
function save(name,data,extra=""){
  const text="Object.assign(window.houseFiles,"+JSON.stringify(data)+");\n"+extra;
  fs.writeFileSync(path.join(out,name+".js"),text);
}
const materials={};
for(const name of fs.readdirSync(path.join(base,"materials")).sort()){
  const key="materials/"+name;
  materials[key]=encode(path.join(base,key));
}
const pitches=JSON.parse(fs.readFileSync(path.join(base,"../kitchen/selector/formas/repeticiones.json")));
save("materiales",materials,"window.housePitches="+JSON.stringify(pitches)+";\n");
for(const room of context.window.houseRooms){
  const files={};
  for(const {image} of [...(room.panoramaPhotos??[]),...(context.window.FloorSurvey.rooms[room.id]?.cameras??[])])files["../../../"+image]=encode(path.join(root,image));
  if(room.id==="terraza-entrada")for(const surface of context.window.terracePhotoSurfaces){
    for(const src of [surface.image,surface.original])files["../../../"+src]??=encode(path.join(root,src));
  }
  for(const view of room.views){
    const paths=[view.image,view.visitFrame,...Object.values(view.woodImages??{}),...Object.values(view.off??{}).map(v=>v.image),...Object.values(view.overlays??{}).map(v=>v.image)];
    for(const layout of Object.values(view.layouts??{}))paths.push(layout.image,layout.floor.coverage,layout.floor.exterior?.image);
    if(view.visitFrame)paths.push("design/proposals/garden-porch/mesa-lateral/fotografias/pavimento-actual.webp");
    for(const src of paths.filter(Boolean))files["../../../"+src]??=encode(path.join(root,src));
  }
  save(room.id,files);
}
// Keep each extra camera in its own room's offline gallery bundle.
for(const script of ["rooms/gallery-paint-ground.js","rooms/gallery-paint-interior.js","rooms/gallery-paint-exterior.js",
  "rooms/gallery-paint-salon.js","../kitchen/panorama/gallery-paint.js"])
  vm.runInContext(fs.readFileSync(path.join(base,script),"utf8"),context);
for(const [id,angles] of Object.entries(context.window.houseGalleryPaint)){
  const paths=Object.keys(angles).filter(p=>Object.keys(angles[p]).length);
  // A furniture alternative from a different camera still has a paint-only study of the real porch.
  const room=context.window.houseRooms.find(r=>r.id===id);
  for(const view of room?.views??[])if(view.visitFrame && view.paint)paths.push(view.image);
  if(paths.length)save("gallery-"+id,Object.fromEntries([...new Set(paths)].map(p=>["../../../"+p,encode(path.join(root,p))])));
}
console.log("Packed verified local sources for",context.window.houseRooms.length,"rooms.");
