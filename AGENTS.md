# Villa 21

Start with [the room resource guide](RESOURCES.md). Run `node scripts/resources.cjs` for room IDs and shared resources, then `node scripts/resources.cjs porche` with the relevant ID. For web access, follow **Fichas por estancia** or read `/resources/index.json` on the built site. A room record connects the plan, photos, walkthrough timestamps, model cameras, furniture checks and design studies. The checkout adds original files and archive paths.

Read [the decisions](design/decisions.json) and the room notes before interpreting an older dossier or model preset. Cite the actual photo, timestamp, plan span or owner record used. Preserve unknown measurements and distinguish a reconstructed view from its photographic reference. For a new source or decision, update the corresponding catalog and run [the resource checks](RESOURCES.md#maintain-the-index).

Apply the [TERRA tile rule](README.md#terra-tile-rule) to every floor tile and ceramic wall tile proposed for this house, including renders and material schedules.

Carry the kitchen’s full TERRA shape and color selectors into every room. Use the same catalog for floor and ceramic wall tile controls, allow independent selections, and offer every verified color for the chosen shape. Mount the shared [TERRA picker](design/proposals/kitchen/selector/terra.js) for each surface, with its illustrated shapes, color swatches, supported patterns and product links. Put layout and finish controls to the right of the main view so the owners can compare changes in place. Show the furnished plan and the dimensioned original together in one visible group when both are available.

Show every room from multiple camera positions using the repository’s walkthrough videos, extracted frames and photos. Record the source for each angle. Base all views on one layout scaled to the [dimensioned floor plans](plans/dimensioned-floor-plans.pdf), use real furniture and tile sizes, and flag dimensions that still need measuring.

When starting another room, use [Designing the next room](README.md#designing-the-next-room) for the workflow and the distinction between exploratory views and owner decisions.

## Room page structure

Give every room its own **Pintura** section with independent **Paredes** and **Techo** controls for Neutral White and Linen White. Save both selections per room and show them in its views.

Use the [shared house paint palette](design/proposals/kitchen/selector/paint.js) for painted stair risers, walls and ceilings. Use its tone IDs for selections and its names and colors for swatches, renders, plans and exports. Keep each surface’s selection independent.

Use the living room and the [kitchen](design/proposals/kitchen/panorama/index.html) as examples. Open on the proposal in 360° when a scaled panorama exists. Keep a one-click original for the current direction and place finish controls beside the main image. Show all recorded angles before the measurements. Pair each original with its matching study and a direction arrow on the dimensioned plan. Label nearby reconstructed viewpoints and show the source and arrow for angles without an authored proposal. Open evidence at full resolution on the same page. Apply the same finish and furniture decisions in the panorama, editable photos and furnished plan. Keep archival dossier sheets with their corresponding angle.

Prefer the owner's visit photos and video frames for each viewpoint. Match the camera to the plan and project the actual photograph where its direction is documented. Keep distinct photos from different positions as separate views, label the modeled directions as the viewer turns, and preserve shadows and fixed features when previewing finishes.

For a photographic 360° opening, preserve the complete native frame and cap the displayed size using the actual screen pixel density. Render editable tile joints separately at delivery density. Verify the ratio of projected source pixels to physical screen pixels on desktop and a high-density phone, including every camera and the exported landing preview. Make enlargement an explicit viewer choice and offer original detail photographs where the wide shot lacks resolution.

The approved kitchen proposal removes the projecting breakfast tabletop, its supports and both kitchen chairs. Keep the fitted counter and corner sink in place. The original inspection photos retain the existing furnishings for comparison.

## Keep existing fixtures in place

Preserve the location, orientation and connections of existing fixed features in every proposal unless the owners explicitly request or approve a specific change. This covers plumbing fixtures, appliance connections, fitted cabinet runs, radiators, doors and windows. A request to change a finish, cabinet front, camera angle or movable furniture authorizes only that change.

- Before modeling a room, record each fixed feature in the room notes with its relationship to a recognizable wall, corner, opening or neighboring fixture. Cite the site photograph, timestamped walkthrough or owner confirmation. Use the blueprint for scale and generated proposals for design intent. An owner-confirmed site condition takes precedence over an earlier rendering. If a location is unclear or sources disagree, mark it as unresolved and ask about that feature before presenting its position as settled.
- Use those same locations in plans, stills, selectors and panoramas. Before publishing, compare the modeled features with the original site evidence. Check position, handedness and adjoining pieces in plan and in a matching view. Keep any approved relocation in a named alternative and record what the owners approved.
- When the owners identify a mismatch, update the room notes and the shared model, regenerate the affected views and verify the correction against the source. For a reproducible positioning error, add a check that fails if the feature returns to the incorrect location.

The [kitchen sink](design/proposals/kitchen/panorama/README.md#fregadero-de-esquina) is the worked example. Its bowl sits on the hob side of the corner. Its draining board follows the window wall toward the dishwasher.

## Review the design in a site photo and check fit in plan

Start with the [visual index](site/angle-index/index.html) and the [timecoded walkthroughs](site/angle-index/index.html#videos). Keep the original video filenames. In the [camera catalogue](site/angle-index/catalog.js), add an entry for each newly identified angle with its room, camera direction, original image and video time or dossier page. Link the exact website camera when a proposal is published. Add a source-only entry while the proposed view is missing. A room can span several clips and a clip can cross several rooms.

- Start the visual comparison with the sharpest site photo or walkthrough frame that shows the decision. For an edit, keep that camera position, crop, daylight, openings and fixed features. Publish the original at its available resolution beside the proposal and label the edit. Use the dossier to identify the design intent.
- Carry the same furniture, seat count, orientation and tile specification through every angle and the furnished plan. Choose at least one view where the owners can see the whole arrangement. If the camera crops a chair, use another real angle to show it.
- Before calling the views complete, check each pictured panel on the room’s dossier pages against the walkthrough and inspection photos. Record where the camera stood and what it faced. A view through closed glass, a reverse side view, and a view from farther down a corridor can reveal different details. Link distinct source views even when only some have a design overlay.
- Test use as well as placement on the blueprint-scaled plan. For a dining table, count the chairs on each side and at each end. Show the space left when people sit, pull out a chair, open a door or walk past. Identify the measurement that still needs checking on site.

The [garden porch study](design/proposals/garden-porch/mesa-lateral/index.html#seis-plazas) pairs the side-on inspection photo with the six-seat proposal and its plan. Two chairs fit along each long edge in the model, with one at each end. Allowing 30 cm of pull-out leaves about 11 cm behind the wall-side backs. Verify the table and chair depths on site.

## Check how large the room feels

- Use the dimensioned blueprint for the room and openings. Record what each printed dimension spans, including the faces of the walls or partitions it reaches. Label clear interior dimensions derived from the drawing as estimates. Carry that distinction into any area or clearance quoted to the owners.
- Use the actual walkthroughs and inspection or appraisal photos to locate cameras and verify doorways, windows, adjoining spaces and sightlines. Cite the photo or video timestamp. Use the design dossier for the proposed finishes and furniture arrangement.
- Before presenting a layout for a decision about space or fit, show a furnished plan and two views from opposite ends of the same scaled model. Keep the furniture dimensions and positions fixed across them. Record the camera position, eye height, and lens or field of view. If a direction is reconstructed from partial footage, label it.
- If an owner says the room feels too small or too large, revisit the dimension endpoints, camera position, crop, lens and furniture footprints before revising the layout. Show the real frame beside the corresponding view, identify any remaining uncertainty, and name the specific on-site measurement that would resolve it. Keep the room geometry and the field of view grounded in evidence throughout the correction.
- Before marking a storey complete, open its public floor link, enter every room and rotate the actual model. Check the opposing cameras, a fixed feature against a timestamped original, tile changes across the floor to its thresholds, and the landing preview. Report unmeasured geometry and missing reverse views by room. The person publishing performs this check even when another agent built the room.
- For a photo-backed 360°, review a full turn at eye level from every camera. Cross-check each visible fixed feature against a timestamped original. Place photographed surfaces once in world coordinates, mask foreground objects and editable floors, and keep source attribution available as the viewer turns. Check the source resolution at the default display size.
- Generate 360° alignment checks from one fixed camera in that same model. Label any photographic interpretation separately. Check door swings and the space to pull chairs out as well as static furniture footprints.
