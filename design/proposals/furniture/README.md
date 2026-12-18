# Villa 21 furniture

[Inventario de muebles](index.html) · [English](index.html?lang=en) · [Dining table](index.html?lang=en#comedor)

The shared navigation, home tour and room viewers use the same fragment names. The inventory groups the stairs and landing under one entry. Dining and the attic studio each get a separate section inside their larger room. Outdoor spaces link to shared indoor pieces. Each project has one destination and a stable ID. The two alternatives are choices for the same material.

The owner confirmed solid wood and wants to keep the dining table for dining. The 178 × 85 cm footprint in the model is a reference. Measure the original top before changing its supports. The old wall unit supplies the low coffee table. The six dining places are a proposal to trial with the existing table. The viewer keeps its current furniture layout.

The entries in [catalog.js](catalog.js) retain both languages, source paths and links to the manufacturer or retailer. Product references are examples. Photos from the visit, survey and videos document the starting point. Larger site images open on demand. The build script includes their original files.

Workshop changes stay in the browser under `villa21-furniture-v1`. Export and import a JSON backup to carry edits between the offline inventory and the website or between devices. Matching IDs are replaced after confirmation. The CSV includes room, dimensions, source, alternatives, notes and links.

## Verification

Build into an empty folder and serve it locally. With Playwright and Chrome installed, run the following checks against the packaged site.

```sh
node design/proposals/furniture/verify.cjs http://127.0.0.1:8731/
node site/room-tour/verify-navigation.cjs http://127.0.0.1:8731/
```
