# The arcade in Tin Town

Kyle, 8 December 2026: a player pays scrap to play old-fashioned games in Tin Town, "a video game within a video
game". The first cabinet stands in Odessa's forge shed and plays Hold the Wall (card `ARCADE-CABINET-1`). This page
is the contract between a cabinet and a game, the way to add a game, the checks every game passes, and Kyle's list of
games still to make.

## The shape

- **A game is a folder**: `arcade/games/<game-id>/`, with its own entry page `index.html` and its own code. A game
  imports nothing from `src/`, and nothing in `src/` imports from `arcade/games/`. The games live in this repository,
  not in a separate one, because the game must work offline with no network requests.
- **The registry** is one file, `arcade/registry.js`, with one line for each game: its id, title, price, best score
  (the top of its starting board), up to four short lines on how to play for the start screen, the kind of cabinet it
  plays on, the cabinet's owner, where the cabinet stands (a Tin Town building a player can enter, a spot on its
  floor and the way its screen faces), and who finds it (`reach`, below). The file itself explains each field.
- **The kit**, `arcade/kit/`, holds what games share: the block letters and colours of an old arcade screen, beeps made
  in code, the link to the cabinet, and a page that steps a game at a fixed rate. A game fills the whole window at the
  window's own resolution: the player is not looking at a small screen inside the window (Kyle, 9 December 2026). A
  game may still choose an old blocky look on purpose, drawn sharp at full size. The kit's page has two ways: a 2D
  canvas of a game's own size for a blocky game, or `fill: true` for a game that draws for itself (Junk Giant, in
  Three.js), whose `prepare` loads its files before the first step and before `ready`. A game may use the kit or not. The kit imports nothing from outside `arcade/kit/`. The cabinet in `src/`
  reads the registry and draws its own screens with the kit's letters.
- **The crisp screen**, `arcade/kit/crisp.js`, is how a blocky game fills the window (`fill: true`): the game draws in
  its own points, and the screen rounds every block to whole pixels of the real window, so the blocks stay sharp and
  seamless at any size. The window's other shape is filled with the game's background colour, not black bars. Hold the
  Wall draws on it, a field of 640 by 360 points. The launcher's own screens stay on the cabinet's tube, 224 by 288.
- **The cabinet** is the part of the game in `src/`: the open land's part that takes the scrap
  (`src/world/open/parts/arcade.js`), the cabinet's model in its building (`src/world/open/arcade-view.js`), the
  launcher that opens a game (`src/arcade/cabinet-screen.js`) and the high-score boards (`src/arcade/cabinet-rule.js`).
- **The forge's back room** is a 3.6 by 2.4 metre corrugated lean-to on its north wall, sharing the forge's floor and
  light palette. Its only door is inside the forge and stays shut until RADIO-ARCADE-TREAT opens it. One upright waits
  under a sheet, with walking floor around it; the forge's parts rack stands against its west wall. The existing shack
  behind it, the wash shed and the three playable cabinets keep their places. It appears with the service sheds under
  the existing `story-choices` development switch. The gift card owns the game, the door opening and the unveiling.
  The room's interior id is `forge-shed/back-room`: `backRoomOf` supplies its floor and bounds, and `roomCameraFor`
  supplies a south camera above the forge looking north, with both shared-wall panels and the roof cut away.
  Its eye is 4 metres above the floor, 0.3 metres south of the shared wall, clearing the shut door and lintel.
  The rear wall stays visible. The main forge keeps its south camera and visible
  shut door. That door currently shares the forge's original closed north-wall collision; opening it involves changing
  that collision together with the drawn door and the covered cabinet, rather than only hiding a mesh.
- **Libraries**: only those already in the repository's `package.json` (today `three`). A game needs no library to draw
  on a canvas.

## The contract between cabinet and game

**Paying and opening.** A player walks up to the cabinet in its building and presses the use key. The cabinet takes
the price in scrap, once, through the open land's own scrap effect, and never with too little (with too little it says
so in a plain sentence and takes nothing). Its start screen fills the window and shows the game's title and the
player's initials, taken from the first three letters of the player's name. Up and down or a letter key change a
letter, and fire starts the go. The cabinet then opens the game's page in a frame that fills the whole window, at

    arcade/games/<game-id>/index.html?initials=GRA&high=4000&seed=123456789&muted=0

