# WALL-TOWN-LOOK-3: drawing decisions for Claude

- Light phase: the current town hook receives only a night boolean. Options: keep every window on all night, or pass the existing `partOfDay` and PEOPLE's `darkSeconds` as drawing-only arguments. Pick: the latter; one line in `site-view.js` lets three Rows windows become one in the dark, the House window go out and the Flat Tyre follow the existing last-song rule. No clock or rule changes.
- Doors and roof walks: a closed padlocked gate or a new roof across a walk would contradict the ground card. Pick: padlock the Stores leaves back against the fence; park iron/container doors beside their openings. Pitched roof wings fall from the unchanged roof edges; hatches, climbs and bridge approaches stay clear.
- Eight buses: dress `home-2` and `home-6` as buses in the look only, alongside the six existing buses. Keep the ground/content records unchanged.
- Review recipe: update `tools/art/wall-town-sheet.py` for round 3 and the existing look scenario's card label only. Reuse the credited photo thumbnails and matched round-2 captures from the retained sheet; do not invent missing round-2 draw measurements.
- Session boundary: do not run Cockpit sync or integration cleanup from this lane; the user expressly limits writes to this folder. Claude handles those after handoff.
