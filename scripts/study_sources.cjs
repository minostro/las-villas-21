"use strict";

// Repository paths only. Keep individual camera records in site/angle-index/catalog.js.
// Room definitions are grouped by source file, which does not always match the storey.
const house = "design/proposals/house";
const kitchen = "design/proposals/kitchen";
const living = "design/proposals/living-room";
const porch = "design/proposals/garden-porch/mesa-lateral";
const ground = [house + "/rooms/ground.js"];
const upper = [house + "/rooms/upper.js"];
const bedrooms = [house + "/rooms/bedrooms.js"];
const studio = ["design/proposals/studio/README.md", "design/proposals/studio/model.js"];
const combined = "design/renders/living-room-and-kitchen";

module.exports = {
  shared: {
    assetSources: ["inventory.csv", "ASSET-SOURCES.md"],
    decisions: ["design/decisions.json", "design/proposals/interiors/guide.js"],
    cameraCatalog: ["site/angle-index/catalog.js", "site/photos/visit-2026-12-10/manifest.json"],
    dimensionedPlansAboveGround: ["plans/dimensioned-floor-plans.pdf", "plans/dimensioned-floor-plans.jpg"],
    inspectionAndAppraisal: ["site/survey/building-survey.pdf", "site/appraisal/photo-and-location-annex.pdf"],
    photoArchives: ["site/photos/building-survey", "site/photos/appraisal"],
    videoContactSheet: ["site/contact-sheets/indice-videos.jpg"],
    currentDossier: ["design/dossiers/villa-21-current.pdf"],
    dossierImagesByPage: ["design/dossier-images/current"],
    earlierDossiers: ["design/dossiers/archive"],
    modelAndScale: [house + "/README.md", house + "/plans-data.js", house + "/floor-model/survey.js"],
    roomBoundsAndCameras: [house + "/room-guide.js", house + "/gallery-data.js"],
    furniture: ["design/proposals/furniture/README.md", "design/proposals/furniture/catalog.js"],
    terraFormatsAndPicker: [kitchen + "/selector/formas.js", kitchen + "/selector/terra.js"],
    terraSamples: ["materials/terra", kitchen + "/selector/muestras/fisicas/index.html"],
    paintPalette: [kitchen + "/selector/paint.js"],
    supplierCatalogues: ["materials/catalogues"],
    finishStudies: ["design/finish-boards", "design/studies/pdfs", "design/working-sources/pdfs"],
    renderContactSheets: ["design/previews"],
    // The numbered sheets combine multiple bedrooms and do not label them individually.
    bedroomRenders: ["design/renders/bedrooms"],
  },
  rooms: {
    "terraza-entrada": {
      roomDefinition: ground,
      renders: ["design/renders/entrance-terrace"],
      studies: ["design/studies/terraza-pares", "design/dossiers/terrace-seven-pages.pdf"],
      reconstruction: ["scripts/recover_patio_survey.py", "scripts/build_patio_facade.py", "scripts/build_patio_gate.py"],
    },
    vestibulo: {roomDefinition: ground},
    cocina: {
      backsplashSamples: [kitchen + "/selector/muestras/w3s.webp", kitchen + "/selector/muestras/zellige-1122.webp"],
      gallery: [kitchen + "/panorama/gallery.js"],
      roomNotes: [kitchen + "/panorama/README.md", kitchen + "/selector/README.md"],
      selectedCabinetReference: [kitchen + "/cabinet-finishes/README.md", kitchen + "/window-treatments/estor-lino-crudo.png"],
      studies: [kitchen + "/terra-pared-y-suelo/README.md", kitchen + "/wall-tiles/README.md"],
      viewers: [kitchen + "/selector/index.html", kitchen + "/panorama/escala.html"],
      proposedPlan: [kitchen + "/panorama/planta-sin-mesa.jpg"],
      reconstruction: [kitchen + "/panorama/scene.py"],
      renders: ["design/renders/kitchen", combined],
    },
    salon: {
      poufRemoval: [living + "/images/prompts.json", living + "/images/sin-pufs", living + "/study_masks.py"],
      gallery: [living + "/views.js"],
      roomDefinition: ground,
      roomNotes: [living + "/README.md", living + "/rincon/source/README.md"],
      fireplaceAndMeasuredTvBay: [house + "/rooms/fireplace.js"],
      proposedPlan: [living + "/panorama/salon-medidas.jpg"],
      viewers: [living + "/angulos.html", living + "/escala.html", living + "/rincon/index.html"],
      contactSheet: ["site/contact-sheets/Villa_21_fotos_originales_del_salon.jpg"],
      reconstruction: [living + "/panorama/scene.py", living + "/rincon/source/corner.py"],
      renders: ["design/renders/living-room", combined],
      earlierStudies: ["design/living-room-layouts", "design/studies/salon-panal", "design/working-sources/salon-panal"],
    },
    porche: {
      roomDefinition: ground,
      viewers: [porch + "/index.html"],
      sixSeatProposal: [porch + "/fotografias/seis-plazas.webp", porch + "/terra/lateral-planta.jpg"],
      photoReferences: [porch + "/referencias.json", porch + "/fotografias/referencias.json"],
      contactSheet: ["site/contact-sheets/Villa_21_terraza_interior_fotogramas.jpg"],
      reconstruction: [living + "/panorama/scene.py", porch + "/bases", porch + "/exportar.cjs"],
      renders: ["design/renders/garden-porch"],
      studies: ["design/studies/terraza-interior-material"],
    },
    aseo: {roomDefinition: upper},
    escalera: {
      roomDefinition: upper,
      renders: ["design/renders/stairs"],
      studies: ["design/studies/escalera", house + "/media/upper/escalera-madera"],
    },
    pasillo: {
      roomDefinition: upper,
      renders: ["design/renders/landing"],
      studies: ["design/studies/pasillo-video"],
    },
    principal: {
      roomDefinition: bedrooms,
      studies: ["design/studies/dormitorio-matrimonial", "design/studies/pasillo-video/todos/principal-decoracion.jpg"],
    },
    vestidor: {roomDefinition: bedrooms},
    "bano-suite": {roomDefinition: upper},
    "terraza-dormitorios": {roomDefinition: ground},
    infantil: {roomDefinition: bedrooms, studies: ["design/studies/pasillo-video/todos/infantil-decoracion.jpg"]},
    invitados: {roomDefinition: bedrooms, studio, studies: ["design/studies/pasillo-video/todos/invitados-decoracion.jpg"]},
    flexible: {roomDefinition: bedrooms, studio, studies: ["design/studies/pasillo-video/todos/flexible-decoracion.jpg"]},
    "bano-familiar": {roomDefinition: upper},
    buhardilla: {
      roomDefinition: upper,
      renders: ["design/renders/attic"],
      studies: ["design/studies/pdfs/buhardilla"],
    },
    "terraza-buhardilla": {roomDefinition: ground},
    trastero: {roomDefinition: [house + "/rooms/service.js"], schematicStudies: [house + "/media/service"]},
  },
};
