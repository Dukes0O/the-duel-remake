# RADIO-HOLDOUT-RULE

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's fight lane, one Claude cloud session, which goes on to RADIO-HOLDOUT-HOME, RADIO-CALLS and
RADIO-CALLS-PLACES. Kyle reads the one-page summary at the top of `docs/story/the-radio.md` before this card starts.

Kyle, 8 December 2026: Gratian loves intense battles, the Scrap Dome, Show Night and the waves that never stop. The
design is `docs/story/the-radio.md`, section 5. This card writes the hold-out's rule and tables with no drawing, and
measures it. Its numbers are design numbers, so it gets one independent review.

## What is settled

- **A plain rule** that reads no graphics and steps at 30 Hz: a heart with a bar, two or three approaches, waves from
  a table, riders who come by the approaches, pick-ups that drop, and an end. Every draw is a named draw from the
  seed.
- **Waves:** Easy 4 waves of 2, 3, 5 and 7 riders; Medium 5 of 2, 3, 5, 6 and 8; Hard 6 of 3, 4, 5, 7, 8 and 10. Ten
  seconds of breath between waves. The last wave is the last push, with the group's heaviest machine and one named
  rider. A hold-out lasts between three and eight minutes of rule time on every difficulty.
- **Riders are the game's own:** Home Ground's raid bikes and buggy with their Easy retreat at a fifth of health, the
  riders' cars of `rider-rule.js`, and the foot fight's men. One row is added to the foot fight's table, `wrecker`, a
  Road Rat on foot with a crowbar: walk 3.2 m/s, health 60, a strike of 20 at 1.2 m, going for the heart. No row that
  exists is changed.
- **Three groups:** the Road Rats (bikes grab goods and can be chased down; buggies ram the heart; wreckers pry), the
  Ash Men (lamps first, as on the fourth night, then the heart), and the water men (pickups that shove and box in,
  never shoot; a printed card read before each wave).
- **The heart** can be mended in a lull by holding the wrench or the hammer on it, at the rate a fence panel is
  mended.
- **Pick-ups:** armour plate, spikes, rocket crate, pie, lamp oil and a friend's whistle, with what each does and the
  third step of each, as the design's table says. The friends' crate comes when the heart is below half at the end of
  a wave. A power food eaten in a hold-out lasts until it ends. All of it ends with the fight.
- **The end:** won when the last wave's riders are wrecked or more than 60 m off with the heart standing; lost when
  the heart breaks, or when the player is knocked out on foot with riders at the heart. A wrecked car leaves the
  player fighting on foot.
- **Behind** `scablands-radio`. Nothing is saved.

## Design (settled 9 December 2026, before the code)

- **What the rule owns, and what its caller owns.** `stepHoldout(holdout, view, dt)` owns the heart's bar, the
  waves and the breath, where every rider is and what he does, the lamps, the pick-ups on the ground and in hand, and
  the end. It steps in thirtieths of a second whatever `dt` it is given. The caller (RADIO-HOLDOUT-HOME first) owns
  the bodies, the weapons and the drawing. Each tick it reports where the car and the player are, whether the car is
  wrecked or the player knocked out, what the player's weapons did to riders (`view.hits`, already scaled by the
  powers below), lamps relit, a held mending tool, favours owed nearby and foods eaten. It reads back the riders'
  places and the powers. Movement is in a straight line unless the caller gives a `view.move` that knows the place's
  solids. Nothing in the game calls the rule yet; its first caller checks `scablands-radio`, which RADIO-GOODS
  declares, so this card does not touch `src/feature-flags.js`.
- **A wave's clock.** A horn sounds from the wave's approach, and 3 s later its riders set off from the approach's
  start, 80 m from the heart, spread evenly over the next 20 s. A wave is broken when each of its riders is wrecked
  or more than 60 m off. The breath of 10 s starts when the wave is broken, but never sooner than 40 s after its
  horn. If a wave is still unbroken 68 s after its horn, the next horn sounds anyway and its riders stay. The last
  wave has no next: at its 68 s every rider still standing, from any wave, turns for home, and a rider who has been
  leaving for 20 s is out of the fight wherever he is. So a hold-out that is not settled by a knock-out lasts about
  190 to 320 s on Easy, 240 to 400 on Medium and 290 to 480 on Hard.
