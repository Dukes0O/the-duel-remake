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
none of them in a part the Arcade line's roof blow changes; the roof blow merges first and this look after it.

**The Giant's pack and the monsters' light are built too** (10 December, after the Director's word that the roof blow
had passed; the roof blow, `e4fe529d3`, is merged into this branch). The pack is in `monsters.js`; the air behind
the buildings, the back light and the glow behind a monster are in `look.js`.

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
  `node tools/arcade-look/trial.mjs giant --only 1,2,3,6,7,8`; moments 4 and 5 of that page then laid a plan for the
  Giant's back over the game, and were not part of what was built. The look judge's verdict (c/look-verdicts cc108f93a):
  merge, with a round 2 for the far smoke, which showed as a grid of dots.
- `look-9.jpg` and `look-10.jpg`: round 2 of Junk Giant's skies. Left, round 1 (commit `1312733bd`); right, round 2.
  Under each picture the far smoke is cut out at full size. The smoke is now painted small and dark on a sheet of its
  own and laid over the sky enlarged and faint; painted straight onto the sky as many very faint blobs, the
  browser's dithering of each blob had added up to the grid. Measured as the mean change from one pixel to the next,
  round 1 to round 2: Tin Town 2.36 to 0.70 (the plain sky beside it 0.44), Ratchet's Wall 5.35 to 0.97 (0.27), the
  bonus day 3.64 to 1.37 (0.57). The bonus day's sky is also now a gold evening under green-blue, because the judge
  found its first colours close to Ratchet's red sunset. Drawn with
  `node tools/arcade-look/trial.mjs giant --set smoke --before 1312733bd`. The look judge passed it (c/look-verdicts
  7f3042b0e) and asked for a little more smoke at Ratchet's Wall, which is done.
- `look-11.jpg` to `look-14.jpg`: the Giant's pack, and the monsters against the town. Seven moments. Left, this
  branch with the roof blow merged and nothing else (commit `f6c814a57`); right, the branch now. Under each picture
  the monster highest on a building is cut out at full size (under picture 5, the middle of the close view). The
  measures are under "How far the monsters stand out" below. Drawn with
  `node tools/arcade-look/trial.mjs giant --set walls --before f6c814a57`.
- `look-15.jpg` and `look-16.jpg`: the Giant's limbs spread on a wall, for the look judge's note on the roof blow's
  sheet that on the right edge "the near arm and both legs crowd together in front of the barrel". Four moments from
  behind at the play camera, each with the Giant cut out at full size: a building's left edge, its right edge, the same
  edge a moment later with other limbs moving, and the left edge of a building whose side wall the camera sees. Left,
  the branch as the pack was pushed (commit `a0a746864`); right, the branch now. These are staged goes, as the roof
  blow's sheet was: the Giant alone on day 1, driven through the real rules to an edge and up it. Drawn with
  `node tools/arcade-look/trial.mjs giant --set climb --before a0a746864`.
- `look-17.jpg`: round 2 of the bonus day's air, after the look judge's verdict on `look-11` to `look-14`
  (c/look-verdicts a92d1723e: merge, with a round 2 for the bonus day, whose air took the gold out of the town).
  Picture 8 again, and picture 4 for the stacks' smoke. Left, the branch with the roof blow merged and no air
  (`f6c814a57`), as in `look-14.jpg`; right, the branch now. Drawn with
  `node tools/arcade-look/trial.mjs giant --set walls --only 4,8 --before f6c814a57`.
- `look-18.jpg`, `look-19.jpg` and `look-20.jpg`: card ARCADE-GAMES-LOOK-2, the look's last five items, two moments
  to a sheet, each with a cut at full size. Left, the branch as it merges in the arcade batch (`7ece4d0a7`); right,
  the card's branch. `look-18`: the lamp light in windows with someone in them, at Tin Town and at Ratchet's Wall.
  `look-19`: people running in the street by day and their shadows; the fires in smashed windows. `look-20`: the
  Giant on an edge whose side wall is out of sight, for his far leg; the stacks' smoke while he climbs at dusk. Drawn
  with `node tools/arcade-look/trial.mjs giant --set last --before 7ece4d0a7`.

Every picture is a moment of a real go, played by the game's own scripted players and drawn at 1920 by 1080 from the
play camera by the laptop's graphics card, with the game's own words on top. The left and right pictures are the same
moment of the same go.

