# Villa 21 asset sources

These are the 16 records flagged in the [resource audit](site/room-tour/RESOURCE-AUDIT.md). The [inventory](inventory.csv) gives each file’s source, byte count and SHA-256 checksum. The notes below distinguish original observations, generated studies and exported copies.

## Stair finishes

The [stair viewer](design/proposals/house/rooms/upper.js) pairs each camera with two wood options. The entrance starts from [inspection photo 162 on page 34](site/photos/building-survey/page-34-image162.jpg), [turned upright](design/proposals/house/media/upper/escalera-tramo.jpg). The landing uses [this frame](site/video-stills/stairs/rellano.jpg) from [IMG_2966 at 6.67 seconds](site/walkthroughs/IMG_2966.mp4#t=6.67).

ImageGen produced two oak and beech comparison sheets from those views. The four WebP files in [0393bd1](https://github.com/minostro/las-villas-21/commit/0393bd1) match the following crops of the original workspace sheets byte for byte. Coordinates are left, top, right and bottom in pixels, excluding the right and bottom edges. The export used RGB, WebP quality 86 and method 4 at the cropped resolution.

| WebP study | Comparison sheet | Crop |
| --- | --- | --- |
| [Entrance, oak](design/proposals/house/media/upper/escalera-madera/tramo-roble.webp) | `villa-21-stairs-oak-beech-entrance.png` | 0, 0, 766, 1024 |
| [Entrance, beech](design/proposals/house/media/upper/escalera-madera/tramo-haya.webp) | Same entrance sheet | 770, 0, 1536, 1024 |
| [Landing, oak](design/proposals/house/media/upper/escalera-madera/rellano-roble.webp) | `villa-21-stairs-oak-beech-landing.png` | 0, 420, 470, 1256 |
| [Landing, beech](design/proposals/house/media/upper/escalera-madera/rellano-haya.webp) | Same landing sheet | 474, 420, 941, 1256 |

The [current PDF](design/proposals/house/media/upper/escalera-madera/estudio.pdf) comes from the [13 December palette revision](https://github.com/minostro/las-villas-21/commit/5c88142). The entrance compares oak and beech with Neutral White risers. **Both landing panels use oak.** The left shows Neutral White and the right shows Linen White from the [shared paint palette](design/proposals/kitchen/selector/paint.js). The [viewer](design/proposals/house/render.js) applied the paints before the four JPEG exports. ReportLab assembled the A3 sheet and Ghostscript packaged it. The earlier workspace PDF shows a different comparison.

## Kitchen samples

Both files from [959bd52](https://github.com/minostro/las-villas-21/commit/959bd52) matched the supplier downloads byte for byte on 18 December 2026. The [backsplash renderer](design/proposals/kitchen/selector/render_backsplash.py) uses them as inputs. The [finish decision](design/decisions.json) remains open.

| Stored sample | Supplier source |
| --- | --- |
| [W3S terrazzo](design/proposals/kitchen/selector/muestras/w3s.webp) | [Original 800 × 800 WebP](https://carreaux-terrazzo.com/images5/WILD/bigs/W3S.webp) · [Wild collection](https://terrazzomosaic.com/terrazzo-wild.php) |
| [Zellige 1122](design/proposals/kitchen/selector/muestras/zellige-1122.webp) | [Original 1080 × 1080 WebP](https://cdn.mosaic-interior.com/zellige/home/colour-details/S048/1122.webp) · [S048, colour 1122](https://zellige.es/?colour=1122&shape=S048) |

## Living room overlays

The [seven transparent overlays](design/proposals/living-room/images/sin-pufs/) remove the two green poufs and their shadows. The [ImageGen record](design/proposals/living-room/images/prompts.json) stores the shared instruction in `withoutPoufs.prompt` and each view’s instructions in `withoutPoufs.views`. The revealed surfaces are reconstructions.

- `acceso`, `chimenea`, `diagonal`, `interior`, `porche` and `sofa` each sit over the same-named WebP one directory up in [images](design/proposals/living-room/images/).
- `comedor` sits over [the full page 65 image](design/dossier-images/current/page-65-01.png). Use that 1536 × 1024 source for alignment. The dossier preview has different dimensions.

The [original viewer](https://github.com/minostro/las-villas-21/blob/3bf8893/design/proposals/living-room/views.js) records the pairing. All seven files match their base dimensions. Changes between the base and no-pouf surface masks fall within the respective overlay’s alpha channel. [The mask builder](design/proposals/living-room/study_masks.py) consumes the overlays. The [current viewer](design/proposals/living-room/estudios-foto.js) still uses the porch overlay directly and uses rendered alternatives for the six modeled cameras. Reuse the stored files for exact alignment. Rerunning a prompt can produce different pixels.

## Homepage images

- [Cover](site/room-tour/portada.webp) · [a2880f9](https://github.com/minostro/las-villas-21/commit/a2880f9). The full [page 65 design](design/dossier-images/current/page-65-01.png) was exported as 1536 × 1024 RGB WebP at quality 87, method 6. The cover illustrates a proposal.
- [Family avatar](site/room-tour/villa-21-avatar.jpg) · [1378139](https://github.com/minostro/las-villas-21/commit/1378139). The owner supplied a 942 × 950 screenshot on 6 December. The original export used macOS `sips` with a 420 × 420 crop at x = 276, y = 26, followed by a 192 × 192 JPEG export at quality 90. The private screenshot stays outside the repository.

Replaying both exports against their source files produced byte-identical results.
