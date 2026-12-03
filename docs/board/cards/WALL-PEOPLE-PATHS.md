# WALL-PEOPLE-PATHS

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud:** the laptop Director claims this card on the board before the kickoff. Build on
`codex/wall-people-paths` from `origin/integration/wasteland` at the kickoff's starting commit or newer, never edit
`docs/board/board.yaml` on the branch, and open one pull request into `integration/wasteland`
(`docs/CODEX_PLAYBOOK.md` section 15). Round 1 only: a fix round is built in a laptop lane.

Codex's card (Sol: rules and checks). Found at the merge of WALL-KEPT on 2 December 2026. Behind `under-the-wall`
(`dev`) as far as Ratchet goes; the walker is shared with Tin Town, so measure there too (item 4).

## The fault

At dusk in Ratchet one step of the game takes seconds. A player who is in the town when the day turns to dusk would
see the picture stop.

Measured by Claude in the browser on the merged code, and again on the code from before WALL-KEPT (`b1deeb2c3`), with
the same result both times, so the fault is slice 1's:

- A new town record, 31 townspeople on the ground, the player on foot at the apron hook in the buggy line (132,
  -64.5 from the town's origin), `daySeconds` 1000: `app.advance(.05)` took 4.1 s and 3.9 s. At the wash-house (53,
  -63) and at the fireworks box (76.5, 46) single steps took up to 60 s. At `daySeconds` 300 the same steps took
  milliseconds.
- A processor profile of one slow step: nearly all the time is in `followRoutine`
  (`src/world/open/routine-rule.js`) calling `brandAshAim` (`src/world/jobs/brand-sites.js`), which calls
  `pushOutOfSolids` and `scablandsSurfaceHeightAt` many thousands of times.
- Not the cause (each was switched off and the times did not change): WALL-KEPT's door frames as solids, the
  guard's new round.

**Claude's reading of the code, for you to confirm by counting before you change anything.** `followRoutine` asks
`brandAshAim` for a way round the walls whenever a person has made no headway and holds no `returnRoute`.
`brandAshAim` searches a grid of 2 m cells over the whole of `returnBounds`, and tests each link every 0.25 m. When
the search finds no way, it keeps an empty route, `followRoutine` then stores `returnRoute: null`, and the same
person runs the whole search again on the next step, and on every step after it. At dusk most of Ratchet's people
set off for a new post at once, so many searches run in one step, and each person who cannot reach a post repeats a
failed search for as long as the dusk lasts.

## Wanted

1. **A count first.** A Node check (`tools/test-open-routines.mjs`, with the people part as
   `tools/test-under-the-wall.mjs` builds it) that steps Ratchet's full cast through each part of the day and
   counts, per step, the calls to `brandAshAim` that run a search and the solid lookups they make. Count calls, not
   seconds: a count is the same on every machine. Write the counts you find before the fix in the change note.
2. **One step never does more than a small, fixed amount of path work.** Claude's picks, yours to better if the
   count shows something else:
   - a search that found no way is remembered for that person and that goal, and is not run again until the goal has
     moved by more than `alleyRepathMetres` or five seconds of game time have passed;
   - at most two searches are started in one step across the whole cast, and the people who wait keep walking as
     they do now;
   - one search stops after a fixed number of grid cells and counts as "no way".
   Put the numbers in the rule's table (`BRAND_RULE` or a table beside `followRoutine`), not in the code.
3. **Nobody is left standing at a wall.** After the fix, step the full cast from each part of the day into the next
   for 120 seconds of game time: every person either reaches the post or is named in the change note with the post
   and the place where that person stopped. A person who cannot reach a post is a fault in the post or the walls,
   and is listed, not hidden: do not move a post or a wall on this card.
4. **Tin Town.** The same count for Tin Town's people at each part of the day, before and after. If Tin Town shows
   the same repeat, the fix covers it and the change note says so.
5. **The brand job keeps its behaviour.** `brandAshAim` is also Ash's route on the brand job
   (`src/world/open/parts/home.js`, `tools/test-world-job-mode.mjs`). Its routes there do not change: prove it with
   that suite and with a route compared before and after.
6. **The look scenario goes back to dusk.** `tools/scenarios/look-wall-town-people.mjs` takes the apron, puts it on
   and lifts the crate by day (`put(..., 300)`) because of this fault; a comment there names this card. Set those
   three back to 1000 and remove the comment. Claude runs that scenario at the merge.

## Settled before code (Claude)

- No change to what a person does, says or sees, to any post, or to the town record. Nothing is saved by this card.
- A pure rule file imports no DOM, no Three.js and nothing from `src/app.js`.
- No new line on the screen and no new sound.

## Checks

The count in item 1 with a bound that fails on the old code; items 3, 4 and 5; every older suite that names the
walker or the people (`git grep -l` in `tools/` for `routine-rule`, `followRoutine`, `brandAshAim`, `peoplePart`,
`wall-town-people`; run each once and list every failure with its cause); the four guards; `npm run build`. A
test's assertions change only because this card changed what is true, and each is listed under "Changed
assertions". The cloud's Node 24 fails `tools/test-world-composition.mjs` and `tools/test-deep-look-zone.mjs` on any
base: run those two under `npx node@22`.

**For Claude to run** (list them in the pull request): the `look-wall-town-people` browser scenario with its dusk
steps restored, and a timing of one step at dusk at the three places named above (each under 50 ms on the laptop).

## Claude answers

**Before the kickoff (Claude).** Never pause for an answer: write a question to
`docs/board/questions/WALL-PEOPLE-PATHS.md`, push it and carry on with your pick.
