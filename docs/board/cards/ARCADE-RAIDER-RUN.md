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
