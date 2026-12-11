# ARCADE-GAMES-LOOK: the look plan for Raider Run and Junk Giant

Card: `docs/board/cards/ARCADE-GAMES-LOOK.md`. Written 10 December 2026 by the Arcade looks line (Claude, Fable).

Kyle asked on 10 December for real effort on the two arcade games themselves, graphics included. This page says what
each game's picture lacks today, what the new look is, and what it costs, with test pictures of every part. Both games
were locked by other builders when the plan was made, so the plan's pictures came from test pages that change no game
file.

**Raider Run's look is built in the game** (10 December 2026), on top of Codex's power-ups, loadout and two-player
round. Its before-and-after sheets are `look-3.jpg` and `look-4.jpg`, and round 2 of its shots `look-5.jpg` and
`look-6.jpg`. The look judge passed round 2 (c/look-verdicts 29bdbdf0f: the raiders' shots 5, the wrecks' fire 5, the
tracers on the salt 5) and wants nothing more for Raider Run.

**Junk Giant's sky, light and street are built in the game** (`arcade/games/junk-giant/look.js`, with `look-fx.js`
beside it), on the Director's word of 10 December. The scene calls it in five places (nine lines of `scene.js`),
none of them in a part the Arcade line's roof blow changes; the roof blow merges first and this look after it. The
Giant's back (boiler and stacks) stays a plan until the roof blow has merged.

The play does not change: every rule, number, hit box, save and word on the screen stays as it is. The card changes
only what the player sees.

## The test pictures

- `look-1.jpg`: seven moments of Raider Run. Left, the game as it draws today. Right, the plan's look.
- `look-2.jpg`: seven moments of Junk Giant, the same way.
- `look-3.jpg` and `look-4.jpg`: ten moments of Raider Run with its look built, five to a sheet. Left, the game as
  it was before the look (commit `aeeb06318`, Codex's two-player round). Right, the game on this branch. These are
  round 1: the raiders' shots and the wrecks' fire were redrawn after the look judge's verdict on them.
- `look-5.jpg` and `look-6.jpg`: round 2. The raiders' shots on each of the four lands, the two salt moments of
  round 1 again, and a wreck burning on the salt and on the Wash. Beside each pair, one raider's shot (or the wreck's
  fire) is cut out at full size, before over after. Drawn with `node tools/arcade-look/trial.mjs raider --set shots`.
- `look-7.jpg` and `look-8.jpg`: Junk Giant with its sky, light and street built in the game, six moments. Left, the
  game before the scene called the look (commit `cf69b92f3`). Right, the game on this branch. The last moment shows
  the bonus day's sky over day 1's buildings, because the scripted players do not reach day 4. Drawn with
  `node tools/arcade-look/trial.mjs giant --only 1,2,3,6,7,8`; moments 4 and 5 of that page lay the plan for the
  Giant's back over the game, and are not part of what is built. The look judge's verdict (c/look-verdicts cc108f93a):
  merge, with a round 2 for the far smoke, which showed as a grid of dots.
- `look-9.jpg` and `look-10.jpg`: round 2 of Junk Giant's skies. Left, round 1 (commit `1312733bd`); right, round 2.
  Under each picture the far smoke is cut out at full size. The smoke is now painted small and dark on a sheet of its
  own and laid over the sky enlarged and faint; painted straight onto the sky as many very faint blobs, the
  browser's dithering of each blob had added up to the grid. Measured as the mean change from one pixel to the next,
  round 1 to round 2: Tin Town 2.36 to 0.70 (the plain sky beside it 0.44), Ratchet's Wall 5.35 to 0.97 (0.27), the
  bonus day 3.64 to 1.37 (0.57). The bonus day's sky is also now a gold evening under green-blue, because the judge
  found its first colours close to Ratchet's red sunset. Drawn with
  `node tools/arcade-look/trial.mjs giant --set smoke --before 1312733bd`.

Every picture is a moment of a real go, played by the game's own scripted players and drawn at 1920 by 1080 from the
play camera by the laptop's graphics card, with the game's own words on top. The left and right pictures are the same
moment of the same go.

The pictures come from pages under `tools/arcade-look/`. Junk Giant's page loads the game's own scene and rules
without changing them, and lays the new look over the scene from outside. Raider Run's page stands two copies of the
game side by side: the game's files as they were at the older commit, read from git, and the game as it is in this
folder. To draw them again (a browser job, so each run takes a laptop turn by itself, about two minutes):

