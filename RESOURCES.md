# Villa 21 room resources

**Start with a room ID.** The same ID joins the site tour, camera evidence, model, furniture, design guide and earlier studies. The links in [the repository map](scripts/study_sources.cjs) point to the original files. Open [the design decisions](design/decisions.json) before using a render or an old dossier page as a brief.

## Find a room

Run from the repository root with Node.js. No package installation or running server is needed.

```sh
node scripts/resources.cjs                 # rooms, shared files, videos, TERRA formats, unassigned photos
node scripts/resources.cjs porche          # one room, with original paths and references
node scripts/resources.cjs --all           # complete JSON for cross-room queries
```

On the built site, follow **Fichas por estancia** from the home page or photo index. The entry points are `/resources/index.html` and `/resources/index.json`. Each room has a static page and JSON, for example `/resources/porche.html` and `/resources/porche.json`. Use the paths in the JSON relative to the site origin. The repository command uses paths relative to the checkout and adds archival material. Browser-only edits and unsaved variants are outside both indexes.

| Space | ID | Where to look first |
| --- | --- | --- |
| Entrance courtyard | `terraza-entrada` | [Patio calibration](scripts/recover_patio_survey.py) and IMG_2958. Exterior depth is estimated. |
| Entrance hall | `vestibulo` | [Ground floor](design/proposals/house/rooms/ground.js) and dossier p. 9. The proposed floor extension still needs approval. |
| Kitchen | `cocina` | [Corner sink and measured spans](design/proposals/kitchen/panorama/README.md) and [cabinet reference](design/proposals/kitchen/cabinet-finishes/README.md). |
| Living and dining room | `salon` | [TV opening](design/proposals/living-room/README.md), [radiator alternatives](design/proposals/living-room/rincon/source/README.md) and furniture groups SL and DN. |
| Garden porch | `porche` | [Inspection image 115](site/photos/building-survey/page-23-image115.jpg) and [six-seat plan](design/proposals/garden-porch/mesa-lateral/terra/lateral-planta.jpg). |
| Downstairs WC | `aseo` | IMG_2963 and [upper.js](design/proposals/house/rooms/upper.js), despite the room being downstairs. |
| Stairs | `escalera` | [Wood comparisons](design/proposals/house/media/upper/escalera-madera/) and dossier p. 64. |
| Bedroom landing | `pasillo` | [Landing studies](design/studies/pasillo-video/) and furniture group LD, shared with the stairs. |
| Primary bedroom | `principal` | [Walkthrough frames](site/video-stills/primary-bedroom/) and dossier pp. 4 and 58. |
| Dressing room | `vestidor` | IMG_2968 and [bedroom model](design/proposals/house/rooms/bedrooms.js). |
| En suite | `bano-suite` | IMG_2968 at 00:50–00:59 for the bidet wall and radiator. |
| Bedroom terrace | `terraza-dormitorios` | [Terrace definitions](design/proposals/house/rooms/ground.js) and dossier p. 13. |
| Child’s bedroom | `infantil` | [Visit photo 21](site/photos/visit-2026-12-10/2026-12-10%2013.46.42.jpg) for the window and desk. |
| Guest bedroom | `invitados` | [Bedroom studio](design/proposals/studio/README.md) and the foldaway-bed alternative. |
| Bedroom 2 | `flexible` | [Second studio room](design/proposals/studio/index.html?room=flexible) and dossier pp. 7 and 61. |
| Family bathroom | `bano-familiar` | IMG_2968 at 03:44–04:05 and visit photos 14–19. |
| Attic and study | `buhardilla` | [Archived frames](site/video-stills/attic/), the visit photos and furniture groups AT and AW. |
| Roof terrace | `terraza-buhardilla` | [Terrace definitions](design/proposals/house/rooms/ground.js) and appraisal p. 28. |
| Basement store | `trastero` | [Schematic only](design/proposals/house/rooms/service.js). The reverse view is inferred. |

## Check the evidence

1. **Read the scope of each decision.** `selected` is a design choice, `confirmed` records an owner-confirmed constraint, `proposal` is an alternative and `open` needs a decision. An empty list gives no approval. The [interiors guide](design/proposals/interiors/index.html) and the room notes give the context.
2. **Establish scale.** Use the written spans on the [dimensioned sheet](plans/dimensioned-floor-plans.pdf) and read `plan.note` and `plan.survey`. For complete geometry, use `FloorSurvey.rooms[id].model` in the [floor survey](design/proposals/house/floor-model/survey.js). It also covers the kitchen and living room, which define their own geometry. The basement has no dimensioned sheet.
3. **Find a matching photo.** In `views`, open `image` and, if present, `original`. Check `kind`, the sightline, `video` and `seconds`. A chapter belongs to one room, but a doorway frame may cover two. A dossier image can combine a source and a proposal. Keep the camera position fixed when comparing options.
4. **Check camera coordinates.** `approximateSightline` gives camera x, y and target x, y. The model cameras use `at` and `to` in the 1350 × 983 drawing system except for the local basement schematic. Kitchen and living-room `detailPin` values use x, y and clockwise degrees on the 1852 × 1348 image. Missing coordinates are unknown. A reconstructed camera can cite a photo of the same space from another direction.
5. **Check fit and finishes.** `furniture` includes source photos, suggested dimensions, commercial examples and checks to make on site. Deduplicate by item ID across rooms. AT05 and AT06 are alternatives. Validate tile shape, size and colour against `formats` in the index and the [physical samples](design/proposals/kitchen/selector/muestras/fisicas/index.html).

For example, the porch view ending in `page-23-image115.jpg` links the [inspection photo](site/photos/building-survey/page-23-image115.jpg), [edited photo](design/proposals/garden-porch/mesa-lateral/fotografias/seis-plazas.webp) and [furnished plan](design/proposals/garden-porch/mesa-lateral/terra/lateral-planta.jpg). Check the chair clearance against that plan. The photograph alone cannot establish fit.

## Maintain the index

- Add new angles, chapters and exact proposal URLs to [the camera catalog](site/angle-index/catalog.js). Put directions in [the camera guide](design/proposals/house/gallery-data.js) or the dedicated room viewer. Keep unresolved locations out of room lists.
- Add room-specific archive folders and source scripts to [the repository map](scripts/study_sources.cjs). Record owner decisions with a supporting page in [decisions.json](design/decisions.json). Follow [the house rules](AGENTS.md) when producing a new study.
- Stage new media first. Run `python3 scripts/check_inventory.py` with Git LFS files present. Review each reported change before using `--update` to refresh sizes and checksums and add missing media. The check flags blank sources and automatically added placeholders until you document the source and rerun it. Use an original path, a supplier URL or a description of the supplied material. Record transformations in `additional_sources`. See [the source notes](ASSET-SOURCES.md) for examples.
- Run the checks below from a checkout with Node.js, Python 3 and the eight Git LFS videos. The site builder requires an empty output directory. Edit the source catalogs and rebuild to update the site.

```sh
out=$(mktemp -d)
python3 scripts/build_pages.py "$out"
node scripts/verify_resources.cjs "$out"
python3 scripts/check_inventory.py
```

[Audit findings and coverage](site/room-tour/RESOURCE-AUDIT.md)
