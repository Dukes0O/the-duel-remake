# RADIO-HOLDOUT-HOME

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's fight lane, after RADIO-HOLDOUT-RULE, in the same session.

Kyle, 8 December 2026: raids at Home Ground stay random, but a feud with a warlord brings more raids and more waves.
The design is `docs/story/the-radio.md`, sections 5 and 8.2. This card makes the first hold-out a player can fight:
Home Ground's raids in waves, sooner and in more waves as the Road Rats' feud grows. A won raid in waves leaves more
loot, which is pay, so this card gets one independent review.

## What is settled

- **How often:** the time between real raids is still a named draw (`raidInterval`), from 75 to 105 minutes of play
  at Watching, as today; 60 to 85 at Raiding; 45 to 65 at Hunting; 35 to 50 at War party. The feud is the Road Rats'
  word in the open record (`feudOf(world, 'road-rats')`).
- **How many waves:** at Medium, 1 at Watching (the raid as built), 2 at Raiding, 3 at Hunting, 4 at War party with
  the last push led by one named rider. Easy has one wave fewer and Hard one more, never fewer than one. Read from the
  feud when the raid starts, so nothing new is saved.
- **Unchanged:** no raids in the first three sittings, the lesson raid with one bike, the extra bikes after a raid-out
  and from Mrs Vane, and what a lost raid costs.
- **The feud:** a home raid, won or lost, never moves it. A loud raid-out on the Rats' Nest raises it one word,
  through the open land's `feud` effect. Everything else that moves it is the open land's as it stands.
- **Said in a line:** when the Road Rats' word changes, somebody at Home Ground says so ("The Rats are hunting us now.
  They'll be back sooner, and more of them."), as a `later` row of Home Ground's talk.
- **Wave 1 is the raid as built** (two bikes and a buggy, plus its extras). The waves after it follow
  RADIO-HOLDOUT-RULE's table for the difficulty. The heart is the coop and the store together; its bar falls when
  riders reach either.
- **Everything Home Ground's defences do today still works,** in every wave: fences and their bracing, the gate, the
  tower and the rocket launcher's longer reach from it, Finch's crossbow, lamps, the ditch, the latch against sneaks,
  the power foods. Sneaks come in a raid in waves as in any real raid. The keepers' posts are RADIO-HOME-KEEPERS'.
- **Pick-ups** are drawn in code where they fall, with a soft glow, and taken by running or driving over them. The
  third of each shows its over-the-top moment. A row of small pennants at the top of the screen, one for each wave,
  shows how many waves are left; a broken wave's pennant falls. Nothing else is added to the screen.
- **The end:** won as the rule says, with a won raid's loot as today and one more wreck and one more crate outside for
  every wave after the first; lost as a lost raid is today, at most a tenth of the eggs in the store. A knock-out
  settles the raid as the sneaks rule already settles one.
- **Behind** `home-ground` and `scablands-radio`. With the radio's switch off, raids are exactly as built.

## Done when

The director's targets (9 December 2026), measured at Home Ground with the probe's defences (a closed fence, a coop,
a shed and one tower), 100 seeds each: a steady player, using the car's weapons and the rocket launcher, wins Medium
between 33 and 47 times and Hard between 13 and 27 at Raiding and at War party, and Easy between 55 and 70 at Hunting
and at War party. Easy is measured at Hunting, not Raiding, because Easy at Raiding is one wave, the raid as built,
which this card does not change. With the switch off, and at Watching on Easy and Medium, every raid is the raid as
built, rider for rider. Every check under "Checks" passes, the independent review of the loot and the raid times is
answered, and the change note says "Status: ready to merge".

## Design (settled 9 December 2026, before the code)