- **Who does what, in numbers.** Bikes ride at 7 m/s, take a crate at the heart in 2 s and ride out with it; a crate
  that gets 60 m away takes 6% of the heart's bar (78 on Easy), and a bike wrecked with it drops it unharmed. Buggies
  ride at 9 m/s and ram the heart for 25, back off 12 m and come again. The Road Rats' ram truck (drawn as the Rats'
  flatbed) rams for 60. Wreckers walk at 3.2 m/s and pry at the heart with the foot fight's strike of 20, its windup
  and its recovery. The Ash Men put out lamps first (4 s within 2 m, as on the fourth night), and their riders, their
  ember hauler and their throwers go for the heart only when every lamp is out, or after waiting 30 s; a smotherer
  with no lamp left pries like a wrecker, and a lamp's smothering starts again when nobody is at it. The water men's
  pickups never shoot: with the car within 25 m of the heart they push it against the heart, and while the car is
  pinned within 6 m of it the heart loses 8 a second; otherwise they ram it for 15. A pickup whose shove has pinned
  nothing for 8 s rams the heart once before he tries again. Health comes from Home Ground's raid (bikes and buggies),
  the foot fight's table (men on foot) and the riders' armour by difficulty (Ash cars). Every rider turns for home
  when his health falls to the raid's retreat share for the difficulty (Easy after losing a fifth); the named rider
  never does.
- **The last push's machine and name.** The Road Rats bring the ram truck and Lug in his buggy; the Ash Men the ember
  hauler and Clinker on foot; the water men the fuel bowser and Miss Pell in a pickup, reading her card through a
  loudhailer. Miss Pell's card is read before every water men's wave, one card a wave, from the content file.
