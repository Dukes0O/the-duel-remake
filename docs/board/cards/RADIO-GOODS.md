# RADIO-GOODS

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's trade lane, one Claude cloud session, which goes on to RADIO-WANTS and then, once
RADIO-CALLS has merged, to RADIO-LOOKOUT, RADIO-RIM and RADIO-WATCH-LINE.
Kyle reads the one-page summary at the top of `docs/story/the-radio.md` before this card starts.

Kyle, 8 December 2026: a player runs an errand, a box of eggs down to Dot's diner. The design is
`docs/story/the-radio.md`, section 3.1. This card makes the four goods into loads a player can pack, carry and lose
on the road. Nothing is bought or sold yet (RADIO-WANTS makes the price lists), so nothing here touches pay or the
save. The loads are also what the first watchtower is built from: the box of parts off a wreck and a drum of fuel.

## What is settled

- **Four loads:** a crate of 12 eggs (80 kg, the Timber Road crate as it is), four 20-litre cans of water in a crate
  (80 kg), a 200-litre drum of fuel, and a box of parts. Their numbers live in one content file.
- **Where they come from in this card.** Eggs are packed at Home Ground's finished shed with one short F tap, as the
  Timber Road packs them. Water is filled at Home Ground's finished tank with one tap, four cans from the tank's litres.
  A box of parts lies beside every buggy wrecked in a won checkpoint fight in the open land, in addition to its scrap.
  The drum comes with RADIO-WANTS, because it is bought.
- **Carrying.** The car carries one load, the borrowed flatbed ten, Dace's pickup four. One short F tap beside a load
  puts it in or takes it out, as Home Ground's one-press pickup does. A load is drawn where it rides.
- **Manners.** Eggs: a landing from more than about a metre, or a knock above 25 km/h, cracks a quarter of the crate,
  with a stain on the crate and the cue `radio.trade.crack`. A big jump with eggs aboard splashes the windscreen yellow
  and the wipers smear it (`radio.trade.splat`), drawn in code. Water: the car is slower off the line. A drum hit by
  fire or a rocket goes up (`radio.trade.drum.burst`): the load is gone, the car is shoved sideways, nobody is hurt.
  Parts: an armed checkpoint of the Road Rats is a tenth likelier to bring somebody while the car carries a box.
- **Nothing is saved.** Eggs and water are reserved in Home Ground's store and tank while they ride, as Timber Road
  food is reserved, and go back when the outing ends unsold. A box of parts left in a vehicle at the outing's end
  goes into Home Ground's store as 10 scrap, half its set price, once RADIO-WANTS has set prices; until then it is
  dropped where it lies and is gone, which costs nothing earned. This card names no price.
- **Behind the switch** `scablands-radio` (`dev`), as well as `story-choices` and, for the Home Ground taps,
  `home-ground`.

## Design (Claude, 9 December 2026)

Settled before the code, from the code as it stands, and brought up to date with what was built. The three open
points are answered below, under "Claude answers, 9 December 2026".

- **The goods** live in `src/world/open/content/trade-goods.js`: for each good its words, its weight and what it is
  made of (12 eggs, 80 litres in four cans, 200 litres, a box), and each vehicle's room: the car 1, the flatbed 10,
  Dace's pickup 4. The pickup is a drawn prop today, so its room waits for the card that lets him drive it.
- **Rules** in `src/world/open/trade-rule.js`, pure: room, what is free to pack, a tap, a crack, a drum going up, the
  weight a load adds. **The part**, `src/world/open/parts/trade.js`, runs after Home Ground's and before the arcade's.
  Its loads live only in the part's own state, which is never saved, and it writes nothing to the world or to Home
  Ground's record.
- **The tap.** From the driver's seat of the car or the flatbed, stopped (under 2 km/h), a short F tap (a press begun
  in the seat and let go within 0.4 s, so the hold that gets in or out is never a tap) does the first of these that
  applies:
  1. a load lying within 4 m goes in, if there is room;
  2. at Home Ground's finished shed (within 6 m of its door) a crate of eggs is packed, if 12 eggs are free; at a
     finished tank (within its reach of 8 m) four cans are filled, if 80 litres are free. The shed and the tank keep a
     direction: taps pack until the vehicle is full or the store runs short, then each tap puts one crate back into
     the store or the tank until none of theirs rides, and then taps pack again;
  3. otherwise the last load in comes out and lies on the vehicle's right. The HUD offers this only after a second
     stopped, so a stop at a gate does not ask every time.
  The tap is left to the others, and the trade part does nothing with it, while Home Ground shows a prompt of its own
  (its loot, its loads, the drill), while the Timber Road run or a raid is on, while a checkpoint hails the car, while a
  mission is under way and while somebody is talking.