```
node tools/arcade-look/trial.mjs raider
node tools/arcade-look/trial.mjs giant
```

Full-size pictures and the cost of each land in `.evidence/arcade-games-look/`, which git ignores.

When a game's look is built, its code moves from `tools/arcade-look/` into that game's folder. Raider Run's is now in
`arcade/games/raider-run/` (`look.js`, `ground.js`, `look-fx.js`). Junk Giant's sky, light and street are in
`arcade/games/junk-giant/` (`look.js`, `look-fx.js`). `tools/arcade-look/` keeps the picture runner, the two
games' before-and-after pages and the plan for the Giant's back (`giant-look.js`).

## Raider Run

### What the picture lacks today

- The ground is one photographed surface laid flat, with soft dark patches. All four lands read as the same carpet in
  a different colour, and nothing on it tells the eye how fast the car is going.
- A shot is a small pale dash. A raider's shot is hard to pick out on the pale lands.
- A blast is a small picture that is gone in a moment. Nothing is left behind: no scorch, no wreck, no smoke.
- Nothing casts a soft shadow or throws light, so cars and raiders look pasted on.

### The look

**The ground, a land at a time.** Each land is painted once in code on a large sheet (256 metres square, so it does
not visibly repeat) and slides under the cars at the game's own speed. The game's photographed ground stays as fine
grain on top. Real raised banks at the edges cast shadows.

| Land | What is painted |
|---|---|
| The Wash | Braided dry channels, cobbles, driftwood, tyre tracks, banks of earth at the sides |
| The Salt Crust | White plates with raised edges and cracks, wet pans, stains, tyre tracks |
| The Everburn | A burnt crust that glows deep red in its cracks, burnt stumps, a few embers |
| The Dead Mall road | Cracked asphalt with worn paint, patches, oil, skid marks and potholes, sand blown over its edges |

**Light.** A lower sun from the upper left, so everything throws a longer shadow. Each land has its own light: warm on
the Wash, hard white on the salt, dim and red on the Everburn, where the cars' headlamps light the ground ahead.
The picture darkens a little towards its edges.

**Shots.** The players' shots are bright tracers that light the ground under them, warm for player 1 and blue for
player 2, with a flash at the gun. On the white salt each tracer also has a solid streak of its player's colour under
it, because light alone does not show on white.

A raider's shot is a crimson ball in a thick black ring, with a hot middle, and it pulses. It is drawn solid: it
covers the ground behind it. Round 1 drew it as light added to the ground, and added light is lost on white salt (the
look judge measured it). The ring and the crimson are the same on every land. Only the middle differs: white hot on
the Wash, the road and the Everburn (where the ball also throws a red glow on the dark crust), and a hot red on the
salt, where a white middle would be lost.

Measured in round 2 on one shot per land, as the brightness of one part over the other:

| Land | Before: middle against the ground | After: middle against the ground | After: ring against the ground | After: middle against its ring |
| --- | --- | --- | --- | --- |
| The Wash | 6.6 to 1 | 1.75 to 1 | 9.56 to 1 | 16.74 to 1 |
| The Salt Crust | 1.81 to 1 | 2.65 to 1 | 13.12 to 1 | 4.95 to 1 |
| The Everburn | 18.44 to 1 | 16.96 to 1 | 1.16 to 1 | 19.74 to 1 |
| The Dead Mall road | 7.18 to 1 | 2.75 to 1 | 6.74 to 1 | 18.54 to 1 |

The middle alone stands out less from the ground on the Wash and the road than it did, because those two lands are
now painted much paler than the old dark carpet, and a white middle is close to pale sand. What makes the shot show
there is the black ring against the sand and the white middle inside the ring. On the Everburn the ring cannot show
on black crust, and the white middle and the red glow do the work, as before.

**Blasts and what they leave.** A flash, a ring, a ball of fire, smoke that drifts off, sparks and thrown scrap. Then
a scorch on the ground and a burning wreck in three pieces, which the ground carries away down the screen. A boss
losing a gun mount gets the same, larger.

**Cars, raiders and bosses.** Their models stay. Each gets a soft shadow under it, dust behind its wheels and a glint
on a star pickup. The bosses throw a large shadow, which sets the gunship above the ground.