- **The heart's bar** is 1,300 on Easy, 1,170 on Medium and 1,040 on Hard: the 500, 450 and 400 first written here,
  scaled by the measurement until Easy was won about six times in ten (`docs/changes/RADIO-HOLDOUT-RULE.md`). Holding
  the wrench or the hammer within 3.5 m of it (the wrench's reach) mends it at a fence panel's rate: a panel is 3 s of
  hammering, and a panel's worth of heart is 30.
- **Pick-ups.** A rider sheds what he carries once, when he is wrecked or turns for home: every car bigger than a
  bike an armour plate, one bike in three spikes (a named draw), the ram truck a rocket crate as well, and every Ash
  man on foot lamp oil. The
  friends' crate (a rocket crate and a pie) lands 6 m from the heart at the end of a wave if the heart is below half,
  and the first one also holds a whistle when a people within 1.5 km owes a favour. Taken within 3 m of the car's
  middle or 1.5 m of the player on foot, by the way the design's table says. Each kind stacks to three: plates take
  a quarter off each knock the car takes (0.75, 0.56, 0.42), spikes add half a ram each (1.5, 2, 2.5; the first is
  the arsenal's own spiked ram), each rocket crate fills the launcher and adds one rocket, each pie fills the
  player's health, and each lamp oil makes the brand and the Hand Flamer a third hotter. The third of a kind sets its
  over-the-top moment for the caller to show. A fourth is left lying.
- **Over.** Won when the last wave is broken with the heart standing. Lost when the heart reaches nothing, or at a
  knock-out on foot with a rider within 12 m of the heart; a knock-out with none there is a win settled at that
  moment. A wrecked car changes nothing but the ways a pick-up can be taken. Foods eaten in the fight are listed so
  the caller keeps them until it ends. Nothing is saved; the favour a whistle spends is an event for the caller.
- **Sounds.** The rule names `radio.holdout.horn`, `.wave.broken`, `.pickup`, `.third`, `.won` and `.lost`. Their
  aliases, on sounds the game has, are in `src/world/radio/sounds/radio-holdout-rule.js`, with one line in
  `src/world/radio/sounds/index.js` (the director's plan of 9 December: no radio card edits `src/sound-bank.js`).
- **The measurement's player.** Road Rats, a test place with two approaches, 100 seeds a difficulty. He drives at the
  nearest rider that is not leaving at up to 20 m/s, turning at most 1.5 rad/s, his aim updated every 0.25 s without
  leading and off by a seeded ±0.08 rad. A ram lands within 2.5 m at a closing speed over 40 km/h and does the
  arsenal's ram damage (0.2 a km/h, at most 80). When a wrecker reaches the heart he gets out and swings the brand,
  with a seeded reaction of 0.03 to 0.18 s and a seeded swing error of ±1.35 rad (the recipe of
  `tools/fight-wall-balance.mjs`), and gets back in when the heart is clear. In a breath he mends below 60%. He takes
  pick-ups he passes over. No rockets, no foods, no friends.

## Claude answers, 9 December 2026

The director read the eight questions this card raised in its first round and kept every pick:

- **The heart's bar** is scaled, and every blow to the heart stays as designed: 1,300 on Easy, 1,170 on Medium and
  1,040 on Hard.
- **Medium and Hard** keep Home Ground's raid shares for retreat and the bar's ratio for now. No wins in 100 on Medium
  is a warning, not a result. RADIO-HOLDOUT-HOME ends with a steady player, using the car's weapons and the rocket
  launcher, who wins Medium about four times in ten and Hard about two in ten, while Easy stays near six in ten. Those
  targets go into RADIO-HOLDOUT-HOME's "done when" when that card starts.
- **Riders the card did not number** borrow rows the game has: the ram truck and the fuel bowser carry twice a buggy's
  health at 7 m/s, the ember hauler twice an Ash rider's, Ash riders 100 times the riders' armour, water pickups a
  buggy's health and pace, and the bowser rams for 30.
- **Armour plate** comes from every car bigger than a bike (when, the Design's pick-ups say).
- **The Ash Men's riders and throwers** wait 30 m out until the last lamp is out.
- **The shove** is a push the rule reports and the caller applies, 2.5 m/s toward the heart; pinned within 6 m, the
  heart loses 8 a second.
- **The friends' crate** comes at the end of every wave but the last, broken or run to 68 s.
- **The measurement's player** lifts off to 8 m/s to turn, parks on the side where the men are, always chases a bike
  with a crate, and lets a shove push his car.
- **Sound names.** Every radio cue starts `radio.` (`radio.holdout.*`, as the trade lane's `radio.trade.*`), so the
  open land's audio suite is not asked about them before RADIO-SOUNDS-WIRE.

## Files

New: `src/world/open/holdout-rule.js`, `src/world/open/content/holdouts.js` (the waves, the groups, the pick-ups),
`tools/test-radio-holdout.mjs`. Changed: `src/world/jobs/foot-fight-rule.js` (the `wrecker` row only).

## Checks

- `tools/test-radio-holdout.mjs` (new): each wave is larger than the one before; clearing a wave brings the next
  after the breath; the heart at nothing loses; a wrecked car goes on on foot; a knock-out settles the fight at that
  moment; a pick-up stacks to three and no further, and its third step does its thing; the friends' crate comes only
  below half; a whistle spends one favour once; the same seed and inputs give the same fight; every hold-out lasts
  three to eight minutes of rule time.
- **The measurement:** a scripted player with a child's aim (the recipe of `tools/test-home-ground.mjs`'s raid probe:
  aim updated every quarter second without leading, seeded yaw and pitch errors) plays one Road Rats hold-out on
  seeds 1 to 100. Easy wins between 55 and 70. Medium and Hard are reported. The recipe and the counts go in the change
  note.
- The older suite that names the foot fight's table runs by name: `tools/test-onfoot-weapons.mjs`. The on-foot
  balance run is not needed, because no row that exists changes.
- The off-switch set (rule 23): the four guards, the suites above, `npm run build`. One independent review of the
  numbers.

## How this lane works

- Branch `cloud/RADIO-HOLDOUT-RULE` from `origin/integration/wasteland`, once the cards it needs have merged. Push
  that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-HOLDOUT-RULE.md` for each round: what was built, what differs from the card, each check
  and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