- **Reserved, never taken.** Free eggs are the store's eggs less those in the Timber Road's cargo and less 12 for
  each crate of eggs out of the store, riding or lying. Free water is the tank's litres less 80 for each crate of cans.
  Nothing is taken from the store or the tank, so at the end of an outing everything is where it was. Eggs a crack
  spoils are spent only once RADIO-WANTS can sell a crate. A box of parts is dropped and gone at the end of the outing.
- **A box of parts** lies beside each buggy wrecked in a won checkpoint fight (the fight's `riderFight` event, at the
  wrecks the road still shows), in addition to the fight's scrap.
- **Eggs crack** when the car lands from more than 1 m (the land's own free drop) or takes a knock above 25 km/h:
  each crate aboard loses a quarter of its eggs (three), once a step, and its side is stained. The view gets one new
  field for this, the drop of a landing on this step, beside the hit it already has. **A big jump** (a landing from
  more than 3 m, the land's long fall) with eggs aboard splashes the windscreen: yellow blobs drawn in code over the
  window, and wipers that sweep and smear them for four seconds.
- **Water** in the car makes it slower off the line: its acceleration is four fifths while cans ride. On the flatbed,
  every load's weight joins Home Ground's on the truck, which already slows it.
- **A drum goes up** when the car is burning (the flamer's `burning` effect) or a blast lands within 6 m of it: the
  drum is gone, the car is shoved sideways at 6 m/s, and the trade part takes no armour. The drum itself comes with
  RADIO-WANTS; this card makes its rule and checks it.
- **Parts draw the Road Rats.** `arrivalChance` takes one more argument; a box aboard makes a checkpoint held by the
  Road Rats a tenth likelier (the chance times 1.1, within the same bounds), and changes no other group's.
- **Drawn** by `src/world/open/looks/trade-loads-look.js`. The open view's list draws the loads lying on the ground.
  The renderer draws the windscreen splash, a layer over the view drawn in code, only while the outing is driven, and
  mounts the loads riding, as it does the ember pot: the car's one load on its back deck, 0.9 m in from the back of the body, clear of the crossbow on
  the roof; the flatbed's ten on the drawn truck's own deck, three across, which the work vehicle's view now hands out
  read-only. A cracked crate carries a yolk stain on both long sides.
- **What the land tells the part.** The world job hands the trade part a view of its own (the vehicle, the heading,
  the drop of a landing on this step, whether the car burns, the blasts, the Timber Road's eggs, and whether Home
  Ground, a hail or a mission is busy). The Scablands' landing records the drop; a drum's shove is the knock the land
  already has, which takes no armour; the flatbed's weight joins Home Ground's; and the car's acceleration takes the
  water's four fifths. The pull is cleared when the outing ends, however it ends, and at every stage's start.
- **Sounds** are written as aliases of sounds the game has in `src/world/radio/sounds/goods.js`, listed in
  `src/world/radio/sounds/index.js` (the director's change of 9 December: no radio card edits `src/sound-bank.js`).
  The cues are named `radio.trade.*`, not `open.trade.*`, so the open land's audio checks stay as they are until
  RADIO-SOUNDS-WIRE puts the radio's sounds in the bank. Until then a cue plays nothing, as the land already does for a
  cue the bank lacks.
- **Behind** `scablands-radio` (dev) and `story-choices`; the shed and tank taps also need `home-ground`. Preview turns
  `scablands-radio` on.

## Claude answers, 9 December 2026

The director answered the three points asked while settling the design. All three picks stand.

1. The radio's cues are named `radio.*` (`radio.trade.crack`, `radio.trade.splat`, `radio.trade.drum.burst`). The
   fight lane uses the same prefix.
2. Dace's pickup keeps its room of four and carries nothing until a card makes it drivable.
3. Water is filled at a finished tank, within 8 m, from the tank's litres.

## Round 2 (the director's verdict on round 1, 9 December 2026)

Round 1 merges behind `scablands-radio`; the card stays open for this round. The director judged round 1 at the chase
camera, as the player sees it: the cracked crate passes (4/5) and so does the flatbed with ten loads (4/5). The
windscreen splash (1/5) read as lights or a fault, not as egg; the four cans (3/5) read as one green block; the box of
parts (2/5) read as a dynamite plunger. Settled before the code:

- **Eggs burst on the car, in the chase and wide views.** A big jump (a landing from more than 3 m) with eggs riding
  in the car throws eight bits out of the crate, mostly shell with a few drops of yolk. They fly up and back over
  about a second, turning, and are gone; they are drawn from the splash's own four-second timer, so nothing new is
  kept for them. Yolk lands on the car: five matte marks, each a yellow centre in a ring of egg white with a smear
  running down from it, laid where a ray straight down meets the body, on the rear deck and the back window around
  the crate. Nothing on them shines or glows. The marks stay in the part's state (`yolk`, a seed and a count of
  bursts, never saved) until a wash: driving through water at least a quarter deep, which the driving already
  measures in a river or the muddy hollow (`waterDepth`), says "The water washes the egg off the car." and clears
  them. The end of the outing also clears them. A second big jump adds five more marks, up to three bursts. On the
  flatbed the shells fly from its crates and the marks lie on its flat deck around them.
- **The screen splash is drawn only in the hood view**, the view that looks out over the bonnet. In the chase and wide
  views there is none. In the hood view it is smaller, matte and partly see-through: three or four splashes, each egg
  white that the road shows through with a yellow yolk in its middle, in flat colour with no glow. The wipers sweep
  three times in the four seconds, and each sweep smears and thins what it crosses. The wipers are drawn short and
  thin from the bottom edge, and only while they sweep. The splashes together never cover more than a third of the
  view.
- **Four jerry cans.** The crate of water is four separate 20-litre jerry cans with gaps between them, each with its
  handle on top, its cap and the pressed cross on its sides, each turned a little, and no crate around them. Riding,
  they stand two by two to fit the deck; set down, they stand in a row across, so that all four show from behind the
  car.
- **The box of parts** is an open wooden crate with a gear, a coil spring and a length of pipe lying over its rim. No
  rod stands up out of it.
- **Pictures.** A new sheet from the game's own chase camera, with the same four panels: the loads beside the car,
  the cracked crate, the eggs burst on the car (shells in the air and yolk on the deck and back window) and the
  flatbed with ten loads. A fifth panel shows the splash in the hood view.
- **Checks** added to `tools/test-radio-trade.mjs`: the screen splash only in the hood view; its splashes never cover
  more than a third of the view at any moment, and the wipers sweep three times; the shells' flight; the yolk marks
  land on the body; driving through water washes them off, and the end of the outing clears them; four cans stand
  apart; the parts crate has a gear, a spring and a pipe and nothing standing upright.

## Files

New: `src/world/open/trade-rule.js`, `src/world/open/content/trade-goods.js`, `src/world/open/parts/trade.js`,
`src/world/open/looks/trade-loads-look.js`, `src/world/radio/sounds/goods.js`, `src/world/radio/sounds/index.js`,
`tools/test-radio-trade.mjs`, `tools/scenarios/look-radio-goods.mjs`. Changed: `src/world/open/parts.js` (one line),
`src/feature-flags.js`, `start-preview.bat`, `src/world/open/checkpoint-rule.js` (the load's term in `arrivalChance`),
`src/world/open/parts/checkpoints.js`, `src/arena/modes/world-job.js` (the part's view, the shove, the weight, the
pull), `src/game.js` (the pull cleared at a stage's start), `src/sim-scablands.js` (the landing's drop), `src/sim-driving.js` (the pull), `src/world/world-hud.js` (the
prompt), `src/world/open/open-view.js`, `src/render3d.js` (the riding loads), `src/town/view/work-vehicle-view.js`
(the deck, read-only). `src/sound-bank.js` is not touched.

## Checks

- `tools/test-radio-trade.mjs` (new): each vehicle's room; packing reserves eggs and water and the end of an outing
  returns them; a hard landing cracks a quarter of a crate; a drum hit by fire is gone and the driver is unhurt; a box
  of parts raises a Road Rats checkpoint's chance by a tenth and no other group's.
- The older suites that name what changes: `tools/test-home-ground.mjs`, `tools/test-open-checkpoints.mjs`,
  `tools/test-feature-flags.mjs`, `tools/test-sound-bank.mjs`.
- The off-switch set (rule 23): the four guards, the suites above, `npm run build`.
- Pictures for Claude's look, named in the change note: a crate of eggs, four cans, a drum and a box in the car and
  on the flatbed, a cracked crate, and the windscreen splash.

## How this lane works

- Branch `cloud/RADIO-GOODS` from `origin/integration/wasteland`, once the cards it needs have merged. Push that
  branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-GOODS.md` for each round: what was built, what differs from the card, each check and its
  result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
