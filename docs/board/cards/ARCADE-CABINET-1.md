# ARCADE-CABINET-1

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 8 December 2026: build an arcade in one of the places in Tin Town. A player pays in scrap to play older,
old-fashioned games, "a video game within a video game". This card builds the first cabinet. More follow only if
Gratian keeps going back to it.

## What is settled

- **A game of our own.** It may belong to an old arcade kind (a shooter at a fixed place, a maze chase, a growing
  line), but it copies no existing game's name, characters, pictures, sounds, levels or layout, and it differs from the
  best-known game of its kind in its theme and in at least one central rule. Its theme is the Scablands: raiders,
  scrap, Big Bess, the wall, the Dead Mall.
- **Drawn in code**, on a canvas shown as the cabinet's screen, in the look of an old arcade screen: few colours, big
  shapes, a score at the top.
- **A real place.** The cabinet stands inside a building of Tin Town that the player can already enter, and the player
  walks up to it and presses the use key, as for any other thing in the open land.
- **Paid in scrap**, a small amount for each go, taken once when the go starts. With too little scrap, the cabinet
  says so in a plain sentence and takes nothing.
- **A high-score board** with initials and scores, which Kyle and Gratian share when they take turns on the one
  keyboard.
- **Controls:** the keyboard, and later the joystick (25 December); the joystick must work through the same controls.
- **Behind its own switch** (`tin-town-arcade`, `dev`) until Claude has played it.
- **Pitched for a pre-teen:** easy to start, hard to master, a go lasts two to five minutes.

## Design (settle in writing before code)

The game itself: its kind, its rules, its one central difference, how a go grows harder, what a player sees and hears.
Which Tin Town building holds the cabinet. The price of a go, from the scrap a player earns in an hour of play. Where
the high-score board is kept and how it is read without touching a career's save beyond what the card names (it
touches pay and saves, so it needs one independent review before it merges).

### Settled (Claude, cloud lane, 8 December 2026)

**The game: HOLD THE WALL.** A shooter at a fixed place, the old kind where a gun moves along the bottom of the
screen and fires up. The player works a scrap gun on a cart that runs along the top of Tin Town's wall. Raiders ride
down out of the dark on bikes and buggies, each heading for one section of the wall.

- **The one central difference: every shot is a piece of scrap.** The cart's hopper holds twelve pieces and starts
  full. Each shot takes one. A raider who is shot drops the scrap he was made of, and the pieces tumble down the screen.
  The cart catches a piece by being under it, and the piece goes back in the hopper. A piece that falls past the cart
  is lost. With an empty hopper the gun only clicks, so the player has to catch to fight. When the hopper is empty and
  no scrap is falling, the town's yard throws one piece up onto the screen near the cart every second, so a go can
  never stall. In the best-known game of this kind (Space Invaders) shots are free and a block of aliens marches from side to
  side; here every shot is paid for and caught back, and each raider rides his own weaving line at one section of the
  wall.
- **The wall and the carts.** The wall has seven sections of four planks each. A raider who reaches the wall rams
  his section and knocks out one plank. A raider who reaches a section with no planks left rides through into Tin
  Town, and that costs a cart. A firepot that hits the cart also costs a cart; one that hits the wall knocks out a
  plank. The player has three carts. A new cart comes with a full hopper. The go ends when the last cart is lost.
- **Raiders and points.** A bike takes one shot, is worth 10 and drops two pieces. A buggy takes two shots, is worth
  25, drops three pieces and throws firepots at the cart, aimed near it but never dead on. A firepot can be shot for
  5. Every fourth wave the war rig crosses the top of the screen as well: twelve shots, 250 points, eight pieces, and
  a firepot of its own every 1.4 seconds; it drives off unpaid when its wave's riders are spent. A caught piece is
  worth 2. A cleared wave pays 10 for every plank still standing, and then two planks go back on the weakest
  sections. An extra cart comes at every 3,000 points, five carts at most.
- **How a go grows harder.** Wave n sends 4 + 2n raiders (30 at most), so wave 1 is six bikes. Bikes ride at
  20 + 2.5n screen points a second (72 at most) and buggies at 16 + 2n (58 at most). The gap between arrivals is
  1.7 seconds less a tenth for each wave, to 0.5 at the least. Wave 1 has no buggies; from wave 2 they are a tenth of
  a wave, growing by a tenth each wave to six tenths, and their firepots come faster and fall faster as the waves go
  on. Measured with the finished rules, over six seeds: a player who stands still loses in 52 to 73 seconds (wave 3
  or 4); one who holds fire and never moves lasts 52 to 82 seconds; one who chases the nearest raider and fires
  without stopping lasts 70 to 83 seconds (wave 4); one who catches scrap and dodges firepots lasts 123 to 164
  seconds and reaches wave 6 to 8. The suite checks that each wave asks at least as much as the one before, and more
  up to wave 10.
