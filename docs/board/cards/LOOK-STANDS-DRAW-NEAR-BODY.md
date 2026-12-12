# LOOK-STANDS-DRAW-NEAR-BODY

The short board entry controls current state, ownership, dependencies and locks.

On 12 December 2026 the people builder found that the walk-group look stand gave the game a viewer more than 12 m from
the bodies it was photographing. The game picks a person's near or far body by its distance from the viewer, so every
shot drew the far body, even the shots taken from 1.3 m. The far body's hands are curled, and the look judge scored
"cupped claws" through five rounds on a hand no player ever sees. The walk-group stand is fixed on
`PEOPLE-WAVE-AND-SHOWN-HANDS`.

This card is the rest of the fault. Every look stand must draw what a player standing at the camera would see.

- Find every stand that places a camera near a body without moving the game's viewer with it. Bo's, clinkers-boy's and
  Miss Quill's stands already pick the level per shot; the walk-group stand did not. Check the others.
- Fix each the same way: the body drawn in a shot is the body the game would draw for a player at that shot's camera.
- Add a check that fails a stand whose viewer sits further from the body than the camera does. Without it this returns.
- Say in the change note which stands were wrong and which look verdicts were taken on them, so a past verdict can be
  trusted or re-taken. Do not re-judge anything yourself: name it and the look judge decides.

## The verdicts already known to be affected

The look judge found these on 12 December 2026, so this card's last step starts here rather than from nothing:

- `PEOPLE-WAVE-AND-SHOWN-HANDS`, all five rounds. Being re-judged on the near bodies; the round 1 verdict carries a note
  (c328f492f).
- `PEOPLE-REST-ARMS-AND-SKIRT`, which passed and merged. Its close rest sheets came from the same stand with
  `PEOPLE_STAND=walk-group` and `PEOPLE_WALK_CLOSE=hands`, so the resting hands that scored 4 and the skirt hem passed
  side on were far bodies. **That card stays closed.** The Director's decision, 12 December: the people builder puts one
  near-body close rest sheet, the hands at rest and the skirt side on, in front of the look judge with the next wave
  sheet, because the stand is being re-filmed anyway and those two things are what a player stands next to most. If the
  near bodies fail either, that is a new card against what the near body shows, not a reopening of a merged one.
- `PEOPLE-WALK-NATURAL`'s frames, probably. Not being re-judged: walking is seen at a distance where the far body is
  what the game draws anyway, so a near-body verdict would be judging something the player does not see.

Done when every stand draws the body a player at the camera would see, the new check fails a stand that does not, and
the change note lists the stands that were wrong.
Checks: the look stands' own suites, the people suites, the four guards, the build.

## Survey, 12 December 2026 (read from the code, nothing run, nothing re-judged)

The game picks a body by its distance from the viewer, not from the camera: story people (Wim, the walkers, Bo,
Clinker's boy, Miss Quill, Old Smoke) draw far beyond 12 m, Ash men and crew beyond 28 m. Each people stand parks the
player 40 m and 40 m off (`setPeople`, `families.mjs` and a copy in each other stand), so a picture there is of the far
body unless the stand sets the level itself. Distances are viewer to person, then camera to person.

**Wrong**

| Stand | Viewer | Camera | Verdicts taken from it |
| --- | --- | --- | --- |
| `walk-group.mjs` (mended on `lane/PEOPLE-WAVE-AND-SHOWN-HANDS`, not yet merged) | 56-57 m | 1.3-7.5 m | PEOPLE-WAVE-AND-SHOWN-HANDS round 1; PEOPLE-REST-ARMS-AND-SKIRT, every round (`people-rest-arms-and-skirt`, `-hands-at-work`, `-hands-close`); PEOPLE-WALK-NATURAL rounds 0-2 |
| `asleep.mjs` (Old Smoke and Wim; Dace and Dunk have one body) | 57 m | about 2.8 m | PEOPLE-ASLEEP-POSE rounds 1 and 2 |
| `families.mjs`, the Day 4 school-talk pictures (close and load pictures are right) | 54-56 m | 6-8 m | PEOPLE-REBUILD-LATER-NIGHTS, the families' bedding rounds 1 and 2 |
| `families.mjs`, the Night 5 hearth pictures (in the game the viewer there is the camera) | 55-59 m | 3-6 m | PEOPLE-REBUILD-LATER-NIGHTS, the families' watch rounds 1 and 2 |
| `wim.mjs` | 57 m | 1-12 m | none: Wim's six rounds (5-6 December) came before she had a far body (c6f264095, 7 December). A run today would be wrong |

**Right**

| Stand | Viewer | Camera | Why |
| --- | --- | --- | --- |
| `bo`, `clinkers-boy`, `miss-quill`, `old-smoke` | 57 m | about 3-15 m | set the level on every picture; far only at 14-15 m |
| `walkers.mjs` | 57 m | 0.5-13 m | trial bodies, which draw near unless far is asked for |
| `rell`, `moss`, `dace`, `clinker` | 57 m | 2.5-8 m | one body only |
| `people-stand.mjs` | 3.3 m | about 3 m | player beside the person |
| `ash-smotherer.mjs` | 3.6 m | 1-7 m | near set on the loaded model; player beside the men |
| `look-night-2-gate-salt`, `story-plate-reference`, `look-furnace-open` | 0 m from the camera | 0 m | the player, or the chapter camera, is put where the camera is |
| `story-people`, `story-night-2`, `look-home-fix-d` | the game's own | the game's own | pictured through the game's cameras |
| `people-ground.mjs` | about 6 m | 8 m | player near the group |

**Not settled:** `road-riders.mjs`, the Ash crew after `exit` and `clear` (camera about 7-10 m; the player's distance
when each is taken has to be logged). **Not looked at:** race, arena and vehicle camera scripts.
PEOPLE-MOTION-STORY's sheet came from a script not kept; its subjects have one body each.

**For the fix:** a check that fails any stand whose viewer is further than its camera would also fail `bo`,
`clinkers-boy`, `miss-quill` and `old-smoke`, whose pictures are right. Compare the level drawn with the level the game
would draw for a viewer at the camera.