- **One raid, and a hold-out after wave 1.** The raid stays one record, `parts.home.raid`, from the dusk call to its
  end, so the combat bodies, the tower, Finch, the sneaks, the power foods, the news and the loot work as they do
  today. Wave 1 runs through `stepHomeRaid` exactly as built. When wave 1 would end won (every rider wrecked or gone,
  or the four minutes run out with none inside the fence) and more waves are due, the raid does not end: riders of
  wave 1 still standing turn for home, wave 1's pennant falls, and after the hold-out's breath of 10 s the raid's
  `holdout` (from `createHoldout`) sounds the horn for wave 2. A wave 1 that would end lost ends the raid lost, as
  today, and a raid of one wave never makes a hold-out. A raid in waves is still outing state and is never saved.
- **How many waves, and which.** Read from the Road Rats' word when the raid starts: at Medium 1, 2, 3 and 4 from
  Watching to War party; Easy one fewer and Hard one more, never fewer than one. So Hard has two waves even at
  Watching, as section 8.2's rule says, and the check that Watching with the switch on is the raid as built holds on
  Easy and Medium. Wave k after the first brings row k of RADIO-HOLDOUT-RULE's Road Rats table for the difficulty,
  counting rows from 0: row 1 is about the size of the raid as built, and at War party the last wave falls on the
  table's last row, the last push with Lug and the ram truck. The lesson raid, the town's fed raider, the extra bikes
  after a raid-out and Mrs Vane's extra bike stay in wave 1, as built.
- **How often.** `raidInterval(seed, number, word)` keeps today's named draw and its numbers, and spreads it over the
  word's range: 75 to 105 minutes at Watching (exactly today's), 60 to 85 at Raiding, 45 to 65 at Hunting, 35 to 50
  at War party. The gap is drawn when it is drawn today (the first sitting, the start of each raid, a diverted raid,
  the end of a raid), from the word at that moment, so nothing new is saved. With the switch off the word is always
  Watching.
- **The heart.** The finished coop and the finished shed (the store) together, with one bar; a heart part's edge is
  half its longer side from its middle. A rider goes for the nearer part, and the bar falls when riders reach either.
  With neither built, the ground's middle is the heart. The rule gains `place.hearts` for this (one bar, several
  parts); a place with one heart works as before. The bar at Home Ground is set by the measurement below, as the
  rule's bar was.
- **The approaches.** Each side of the fence is an approach, with its own entry drawn by name along that side, as
  wave 1 draws its side today. A rider of a later wave starts 80 m out beyond his side's entry, comes to the entry
  outside the fence, through it, and then to the heart; one turning for home goes back out the same way. The rule
  gains `approach.from` and `approach.via` for this; a place without them works as before.
- **Home Ground's defences, in every wave.** The hold-out's `move` is Home Ground's own mover: the fences and the
  closed gate block a rider with the same sweep and land mover wave 1 uses, the ditch sends him round, stink garlic
  pushes him off, and a rider who rams (a buggy, Lug, the ram truck) knocks tin panels down as a buggy does today. A
  braced panel holds one ram and backs the rider off 4 m, as today. A rider held at a fence for the raid's give-up
  time (45, 65 and 85 s) turns for home. Finch's crossbow and the tower fire at riders of every wave, the launcher's
  longer reach from the tower is the arena's and works on every body, and the lamps keep their night rule for Finch.
  The Road Rats do not put lamps out. Sneaks come once in a raid in waves, at the raid's usual time, as in any real
  raid. The latch, the cellar and the eggs a lost raid can take are unchanged.
- **Bodies.** Riders of later waves who have set off are mirrored into `raid.riders` (id, kind, position, yaw,
  health, fled), so the arena's adapter gives them the Rats' combat bodies and the raid's look draws them: a bike as a
  bike, a buggy, Lug and the ram truck as buggies, and a wrecker as a Rat on foot. Damage to a body comes back to the
  rule as a hit, as wave 1's damage comes back today, and so does Finch's.
- **Power foods.** A food eaten while the hold-out runs, or still running when it starts, lasts until the raid ends
  and then ends, as section 5.3 says.
