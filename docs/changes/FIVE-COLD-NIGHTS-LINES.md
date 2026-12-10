# FIVE-COLD-NIGHTS-LINES: Night 1

The card stays open after this merge: Day 3, Day 4 and Night 5 follow, one night at a time. Keep the card's file.

**What changed.** Nineteen of Night 1's lines, as the review lists them with the old words beside the new
(`docs/story/five-cold-nights-lines-review.md`, "Night 1"). No rule, cost or choice changed. Story switches are `dev`.

**The new player lines, for the look judge** (speaker, then the words on screen):

1. Cinder, yard gate: "There are six lumps of fire in the pot, and Tin Town's hearth has been cold for eleven days. Every lump that is still red when you reach the town keeps its people warm for one more night."
2. Cinder, yard gate: "The lumps lose heat with every minute you take and with every bump in the road. Tin Town is about eight kilometres away by the East Road, so drive gently, but keep moving."
3. Cinder, East Road answer: "Clinker works for Old Smoke, and he guards the Girder Bridge. He throws ash at anything that glows, and if he sees your fire, two of his riders will follow you towards Tin Town."
4. Cinder, Boneyard answer: "The long road passes Dot's diner and then a field of wrecks, where scavengers drag scrap across the road to stop cars. Drive through the gap they leave and keep moving, so that they can't reach the pot."
5. Cinder, dust answer: "Stop at a brazier and feed the pot a scoop of kiln dust, which keeps the fire hot for longer. There is one at the Halfway Camp on the East Road and another at the Wash camp. You can stop again for more, but dust can't relight a lump that has gone grey."
6. Cinder, Old Smoke answer: "Old Smoke leads the Ash Men, and he thinks every fire belongs to him. He would rather let a whole town go cold than let a fire burn that he doesn't own."
7. Thought, yard gate: "Every road has its own danger: Clinker on the bridge, soft sand and a scout in the Wash, and scavengers among the wrecks on the long road."
8. Thought, the Wash choice: "If I keep to the stones and drive steadily, the scout won't see any dust from my car."
9. Clinker, car wrecked: "Your car is wrecked, and the fire is mine now. I'm leaving you one lump, so that you can carry it home and tell them who took the rest." Then: "You'll have to walk from here. Your people can tow your car home at dawn."
10. Dot's greyed-out gift: "The fire in the pot has gone out."
11. Auntie Solder, the count: "That's five lumps still red, so we have five embers. The hearth burns one every night, so by morning we'll have four left." With the kept-back lump: "That's the only lump in the pot, so we have one ember, and the hearth will burn it tonight."
12. Auntie Solder, lamp lost with one ember: "The Ash Men put the gate lamp out. I can't light it again tonight, because our last ember has to stay here in the hearth."
13. Auntie Solder, carried in: "Lie still. Our people carried you in from the gate. The lamp is still burning, because you knocked down the man who came to smother it before you fell." Or: "Lie still. Our people carried you in from the gate. Nobody was left to guard the lamp, so the Ash Men put it out, and we'll light it again tomorrow."
14. Road captions: "Falling ash put out a lump in the pot." "A lump went grey while the car was stuck in the soft sand." "You are back on the bridge, and the pot is safe." "You are back on the road, and the pot is safe."

**Changed assertions (rule 18).** `tools/test-night-1.mjs` and `tools/scenarios/look-night-1-lamp.mjs` pinned three of Auntie
Solder's closing lines word for word. They now pin the new words. Nothing is loosened: the same lines are compared in full.

**Checks.** On `b58348f69` (the lane with `integration/wasteland` at `b787105db` merged in), the off-switch set of rule 23:
`core`, `test-replays`, `test-combat-replays`, `test-world-composition`, `test-night-1`, `test-night-1-easy`, `test-night-walking`,
`test-day-3-screens` and the twelve `test-story-*` suites: 20 passed, 0 failed. `npm run build` passed. The first run caught the
dust answer at 271 characters against the talk rule's 260; it was shortened to 252. No browser scenario was run: the look judge
reads the lines on screen. `test-night-1-easy` takes 30 minutes alone, so a later night of this card does not run it again.

**Removed.** Nothing: words were replaced in place.
