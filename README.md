# Villa 21 · Rocafort

This repository holds the site records, floor plans, finish samples and design studies for the house. The [asset inventory](inventory.csv) records file sizes, SHA-256 checksums and known sources.

**Find everything for one room** in the [room resource guide](RESOURCES.md). Run `node scripts/resources.cjs salon` for the living room or `node scripts/resources.cjs` to list the rooms. Start with the [owner decisions and open questions](design/decisions.json). The site build also creates a **Fichas por estancia** directory and `/resources/index.json` for access without JavaScript. See the [resource audit](site/room-tour/RESOURCE-AUDIT.md) for coverage and gaps.

The [live Villa 21 site](https://villas-21.minostro.com/) updates after each push to `main`. The [publishing workflow](.github/workflows/pages.yml) packages the website and its linked media, then deploys it to GitHub Pages.

## Start here

| To see | Open |
| --- | --- |
| Read the interior design audit | [Guía de interiorismo](design/proposals/interiors/index.html) · [English guide](design/proposals/interiors/index.html?lang=en) · [Illustrated audit, 20 pages](design/proposals/interiors/villa-21-audit.pdf) |
| Browse the furniture inventory | [Muebles por estancia](design/proposals/furniture/index.html) · [English](design/proposals/furniture/index.html?lang=en) · [Workshop records and sources](design/proposals/furniture/README.md) |
| Design a bedroom | [Guest bedroom](design/proposals/studio/index.html) · [Bedroom 2](design/proposals/studio/index.html?room=flexible) · [Controls, measurements and camera sources](design/proposals/studio/README.md) |
| Open the connected 3D models | [Bedroom floor](design/proposals/house/index.html?modelo=planta#invitados) · [Ground floor](design/proposals/house/index.html?modelo=planta#vestibulo) · [Attic and roof terrace](design/proposals/house/index.html?modelo=planta#buhardilla) · [Basement storage room](design/proposals/house/index.html?modelo=planta#trastero) |
| The dimensioned ground floor, bedroom floor and attic | [Floor plans](plans/dimensioned-floor-plans.pdf) · [image](plans/dimensioned-floor-plans.jpg) |
| The latest 65-page design dossier | [Current dossier](design/dossiers/villa-21-current.pdf) |
| The house as photographed | [Building survey](site/survey/building-survey.pdf) · [survey and appraisal photos](site/photos/) · [captioned appraisal and location sheets](site/appraisal/photo-and-location-annex.pdf) |
| The 10 December 2026 visit | [78 original photos and measurement screenshots, by room](site/photos/visit-2026-12-10/README.md) · [File manifest](site/photos/visit-2026-12-10/manifest.json) |
| What the camera shows in each room | [Visual index by room](site/angle-index/index.html) · [Named sections of all eight walkthroughs](site/angle-index/index.html#videos) · [Original MP4s](site/walkthroughs/) |
| The tile choices | [Finish boards](design/finish-boards/) · [TERRA samples and shapes](materials/terra/) · [TERRA shape and color selector](materials/terra/TA003-15x15-1A-configurator.png) · [supplier catalogues](materials/catalogues/) |
| The selected kitchen cabinetry | [Base image](design/proposals/kitchen/window-treatments/estor-lino-crudo.png) · [Cabinet details and earlier proposals](design/proposals/kitchen/cabinet-finishes/README.md) |
| Explore the rest of Villa 21 | [Room and terrace selector](design/proposals/house/index.html) · [Coverage, sources and scale](design/proposals/house/README.md) |
| Try kitchen finishes on the house | [Interactive kitchen selector](design/proposals/kitchen/selector/index.html) · [Materials and preview details](design/proposals/kitchen/selector/README.md) |
| Walk through the kitchen layout | [Kitchen in 360° with the table and chairs removed](design/proposals/kitchen/panorama/index.html) · [Floor plan, opposing views and original site photos](design/proposals/kitchen/panorama/index.html#medidas) |
| Kitchen wall, floor and cabinet colors | [Checkerboard floor with sand or red clay walls, earlier TERRA pairings and cabinet colors](design/proposals/kitchen/terra-pared-y-suelo/README.md) |
| Earlier kitchen wall tile studies | [Three visual studies with unverified materials](design/proposals/kitchen/wall-tiles/README.md) |
| The living-room layout studies | [Full-room proposal and TERRA finishes](design/proposals/living-room/index.html) · [Original walkthrough angles](design/proposals/living-room/angulos.html) · [Earlier layout studies](design/living-room-layouts/) |

## Designing the next room

Use an edit of a real site photo to judge how the design looks. Keep the original one click away. Use a furnished plan scaled to the blueprint to judge whether the room works in daily use. The porch study shows the same six-seat arrangement from the side and in plan, including how far the chairs can pull out. [Compare the porch photo, proposal and plan](design/proposals/garden-porch/mesa-lateral/index.html#seis-plazas) · [House rule for future rooms](AGENTS.md#review-the-design-in-a-site-photo-and-check-fit-in-plan)

Start with the decisions the owners want to make, the room’s dimensioned plan and views from different positions. Keep the Mediterranean direction in mind and identify what is worth reusing. In the kitchen, keeping the cabinet boxes was a priority. The owners chose a reference for the cabinet fronts and kept the floor, glass and table options available to explore.

| When | What to carry forward |
| --- | --- |
| Gathering references | Use the [video index](site/contact-sheets/indice-videos.jpg) to find the room, then check the [existing stills](site/video-stills/) and [survey and appraisal photos](site/photos/). Extract a sharp frame from the [original walkthrough](site/walkthroughs/) when it covers a missing angle. Record the photo path or video filename and timestamp for each view. Request a new photo only for a specific gap in this material. |
| Recording the existing layout | Follow the [fixed-fixture rule](AGENTS.md#keep-existing-fixtures-in-place). In the room notes, locate each fixture relative to a wall, opening or adjoining fixture and cite the source. Record approved moves separately. The [kitchen sink record](design/proposals/kitchen/panorama/README.md#fregadero-de-esquina) shows how to verify the same relationship in the model and in a photograph. |
| Choosing views | Show each room from distinct camera positions, for example from the doorway and looking back toward it. Match visible doors, windows and corners to the plan to establish where each camera stood. Keep each angle fixed when switching proposals, with the same furniture positions and finishes across angles. A view through the doorway helps judge how a finish meets the next room. |
| Keeping sizes real | Build one scaled layout from the room’s [dimensioned blueprint](plans/dimensioned-floor-plans.pdf). Use labeled dimensions to set wall lengths and locate openings. Use measured or manufacturer dimensions for furniture and the TERRA format’s actual dimensions for tiles. Project that layout into every view. Check a visible span, such as the number of tile widths across a known aisle, and check furniture clearances on the plan. Label any estimated dimension and identify the site measurement needed when it affects fit. |
| Building the selector | Keep a full-resolution base for each view. Prepare layers for the surfaces or objects that can change independently. A finish change can reuse the same geometry. Removing furniture needs a prepared view of the surfaces it hid, so the chosen flooring continues underneath. All views share the same selections. [Kitchen implementation](design/proposals/kitchen/selector/README.md) |
| Reviewing an option | Use the selector for colors, shapes and finishes. Use two or three images side by side when there is a specific decision to make. Pin one version, change one thing, and inspect details at native resolution. Check that the exported image shows the same detail, especially at windows, glass and tile edges. |
| Recording a decision | When the owners choose an option, save the view, exact material references, what stays, and any dimensions still needed. Keep a saved experiment distinct from an approved choice. Check a physical sample in the room's light before ordering. |

The kitchen floor comparison shows how to isolate a question. A and B use the same TA003 square to compare checkerboard and single color. B and C both specify 1A to compare square and hexagon. The hexagon reads warmer in the preview, so use the same TERRA sample as the color reference across formats and rooms. The kitchen floor choice is open. [See the three floors from the same camera](design/proposals/kitchen/selector/comparacion/tres-suelos-sin-mesa.jpg)

In the living room, the plan gives a 6.05 m bay and a 7.00 m depth. Tracing the inside wall faces gives roughly 5.6 × 6.6 m of clear floor, about 37 m². The final furnishing image on page 65 suggests the arrangement. The walkthrough locates the actual openings, and two views from opposite ends of one model show how much room the furniture occupies. Keep estimated furniture sizes and clearances visible when reviewing the layout. [Living-room scale study](design/proposals/living-room/escala.html) · [Room-scale rules for agents](AGENTS.md#check-how-large-the-room-feels)

## TERRA tile rule

Every proposed floor tile or ceramic wall tile throughout Villa 21 must use a TERRA color and shape. For each proposal, record the exact color code and the TERRA format reference and dimensions. Confirm that TERRA offers that combination against the selector or catalogue before using it in a visual or specification.

Every room’s interactive design must include the same full TERRA shape and color selectors as the kitchen. The floor has its own controls, and ceramic wall tiles have separate controls wherever they are proposed. Use the [shared format and color list](design/proposals/kitchen/selector/formas.js) for every room. It currently covers 25 shapes and 18 colors across the range (11 solid and 7 Flow). For each shape, show every color TERRA offers in that format. A design proposal can open with suggested finishes, and the owners can change them in any view.

The owner's [color palette](materials/terra/paleta-colores.png) and [shape selector](materials/terra/TA003-15x15-1A-configurator.png) are the project references. The highlighted 1A swatch and 15 × 15 cm square are examples. The owners chose **TA018, 17 × 15 cm, single-colour 2B** for the salón and dining room, subject to checking a physical sample in the room. This replaces the TA019 reference on dossier page 55. Continuing the same floor into the entrance hall remains a proposal. See the [selection and comparisons](design/proposals/interiors/index.html#salon).

The [physical sample comparison](design/proposals/kitchen/selector/muestras/fisicas/index.html) pairs the order swatches with the owners’ photographed tiles. Below the brochure, the first two rows are the 10B and 2B pairs. The middle row has T2 on the left and 9A on the right, followed by the T3 and 7A pairs. The editable layouts use the color and grain of these tile faces, including both pieces of each pair. The photograph records the lighting at the time it was taken.

| Palette row | TERRA codes in the order shown |
| --- | --- |
| Top | 2B, T2, 10B, 9A, 7A, 6B, 1A, 8B, T3, 3B, T1 |
| Bottom | 2BF, 6BF, 9AF, 7AF, 1AF, 3BF, T1F |

## Browse the design images

The numbered previews show all 90 full-resolution [generated studies](design/renders/) in room folders. Each number matches the image filename.

| Studies | Preview |
| --- | --- |
| 001–030 | [Entrance terrace, living-room and kitchen finishes](design/previews/terrace-and-kitchen.jpg) |
| 031–064 | [Living-room flooring, garden porch, bedrooms, landing, attic and stairs](design/previews/flooring-and-rooms.jpg) |
| 065–090 | [Living-room furniture and fireplace layouts](design/previews/living-room-layouts.jpg) |

[Illustrations extracted from the dossiers](design/dossier-images/) use the PDF page number and image position. A dossier can place a photograph beside a proposed design. Refer to its page caption when identifying either image. [Earlier dossiers](design/dossiers/archive/) retain the 23-, 26-, 40-, 47- and 64-page versions. The [seven-page terrace comparison](design/dossiers/terrace-seven-pages.pdf) also has a separately downloaded edition in the same folder.

[Working studies](design/studies/) include tile-pattern diagrams, comparison panels and intermediate design images. [Original drawing scripts](design/working-sources/) preserve the earlier tile geometry and image masks. They refer to the source workspace filenames recorded in the inventory.

## Sources and storage

The floor models share a plan coordinate system within each storey. Select **Planta en 3D** to see how the rooms join, enter a room and rotate its view, or use **Ver foto original** to see a nearby documented direction. The [survey](design/proposals/house/floor-model/survey.js) gives each camera’s source and records what still needs measuring. The entrance patio extents, stair rises and attic roof heights are approximations. The basement sheet is missing, so its study covers only the storage room. Its reverse view toward the garage entrance is inferred. The photographic kitchen, living-room and porch studies also have their own detailed 360° viewers.

The plan sheet comes from appraisal PDF page 38. The photo and location annex comes from pages 24–37. The inventory records the appraisal's local source path. The full financial appraisal and purchase paperwork remain with the owner's originals. The plan sheet covers three above-ground levels. Site dimensions for fitted work still need a field check.

The inventory keeps one entry per recorded path. Some files share the same content and checksum. Original house records are under `site/` and `plans/`. Renovation purchase references are under `references/`. The walkthrough MP4s use Git LFS. A fresh checkout needs Git LFS to retrieve the full videos.
