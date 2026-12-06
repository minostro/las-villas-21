"use strict";

// Install each rectified photograph once, on its surveyed plane. All four
// cameras share these meshes and the same foreground depth buffer.
window.PatioPhotos = (() => {
  async function prepare(building, roomId, state) {
    const visible = roomId === "terraza-entrada" && !building.cutaway;
    if (building.patioPhotos) building.patioPhotos.visible = visible;
    if (!visible) return;
    if (building.patioPhotoJob) return building.patioPhotoJob;

    const T = building.T;
    const group = building.patioPhotos = new T.Group();
    building.scene.add(group);
    const room = window.houseRooms.find(r => r.id === roomId);
    building.patioPhotoJob = Promise.all(window.terracePhotoSurfaces.map(async surface => {
      const canvas = await HouseRender.render(room, {image: surface.image}, state, true);
      if (building.disposed) return;
      const paint=state.paint && typeof ExteriorPaint!=="undefined" && ExteriorPaint.rectified[surface.id];
      if(paint){
        const ctx=canvas.getContext("2d");
        ctx.save();
        ctx.globalCompositeOperation="source-atop";
        HouseRender.applyPhotoPaint(ctx,canvas,paint,state.paint);
        ctx.restore();
      }
      const texture = building.own(new T.CanvasTexture(canvas));
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = 4;
      const geometry = building.own(new T.BufferGeometry());
      const vertices = surface.corners.flatMap(([px, height, py]) => {
        const [x, z] = FloorSurvey.position(roomId, [px, py]);
        return [x, height, z];
      });
      geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
      geometry.setAttribute("uv", new T.Float32BufferAttribute([0,0, 1,0, 1,1, 0,1], 2));
      geometry.setIndex([0,1,2, 0,2,3]);
      geometry.computeBoundingBox();
      const material = building.own(new T.MeshBasicMaterial({map: texture, side: T.DoubleSide,
        alphaTest: .40, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2}));
      const mesh = new T.Mesh(geometry, material);
      const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      const alpha = new Uint8Array(canvas.width * canvas.height);
      for (let i=0; i<alpha.length; i++) alpha[i] = pixels[4*i+3];
      mesh.userData = {surface, alpha, width: canvas.width, height: canvas.height};
      group.add(mesh);
    })).then(() => {
      if (building.disposed) return;
      group.updateMatrixWorld(true);
      building.patioOccluders = building.scene.children.filter(mesh => mesh.isMesh &&
        (mesh.userData.roomId || building.streetElevation?.includes(mesh)) && mesh.material.depthWrite);
      for (const mesh of building.patioOccluders) mesh.geometry.computeBoundingBox();
    });
    return building.patioPhotoJob;
  }

  function atCenter(building, eye, direction) {
    const group = building.patioPhotos;
    if (!group?.visible || !building.patioOccluders) return null;
    const ray = new building.T.Raycaster(eye, direction, .028);
    for (const hit of ray.intersectObjects(group.children, false)) {
      const {surface, alpha, width, height} = hit.object.userData;
      const x = Math.min(width-1,Math.max(0,Math.floor(hit.uv.x*width)));
      const y = Math.min(height-1,Math.max(0,Math.floor((1-hit.uv.y)*height)));
      if (alpha[y*width+x] < 102) continue;
      ray.far = Math.max(.028,hit.distance-.004);
      if (ray.intersectObjects(building.patioOccluders.filter(o => o.visible), false).length) return null;
      return {atCenter: true, kind: "surface", surfaceId: surface.id, label: surface.label,
        image: surface.image, original: surface.original, sources: surface.sources};
    }
    return null;
  }

  return {prepare, atCenter};
})();
