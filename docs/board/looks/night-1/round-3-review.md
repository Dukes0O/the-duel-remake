# Night 1, round 3: the Girder Bridge's ash

2 December 2026. Claude's card NIGHT-1-BRIDGE-LOOK. Sheet: `round-3.jpg`. All pictures are our game.

Kyle, the same day, on a picture of the bridge drive: "raining ash shouldn't have clean crisp edges."

What the sheet shows, at 1280 by 720, on Performance and on High, from a driver's eye 2.6 m above the deck:

- **The warning second.** A dark dusting with a ragged border lies on the stretch where the ash will land, and the
  ash is seen coming down from the top of the truss. It reaches the deck as the second ends.
- **The fall.** Thin sheets of streaked ash one behind another, each fading at its sides and top, with loose dark
  flecks and a low cloud at the foot. No straight edge from the approach or from inside.
- **An ash bank.** A lumpy grey heap as high as the car's roof, dark at its foot, with a rusted drum and a bright
  band where the heap ends on its open side.
- **Cinder's radio line** is one line on a small plate under the mirror.

Measured by the scenario (the view drawn with the thing and without it): the warning patch changes about 35,000 of
921,600 pixels, the fall about 220,000 and the banks about 11,000, on both settings. The scenario fails under
12,000, 80,000 and 4,000.

Seen by hand (visible Chrome, real keys, Easy): the patch and the falling ash are seen from the approach and on the
deck; both banks read as heaps from the far end of a stretch. Hot Delivery's fall under the bridge is unchanged.

Claude's verdict: accepted for the switched-off game. Still weak: from inside the fall the deck ahead stays visible
through the ash (kept on purpose, so that he can steer); the falls are still too long and too fast to answer, which
is the rule change on Codex's card NIGHT-1-RISK-TUNE, item 3.

Rebuild: `node tools/run-browser-scenarios.mjs --scenarios night-1-look --jobs 1 --output-dir .evidence/<date>/night-1-bridge-look`,
then `python tools/art/night-1-sheet.py --round 3 --captures .evidence/<date>/night-1-bridge-look/night-1-look`.
