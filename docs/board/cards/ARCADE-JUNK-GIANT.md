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

**Working title: Junk Giant.** Kyle and Gratian may rename it; the id stays `junk-giant`.

**Two players at once.** Player 1 uses the keyboard: the arrows or WASD, Space to punch, F to jump. Player 2 uses the
joystick (25 December): the cabinet passes the stick and two buttons to the game as a second key set (I, J, K, L, U to
punch, O to jump), so the game reads keys only and player 2 can be tested on the keyboard before Christmas. Either
player can join at any time, and either can play alone.

**The two monsters are our own,** from the Scablands:
- the Junk Giant, Odessa's scrap giant (barrel chest, girder legs, bucket head);
- Big Henny, a Home Ground hen grown huge.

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

**The look.** A side view in the style of an 1980s arcade screen (the kit's page scales the small screen up). The
pictures are sprite sheets rendered from our own models into `arcade/games/junk-giant/art/` by a tool script committed
with them:
- The Duel's buildings: Tin Town's shacks and gate, the Dead Mall, Ratchet's wall and huts, the Boneyard sheds;
- our cars and trucks;
- the crew bodies, for people;
- our gunship.

The two monsters are new. Sounds come from the kit's beeps and our own arcade samples. No network, no storage, nothing
imported from `src/` (`docs/ARCADE.md`).

**The cabinet.** A second upright, priced at 15 scrap a go and the same again to continue. It stands in a Tin Town
building a player can enter. It has two high-score rows per go when two play, and the second player's initials are
asked after the go. It goes in with `reach: 'preview'` until Claude has played a go of it.

## Done when

- The game's folder, its registry line, and the sprite tool with its rendered sheets are in. The cabinet change for
  player 2's keys and for continues is in, with its independent review.
- `tools/test-arcade-games.mjs` covers the contract. A rules suite covers climbing, punching, buildings falling, eating
  and healing, harmful windows, the attackers, a monster's end, continues, two players at once, and the days.
- A look sheet shows a city in play with both monsters, a building falling, a bite, a helicopter, and the day's count.
- A scripted player alone reaches day 3 about half the time on one go.
- The four guards and the build pass.

## Design details (Claude, cloud arcade line, 9 December 2026)

The director's design above stands. These are the numbers and rules it left open, settled before any code. Every
number is a first setting that the scripted-go checks below tune; the rules suite pins what the card asks for.

**Screen.** A wide screen of 320 by 200 points (the kit's page takes any size and scales it up, so a 1280 by 800
window shows it at exactly four times). The street is the bottom 24 points; the sky and the towers fill the rest, under
a strip of score. A square of a tower is 10 points on a side, and the giant is 28 points wide and 56 tall, so a
square is about a fifth of the giant's height.

**The street and the towers.** The towers are facades along the street and the giant stands in front of them. Left and
right walk. Up climbs a tower's face when the giant stands against it (its middle is within 6 points of the tower's
sides), and down comes back; while it hangs on a face it cannot walk off it, and at the street it walks anywhere.
Space punches (hold to keep punching, one punch every 0.26 s). A punch lands on the square in front of the fist, 20
points ahead of the giant's middle and 26 points above its feet: a giant on the street reaches the third row, and a
climbing giant reaches the row at the height it has climbed to. A square breaks in one punch; a reinforced square
(from block 3, drawn with a steel plate) cracks first and breaks on the second. A tower with half its squares broken
shakes for a second, then falls for under a second into dust, and leaves a low heap. Towers have 4 or 5 squares across
and 6 to 11 floors, more floors as the blocks go on, and a block has 3 towers, then 4 from block 3 and 5 from block 5.
When the last tower of a block is down, GO RIGHT flashes and the giant walks off the right edge into the next block.

**The giant's body is its health.** It has twelve pieces: two arm plates, two shoulders, the chest plate, the belt, the
back tank, two knee plates, two shin plates and, last, the bucket head. A hit knocks off the next piece in that order,
and the piece is seen flying away. When the bucket falls the frame collapses and the go ends. There is no bar and no
count on the screen. Grab (F) a car from the street and the giant bolts back the last two pieces it lost; a crate
mends one. After a hit the giant is struck-proof for 0.9 s, so a burst costs one piece. The body carries from block to
block, and a new block does not mend it.

