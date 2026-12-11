# Miss Quill, round 2 (10 December 2026)

Sheet: `round-2.jpg`, drawn by the same camera stand as round 1 (`tools/scenarios/people-stand/miss-quill.mjs`,
`PEOPLE_STAND=miss-quill`, `PEOPLE_STAND_TRIAL=miss-quill`), from `public/assets/models/wasteland/people/miss-quill.glb`
rebuilt by `tools/blender/people-miss-quill.py`.

Round 1's verdict (`round-1-verdict.md` on `c/look-verdicts`) passed her look except her walk (2/5): in four of six
walk frames her skirt and the back of her coat swung out as stiff flat panels with straight edges, and in frame 5 the
skirt stood about 0.2 m behind her heel as a flat dark board with a square corner.

What changed, in her builder only:

- **Cause**: her coat and skirt are one shell, and the coat's back slit ran on down to the skirt's hem. Each back half
  of the skirt then went wholly with one thigh, and a long panel turned stiffly with it.
- **No slit**: the back of the skirt is shared between both thighs, across a wider middle (`vent` .16), and follows
  them only a third of the way (`follow` .32 behind), so it hangs between her legs.
- **In front**: the leading thigh carries less of the skirt (`follow` .72 in front), and from her knee's row to the
  hem the shins carry it (Clinker's drape, `knee_drape` .7). A shin hangs nearer upright than a thigh in a stride, so
  the skirt bends at the knee instead of swinging forward as one straight board with a corner at the hem.
- The library (`people-story.py`) now lets a person name the rows of that drape (`drape_rows`); Clinker keeps his.

Rows added to the sheet, as the look judge asked:

- **Walk from behind**: three frames at 1.15 m/s, every 0.15 s, so one is at mid-stride, to show the back of the skirt
  between her legs.
- **Stepping aside, as the driving camera sees her**: she steps aside at the school outpost when a car comes within
  9 m (`OUTPOST_STEP_ASIDE`); the chase camera stands 8.7 m behind the car and 3.65 m up with a 54 degree view
  (`src/render3d.js`), so the player sees her from about 15 m, on her far body. Two frames, the second a stride
  later. They are drawn at the stand, walking on the spot by the Night 2 gate, not at the school outpost itself.

Unchanged from round 1: her head, dress, chalk and hands; 6,401 triangles near and 1,712 far; 1.70 m; head 63 px at
talk distance, 2.83 m from the camera.

Verdict: waiting for Argus, the look judge.

- **Walk**: in all six side frames the skirt stays close to her legs, bending at the knee, with no panel standing out
  in front or behind; from behind it hangs between her legs.
- **Bun**: left as in round 1. Her head is carved from the two head photographs' outlines, and the bun reads smaller
  and flatter from the side than in the photograph; enlarging it means reshaping the carved head, which is not cheap.
  It is left for a later round if the judge holds it.
- Not used by her scenes: her sitting pose (none of her scenes seats her).

Open: her walk is judged from stills only; a hand drive is left as a card.
