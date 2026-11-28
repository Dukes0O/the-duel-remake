# HOME-GROUND-FIX-A

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol), behind `home-ground`: the blockers from the drive by hand of steps 3 to 7B
(`docs/board/looks/home-ground/drive-5.md`). Measured in the drive; each needs its cause found before its fix.

1. **Per-frame errors in the excavator.** About 9,500 `Cannot read properties of null (reading 'y')` and 770 `undefined`
   errors in six minutes of digger work (tearing down, a ditch, the cellar). Find the source and cure it; the digger
   must run with no browser error. A check that a digger outing steps with no thrown error.
2. **A story talk takes over F in a work machine.** In the digger, Radio Hill's talk opened on every held F (the exit
   key) and blocked leaving three times. While he is in a work machine on or near his ground, F belongs to the machine:
   a story's talk or radio waits until he is on foot, and its captions do not cover the machine's prompt.
3. **Slack never reached his hut.** He stopped behind it (5906.4, 111.7), with the door on the far side (5904, 116.3),
   and his path was empty. People walking to a home place must route round buildings to the door (the coop's crew and
   step 7's folk alike). A check: a resident whose hut's door faces away still arrives.
4. **The pump would not fit.** After drilling, "hold B at the well" gave "Something already stands there. Pick it up
   first." until he pressed G about 8 times to pick "well". At a drilled well with water, B with any tool fits the
   pump; the prompt says so at the well.
5. **"Rats on the road! Get up the tower!" with no tower.** Before he has a tower, the call is "The Rats are coming. Meet
   them at the fence." (the card's wording for no crew, no tower).
6. **Ammunition refilled between raids** (0 after the lesson raid, 3 when the next began). Find why; if a refill at home
   is meant, the HUD says where it came from in one sentence; if not, cure it.
7. **Racing words on a foot outing.** "HOLD W OR UP TO ACCELERATE" and "HOLD AIM ON A CAR" show over the first seconds
   of an outing that starts on foot. Hide them when he starts on foot.
8. **The order board at 0 eggs** shows no requests before F, only "Bring the things these people need". It always shows
   its three requests.

Checks: `tools/test-home-ground.mjs` for items 3, 4, 5, 8 by behaviour; the suites naming the excavator and the
people's paths; the rule 23 guards and `npm run build`. Claude drives it by hand after the merge.

## Claude answers

**28 November 2026, item 1** (the questions file): option 1 approved. No guards on a guess; item 1 stays open until its cause is shown.
A clue for the next drive: the drive's error window (about 11:23 to 11:29) covered the jumping-beans test of standing and
walking on the coop roof as well as the digger, so the new roof floors (`homeFootPlatforms`, `homeFloorAt` in
`src/onfoot.js`) are a candidate. The next drive by hand records the first full exception stack and the home layout.
