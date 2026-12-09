# RADIO-GOODS, round 1: eggs, water, fuel and parts as loads in the car and on the flatbed

Status: ready to merge

Built by Claude (cloud), 9 December 2026, on `cloud/RADIO-GOODS`, from `origin/integration/wasteland`. The design is
on the card, `docs/board/cards/RADIO-GOODS.md`, with the director's three answers under "Claude answers, 9 December
2026". Everything is behind `scablands-radio` (dev, off), with `story-choices`; the shed and tank taps also need
`home-ground`. Preview turns `scablands-radio` on.

## What was built

The four goods and each vehicle's room live in one content file, `src/world/open/content/trade-goods.js`: a crate of
12 eggs (80 kg), four 20-litre cans of water (80 kg), a 200-litre drum of fuel and a box of parts; the car carries 1,
the flatbed 10 and Dace's pickup 4. The rules are pure, in `src/world/open/trade-rule.js`, and the open land runs them
in a new part, `src/world/open/parts/trade.js`, after Home Ground's and before the arcade's. The part's state is never
saved and it makes no choices.

From the driver's seat, stopped, a short F tap takes in a load lying within 4 m, packs a crate of eggs at Home
Ground's finished shed or fills four cans at a finished tank, or sets the last load down on the vehicle's right. At the
shed and the tank the taps pack until the vehicle is full or the store runs short, then put crates back one a tap.
Eggs and water are reserved, never taken, so the store and the tank are as they were when the outing ends. A box of
parts lies beside each buggy wrecked in a won checkpoint fight. The tap leaves Home Ground's prompts, the Timber Road
run, raids, hails, missions and talk alone.

On the road, a landing from more than 1 m or a knock above 25 km/h cracks a quarter of each crate aboard (three eggs)
and stains it, with the cue `radio.trade.crack`. A landing from more than 3 m with eggs aboard splashes the windscreen
for four seconds, drawn in code, and two wipers sweep and smear it (`radio.trade.splat`). Cans in the car cut its pull
off the line to four fifths; on the flatbed every load's weight joins Home Ground's. A drum in a burning car, or within
6 m of a blast, goes up (`radio.trade.drum.burst`): the drum is gone and the car takes the land's own knock, sideways
at 6 m/s, which costs no armour. A box of parts aboard makes a Road Rats checkpoint a tenth likelier to bring
somebody (the chance times 1.1, within the same bounds) and changes no other group's.

The car's load stands on its back deck, mounted on the car's model as the ember pot is, and the flatbed's ten stand on
the drawn truck's deck, three across. The work vehicle's view gains one read-only accessor, `deck()`, for that. The
sound aliases are in `src/world/radio/sounds/goods.js`, listed by `src/world/radio/sounds/index.js`; each names a sound
the game has, and `src/sound-bank.js` is not touched.

## What differs from the card