- **What a player sees.** The cabinet's screen is drawn in code on a canvas at 224 by 288 points, scaled up with hard
  pixel edges: a black night, a rust wall, a bone-white cart, red raiders, yellow firepots and grey scrap, with
  SCORE and HIGH at the top, the wave under them, and the hopper and spare carts along the bottom. The letters are a
  small block alphabet drawn in code, not a font.
- **What a player hears.** Short beeps made in code with the browser's sound maker, no sound files. The game's own,
  made in its folder: a shot, the click of an empty hopper, a buggy or the rig taking a shot and riding on, a raider
  down, a firepot down, a catch, a wall hit, a cart lost, a new wave, the rig, an extra cart and the end of the go. The
  cabinet's own: the price dropping into the slot (`arcade.scrap-in`) and a new row on the board
  (`arcade.high-score`). None plays while the game is muted or paused. Paying in the shed uses the open land's
  existing `open.scrap.paid`.
- **Controls.** Left and right arrows, or A and D, move the cart. Space or F fires, and holding it keeps firing.
  Escape leaves the go and returns to Tin Town, and the score so far still counts; P pauses the whole game; M mutes the
  cabinet and its game (out in Tin Town M opens the map, so the cabinet keeps it during a go).
  The joystick comes later through the same keys (the stick as the arrows, the buttons as Space and F), as
  `docs/ARCADE.md` says.

**The building: Odessa's forge shed** (`forge-shed`), which a player can already enter (OPEN-DOORS). The cabinet
stands against the east wall in the south half of the room, with its screen facing into the room. The forge is Tin
Town's workshop, and Odessa is the person in town who could get a dead cabinet from the Dead Mall running again. That
corner is the shed's only clear floor (the bench, bottles, rack, hearth, anvil and scale fill the north and west, and
the cot the north-east), it leaves the door clear, and it stands more than two and a half metres from Odessa's place
at work, so pressing F at the cabinet never starts her repair offer. The wash shed is smaller and its floor is wet.

**The price: 10 scrap a go**, printed on the cabinet. The arena pays 60 scrap for each wave of Ambush Alley and 150
for the whole run, 700 for a convoy raid and 600 to 1,300 for a first warlord win, so an hour of play earns roughly
1,000 to 2,000 scrap; out in the open the player carries a few hundred (140 on Night 2; a ransom is 150 to 300). Ten
scrap is about a hundredth of an hour's pay: small enough that a go never needs a second thought, and more than a wash
(6), so it is still a real payment. It is a machine's price, so Tin Town's word does not change it, and it works at
every part of the day. The scrap is taken once, by the open land's own scrap effect (the one the forge and the wash
use), in the moment the go starts. With too little scrap the cabinet takes nothing and the caption says, for example,
"A go on the cabinet costs 10 scrap. You have 4, so you need 6 more."

**The high-score board** keeps eight rows of three initials and a score. It starts with Tin Town's
people on it (Odessa, Auntie Solder, Moss, Finch, Dot, Cinder, Wim and Tally, from 4,000 down to 150) so that there is
a score to beat, and even a first go in which the player never moves makes the bottom row. It is
kept in the browser's game storage under its own key, `duel_arcade_hold_the_wall_v1`, beside the sound and picture settings:
one board for the laptop, shared by Kyle and Gratian whichever player is driving, and in no player's profile. A career
backup copies it along with those settings. So the cabinet's only change to a player's progress is the scrap it takes. The board is read by the cabinet itself: its screen in
the shed shows the board between goes, and the board shows again after each go. A damaged or unreadable entry shows
the starting board and is written over only by the next score. The checks give the board memory-only storage.

**The owner.** The cabinet is Odessa's. She found it dead at the Dead Mall, carried it home and made it run, and its
marquee says so under the game's name: MADE GOOD BY ODESSA (Kyle's note of 8 December 2026).

