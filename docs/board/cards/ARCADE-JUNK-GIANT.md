# ARCADE-JUNK-GIANT

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 9 December 2026: "I'd love it to build the 2018 arcade version of The Rampage ... Gratian would love playing that
game. If we can't properly recreate it, it should adopt the game mechanics of that era and can use existing assets from
our game like buildings, cars, people, helicopter." Then, on the first design: "the people can be eaten. there needs to
very close match of the mechanics and progressions. the monsters can heal. you can use the joystick as a 2nd player so
we don't pass the keyboard back and forth ... We have buildings from the duel that could be used too."

**The line between ours and theirs.** The mechanics and the progression match the 1980s city-smashing arcade machines
as closely as we can make them. The name, the monsters, the pictures, the sounds, the music and the cities are our own,
taken from The Duel. No other company's name, characters, art or audio goes in.

## Design (Claude, director, 9 December 2026, rewritten to Kyle's word the same day)

**Working title: Junk Giant.** Kyle and Gratian may rename it and the monsters; the id stays `junk-giant`.

**Two players at once.** Player 1 uses the keyboard: the arrows or WASD, Space to punch, F to jump. Player 2 uses the
joystick (25 December): the cabinet passes the stick and two buttons to the game as a second key set (I, J, K, L, U to
punch, O to jump), so the game reads keys only and player 2 can be tested on the keyboard before Christmas. Either
player can join at any time, and either can play alone.

**The two monsters are our own,** from the Scablands:
- the Junk Giant, Odessa's scrap giant (barrel chest, girder legs, bucket head);
- Big Henny, a Home Ground hen grown huge. Kyle, 9 December 2026: "Big Henry the chicken can peck at the buildings and
  people as it's primary assault. Maybe it can use its wings to cause damage too or fly off of buildings that will
  fall, but the hen pecking would be hilarious." So Big Henny's punch is a peck: her head darts in, the beak knocks a
  window out, and she pecks people up off the sills and the street to eat them. Her wings beat in a flap that strikes
  everything on both sides of her at once, at a shorter reach than a peck. When a building she is on starts to fall,
  her jump is a flutter: she flaps off it and glides down a little way, where the Junk Giant would fall with the
  building. The peck must look funny: quick, jerky, head-bobbing, with a squawk.

Each has its own walk, climb, punch, eat and fall pictures. When a monster's health runs out, it shrinks back to its
small self: a heap of scrap that rattles away, or an ordinary hen that runs off clucking.

**The mechanics, matched to the era's machines:**
- **Climb and punch.** A monster walks the street, jumps, climbs any building's side and punches holes in it, window
  by window. When enough of a building is broken, it shakes, cracks and falls in a cloud of dust.
- **Eat to heal.** People appear in the windows and on the street: guards, workers, squatters. A monster grabs and
  eats them, and that heals it. Windows also hold food (a pie, a roast hen leg, a can of beans) that heals more. Some
  windows hold harm: a live wire, a lit stick of dynamite, a cactus pot. Eating those hurts.
- **Health** is a bar that drains with every hit and with time spent in the day. Eating refills it.
- **What fights back:** guards fire from windows, trucks fire from the street, and helicopters (our gunship) fly in and
  fire. A monster can punch a truck or a helicopter, or grab and eat a helicopter's pilot. Monsters can punch each other.
- **The city's days.** A screen is one city of the Scablands (Tin Town, the Dead Mall, Ratchet's wall, the Boneyard
  sheds), built from The Duel's own buildings. When every building is down, the day ends with a count of what was
  eaten and destroyed, and the monsters travel to the next place. The days count up, the cities get bigger and the
  guards get more and fiercer. Every few days a bonus day gives food for a short while.
- **Continue.** When a monster is out, its player can pay to go on: the cabinet asks for another go's scrap and the
  monster climbs back in at full health with its score kept. This changes the cabinet's contract (a game may ask the
  cabinet for a continue), and scrap is taken through the open land's own scrap effect as for a go. It touches the
  player's scrap, so the change needs one independent review.
- **Score** comes from every punch, every bite, every building down and every helicopter.