- **What the pick-ups do at Home Ground.** The Road Rats drop plates, spikes and rocket crates, and the friends'
  crate brings rockets and a pie; lamp oil is the Ash Men's and the whistle is RADIO-CALLS'. At Home Ground a car that
  runs a rider over at 4 m/s or more already knocks him down, and the riders never knock the car, so:
  - **Armour plate:** the car takes a quarter less from each knock it does take (its own bomb storm's splash, a
    crash), stacking to three, through one field the car's armour damage reads while the raid lasts. **The tin can:**
    a rider the car runs over bounces off with a clang and flies comically far (the raider flight's big fling).
  - **Spikes:** a run-over is already the hardest a car can hit a rider, so spikes add nothing more at Home Ground
    than their third. **The hedgehog:** a bike the car runs over sails over the coop's roof.
  - **Rocket crate:** the launcher is filled at once and carries one rocket more for each crate, through one field
    the launcher's capacity reads while the raid lasts. **Fireworks:** every rocket bursts in colour and knocks the
    riders within half as far again as its splash off their bikes, in a ring.
  - **Pie:** health back to full on foot. **Full of pie:** the fastest of the three speeds on foot (the fire
    peppers' burst at full strength) until the raid ends.
  The car's crooked plate, the bumper's spikes and a strapped-on crate, as the design's "Seen" column has them, are a
  card of their own: this card draws the pick-ups on the ground and the thirds.
- **The whistle.** Not at Home Ground in this card: Home Ground's friends are its own people (RADIO-HOME-KEEPERS'
  posts), and the friends who ride in to a hold-out are built with RADIO-CALLS, where favours are spent. Home Ground
  passes no favours, so the friends' crate there holds a rocket crate and a pie and no whistle.
- **Knock-out.** Settled as the sneaks rule settles one: after the foot fight's down time the raid ends, won only if
  the last wave has sounded and every rider is out, otherwise lost as a lost raid; he wakes by the shed to one line.
  Home Ground does not pass the knock-out to the rule.
- **The end and the loot.** Won when the hold-out is won. A won raid leaves today's loot (wave 1's wrecks and one or
  two crates) and, for every wave after the first, one more wreck and one more crate outside: the wreck is a buggy's
  if that wave lost any car bigger than a bike, else a bike's, where it fell (beside the crate if none fell), and the
  crate lies a few metres further out beyond wave 1's crates, each by a named draw. Lost as a lost raid is today: at
  most a tenth of the eggs and scrap not in the cellar. Leaving ends it as leaving does today. A home raid, won, lost
  or left, never moves the feud.
- **The feud raised by a raid-out.** A raid-out the Rats saw (`loud`) raises the Road Rats' word one step when it
  ends, whether or not he came home with the crates, through the open land's `feud` effect. Behind the switch.
