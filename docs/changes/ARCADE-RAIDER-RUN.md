# ARCADE-RAIDER-RUN: Raider Run, the arcade's third game

Status: ready to merge. Round 3 passed the look judge (10 December 2026: "Raider Run round 3 passes the look, and
it merges"; `docs/board/looks/arcade-raider-run/round-3.jpg` and `look-3.jpg`), and keeping progress and the 10-scrap
price each passed one independent review. It merges after Junk Giant, once the laptop's headed `arcade-games` scene
passes (it cannot pass in this cloud container, which draws in software).

It goes in behind `arcade-preview`: its cabinet stands only in Preview until Claude has played a go of it and Kyle and
Gratian have tried it.

Built by Claude (cloud), 9 and 10 December 2026, on `cloud/ARCADE-RAIDER-RUN`, from `origin/integration/wasteland`
(last merged in at b56c95c24), with Junk Giant's branch merged in (last at 0bfd5caf5, round 5 with its quicker start) for the
kit's full-window page, the two-player messages and the forge shed's places. **It merges after Junk Giant**: integration
reverted Junk Giant's round 5 (41fd3cd08), and this branch carries it back the way Junk Giant's branch does. The
design is on the card, `docs/board/cards/ARCADE-RAIDER-RUN.md` (the director's design, then my "Design details"); the
questions and my picks are in `docs/board/questions/ARCADE-RAIDER-RUN.md`.

## The design points, settled before the code

- **The mechanics are Sky Force Reloaded's, unchanged** (`docs/ARCADE.md`): the land scrolls down, the car steers
  across the bottom and its guns fire on their own, a special weapon clears the screen, a health bar, stars dropped by
  downed raiders and kept between goes for eight upgrades in a garage, four medals a stage, stranded people rescued by
  holding still over them, bonus cards, a boss of parts at each stage's end, a second difficulty opened by four medals.
  They were built in the first slice (`rules.js`, 185 checks) and are not changed here.
- **The wide field.** Kyle's "no screen on a screen" means the game fills the laptop's wide window, and Sky Force
  Reloaded on a wide screen plays across all of it, so the field is 480 points wide and 320 deep, twice the first
  design's width. Every number across the field doubles (`ACROSS` in `rules.js`), each boss is twice as wide and half
  again as deep (`DEEP`), and nothing up and down the field changes. Three numbers were settled by the scripted
  player's runs instead (see "Tuning").
- **Live 3D at the window's own resolution**, as Junk Giant: Three.js, a camera high above the field and tilted 25
  degrees towards the player, placed so the field's near edge spans the window and its far edge reaches the top. One
  point is 0.3 metres, so The Duel's models are drawn near their own size; cars, raiders and people are drawn one and a
  half to two times their hit boxes, because at their own size on a field this wide a car is a speck.
- **The art is The Duel's own**: the Scablands ground textures for each stage's ground (the Wash's river pebbles, the
  salt crust, the Everburn's soot-dark hardpan, the Dead Mall road's gravel), the Rattler as the player's car with
  The Duel's Gunn turret on its roof, the ash raider buggy, the Longhaul, the Gunn turret on a bunker, the walkers as the
  stranded people, the convoy tanker as the war rigs, the Kestrel as the gunship. A bike and Ratchet's gate are code
  shapes, as the questions file picked. The game loads the files the game already serves and imports no code from
  `src/`.
- **The cabinet** stands in the forge shed with the other two, as the questions file picked: Hold the Wall 15 cm
  further south along the east wall, Junk Giant at the strip's north end, Raider Run between them with its screen to
  the east.
- **Keeping progress** (stars, upgrades, medals, cards) is the cabinet's one change. It is built as its own slice and
  stops for one independent review, with memory-only storage, before it merges.

## What was built

- **`arcade/games/raider-run/`**: `rules.js` (the pure game, unchanged in shape from the first slice, now on the wide
  field), `scene.js` (the live 3D picture), `hud.js` (the flat layer over it: score, health, special charges and stars
  in each player's corner, the stage banner, the boss's name and bar along the bottom, the garage panel, the medal
  count and game over), `assets.js` (which of The Duel's models and ground pictures it loads, from `/assets/`),
  `sounds.js` (a cue for every rules event, from the kit's sound maker), `main.js` (keys, the cabinet link, the loop)
  and `index.html`.
- **The picture.** Each stage has its own land: the Wash (river pebbles, sand streaks the way the water ran), the Salt
  Crust (salt with crust ridges), the Everburn (soot-dark hardpan, embers drifting, burnt wrecks) and the Dead Mall road
  (hardpan with a road down the middle, tyre ruts, wrecks). A much larger pattern of the land's own lies over the
  ground's picture so its tiles never read as a carpet, rocks and props scroll with it, and banks close the sides. The
  player's car is the Rattler with a Gunn turret on its roof; each upgrade bought shows on it (wing pods, side guns, a
  rocket rack, armour plates). Stranded people are The Duel's walkers, waving, with a green ring on the ground that
  fills as the car holds over them and a soft column of light above, so they are found at a glance and still seen under
  the car. Shots and stars are instanced, blasts are The Duel's explosion and smoke flipbooks, and the special weapon is
  a ring of light rolling out from the car.
- **Bosses of parts**: the war rig (the convoy tanker with pods and a cab gun), the gunship (the Kestrel with gun
  pods), Ratchet's gate (a wall of plates between two Gunn turret towers) and the double rig (two tankers and a linked
  turret deck). Each part is drawn where the rules put its hit box and is gone, leaving smoke where it stood, when it is shot away.
- **The garage**: the camera comes down to the Rattler turning on a ring, and the panel lists ride out (with the stage
  to ride), how hard, and the eight upgrades with their levels and prices.
- **Two players**: player 1 on the arrows or WASD with Space, Enter or F for the special; player 2 on IJKL with U. A
  second player joins by pressing U, as the cabinet's two-player messages carry.
- **The registry line**: `raider-run`, 10 scrap a go, an upright in the forge shed at `[1.45, 0.55]` facing east,
  `reach: 'preview'`. Hold the Wall moved to `[2.05, 1.35]` (15 cm south) and Junk Giant to `[2.05, -0.25]` to make
  room, as the questions file picked; `tools/test-arcade-cabinet.mjs` now pins Hold the Wall's new use spot.
- **Keeping progress** (the cabinet's one change, commit c7663b6ac): `progressKey`, `plainProgress`, `readProgress` and
  `keepProgress` in `src/arcade/cabinet-rule.js`; the launcher hands the game its record after `ready` and keeps a
  `keep` only while the go is in play, only from the game's own frame on this server; the kit's link gains
  `on('progress')` and `keep()`; `docs/ARCADE.md` says how. It writes only `duel_arcade_raider_run_progress_v1`, never
  the board, a profile, a career save, credits or cars.

## Tuning on the wide field

The scripted players (`tools/raider-run-bot.mjs`, moved out of the suite so the look tool can drive the game with
them) set three numbers instead of doubling them. With every across number doubled and nothing else, a player with a
human's reactions cleared the first stage 0 times in 24: the car could not cross to a swaying boss's parts in time.
So the car drives at 90 points a second every way (it was quicker across than up before), each boss sways 1.75 times
as far (1 gave 21 clears of 24, too easy; 1.5 gave 15; 2 gave 6), and the star magnet reaches 36 points instead of 24
(at 24 a clear earned 57 stars, below the suite's 60). Now: the human-like player clears 13 of 24, the perfect player
8 of 8, the same human-like player with upgrades bought 12 of 12, and a clear earns 72 stars. No check was loosened;
the suite's bounds and the bots were only scaled by `ACROSS`.

## The independent review of keeping progress

One independent reviewer (a separate Claude agent, given only the commit, using memory-only stand-in storage, touching
no real save) read c7663b6ac and passed it, with six small findings. I fixed all six before handing back (f636fca6e),
the reviewer read the fixes and found one more (a `getItem` that throws let a keep write over the other seven
players), I fixed that (433fa5198), and the reviewer passed the final state. What was found and fixed:

- **A late record could wipe progress.** The game takes its record only in the first 0.6 s; had the cabinet's record
  arrived later, the go would have played from nothing and its first keep would have written over the stars and
  upgrades kept. Now, in a cabinet, the go waits at its start until the record comes (the cabinet always sends one,
  null for new initials) and keeps nothing until then; if none comes within 3 s of play it plays on and keeps nothing.
- **One damaged player's record lost all eight**: the entry is now cleaned as it is read, keeping every good record.
- **A tampered count** (`next` behind the players' numbers, or at the largest safe number) could evict the record just
  written or make the entry unreadable: the entry is renumbered on reading, so neither can happen.
- **A read that throws** let a keep write an entry of one: a keep now writes nothing when the storage would not be read.
- **A very wide record** was walked to its end before being refused: each key now counts against the length as read.
- **The checks**: section 18 now checks a keep from an earlier go's frame, all eight initials kept, a tampered entry
  of 52 players, a throwing storage, and that no game's id could make its board key another's progress key.

What is left as it is, on purpose: an entry that is not JSON at all reads as empty and the next keep writes afresh,
the way the boards already behave. The game's wait for its record is checked by reading `main.js`, not by playing it in
a cabinet; a browser check of that is a leftover.

## The look sheet

Round 1's sheet is `docs/board/looks/arcade-raider-run/round-1.jpg` (478 KB), with `round-1-review.md` beside it:
twelve moments from real goes of the scripted players, drawn by the game's own scene at 1920 by 1080. Two fixes came
from the first draft: a stranded person was hidden under the car holding over them (now a green ring with a column of
light above), and the Everburn's and the Salt Crust's lighter patches read as grey smoke (now darker soot and cinder
patches, and fainter salt). What a still cannot show (the scroll, the guns' rhythm, a ring filling) waits for the
director's play.

Round 2 (`round-2.jpg`) drew the director's answers: the Longhaul towing the tanker, the plank gate. The look judge
passed it and kept the card open for six faults, which round 3 fixes (`round-3.jpg`, fourteen moments, and
`look-3.jpg`, each boss, a bike, a buggy and a turret cut at full size, round 2 beside round 3, from the same
moment of the same go; `round-3-review.md` goes through them fault by fault):

- The rigs' gun pods were orange boxes on black bars: they are now mounts with their own shapes (a ring of sandbags
  round a Gunn turret, a plated cupola with twin barrels, a bolted drum) on open trusses of thin rusted rods, and the
  gun deck is a small plated cupola, so the Longhaul's cab and the tanker's round tank show round it.
- The gunship's red block and grey slabs are rocket pods on drab stub wings, a gun gondola slung under the nose, and a
  fuel tank under the tail.
- A bike was a red and black cross half the car's size: it is now long, with a red tank and a leaning rider in a
  bone-white helmet, a pale rim and a dust tail. The turret sits in a ring of sandbags with the same rim.
- The Wash's pebbles were the raiders' size and tone: a veil of the riverbed's sand now lies over them.
- Ratchet's door was flat red: it is the gate's planks under faded, flaking red paint.
- The garage's "RIDES OUT IN" is larger, gold, on a dark plate.

The bikes, the bunkers and the rigs' mounts, trusses and deck are melded into one mesh for each material, with one
more for the rim, so they cost about what round 2's boxes did. The draw calls are below, round 2 then round 3, for the
same moments: the Wash 65 then 70, the Salt Crust 68 then 72, the Everburn 77 then 82, the war rig 78 then 74, the
gunship 60 then 74, the gate 91 then 87, and the double rig 126 in both. The look tool now also writes, in `costs.json`, where each picture's boss and raiders are in
its pixels, for the crops.

## The start and the frame rate

The `arcade-games` scene times play from the moment the cabinet hears `ready` to 10.5 seconds after Space, and needs 9
seconds of it, which Junk Giant's round 5 missed on the laptop. Raider Run was timed the same way here, alone in a tab:
`ready` comes at about 1.2 seconds, and the first picture compiles only its 2 shadow shaders after the warm-up's 17 (it
has no clipping plane, the cause of Junk Giant's). The frame rate itself needs the laptop: this container draws in
software at about 5 frames a second. The scene as drawn costs 26 to 104 draw calls and 23,000 to 64,000 triangles a
frame, from the look tool.

## The director's answers, and the review of the price

The director answered the questions file (`docs/board/cards/ARCADE-RAIDER-RUN.md`, "Director's answers"; the
questions file now opens with "Answered"). The cabinet places, the bikes and the price stand as built. Two picks were
not yet drawn as picked, and now are: the war rig is the Longhaul towing the convoy tanker on its A-frame (it was the
tanker alone), and Ratchet's gate is a wall of weathered planks drawn in code, as the Rustwall's (it was rusted
plate). Both are on round 2's sheet (`docs/board/looks/arcade-raider-run/round-2.jpg`, with `round-2-review.md`). The
Kestrel is the gunship as The Duel paints it, as in Junk Giant. The second car: its score that earns a
board place goes on under the second driver's own initials. The launcher already asks for them (built with Junk
Giant), and Raider Run's `over` already carries the second car's score; the stars and what they buy stay with the
first player's record, kept under the initials of the profile playing.

**The price takes scrap, so it had one independent review** (a separate Claude agent, memory-only stand-in storage,
no real save touched). Verdict: pass. A go of Raider Run takes 10 scrap once, through the cabinet code Hold the Wall
and Junk Giant use, and only when the player has it; every refund gives back what the receipt shows was taken, never
twice (its own run: 25 scrap, 15 after paying, 25 after the refund, 25 after the refund applied again); the game page
never asks for a continue; the registry's other prices are unchanged and its only moves are the two the director
approved. It found one older gap, for a later card: the cabinet does not refuse a continue from a game that has none,
so "no continue" is kept by Raider Run's page, not enforced by the cabinet (Hold the Wall is the same). The fix it
proposes is a `continues` field on each registry line, refused in `continueCabinetGo` when false, with a check.

## Checks

On the branch with integration b56c95c24 merged in (round 3):

- the card's suites: `test-arcade-raider-run` 190, `test-arcade-cabinet` 385, `test-arcade-games` 604 for three
  games, `test-arcade-junk-giant` 174, `test-review-evidence` 11, `test-repo-hygiene` passes (the crops are
  `look-3.jpg`, the name the repository keeps beside a round sheet);
- the four guards: `core` 804, `test-replays` 306, `test-combat-replays` 12, `test-world-composition` 65;
- the lane (`run-tests --tier lane --since origin/integration/wasteland --keep-going`): 46 passed and 1 failed, not
  from this branch: `test-full-check` needs `pwsh`, which this container lacks; `test-arena-shove` and
  `test-convoy-tanker-art` are left to the night;
- `npm run build` passes.

On the branch with integration 6b3e0c2a4 and Junk Giant 0bfd5caf5 merged in (round 2):

- the card's suites: `test-arcade-raider-run` 190 (the rules, the wide field, the scripted players' clears),
  `test-arcade-cabinet` 385 (with section 18: keeping progress, and a placing second car asked for its own initials;
  and Hold the Wall's new use spot), `test-arcade-games` 603 for three games, `test-arcade-junk-giant` 174,
  `test-review-evidence` 11, `test-repo-hygiene` passes;
- the four guards: `core` 804, `test-replays` 306, `test-combat-replays` 12, `test-world-composition` 65;
- the lane (`run-tests --tier lane --since origin/integration/wasteland`, run on the round-2 tree just before
  integration's last move, then the card's suites, the guards and hygiene again after merging it): 46 passed and 1
  failed, not from this branch: `test-full-check` needs `pwsh`, which this container lacks;
- `npm run build` passes.

Left to the night by the lane: `test-arena-shove` and `test-convoy-tanker-art`.

## What is left

- **The sandbag rings read as smooth pale discs** (the look judge's one leftover from round 3, no further round
  wanted): round the ground turret and one of the double rig's mounts, at full size the ring reads as a cream disc
  with no bags in it. The bags go darker and lumpier, each bag's rounded shape with dark seams between bags, so the
  ring reads as bags at 0.4 of full size. A leftover card; it does not hold the merge.
- **The laptop's headed `arcade-games` scene** for Raider Run's frame rate: this container draws in software. Raider
  Run loads GLB files, so three.js's GLTF loader fetches their pictures from `blob:` addresses, which the scene counts
  as network today. The director's laptop card (ARCADE-JUNK-GIANT-LAPTOP) lets `blob:` and `data:` pass in the scene;
  Raider Run does not work around it in the game, so its scene run follows that card.
- **The director's play in Preview and Kyle's try**, then `reach` moves on from `'preview'`.
- **A browser check of the go waiting for its kept record** in a cabinet: section 18 checks it by reading `main.js`.
- **The cabinet enforcing "no continue"** (the price review's finding above): a `continues` field on each registry
  line, refused by the land when false, with a check that a Raider Run continue takes no scrap.
- **A Raider Run go in the cabinet suite's pay and refund checks** (sections 11 and 15 drive them with Hold the Wall;
  the code is the same for every cabinet).
- **Hold the Wall's game-over fix** (the dark plate behind the words cutting the raiders), which the look judge
  thought still owed, was made earlier: 891c3e11b on `cloud/ARCADE-HOLD-THE-WALL-MECHANICS`.
