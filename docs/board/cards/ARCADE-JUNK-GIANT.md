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