- **The line.** When the Road Rats' word reaches Raiding, Hunting or War party for the first time and he is at Home
  Ground, the first resident there (or Cinder) says it once ("The Rats are hunting us now. They'll be back sooner,
  and more of them."), and a ledger mark (`home-ground/rats-word/<word>`) keeps it said. A ledger mark is a list the
  save already has; nothing new is saved. When a wave's horn sounds, the same voice says which side ("They're coming
  from the north side!").
- **The screen.** A row of small pennants at the top, one for each wave, shown only for a raid of two waves or more;
  a broken wave's pennant falls, and the wave's number sits under them ("WAVE 2 OF 3", or "WAVE 3 IN 6 S" in a
  breath). The heart's bar ("COOP AND SHED") sits beside the player's health, as section 5.2 says, from wave 2. The
  coop and the shed show the heart's damage as smoke, thicker as the bar falls. Pick-ups lie where they fall with a
  soft glow. Nothing else is added.
- **A third, said.** When a third of a kind is taken, the lookout says it once, in one full sentence that says what
  the third gives ("That's your third pie, so you'll be running at your fastest on foot until this raid is over."), so
  a player knows what the third does.
- **Sounds.** The rule's `radio.holdout.*` cues, and this card's in `src/world/radio/sounds/radio-holdout-home.js`
  with one import line in the radio's index. The director's plan of 9 December replaces this card's `open-cues.js`
  and `src/sound-bank.js` entries: no radio card edits the bank, and the cues sound once RADIO-SOUNDS-WIRE wires the
  radio's index into it.
- **The job step.** `src/world/jobs/steps/holdout.js` waits for RADIO-CALLS, whose hold-out at Dot's diner is the
  first one inside a job. Home Ground's raid is run by Home Ground's part, as today, so a step here would have no
  caller.
- **The switch.** `scablands-radio` (`dev`), added with the same lines as RADIO-GOODS so the two branches merge
  cleanly.
- **The measurement's player at Home Ground** (`tools/holdout-home-player.mjs`). The probe home (a closed fence with
  its gate shut, a finished coop, shed and tower, no Finch), the car parked inside, the raid on seeds 1 to 100 at each
  difficulty, through the real raid rule and Home Ground's mover. The player is the rule's steady driver (20 m/s at
  most, inside the fence, turning 1.5 rad/s, aim every 0.25 s off by a seeded ±0.08 rad, no leading) with the game's
  own numbers for what he carries by default, read from the code: a run-over at 4 m/s within 2.2 m knocks a rider
  down; the bomb storm every 9 s throws eight bombs round the car's heading at 27 m/s out and 13 m/s up, and each
  bursts at 1.4 s about 41 m out, knocking down a rider within 11 m and hurting one within 22 m 60 times (1 less its
  share of 22 m); the crossbow's targeting sees only cars, so at Home Ground its bolt flies straight from the nose
  every 4 s and does 35 to the first rider within 0.6 m of its line. When a Rat on foot is at the heart's wall, where
  the car cannot reach him, he parks 10 m off (a rocket does not burst within 8 m of its launch), gets out and fires
  the launcher (three rockets and one more a rocket crate, 2.2 s between shots, 80 on a direct hit and 55 times (1
  less its share of 8 m) in the splash, a seeded aim error of ±0.15 rad), and gets back in. In a breath he mends below
  60%. He takes pick-ups he passes over.
