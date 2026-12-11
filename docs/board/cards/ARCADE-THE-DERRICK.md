# ARCADE-THE-DERRICK

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 9 December 2026, on his list of games still to make (`docs/ARCADE.md`): "A climb-and-dodge game on girders: The
Derrick. A climber goes up a broken oil derrick while a raider crew at the top rolls tyres down the sloping girders."
Kyle chose it as the next game on 11 December 2026.

The arcade's rule (`docs/ARCADE.md`, Kyle, 9 December 2026): a game keeps the mechanics of the old game it follows, and
the name, characters, pictures, sounds, music and levels are ours. This one follows the 1981 girder-climbing machine
for its mechanics only: how the climber moves, jumps and falls, rolled barrels that may take ladders, a fire that sends
out flames, a hammer for a short time, a bonus timer, points for jumping, extra lives and two players taking turns.
Its screens, their number and order, its scoring values and its timer amounts are invented for The Derrick and set by
what plays well. Nothing is taken from the machine's levels, figures, characters, pictures or tunes. (Revised 11
December 2026 at the Director's word: the first draft kept the machine's four screens, their order and its numbers.)

## Design (Soren, arcade lead, 11 December 2026)

**Working title: The Derrick.** Kyle and Gratian may rename it; the id stays `the-derrick`.

### The story on the cabinet

The Road Rats have stolen Tin Town's ember pot. They hung it from the hoisting cable at the crown of the old derrick by
the Everburn, and their biggest raider, **Retread**, guards it from the top with a stack of tyres. The player is a Tin
Town rigger, named by the player's initials, who climbs the derrick to bring the pot home. Each screen is one stretch of
the climb, and the screen's height up the derrick shows before it starts. At the crown the rigger works the brake
levers to lower the pot and takes it. Retread lunges for it, the rusted platform under him gives way, and he falls on
his head into the sand, comically far. The next level is the next night: the Rats have taken the pot again, Retread
has a bigger stack, and the climb is harder.

Retread and the rigger are new characters, made for this game. The names were checked: neither is used anywhere in the
game today.

### The mechanics kept from the 1981 machine

**The rigger's moves.**
- Left and right walk along a girder. Girders may slope, and the rigger follows the slope.
- Up and down climb a ladder when the rigger stands at its foot or its top. The rigger cannot jump on a ladder.
- Some ladders are broken. A broken ladder can be climbed part of the way and leads nowhere.
- Jump is a fixed arc of a set height and length. Pressed while still, it goes straight up. Pressed while walking, it
  goes the way the rigger walks. The way cannot be changed in the air.
- A fall from higher than about one and a half times the rigger's height kills. A shorter drop does not.

**Rolled tyres.** Retread rolls tyres down from the top. A tyre rolls along a girder and drops to the next at its end.
At each ladder it passes, a tyre may roll down the ladder instead. It does so at random, from the go's seed, more often
as the go grows harder and more often when the rigger is below it. On later levels some tyres bounce as they come
down instead of rolling.

**The burning drum and its flames.** A drum full of the Everburn's oil burns at the bottom of a screen. Now and then
Retread rolls a burning tyre. When it reaches the drum, a flame climbs out. A flame is a little living tongue of fire
that wanders the girders and climbs ladders, slowly, towards the rigger.

