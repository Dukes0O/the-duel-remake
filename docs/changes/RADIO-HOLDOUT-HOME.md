# RADIO-HOLDOUT-HOME

Built by Claude (cloud session, the radio's fight lane), 9 December 2026, on `cloud/RADIO-HOLDOUT-HOME`, cut from
`origin/cloud/RADIO-HOLDOUT-RULE` as the director asked, with `origin/integration/wasteland` merged in at f54fd23c1
and again at b813b769c, after the director's answers (integration had gained one board commit).
RADIO-HOLDOUT-RULE was not yet in integration at either merge, so this branch carries it; merge the rule first or
together. The design is the card's (`docs/board/cards/RADIO-HOLDOUT-HOME.md`, its Design section settled before the
code and brought up to date after the measurement and the review) and `docs/story/the-radio.md`, sections 5 and 8.2.
Claude raised seventeen questions, each with a pick. The director answered them on 9 December: every pick stands,
each third's line is now one full sentence that says what the third gives, and the hanging doors go under "What is
left". The answers are on the card under "Claude answers, 9 December 2026", and the questions file is removed.

Status: ready to merge.

## What was built

- **Raids by the Road Rats' word.** With `scablands-radio` on, the time between Home Ground's raids and the number of
  waves are read from the Road Rats' word in the open record (`feudOf(world, 'road-rats')`): 75 to 105 minutes and
  one wave at Watching, as today, down to 35 to 50 minutes and four waves at War party on Medium. Easy has one wave
  fewer and Hard one more. Nothing new is saved: the word is read when a gap is drawn and when a raid starts.
- **One raid in waves.** Wave 1 is the raid as built and runs through `stepHomeRaid` unchanged. When it would end won
  and more waves are due, the raid hands over to RADIO-HOLDOUT-RULE's hold-out (`raid.holdout`) with the coop and the
  shed as one heart, each side of the fence as an approach, and Home Ground's own mover: fences, the gate, the ditch,
  stink garlic and rams act on every wave as they do on wave 1. Riders of later waves are mirrored into
  `raid.riders`, so the arena's adapter gives them the Rats' combat bodies and the raid's look draws them. A raid in
  waves is outing state and is never saved.
