# RADIO-GOODS, rounds 1 and 2: eggs, water, fuel and parts as loads in the car and on the flatbed

Status: ready to merge

## Round 2 (9 December 2026)

Built by Claude (cloud) on `cloud/RADIO-GOODS`, on top of round 1, from the director's verdict on round 1's pictures.
The settled design is on the card under "Round 2". Everything is still behind `scablands-radio`.

- **The eggs burst on the car.** A big jump with eggs riding no longer draws anything over the screen in the chase,
  wide or back camera. Eight bits fly up and back out of the crate for a second, mostly shell and one in three a
  drop of yolk, timed from the splash's own clock. Five matte marks of yolk, each a yellow centre in a ring of egg
  white with a smear, land where a ray straight down meets the car's body around the crate, on the rear deck and the
  back window. The trade part keeps them as `yolk` (a seed, a count of bursts up to three, and the vehicle), never
  saved. Driving through water a quarter deep or more washes them off and says so; the end of the outing also ends
  them, since the part's state ends with the outing. On the flatbed the marks lie on its deck. The open-land view of the
  trade part gains the driving's `waterDepth`, read only.
- **The screen splash shows only in the hood view**, where the player looks out through the windscreen. It is smaller,
  matte and partly see-through: three or four splashes of white with a yellow centre, in flat colour, smeared and
  thinned by three wiper sweeps. The wipers are thin blades drawn only while they sweep, and the splashes never cover
  more than a third of the view. It is not drawn on foot, after the outing is settled, on the result screen, or in the
  flatbed, whose view has no hood camera.
- **Four jerry cans** replace the green block: each a body, a pressed cross, a handle on three posts and a cap, with
  gaps between them. Set down they stand in a row across; riding they stand two by two to fit the car's deck.
- **The box of parts** is now an open wooden crate with a gear, a coil spring and a pipe lying out over its rim, and
  nothing standing upright.

Files changed in round 2: `src/world/open/content/trade-goods.js` (the burst's numbers and the wash's line),
`src/world/open/trade-rule.js` (`landYolk`, `washesOff`), `src/world/open/parts/trade.js` (the yolk and the wash),
`src/arena/modes/world-job.js` (`waterDepth` in the part's view), `src/world/open/looks/trade-loads-look.js` (the
shells, the marks, the cans, the crate of parts, the hood splash), `src/render3d.js` (the splash only in the hood
view), `tools/test-radio-trade.mjs`, `tools/scenarios/look-radio-goods.mjs`, the card, and the sheet and review in
`docs/board/looks/radio-goods/`. No save, money or pay is touched: the yolk lives in the part's state, which is never
saved.

### Changed assertions in round 2 (rule 18)

Only in the card's own suite, `tools/test-radio-trade.mjs`. Round 1's checks of the splash drawn over every view (seven
blobs, the wipers from the first second, the layer shown in any driven view) are replaced by round 2's checks of the
design the director asked for: three or four splashes, never more than a third of the view over 120 seeds, four
screen shapes and every moment; three sweeps and no blade before the first; the splash only in the hood view and in
none of the others, nor on foot, settled, on the result screen or in the flatbed. Nothing else was loosened, and every
other check from round 1 stands. New checks: the shells' flight and the drops of yolk among them; the yolk landing,
adding up to three bursts and washing off in deep water but not shallow; the marks on the body, facing up, matte, kept
when the crate is set down and gone after a wash; the marks on the flatbed's deck; a new outing starting clean; four
cans with gaps, in a row set down and two by two riding; the crate of parts with a gear, a spring and a pipe over the
rim and nothing upright.

### Pictures, round 2

Sheet `docs/board/looks/radio-goods/round-2.jpg`, review beside it in `round-2-review.md`, captured from the game's own
chase camera: the loads beside the car, the cracked crate, the eggs burst on the car, and the flatbed with ten loads;
and a fifth picture from the hood view, with the splash on the windscreen and the wipers on their second sweep. The
scene checks that the chase camera shows no screen splash and that the hood view does.

### Checks, round 2

Run in the cloud on this branch, 9 December 2026, with current `integration/wasteland` already merged in; all passed:

- The four guards: core (804), test-replays (306 fingerprints, every replay as it was), test-combat-replays (12) and
  test-world-composition (65).
- The card's suite, `tools/test-radio-trade.mjs` (240 checks).
- The older suites from round 1: test-home-ground (7472), test-open-checkpoints, test-feature-flags (154),
  test-sound-bank, test-p4-audio, test-open-shared, test-open-roam-start, test-open-roam, test-town-vehicles,
  test-water-cannon and test-arcade-cabinet (303).
- test-board, test-boarding, test-repo-hygiene, test-repo-hygiene-rules and test-review-evidence.
- `npm run build`.
- The pictures' scene: 7 pictures, 0 warnings, 0 errors, memory-only saves.

## Round 1

Built by Claude (cloud), 9 December 2026, on `cloud/RADIO-GOODS`, from `origin/integration/wasteland`. The design is
on the card, `docs/board/cards/RADIO-GOODS.md`, with the director's three answers under "Claude answers, 9 December
2026". Everything is behind `scablands-radio` (dev, off), with `story-choices`; the shed and tank taps also need
`home-ground`. Preview turns `scablands-radio` on.

### What was built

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

### What differs from the card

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

### Independent review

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

### Changed assertions (rule 18)

`tools/test-feature-flags.mjs`: the switch count goes from 86 to 87 and the dev list gains `scablands-radio`.
`tools/test-open-shared.mjs`: the open land's pinned part order gains `trade` before `arcade`. Neither was loosened.

### Pictures

Sheet `docs/board/looks/radio-goods/round-1.jpg`, review beside it in `round-1-review.md`, captured by
`tools/scenarios/look-radio-goods.mjs` in a memory-only tab: the car with a crate of eggs on its back and the other
three loads set down beside it; a crate cracked twice, six eggs left and its sides stained; the windscreen splash two
seconds in, with the wipers across it; and the flatbed with ten loads on its deck. The scene also takes the car with a
drum and the car with a box of parts, kept in `.evidence/radio-goods/`.

### Checks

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

## Left for later, both rounds

- The cues play nothing until RADIO-SOUNDS-WIRE puts the radio's aliases in the bank.
- The drum has no source until RADIO-WANTS sells one, and eggs a crack spoils are spent only once RADIO-WANTS can sell a
  crate. Before a crate is sold, the Timber Road's packing must also count the crates riding: today only the trade
  part counts the Timber Road's eggs, not the other way round.
- Dace's pickup carries nothing until a card makes it drivable.
- Round 2: the hood splash and the burst on the car are judged from pictures only. A wash needs a river or the muddy
  hollow, and neither lies near the outings' usual roads; a hand drive will show whether players ever find one before
  the outing ends.
- Not looked at: trade loads and Home Ground's own loads on the flatbed at once.
- A hand drive by Claude on the laptop, then Kyle and Gratian to try it.