`initials` is one to three capital letters, `high` the top score on the game's board, `seed` a whole number from 0 to
4,294,967,295 (the same seed plays the same go), and `muted` is `1` while the game's sound is off. Opened alone in a
browser tab, with nothing after the address, the page plays a go with the initials `AAA`, a high score of 0, the seed 1
and its sound on; each go it finishes there raises that high score to the best go played in the tab.

**Keys.** The game reads the keyboard with `keydown` and `keyup` listeners on its own `window`, by `event.code`. The
cabinet keeps the keyboard itself and passes every key to the game as the same two events, so the game never needs the
keyboard's focus or the mouse. During a go, Escape, `P` and `M` belong to the cabinet and never reach the game: Escape
leaves, `P` pauses the whole game, and `M` mutes the cabinet and its game until it is pressed again (out in Tin Town `M`
opens the map, so the cabinet keeps it). A game is complete on the keyboard: everything in it, from the start of a go
to its end, is reached with keys.

**Pads and the joystick.** A pad plays through the same keys, so a game that answers the arrow keys, Space and `F`
needs no change. The app reads the pad through the arcade's controls in the game's controls layer
(`src/input-contexts.js`), and the cabinet turns each control pressed or let go into its key: the left stick or the
direction pad is the arrow keys, A is Space, X is `F` and B is Escape. On the start screen the directions choose the
initials, A starts and B leaves; during a go B reaches nothing, so a stray press never ends a paid go; on the board A
or B returns to Tin Town. With the controls setup on, each player's own setup is read first: a taught joystick plays
with its stick, its trigger is Space and its thumb button is `F` (and Escape where Escape is taken), and a set-up wheel
plays with its direction pad and its confirm and use buttons. A wheel's Back button pauses the whole game, as it does
everywhere, so it is not Escape at the cabinet. A button still down when the screen changes, or as the go comes back
from the pause, waits to be let go before it counts.

**Messages.** The game talks to the cabinet with `window.parent.postMessage(message, location.origin)`:

- `{arcade: 'ready'}`, once, when the first picture is drawn and the keys are read. The go has started.
- `{arcade: 'score', score}`, whenever the score changes. If the player leaves with Escape, the last score sent is the
  go's score.
- `{arcade: 'over', score}`, once, when the go ends. The game sends nothing after it, and the cabinet closes the game.
- A game for two players adds `second`, the second player's score, to `score` and `over` (only when two are playing).
  After `over` the first player's row goes on the board at once, and the second player is asked for their initials on
  a screen like the start screen's if their score earns a place; their row is added when they press fire (fire is
  ignored for a second after the go ends, so a player still mashing it does not skip the screen). Escape on that screen
  keeps their row as typed; Escape during the go puts it on as AAA; if the outing ends on that screen, only the first
  player's row is kept.
- `{arcade: 'continue', player}`, when a player who is out asks for another go (0 is the first player, 1 the second).
  The cabinet takes the price again through the open land's own scrap effect, under the go's own id, and answers the
  game with `{arcade: 'continued', player, ok}`: `ok` is true when the price was taken, false when the player has too
  little scrap, when the go has had twenty continues already, or when the game is not playing (it always gets an answer). A continue is part
  of its go: it stays spent when the outing ends, and Escape gives nothing back. The game may not send it before `ready`.

- `{arcade: 'keep', progress}`, from a game that keeps progress between goes (Raider Run), whenever its record changes,
  at most every two seconds in play and at once at a stage's end, a purchase and a wreck. See "Keeping progress".

A score is a whole number from 0 to 999,999. The cabinet sends the game `{arcade: 'pause'}` and `{arcade: 'resume'}`
(the whole game paused, or the window lost) and `{arcade: 'muted', muted}`. While paused, a game's picture holds still
and its time stands still.

**Leaving.** Escape always returns the player to Tin Town. Before the go starts, Escape gives the go's scrap back, at
once, and the next press of the use key pays for a new go. During a go, Escape closes the game at once and the go's
last score goes on the board if it earns a place. After `over`, the cabinet shows the board with
the new row flashing, and fire or Escape returns the player to Tin Town. If a game has not sent `ready` within ten
seconds, the cabinet says so, closes it and gives the scrap back.