**The cabinet is a launcher** (Kyle's second note of 8 December 2026, settled here before the code changed). The
contract, the way to add a game and the checks every game passes are in `docs/ARCADE.md`; in short:

- Each game lives in its own folder, `arcade/games/<game-id>/`, with its own entry page and code. It imports nothing
  from `src/`, and nothing in `src/` imports from `arcade/games/`. Hold the Wall is the first folder,
  `arcade/games/hold-the-wall/`: its rules in `rules.js` (pure, so the headless suite tests them), its pictures and
  beeps in `screen.js`, and the page that plays a go in `main.js`.
- `arcade/registry.js` lists each game on one line: id, title, price, best score, the kind of cabinet, its owner and
  where the cabinet stands (building, spot and facing). Adding a game means a folder and one line, and nothing else
  changes: both builds, the cabinet's model and solid, the open land's part and the boards read the registry.
- What games share is in `arcade/kit/`: the block letters and colours, beeps made in code, the link to the cabinet and
  a page that scales the 224 by 288 screen to the window and steps the game. The cabinet in `src/` uses the kit's
  letters for its own screens.
- The cabinet takes the scrap and shows its start screen, full window, with the game's title and the player's initials
  from the first three letters of the player's name; up, down and letter keys change them, and fire starts. It then
  opens the game's page in a frame that fills the window, passing the initials, the board's top score, the go's seed
  and whether the sound is muted. The cabinet keeps the keyboard and passes keys to the frame, so the window never
  loses focus (losing it pauses the whole game). The game sends `ready`, its score as it changes, and `over` with the
  final score; the cabinet then shows the board with the new row flashing and returns the player to Tin Town.
- Escape always returns the player to Tin Town: before the go, the go's scrap comes back at once (second review: a go
  left waiting in the cabinet was lost when the outing ended); during a go, the last score sent counts. A game that will
  not start gives the scrap back too. P pauses the whole game and the cabinet pauses the frame with it; M mutes the
  cabinet, and the cabinet tells the frame.
- The cabinet keeps the high-score boards, one for each game under the game's own key. A game keeps no storage and
  makes no network request. Libraries: only those already in the repository.
- `tools/test-arcade-games.mjs` checks every registry line and folder against the contract without a browser, and the
  browser scene `arcade-games` opens every game alone and checks that it starts, plays, pauses, reports a score, ends,
  keeps a smooth frame rate, makes no network request and is complete on the keyboard.
- Kyle's list of games still to make is in `docs/ARCADE.md`, each as a game of our own in that style.

One thing waits for a later card: today every game stands behind `tin-town-arcade` (`dev`). Before that switch is
turned on in the game, a card settles how a game added later waits in Preview until Claude has played it.

**How it is reached.** Behind `tin-town-arcade` (`dev`), which needs `story-choices` for the sheds. Walking up to the
cabinet inside the shed shows "Press F to play Hold the Wall for 10 scrap." F pays and opens the start screen, in the
shape of a talk, so the land and the player stand still while the cabinet is up, as they do at the mission board. The
cabinet closes back into the shed when the player leaves or the board has shown. For a second after it closes the
prompt is gone and the use key starts nothing, and the cabinet keeps the repeats of any key still held from it, so a
key held at the cabinet never pays for a second go (the integration review, 9 December).

**Files.** The game is `arcade/games/hold-the-wall/`, the list of games `arcade/registry.js`, the shared helpers
`arcade/kit/`. In `src/`: the price and boards in `src/arcade/cabinet-rule.js` (pure), the launcher and its screens in
`src/arcade/cabinet-screen.js`, `cabinet-draw.js` and `cabinet-sound.js`, the open land's part
`src/world/open/parts/arcade.js`, where each cabinet stands `src/world/open/arcade-place.js` and the cabinet's model
`src/world/open/arcade-view.js`. The hooks: one line each in `src/world/open/parts.js`, `src/world/open/open-view.js`,
`src/story/talk.js` and the world HUD's prompt, a small hand-over in `src/story/talk-view.js`, the game pages in both
build settings, the switch, and the Preview launcher.

## Checks

The four guards; the game's own headless suite (scoring, lives, a go grows harder, scrap taken once per go and never
with too little); `test-feature-flags` and `test-preview-launcher` for the new switch; a browser scene with pictures of
the cabinet in its building and a go in play; `npm run build`; one independent review, because the cabinet spends
scrap and keeps scores.

## How this lane works

- Branch `cloud/ARCADE-CABINET-1` from `origin/integration/wasteland`. Push that branch when a round is ready; never push
  `integration/wasteland` or `master`, and never merge. The laptop's integration session merges after its checks.
- First commit: this card, with the design settled in writing under "Design" (the open questions answered, with
  reasons). Code comes after.
- Write `docs/changes/ARCADE-CABINET-1.md` for each round: what was built, what differs from the card, each check and its result.
- Read `AGENTS.md` and `docs/HOW_WE_WORK.md` first. Never read or write a real player's save (checks use memory-only
  storage), never add network requests, accounts, keys or libraries, never weaken a test, never make a world signature
  again without a reviewed picture.
