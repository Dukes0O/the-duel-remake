# ARCADE-RAIDER-RUN

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 9 December 2026: "it would follow the mechanics of one of those flying kind of games (although we wouldn't
fly), that has enemies (raiders in cars or buggies) coming down at us and we have to move left and right to fire at
them and take them out. There's a tesla game that's like that (sky force reloaded). it's would be a top to bottom game
instead of a classic left to right runing game. the background could borrow from our existing scablands backgrounds
where riders will ride and we have to shoot them down."

The arcade's rule (`docs/ARCADE.md`): the game keeps the mechanics of the game it follows, and only the assets are ours.
This one follows the vertical-scrolling shooters, and Sky Force Reloaded most closely. Its mechanics are kept; the
plane becomes a car on the ground.

## Design (Claude, director, 9 December 2026)

**Working title: Raider Run.** Kyle and Gratian may rename it; the id stays `raider-run`.

**The mechanics, as Sky Force Reloaded plays:**
- **The view.** The land scrolls from the top of the screen to the bottom, seen from straight above. The player's car
  drives up the screen.
- **Moving and firing.** The player steers the car anywhere in the lower part of the screen, left and right most of
  all. Its guns fire on their own all the time, as in the game it follows. Space sets off the special weapon (the bomb
  that clears the screen), which has a few charges a go.
- **What comes at you.** Raiders on bikes, buggies and trucks come down the screen in set patterns and fire back.
  Turrets stand on the ground, on walls and in the wrecks. Each stage ends with a boss of several parts, each part shot
  away in turn.
- **Health.** The car has a health bar. It is not killed by one hit.
- **Stars.** Downed enemies drop stars, which a magnet pulls in. Stars are kept between goes and spent in the garage on
  upgrades:
  - the main gun;
  - wing guns, side guns and rockets;
  - armour;
  - the magnet;
  - the special weapon;
  - a shield.
- **Medals.** Each stage has four medals to earn:
  - down 70 per cent of the enemies;
  - down all of them;
  - take no damage;
  - rescue every stranded person.
  Stranded people wave on the ground, and the car rescues one by stopping over the person for a moment. When all four
  medals are won, the stage's next difficulty opens.
- **Bonus cards.** Rare cards drop from enemies. A card gives a lasting or a one-go boost once its pieces are found.
- **The stages** run in order. Each one opens when the one before it is cleared.

**Our assets.**
- **Full window, full resolution, live 3D** (Kyle, 9 December 2026: no screen on a screen). The game draws with Three.js
  at the window's own size, from a camera high above and a little behind, as Sky Force Reloaded does.
- **The ground.** The ground is The Duel's own Scablands ground, with its textures and props: the Wash, the salt crust,
  the Everburn's ash, the Dead Mall's roads and Ratchet's wall.
- **Enemies.** The raiders and their cars are The Duel's own car models and crew bodies, loaded from the files the game
  already serves. The bosses
  are a raider war rig, Ratchet's gate and the gunship.
- **The player's car** is a scrap buggy with a roof gun, and its upgrades show on it.
- **Sounds** come from the kit's beeps and our own arcade samples.

**Two players.** A second player may join at any time on the joystick, with a second car. The keys are passed as in
Junk Giant: IJKL, with U for the special weapon, until the stick comes on 25 December.

**Keeping stars and upgrades between goes.** This is the one change to the cabinet. The game asks the cabinet to keep
each player's stars, upgrades, medals and open stages, under the player's initials and beside the high-score board, in
the arcade's own storage key. It is not a player's career save. Because it stores progress, this part needs one
independent review with memory-only storage, and the contract in `docs/ARCADE.md` gains the two messages it uses.

**The cabinet.** An upright in a Tin Town building, 10 scrap a go, with `reach: 'preview'` until Claude has played a go.

## Done when

- The game's folder, its registry line, the stages built from The Duel's own assets, and the cabinet's keeping of
  progress (reviewed) are in.
- A rules suite covers:
  - the scroll and the steering;
  - firing, the special weapon and health;
  - stars and the magnet;
  - upgrades, the four medals and the rescues;
  - bonus cards;
  - a boss's parts;
  - two players;
  - stages opening.