- **What the measurement added.** A Rat on foot of a later wave climbs a tin panel the way a sneak does (3 s, the
  sneaks' climb cue), and a braced panel stops him. Later waves fight on until knocked down. The heart's bar at Home
  Ground is a table by difficulty and number of waves (`HOME_RAID_WAVES.bar`). The rule gains a place's own retreat
  share for this.
- **The pick-ups at Home Ground.** Plates cut what the car takes by a quarter each (`state.holdoutCarTakes`, read in
  `src/combat-armor.js`). Rocket crates fill the launcher and add one rocket each (`state.holdoutRockets`, read in
  `src/onfoot-weapons.js` and `src/crew-gear/signature.js`). A pie gives full health on foot. The thirds: the tin can
  (a rider the car runs over flies comically far, through the raider flight), the hedgehog (a bike's rider goes over
  the coop), fireworks (every rocket bursts in colour and knocks the riders round it down) and full of pie (the burst
  run until the raid ends). When a third is taken, the lookout says one line about it.
- **The end.** A won raid in waves leaves today's loot and, for each wave after the first, one more wreck and one more
  crate outside, each by a named draw. A lost raid takes what a lost raid takes today. A knock-out is settled as the
  sneaks rule settles one. A home raid never moves the feud; a loud raid-out raises the Rats' word one step.
- **The line.** When the Rats' word first reaches Raiding, Hunting or War party and he is at Home Ground, the first
  resident (or Cinder) says it once, kept said by a ledger mark. Each wave's horn says which side. When a third of a
  kind is taken, the lookout says one full sentence that says what it gives, such as "That's your third pie, so
  you'll be running at your fastest on foot until this raid is over."
- **The screen and the look.** Pennants at the top, one a wave, with "WAVE 2 OF 3" or "WAVE 3 IN 6 S" under them
  (`src/world/open/holdout-hud.js`, `src/combat-hud.js`, `src/combat-hud.css`). The heart's bar, "COOP AND SHED",
  sits under the fighter's health from wave 2. Pick-ups lie where they fall, each a small model over a glowing ring,
  and smoke rises from the coop and the shed as the bar falls (`src/world/open/looks/holdout-look.js`). Rats on foot
  are drawn walking and climbing (`home-raiders-look.js`).
- **Sounds.** `src/world/radio/sounds/radio-holdout-home.js` gives `radio.holdout.tincan` (the helicopter bucket's
  dent) and `radio.holdout.fireworks` (the raiders' fireworks), with one line in the radio's index.
  `src/sound-bank.js` is not touched.
- **Tools.** `tools/holdout-home-player.mjs` (the measurement's player, with a CLI), `tools/test-radio-holdout-home.mjs`
  (this card's checks and the measurement) and the browser scenario `tools/scenarios/open-home-holdout.mjs` (the
  pictures), with its area in `tools/run-browser-scenarios.mjs`.

With the switch off, every raid is the raid as built on every difficulty, and the game plays as before.

## What differs from the card

The card's Design gives each difference and the reason for each pick, and its answers of 9 December record the
director's word on them.

- **Easy is measured at Hunting and War party,** not Raiding: Easy at Raiding is one wave, the raid as built.
- **The bomb and the crossbow in the measurement** follow the code, not the card's first numbers: each bomb bursts
  about 41 m out, and the crossbow's targeting sees only cars, so at Home Ground its bolt flies straight.
- **The heart's damage** shows as smoke only. A door hanging off the coop and the shed is left for a card of its own
  ("What is left").
- **No job step:** `src/world/jobs/steps/holdout.js` waits for RADIO-CALLS, as the card's Design says.

## The measurement

The steady player of the card's Design on the probe home, 100 seeds each, through the real raid rule:

| Setting | Bar | Won of 100 | Target |
| --- | --- | --- | --- |
| Easy, Hunting (2 waves) | 40 | 64 | 55 to 70 |
| Easy, War party (3 waves) | 285 | 60 | 55 to 70 |
| Medium, Raiding (2 waves) | 20 | 38 | 33 to 47 |
| Medium, Hunting (3 waves) | 65 | 46 | none |
| Medium, War party (4 waves) | 240 | 41 | 33 to 47 |
| Hard, Raiding (3 waves) | 40 | 20 | 13 to 27 |
| Hard, Hunting (4 waves) | 150 | 18 | none |
| Hard, War party (5 waves) | 415 | 22 | 13 to 27 |
| Hard, Watching (2 waves) | 20 | about 35 | none |

Hard at Watching cannot go lower with the bar: in about a third of those raids no rider of the second wave reaches
the heart at all. A raid in waves lasts from about 35 s to about 7 minutes. The same seeds give the same results twice.

## The independent review

A separate reviewer read the loot, the raid times and the saves, ran the suite and probed the rule with its own
scripts. It found:

- **A real fault, fixed:** with the switch off, Hard raids still came in two waves, because a missing word was read as
  Watching. With `home-ground` on and `scablands-radio` off, that changed eggs and loot. A raid with no word is now
  one wave, and the suite checks the switch off on Easy and Hard through Home Ground's part.
- **A risk, fixed:** a knock-out after the last wave, with every rider out but the heart broken by a crate that got
  away while he was down, settled the raid as won and paid full loot. It now ends lost, and the suite checks it.
- **Fine:** the loot is paid once, never for a lost or left raid, by named draws, with today's worths; the raid times
  match today's exactly at Watching and fall in each word's range; nothing new is saved, and the save refuses to save
  while a raid is on. Crates land 5 to 11 m outside wave 1's entry; what else lies there (the ditch, the board) was
  not checked, the same as today's crates.

## The pictures

The browser scenario `open-home-holdout` passed here, with Chromium run headless through a small wrapper that adds
`--no-sandbox` (the container runs as root; the harness is unchanged). It proves the page's own dusk call starts a raid
in three waves with the Rats at Hunting on Medium, then holds five moments the rule reaches:

- `third-wave-from-above.png`: the third wave in the yard, riders in their saddles, the buggy at the coop.
- `third-wave-screen.png`: the same with the screen: "WAVE 3 OF 3" and its pennants, "COOP AND SHED" under the
  fighter's health, and Cinder's Hunting line.
- `pickups-on-the-ground.png`: the plate, the spikes, the rocket crate and the pie, each over its ring.
- `heart-smoke.png`: smoke rising and thinning over the coop and the shed at a fifth of the bar.
- `rat-climbing-tin.png`: a Rat on foot at the top of his climb over a tin panel.

The pictures stay in this session's `.evidence/`, which git ignores. `node tools/run-browser-scenarios.mjs --scenarios
open-home-holdout` takes them again on the laptop. The first runs found two faults in the look, both fixed and checked:
a walking Rat on foot was made without a path, which the figures refuse (the page threw), and the smoke puffs read as
flat grey discs.

## Checks

| Check | Result |
| --- | --- |
| `node tools/test-radio-holdout-home.mjs` (with the measurement) | 154 checks passed; every band met. After the director's answers and the second merge: 158, with the four checks that each third's line is one full sentence |
| `node tools/test-radio-holdout.mjs` | 226 checks passed; the bare place's measurement unchanged (Easy 64, Medium 0, Hard 0) |
| `node tools/test-home-ground.mjs` | 7472 checks passed |
| `node tools/test-home-sneaks-2.mjs`, `test-p4-audio.mjs`, `test-sound-bank.mjs`, `test-open-state.mjs`, `test-feature-flags.mjs` | passed |
| `node --test tools/test-browser-scenarios.mjs` | 36 passed |
| Browser scenarios `open-home-sneaks` and `open-home-holdout` | both passed, 0 warnings, 0 errors |
| `node tools/run-tests.mjs --tier lane --changed --jobs 4 --keep-going`, after the merge | 237 passed, 6 failed (below) |
| The four guards: `src/test.js` (core), `test-replays`, `test-combat-replays`, `test-world-composition` | all passed |
| `test-preview-launcher` and `test-screen-places`, after their fixes | both passed |
| `npm run build`, after the merge | passed |
| After the second merge: `npm run build`, the four guards, `test-home-ground` (7472) and `test-radio-holdout` (226) | all passed |

Of the lane tier's six failures, two were this card's and are fixed: `test-preview-launcher` (the private Preview
must ask for every dev switch, so `start-preview.bat` now asks for `scablands-radio` beside `far-side-open`) and
`test-screen-places` (the wave banner stands at the top of the screen, as the card says, so it is named in the test's
list of placed boxes as `top`, beside the race clock). Three need the laptop: `test-full-check` (PowerShell),
`test-salt-flats-art` (Blender) and `test-salt-flats` (the art library on the C: drive). `test-walk-solids` fails on
the cart rows, the failure integration's own last merge names. The lane tier left seven long suites to the night:
`test-arena-shove`, `test-convoy-tanker-art`, `test-everburn-easy`, `test-field-battle`, `test-first-person-polish`,
`test-old-smoke` and `test-opponents`.

## What is left

- **The thirds in play** (the tin can, the hedgehog, the fireworks, full of pie) are moments of the car and the
  launcher; they are pictured in Claude's drive.
- **The hanging doors, for the integration session to card:** a door hanging off the coop and a door hanging off the
  shed as the heart's bar runs down, beside the smoke this card draws. The director's answer to pick 17 puts them
  here. The coop's and the shed's models need opening up so a door can swing free, which is a look card's work.
- **A look card:** a climbing pose for a Rat on foot (he stands upright through the sneaks' arc, as a sneak does),
  and the car's plate, spikes and crate drawn on the car, which the card already leaves to a card of its own.
- **RADIO-CALLS** brings the job step and the whistle.

## For the integration session

- The merge with integration conflicted only in `tools/test-feature-flags.mjs`: both sides added a switch, so the
  count is 88 with `far-side-open` and `scablands-radio` both listed.
- The rule suite's check that nothing called the hold-out now names Home Ground as its one caller, behind the switch.
- The first lane run stopped on `tools/test-everburn-job1.mjs`: its combat screen check finds the loan slot by the
  order the screen makes its parts in, and the hold-out's parts were made before it. They are now made after the
  car's own parts, and the suite passes.
- `tools/test-first-person-gear.mjs` reads crew models from commit 6c23a2a69, which this cloud clone lacked; with that
  commit fetched it passes all 41 checks. The laptop's full clone has it.
- The director's answers are on the card, and the questions file is removed in the same commit. Please card the
  hanging doors from "What is left". The board's radio entries are untouched.