**The look (Kyle, 9 December 2026, after round 3).** "pixel art for junk giant is too blocky ... Buildings are too small
compared to the chicken. This game ought to be playable on full screen. we're not playing a screen on a screen ... this
style is even more rudimentary than the 1987 game, when I'd asked for something closer to the 2018 game." So round 4
replaces the 320 by 200 pixel screen with a modern look:
- **Full window, full resolution.** The game draws with Three.js at the window's own size, from a side-on camera with a
  little depth, as modern versions of this kind of game do. No pixel screen, no scaling up.
- **The Duel's own models, live.** The buildings are The Duel's building models (Tin Town's shacks and gate, the forge,
  the Dead Mall, Ratchet's wall and huts, the Boneyard sheds), stacked and scaled to tower height. The cars and trucks
  are our cars. The people are the crew bodies with their walk. The helicopter is the Kestrel. All are loaded from the
  files the game already serves.
- **Buildings dwarf the monsters.** A tall building stands about three times a monster's height, and a short one about
  twice, so the monsters climb a long way.
- **Damage you can see.** A punched or pecked window breaks out in pieces. Holes spread across the face. A falling
  building cracks, shakes and sinks into a cloud of dust and rubble.
- **The two monsters in 3D:**
  - The Junk Giant is built from real-looking scrap pieces: barrel chest, girder legs, bucket head, plate arms.
  - Big Henny is a big, feathered, comic hen. Her peck, flap and flutter play in full motion, with the wind-up, the dart
    and the bob back.
- The rules in `rules.js` stay the rules. Only their sizes change, for the taller buildings; the rules suite's numbers
  change with them and are not weakened.
- It must hold the game's frame time on Performance on this laptop.

Sounds come from the kit's beeps, our own arcade samples and The Duel's own sounds. No network, no storage, nothing
imported from `src/` (`docs/ARCADE.md`).

**The cabinet.** A second upright, priced at 15 scrap a go and the same again to continue. It stands in a Tin Town
building a player can enter. It has two high-score rows per go when two play, and the second player's initials are
asked after the go. It goes in with `reach: 'preview'` until Claude has played a go of it.

## Done when

- The game's folder and its registry line are in, and round 4 draws it full screen with The Duel's own models. The cabinet change for
  player 2's keys and for continues is in, with its independent review.
- `tools/test-arcade-games.mjs` covers the contract. A rules suite covers climbing, punching, buildings falling, eating
  and healing, harmful windows, the attackers, a monster's end, continues, two players at once, and the days.
- A look sheet shows a city in play with both monsters, a building falling, a bite, a helicopter, and the day's count.
- A scripted player alone reaches day 3 about half the time on one go.
- The four guards and the build pass.

## Design details (Claude, cloud arcade line, 9 December 2026, for the rewritten design)

The design above stands. These are the numbers and rules it left open, settled before the code. Every number is a
first setting that the scripted-player check tunes.

**The field.** Round 4: 320 by 260 points, drawn in 3D at the window's own size (a point is a quarter of a metre in the
picture); round 3's 320 by 200 pixel screen is gone. Health bars and scores across the top of the window, the street
along the bottom 20 points, the buildings between. A window is a square of 10 points; a monster is 28 points wide and 56
tall.

**Players and keys.** One go, one or two players. Player 1: arrows or WASD move and climb, Space punches, F jumps.
Player 2: I, J, K, L move and climb, U punches, O jumps. Player 1 is in from the start. Player 2 joins by pressing any
of their keys at any time during a day, drops in at full health with a score of nothing, and is a second row on the
board. Player 1 is the Junk Giant and player 2 is Big Henny; the monsters play the same.

**Climbing and jumping.** On the street a monster walks anywhere. Up, against a building (its middle within 6 points of the
building's sides), starts a climb; a climbing monster moves along the face and up and down it, and cannot walk off it.
Jump on the street is a hop of 30 points that clears a truck's shell; jump on a wall is a leap off it, away from the
wall, down to the street.

**Windows, in two punches.** A building's face is a grid of windows, 3 or 4 across and 11 to 17 high (round 4: a short
building about twice a monster's height, a tall one about three times; round 3's were 4 or 5 across and 6 to 11 high), spread along the street with 8 to 48 points between them (8 to 22 before round 4, when the wider buildings filled it). A punch lands on
the window in front of the fist (20 points ahead, 26 above the feet, so the street reaches the third row and a hop the
fourth). A glass window takes two punches: the first smashes the glass, the second knocks a hole. A steel window
(from day 3) takes three. A building with two fifths of its windows holed shakes for a second, falls for under a second
in dust, and leaves a low heap; a monster hanging on it slides to the street unhurt.