- The cues are `radio.trade.*`, not `open.trade.*` (the director's answer 1). Water is filled at a finished tank, not
  the well's pump (answer 3). The pickup keeps its room and carries nothing (answer 2).
- The car's load rides on its back deck, not its roof: the crossbow stands on the roof.
- The card's file list named `src/world/open/open-cues.js` and `src/sound-bank.js`; neither changed. It did not name
  the engine files the manners need: `src/arena/modes/world-job.js` (the part's view, the shove, the flatbed's weight,
  the pull), `src/game.js` (the pull cleared at a stage's start), `src/sim-scablands.js` (the drop of a landing), `src/sim-driving.js` (the pull), `src/render3d.js` (the
  riding loads), `src/town/view/work-vehicle-view.js` (the deck), `src/world/world-hud.js` (the prompt),
  `src/world/open/open-view.js` and `src/world/open/parts/checkpoints.js`. With the switch off they leave the game as
  it was: the landing's drop is noted and cleared within the same step, as the long fall already is, the pull is never
  set, no splash layer is made, and everything else is read only by the trade part, which is not given its view.

## Independent review

One reviewer read the whole change against the switch, the save and the part's rules, and found nothing wrong with
the switch off or with the save. With the switch on it found five things, all fixed in this round:

- The water's pull stayed on the car after the outing ended, so the next race or arena fight would have been driven
  at four fifths, with its time, credits and records saved that way. The pull is now cleared whenever an outing ends,
  however it ends, and at every stage's start; the suite leaves an outing with water aboard and starts a race.
- The car's back was measured with the flatbed's crates still in the riding group, so after a flatbed outing the car's
  load could float. It is now measured on the bare body, before anything of ours is mounted, and the ember pot is not
  counted either.
- The riding loads are now taken off before the renderer throws a car model away, and disposed with the renderer.
- A splash in an outing's last seconds could stay frozen on the result screen. The renderer now draws the splash,
  hides it at the start of every frame and shows it only while the outing is driven, and the layer is made only the
  first time a splash is drawn.
- A term for Wren's crates in the Timber Road's eggs read a field that never exists; her crates' food is already spent
  from the store when she is sent. The term is gone and the comment says why, so nobody counts those eggs twice.

## Changed assertions (rule 18)

`tools/test-feature-flags.mjs`: the switch count goes from 86 to 87 and the dev list gains `scablands-radio`.
`tools/test-open-shared.mjs`: the open land's pinned part order gains `trade` before `arcade`. Neither was loosened.

## Pictures

Sheet `docs/board/looks/radio-goods/round-1.jpg`, review beside it in `round-1-review.md`, captured by
`tools/scenarios/look-radio-goods.mjs` in a memory-only tab: the car with a crate of eggs on its back and the other
three loads set down beside it; a crate cracked twice, six eggs left and its sides stained; the windscreen splash two
seconds in, with the wipers across it; and the flatbed with ten loads on its deck. The scene also takes the car with a
drum and the car with a box of parts, kept in `.evidence/radio-goods/`.

## Checks

Run in the cloud on this branch, 9 December 2026, all passed:

- The four guards: core (804), test-replays (306 fingerprints, every replay as it was), test-combat-replays (12) and
  test-world-composition (65).
- The card's suite, `tools/test-radio-trade.mjs` (188 checks): the goods and each vehicle's room; the tap's every
  outcome, the shed's and the tank's direction, and reservation with the store and the tank unchanged; the crack, the
  splash and its frames, the pull, the drum and its shove; the Road Rats' tenth and no other group's; the boxes beside
  wrecks; the sound aliases name only sounds in the bank and `src/sound-bank.js` names none of them; the switch,
  Preview and the part order; the part alone through the open land (a held F is not a tap, getting in is not a tap,
  nothing while moving or while others are busy, each manner once); the look (the back deck measured without the boost
  flame, the flatbed's ten on the truck's deck, the stain, the back measured on a bare body, the splash layer made
  only when needed and hidden each frame); and the whole game in memory-only storage, switch off and on, with the
  player's profile and storage untouched and no pull left after the outing.
- The older suites the card names and those that name what changed: test-home-ground (7472), test-open-checkpoints,
  test-feature-flags (154), test-sound-bank, test-p4-audio, test-open-shared, test-open-roam-start, test-open-roam,
  test-town-vehicles, test-water-cannon and test-arcade-cabinet (303).
- test-board, test-boarding, test-repo-hygiene, test-repo-hygiene-rules and test-review-evidence.
- `npm run build`.
- The pictures' scene: 6 pictures, 0 warnings, 0 errors, memory-only saves.

## Left for later

- The cues play nothing until RADIO-SOUNDS-WIRE puts the radio's aliases in the bank.
- The drum has no source until RADIO-WANTS sells one, and eggs a crack spoils are spent only once RADIO-WANTS can sell a
  crate. Before a crate is sold, the Timber Road's packing must also count the crates riding: today only the trade
  part counts the Timber Road's eggs, not the other way round.
- Dace's pickup carries nothing until a card makes it drivable.
- The splash is drawn over the whole view, so it also shows in the chase camera, where it reads as egg on the lens.
- Not looked at: trade loads and Home Ground's own loads on the flatbed at once.
- A hand drive by Claude on the laptop, then Kyle and Gratian to try it.