### One rule found while tuning

**Nothing on the ground may be as bright as a raider's shot, or be taken for one.** The Everburn's cracks were first
drawn bright orange and its embers thick, and both competed with shots. The cracks are now a deep red and the embers
few. In round 1 a wreck's fire broke the rule: its middle measured 255, 255, 212 to 218, as white as a shot's. The
fire is now a thin, deep orange: its brightest point measures 252, 130, 55 on the salt and 255, 149, 58 on the Wash,
against 255, 243, 207 for a shot's middle. On the salt a shot is told by its black ring and its crimson, which
nothing else on the ground has: a wreck's fire is orange, ragged and wrapped in smoke.

### Drawn in the build (in `look-3.jpg` and `look-4.jpg`, not in `look-1.jpg`)

- **Crates and pickups.** A pickup is a strapped wooden crate with its sign stencilled on every face in its own
  colour. Codex's label now stands behind the crate, so the crate shows. A crate has a soft shadow and a pool of its
  colour on the ground. A crate that is taken bursts into planks and sparks of its colour, and a ring marks the place
  where one drops.
- **The fan and the speed pickup.** The fan's shots are the same tracers, spread. A car with the speed pickup trails
  pale streaks from its back wheels, longer at each level.
- **The salt plates** now differ: some have a strong raised edge and some hardly any, and about one in three is
  shattered by finer cracks.
- **The garage** shows the car alone on its land, with none of the stage's shots or smoke left in the picture.

