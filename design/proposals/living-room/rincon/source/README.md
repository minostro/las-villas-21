# Villa 21 · Sofa corner and radiator studies

This comparison contains alternative furniture layouts for discussion. It leaves the default room layout unchanged. The default compares two possible locations on the dining end of the same wall. Neither represents an instruction to alter the heating system.

## Site evidence and limitations

The owner identified the radiator at the garden end of the wall behind the proposed sofa. The visit photograph at 13:15:12 on 10 December shows its dark wood casing below the small painting to the right of the curtains. IMG_2962.mp4 at 00:34–00:42 shows the casing and the white radiator inside. The study omits the casing. Its removal and the relocation of the radiator are separate decisions. At 00:03 the video shows the existing music cabinet near the kitchen. Both proposed moves assume that furniture can be removed or placed elsewhere.

The room scene reads the 5.60 × 6.63 m room, 3.04 × 0.98 m sofa and 1.78 × 0.85 m dining table from the design model. The radiator is estimated at 1 m wide by 60 cm high, 14 cm deep from the wall and 12 cm off the floor. Its nearest end is provisionally 35 cm from the curtain wall in the reference layout. The number of fins, pipework and valves are illustrative. Confirm actual unit size including valves, pipe route, chair positions and door swings on site. The visit shows chairs in different positions from the proposed arrangement.

The wall span from the end of the sofa to the kitchen end wall is 250.5 cm in the projected layout. The centered axis is at 125.25 cm. The far-right alternative places the end of the bare radiator 25 cm from the kitchen wall. The nominal 110 cm wide screen has an open top and open sides. Verify fixings, valve access, heat output and air circulation with the installer. See [Stelrad's guidance on radiator covers](https://www.stelrad.com/news-events/blog/do-radiator-covers-block-heat/).

## D+ furniture

The freestanding base is 96 × 50 × 75 cm with three reeded drawers, a book compartment and a 44 cm sliding projector tray. The original radiator position requires a separate higher wall shelf and optional furniture shifts of 35 cm toward the fireplace and 46 cm toward the dining area. The design reserves a 73 cm gap in front of the radiator. Moving the radiator to either dining-end location recovers the same depth in the garden corner. In that layout the bottom L shelf spans over the bookcase. The comparison retains the earlier A–D sketches for reference.

The projector is off while stored. The power lead is shown entering a traveling cable plate. A joiner should verify tray capacity, anti-tip restraint, cable management, caster locks, shelf anchoring and clearances. The views model placement only. The owner's wall beside the fireplace is 212 cm wide. The BenQ TK705i's projected image at 3.87 or 4.60 m would exceed it at optical zoom alone. For an 80 inch image test actual digital sizing and alignment before building. See the [BenQ manual](https://esupportdownload.benq.com/esupport/PROJECTOR%20FOR%20CONSUMER/UserManual/TK705i/TK705i_UM_EN_260325140332.pdf#page=29), pages 11, 29 and 49.

## Reproduction

From `design/proposals/living-room/rincon`, run `zsh source/rebuild.sh` with a Python environment containing Blender bpy, Pillow and NumPy. Set `PY` to the interpreter path if necessary. The script uses the adjacent living-room panorama scene and replaces the JPEGs under `images/`.

- `sofa-fit.json` holds the estimated measurements in centimeters. The calculator only updates the numerical checks in the browser.
- `corner.py` constructs all scenes and checks the model geometry. Camera locations and targets in meters and focal lengths in mm appear in `shoot`. Perspective views use a 36 mm horizontal sensor. These are virtual viewpoints. Plans are orthographic with the ceiling, high shelving and bookcase cap hidden for legibility.
- E/F show the current radiator location with the wooden casing removed. G/H show the bookcase after a hypothetical move. J/K compare the bare unit centered and at the far end. L/M add the open screen.
- Serve the repository root or the Pages build locally. Run `node verify.cjs http://127.0.0.1:8149/design/proposals/living-room/rincon/` with Playwright and Chrome to test both languages, the render options, direct links, zoom and calculator.