**The board.** The cabinet keeps each game's high-score board: eight rows of initials and a score, starting with Tin
Town's people from the line's best score down, kept in the browser's game storage under the game's own key
(`duel_arcade_<game_id>_v1`, with the id's dashes written as underscores), one board for the laptop. A game keeps no
storage of its own.

**Keeping progress** (ARCADE-RAIDER-RUN). A game may keep a small record between goes, such as Raider Run's stars,
upgrades, medals and bonus cards. Right after `ready` the cabinet sends every game `{arcade: 'progress', progress}`:
the record kept for the player's initials, or `null`. A game that keeps nothing ignores it. The game hands the cabinet
its record with `keep` (above) during the go, and the cabinet keeps it under the player's initials (the first player's,
in a game for two) in the game's own entry, `duel_arcade_<game_id>_progress_v1`, beside its board, in the browser's game
storage and in no player's profile. It keeps a record only if it is plain: keys of up to twelve lower-case letters,
digits and dashes, values whole numbers from 0 to 99,999,999 or more such records, at most three deep and 1,500
characters written out; anything else is ignored and nothing is written. An entry holds records for at most eight sets
of initials; the one written longest ago goes first.

Raider Run also keeps `systems` (owned levels, 0–5) and `equipment` (each driver's numeric choice for `main`,
`special` and `defence`, with keys such as `main0` and `main1`). Missing fields give the original car; unowned choices
fall back to it. Stars, the eight old upgrades, medals and cards keep their values and effects. SCATTER GUN adds two
fan shots; RIG BREAKER trades half the raider damage for twice the boss damage; ARMOUR PLATE, STAR MAGNET and HIT
SHIELD add health, star reach or blocked hits. Each costs 60 stars at level 1, then 80, 160, 240 and 340. Owned systems
equip for free, and levels stay with the item. In-go weapon crates stay separate and unchanged. The garage opens
before every go. Each driver chooses with their own keys or joystick; only player 1 chooses the stage and rides out.
Thirty idle seconds rides out. The garage is under Raider Run's existing `arcade-preview` access switch.

The saved system keys are `scatter`, `breaker`, `plate`, `pull` and `block`. Choice 0 is always the original system;
main choice 1 is scatter, special choice 1 is breaker, and defence choices 1–3 are plate, pull and block. Both driver
choices live under the first driver's cabinet initials. Two-player ownership is described below. Buying equips for that driver;
fire on an equipped system buys the next level; choosing an owned system equips it for free. Each driver has a cursor
and browses equipment with left/right. Player 1 uses arrows/WASD and Space; player 2 uses the joystick. Buying and equipping immediately offer a clean progress snapshot to the cabinet.

At level L, scatter's two extra shots each deal (0.45 + 0.10 × L) times the upgraded main-gun damage. Breaker multiplies
its halved raider damage and doubled boss damage by (1 + 0.20 × L), keeping the old special charges and shot clear.
Plate adds 20 × L starting health; pull adds 14 × L star reach; block absorbs L hits per stage, with normal hit grace
after each block. The old opening shield absorbs hits first. A teammate cannot block a stronger magnet's reach.
The new equip cue is `arcade.equip`; navigation, purchase and refusal use `arcade.move`, `arcade.buy` and
`arcade.refused`. There are no new spoken lines.

**Raider Run together (10 December 2026).** Its opening screen offers one or two players.
Player 1 uses the keyboard; player 2 uses the joystick. Physical IJKL/U no longer
control Raider Run. The launcher forwards its joystick as `GamepadUp`, `GamepadDown`,
`GamepadLeft`, `GamepadRight`, `GamepadFire` and `GamepadUse`, keeping held-button
protection across screens and releasing both drivers' controls on pause. Other games
keep their existing key mapping. A standalone Raider Run tab reads one connected pad.

