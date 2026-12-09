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