The pictures come from pages under `tools/arcade-look/`. Each game's page stands two copies of the game side by
side: the game's files as they were at an older commit, read from git, and the game as it is in this folder. To draw them again (a browser job, so each run takes a laptop turn by itself, about two minutes):

```
node tools/arcade-look/trial.mjs raider
node tools/arcade-look/trial.mjs giant
```

Full-size pictures and the cost of each land in `.evidence/arcade-games-look/`, which git ignores.

When a game's look is built, its code moves from `tools/arcade-look/` into that game's folder. Raider Run's is now in
`arcade/games/raider-run/` (`look.js`, `ground.js`, `look-fx.js`). Junk Giant's sky, light and street are in
`arcade/games/junk-giant/` (`look.js`, `look-fx.js`), and the Giant's pack is in that game's `monsters.js`.
`tools/arcade-look/` keeps the picture runner and the two games' before-and-after pages.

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

**Light and air.** A warmer, stronger sun and a cooler light from the sky, so lit sides and shaded sides part. Haze
thickens with distance, so the far hills go pale.

**What sets the monsters apart from the town** (the look judge's point on `look-7` and `look-8`: the monsters read no
better than before). Three things, each place with its own colours:

- A sheet of air stands just behind the buildings in play and tints the ground, the town and the hills beyond it:
  darker and cooler at the dusk places, paler by day, and a pale warm gold on the bonus day (round 2: a dark
  green-blue air there had turned the gold town grey olive). The buildings in play and the monsters on them stay in the
  full light. The sky is drawn after this sheet, so the air never dulls the sky.
- The light from behind comes from the side where the place's painted sun stands, low, and catches the sun-side edges
  of roofs, walls and monsters.
- A soft warm glow sits in the air behind a monster's chest wherever a building stands behind him. On a roof he
  stands against the sky and has none. On a building's edge the glow is in two parts that meet at the building's
  corner: half of it in front of the face, and the rest further back in the gap, behind the Giant's far leg (which
  stands round the corner). As one sheet in front of the face it paled that leg.

**The street.** Old asphalt with a worn double line, patches, cracks, tyre marks and drain covers; paving slabs under
the buildings; a kerb on the near side with low junk along it (drums, tyres, crates, a hydrant), kept lower than a car.
Lamp posts stand in the gaps between the buildings with wires sagging between them. Each lamp glows and lights the
pavement under it.

**Buildings as they break.** A share of the smashed windows hold a fire that licks out, smokes up the wall and leaves
soot above the window. When a building comes down, dust rolls out along the street both ways and sheets of the
building fly and land.

**The Giant.** A boiler is strapped to his back, in his own rusted steel: a domed top, iron bands, a firebox door with
three glowing bars, a red valve wheel, a pressure gauge, a hose to each shoulder and two stacks that rise above his
head and smoke (Kyle, 10 December, on the stacks above his head: "those are fine"). The firebox throws a glow that
shows only from behind him. The player sees the pack whenever he climbs, because on a wall he faces the wall. In
`look-12.jpg`, picture 4 shows him at the play camera and picture 5 the same close up. The pack is picture only; his
hit box does not change.