- **What the measurement changed.** With the raid as first built, the steady player won nearly every raid at every
  difficulty: the closed fence let only buggies through, and riders turned for home early. So, in a raid in waves:
  the Road Rats on foot climb a tin panel the way the sneaks do (3 s over, the sneaks' climb cue) and a braced panel
  still stops them; a rider of a later wave fights on until he is knocked down (`HOME_RAID_WAVES.retreat` is 0 at
  every difficulty, where the bare rule's Easy riders turn home at 0.8 of their health); and the heart's bar at Home
  Ground is a table by difficulty and by the number of waves (`HOME_RAID_WAVES.bar`). Measured, 100 seeds each: Easy
  64 at Hunting and 60 at War party; Medium 38 at Raiding, 46 at Hunting and 41 at War party; Hard 20 at Raiding, 18
  at Hunting and 22 at War party. Hard at Watching wins about 35 in 100 whatever the bar, because in about a third of
  those raids no rider of its second wave reaches the heart at all. The rule's own measurement on its bare test place
  is kept and still reported.

## Claude answers, 9 December 2026

The director read the seventeen questions this card raised and kept every pick, with one change to the sixteenth:

- **The measured bands are right:** Easy 64 at Hunting and 60 at War party, Medium 38 to 46 and Hard 18 to 22. Hard
  at Watching near 35 is fine.
- **A third, said (pick 16).** Kyle wants every line to be a full conversational sentence with a clear job, never a
  burst of short phrases. Each third's line is one sentence, in the lookout's voice, that says what the third gives
  the player: with the tin can, a Rat the car runs down bounces off with a clang and goes flying; with the hedgehog, a
  bike the car runs down throws its rider over the coop; with the fireworks, every rocket goes off like fireworks and
  knocks down the Rats around it; and full of pie gives his fastest speed on foot until the raid is over. The suite
  checks that each line is one sentence.
- **The hanging doors (pick 17)** go in the change note's "What is left", so the integration session makes them a
  card. This card draws the smoke.

## Files

New: `src/world/jobs/steps/holdout.js` (the step, on the pattern of `defend.js`), `src/world/open/looks/holdout-look.js`
(pick-ups, the pennants, the heart's damage). Changed: `src/world/open/home-raid-rule.js` (the interval by feud, the
hand-over to the hold-out rule after wave 1, and the loot), `src/world/open/home-raidout-rule.js` (the feud raised by a
loud raid-out), `src/world/open/parts/home.js`, `src/world/open/content/home-ground.js` (the numbers by feud, the
line), `src/world/open/open-cues.js`, `src/sound-bank.js` (aliases, holding `sound-bank`).

As built, by the Design above: no job step here (RADIO-CALLS'), and in place of `open-cues.js` and
`src/sound-bank.js`, `src/world/radio/sounds/radio-holdout-home.js` with one line in the radio's index, as the
director planned. Also changed: `src/world/open/holdout-rule.js` (several heart parts, a way in, a give-up time, a
place's own retreat share), `src/arena/modes/home-ground.js` (the pick-ups' fields on the car and the launcher), the
few combat lines that read those fields (`src/combat-armor.js`, `src/onfoot-weapons.js`, `src/crew-gear/signature.js`,
`src/combat-projectiles.js` for the fireworks, `src/arena/modes/world-job.js` for the tin can and the hedgehog), the
raid's look (`src/world/open/looks/holdout-look.js`, `home-raiders-look.js` for the Rats on foot), the combat
screen's pennants and bar (`src/world/open/holdout-hud.js`, `src/combat-hud.js`, `src/combat-hud.css`), and
`src/feature-flags.js` (the switch). New tools: `tools/holdout-home-player.mjs` (the measurement's player),
`tools/test-radio-holdout-home.mjs` (this card's checks) and `tools/scenarios/open-home-holdout.mjs` (the pictures),
with its area in `tools/run-browser-scenarios.mjs`.

## Checks

- `tools/test-radio-holdout-home.mjs`: over many seeds, the time between raids falls within each feud's range and
  the waves match the feud and the difficulty; Watching with the switch on gives the same raid, minute for minute and
  rider for rider, as the switch off; a home raid never moves the feud and a loud raid-out raises it one word; wave 1
  is the raid as built; Finch and the tower fire in later waves; a Rat on foot climbs tin and not a braced panel; loot
  grows by one wreck and one crate a wave; a lost raid in waves takes at most a tenth of the eggs; the pick-ups'
  fields, the screen and the look read the raid; every sound alias names a sound the game has.
- The measurement, in the same suite, with `tools/holdout-home-player.mjs` at Home Ground with the probe's defences:
  Easy between 55 and 70 of 100 at Hunting and at War party, Medium between 33 and 47 and Hard between 13 and 27 at
  Raiding and at War party, and the same seeds give the same results twice.
- `tools/test-radio-holdout.mjs` (the rule, its bare place's measurement unchanged).
- The older suites that name what changes: `tools/test-home-ground.mjs`, `tools/test-home-sneaks-2.mjs`,
  `tools/test-p4-audio.mjs` (every declared Home Ground cue has a sound), `tools/test-sound-bank.mjs`,
  `tools/test-open-state.mjs` (the feud effect).
- The lane tier once and `npm run build`. One independent review of the loot and the raid times.
- Pictures for Claude's look: a raid in its third wave, each pick-up on the ground, and each third of a kind. The
  browser scenario `open-home-holdout` starts a raid in waves through the page's own dusk call and takes the third
  wave, the screen, the pick-ups, the heart's smoke and a Rat climbing. The thirds are moments of the car and the
  launcher in play, so they are pictured in Claude's drive.

## How this lane works

- Branch `cloud/RADIO-HOLDOUT-HOME` from `origin/integration/wasteland`, once the cards it needs have merged. Push
  that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-HOLDOUT-HOME.md` for each round: what was built, what differs from the card, each check
  and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
