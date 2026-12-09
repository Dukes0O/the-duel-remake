# RADIO-HOLDOUT-RULE

Built by Claude (cloud session, the radio's fight lane), 9 December 2026, on `cloud/RADIO-HOLDOUT-RULE`, with
`origin/integration/wasteland` merged in. The design is the card's (`docs/board/cards/RADIO-HOLDOUT-RULE.md`, its
Design section settled before the code) and `docs/story/the-radio.md`, section 5. This note lists what was built, what
differs from the card, each check and its result, the measurement, and the review.

Status: draft, waiting for the review.

## What was built

- **The rule.** `src/world/open/holdout-rule.js`, pure, with no graphics. `createHoldout({seed, group, difficulty,
  place, id})` makes a hold-out for one of three groups at a place with a heart, two or more approaches and its lamps.
  `stepHoldout(holdout, view, dt)` steps it in thirtieths of a second whatever `dt` is, and returns the new hold-out
  and its events. `holdoutPowers` gives the caller what the pick-ups do, and `holdoutStatus` the wave, the heart and
  the breath. Every draw is a named draw from the seed (`holdoutDraw`).
- **What the caller reports** through `view`: the car and the player, a wrecked car, a knock-out, the hits its
  weapons made (already scaled by the powers), lamps lit again, a held wrench or hammer, the favours owed nearby, the
  foods eaten, and an optional `move` that knows the place's solids.
- **The tables.** `src/world/open/content/holdouts.js`: the clock, the heart's bar, the retreat shares, thirteen rider
  kinds, the wave tables for the Road Rats, the Ash Men and the water men on each difficulty, Miss Pell's six cards,
  the six pick-ups, the sound ids and a test place.
- **The foot fight's table** gains one row, `wrecker`: walk 3.2 m/s, health 60, a strike of 20 at 1.2 m. No other row
  changes, and a check says so.
- **Sounds.** `src/world/radio/sounds/radio-holdout-rule.js` gives the six cues as aliases of sounds the game has
  (the bowl's horn and pick-up, a rider breaking off, Home Ground's power chime, a rider fight won and surrounded).
  `src/world/radio/sounds/index.js` is new, with one line for this card and a note on the form for the other radio
  cards. Every id starts `radio.` (`radio.holdout.horn` and the rest), as the director asked, and the design page's
  list of the radio's cues now reads `radio.` throughout. `src/sound-bank.js` is not touched; RADIO-SOUNDS-WIRE wires the index in.
- **The test.** `tools/test-radio-holdout.mjs`, with the measurement at its end.
- **The card.** Its Design section now gives the measured bar.

Nothing in the game calls the rule yet, so the game plays exactly as before. Its first caller, RADIO-HOLDOUT-HOME,
checks `scablands-radio`, which RADIO-GOODS declares. Nothing is saved.

## What differs from the card, and what the card left open

The card's section "Claude answers, 9 December 2026" records each pick. The first round asked eight questions in
`docs/board/questions/RADIO-HOLDOUT-RULE.md`; the director kept every pick, and the file is gone.

- **The heart's bar** is 1,300 on Easy, 1,170 on Medium and 1,040 on Hard, the card's 500, 450 and 400 scaled by 2.6.
  With the card's numbers the scripted player lost every Easy hold-out.
- **Medium and Hard** keep Home Ground's raid shares for retreat (0.3 and 0.2), as the card says, and the scripted
  player wins none of them. RADIO-HOLDOUT-HOME measures them again with the car's weapons.
- **Riders the card did not number:** the ram truck and the fuel bowser carry twice a buggy's health and go at 7 m/s;
  the ember hauler twice an Ash rider's; Ash riders are 100 health times the riders' armour; water pickups are
  buggies in health and pace; the bowser rams for 30 when the car is away.
- **Armour plate** drops from every wrecked car bigger than a bike, so the water men leave plates too.
- **The Ash Men's riders and throwers** wait 30 m out while a lamp burns. A thrower at the heart throws the foot
  fight's sack (24 at the difficulty's strength, every 3.2 s, from 7.2 m).
- **The shove** is reported to the caller as a push of 2.5 m/s toward the heart. The car is pinned when it is within
  6 m of the heart with a pickup against it.
- **The friends' crate** comes at the end of every wave but the last, whether the wave broke or ran to 68 s.
- **The clock.** The 40 s floor holds for the last wave too, so a win never comes before 190 s. A rider who has been
  leaving for 25 s is out of the fight wherever he is, so a caller's solids cannot hold a hold-out open. A wave of
  five or more comes by two approaches. Every distance is measured from the heart's edge.
- **The measurement's player** follows the Design's recipe, with four additions the director kept. The
  card's Checks name the raid probe's recipe; the Design's own recipe, with the brand swing of
  `tools/fight-wall-balance.mjs`, is the one used.

## Checks

| Check | Result |
| --- | --- |
| `node tools/test-radio-holdout.mjs` | to fill |
| The four guards with `test-radio-holdout` and `test-onfoot-weapons`, after the merge | to fill |
| `npm run build` | to fill |
| `node tools/test-board.mjs`, `node tools/test-repo-hygiene.mjs` | to fill |

## The measurement

To fill.

## The review

To fill.

## What is left

To fill.
