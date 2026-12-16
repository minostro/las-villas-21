# Villa 21 · Site and layout review

16 December 2026 · 19 rooms and outdoor spaces · 217 indexed views · 8 videos

## Findings and corrections

| Priority | Reproduction | Result after the fix |
| --- | --- | --- |
| High | Remove both living-room poufs, select a square floor and warm light, open a visit photo and return to the ground floor. | The photo used to restore both poufs and the default tile. Camera and photo links now keep the selected finishes, light and furniture. The 3D floor keeps the dining table and four chairs. |
| High | Compare the child’s desk with the 13:46:42 visit photo and inspection image 151. | Shelves previously intersected the desktop. They now rest on a continuous top with cupboards to either side of the chair. The plan and 3D preview use the same footprint. |
| High | Select a porch table and compare both directions, side photos, plan and whole floor. | Glass layouts have six chairs, wood has four and the clear layout removes the dining set. Side views that cannot show the substitution explicitly retain the original furniture. |
| Medium | Open the first floor, enter a bedroom, then go Back and reopen the bedroom. | The floor previously inherited a bedroom heading and could become the saved room view. The floor has its own title and URL. The room retains its previous viewing mode. |
| Medium | Switch between a standard room, the kitchen and living room, then choose Estancias. | All three now return to the directory. The homepage, room menus, next and previous links and index use the same order. Floor filters survive reloads and browser history. |
| Medium | Compare rug dimensions and colors across photo overlays, plans and models. | Projected corners remain specific to each camera. Edited rugs take their color from the plan. The checks account for views taken from perpendicular directions. |
| Medium | Compare the storeroom plan with the 3D entrance view. | The metal shelving intersected the workbench by about 5 cm in the schematic. The rack now clears it. |
| Medium | Look up the kitchen window, interior doors and refrigerator in the index. | All three nearby modeled views are now linked and labeled as approximate. The approved kitchen omits the breakfast table and both chairs. The sink and fixed counter stay in place. |
| Usability | Reach the plans from the top of a room at a phone width of 390 px. | Direct section controls bypass long galleries. The kitchen plan had been about 7,000 px down the page. |
| Performance | Open the room index with an empty browser cache. | Using room previews reduced initial desktop transfer from about 15 MB to 1.4 MB in the local browser check. Opening a room still gives access to its sources. |

## Coverage by room

The regular viewer has 51 named presets, plus the hall rug toggle and the cleared porch. The kitchen and living-room panoramas have dedicated checks. The table includes the original-photo workspace for the living room. Those three presets change the photographic studies. Its glass table and joinery are local to those studies. The proposed room has its own two-pouf and no-pouf alternatives.

| Space | Indexed views | Choices checked |
| --- | ---: | --- |
| Terraza de entrada | 30 | Carrete bicolor · Patio despejado · Barro unicolor |
| Vestíbulo y pasillo | 8 | Con pasillera · Sin pasillera |
| Cocina | 24 | Sin mesa ni sillas en las tres fotos editables, las dos cámaras y la planta |
| Salón y comedor | 30 | Panal rosado · Madera pintada · Paso libre · Con los dos pufs · Sin pufs |
| Porche del jardín | 16 | Mesa en su posición actual · Mesa junto a la pared · Mesa de madera del dossier · Porche despejado |
| Aseo de cortesía | 8 | Pared de arcilla · Pared marfil · Revestimiento actual |
| Escalera interior | 8 | Panal en la escalera · Tabicas actuales · Tabicas marfil |
| Pasillo de los dormitorios | 4 | Panal continuo · Con pasillera · Barro cálido |
| Dormitorio principal | 4 | Panal arena · Lino crudo · Lino y lana |
| Vestidor | 4 | Panal continuo · Yute bajo los pies · Suelo marfil |
| Baño de la suite | 6 | Pared de arcilla · Junto a la bañera · Pared marfil |
| Terraza de dormitorios | 9 | Zona de tendido · Terraza despejada · Panal claro |
| Dormitorio infantil | 15 | Alfombra amarilla · Panal descubierto · Colcha de lino |
| Dormitorio de invitados | 11 | Panal continuo · Pasillera estrecha · Cuadrado arena |
| Despacho y cuarto flexible | 14 | Panal arena · Cama con lino · Lino y pasillera |
| Baño familiar | 10 | Pared de arcilla · Panal arena · Panal y pared marfil |
| Buhardilla | 9 | Panal arena · Estar con alfombra · Suelo más claro |
| Terraza de la buhardilla | 3 | Zona de riego · Terraza despejada · Barro rojizo |
| Trastero | 4 | Objetos en el centro · Centro despejado · Suelo marfil |

## What the checks establish

- The browser tests change each preset, read its stored selection and compare rendered previews. They sample the furnished plans, available models and 120 gallery canvases in the regular viewer. Object controls are tested separately against each view’s supported edits. Separate suites check the living room’s eight studies and the kitchen.
- The navigation test follows a saved living-room selection through a photo and inspects the actual furniture sent to the 3D renderer alongside the four-seat porch and kitchen. The plan tests check chair counts, orientation and fixed objects.
- The camera checks exercise rotation and source comparisons on each storey. The surface checks test 170 points in 45 camera views and 19 furniture controls. A changed preview alone cannot establish exact photographic alignment.

## Limits and measurements

Originals and archival sheets remain unchanged. Paint-only images retain their photographed furniture. The static room covers show the default design. A visitor’s saved choices appear inside the viewers. Browser storage is local to that browser and site.

The desk top (about 248 × 48 cm) and basement arrangement are estimates. Measure the desk, the basement and the porch chair clearance on site before ordering furniture. The attic drawing still contains conflicting longitudinal dimensions. The camera notes retain the source and uncertainty for reconstructed directions.

## Repeat the review

Run the site from the repository root with `python3 -m http.server 8731`. With Playwright and Chrome available, run these commands from the same directory.

```sh
base=http://127.0.0.1:8731
house=design/proposals/house
node site/room-tour/verify-navigation.cjs "$base/"
node site/angle-index/verify.cjs "$base/site/angle-index/index.html"
node "$house/verify-plan-layouts.cjs"
node "$house/floor-model/verify-furniture.cjs"
node "$house/verify-layouts.cjs" "$base/$house/index.html"
node "$house/verify.cjs" "$base/$house/index.html"
node "$house/verify-surfaces.cjs" "$base/$house/index.html"
node "$house/verify-visit.cjs" "$base/index.html"
for level in ground first attic cellar
do
  node "$house/verify-floor-models.cjs" "$base/$house/index.html" "$level"
done
for test in porch360 entrance-tour stair-risers stair-balusters gallery-paint finish-detail
do
  node "$house/verify-$test.cjs" "$base/$house/index.html"
done
node design/proposals/living-room/verify.cjs "$base/design/proposals/living-room/index.html"
node design/proposals/kitchen/panorama/verify.cjs "$base/design/proposals/kitchen/panorama/index.html"
node design/proposals/kitchen/selector/verify_table.cjs
node "$house/verify-physical-samples.cjs" "$base/"
```
