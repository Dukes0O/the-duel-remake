# ARCADE-JUNK-GIANT: Junk Giant, the arcade's second game

Status: ready to merge

It goes in behind `arcade-preview`: its cabinet stands only in Preview until Claude has played a go of it and Kyle and
Gratian have tried it.

Built by Claude (cloud), 9 December 2026, on `cloud/ARCADE-JUNK-GIANT`, from `origin/integration/wasteland`, in three
slices, each pushed with a look sheet. The design is on the card, `docs/board/cards/ARCADE-JUNK-GIANT.md` (the
director's rewrite after Kyle's words, then my "Design details" and "Big Henny's moves, as built"); the questions and my
picks are in `docs/board/questions/ARCADE-JUNK-GIANT.md`.

## What was built

The game is `arcade/games/junk-giant/`: a pure `rules.js` (no `document`, `window`, `three`, storage or frame timers),
`screen.js` (pictures and beeps), `main.js` and `index.html`, and `art/` (the sprite sheet and its atlas). It imports
nothing from `src/`. Two monsters climb and punch the buildings of a city: the Junk Giant (player 1) and Big Henny
(player 2, who drops in by pressing any of her keys). Windows break in two punches (three for steel); at two fifths holed a
building shakes for a second and falls; people and food in the windows are eaten to heal the bar, harms hurt; guards,
trucks and helicopters fire back; monsters can punch each other; at nothing a monster shrinks and its player has 9.9
seconds to continue; a day ends when every building is down, with a count, and every fourth day is a bonus day of food.
Big Henny pecks, flaps and flutters. Player 1: arrows or WASD, Space punches, F jumps. Player 2: I, J, K, L, U, O.

The pictures are drawn on a 320 by 200 screen. The buildings, windows, what shows in them and the two monsters are code
shapes; the cars, trucks, people in the street, the helicopter and the far haze of shells are sprites rendered from The
Duel's own models by `tools/arcade-sprites-junk-giant.mjs` (the Rattler, Scarab, Ash raider buggy, Bully, Longhaul, four
crew, the Kestrel, the town's home blocks, forge and motor pool) into `art/atlas.js`, which carries the sheet as a data
address so the repository holds no raw image. Round 3 (the director's changes): the Junk Giant is broad and heavy, Big
Henny's peck is a wind-up, a dart with a spark and a bob back, with a person held in her beak after a bite, and the
people in the street are lighter with a pale outline. Two picture-only fields on the monster (`peck`, `held`) drive it.

The cabinet changed, in `src/` and the kit (the part that touches scrap):

- `arcade/kit/cabinet-link.js`: `score` and `over` take an optional second score; `askContinue(player)` sends
  `{arcade: 'continue', player}`; the page hears `continued`.
- `src/arcade/cabinet-rule.js`: `continueChoice(go, count, price)` (the id `arcade/continue/<go>/<n>`, the price once),
  `MOST_CONTINUES` (20), `withSecond` (a second player's row on a board that holds the first's).
- `src/world/open/parts/arcade.js`: `continueCabinetGo` takes the price by the land's own scrap effect, directly on the
  outing's world (the land stands still while the launcher is up). Only a go that has begun may continue, never with too
  little scrap (nothing is taken), never more than 20 times; a continue is never given back.
- `src/game.js` and `src/story/talk-view.js` carry the ask from the launcher to that function and the answer back.
- `src/arcade/cabinet-screen.js` and `cabinet-draw.js`: the launcher answers `continue`, keeps the second score, puts the
  first player's row on at once and asks the second player for their initials (phase `second`) when their score earns a
  place; Escape on that screen keeps their row as typed.
- `docs/ARCADE.md` records both messages.
- `arcade/registry.js`: the cabinet, `reach: 'preview'`, 15 scrap a go and the same to continue, in the forge shed (the
  card names another building, but Bess's wash shed cannot hold a cabinet: see the questions file).

## The independent review (money)

The continue takes scrap through the cabinet, so a fresh reviewer who was given the diff and not my conclusions read
`3d3894de2` (the cabinet's continue and second row) with the suites. It traced the scrap path (a double take, too little
scrap, a go that has not begun, an ended outing, a wrong refund by `withUnplayedScrap`, the id against `storyId` and the
journal's folding, the land's state) and found no bug that takes scrap wrongly or breaks a save; the cap of 20 holds in the
journal and in the launcher. It found four small launcher faults, none touching money, all fixed here and tested:
mashing fire skipped the second player's initials (now fire is ignored for a second on that screen); Escape during the go
dropped the second player's row (now put on as AAA); a `continue` outside play got no answer (now answered no); an `over`
without `second` after a `score` with one lost it (now kept). One is left and documented: if the outing ends while the
second player's initials screen is up, only the first player's row is kept.

## Checks

- `tools/test-arcade-junk-giant.mjs` (new, 168 checks): determinism, climbing, windows, buildings falling, eating,
  harms, street walkers and cars, health and drain, the bonus day, shrinking and continues, two players, guards, trucks,
  helicopters, days, Big Henny's moves, and the scripted player (`tools/junk-giant-bot.mjs`): it reaches day 3 on 35 to
  65 of 100 fresh seeds (53 now), a monster left alone is out inside three minutes, and a sweeper with punch held scores
  within a minute and is alive at 25 seconds.
- `tools/test-arcade-cabinet.mjs` section 16 (new, in 344 checks): the continue's id and price, the ask through the game's own talk
  handler (before the go begins, too little scrap, a stale screen, a pause, the cap), the launcher's answers, the two
  rows and the second player's initials, and the link's messages.
- `tools/test-arcade-games.mjs` (contract and placement) and the browser scene `arcade-games` pass for both games.

## Guards and what failed in the lane

On the final tree (current `integration/wasteland` merged in), the lane run passed `src/test.js` (core), `test-replays`,
`test-combat-replays`, `test-world-composition`, `test-arcade-games`, `test-arcade-cabinet`, `test-arcade-junk-giant`, and
`npm run build` builds. Two suites failed, neither from this card: `tools/test-full-check.mjs` needs `pwsh`, which this
cloud container does not have; and `tools/test-walk-solids.mjs` fails the same way on the bare tip of
`origin/integration/wasteland` (an extracted copy of it, checked here), on the walkers' cart solids. Both go on the board.

## What differs from the card

- Numbers tuned after the scripted player's runs (card updated): the bar drains 1.05 a second; a guard's shot costs 6, a
  truck's shell 11, a helicopter's burst 7; guards are 3 plus the day's number, up to 9.
- The cabinet stands in the forge shed, not Bess's wash shed.
- The slice 1 page answers a continue itself when opened alone in a tab; inside the cabinet it asks and waits 1.5 seconds.

## Left for the board

- A hand drive of the whole cabinet path with scrap (ask a continue in the real land; the suite drives the same code
  through the talk handler and a stand-in page).
- Kyle's eyes on the two monsters in motion: they are code shapes and the peck is hard to read in a still.
- The buildings and windows could become sprite sheets as well; they change state window by window, so I left them code.