The offered two-player round keeps player 2's stars, upgrades, system levels and bonus
cards in `second`, under the first driver's cabinet initials. Both equipment choices
stay in `equipment`. Old records keep all player 1 progress; when `second` is first
needed it inherits owned upgrades, systems and cards, with zero stars. Each driver
then buys, collects and consumes only their own items. Medals and stage access stay
shared; player 1 chooses when and where to ride out. Each car has one life per stage.
A wreck waits for the teammate; clearing the stage restores both cars. Both wrecked
ends the round, with separate scores, collected stars and weapon-crate counts shown
for eight seconds. There is no paid continue. The existing power-up levels and
loadout effects are unchanged. The original rules-only shared join remains available
to older fixtures; the player-facing page always uses separate ownership.

**What a game never does.** No network request of any kind (no `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`,
`sendBeacon` and no address outside this server); no storage (`localStorage`, `sessionStorage`, `indexedDB`, cookies);
no file from outside its own folder, the kit, `package.json`'s libraries and The Duel's own model, texture and sound
files that this server already serves (`public/assets/`), loaded from the same server. It imports no code from `src/`.
Its pictures and sounds are made in code, are files in its own folder that we made, or are The Duel's own assets. It copies no existing game's name, characters, pictures, sounds, music,
levels or look.

**A game keeps the mechanics of the game it follows (Kyle, 9 December 2026).** A game made in the style of an old
machine plays as that machine played: its controls, its central mechanics, how a go grows harder and how it ends. Only
the assets change: the name, the characters, the pictures, the sounds, the music and the levels are our own, from The
Duel and the Scablands. Kyle never asked a game to differ from the game it follows, and a builder never changes a
central mechanic to make one differ.

**Close to the action (Kyle, 11 December 2026).** "Sometimes the excitement comes from being close to the action. The
farther away you are, the less it feels like you're actually in the action." A game's camera puts the player close
enough to feel in the play: speed, hits and near misses fill the screen, not a far view of the whole field. Junk Karts
races from low and close behind the kart. The three games already in the arcade are judged by this in play, and a
camera that is too far gets a card with a before-and-after picture from the player's window.

**When the outing ends first.** A go has started once its game has sent `ready` and the player has seen it playing;
the cabinet tells the outing so. A go that never started gives its scrap back on every way out: the pause menu's "Home
to the yard" saves the outing with that go's price given back, a save point never keeps it spent, and "Restart from
last save" or a closed game come back to the last save. A go that started stays spent, as it does when Escape ends it.

**During a go** the cabinet has the window and the controls to itself. The world behind it stops drawing and keeps its
last picture, the keys go to the cabinet and its game, and a pad reaches nothing but the cabinet (as above) and the
whole game's pause.

## How a new game waits

From the card `ARCADE-CABINET-MENDS`: a game added later stays out of players' reach until Claude has played it. Each
registry line says who finds its cabinet, in `reach`:

- `'preview'`: the cabinet stands only where the development switch `arcade-preview` is on. Only Preview turns it on
  (`start-preview.bat`), and the players' build never reads development switches, so the game cannot reach a player.
  Every new game is added with `'preview'`.
- `'players'`: the cabinet stands wherever the arcade is on.

A line moves from `'preview'` to `'players'` once Claude has played a go of the game at its cabinet in Preview, and the
change note that moves it says so. The open land's part, the cabinet's solid and its model all hold only the cabinets
these switches allow (`cabinetsFor` in `src/world/open/arcade-place.js`). Hold the Wall starts at `'preview'`. The
arcade's own switch, `tin-town-arcade`, still decides whether there is an arcade at all.

## Adding a game in one session

1. Write the game's design on its card first: the old game it follows and that game's mechanics, kept as they were, its
   Scablands theme and assets, how a go grows harder, its price, its best score, and where its cabinet stands. Pitch it for a pre-teen: easy to start, hard to
   master, a go of two to five minutes for a player who tries.
2. Make the folder `arcade/games/<game-id>/`: `index.html` that loads one module from the folder, the rules in a pure
   file (no DOM, no Three.js) so a headless suite can test them, and a page file that draws, plays sounds and talks to
   the cabinet. Hold the Wall (`arcade/games/hold-the-wall/`) is the pattern: `rules.js`, `screen.js` and `main.js`.
   Every sound has one job, and the job gives it a seat in the mix (`docs/audio/cue-sheet.md` section 1): write a cue
   with the kit's `sound(seat, parts, {gap})`, and the kit sets its level, what gives way to it and how often it may
   repeat. The page plays it with `page.play(cue, {pitch, db})`, keeps a repeating one going with `page.hold(cue, on)`
   and sets the tune with `page.music(tune)` (`arcade/kit/beeps.js` explains each).