**Eat to heal.** Windows from the third floor up hold, one at a time and for a few seconds, then they duck away: a guard,
a worker or a squatter; a food (a pie, a ham bone or a can of beans); or a harm (a live wire, a lit stick of dynamite,
a cactus pot). Punching a window with a person or a food eats it: the monster bites, the person or food is gone, and the
health bar refills (squatter and worker 6, guard 8, beans 14, pie 18, ham 22, out of 100); the punch smashes the window
as well. Punching a harm hurts (wire 12 and a stun, dynamite 16, cactus 7); it goes with the punch. People also run
along the street, and a monster on the street eats one with a punch (5). New ones appear in the windows as long as
fewer than a day's limit are showing, so there is always something to eat, but only in a window that still has glass.

**Health is a bar** of 100 that drains 1.0 a second (1.05 before round 4), and by every hit: a guard's shot 6, a truck's shell 11, a
helicopter's bullet 7, a punch from the other monster 5 (numbers tuned so the scripted player reaches day 3 about half the time). It refills by eating. At nothing the monster shrinks for 1.2
seconds (the Junk Giant to a heap of scrap that rattles away, Big Henny to a hen that runs off clucking) and its player
has 9.9 seconds to continue. A monster just hit is struck-proof for 0.5 s.

**What fights back.** Guards in windows fire at the nearest monster within 130 points, measured straight (across and
up or down the tall faces, from round 4). Round 4's taller buildings make a day about a fifth longer, so the gaps
between the attackers' shots and arrivals are 1.2 times round 3's (`STRETCH` in `rules.js`), and climbing is 48 points
a second (36 before), sliding and leaping down faster to match. Trucks (from day 2) drive in,
stop 96 points from a monster and fire shells; a monster punches one three times to wreck it. Helicopters (from day 3,
our Kestrel in the guards' paint) fly in at a height a climbing monster reaches, stop over it and fire three-shot
bursts. A punch at its cockpit, the front half, eats the pilot (12 health, 500 points) and sends it spinning off; a
punch at the body takes three to bring it down (500 points). From day 5 more of everything. A punch knocks any shot out
of the air (5 points). Monsters can punch each other: 5 health and a stagger, 20 points.

**The days.** Day 1 is Tin Town, day 2 the Dead Mall, day 3 Ratchet's wall, day 4 the Boneyard sheds, then round again, with
the day number going up. A day has 3 buildings, then 4 from day 4 and 5 from day 7, taller as the days go on, with more
guards (3 plus the day's number, up to 9) and a faster fire, steel windows from day 3, trucks from day 2, helicopters
from day 3 and, from day 6, two helicopters at once. When every building is down the day ends with a count of what was
eaten and what was destroyed (3 seconds, 300 times the day's number as a bonus), and the next day opens. Every fourth day
is a bonus day: all windows hold food, nothing fights back and the bar does not drain, for 20 seconds; no building
falls, and each food eaten scores 200. Then the next place.

**Continue.** When a player has pressed their punch key within the 9.9 seconds, the game sends the cabinet `{arcade:
'continue', player}`. The cabinet takes the price again if the player has the scrap (through the open land's own scrap
effect, as for a go) and answers `{arcade: 'continued', player, ok}`. On ok the monster climbs back in at full health with
its score kept, struck-proof for 2 seconds; on not ok, or when the seconds run out, the player is out. When both players
are out the go ends. A continue counts as part of the go: it stays spent when the outing ends, as a go does once it
has started.

**Score.** 10 a smashed window, 20 a hole, 100 for a person eaten (150 a guard), 200 a food, 50 a car smashed, 300 a
truck, 500 for a building down, plus 100 for each day, 500 a helicopter (and 500 for the pilot), 20 a punch on the
other monster, 5 a shot knocked down, and 300 times the day's number when a day ends (nothing at a bonus day's end). No score is ever taken away. The best score on the starting board is 20,000.

**The cabinet changes, in src/ (slice 3).** The cabinet sends the game nothing new for player 2: it already passes every
key but Escape, P and M. It gains the continue (the message above, the scrap, the refund rules) and two players on the
board: the game's `score` and `over` messages carry an optional `second`, the second player's score. After `over` the
board takes the first player's row with their initials, and when there is a `second` it asks the second player for their
initials (a screen like the start screen's) and adds that row. The joystick's keys for player 2 are the controls layer's
job on 25 December (PAD-ARCADE-AND-PAUSE gives player 1 their pad keys). This change takes scrap, so it gets one
independent review.

**The scripted player and what the suite checks.** A scripted player alone (it climbs, punches windows, eats what it
reaches, rests at the street when the bar is low and never dodges) must reach day 3 on one go about half the time, from
a fresh seed (between 35 and 65 in 100). A monster left alone must be out within three minutes. A monster that only
sweeps left and right with punch held must score inside a minute and stay in the game for 25 seconds, because the browser
scene `arcade-games` needs that. The rules suite checks every mechanic named on the card, and the two-player and continue
rules.

**The cabinet's place.** It stands in Odessa's forge shed, on the east wall to the north of the first, its screen facing
north, owner Odessa, 15 scrap a go and the same again for a continue. The card says another building, but the only other
one a player can enter, Bess's wash shed (4 by 3 metres), cannot hold a cabinet (see the questions file). It goes in with
`reach: 'preview'`.

**Pictures, in three slices.** Slice 1: the rules, the suite and a playable day, drawn in code with plain shapes so it can be
played and tuned (not the finished look). Slice 2: the sprite tool and its sheets, rendered from The Duel's own models:
buildings from the town shells (`models/wasteland/town/*.glb`), cars and trucks from `cars/*.glb`, people from the crew
bodies, the helicopter from the Kestrel (`heli/kestrel-one.glb`; the game has no other gunship). The two monsters are
drawn in code from their parts. Slice 3: the cabinet's continue and second row, its independent review, the contract
suite, the browser scenes and the hand back.

### Big Henny's moves, as built (Claude, 9 December 2026, after Kyle's "peck, flap, flutter")

Her punch is a peck: the head darts in and out, the gap between pecks is 0.2 s against the Giant's 0.26 s, so she is
quicker and jerkier, and her head bobs as she walks. A peck at a person is a bite with a squawk. On the ground her hop is
a flap: both wings strike the street both ways within 30 points of her. Off a falling building she flutters down at 55
points a second where the Giant slides at 130. No central rule differs between the two monsters; only these moves and
their look do.

## Round 5: the look judge's list (9 December 2026)

Round 4 merges once the laptop's headed `arcade-games` scene passes; the card stays open for round 5. The look judge
passed the full-window 3D, the towers, the buildings' height beside the monsters, Big Henny and her peck, and the crisp
words. Round 5 fixes six things. Settled before building:

1. **The Giant reads as a giant at the play camera.** He is rebuilt as one upright figure of a few big pieces, with an
   outline as clear as the hen's: a bucket head on top with two glowing ember eyes (lit, so they show from the play
   camera), broad tyre shoulders set wider than the chest, a barrel chest, two thick arms hanging at his sides and
   ending in engine-block fists, and girder legs set apart under the chest. No plank sticks out at an odd angle. The
   rusted metal and wood stay as his surfaces, on fewer, bigger pieces. His moves (climb, punch, bite, slide) move
   these pieces.
2. **The hit flash is a short red blink**, not a pale wash: when struck he blinks red a few times in a short burst and
   his rust and scrap show between blinks. Henny's flash is the same.
3. **The continue box never covers the day's count.** It sits below the count, in the lower part of the screen, and the
   count ("DAY 1 DONE", "BUILDINGS") stays whole above it.
4. **People and the things in windows are big enough to aim at**: at least about a fifth of a monster's height on
   screen, and each has a light outline so a player picks it out against the walls. The food and the harmful things in
   windows grow and get the same outline.
5. **The helicopter reads as an attacker**: larger, and flying nearer the camera, at the monsters' depth, not behind
   the towers.
6. Lower priority, done if it costs little: a little rock grain on the mesas, and dust and tyre marks on the ground,
   drawn in code.

The rules do not change; the rules suite and the bot stay as they are. The sheet for round 5: the same eight moments,
plus the Giant at the play camera standing on the street, climbing, punching, and while he is hit.

## Where it stands, 10 December 2026

Round 5 merged in batch 26 (preview only), with the look judge's pass at 95 per cent as the player sees it, and no more
look rounds. The cloud line's work is done. Left: the Director plays Junk Giant by hand in Preview, keyboard and
joystick, then Kyle and Gratian try it. The cabinet stays at preview until then.
