# WALL-PEOPLE-STEPS

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud:** the laptop Director claims this card on the board before the kickoff. Build on
`codex/wall-people-steps` from `origin/integration/wasteland` at the kickoff's starting commit or newer, never edit
`docs/board/board.yaml` on the branch, and open one pull request into `integration/wasteland`
(`docs/CODEX_PLAYBOOK.md` section 15). Round 1 only: a fix round is built in a laptop lane.

Codex's card (Sol: rules and checks). What WALL-PEOPLE-PATHS left, measured by Claude in the browser at its merge on
2 December 2026. That card took one game step in Ratchet at dusk from seconds (4 to 60) to hundredths of a second,
and the picture no longer stops. Three things are left. The walker is shared with Tin Town, which is in the released
game, so every number here is measured for Tin Town too.

## What Claude measured on the merged code

A new town record, the player on foot, 160 game steps of 0.05 s in a row at each place (laptop, headless Chrome;
an ordinary step by day takes 8 to 20 thousandths of a second there):

| Place (metres from the town's origin) | Part of day | Middle step | Slowest step | Steps over 0.025 s | Steps over 0.05 s |
| --- | --- | --- | --- | --- | --- |
| The apron hook (132, -64.5) | dusk | 0.007 s | 0.076 s (the first) | 1 | 1 |
| The wash-house (53, -63) | dusk | 0.008 s | 0.209 s (the first) | 3 | 2 |
| The fireworks box (76.5, 46) | dusk | 0.008 s | 0.039 s | 4 | 0 |
| The wash-house, the clock put back from dusk to day, so that everybody walks back to a day post | day | 0.117 s | 1.604 s | 160 | 160 |

Read with WALL-PEOPLE-PATHS's own counts (two searches and about 2,600 solid lookups in the worst step), one lookup
costs about 0.00005 s in the browser, so a step that runs two full searches costs about 0.1 s.

## Wanted

1. **No step spends more than about 0.01 s on path work.** That is about 200 solid lookups in one step for the whole
   cast, by count. A search that needs more is carried over to the next steps (kept on the person and taken up
   where it stopped), and the person keeps walking as now while it runs. Keep `ROUTINE_ROUTE_RULE` as the one table
   of these numbers.
2. **A found route that makes no headway is not searched again on every step.** Claude's reading of
   `followRoutine` (`src/world/open/routine-rule.js`), for you to confirm by counting: when a route is found but the
   step towards its next point gains less than half a step (another person or a parked car is in the way),
   `returnRoute` is dropped and `failedReturn` is cleared, so the same person searches again on the next step. The
   last row of the table is what that looks like: two searches in every step for eight seconds. Keep the route and
   let the person step round, as the mover already does, and search again only when the goal has moved or after
   the retry time.
3. **The people who never reach a post.** WALL-PEOPLE-PATHS listed them (the list is below): 30 from dark to dawn, 17 from
   day to dusk, one from dusk to dark. For each, run one search with no limits from where the person stopped. If a
   way exists, the limits are the cause: say what budget reaches it. If no way exists, name the solid that closes
   the way (a wall, a shut door, a post set inside a building) and list it for Claude: do not move a post, a wall
   or a door on this card. Give the list as a table in the change note.
4. **Tin Town** gets the same counts, before and after, at each change of the part of day.
5. **The brand job keeps its routes** (`tools/test-world-job-mode.mjs`, and the route comparison
   WALL-PEOPLE-PATHS added to `tools/test-open-routines.mjs`).

## The people who miss a post (from WALL-PEOPLE-PATHS, the full cast stepped in Node)

Ratchet misses at 120 s. Each entry gives the person, intended post, and last position in metres from the town origin (x, z).

- dark→dawn. chain → gate at (-36, 33.5) · spanner → counting-house at (102.4, 23.1) · tappet → tappet-office at (152.5, -24.5) · bonnet-bill → flat-tyre at (157, -13) · lug → gate-yard at (152.5, -18.6) · sump → sump-shack at (102.7, 23.9) · rattling-5 → rattlings-den at (94, -25.2) · ratchet-worker-1 → buggy-line at (152.5, -17.7) · ratchet-worker-2 → buggy-line at (152.5, -22.1) · ratchet-worker-3 → buggy-line at (154.2, -24.5) · ratchet-worker-4 → buggy-line at (155.8, -24.5) · ratchet-worker-5 → buggy-line at (152.5, -22.9) · ratchet-worker-6 → buggy-line at (152.5, -23.7) · ratchet-worker-7 → buggy-line at (153.4, -24.5) · ratchet-worker-8 → tyre-shop at (155, -24.5) · ratchet-stallholder-1 → market at (152.5, -8.4) · ratchet-stallholder-2 → market at (152.5, -10.1) · ratchet-stallholder-3 → market at (152.5, -9.2) · ratchet-stallholder-4 → market at (152.5, -10.8) · ratchet-stallholder-5 → market at (152.5, -7.5) · ratchet-stallholder-6 → market at (157, -13) · ratchet-trader-1 → market at (4.3, 2.7) · ratchet-trader-2 → market at (4, 2) · ratchet-trader-3 → market at (3.5, 2.6) · ratchet-mother-1 → wash-house at (43.5, -60.3) · ratchet-mother-2 → wash-house at (43.5, -61.1) · ratchet-mother-3 → wash-house at (43.5, -61.9) · ratchet-back-guard → back-door at (94, -25) · ratchet-stores-guard → stores-gate at (27.5, 19.4) · ratchet-lamp-guard → gate-yard at (66.5, 0.5).
- dawn→day. all reached.
- day→dusk. chain → chain-hut at (-31.7, 33) · spanner → flat-tyre at (97.5, 24.4) · tappet → flat-tyre at (114.2, -32.5) · lug → flat-tyre at (27.4, 19.2) · sump → house-of-doors at (97.4, 33.4) · rattling-2 → home-7 at (66.8, -30.8) · rattling-3 → home-8 at (66.3, -30.8) · rattling-4 → home-9 at (80.3, -30.8) · rattling-5 → home-10 at (94.3, -30.8) · ratchet-worker-2 → band at (156.2, -12.6) · ratchet-worker-4 → flat-tyre at (150.5, -50.5) · ratchet-worker-8 → flat-tyre at (156.2, -31.5) · ratchet-stallholder-6 → flat-tyre at (156.9, -12.2) · ratchet-mother-1 → home-1 at (44.5, -56.3) · ratchet-mother-2 → home-2 at (44.5, -57.9) · ratchet-mother-3 → home-3 at (44.5, -59.5) · ratchet-back-guard → flat-tyre at (155.9, -11.2).
- dusk→dark. ratchet-relief-guard → chain-hut at (-31.7, 33).

## Settled before code (Claude)

- No change to what a person does, says or sees, to any post, or to the town record. Nothing is saved by this card.
- A pure rule file imports no DOM, no Three.js and nothing from `src/app.js`.
- No new line on the screen and no new sound.

## Checks

In `tools/test-open-routines.mjs`: the lookups in one step, for the whole cast, never over the bound in item 1,
through 120 seconds of each change of the part of day and through the clock put back from dusk to day; no person
runs a search in two steps running for the same goal; the count of people who reach a post is not lower than on
the code before this card, change by change. Then every older suite that names the walker or the people (`git grep
-l` in `tools/` for `routine-rule`, `followRoutine`, `brandAshAim`, `peoplePart`, `wall-town-people`; run each once
and list every failure with its cause); the four guards; `npm run build`. A test's assertions change only because
this card changed what is true, and each is listed under "Changed assertions". The cloud's Node 24 fails
`tools/test-world-composition.mjs` and `tools/test-deep-look-zone.mjs` on any base: run those two under
`npx node@22`.

**For Claude to run** (list them in the pull request): the table above measured again (no step over 0.025 s after
the first at a place, at dusk and with the clock put back); the `look-wall-town-people` browser scenario.

## Claude answers

**Before the kickoff (Claude).** Never pause for an answer: write a question to
`docs/board/questions/WALL-PEOPLE-STEPS.md`, push it and carry on with your pick.