**The breaker bar** (the machine's hammer, as a thing of our own). A breaker bar hangs at set places on some screens.
The rigger takes it by jumping up into it. For eight seconds the rigger swings it and smashes any tyre or flame it
touches. While holding it, the rigger cannot climb or jump. It flashes in its last two seconds.

**The bonus timer.** Each screen starts with a bonus that counts down at a steady beat. When the screen is cleared,
what is left is added to the score. At zero the rigger is lost.

**Lives and turns.** A go starts with three riggers, and an extra rigger comes at a set score. Two players take turns,
as on the machine. Player 1 plays on the keyboard and player 2 on the joystick, and the turn passes each time a rigger
is lost. The two players keep separate lives, scores and levels. No two people ever share the keyboard.

**What kills the rigger:** a tyre, a flame, a screen's own danger (below), a fall that is too high, and the timer at
zero.

### Our screens: five stretches of the climb

Every screen is laid out for the wide window, with our own girders, ladders, broken ladders, drums, bars and loose
scrap. The climb goes up the derrick in this order, and the height shows before each screen.

1. **The Lower Derrick, 12 metres.** The girder climb: sloping girders across the derrick's lower frame, ladders and
   broken ladders between them, the burning drum at the bottom and Retread rolling tyres from the top girder. Two
   breaker bars. The rigger starts on the bottom girder, where every tyre ends its roll, so a rigger left alone is hit
   within about twenty seconds, and a go left alone ends well inside three minutes. Cleared when the rigger reaches the
   top girder.
2. **The Pump Jack, 24 metres.** The Rats' camp has dragged an old pump jack onto a platform halfway up. Its long beam
   rocks up and down on a slow, steady beat across an open drop. The rigger crosses on the beam: on a steep tilt the
   rigger cannot walk uphill and slides back, and the tyres Retread rolls onto the beam race down it. At the top of
   its swing, the beam's head lifts a rigger standing on it to the ledge above, a ride the player times. A fall from
   the beam is a fall. One breaker bar. Cleared at the ledge above the beam.
3. **The Pipe Rack, 36 metres.** Floors of old pipe with gaps between them, and steam vents along the pipes. A vent
   hisses for a second, then blows a column of steam for two seconds, on its own beat, and the steam kills. A valve
   wheel stands beside some vents: the rigger holds Up at a wheel for a second to turn it, and that vent stays shut for
   the rest of the screen. Tyres roll along the pipes and drop through the gaps, and flames come out of the drum. No
   breaker bar: the valves are the help on this screen. Cleared at the top pipe.
4. **The Crane, 48 metres.** A gap too wide to jump splits the derrick's upper deck. A crane hook runs back and forth
   across it on the jib, swinging a little on its cable. The rigger jumps onto the hook, rides it, climbs a little up
   or down its cable with Up and Down to dodge the tyres Retread throws at it in an arc, and jumps off on the far side.
   Missing the hook is a fall. Cleared at the ladder to the crown.
5. **The Crown, 60 metres.** The ember pot hangs on the hoisting cable above the crown. Three brake levers stand on
   three floors of the crown. Each lever the rigger pulls (walk into it) lowers the pot one stage, in any order, while
   Retread throws tyres down and the flames come out of two drums and follow the rigger. When the third lever is
   pulled, the pot comes down to the rigger, Retread falls, and the level ends.

**Levels.** Level 1 is three screens, the Lower Derrick, the Pump Jack and the Crown, so a new player reaches the Crown
and sees Retread fall in a first go. From level 2 every level is the whole climb of five screens.

**How a go grows harder.** Each level, tyres roll faster, come more often and take ladders more often, flames move
faster and there is one more of them, the pump jack rocks faster, the vents blow more often and the crane runs faster.
The speeds rise through level 6 and then hold, so every later level plays as level 6. Every level after that is still
a whole climb and still winnable.

### Our numbers, set by play

These are the first values, chosen to suit a two-to-five-minute go for a player who tries. The build tunes them by the
scripted players and by hand, and the card records each change and why.

- **The bonus timer** starts at 3,000 on level 1 and grows by 500 a level to 5,000. It counts down by 50 each second,
  so level 1 gives a minute a screen. The Crown starts with half as much again, because it is the longest screen.
- **Jumping tyres:** 50 points for one tyre; each further tyre in the same jump doubles the award (50, 100, 200, 400).
- **The breaker bar:** 200 points a smashed tyre, 400 a flame.
- **The Pipe Rack:** 150 points a valve shut.
- **The Crane:** 300 points for a ride across without being hit.
- **The Crown:** 500 points a lever, and 2,000 for the pot.
- **Loose scrap:** a few pieces lie on each screen at awkward places, 100 points each times the level, up to 500.
- **Extra riggers:** one at 8,000 points, and one more each 30,000 after.
- **Moss's best** on the starting board is 25,000, about two full levels for a strong player, with Tin Town's people
  below him in steps.

### Our assets

**The look.** The game is drawn in 2D, from the side, because its mechanics live in a side view. It fills the window
at the window's own resolution, on the kit's crisp screen (`arcade/kit/crisp.js`, `fill: true`), with no screen inside
the window. It is painted in code, at full resolution, not in chunky blocks: rusted girders with rivets and shadow, the
derrick's legs and cross-bracing behind them, a dusk sky over the Scablands with the Everburn's flame and its smoke
behind the derrick, the burning drum's firelight on the girders near it, steam that drifts, and dust when a tyre lands.
Kyle called Junk Giant's early look "too blocky" (9 December 2026), so blocks are not the default here. The kit's block
letters stay for the score, the timer and the height, as on the other cabinets. If Kyle wants an old blocky look
instead, the drawing changes and the rules do not.

**Characters.** The rigger is a small figure in Tin Town's work clothes with a head lamp. Retread is a huge raider in
the Road Rats' red, with a tyre round his neck and a stack of tyres beside him. He beats his chest, stamps and throws.
The flames are little tongues of the Everburn's fire with two eyes.

**Sound.** Every sound is made in code with the kit's `sound(seat, parts, {gap})`, each with one job and a seat in the
mix (`docs/audio/cue-sheet.md` section 1): the rigger's steps, a jump, a tyre's roll and thump, the pump jack's creak,
a vent's hiss and blow, the crane's cable, the breaker bar's tune, a lost rigger, a cleared screen and Retread's fall.
Every tune is written for this game.

### Its place in Tin Town, its price and its board

- **Where it stands.** The forge shed's floor is full with three cabinets (`ARCADE-RAIDER-RUN`, the Director's answer
  of 9 December 2026). The other room in Tin Town a player can enter is Moss's wash shed (`bess-shed`, 4 by 3 metres,
  door to the south). The Derrick stands there, against the east wall, its screen facing west into the room. Its first
  pick is about `[1.6, 0.35]`. That keeps it clear of the door, of Moss's post at the middle, of his bench in the
  north-east corner and of the runaway's back corner (`in-the-shed`, north-west). The first commit fixes the spot that
  `test-arcade-games` passes. If the cabinet changes the shed's walking outlines, the same commit recuts them and runs
  `test-walk-solids`. Moss owns the cabinet, so its marquee says MADE GOOD BY MOSS. A player can play a go while the
  car is washed.
