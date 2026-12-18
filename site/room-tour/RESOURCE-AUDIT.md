# Villa 21 resource audit

18 December 2026 · [Baseline a3ec55f](https://github.com/minostro/las-villas-21/tree/a3ec55f) · [Room guide and verification commands](../../RESOURCES.md)

The home page already linked the 19 spaces. The gap was inside each room. A reader of the HTML could reach the viewer, but the gallery built its list of photos, timestamps and proposal links only after JavaScript ran. Repository agents had to connect several catalogs by hand. The new directory makes those connections during the Pages build. The [local lookup](../../scripts/resources.cjs) also includes originals and studies that stay outside the website.

## Findings and changes

| Priority | Finding at the baseline | Change |
| --- | --- | --- |
| High | The angle index had an empty result container and a video directory link without JavaScript. The kitchen and living room used separate camera data. | The homepage and photo index now link to static HTML and JSON. Each room connects evidence to videos, dossier pages, corresponding studies, camera positions and the viewer. |
| High | The 10 December captions described the sofa in the measurement screenshots. The [later owner confirmation](../../design/proposals/living-room/README.md#medidas-junto-a-la-chimenea--16-de-diciembre-de-2026) identified the TV recess. Page 55 also predates the selected living-room floor. | The catalog, visit notes, manifest and gallery name the recess. [Decision records](../../design/decisions.json) mark the TA018 selection, the proposed hall extension and open kitchen finishes separately. |
| High | The asset inventory had 1,928 rows. It omitted 204 tracked media files, including two living-room video frames. Recomputing the hashes identified 52 stale checksums, 49 of which also had stale sizes. | The [inventory check](../../scripts/check_inventory.py) verifies 2,132 paths, including all 1,656 tracked media files. The [follow-up source review](../../ASSET-SOURCES.md) traced all 16 initially undocumented files. The check now flags blank sources and temporary placeholders. |
| Medium | Furniture used 20 zones for 19 spaces. The attic desk and dining table could be missed and the landing could be counted twice. | Room lookups include all 42 project IDs. The landing shares the stairs group. Outdoor spaces reference shared workshop IDs. Commercial examples and site photos have separate fields. |
| Medium | The README listed seven videos. The [earlier site review](REVIEW.md) was a snapshot of 217 views. | The directory reads the current catalogs on every build. The historical review remains dated. Counts and links are checked before upload. |

## What the records cover

- **219 room views from 216 distinct image paths.** Three images appear in more than one room. Of the 219 entries, 84 have a direct proposal link and 74 have a video timestamp. A view without a matching proposal remains available as evidence.
- **Eight videos and 47 named chapters.** Chapter labels do not cover every sightline. The kitchen doorway can be found in IMG_2963 at 4.2 seconds even though the clip has no chapter assigned to the kitchen.
- **63 model cameras.** Each points to an image in the same room's catalog. The link identifies a reference. The inferred reverse view of the basement still lacks a matching photograph.
- **78 December visit records.** The 76 assigned files include two measurement screenshots. Two electrical-panel photos remain in the local unassigned list. The catalog does not assert a room for them.
- **90 numbered render studies.** The [source map](../../scripts/study_sources.cjs) links the nine render folders. Combined bedroom sheets remain grouped where the filenames alone cannot establish an exact room.

## Delivery and limits

The baseline Pages build packaged 1,297 files. The revised build added 20 HTML files and 20 JSON files. A byte comparison found no removed files or changes to the packaged media. The site remains below its 1 GB build limit. Its room pages link only to files the build already selected. The raw inventory, original visit manifest, unassigned photos and local source paths stay out of the generated directory.

The [resource check](../../scripts/verify_resources.cjs) verified all 978 links in the static pages, the 20 JSON documents, room associations, video ranges and key decision distinctions. The text directory and all room pages were also checked with JavaScript disabled at 390 and 1280 pixels wide. These checks establish discoverability and file integrity. They cannot establish physical fit, verify every field measurement or recover missing viewpoints.