**The Giant on a wall, spread** (`look-15.jpg`, `look-16.jpg`). He hugs the building's corner with a limb on each side
of it. His far hand grips the front of the corner post and his far boot stands round the corner on the building's
side wall, so that leg hangs down under him. His near boot steps out along the face and his near hand grips the face
higher than before, above his shoulder. From behind the player now sees an arm up, a leg out and a leg down, each
apart from the others, beside the pack. All four hands and feet touch the building at every pose up the wall, and each
hold stays put while it is held (the roof blow's measure, unchanged). The pose is the same on both edges, in a mirror.
Seen straight on from behind, over every pose up the wall: his two boots were 8.0 points apart across the picture and
are now at least 18.2 (a boot is 7.6 wide); his near fist was 16.0 points above his near knee and is now at least 23.2.
The suite holds both (`test-arcade-junk-giant`, section 19).

**Everything else that moves.** A soft shadow under each monster and dust at its feet when it walks. Headlamps that
throw a beam along the road, and red lamps behind. The helicopter's searchlight finds the nearer monster. Shots glow.

### Not in the pictures yet

- **Big Henny** gets the same shadow, dust and light as the Giant. Nothing more is planned for her: she already reads
  well, and best of all against the new skies.
- **The people.** At the two dusk places, a warm light in windows that still have someone in them, so the player sees
  at a glance which windows are worth a punch. Walkers get a small shadow. Built in card ARCADE-GAMES-LOOK-2
  (`look-18.jpg`, `look-19.jpg`); the shadow shows only a little, as "The last five items" below says.
- **The fires** are soft shapes in these pictures. The build draws them as tongues of flame that move. Built in card
  ARCADE-GAMES-LOOK-2 (`look-19.jpg`).
- **The bonus day** gets a sky of its own, as it has today.

### The last five items (card ARCADE-GAMES-LOOK-2)

Built on a branch of its own, made from `7ece4d0a7`, so the tip that merges in the arcade batch did not move.

- **Lamp light in the windows.** At Tin Town and Ratchet's Wall a window with a person in it glows warm, with a little
  light on the wall round it. The glow is drawn in front of the glass, because the glass hides most of what stands
  behind it. A steel shutter shows no light, so someone behind a shutter is still a surprise. Food and harmful things
  have no light: the light means a person. The Dead Mall, the Boneyard and the bonus day have none, because a lamp
  does not show by day.
- **The runners' shadows.** A soft patch on the road at each runner's feet and another on the pavement's edge behind.
  This item did not come to much. The camera sees the street nearly edge-on, so a shadow on it is a sliver a few
  pixels high, and the road is dark, by day too. The runners already cast a true shadow, which shows as a small
  smudge on the pavement. Moving the runners onto the pale pavement would show a shadow better, but the Arcade line
  placed them in the road, in front of the monsters' boots, and that was left alone.
- **The fires.** Each fire is a bed of fire in the window with three tongues of flame over it. A tongue is born at
  the sill, climbs as it thins and leans from side to side, and is gone above the window's top as the next is born,
  so the fire is never the same shape twice.
- **The Giant's far leg.** On an edge whose side wall the camera cannot see, the leg round the corner stands in the
  building's shadow and was nearly black. Each leg now has its own copies of its materials, and the leg round the
  corner is given a little glow while he is on a building's edge. A lamp near his boot was not used: one more light
  would cost every lit thing in the scene a little on every frame.
- **The stacks' smoke at dusk.** The nearer stack smoked half as much as the far one and its puffs were smaller. Both
  now smoke about alike, with larger puffs, and at the dusk places the smoke is paler, warmer and thicker.

### How far the monsters stand out

Measured on the pictures of `look-11` to `look-14` at full size. The page draws each picture a second time without
the monsters; the pixels that differ are the monster. "Apart" is how far the monster's mean colour is from the mean
colour of what surrounds him, and "edge" is the mean change in colour across his outline; both are out of 441, and a
larger number stands out more. Before is commit `f6c814a57`.

| Moment | Monster | Apart, before to after | Edge, before to after |
|---|---|---|---|
| 1 Tin Town | Big Henny on a building | 62.8 to 106.4 | 61.1 to 103.5 |
| 1 Tin Town | The Giant on a building | 46.3 to 81.6 | 49.5 to 81.4 |
| 2 Tin Town, a building coming down | The Giant in the street | 65.4 to 80.3 | 67.9 to 76.4 |
| 2 Tin Town, a building coming down | Big Henny in the street | 70.7 to 75.8 | 93.2 to 86.7 |
| 4 The Giant climbing | The Giant on a building | 65.9 to 96.3 | 63.7 to 83.4 |
| 6 The Dead Mall | The Giant on a building | 126.0 to 184.7 | 98.9 to 155.3 |
| 6 The Dead Mall | Big Henny on a building | 96.3 to 147.2 | 145.4 to 179.0 |
| 7 Ratchet's Wall | The Giant on a roof, against the sky | 90.5 to 83.0 | 90.8 to 94.7 |
| 8 The bonus day | The Giant on a building | 115.2 to 127.7 | 76.3 to 106.9 |
| 8 The bonus day | Big Henny on a building | 109.4 to 124.5 | 82.8 to 106.9 |

Two rows do not rise. On a roof at Ratchet's Wall the Giant stands against the sky, which the sheet of air leaves
alone, and the back light now lights him in the sunset's own orange, so his colour is a little nearer the sky's; his
outline is unchanged. In the dust of a falling building Big Henny's outline measures a little lower. The same moment
measured a few points differently from run to run, because sparks, smoke and dust fall differently each time.

Measured again on four of the moments after the spread and the glow's two parts (before is still `f6c814a57`): Tin
Town, Big Henny apart 103.7 and edge 97.8, the Giant apart 78.5 and edge 75.6; the Giant climbing, apart 91.4 and
edge 89.2; the Dead Mall, the Giant apart 187.4 and edge 157.9, Big Henny apart 151.4 and edge 181.5; the bonus day,
the Giant apart 143.9 and edge 125.3, Big Henny apart 123.0 and edge 114.2. A first try moved the whole glow onto the
building's face beside the monster; that cost the monsters a good part of what they had gained (Tin Town's Giant fell
to 67.7), so it was not kept.