3. Add its line to `arcade/registry.js`, with `reach: 'preview'`. Nothing else changes: the builds, the cabinet, its
   model, its board and the checks all read the registry.
4. Write the game's own headless suite for its rules (`tools/test-arcade-<game-id>.mjs`).
5. Run `node tools/test-arcade-games.mjs` and the browser scene `arcade-games`, play a go in the game at
   `/arcade/games/<game-id>/index.html` and then at its cabinet in Preview, and record pictures as the card asks. The
   line stays at `'preview'` until Claude has played that go at the cabinet.

## The checks every game passes

`tools/test-arcade-games.mjs` checks every registry line without a browser: the line is whole; its id is lower-case
words joined by dashes; its price and best score are whole numbers in range; its cabinet stands inside a building a
player can enter, on clear floor, with room in front for the player and out of the way of the door and of the
building's own people, and no two cabinets overlap; its folder has an `index.html` that loads one module from the
folder; its code imports only from its own folder, the kit and `package.json`'s libraries; nothing in `src/` imports
from `arcade/games/`; and its code holds none of the network or storage calls named above.

The browser scene `arcade-games` opens each game through the cabinet's real launcher, on a check page of its own
(`tools/arcade-check.html`, with the sound off and the board in memory only), with keys sent as a player sends them,
and checks that it:

- **starts**: sends `ready` within five seconds of Space on the start screen, with no click;
- **plays**: a player who sweeps the arrows and holds fire, pressing it again at each sweep, scores within a minute,
  and the game sends that score;
- **pauses**: the picture holds still after `pause` and moves again after `resume`;
- **ends and reports**: a go left alone ends within three minutes and sends `over` with a whole score, and nothing
  after it, and the launcher closes it and shows the board;
- **exits**: Escape closes it at once, before a go and during one;
- **keeps a smooth frame rate**: at least 55 frames a second over ten seconds of play, and the game's own work takes
  under 8 milliseconds in 95 frames of every 100;
- **makes no network request**: every file the page fetched came from this server, and none of the network calls ran;
- **is complete on the keyboard**: the whole go above is played with keys only.

The scene `look-arcade-cabinet` checks the cabinet's side for the first game: the price taken once, the start screen,
the go in the frame, the world behind it not drawn during the go, pause and back, Escape, the board written, and the
player back in the shed.

## Kyle's list: games still to make

Kyle's ideas of 8 and 9 December 2026. Each one plays as the old game it follows, with its mechanics kept; the
name, characters, pictures, sounds, music and levels are our own. The titles are working titles. Each becomes a card
when Kyle chooses it.

**Kyle, 11 December 2026: no new games beyond The Derrick and Junk Karts for now.** The arcade lead improves the
existing games instead: their feel, mechanics and graphics where they need it. The rest of this list waits.

- **A shooter in the style of the 1978 invaders machines.** Kyle asked for it by kind on 9 December. Hold the Wall plays
  those mechanics (design: [arcade-hold-the-wall.md](arcade-hold-the-wall.md)).
- **A giant-monster game in the style of the 1986 city-smashing machine: Junk Giant.** Card `ARCADE-JUNK-GIANT`.
- **A top-down scrolling shooter in the style of Sky Force Reloaded: Raider Run.** Card `ARCADE-RAIDER-RUN`.
- **A side-scrolling platformer: Long Haul.** A scavenger runs and jumps west across the Scablands, over wrecks, salt
  crust and the Everburn's ash.
- **A climb-and-dodge game on girders: The Derrick.** A climber goes up a broken oil derrick while a raider crew at the
  top rolls tyres down the sloping girders.
- **A side-scrolling brawler: Mall Rats.** One or two friends clear the Dead Mall, shop by shop, of a raider gang.
- **A small ice-hockey game: Cold Pan.** Three against three on the reservoir behind the dam, frozen for one winter
  night.
- **A kart racer: Junk Karts.** Karts built from scrap race round Tin Town's yards and the wall.
- **An artillery duel over hills: Long Guns.** Two guns on two hills, angle and power, with the wind shown on a
  windsock; two players take turns.
