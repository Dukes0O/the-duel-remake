# RADIO-ARCADE-TREAT

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's goodwill lane, after RADIO-GOODWILL and after ARCADE-CABINET-1 has merged and been played.

Kyle, 8 December 2026: the arcade owner in Tin Town treats the player to a new and totally different game, as a
reward for goodwill. The design is `docs/story/the-radio.md`, section 7.6. ARCADE-CABINET-1 builds the arcade and its
first cabinet, and names its keeper and its building. This card builds the second cabinet, which the keeper gives the
player when Tin Town reaches Family. It keeps scores and changes what a go costs, so it gets one independent review.

## What is settled

- **A completely different game,** of another old arcade kind from the first cabinet's (if the first is a shooter,
  the second is a driving or a digging game), under ARCADE-CABINET-1's own rules: a game of our own on a Scablands
  theme that copies no existing game's name, characters, pictures, sounds, levels or layout, and keeps the mechanics of
  the old game it follows (docs/ARCADE.md); drawn in code on the cabinet's screen; two to
  five minutes a go; easy to start and hard to master; the keyboard, and the joystick through the same controls.
- **The game is Junk Karts** (Kyle, 11 December 2026): karts built from scrap race round Tin Town's yards and the wall
  (`docs/ARCADE.md`). Kyle: "it must be a wickedly fun game." Fun decides every choice: speed, the feel of a slide and
  a bump, pickups worth fighting over, a race that stays close to the last corner. Soren (arcade lead) settles its
  design in writing under "Design" with the mechanics of the old kart racers it follows, before any code, and plays it
  by keyboard, wheel and joystick before the look judge sees it.