**People are rescued, never eaten.** A window holds a squatter, a guard or a crate, on the fourth floor or higher, so
the giant on the street never meets one. A fist stops at the sill of a window with a squatter or a crate in it, so
a squatter is never hit. F with a squatter in front of the hands sets them down safely on the street beside the giant,
and they run off waving: 150 points. A tower that falls with squatters still inside gives its bonus less 100 points
for each (never less than nothing), and the squatters climb out of the dust, shaking their fists. A crate taken from a
ledge mends one piece. Guards who lose their window run off, 25 points, and are not hurt.

**What fights back.** A guard in a window throws a bottle at the giant when it is within 130 points, every 6 s in block
1 and more often in later blocks; from block 2 some guards fire slings instead, a straight and faster stone. A punch
knocks any bottle, stone or shell out of the air, 5 points. From block 2 a truck drives in and stops 96 points from the
giant and fires a shell every 3 to 4 s; it takes 3 punches, 100 points, and leaves a crate on the street. From block 3
the gunship crosses at a height the giant can reach by climbing: it stops over the giant for two seconds and fires
three-shot bursts, and one punch knocks it spinning off the screen, 1,000 points. From block 5 a crane-truck stops by
the tower with the most broken squares and mends one broken square every 1.4 s until a fourth punch smashes it, 150
points. Enemies hold still during the block's banner and after a block is cleared.

**Score.** 10 a broken square (15 for a reinforced one), 250 a tower and 300 a block times the block's number, 150 a
rescue, 100 a truck, 150 a crane, 1,000 the gunship, 25 a guard, 20 for a car or crate, 5 a shot knocked down. The
best score on the starting board is 20,000. No score is ever taken away.

**Keys.** Arrows or WASD move and climb, Space punches, F or Enter grabs. Nothing else.

**How a go grows.** Each block has more guards (2 plus the block's number, up to 8), a faster throw, trucks from block
2, the gunship from block 3 and the crane from block 5, and taller towers with more steel in them. A steady go
(about three to eight minutes) reaches blocks 3 to 5.

**Checks that tune it.** A scripted player (in the rules suite: it climbs, punches, mends when it is down to half its
body, and never dodges) must reach block 3 on its first try, from a fresh seed, about half the time (between 35 and 65
in 100 seeds), and must fall at least one time in ten before block 2, so no one tunes the game to a walkover. A giant
left alone must lose its body within three minutes, and a giant that only sweeps left and right with Space held must
score inside a minute and live for 20 seconds, which is what the browser scene `arcade-games` needs.

**The cabinet.** Price 15 scrap; best 20,000. Odessa's forge shed (the first cabinet's room) is where it stands, on the
east wall to the north of the first, its screen facing north. Slice 3 sets the exact spot with the contract suite.
This differs from the card's "another Tin Town building": the only other building a player can enter is Bess's wash
shed, 4 by 3 metres, and no spot in it keeps the cabinet's player more than 2.5 metres from Moss's place at the hose,
which `tools/test-arcade-games.mjs` requires, so the cabinet cannot stand there without breaking that check. A new
building would change the town's shell and the world's signatures, and is a card of its own. It goes in with `reach:
'preview'`, as every new game does.

**Pictures, in three slices.** Slice 1 (the rules, their suite and a playable block) draws everything in code with
plain shapes, so it can be played and its balance tuned; it is not the finished look. Slice 2 is the sprite tool and
its sheets, from our own models: the towers' facades from the Tin Town shells (`homes.glb` and the other town
shells), cars from `cars/*.glb`, people from the crew bodies in `crew/*.glb` and the helicopter from the Kestrel
(`heli/kestrel-one.glb`). The game has no gunship of its own; the Kestrel, painted as the guards' own, is the
helicopter, and the card's "gunship" is the role it plays. Slice 3 is the cabinet, the contract suite, the browser
scene and the hand back.
