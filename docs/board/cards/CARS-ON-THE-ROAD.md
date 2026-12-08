# CARS-ON-THE-ROAD

The short board entry controls current state, ownership, dependencies and locks.

Left over from `PEOPLE-REBUILD-NIGHT-2` (6 December 2026). Before that card's fix, people in the Scablands stood
8.5 to 9.5 cm under the East Road's drawn surface, because `rawShift` in `src/world/scablands-drawn-feet.js` takes
off the near ground's lift (`NEAR_GROUND.lift`, 0.025 m) and does not look at the road's ribbon, which is drawn about
6 cm above the land. Since that fix, people on foot have their own footing (the option `standOnDrawnSurface`). Cars,
rigs and cinders still take the old answer, so a car's tyres may sit below a road's surface the same way. Nobody has
measured it.

- Measure first, as `tools/scenarios/people-ground.mjs` does for boots: the lowest point of each tyre against the
  surface drawn under it, for the player's car and two others, on the East Road at the Night 2 gate, on a road
  through Tin Town and on bare land, in pixels from the chase camera as well as in centimetres.
- If the tyres sit within 2 cm of the surface, or the gap cannot be seen from the chase camera, write the numbers in
  the run log and close this card.
- If a gap shows from the chase camera, mend it for cars the way it was mended for people, behind the same kind of
  option, and
  run every suite and scene that names `scablands-drawn-feet.js` or `render3d.js`'s `carShift`, plus the four guards
  and a frame check on Performance.

Done when the numbers are in the run log, and any gap a player can see from the car is mended.

## Measured, 8 December 2026 (Claude)

Three cars (the Falcone F42, the Titan monster truck and the Dusthawk rally car), each at three places, measured from
each tyre's lowest point to the first surface drawn under it (a ray straight down), and in pixels from the chase camera
at 1280 by 800:

| Place | Tyres under the drawn surface | Pixels from the chase camera |
| --- | --- | --- |
| The East Road, 38 m outside the Tin Town gate | 5.5 to 7.7 cm (under the road's ribbon) | 3.5 to 7.6 |
| The Tin road, 60 m before Tin Town | 7.3 to 7.4 cm (under the road's ribbon) | 3.8 to 7.2 |
| Bare land, 175 m from any road | 1.3 to 1.5 cm | 0.7 to 1.5 |

From the chase camera the car's own body hides most of the bottom of its tyres, but a car seen side-on (a rival, a
convoy, the player's car on a turn) shows its tyres cut flat by the road by about 4 pixels at 15 m. That is a gap a
player can see, so it is mended.

## The design

The road's ribbon is drawn 6 cm above the ground under it, see-through at its worn edges and without depth of its own,
so it paints over any tyre below it. Vehicles now rest on the drawn surface by the option people's boots already use
(`standOnDrawnSurface`, `src/world/scablands-drawn-feet.js`): the player's car and its rivals (`carShift` in
`src/render3d.js`), the job's parked cars and trucks (the same file), and the two moving rigs, Old Smoke's furnace and
Big Bess (`src/world/scablands-scene.js`). Decks, edited yards and tunnels keep their own drawing, as they do for
people. The Cinder figure stands at the yard gate, off the road, and keeps its footing. A scene, `cars-ground`, measures
the three cars at the three places and fails if a tyre lies more than 2.5 cm from resting on the drawn surface. A tyre
rests 1 cm above the ground on every course (`TIRE_CLEARANCE`, `src/vehicle-surface.js`), and that stays.

After the mend, measured from resting 1 cm above the drawn surface: the Tin road and bare land within 0.25 cm for every
tyre; the East Road outside the gate within 2 cm (2.2 pixels at most), because the road's ribbon is laid in straight
12 m pieces and its slope there differs a little from the ground the car tilts on, which one lift for the whole car
cannot follow. The bottoms of the tyres are behind the car's body from the chase camera.

Two older checks held the old answer and now hold the new one, to the same closeness: Old Smoke's furnace rig in
`tools/test-scablands-drawn-feet.mjs` and Big Bess in `tools/test-scablands-scene.mjs` rest on the drawn surface, and
the riders' cars in `tools/scenarios/everburn-job1.mjs` are drawn within 5 cm of where the footing rests them.

No frame check: the frame check times race tracks (Harbour Lights, the Ardennes forest, Panorama Ridge), which have no
drawn Scablands ground, so the shift returns 0 there before any of this work runs.