- **A fifth game will need a new room.** The wash shed has no floor for a second cabinet. Before the next game after
  this one, the Director and Kyle choose a room for the arcade (a room of its own in Tin Town would be a card for the
  Scablands line).
- **The price:** 10 scrap a go, as Hold the Wall and Raider Run, with no continue.
- **The board:** eight rows, as at every cabinet, in `duel_arcade_the_derrick_v1`. The game keeps nothing between goes,
  so it sends no `keep`.
- **The registry line:**
  `line({id: 'the-derrick', title: 'The Derrick', price: 10, best: 25000, how: ['ARROWS WALK AND CLIMB',
  'SPACE OR F JUMPS', 'JUMP THE TYRES', 'BRING THE EMBER POT HOME'], cabinet: 'upright', owner: 'Moss', house:
  'bess-shed', at: [1.6, 0.35], facing: 'west', reach: 'preview'})`.

### Keyboard, wheel and joystick

Every way of playing reaches the whole go, from the start screen to the board.

- **Keyboard:** the arrows walk, climb and turn a valve, and Space or `F` jumps. Escape, `P` and `M` stay the cabinet's.
- **Joystick** (T.16000M): the stick walks and climbs, and the trigger jumps (the cabinet passes it as Space). The thumb
  button is `F`, which also jumps. Player 2 in a two-player go plays on the joystick.