**The bonus day, round 2** (`look-17.jpg`). The look judge measured the town at the left of picture 8: its mean
colour went from gold (180, 138, 82) to grey olive (112, 112, 84) under the first air, and the spread between each
pixel's strongest and weakest colour fell from 97 to 30. The picture page now takes the same measure (the far town
at the left of the picture, drawn without the monsters). With the pale gold air: the town with no air 168, 130, 76,
spread 92; the town now 190, 151, 91, spread 99. The monsters stand further forward than under the dark air: the
Giant apart 114.3 to 174.7 and edge 77.0 to 127.1, Big Henny apart 106.2 to 151.7 and edge 83.1 to 107.8. The glow
behind the monsters is softer there, because a strong glow on pale air made a bright patch. For comparison, Tin
Town's dusk air takes its town from 164, 117, 96 (spread 68) to 118, 91, 104 (spread 32), which is the dusk the
Director chose.

**The stacks' smoke.** The look judge noted that climbing in Tin Town the nearer stack had little smoke and read as a
black pole. The cause was not the colour alone: he climbs at 48 points a second and the smoke rose at 12 to 18, so it
was left behind his pack, out of sight. The smoke now leaves the stacks faster than he climbs, there is a little more
of it, and at the dusk places it is pale, lit by the low sun, because dark smoke does not show against a dusk town.
In picture 4 of `look-17.jpg` it shows as a thin pale wisp at the top of the nearer stack; it is still thin there.

One thing found while building it: the game draws nothing below the ground (so a falling building sinks out of
sight), and that includes the sky's sheet. The sky must stand nearer than the ground's far edge, or the line where the
sky is cut off shows as a dark bar at the horizon.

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
ever at risk, the junk along the kerb goes first, then the lamp posts' shadows.

The Giant's pack and the monsters' light, measured the same way in the seven pictures of `look-11` to `look-14`
(before is `f6c814a57`, which already holds the sky, light and street):

| | Before | With the pack and the light |
|---|---|---|
| Draw calls a picture | 171 to 310 | 4 to 6 more |
| Triangles a picture | 206,000 to 355,000 | about 2,100 to 2,200 more |
| The scene's own work each frame, middle value | 1.8 to 3.0 ms | 2.0 to 3.3 ms |
| The whole frame to the end of its drawing, middle value (four pictures) | 5.1 to 5.6 ms | 5.3 to 5.8 ms |

The pack is joined into three pieces, one for each material, and its firebox glow is a fourth. The scene's own flat
sky, road, kerb and road line, which the look had only hidden, are removed from `scene.js`, with the scene's table of
sky colours and `skyTexture` in `textures.js`.

In the real game (this branch at `3278526d3` with the scene mend `f59553a47` merged beside it in a scratch copy,
which is deleted), the browser check `arcade-games` passed without a window: Hold the Wall 56.6 frames a second;
Junk Giant 56.7, its own work under 3 ms in 95 of 100 frames, ready in 2.6 seconds; Raider Run 56.6, its own work
under 4.6 ms, ready in 1.9 seconds. Two runs earlier the same evening did not pass, on a laptop at about 60 per cent
load from other sessions' jobs: Hold the Wall at 53 frames a second in one (this line's own suites were running beside
it) and Junk Giant at 49.1 in the other. The side-by-side timing above says the pack and the light add about 0.2 ms
to a frame of 5.5 ms, which cannot account for that; the run with a window on a laptop alone is still owed.

