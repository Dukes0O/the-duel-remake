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
  no scrap is falling, the town's yard throws one piece up onto the screen every second and a bit, so a go can never
  stall. In the best-known game of this kind (Space Invaders) shots are free and a block of aliens marches from side to
  side; here every shot is paid for and caught back, and each raider rides his own weaving line at one section of the
  wall.
- **The wall and the carts.** The wall has seven sections of three planks each. A raider who reaches the wall rams
  his section and knocks out one plank. A raider who reaches a section with no planks left rides through into Tin
  Town, and that costs a cart. A firepot that hits the cart also costs a cart; one that hits the wall knocks out a
  plank. The player has three carts. A new cart comes with a full hopper. The go ends when the last cart is lost.
- **Raiders and points.** A bike takes one shot, is worth 10 and drops one piece. A buggy takes two shots, is worth
  25, drops two pieces and throws firepots at the cart. A firepot can be shot for 5. Every fourth wave the war rig
  crosses the top of the screen as well: twelve shots, 250 points, six pieces, and firepots of its own. A caught piece
  is worth 2. A cleared wave pays 10 for every plank still standing, and then one plank goes back on the weakest
  section. An extra cart comes at every 3,000 points, five carts at most.
- **How a go grows harder.** Wave n sends 6 + 2n raiders (30 at most). Bikes ride at 24 + 4n screen points a second
  and buggies at 18 + 3n. The gap between arrivals shortens from 1.4 seconds by a tenth each wave, to 0.4 at the least.
  Buggies are a tenth of a wave at wave 1 and up to six tenths later, and each throws its firepots faster as the waves
  go on. A player who stands still loses in about a minute and a half; a beginner lasts two or three minutes; it takes
  real catching to see wave 8. The numbers are tuned in the suite, which checks that each wave asks more than the one
  before, and the change note gives the go lengths measured.
- **What a player sees.** The cabinet's screen is drawn in code on a canvas at 224 by 288 points, scaled up with hard
  pixel edges: a black night, a rust wall, a bone-white cart, red raiders, yellow firepots and grey scrap, with
  SCORE and HIGH at the top, the wave under them, and the hopper and spare carts along the bottom. The letters are a
  small block alphabet drawn in code, not a font.
- **What a player hears.** Short beeps made in code with the browser's sound maker, no sound files: `arcade.scrap-in`
  (the price drops into the slot), `arcade.shot`, `arcade.empty` (the click of an empty hopper), `arcade.raider-down`,
  `arcade.catch`, `arcade.wall-hit`, `arcade.cart-lost`, `arcade.wave`, `arcade.rig`, `arcade.extra-cart`,
  `arcade.game-over` and `arcade.high-score`. None plays while the game is muted or paused. Paying in the shed
  uses the open land's existing `open.scrap.paid`.
- **Controls.** Left and right arrows, or A and D, move the cart. Space or F fires, and holding it keeps firing.
  Pressing B twice ends a go early, and the score still counts. Escape pauses the game, as everywhere. The joystick
  works through the same table of controls: the stick's left and right move the cart as far as it is pushed, and the
  trigger or any face button fires. At the initials, up and down (or the stick) change the letter, a letter key types
  it, and fire takes it.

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

**The high-score board** keeps eight rows of three initials, a score and the wave reached. It starts with Tin Town's
people on it (Odessa, Auntie Solder, Moss, Finch, Dot, Cinder, Wim and Tally) so that there is a score to beat. It is
kept in the browser's game storage under its own key, `duel_arcade_board_v1`, the way the sound and picture settings
are kept: one board for the laptop, shared by Kyle and Gratian whichever career is playing, and in no career's save.
So the cabinet's only change to a career is the scrap it takes. The board is read by the cabinet itself: its screen in
the shed shows the board between goes, and the board shows again after each go. A damaged or unreadable entry shows
the starting board and is written over only by the next score. The checks give the board memory-only storage.

**How it is reached.** Behind `tin-town-arcade` (`dev`), which needs `story-choices` for the sheds. Walking up to the
cabinet inside the shed shows "Press F to play Hold the Wall for 10 scrap." F starts a go. The cabinet's screen opens
in the shape of a talk, so the land and the player stand still while it is up, as they do at the mission board, and
it closes back into the shed when the go and the initials are done.

**Files.** The game's rules are in `src/arcade/hold-the-wall.js` and the cabinet's price and board in
`src/arcade/cabinet-rule.js`, both pure (no DOM, no Three.js). The screen and its sounds are in `src/arcade/`; the
open land's part is `src/world/open/parts/arcade.js` and the cabinet's model is `src/world/open/arcade-view.js`. The
hooks: one line each in `src/world/open/parts.js`, `src/world/open/open-view.js`, `src/story/talk.js` and the world
HUD's prompt, a small hand-over in `src/story/talk-view.js`, the switch, and the Preview launcher.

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
