# HOME-GROUND-FIX-B

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: words and prompts), behind `home-ground`: what a pre-teen reads, from the drive by hand of steps 3
to 7B (`docs/board/looks/home-ground/drive-5.md`). Every sentence whole and plain, in the style of
`src/world/open/content/home-ground.js`; no em dashes. Needs HOME-GROUND-FIX-A merged (same files).

1. **Never scold.** "You have already marked a place for this building." and "Something already stands there. Pick it up
   first." showed far from any mark, right after leaving the truck, beside a finished coop and just after a bed was
   built. A refusal shows only when he presses B on an outline that is refused, and never in the second after a build
   succeeds. Otherwise the prompt says what he can do next.
2. **A stage's hold is visible and forgiving.** A stage needs 6 seconds of holding B, and letting go at 3 s lost it all
   with nothing said. Progress shows as the hammering rises (a bar or the stage's rise), and a release under 2 seconds
   keeps the progress made.
3. **G offers what he can build now.** After the first coop it cycled ten kinds, and the tower and hut were offered
   before any coop. G offers only the kinds whose step he has reached (the order of `docs/HOME_GROUND.md` section 16).
4. **Standing a panel up** works from the same reach as building (the tap did nothing at 3 to 5 m).
5. **The news board stays short:** at most five lines, newest first, no repeated line, and no line about empty stores
   (the 0-portions food line goes). It never covers the F prompt.
6. **The board says what happened while he was away** for a full tank and ripe crops, as it does for eggs.
7. **The shed's sentence** becomes two short ones: what the store holds that is not empty, and what is in the lunch tin;
   the eating keys appear only the first time.
8. **The digger's instructions** show as a small key card beside the view while he is in the cab, with the prompt saying
   only the next thing to do. When the bucket is above a low building, the prompt says "Lower the boom with S to reach
   it." instead of "Move the bucket over the place you want to dig."
9. **The arrow to the truck** at the start of a work-machine outing points out through Tin Town's gate, not through its
   fence.

Checks: `tools/test-home-ground.mjs` by behaviour for 1, 2, 3, 4, 5, 6; the rule 23 guards and `npm run build`. Claude
drives it by hand after the merge.

## Claude answers

**28 November 2026, the two picks** (the questions file, commit `03dc57e83`): approved, with one change. G's order as picked
(coop and shed after a nest box, tower after a coop, well after a tower, tank after the pump, beds after a tank, greenhouse after a
bed), except **the hut appears as soon as anyone is ready to move in**, or after a greenhouse, whichever comes first, so a
person whose storyline ended well is never kept waiting for a greenhouse. Existing buildings and marks stay workable. The news:
this outing's latest first, then arrival news, then help, repeats removed, five lines at most, no new save fields: approved.
