# ARCADE-RAIDER-RUN: Raider Run, the arcade's third game

Status: building round 1 (the game in live 3D, its registry line and cabinet place); the cabinet's keeping of progress
comes next and stops for its independent review before it merges.

It goes in behind `arcade-preview`: its cabinet stands only in Preview until Claude has played a go of it and Kyle and
Gratian have tried it.

Built by Claude (cloud), 9 December 2026, on `cloud/ARCADE-RAIDER-RUN`, from `origin/integration/wasteland` (merged in
at 6c491a1cc), with Junk Giant's branch merged in for the kit's full-window page and the two-player messages. The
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