- `tools/test-arcade-games.mjs` covers the contract.
- A look sheet shows:
  - a stage in play over the Scablands ground;
  - the garage;
  - a boss;
  - a rescue;
  - the medal count at a stage's end.
- A scripted player clears stage 1 on a first go about half the time.
- The four guards and the build pass.

## Design details (Claude, cloud arcade line, 9 December 2026)

Built on the branch `cloud/ARCADE-RAIDER-RUN`, which carries Junk Giant's cabinet work (the second score, the continue
messages) because Raider Run is a game for two and reads the same launcher. The mechanics are Sky Force Reloaded's, kept
as the card lists them; everything below is the numbers and the shape.

**The field** (the wide window, settled 9 December 2026 after Kyle's "no screen on a screen"; this replaces the first
design's upright 240 by 320 screen): the rules play on a field 480 points wide and 320 deep, twice the first design's
width, because the game fills a wide laptop window and Sky Force Reloaded on a wide screen plays across all of it. Every
number across the field doubles with it (where the raiders come in, how far they sweep and swoop, the car's room), and
each boss is twice as wide and half again as deep, its parts with it, so it fills as much of the window as before. The
scripted player's runs settled three numbers that do not simply double: the car steers at 90 points a second every way,
as before, so it takes about five seconds to cross the field (faster, it overshot a boss's parts with a gun that fires
straight up); each boss sways 1.75 times as far as before (twice as far was too hard, as far too easy); and the magnet
reaches 36 points instead of 24, because stars fall further from the car. Nothing up and down the field changes: the
ground still scrolls down at 36 points a second, and the car keeps the lower half of the field. The scripted player is
scaled the same way and still clears stage 1 on a first go about half the time (13 of 24).

**The picture** is live 3D, drawn with Three.js at the window's own size and resolution, as Junk Giant is. One point is
0.3 metres, so The Duel's own models are drawn at their own size: a buggy is about the size of its hit box. The camera
is high above the field and a little behind it, tilted about 25 degrees from straight down, and placed so the field's
near edge spans the window and its far edge reaches the top; whatever the window shows beyond the field is more of the
same land. Over the 3D a 2D layer at the window's resolution draws the score, the health bars, the special charges, the
stars, the stage's name, the garage, the medal count and GAME OVER.

**A go** is: the first stage the player has not yet cleared (or the garage first, when the player has stars to spend),
the stage, its medal count, the garage, the next stage; the go ends when every car is wrecked. Left alone the garage
rides out by itself after 30 seconds, so a go left alone always ends. Four stages, each on two difficulties: the Wash
(riverbed; bikes and buggies; the war rig), the Salt Crust (the salt pan; buggies, trucks and turrets; the gunship), the
Everburn (ash; squads of bikes and trucks; Ratchet's gate) and the Dead Mall road (everything; a double rig). The second
difficulty of a stage opens when all four of its medals are won on the first; the next stage opens when the one before it
is cleared.

**Health and hits.** 150 health, and 20 more for each level of armour. A bullet takes 8, a ram 10, a boss's shell 10;
a hit gives 1.2 seconds in which nothing hurts. The special weapon (Space, or U for the second car) clears the enemy
shots, hits everything on the screen for 30 and a boss's parts for 10, and has 2 charges a stage, one more at special
levels 2 and 4.

**Stars and upgrades.** A bike drops 2 stars, a buggy 4, a turret 6, a truck 10, a boss part 12 to 18 and a boss 60 to 90. The magnet
pulls in stars within 24 points, 14 more for each level. Eight upgrades of five levels each, in the garage: the main
gun, wing guns, side guns, homing rockets, armour, the magnet, the special weapon and the stage-opening shield. A level
costs 30 times (level+1) to the power 1.5, rounded to 10: 30, 80, 160, 240, 340 (each upgrade costs 850 in all; a clear
of the first stage earns about 80 to 150 stars, so the first purchases come quickly and the last take many goes).

**Medals.** Down 70 per cent of the stage's raiders and turrets; down all of them; take no hit; rescue every stranded
person (4 to 6 a stage). A raider that drives off the bottom of the screen has got away. A person is rescued by the car
staying within 13 points for half a second at less than 30 points a second sideways: the ground carries the person past
in about 0.7 seconds, so the car must go to meet them and hold on.

**Bonus cards.** A buggy, truck or turret drops a card piece one time in 16. Three pieces of a card finish it: Lucky
Charm (always on: stars are worth a quarter more), Thick Skin (one go: 25 more health) and Big Bang (one go: 2 more
special charges). A one-go card is used up when a go begins.

**Two players.** The second car joins the moment any of I, J, K, L, U is pressed, at no charge, and shares the first
player's stars, upgrades and medals (the garage is the family's), with its own health and special charges. The go ends
when both cars are wrecked. The score is one score, and `second` carries the second player's share for the board, as in
Junk Giant.

**The art** (live 3D; this replaces the first design's pre-drawn strips, which no longer fit a game drawn live). The
game loads The Duel's own files from the ones the game already serves, and imports no code from `src/`:
- **The ground** of each stage is The Duel's own Scablands ground textures (`public/assets/textures/scablands-*`): the
  Wash on the river pebbles with banks of scab rock at its sides, the Salt Crust on the salt crust, the Everburn on
  hardpan darkened to soot with grey ash drifts, and the Dead Mall road on the gravel road over hardpan. The ground
  scrolls with the rules' scroll, and each stage has props beside and on the field: rocks, wrecks, the mall's and the
  Everburn's own scenery at the sides where they load.
- **The raiders**: buggies are the ash raider buggy, trucks the Longhaul, turrets the Gunn turret from the kits, the
  stranded people The Duel's walkers, waving. There is no bike model, so a bike is a code shape (a frame, two wheels and
  a rider in the raiders' red), as the first design said.
- **The bosses**: the war rig is the Longhaul pulling the convoy tanker, with its pods as turrets on it; the gunship is
  the Kestrel; Ratchet's gate is built in code from rusted plates and two towers; the double rig is two rigs side by
  side. A boss's parts are where the rules put them, and each part breaks away when it is shot down.
- **The player's car** is one of our own cars with a turret on its roof, and its upgrades show on it: wing-gun pods,
  side guns and a rocket rack appear as they are bought.
- **Shots, stars and blasts**: glowing tracers and balls, spinning gold stars, and fire and smoke from The Duel's own
  flipbook textures.

**Keeping stars (the cabinet's one change).** The progress is a small record, kept under the player's initials in
`duel_arcade_raider_run_progress_v1`, beside and apart from the board, in the arcade's own storage, never in a career
save. The cabinet sends the game `{arcade: 'progress', progress}` after `ready` (the record for those initials, or null)
and the game sends `{arcade: 'keep', progress}` when the record changes (at most every two seconds in play, and at a
stage's end, a purchase and a wreck). The cabinet accepts only a plain record: integers up to 99,999,999 and short
lower-case keys, at most 3 deep and 1,500 characters, eight sets of initials a game (the oldest goes). Any other message
is ignored and nothing is written. The independent review reads this part with memory-only storage.

**Where the cabinet stands.** The forge shed's east strip is the only floor left; the two cabinets already there leave
no room for a third. My pick (see the questions file): the three stand there together, Hold the Wall moved 15 cm south
along the east wall, Junk Giant 25 cm north of the door side, and Raider Run facing east between them.

## Director's answers, 9 December 2026 (to `docs/board/questions/ARCADE-RAIDER-RUN.md` on `cloud/ARCADE-RAIDER-RUN`)

1. **Where the cabinet stands:** as picked. Move Hold the Wall 15 cm south along the east wall, put Junk Giant at
   (2.05, -0.25) facing north and Raider Run at (1.45, 0.55) facing east, and update the suites that pin them. Each
   cabinet keeps its F-reach. A third enterable building is not needed now.
2. **Stand-ins:** as picked. The rig is the Longhaul towing the convoy tanker, the gunship is the Kestrel in the guards'
   paint, and Ratchet's gate is drawn in code from the wall's planks.
3. **Bikes:** as picked, a code shape in the raiders' red, as in Hold the Wall.
4. **The second car:** the stars and anything bought with them go to the saved profile that is playing, as picked. The
   score board is separate: each car's score that earns a place is entered under its own driver's initials, so the
   second driver is asked for initials when their score places.
5. **The price:** 10 scrap a go, no continue, and the stars are free to keep, as picked. This takes scrap, so the card
   needs one independent review of that change before it merges.
