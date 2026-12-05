# Villa 21 · Rocafort

This repository holds the site records, floor plans, finish samples and design studies for the house. The [asset inventory](inventory.csv) records the source, size and SHA-256 checksum of each asset.

## Start here

| To see | Open |
| --- | --- |
| The dimensioned ground floor, bedroom floor and attic | [Floor plans](plans/dimensioned-floor-plans.pdf) · [image](plans/dimensioned-floor-plans.jpg) |
| The latest 65-page design dossier | [Current dossier](design/dossiers/villa-21-current.pdf) |
| The house as photographed | [Building survey](site/survey/building-survey.pdf) · [survey and appraisal photos](site/photos/) · [captioned appraisal and location sheets](site/appraisal/photo-and-location-annex.pdf) |
| What each visit video covers | [Visit contact sheets](site/contact-sheets/) · [room stills](site/video-stills/) · [seven walkthrough videos](site/walkthroughs/) |
| The tile choices | [Finish boards](design/finish-boards/) · [TERRA samples and shapes](materials/terra/) · [TERRA shape and color selector](materials/terra/TA003-15x15-1A-configurator.png) · [supplier catalogues](materials/catalogues/) |
| The selected kitchen cabinetry | [Base image](design/proposals/kitchen/window-treatments/estor-lino-crudo.png) · [Cabinet details and earlier proposals](design/proposals/kitchen/cabinet-finishes/README.md) |
| Try kitchen finishes on the house | [Interactive kitchen selector](design/proposals/kitchen/selector/index.html) · [Materials and preview details](design/proposals/kitchen/selector/README.md) |
| Kitchen wall, floor and cabinet colors | [Checkerboard floor with sand or red clay walls, earlier TERRA pairings and cabinet colors](design/proposals/kitchen/terra-pared-y-suelo/README.md) |
| Earlier kitchen wall tile studies | [Three visual studies with unverified materials](design/proposals/kitchen/wall-tiles/README.md) |
| The living-room layout studies | [Drawings and earlier interactive comparisons](design/living-room-layouts/) |

## TERRA tile rule

Every proposed floor tile or ceramic wall tile throughout Villa 21 must use a TERRA color and shape. For each proposal, record the exact color code and the TERRA format reference and dimensions. Confirm that TERRA offers that combination against the selector or catalogue before using it in a visual or specification.

The owner's [color palette](materials/terra/paleta-colores.png) and [shape selector](materials/terra/TA003-15x15-1A-configurator.png) are the project references. The highlighted 1A swatch and 15 × 15 cm square are examples. The owners' selection remains open.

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

The plan sheet comes from appraisal PDF page 38. The photo and location annex comes from pages 24–37. The inventory records the appraisal's local source path. The full financial appraisal and purchase paperwork remain with the owner's originals. The plan sheet covers three above-ground levels. Site dimensions for fitted work still need a field check.

The inventory keeps one entry per distinct file content and records alternate sources where available. Original house records are under `site/` and `plans/`. Renovation purchase references are under `references/`. The walkthrough MP4s use Git LFS. A fresh checkout needs Git LFS to retrieve the full videos.