After the spread (`b9299465a`, again with the scene mend in a scratch copy, deleted), the same check passed without a
window: Hold the Wall 59.7 frames a second; Junk Giant 59.9, its own work under 3.3 ms in 95 of 100 frames, ready in
2.6 seconds; Raider Run 60, its own work under 4 ms, ready in 1.5 seconds. The glow's second part is one more draw
call; the spread itself costs nothing.

After the bonus day's round 2 and the smoke (`de4cc53d6`, the same scratch copy, deleted), it passed again without a
window while the Integrator's booked jobs were running: Hold the Wall 57.4 frames a second; Junk Giant 59.8, its own
work under 6 ms in 95 of 100 frames, ready in 3.4 seconds; Raider Run 60, its own work under 5.5 ms, ready in 2.4
seconds. All three games measured slower than an hour before, the two this round did not touch included, so the
laptop's load is the likelier cause; side by side in one page the scene's own work was the same before and after
(2.2 and 2.2 ms climbing, 4.1 and 4.2 ms on the bonus day).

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
- The look judge said merge for the sky, light and street (c/look-verdicts cc108f93a) and passed the far smoke's
  round 2 (7f3042b0e). The Director then said the roof blow had passed and gave this line the Giant's body and pack:
  the roof blow (`e4fe529d3`) is merged into this branch, the pack is built, and the monsters are set apart from
  the town (`look-11.jpg` to `look-14.jpg`, for the look judge). Everything merges together in the arcade batch
  of 11 December, the roof blow first.
- The Director then passed on the look judge's note from the roof blow's sheet (the near arm and both legs crowd
  together on the right edge) and asked for his limbs spread, all four still on the wall. That is built
  (`look-15.jpg`, `look-16.jpg`, for the look judge). One thing to judge there: his far boot now stands on the
  building's side wall, round the corner, where the roof blow's sheet had both boots on the face.
- The look judge passed the pack and the monsters' light (c/look-verdicts a92d1723e: pack 5, stacks 4, monsters
  against the town 4, Ratchet's smoke 5, bonus day's mood 3) and asked a round 2 for the bonus day's air, not held.
  That is drawn (`look-17.jpg`), with more smoke from the stacks while he climbs.
- The look judge passed the Giant's spread limbs (c/look-verdicts ba8accb7f: outline from behind 5, up from 4; the
  same on both edges 5; hands and feet on the building 4; the pack with the pose 5). The far boot on the side wall
  passes Kyle's rule. Not held: on an edge whose side wall the camera cannot see, the far leg is nearly black and
  could pass for a hanging leg at a quick look; a little light on that boot would settle it.
- The look judge passed the bonus day's round 2 (c/look-verdicts 395a4c07f: the bonus day's mood 5, up from 3; the
  monsters on the bonus day 5; the stacks' smoke 4). Not held: in Tin Town the nearer stack still reads partly as a
  black pole while he climbs. Tin Town's dusk air stays as it is.
- Nothing is open with the look judge now. Left for later cards: a little light on the far boot, more smoke on the
  nearer stack at dusk, and the list below.
- Card ARCADE-GAMES-LOOK-2 built the rest on a branch of its own: the warm light in windows with people in them, the
  walkers' shadows, fires drawn as moving tongues of flame, a little light on the Giant's far leg and more smoke from
  his stacks at dusk (`look-18.jpg` to `look-20.jpg`). The walkers' shadows show only a little, for the reasons
  under "The last five items".
- The look judge passed all five with no round 2 (c/look-verdicts a02952119: lamp light in windows 5, fires 4, the
  Giant's far boot 5, the stacks' smoke at dusk 4, the runners' shadows 2). A lit window measured 165 against 80 for
  its neighbour in Tin Town and 164 against 60 at Ratchet's Wall, and the person's outline stayed about as clear as
  on dark glass. On the shadows the judge could not tell the after picture from the before at the play camera's size;
  they do no harm, and the judge wants no more work on them. Not held: the nearer stack itself is still a dark pole.
  Not judged from stills: the flames' movement. The look of Junk Giant is done; what is left is the frame check
  with a window on a laptop alone.