Removed from the game's scene, because the look draws them now: the flat ground, bank, road and pattern sheets, the
blast and smoke pictures (The Duel's flipbooks), and the capsule shapes of the players' and the raiders' shots. The
rockets' bodies, the stars, the cards, the rocks, the wrecks and every model stay.

### What it costs

Measured on the laptop's graphics card in the ten pictures, while other sessions' jobs were running:

| | Before | With the look |
|---|---|---|
| Draw calls a picture | 33 to 98 | 30 to 106 (4 to 8 more in play, 3 fewer in the garage) |
| Triangles a picture | 27,000 to 63,000 | 35,000 to 69,000 |
| The scene's own work each frame, middle value | 0.8 to 1.8 ms | 1.4 to 2.5 ms |
| The game ready to play after it opens | about 1 second | about 2.6 seconds |

Every kind of sprite is one draw call however many are on the screen. The game's floor is 55 frames a second with the
game's own work under 8 ms in 95 of 100 frames (`docs/ARCADE.md`); the browser check `arcade-games` decides that.

**Painting the lands.** A land takes about two seconds to paint. The first stage's land is painted before a go opens.
The other three are painted a little in each frame: 3 ms a frame while a menu, a banner or the garage is up, 1 ms a
frame in play, the land of the stage chosen in the garage first. All three are done within the first stage. One case
is left: a player with every stage open who rides straight out to a late stage within a few seconds of the garage
opening waits up to two seconds at that stage's banner, once, while its land is finished.

## Junk Giant

### What the picture lacks today

- The whole picture is one orange-brown: sky, hills, ground, buildings and monsters share a colour and a brightness,
  so the monsters do not stand out and the four places look alike.
- The sky is a flat fade. The street is a plain dark strip with dashes.
- A smashed window is a dark hole. Nothing burns, and a falling building raises little dust.
- On a wall the Giant will face the wall, his back to the camera (Kyle's choice, 10 December; the Arcade line's
  ARCADE-JUNK-GIANT-FACE-WALL). His back is a bare barrel, and the player will look at it for most of a go.

### The look

**A sky for each place.** Painted in code and fitted to the camera: Tin Town at dusk, deep blue down to gold with lit
clouds and the sun low over the hills; the Dead Mall under a hard blue noon with white cloud; Ratchet's Wall at a red
sunset; the Boneyard under a pale green-gold sky (painted, not yet pictured, because its first day is a bonus day).
Far smoke rises from the town and a few birds cross.

**Light and air.** A warmer, stronger sun and a cooler light from the sky, so lit sides and shaded sides part. A light
from behind picks out roofs and shoulders. Haze thickens with distance, so the far hills go pale and the buildings in
play stand in front of the town behind them.

**The street.** Old asphalt with a worn double line, patches, cracks, tyre marks and drain covers; paving slabs under
the buildings; a kerb on the near side with low junk along it (drums, tyres, crates, a hydrant), kept lower than a car.
Lamp posts stand in the gaps between the buildings with wires sagging between them. Each lamp glows and lights the
pavement under it.

**Buildings as they break.** A share of the smashed windows hold a fire that licks out, smokes up the wall and leaves
soot above the window. When a building comes down, dust rolls out along the street both ways and sheets of the
building fly and land.

**The Giant.** A boiler is strapped to his back, in his own rusted steel: a firebox door that glows at its slits, a red
valve wheel, hoses to his shoulders and two stacks that rise over them and smoke. Picture 4 shows him at the play
camera, facing the wall; picture 5 shows the same close up. The pack is picture only; his hit box does not change.

**Everything else that moves.** A soft shadow under each monster and dust at its feet when it walks. Headlamps that
throw a beam along the road, and red lamps behind. The helicopter's searchlight finds the nearer monster. Shots glow.

### Not in the pictures yet

- **Big Henny** gets the same shadow, dust and light as the Giant. Nothing more is planned for her: she already reads
  well, and best of all against the new skies.
- **The people.** At the two dusk places, a warm light in windows that still have someone in them, so the player sees
  at a glance which windows are worth a punch. Walkers get a small shadow.
- **The fires** are soft shapes in these pictures. The build draws them as tongues of flame that move.
- **The bonus day** gets a sky of its own, as it has today.

### What it costs

The sky, light and street as built, measured on the laptop's graphics card in the six pictures of `look-7.jpg` and
`look-8.jpg`, while other sessions' jobs were running:

| | Before | With the look |
|---|---|---|
| Draw calls a picture | 200 to 303 | 210 to 312 (9 or 10 more) |
| Triangles a picture | 275,000 to 389,000 | about 3,600 to 4,100 more |
| The scene's own work each frame, middle value | 3.1 to 4.3 ms | 3.6 to 4.7 ms |
| The same, 95 frames in 100 under | 5.1 to 7.0 ms | 5.6 to 7.0 ms |
| The game ready to play after it opens | about 1.4 seconds | about 2.1 seconds |

The lamp posts are joined into two pieces (their iron and their glass). In the real game, with the Arcade line's
roof blow merged beside the look in a scratch copy, the browser check `arcade-games` passed without a window on a
busy laptop: Junk Giant at 56.3 frames a second, its own work under 5.4 ms in 95 of 100 frames, ready in 3.1 seconds.
Junk Giant has little room above its floor of 55 (the Integrator saw 54.4 once before this card). If the floor is
ever at risk, the junk along the kerb goes first, then the lamp posts' shadows. The Giant's pack, when it is built,
is joined into three pieces.

## The order of work once a lock is free

Raider Run is done through step 4, and step 5 is with the look judge and the Integrator. For each game, when the
Director says its lock is free:

1. Merge current `integration/wasteland` into `lane/ARCADE-GAMES-LOOK`, so the look is built on what the other
   builders finished (the crates and pickups in Raider Run; the wall pose, the climb and the roof blow in Junk Giant).
2. Move the look into the game's own folder and wire it into the game's scene. The game still imports nothing from
   outside its folder and the arcade kit.
3. Draw what "Not in the pictures yet" lists for that game.
4. Run the game's suites, the arcade contract and cabinet suites, the four guards and the build; then `arcade-games`
   and the frame-time check through `node tools/laptop-turn.mjs`.
5. Hand a before-and-after look sheet from the play camera to the look judge, and the merge to the Integrator.

Raider Run touches `arcade/games/raider-run/scene.js` and adds files beside it. Junk Giant touches
`arcade/games/junk-giant/scene.js`, `monsters.js` (the pack) and `textures.js` (the skies), and adds files beside them.
Neither touches `rules.js`.

## For the look judge and the Director

- Tin Town moves from a flat tan afternoon to dusk, and Ratchet's Wall to a red sunset. This is the largest change of
  mood in the plan. **Decided by the Director, 10 December: yes to both**, so the monsters stand out from the sky.
  The look judge's view agreed. Kyle saw both choices the same day and said: "those are fine".
- The Giant's stacks rise a little above his head. **Decided by the Director, 10 December: the stacks stay above his
  head**, because his back is what the player sees on every wall and it needs the outline. Kyle: "those are fine".
