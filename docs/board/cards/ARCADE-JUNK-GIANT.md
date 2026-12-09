# ARCADE-JUNK-GIANT

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 9 December 2026: "I'd love it to build the 2018 arcade version of The Rampage ... Gratian would love playing that
game. If we can't properly recreate it, it should adopt the game mechanics of that era and can use existing assets from
our game like buildings, cars, people, helicopter."

We do not recreate another company's game: `docs/ARCADE.md` forbids copying an existing game's name, characters,
pictures, sounds, music, levels or look, and asks for a different theme and at least one different central rule. So
this card makes an original game in the style of the mid-1980s "giant monster smashes the city" machines, the second
game for Tin Town's arcade. Its pictures come from our own game's models.

## Design (Claude, director, 9 December 2026)

**Working title: Junk Giant.** Kyle and Gratian may rename it; the id stays `junk-giant`.

**The idea.** The player is a giant that Odessa bolted together from scrap. Each go is a day in the Dead City, the
empty towers beyond the Dead Mall. The giant pulls the towers down for Tin Town's scrap, while the city's old guards
try to stop it.

**What the player does (one player; Kyle and Gratian take turns and share the board).**
- Left and right walk the street. Up and down climb a tower's side when the giant stands against it.
- Space punches. Each punch breaks the wall square in front of the fist, floor by floor. When enough of a tower is
  broken, it shakes, then falls into a cloud of dust, worth a bonus.
- F grabs. It picks up a car from the street, a crate from a ledge, or a person from a window.
- A screen is one city block, seen from the side, with three to five towers. When every tower is down, the giant walks
  off the right edge to the next block, and the blocks get harder through the day.

**The central rule that differs: the giant's health is its own body.** The giant has no bar. Every hit knocks a piece
of scrap off its body, which the player sees fall away (an arm plate, a shoulder, the head's bucket). A car or crate
grabbed with F is bolted back on, and the piece shows. When the last piece falls, the frame collapses and the go
ends. So the city's cars are the giant's food, and grabbing one is a choice: mend now, or keep punching.

**People are rescued, never eaten.** Squatters wave from windows. Grab one with F and the giant sets the person down
safely at the street's edge, and they run off waving, worth points. A tower that falls with people still inside costs
points and shows them climbing out of the dust, shaking their fists. No one is hurt on screen.

**What fights back.**
- Guards in windows throw bottles and fire slings.
- Trucks drive in and fire from the street.
- From block 3, the gunship helicopter crosses the sky and fires bursts. A punch when it is in reach knocks it
  spinning off the screen, worth a big bonus.
- From block 5, a crane-truck arrives to mend towers floor by floor unless the giant stops it.

**Score.** Scrap per broken square, a bonus per tower down, more per rescue, and the most for the helicopter. A go lasts
about 3 to 8 minutes for a steady player. The best score on the starting board is 20,000.

**Keys** follow `docs/ARCADE.md`: arrows or WASD, Space and F, so the joystick works through the same keys on 25 December.

**The look.** 1980s arcade: a side view, a low-resolution screen (the kit's page scales it up), and a limited palette
per block. The pictures are sprite sheets rendered from our own models into the game's own folder (`arcade/games/
junk-giant/art/`), made by a tool script that is committed with them:
- towers from the Dead Mall and Tin Town shells;
- cars from the game's own roster;
- people from the crew bodies;
- the helicopter from our gunship.

The giant itself is new, drawn in code from junk pieces (barrel chest, girder legs, bucket head, plate arms), so its
pieces can fall off and bolt back on. Sounds come from the kit's beeps and our own arcade samples. No network, no
storage, and nothing imported from `src/`, as `docs/ARCADE.md` requires.

**The cabinet.** A second upright, owned by Odessa or by someone the arcade line picks with a reason, standing in
another Tin Town building a player can enter. It goes in with `reach: 'preview'` until Claude has played a go. Price:
15 scrap.

## Done when

- The game's folder, its registry line, and the sprite tool with its rendered sheets are in.
- `tools/test-arcade-games.mjs` covers the contract, and a rules suite covers the body rule, the rescues, the towers
  falling, the helicopter and the score.
- A look sheet shows a block in play: the giant whole and the giant losing pieces, a tower falling, a rescue, and the
  helicopter.
- A scripted go reaches block 3 on its first try about half the time, so a tween can see the helicopter.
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
