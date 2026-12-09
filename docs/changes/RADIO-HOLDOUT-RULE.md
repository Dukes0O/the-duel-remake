# RADIO-HOLDOUT-RULE

Built by Claude (cloud session, the radio's fight lane), 9 December 2026, on `cloud/RADIO-HOLDOUT-RULE`, with
`origin/integration/wasteland` merged in at cfb88a249. The design is the card's
(`docs/board/cards/RADIO-HOLDOUT-RULE.md`, its Design section settled before the code and brought up to date after the
review) and `docs/story/the-radio.md`, section 5. This note lists what was built, what differs from the card, each
check and its result, the measurement, the review and what is left.

Status: ready to merge.

## What was built

- **The rule.** `src/world/open/holdout-rule.js`, pure, with no graphics. `createHoldout({seed, group, difficulty,
  place, id})` makes a hold-out for one of three groups at a place with a heart, one or more approaches and its lamps.
  `stepHoldout(holdout, view, dt)` steps it in thirtieths of a second whatever `dt` is, and returns the new hold-out
  and its events. `holdoutPowers` gives the caller what the pick-ups do, and `holdoutStatus` the wave, the heart and
  the breath. Every draw is a named draw from the seed (`holdoutDraw`).
- **What the caller reports** through `view`: the car and the player, a wrecked car, a knock-out, the hits its
  weapons made (already scaled by the powers), lamps lit again, a held wrench or hammer, the favours owed nearby, the
  foods eaten, and an optional `move` that knows the place's solids. The rule reports back the riders' places and
  orders, the powers, and a push for the caller to give the car while the water men shove it.
- **The tables.** `src/world/open/content/holdouts.js`: the clock, the heart's bar, the retreat shares, thirteen rider
  kinds, the wave tables for the Road Rats, the Ash Men and the water men on each difficulty, Miss Pell's six cards,
  the six pick-ups, the sound ids and a test place with two approaches and three lamps.
- **The foot fight's table** gains one row, `wrecker`: walk 3.2 m/s, health 60, a strike of 20 at 1.2 m. No other row
  changes, and a check says so.
- **Sounds.** `src/world/radio/sounds/radio-holdout-rule.js` gives the six cues, `radio.holdout.horn`,
  `.wave.broken`, `.pickup`, `.third`, `.won` and `.lost`, as aliases of sounds the game has (the bowl's horn and
  pick-up, a rider breaking off, Home Ground's power chime, a rider fight won and surrounded).
  `src/world/radio/sounds/index.js` is new, with one line for this card and a note on the form for the other radio
  cards. `src/sound-bank.js` is not touched; RADIO-SOUNDS-WIRE wires the index in. As the director asked, every radio
  cue starts `radio.`, and the design page's list of the radio's cues now reads that way.
- **The test.** `tools/test-radio-holdout.mjs`, with the measurement at its end.
- **The card.** Its Design section gives the measured bar and the review's fixes, and its section "Claude answers,
  9 December 2026" records the director's answers to the first round's eight questions. The questions file is
  answered and removed.

Nothing in the game calls the rule yet, so the game plays exactly as before. Its first caller, RADIO-HOLDOUT-HOME,
checks `scablands-radio`, which RADIO-GOODS declares. Nothing is saved.

## What differs from the card, and what the card left open

The director kept all eight picks of the first round; the card's "Claude answers" section gives each one.

- **The heart's bar** is 1,300 on Easy, 1,170 on Medium and 1,040 on Hard, the card's 500, 450 and 400 scaled by 2.6.
  With the card's numbers the scripted player lost every Easy hold-out.
- **A crate that gets away** costs 6% of the bar, the card's 30 of 500 scaled with it: 78 on Easy.
- **Medium and Hard** keep Home Ground's raid shares for retreat (0.3 and 0.2), as the card says, and the scripted
  player wins none of them. RADIO-HOLDOUT-HOME measures them again (see "What is left").
- **Riders the card did not number:** the ram truck and the fuel bowser carry twice a buggy's health and go at 7 m/s;
  the ember hauler twice an Ash rider's; Ash riders are 100 health times the riders' armour; water pickups are
  buggies in health and pace; the bowser rams for 30 when the car is away.
- **Pick-ups** drop once from a rider who is wrecked or turns for home: a plate from every car bigger than a bike,
  spikes from one bike in three, a rocket crate from the ram truck as well, and lamp oil from every Ash man on foot.
  The card said wrecked only; on Easy almost every rider turns for home before he is wrecked, so the player would
  never have seen a pick-up.
- **The Ash Men's riders and throwers** wait 30 m out while a lamp burns, for 30 s at most. A thrower at the heart
  throws the foot fight's sack (24 at the difficulty's strength, every 3.2 s, from 7.2 m). A lamp's smothering
  starts again when nobody is at it, as on the fourth night.
- **The shove** is reported to the caller as a push of 2.5 m/s toward the heart. The car is pinned when it is within
  6 m of the heart with a pickup against it, and each second pinned is an event. A pickup whose shove has pinned
  nothing for 8 s rams the heart once before he tries again.
- **The friends' crate** comes at the end of every wave but the last, whether the wave broke or ran to 68 s.
- **The clock.** A wave broken at any time gets its full 10 s of breath. The 40 s floor holds for the last wave too.
  At the last wave's 68 s every rider still standing, from any wave, turns for home, and a rider who has been leaving
  for 20 s is out of the fight wherever he is. A hold-out that no knock-out settles lasts at most 3 × 78 + 88 = 322 s
  on Easy, 400 s on Medium and 478 s on Hard, and a win comes no sooner than 190 s. A wave of five or more comes by two
  approaches. Every distance is measured from the heart's edge.
- **The measurement's player** follows the Design's recipe, with the four additions the director kept. The card's
  Checks name the raid probe's recipe; the Design's own recipe, with the brand swing of
  `tools/fight-wall-balance.mjs`, is the one used.

## Checks

| Check | Result |
| --- | --- |
| `node tools/test-radio-holdout.mjs` | 225 checks passed |
| `node tools/run-tests.mjs --jobs 4 --filter core --filter test-replays --filter test-combat-replays --filter test-world-composition --filter test-radio-holdout --filter test-onfoot-weapons`, after the merge | 6 passed, 0 failed (core 804, replays 306, combat replays 12, world composition 65) |
| `npm run build` | passed |
| `node tools/test-board.mjs` | 656 checks passed |
| `node tools/test-repo-hygiene.mjs` | passed |

The test covers each of the card's checks: each wave larger than the one before, a cleared wave bringing the next
after the breath, the heart at nothing losing, a wrecked car going on on foot, a knock-out settling the fight at that
moment, each pick-up stacking to three and no further with its third doing its thing, the friends' crate only below
half, a whistle spending one favour once, the same seed and inputs giving the same fight whatever the caller's step,
and every hold-out lasting three to eight minutes. It also checks each of the review's cases below, the wrecker's row
and the other rows of the foot fight's table, the sounds against the sound bank, and that nothing in the game calls
the rule yet.

## The measurement

**The player.** Road Rats at the test place, seeds 1 to 100 on each difficulty. He drives at the nearest rider who is
not leaving (a bike with a crate always counts) at up to 20 m/s with 6 m/s² of pull, turning at most 1.5 rad/s and
lifting off to 8 m/s when his aim is more than 0.6 rad off. His aim is updated every quarter second, without leading,
and is off by a seeded ±0.08 rad. A ram lands within 2.5 m at a closing speed over 40 km/h, does the arsenal's ram
damage (0.2 a km/h times the spikes, at most 80), and drops the car to 0.3 of its speed; a rider can be rammed once a
second. When a man on foot reaches the heart the player parks 4 m from it on that side, gets out (0.4 s below
40 km/h), runs at 5 m/s, swings the brand with a seeded reaction of 0.03 to 0.18 s and a seeded error of ±1.35 rad,
and gets back in (0.6 s within 3.5 m) when the heart is clear. In a breath he mends while the heart is below 60%. He
takes the pick-ups he passes over and lets a shove push his car. No rockets, no foods, no friends.

**The counts** (`node tools/test-radio-holdout.mjs`):

| Difficulty | Won of 100 | Fight lengths | Lost to rams, prying, crates (average) | Pick-ups a fight |
| --- | --- | --- | --- | --- |
| Easy | 64 | 176 to 258 s | 774, 174, 213 | 4.9 |
| Medium | 0 | 162 to 212 s | 605, 152, 420 | 0.6 |
| Hard | 0 | 127 to 156 s | 750, 0, 312 | 0.3 |

On Easy the player takes on average 2.5 plates, 1.9 spikes and 0.5 rocket crates a fight. He makes the ram truck turn
for home in 53 fights and wrecks Lug in 21. Of the 64 wins, 15 break the last push outright and 49 last until the
last wave's 68 s sends it home.

**How firm 64 is.** With Easy's bar at 1,200 the player wins 45, at 1,250 52, at 1,300 64, at 1,350 75 and at 1,400
81, so the band of 55 to 70 runs from about 1,265 to 1,330. The reviewer found other seeds give much the same (63, 68,
64 and 61 for seeds 1 to 400 in hundreds, before the fixes) and most of the player's settings keep him in or near the
band. Two settings are steep: his turn rate (1.4 rad/s gave 33 wins and 1.6 gave 74, before the fixes) and the last
wave's 68 s. The game's own car turns at most 1.35 rad/s in the open land (`src/config.js`, `yawRate`), so
RADIO-HOLDOUT-HOME must measure Easy again with the real car.

**The other groups,** not measured by the card, with the same Road Rats player (`--all-groups`): the Ash Men win 0 on
every difficulty, because he never fights a smotherer at a lamp; the water men win 80 on Easy and 0 on Medium and
Hard.

## The review

One independent review of the numbers (a fresh Claude agent given the card, the code and the borrowed tables, not my
conclusions). It ran the measurement, tried the player's settings and other seeds, and tried to break the rule.
Findings and what was done:

| Finding | Done |
| --- | --- |
| Must fix: a rider left over from an earlier wave could hold a hold-out open for ever once the last wave broke | Fixed: at the last wave's 68 s every rider still standing turns for home. Checked with an Ash rider and a Rats buggy held 30 m out (under the old rule the fight was still going at 900 s; under the new one it ends at 239 s) |
| Pick-ups almost never appeared on Easy (0.02 a fight), because riders turned for home before they were wrecked | Fixed: a rider sheds his drop once, wrecked or turning for home. The player now takes 4.9 a fight on Easy |
| A car kept 6 to 25 m from the heart made the water men harmless | Fixed: a shove that pins nothing for 8 s is given up for one ram |
| Lighting the lamps again and again made the Ash Men harmless | Fixed: their riders and throwers wait 30 s at most. Kyle's kept rule, relighting from the lamp's ring, is unchanged |
| Smothering never started again | Fixed, as on the fourth night |
| The breath could be cut short by the 68 s rule | Fixed: a broken wave always gets 10 s |
| A stolen crate cost 2.3% of the bar | Fixed: 6% of the bar, the card's 30 of 500 |
| Pin damage told the caller nothing | Fixed: one event a second |
| Riders cannot be hit before they set off | Written in the rule for its caller: a rider whose order is `waiting` is not in the place, and the caller draws none of them |
| The spikes' power includes the arsenal's own spiked ram | Written in the rule: the caller uses it in place of the car's own spiked bonus |
| A knock-out in a breath wins the whole hold-out, as the card says, where Home Ground's raid wins a knock-out only with every raider gone | Left as the card says; a question for the director, below |
| Medium and Hard at 0 of 100 | The reviewer agrees with the director's pick: no single number fixes it now, and RADIO-HOLDOUT-HOME holds the targets |

The reviewer's verdict: fit to merge as design numbers once the hold-out that never ended was fixed, which it is.

## What is left

- **RADIO-HOLDOUT-HOME** (the next card in this lane) measures again in the real game. It ends with a steady player,
  using the car's weapons and the launcher, who wins Medium about four times in ten and Hard about two in ten, while
  Easy stays near six in ten (the director, 9 December 2026). That card also checks by hand that a child can make the
  ram truck turn, and lets the Ash riders harry the player from their ring if a hand drive shows the wait is dull.
- **A knock-out in a breath** settles the whole hold-out as a win, as the card says. Home Ground's raid counts a
  knock-out as a win only when every raider is gone. A question for the director before RADIO-HOLDOUT-HOME.
- **The Ash Men and the water men** have no measured target on this card. The same player loses every Ash Men
  hold-out, because he never fights at a lamp; RADIO-HOLDOUT-HOME's steady player should fight smotherers there.
- **Lug's respect** from the Salt Mile (his buggy breaks off once in a Road Rats' hold-out, `the-radio.md` section 11)
  is a later card's.
- **The other radio cards** (RADIO-GOODS, RADIO-LOOKOUT, RADIO-RIM, RADIO-WANTS) still name their cues `open.*`; each
  lane renames its own to `radio.*` when it builds, as the design page now says.
- **A hand drive** of the hold-out comes with RADIO-HOLDOUT-HOME, the first card that draws it.
