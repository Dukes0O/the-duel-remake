# PEOPLE-REBUILD-LATER-NIGHTS

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Claude, the people's session, with Claude helpers for the Blender rounds, as `PEOPLE-REBUILD-NIGHT-2` was
built (changed from Codex by Claude on 7 December 2026: Codex has no allowance until 11 December, and its allowance
then goes to the photographs). **Cloud:** no, the laptop: the bodies are built with Blender and judged on sheets.
**Starts when** `PEOPLE-PHOTOS-REST` hands over Clinker's boy's photographs, its first set.
**Session:** the people's session, after `PEOPLE-REBUILD-NIGHT-2`. It goes on to `NIGHTS-THINGS`. This is the first
card cut from the borrowers' batch (`PEOPLE-REBUILD-BORROWERS`), brought forward because Kyle put the story nights
first on 5 December 2026. Night 2's people come before it because the Walkers are in these chapters too, and
because Wim's body and the table of a child's proportions (`tools/blender/child_proportions.py`; `docs/ART_LINE.md`,
"A child's body") are what the two boys here are made from.
**Design:** [Five Cold Nights](../../story/five-cold-nights.md), section 16 ("People"); the method and its limits are in
[the art line](../../ART_LINE.md), as `PEOPLE-REBUILD-NIGHT-1` and `PEOPLE-REBUILD-CREW` used them.

Day 3, Day 4 and Night 5 bring people who have no body of the rebuilt kind. The chapters are being built now with
whatever the cast gives today, and their switches stay off until these bodies are in.

**When a person is finished (Kyle, 6 December 2026):** "95 is good. ... I just don't want endless rounds being spent
on one character when we've got many to do, and the characters will never be perfect." Each person is finished at
95% as the player sees that person, judged at the nearest distance the game shows the person (on foot in a talk,
about 2.8 m from the head; the chapter's own camera if it comes closer). The close-up sheets still find faults, but a
fault earns another round only if it shows at that distance. By this measure Wim's head was finished at her fourth
round of six, on an independent judge's scores (`docs/board/looks/people-night-2/`).

## Claude's list

Build in this order, and **hand Clinker's boy's sheet back alone before starting Bo**: the two boys are the first
bodies made from the table's row for nine and ten, and it is cheaper to correct that row on one boy than on two.

| Who | Where | The body | What must read at a glance |
| --- | --- | --- | --- |
| **Clinker's boy** (first) | Night 5, the gate and midnight | A child of ten, from the table of proportions (`tools/blender/child_proportions.py`) | Grey with ash to the eyebrows. A man's jacket cut down, sleeves rolled. Hands held away from his sides. No torch |
| **Bo** | Day 4, Night 5 | The same child's body, a little smaller: he is nine | A knitted hat, a coat buttoned wrong, mittens on a string. He looks at the car and not at the person speaking, so his head turns to the player's car |
| **Miss Quill** | Day 4 | The female base body, thin and upright | A coat too light for the cold, a scarf wound twice, chalk on one sleeve, one piece of chalk in her hand |
| **Old Smoke, on foot** | Night 5, the parley, the tower, the furnace's step, the hearth | The male base body, heavy and slow | A long coat stiff with soot, a wide hat, a face mostly in shadow. He must be read at the edge of lamp light, so his outline matters more than his face. A walk that is slow and certain. A pose sitting on a step, and one asleep on a stool |
| **The line** | Day 4, Night 5 | Four figures from the bodies that exist, with bedding: a man with a rolled mattress on his shoulder, a woman with a bundle and a pan, an old woman with a blanket round her, a child holding a hand | They stand as a group, walk away as a group, and come in as a group. On the last night some stand on the fence with pans and poles |
| **Clinker, sitting** | Night 5, the bridge | His body as built. One new pose | Sitting against a girder under a blanket of sacks |

Odessa, Dot and Moss have bodies (Moss's built on `PEOPLE-REBUILD-NIGHT-2`). In these chapters Captain Imre is a lamp on a
ship's rail and a voice, so his body stays with the borrowers' batch.

## Rules for this card

- The crew's limits hold: at most 6,500 triangles near and 1,740 far, three closed parts, one draw at each
  distance, and no file larger than Vesper's. A person seen only across a gate or on a fence gets the lighter level
  alone.
- Gritty, never toy-like. Nothing clean and nothing bright. A child is a small person and not a doll: no oversized
  eyes, no smooth round face.
- **The photographs.** None exist for these people. `PEOPLE-PHOTOS-REST`, part 1, makes one set for each (Codex's
  picture tool); put each set's sheet beside the built body's sheet in the hand-over.
- Each person takes the entry in `src/world/cast.js` that is there today (Clinker's boy has none: add his), each
  one's row leaves `CAST_STAND_INS`, and `tools/test-story-people.mjs` is brought up to date.
- Animation: stand, walk and talk for each; the boy's run; Bo's turn of the head; the line's shuffle; the poses
  named above. Standing a watch on the fence, for the line on the last night, is built here: it was listed for the
  walkers on `PEOPLE-REBUILD-NIGHT-2`, where no scene puts anyone on a watch.

## Checks

`test-people-bodies`, `test-story-people`, `test-blender-output` (a heavy job: one at a time on the laptop, and never while another heavy
job runs), the four guards and `npm run build`. A look sheet for each person, near and far, by
day and by lamp light, in `docs/board/looks/people-later-nights/`.

Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

## For Claude to run

Look at each sheet beside its photographs. Then see each person in the scene where the player meets them, in a real
browser with the screens up: the boy at the gate, Bo beside him, Miss Quill in the queue, Old Smoke at the edge of
the light, the line with its bedding.

## From the look judge, 9 December 2026 (NIGHT-5-ROADS round 2, the arrival cut)

Clinker at the bridge, as drawn today: the sack blanket is a flat beige plane with straight edges that reads as card,
and Clinker is a hunched lump with no face or hands showing. "Clinker, sitting" in the table above covers both: the
blanket hangs and folds over his knees with ragged edges, and his face and at least one hand show in the arrival cut's
frame. The look sheet for him includes that frame.