- **The gift:** at Family, the keeper wheels the cabinet out of the back room under a sheet, drums on a bin lid and
  pulls the sheet off. It is free for him for good; before Family nobody can play it. At One of us, goes on the first
  cabinet are on the house (RADIO-GOODWILL's ladder decides both; this card reads it).
- **Its high-score board** works as the first cabinet's, shared by Kyle and Gratian, and starts with the keeper's
  score on it for the player to beat.
- **Behind** `tin-town-arcade` and `scablands-radio`.

## Design: Junk Karts (Soren, arcade lead, 11 December 2026)

**Working title: Junk Karts.** Kyle and Gratian may rename it; the id stays `junk-karts`. Where this section and the
settled list above differ, this section is the later word: the game fills the window in live 3D (Kyle, 9 December
2026: no screen on a screen), and it plays on the wheel as well as the keyboard and the joystick.

### What it follows, and what is ours

It follows the console kart racers of the 1990s, the 1992 one most closely, with the power slide's boost from its 1996
follower. Their mechanics are kept, as `docs/ARCADE.md` asks. The karts, drivers, tracks, pickups, numbers, pictures,
sounds and tunes are ours, and nothing is taken from those games' characters, courses, items or figures.

The mechanics kept:
- a field of eight karts, seen from behind the player's kart;
- a cup of races on different tracks, with points by finishing place, and the cup won on points;
- engine classes, each faster than the last;
- karts of different builds: weight, speed, grip and how quickly they get going;
- a hop that starts a power slide, and a boost for a slide held long enough;
- boxes on the track that give a random pickup, better pickups for karts further back, and one pickup held at a time;
- pickups of these kinds: one thrown forward that bounces off walls, one that chases the kart ahead, a trap dropped
  behind, a short burst of speed, a few seconds of being too big to stop, and a rare one that hunts the leader;
- coins on the track that raise a kart's top speed a little each and spill when the kart is hit;
- rivals that stay near the player, so a race is close;
- two players at once, side by side on the screen.

**Fun decides every choice** (Kyle: "it must be a wickedly fun game"). Four things are tuned until they feel right by
hand, and the numbers below are first values only:
1. **Speed, from close in.** Kyle, 11 December 2026: "sometimes the excitement comes from being close to the action.
   The farther away you are, the less it feels like you're actually in the action." The camera rides low and close
   behind the kart, about a kart's length back and a little above the driver's head, so the kart fills the bottom of
   the screen and speed, bumps and near misses fill the rest. It never pulls back to show the whole track. The camera
   swings a little late into a slide and shakes on a bump. Its view widens a little with speed and more on a boost,
   dust and grit fly from the wheels past the camera, and the track's edges rush past close to the kart.
2. **The slide.** A tap of the hop makes the kart bounce. Held with a turn, the hop becomes a slide, and the kart swings
   its tail out and holds a tight line. Sparks from the back wheels turn amber after 0.8 seconds of sliding and white
   after 1.6. Letting go on amber gives a boost of 0.6 seconds, and on white 1.2 seconds.
3. **The bump.** Karts are solid and push each other. A heavy kart shoves a light one aside; a kart rammed from behind
   at full speed jumps forward with a clang and a puff of rust. A wall turns a kart along it with sparks and a scrape;
   it never stops a kart dead.
4. **A close race.** The race stays close to the last corner by three things working together: better pickups the
   further a kart is behind the leader (by distance, not only by place); a slipstream, where a kart that follows close
   behind another for a second and a half gets a short burst; and rivals that ease off by up to 4 per cent when far
   ahead of the nearest player and push by up to 4 per cent when far behind. No rival ever slows where a player can
   see it happen.

**One comic moment for every mechanic** (`docs/board/decisions.md`, "Over the top on purpose"): a kart flattened by Big
Wheels springs back up like a pancake on a spring; the leader hit by the rocket is thrown into the sky in a burst of
fireworks and lands spinning; a kart rammed hard bounces on its nose; a driver who lands a white boost shouts.

### The karts and the drivers

Four builds, each made from Tin Town's scrap, and the player picks one at the start of a go:

| Kart | Weight | Top speed | Getting going | Grip | Its way |
| --- | --- | --- | --- | --- | --- |
| The Bathtub | heavy | high | slow | firm | bullies the field in a bump |
| The Oil Drum | middle | middle | middle | middle | the easy one to learn |
| The Pram | light | lower | quick | sharp | turns tight, gets shoved far |
| The Bedframe | middle | high | slow | loose | long slides, the hardest to master |

The player's driver wears the player's initials on the kart. The six rivals are Tin Town's yard kids and the Road
Rats' kart crew, in their own karts and colours. None of them is one of the story's named people, so no named
character is given a second body.

### The pickups (our own)

Kart-sized wooden crates stand in rows across the track and come back a few seconds after a kart takes one. A kart
holds one pickup and uses it with `F`; with Down held, a thrown pickup goes backwards.

| Pickup | Kind | What it does |
| --- | --- | --- |
| Hubcap | thrown forward | rolls straight and bounces off walls for a few seconds; a kart it hits spins out |
| Rat Trap | chases | runs along the track after the kart ahead and snaps on its back wheel |
| Oil Can | trap | a slick dropped behind; a kart that drives into it spins out |
| Gas Bottle | burst | a short burst of speed, enough to cut across rough ground |
| Bin Lid | shield | held behind the kart, it stops one hit from behind, or it can be thrown forward like a Hubcap |
| Big Wheels | too big to stop | for six seconds the kart grows monster-truck wheels, goes faster, rides over rough ground and flattens any kart it drives over |
| Firework | hunts the leader | rare, only for karts well behind: a rocket of the Rats' stolen fireworks flies to the leader and throws that kart into the air |

A spin-out stops a kart for about a second and a quarter and spills three of its bolts onto the track for anyone to
take.

**Bolts** (the coins) lie in lines across the track. Each bolt a kart holds raises its top speed by 1 per cent, up to
ten bolts. A kart with no bolts spins out when bumped hard. The bolts held at the finish count in the score.

### The tracks: Tin Town's yards and the wall

A cup is three races, three laps each, and a lap takes about 22 seconds at the middle class, so a race takes a little
over a minute and a cup about four minutes. Every track has a wide line for a new player and a shortcut that pays a
skilled one.

1. **The Forge Yard.** Round Odessa's forge shed and through the market stalls, past the pump. Wide, with long sweeping
   turns for learning the slide, and a hop over the forge's scale that gives a little air. The shortcut runs under the
   stalls' awnings and takes a white boost to clear.
2. **The Wall Run.** Inside Tin Town's wall, up a ramp of planks onto the walkway along its top, and off a jump over the
   gate back down into the yard. Narrow on the walkway, where a bump can push a kart off the wall. The shortcut runs
   through the puddles by Moss's wash shed, where the grip is loose.
3. **The Junk Pile.** Round and over the town's scrap heap: banked turns on its sides, a big jump off a car's bonnet
   and oil puddles that skid. The shortcut goes over the heap's top, a Gas Bottle or Big Wheels jump.

The tracks are built in live 3D from Tin Town's own models, textures and ground (`public/assets/`), at dusk, with the
town's lamps lit. They follow Tin Town's look, but each track's layout is laid for racing, not measured from the map.

### Classes, the score and the board

- **Classes:** Rattle (the start), Roar (faster, rivals sharper) and Scream (fastest). Rattle and Roar are open from
  the start; Scream opens when a player wins the Roar cup. The game keeps which classes are open, and the best place
  in each cup, under the player's initials with `keep` (`docs/ARCADE.md`, "Keeping progress").
- **Points by place, each race:** 10, 8, 6, 5, 4, 3, 2 and 1. The cup goes to the most points after three races.
- **The go's score** for the board: each race's points times 1,000, plus 50 for each bolt held at each finish, plus
  5,000 for winning the cup, times 1 at Rattle, 1.5 at Roar and 2 at Scream. A perfect cup at Rattle scores about
  36,500.
- **The board** starts with Odessa's 30,000 at the top, beatable at Rattle by a strong player and at Roar by a good
  one, with Tin Town's people below her in steps.
- **Targets for the tuning** (`docs/board/decisions.md`: easy should be winnable often): a player who tries wins the
  Rattle cup in about six goes of ten, Roar in about three of ten, and Scream rarely. In most races, the top four karts
  are within three seconds of each other on the last lap.

### Two players, and the controls

A second player joins at the kart choice by pressing fire on the joystick or the wheel. The screen splits into left
and right halves, and both race in the same field of eight. Each player picks a kart and keeps a score; the
`second` score goes to the cabinet as `docs/ARCADE.md` says. The keyboard is always one player's: two people never
share it (the keyboard and the joystick at once is fine, since 9 December 2026).

| Way to play | Steer | Gas | Brake and reverse | Hop and slide | Pickup |
| --- | --- | --- | --- | --- | --- |
| Keyboard | Left, Right | Up | Down | Space | `F` (Down and `F` throws back) |
| Joystick (T.16000M) | the stick, side to side | the stick forward | the stick back | the trigger | the thumb button |
| Wheel (T128P) | the wheel | the gas pedal | the brake pedal | the right paddle | the left paddle |
| A pad | the left stick | A | the left trigger (B stays the cabinet's) | the right shoulder | X |

**The cabinet passes analogue steering** for this game, a change to the cabinet that this card makes. Today the
cabinet turns every control into keys, so a wheel could only steer full left or full right. A registry line with
`axes: true` asks the cabinet to send `{arcade: 'axes', player, steer, gas, brake}` with each step (steer from -1 to
1, gas and brake from 0 to 1) from the wheel's and the joystick's own setup, as well as the keys. A game without
`axes` gets keys only, as before. `docs/ARCADE.md` adds the message in the same commit, and the cabinet's suite checks
that the keys still reach a game with `axes`.

### Where the cabinet stands: an open question for the Director

The forge shed's floor is full with three cabinets, and The Derrick takes the only floor in Moss's wash shed. The
gift needs a room. My pick: a back room on the forge shed, a small lean-to that a player enters from the shed, so the
keeper wheels the cabinet "out of the back room" as the story says. It would be a card for the Scablands line (walls,
door, walking outlines and solids), built before this card's cabinet is placed. The Director and Kyle decide.

## Files

Named on the first commit, beside ARCADE-CABINET-1's files: the new game's rule and drawing, its headless suite, the
cabinet's place in the arcade building, and the keeper's lines. Changed: the arcade's cabinet table and its price
check (from ARCADE-CABINET-1), `src/world/open/open-cues.js`, `src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- The game's own headless suite (scoring, lives, a go grows harder, a go lasts two to five minutes).
- `tools/test-radio-goodwill.mjs`: the cabinet cannot be played before Family and is free at Family; goes on the first
  cabinet are free at One of us and paid below it; scrap is never taken for a free go.
- ARCADE-CABINET-1's suites, unchanged, and `tools/test-feature-flags.mjs`.
- The four guards and `npm run build`. One independent review of the price and the scores.
- A browser scene with pictures of the unveiling and a go in play.

## How this lane works

- Codex builds it in a laptop lane (Kyle prefers the laptop to the cloud): branch `codex/RADIO-ARCADE-TREAT` from
  `origin/integration/wasteland`, once the cards it needs have merged. Push
  that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-ARCADE-TREAT.md` for each round: what was built, what differs from the card, each check
  and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
