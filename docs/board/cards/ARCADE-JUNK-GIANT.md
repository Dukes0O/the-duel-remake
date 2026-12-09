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