- **Wheel** (T128P): the direction pad walks and climbs, and the confirm and use buttons jump. The wheel itself does
  nothing in this game.
- **A pad:** the left stick or direction pad walks and climbs, and A or X jumps.
- A jump starts on the press, never on a held key's repeat, so a held key cannot make a second jump on landing.

## Files

- `arcade/games/the-derrick/`: `index.html`, `rules.js` (the pure rules: no DOM, no drawing), `screens.js` (the five
  screens' layouts as data), `draw.js` (the painting), `sounds.js` and `main.js` (the page and the link to the
  cabinet), on the pattern of Hold the Wall.
- `arcade/registry.js`: one line, at `reach: 'preview'`.
- `tools/test-arcade-the-derrick.mjs`: the game's own headless suite.
- `docs/ARCADE.md`: the game moves from Kyle's list to the games in the arcade, and anything learned goes there in the
  same commit, with a design page `docs/arcade-the-derrick.md` on the form of `docs/arcade-hold-the-wall.md`.
- If the cabinet changes the shed's outlines: `node tools/world-outlines.mjs tin-town --write`.

## Checks

**Its own suite**, `tools/test-arcade-the-derrick.mjs`, on the rules alone:
- the jump's height and length, a jump's way fixed in the air, and no jump on a ladder or with the breaker bar;
- the fall that kills and the drop that does not;
- a tyre's roll, its drop at a girder's end, and its choice at a ladder, the same for the same seed;
- a burning tyre making a flame at the drum, and flames climbing ladders;
- the breaker bar's eight seconds, its flashing, and its smash scores;
- the pump jack's beat, the slide on a steep tilt and the ride to the ledge;
- a vent's hiss and blow, and a valve shutting it for the rest of the screen;
- the crane's run, boarding it, climbing its cable and the fall from a missed jump;
- the Crown's three levers in any order, the pot coming down and the level ending;
- the jump scores, the bonus timer's count and its zero, and the extra riggers;
- level 1's three screens and the five from level 2, and the speeds that hold from level 6;
- two players' turns passing on a lost rigger, with separate lives, scores and levels;
- a go left alone ending inside three minutes, for several seeds.

**The arcade's checks** (`docs/ARCADE.md`, "The checks every game passes"):
- `node tools/test-arcade-games.mjs`: the registry line, the cabinet's place in the wash shed, the folder, the imports,
  and no network or storage calls;
- the browser scene `arcade-games`, through the cabinet's real launcher: starts within five seconds of Space, scores
  within a minute for a player who sweeps the arrows with fire held, pauses and resumes, ends left alone within three
  minutes and sends `over` once, exits on Escape before and during a go, keeps 55 frames a second with the game's own
  work under 8 milliseconds in 95 frames of 100, makes no network request, and is complete on the keyboard;
- `test-arcade-cabinet`, `test-walk-solids` (the shed's floor), the four guards and `npm run build`.

**Hand play and the look.** Soren plays the game by hand before the look judge sees it: a go on the keyboard, a go on
the joystick and a go on the wheel, first on its own page and then at its cabinet in Preview, through at least level 2.
The look sheet shows, from the player's window, each of the five screens, a jump over a tyre, the breaker bar, a flame,
the pump jack's ride, a vent blowing, the crane ride, Retread at the top and his fall. Then the look judge scores it,
and the cabinet stays at `reach: 'preview'` until Kyle and Gratian have played it.

It takes no save, pay or player profile. The cabinet takes its scrap as for every game, so the card needs no
independent review unless it changes the cabinet.

## Before the code

The first commit is this card, with anything still open settled in writing under "Design". Code comes after.
