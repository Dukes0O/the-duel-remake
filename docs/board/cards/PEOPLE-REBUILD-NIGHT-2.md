# PEOPLE-REBUILD-NIGHT-2

The short board entry controls current state, ownership, dependencies and locks.

## Built by a Claude session on Opus, beside the Ash Men (Kyle, 5 December 2026)

Kyle, 5 December 2026, about 18:00: "For some of the people, I'm wondering if you might be able to kick those off yourself
in an Opus session. You can put it on high effort, maybe even extra effort, if that's what it takes." This card is
the one: its list is written, the Walkers are in every chapter still to come, and the two boys of
`PEOPLE-REBUILD-LATER-NIGHTS` wait for Wim's body.

**When a person is finished (Kyle, 6 December 2026, after Wim's round 6):** "95 is good. ... I just don't want endless
rounds being spent on one character when we've got many to do, and the characters will never be perfect." A person
is finished at 95% as the player sees that person, judged at the nearest distance the game shows the person: on foot
in a talk the camera stands about 2.8 m from the head, which is then about 70 to 90 pixels tall on the laptop, and
in Night 2 the gate camera stands 8 m away. The close-up sheets still find faults, but a fault earns another round
only if it shows at that distance. Each round is scored by someone other than its builder (Claude for a Codex card,
a separate helper that has not read the builder's notes for Claude's own): on 6 December Claude scored Wim's round 6
at 85 to 90 close up, and an independent judge scored it 65. By this measure Wim's head was finished at round 4;
rounds 5 and 6, on the join between her carved head and her collar, changed nothing a player can see.

- **It builds while Codex builds the Ash Men**, so it has its own lock (`walkers-art`) and keeps to its own files:
  one recipe file a person (as `tools/blender/ash_smotherer.py` is one man's), one new file for the table of a
  child's proportions, each person's stand file under `tools/scenarios/people-stand/`, the photographs, and the
  built bodies under `public/assets/models/wasteland/trial/` until a person is accepted. It changes no line of
  `tools/blender/crew_rig.py` or `tools/blender/people-crew.py`. Lines added to the shared lists (the catalogue, the
  credits, `test-people-bodies`, `test-blender-output`, `people-stand.mjs`, `src/world/cast.js`, `CAST_STAND_INS`)
  go in at a hand-over, after current `integration/wasteland` is merged in.
- **The photographs are all in** (`tools/blender/references/night-2/`, made by Codex's picture tool on the closed
  card `PEOPLE-PHOTOS-NIGHT-2`, 5 December 2026): five views each of Wim, Rell, Dace and Moss, and four walker
  bodies with two heads each. The sheets are in `docs/board/looks/people-photos/`.
- **Wim's plain body is accepted (Claude, 5 December 2026, 19:05, the helper's commit `3cfef6839`).** Measured in
  the running game: 1.16 m, 5.47 heads tall, legs 0.45 of her height, shoulders 1.34 heads. Beside a grown woman she
  reads as a child of six and not as a small adult.
- **Wim dressed, round 2: her body and clothes are accepted, her head goes to round 3 (Claude, 5 December 2026,
  20:10, the helper's commit `fe76bc0da`, sheet `docs/board/looks/people-night-2/round-2.jpg`).** The jacket, cuffs,
  leggings, boots and salt match the photographs from all three sides, the jacket swings with the legs and no leg
  comes through it, and she keeps the crew's limits (6,400 and 1,720 triangles, 500,680 bytes). From the side her
  face is not yet a child's profile: below the cheek the jaw and throat show as one pale slab down to the collar. From
  the front her lower face runs too long, the ear flaps are short, and a black crescent shows at the collar. Round 3
  is the head alone (the helper's brief holds the details). Accepted as they are: the jacket's readings in the sun
  (chest 15 dark, skirt 14 bright, as sunlight shades a coat), the hat's colour, the neck at 0.53 of the head's
  depth (the hat is part of that depth; the photograph gives 0.48), and 5.32 heads tall measured with the hat.
- **Wim's head, round 3: her side outline and ear flaps are accepted, and her lower face goes to round 4 (Claude,
  5 December 2026, 21:55, the helper's commit `deb006b42`, sheet `docs/board/looks/people-night-2/round-3.jpg`).**
  From the side she now has a child's profile: the largest gap to the side photograph is 2.7 mm, and her nose, lips
  and chin stand out. The ear flaps hang as the photographs show. Still wrong: from the front her jaw ends in a
  straight edge across the face, where the photograph's jaw curves in to a narrow chin (the flaps hide the jaw's
  outline, so it is traced from the skin's edge inside the photograph); below her chin a pale block with vertical
  streaks reaches down to the knit, where the photograph shows only shadow; in the three-quarter view bands cross her
  cheek at mouth height, because each point takes one photograph or the other; a dark line crosses her forehead and
  reads by lamp light as a smear over her right eye; at the back the hat's band juts out as a shelf; and two flat
  dark patches sit at the jacket's collar. Accepted as they are: the hat's shape, the face's features from the front
  and side, and the body's picture detail at 498 pixels a metre (down from 550; the clothes still read at full length).
- **Wim's head, round 4: her face is accepted, and her throat and ear flaps go to round 5 (Claude, 6 December 2026,
  00:29, the helper's commit `3bcc269fc`, sheet `docs/board/looks/people-night-2/round-4.jpg`).** From the front and
  the side she reads as the girl in the photographs. Her jaw from the front is within 2.6 mm of the edge traced on
  the photograph, her side outline within 2.9 mm, the creases and the brow ledge are gone (64 folded edges on the
  face down to 2), and she keeps the limits (6,450 and 1,720 triangles, 516,840 bytes). Still wrong: under her chin a
  flat tan-to-grey panel with a hard top edge and dark smears reads as a box, and by lamp light a squared orange band
  of the jacket's collar shows behind it, where the photograph's knit rises high round the neck and leaves only a
  narrow strip of throat in shadow; from the side and at three-quarters the flap and the band behind it make a flat
  slab that juts back behind her head with a stepped lower edge (round 3's flap hung closer to the photograph), and
  from behind the band is a box and the flaps are flat boards; by lamp light a dark smudge sits on her right
  forehead, and a pale streak runs down her right cheek. Round 5 is those three alone, in one fit round. At 8 m, the
  distance at which the player meets her in Night 2, none of this shows.
- **Wim's head, round 5: her ear flaps, hat band and jacket collar are accepted, and her throat goes to round 6, the
  last on this head (Claude, 6 December 2026, 02:12, the helper's commit `a4a8c83b1`, sheet
  `docs/board/looks/people-night-2/round-5.jpg`).** From the side and at three-quarters the flap hangs behind the ear
  as cloth with a round tip; from behind, the band follows the round of the head; the squared orange band behind the
  throat is gone, and the knit rises round the neck to the line traced on the photograph. The smudge on her right
  forehead and the streak on her right cheek are locks of the photograph's own hair, and they stay. Still wrong: a
  thin dark line runs level under her jaw from the chin back to the flap and reads as a cord tied under her chin; a
  dark speck sits in the strip of throat, and the knit's lower V has grey and pale patches where the photograph shows
  brown ribbed knit (blue 14 short). Side outline 2.4 mm, jaw 2.6 mm, limits held (6,450 and 1,720 triangles,
  512,632 bytes).
- **Wim's head is accepted at round 6 (Claude, 6 December 2026, 03:53, the helper's commit `7f211cbd4`, sheet
  `docs/board/looks/people-night-2/round-6.jpg`).** The cord under her jaw is gone from the side by day and by lamp
  light: the jaw's underside, which no photograph sees, had taken the hair's colour, and now takes an even skin colour
  from her throat. The knit's V is brown as in the photograph, with no grey or pale patches. The committed `wim.glb` is
  still round 5's, because the last build was stopped at 03:45 for the night check; the helper builds it once after
  06:30 and checks it on the stand against the sheet. Kyle saw the sheet on 6 December 2026 and said: "This is good
  enough." Wim's head is finished: the three small things the round left (a dark speck in the throat, a lighter patch
  on the back of the collar, a darker band under the jaw by lamp light, none of them seen at 8 m) stay as they are,
  and no further head round is made.
- **The walk's foot slide is this card's, after Wim's head is accepted.** In the game's walk (`poseFigure`,
  `src/world/story-people-view.js`) one cycle covers 0.86 of a person's height, but the swing of the legs does not
  cover that ground, and it follows a sine, so a planted foot slides: 46 cm for each metre on a grown woman and 78
  cm on Wim, whose legs are a smaller share of her height. Every story person walks this way. Mend it in the same
  helper's session, after merging current `integration/wasteland` (other cards edit that file often): the cycle's
  length from each person's leg length, and a planted foot held still on the ground through its stance, to within
  5 cm for each metre walked on Wim, the plain woman and one rebuilt crew body. Run every suite that names
  `story-people-view.js`. Every figure on the stand also stands 2.5 cm into the drawn ground; measure whether the
  game's own scenes show the same before mending it.
- **The walk's foot slide is mended (Claude, 6 December 2026, the helper's commits `ed5d535f3`, `25f43986a` and
  `57e19d511`, sheet `docs/board/looks/people-night-2/look-1.jpg`, the walk before and after).** Each leg stays on the ground
  for 55% of the cycle, straight with the foot flat, then swings forward with the knee bent; the step is drawn from
  hip to ankle, and a walking thigh cancels the hips' turn and rock. Planted feet now move 3.4 cm for each metre on
  Wim (24.6 before), 2.0 on the plain woman (19.4) and 1.8 on Clinker's rebuilt body (7.6); each planted foot is one
  still mark, and the swinging foot lifts about 10 cm. `tools/test-walk-foot-slide.mjs` walks the three real bodies
  and holds the 5 cm limit. Wim's model file from the round 6 code (`85ccd4bab`) matches `round-6.jpg` on the stand.
  Running is unchanged and still slides. **The ground, measured (`tools/scenarios/people-ground.mjs`):** the game's
  scenes stand people 2.5 cm into the drawn ground (2.1 to 2.8 cm at the camp, 2.5 cm for all 13 at the pump), and on
  the East Road at the Night 2 gate everyone but Auntie Solder stands 8.5 to 9.5 cm under the road's surface, about a
  child's boot, because people are set on the land and the road is drawn about 6 cm above it. The cause is `rawShift`
  in `src/world/scablands-drawn-feet.js`, which takes off the near ground's lift (`NEAR_GROUND.lift`, 0.025 m) and does
  not look at road surfaces. **Next on this card, before Rell:** stand people on the drawn ground, and on the road's
  surface where a road is drawn, judged in the Night 2 gate picture at 8 m.
- **Change note, people on the drawn ground and the road (settled 6 December 2026, before the code).** Only people on
  foot change. Cars, rigs and cinders share the same shift and keep today's answer. The people view passes an option
  for a person's footing to `shift` and `shiftFor` in `src/world/scablands-drawn-feet.js`, and with that option the
  shift leaves the near ground's lift in place and stands the person on the top of what is drawn:
  the drawn near ground, or the road's ribbon where it lies above that ground. The road's height is read from the
  ribbon pieces as built, triangle by triangle, as the gorge's height already is. The ribbon's edge fades into the
  ground across its last part, so across that fade the footing passes from the road's surface to the ground's. Target:
  a planted boot's sole on the drawn surface to within 1 cm. Proof: `tools/scenarios/people-ground.mjs` holds everyone
  at the camp and the pump within 1 cm of the drawn ground and everyone at the Night 2 gate within 1 cm of the road's
  surface, Auntie Solder included, and `docs/board/looks/people-night-2/look-2.jpg` shows the gate at 8 m before and
  after. If cars also prove to sink into the road, that goes to the people line's session as its own card.
- **People stand on the drawn ground and the road (Claude, 6 December 2026).** Measured with
  `tools/scenarios/people-ground.mjs`, which now holds the 1 cm limit: at the Night 2 gate every sole is within 0.2 cm
  of the surface under it (8.5 to 9.5 cm under the road's surface before, and Auntie Solder 2.5 cm into the ground),
  at the camp within 0.4 cm (2.1 to 2.8 cm before) and at the pump within 0.1 cm (2.5 cm before). The handcart
  stands with its people, so a pusher's hands and Wim on the cart stay on it. The camera stand's spot took a story
  person's height from Night 1's home, 6 cm above the ground there, so on the road that person would have floated;
  the stand and the measurement now set story people at the ground's height, and the crew on the stand keep theirs.
  The gate at 8 m before and after: `docs/board/looks/people-night-2/look-2.jpg`.
- **Rell, round 1 (Claude, 6 December 2026), scored 74 at talk distance and 82 at 8 m.** `tools/blender/people-rell.py` dresses her from her
  photographs on the female base: the rust coat as one shell from collar to salt-whitened hem, the sleeves, the
  trousers, the scarf and head carved from the two head photographs, and the canvas pack as a solid fixed to the chest
  joint. Her side photograph has her arms spread forward and back across her body, and her front photograph shows the
  pack between her arms and her body, so the coat's outline is drawn by hand on those rows. The model has 7,897
  triangles in 447 KB. The stand (`PEOPLE_STAND=rell PEOPLE_STAND_TRIAL=rell`) draws her on her own spot outside the
  Night 2 gate at talk distance, with the camera where `talkCameraPose` puts it (2.83 m from her head, her head 70 px
  tall in a 1920 by 1200 window), and at the gate's 8 m, by day and by lamp light:
  `docs/board/looks/people-night-2-rell/round-1.jpg`. The salt rake is not built yet. A trial body keeps its own
  width on the stand, so when Rell moves into the game her width in the cast list becomes 1.
- **Rell, round 2 (Claude, 6 December 2026), scored 81 at talk distance and 86 at 8 m.** Her arms are now lowered to 16 degrees out from her
  sides instead of 4, so the sleeves stand clear of the coat and her hands hang below the cuffs. The scarf's knot,
  which hangs beside her jaw in the front head photograph, is cut from that photograph, so it no longer paints a pale
  lump beside her neck. The photographed shadows below her nose and ahead of her ear are lightened before painting,
  and the carved cheeks are moved back by up to 2.5 cm, so the side photograph's profile no longer paints a dark line
  across her mouth and jaw. Her salt rake is built in code in `src/world/story-people-view.js` like the other carried
  things: it is held head down in her right hand, the toothed board rests by her foot, and it is put away while she
  sits or sleeps. For now only her rebuilt trial body carries it. The stand hides parked cars in the talk pictures.
  The model has 7,897 triangles in 445 KB: `docs/board/looks/people-night-2-rell/round-2.jpg`.
- **Rell, round 3 (Claude, 6 December 2026), scored 85 at talk distance and 87 at 8 m.** Her hands were photographed palm forward and came out nearly white, so the skin in each hand's box on the body
  photographs is now brought to her face's colour. The base body has no finger joints in the game, so her hands are
  posed in her model: the build bends the base hand's fingers by their own angles on each side, her right hand closed
  and her left half closed at rest. The lower face's shadows are now lifted as a whole area with soft edges, so the
  line of her mouth stays; in round 2 each pixel was lifted to its surroundings, which blurred her mouth. The coat's
  collar and the sleeves' cuffs were closed inside with a dark patch, which showed as a black gap beside her neck and
  at her wrists; those patches now take the colour of the skin beside them. Her salt rake is now carried head up, about
  2 m tall: her right forearm is raised as a staff is held, the shaft stands through her closed fist, and the board
  stands above her head with its white, salt-crusted teeth pointing up. The shaft is worn dark at her grip and grey low
  down. The talk pictures are cut from 110 px above her crown, so the board is in them. The model has 7,897 triangles
  in 446 KB: `docs/board/looks/people-night-2-rell/round-3.jpg`.
- **Rell, round 4 (Claude, 6 December 2026), her last round, scored 88 at talk distance and 88 at 8 m.** Her salt rake is rebuilt in the people view so that it reads as an old working tool: its head is grey
  wood, uneven and split along the grain, with dull salt built up in small lumps along its lower edge. Its eight teeth
  leave the head's back edge leaning back at an angle, each a different length, two broken off short. The shaft is
  uneven and grimy, black where her fist holds it and grey with dried salt low down. The collar's inside now takes her
  shirt's colour. The front head photograph's lifted zone now ends just under her chin, because it had lifted the
  jaw's shadow on her neck into a light streak under her near jaw. The model has 7,897 triangles in 446 KB:
  `docs/board/looks/people-night-2-rell/round-4.jpg`.
- **Rell is finished (Claude, 6 December 2026).** An independent judge scored every round on one scale; round 4
  scored 3 points above round 3, and the judge expected no more than a point or two from another, so Claude stopped
  there under Kyle's measure. At talk distance a player may still notice her soft mouth and rounded profile, with a dark
  band across her mouth and chin by lamp light; while her face is painted from photographs, more rounds cannot take
  this much further. By day her rake read a little like dark iron rather than old grey wood, so its head was greyed
  and its shaft sun-bleached at the start of Dace's work (`18221889f`).
  When her body moves into the game, the rake's trial-only condition in the people view is widened and her width in
  the cast list goes from 1.13 to 1.
- **Dace, round 1 (Claude, 6 December 2026), scored 76 at talk distance and 84 at 8 m.** `tools/blender/people-dace.py` dresses him from his
  photographs on the male base at 1.58 m, the fourteen-year-old's row, starting from Rell's build. His shirt is one
  shell from the collar to its frayed hem, his arms are bare below the rolled sleeves, and his trousers end above his
  boots, the right knee patched. His satchel is its own solid at his left hip, painted only from the satchel on each
  photograph. What Rell's build learned over three rounds is in from the start: his hands take his face's colour and
  are posed in the model, the right closed and the left at rest; his lower face's shadows are lifted as one soft-edged
  area; the hair hanging beside his jaw is cut from the front head photograph before painting; the collar's and cuffs'
  inner caps take the undershirt's and the skin's colour; his arms rest 15 degrees out; and parked cars are hidden from
  the talk pictures. His joints are read from his photographs, which make him 7.5 heads tall (the table says 7), with
  legs 0.46 of his height (the table 0.5) and shorter forearms than the table. He holds up an old tin hurricane lantern
  by its bail, built in code in the people view like Rell's rake and only on his trial body for now; its glass glows
  dimly and its tin is dull, rusted and sooty. The Night 2 code gives him no lantern: the card puts the lantern at the
  ford, and on Night 2 Auntie Solder's ladle is drawn beside him while he is chased and caught. The model has 6,500
  triangles in 384 KB: `docs/board/looks/people-night-2-dace/round-1.jpg`.
- **Dace, round 2 (Claude, 6 December 2026), scored 82 at talk distance and 85 at 8 m.** The judge found round 1's
  head short of his photographs. His hair's mass is now carved from the hair's own outline on
  both head photographs. The crown rows had been set below the top of his hair, which cut it off flat and left a pale
  lid on his crown; they are now set at the top of each outline. The hair is painted from the photographs' hair only,
  with the sky caught inside it filled from the hair beside it. Twenty curling tufts break the outline, the ones on top
  lying flat. The top of his hair is raised 6 mm, so his head is 7.0 heads tall at rest and 7.07 in the stand's pose
  (the table: 7.0). His neck is drawn into his photographs' width, which closes the flaps at the collar. Under his
  chin the paint was 112 in lightness against his cheeks' 145 and is now 136, so the dark patch by lamp light that
  remains is shading of his chin's downward-facing underside. His boots are painted brown from the boots' own area and
  are a fifth wider. The lantern's tin is dented and rusted in patches and streaks, and its glass shows a warm colour
  by lamp light and stays dim by day, with no new light in the scene. His profile is left as it was. The model has
  7,500 triangles in 407 KB: `docs/board/looks/people-night-2-dace/round-2.jpg`.
- **Dace, round 3 (Claude, 7 December 2026), his last round, scored 84 at talk distance and 85 at 8 m.** The judge
  found round 2's head size, boots and neck right, his hair still a smooth cap from the front and its tufts reading as
  small wire rings. From the front the carved outline already met the photograph's within 5%, so his
  hair is spread to the photograph's outline with its curls left on, stands 6 mm further off his head all round, and
  has 46 clumps raised in it, ridges running down that make it lumpy and its outline rough. Nine locks replace the
  twenty tufts: pointed clumps, flat across and thicker at the root, painted from the hair above their roots. Five
  break up his fringe in uneven lengths and four hang over his temples and ears. His neck is 15% narrower where it
  goes into his collar, against the pale bits beside the collar. The dark patch under his chin by lamp light is left,
  as shading of his chin's underside. He is 7.12 heads tall in the stand's pose. The model has 7,202 triangles in
  396 KB: `docs/board/looks/people-night-2-dace/round-3.jpg`.
- **Dace is finished (Claude, 7 December 2026).** The same independent judge scored him 76, 82 and 84 at talk
  distance and 85 at 8 m; after round 2 only his hair was worth more than two points, so round 3 was his last. From
  the front he now reads as a fourteen-year-old boy with untidy hair. At talk distance a player may still notice that
  the locks over his forehead look like dark, wet strings rather than dry curls, that his hair is flatter than in his
  photograph, and a small dark patch under his chin by lamp light, which is shading of the chin's underside. When his
  body moves into the game, the lantern's trial-only condition in the people view is widened.
- **Moss, round 1 (Claude, 7 December 2026), scored 77 at talk distance and 85 at 8 m.** `tools/blender/people-moss.py` dresses him from his
  photographs on the male base at 1.89 m, with every lesson from Rell and Dace in from the start: his hands in his
  face's skin colour and posed in the model, the shadows of his lower face lifted as one area (his grey beard left
  as it is), nothing from the head photographs beside his jaw, the collar's and cuffs' inner caps in the colour beside
  them, his arms clear of his body, his cap carved from its own outline with no lid at the crown, and parked cars
  hidden from the talk pictures. His coat is one long piece with a back vent, held to the side photograph's outline,
  and its roughness is painted at 0.52 to 0.67 against 0.94 on the rest of him, so it has the dull sheen of waxed
  cloth. His gauntlets are part of the model, tucked in his belt on his right. The library's `knee_drape` setting
  takes its rows from Rell's example, so the build does the same thing with his own rows: below his knees the coat
  follows his shins as well as his thighs (76 weights). The stand seats him with the game's own sitting pose, on its
  camp stool: his knees are 0.41 m ahead of his hips, and his coat falls over his knees rather than jutting out level.
  He is 6.91 heads tall in the stand's pose. The model has 7,925 triangles in 436 KB:
  `docs/board/looks/people-night-2-moss/round-1.jpg`.
- **Moss, round 2 (Claude, 7 December 2026), scored 81 at talk distance and 85 at 8 m.** The judge found round 1's
  seated coat a stiff bell over his knees, his grey hair short and dark at the sides, and his
  beard dark with a band along his jaw. His coat now opens at the front below his belt. Its front and sides go with
  his thighs and, below the knee, with his shins, and its back stays with his hips, so seated the front panels part
  and lie along his thighs and the back hangs behind the stool. Standing, he looks as he did. His hair under the cap
  is painted at the sides from the front head photograph's hair, brought to the grey of that hair at the sides and
  back, and spread a little to that photograph's outline with waves raised in it. The jaw band was the side head
  photograph's shadow under his jaw, carved onto the jaw's edge; it is painted again from the beard just above it.
  His beard is lifted and made less warm, so it reads grey, and his cap is a little browner. The model has 7,764
  triangles in 433 KB: `docs/board/looks/people-night-2-moss/round-2.jpg`.
- **Moss, round 3 (Claude, 7 December 2026), his last round, scored 82 at talk distance and 85 at 8 m.** The judge
  found round 2's seated coat a flat, stiff sheet from the side, with a sharp corner just past
  the knee, and bluish patches of grey on his cheek and temple. His coat now passes from his thighs to his shins over
  a wider band, from 11 cm above his knee to near his hem, so seated it rolls over his knees, and round the skirt the
  share going to the shins rises and falls seven times, so the hanging part has broad folds. Standing, he looks as he
  did. The grey of his hair is kept behind the front edge of his ear on the side head photograph, so his temple,
  cheek and jaw keep his skin and stubble. The panels below his knees still flare as wide as his coat does standing:
  his knees turn only about the axis across his body, so no weighting can draw them in without changing the standing
  coat. The model has 7,764 triangles in 434 KB: `docs/board/looks/people-night-2-moss/round-3.jpg`.
- **Moss is finished (Claude, 7 December 2026).** The same independent judge scored him 77, 81 and 82 at talk
  distance (83 standing alone) and 85 at 8 m; after round 2 only his seated coat from the side was worth more than
  two points, so round 3 was his last. Seated, his coat now reads as a heavy long coat on a seated man. At talk
  distance a player may still notice that the grey waves under his cap are missing, almost entirely from the front,
  that his profile is soft with blue-grey stubble on the cheek, and that seated his coat's front panels flare like
  boards. His three old drawings (`moss-town`, `moss-folk` and his rows in `CAST_STAND_INS`) stay until the people
  move into the game, when they are deleted with the code that reads them.
- **How a walker body carries two heads and two coats (Claude, 7 December 2026).** The two people on one body wear
  the same hat or headscarf in their photographs, so each body has one carved head shape, taken from its first
  head's photographs, and both faces are painted onto it: the first face as usual, the second from the `alt-head`
  photographs, fitted by the eyes, nose and chin, into its own part of the picture. The head's points keep a second
  set of picture positions that lead to the second face. A piece that belongs to one head only, such as Hesp's loose
  silver locks, is painted for the other head with whatever that head's photograph shows in the same place. The
  outer garment (the short coat, the tabard, the vest or the smock) is marked in the file, point by point. The code
  copies the body's shape once for each look it draws, moves the head to the second face when asked and changes the
  colour of the marked garment only, so each walker stays one draw at each level of detail and the eight walkers need
  four files. The second shade is another undyed tone (oatmeal, fawn, grey or peat brown), a clear step lighter or
  darker so the two people tell apart at 12 m, never a dyed colour. The code takes the head and the shade
  separately, so the town's crowd can use all four mixes of one body; the eight walkers on Night 2 use the first
  head with the first shade (walkers 1 to 4, Hesp being walker 4) and the second head with the second shade (walkers
  5 to 8). Each body keeps its far level of at most 1,740 triangles, which the game will draw for the town's crowd.
- **Walkers, round 1 (Claude, 7 December 2026): the independent judge scored walker 1 82, walker 5 80, walker 2 76
  and walker 6 77 at talk distance, and the four 83 at 8 m.** At 13 m body 2's two tabards tell apart and body 1's
  two coats barely do. `tools/blender/people-walker.py` builds the walkers'
  bodies from one table, `BODIES`, with the rows for bodies 1 and 2 filled. Body 1 (walkers 1 and 5) is dressed from
  walker 1's photographs on the male base: his dark broad-brimmed hat, his brown-grey short coat over the sandy
  waistcoat, his tan pack and the brown roll across its bottom. Body 2 (walkers 2 and 6) is dressed from walker 2's
  photographs on the female base: her charcoal headscarf, the belted oatmeal tabard, the patched grey sleeves and the
  grey roll across the top of her dark pack. Each head is carved from the first face's photographs, and the second
  face is painted from the `alt-head` photographs, fitted by the eyes, nose tip and chin. The hat's brim is too broad
  to carve, so it is built as its own thin ring from the head photographs' outlines. Every lesson from Rell, Dace and
  Moss is in from the start, and the lower face's lift on walker 6 aims at her own cheek's brightness, so her darker
  skin is not lightened. The pack and both rolls are solids painted only from their own parts of the photographs;
  body 2's roll is painted from the back and side, because her head crosses it from the front. In
  `src/world/story-people-view.js`, `WALKER_LOOKS` gives each walker a body, a face and a shade, and `WALKER_SHADES`
  gives each body its second shade: body 1's coat becomes oatmeal and body 2's tabard peat brown. The view copies a
  body's shape once for each look it draws, as the bullet above settles. Body 1 has 6,493 triangles near and 1,687
  far in 494 KB; body 2 has 5,927 near and 1,687 far in 478 KB. The game scales each body to its walker's height on
  the cast list (1.75, 1.73, 1.63 and 1.61 m). `tools/test-walker-looks.mjs` checks that both levels of both bodies
  carry the second face's positions and the garment mark, and that in all four mixes the second face moves only head
  points and the second shade colours only marked points. The sheet shows all four at talk distance, the four
  together at the Night 2 gate at 8 m, eight far-level walkers at 13 m in all four mixes, the handcart push and
  sleep, and full length beside the photographs: `docs/board/looks/people-night-2-walkers/round-1.jpg`.
  `tools/test-blender-output.mjs` failed before this round because it did not list the trial people's scripts; it now
  lists Wim's, Rell's, Dace's, Moss's and the walkers', with the child's table as a library. Left over: the
  game has no pose for standing a watch for the walkers (its `lookout` pose is the road rat's only), so walkers 2 and
  5 at the exile watch stand.
- **Walkers, round 2 (Claude, 7 December 2026, 02:19): the independent judge scored walker 1 84, walker 5 84,
  walker 2 82 and walker 6 83 at talk distance, and the four 85 at 8 m.** At 13 m each body now splits clearly into
  two shades. Body 2: the head carve now treats only
  clearly blue pixels as the backdrop (`see_through`), so her dark grey headscarf with its purple cast and the dark
  curls at her temples are painted from each face's own photograph instead of bleeding brown; the scarf's knot and
  tails are cut as their own pieces at the back of the head from the head and rear photographs, and the pack, the
  roll and these pieces are painted only from the rear and side photographs, so no face lands on them. The roll is
  painted from the photographs' grey wool and toned dustier, not blue. The tabard is toned to oatmeal burlap, and its
  garment mark is cut by edges read on the front photograph (the collar above row 305, the neck's V down to row 380,
  the front opening below row 610), so the second shade no longer colours her shirt: 458 of 494 tabard points are
  marked. Body 1: the coat is toned towards the photograph's dusty brown; walker 5's outline is joined to walker 1's
  head (`union_second`), and where walker 5's outline is wider, walker 1's picture takes walker 1's own dark hair;
  the moustache is no longer lifted by the lower face's light, so it keeps its russet. Round 1 read his mouth as his
  chin: the front photograph measures 7.24 heads tall, and the chin now sits at row 264, so the model stands 7.08
  heads tall (walker 5 7.11) with a 73 px head at talk distance, and the neck is shorter. Body 1's second shade goes
  the other way, to peat brown (`WALKER_SHADES` 0.58, 0.50, 0.42). Both bodies' hands rest with the fingers loosely
  together and slightly curled. Body 1 has 6,493 triangles near and 1,687 far in 505 KB; body 2 has 6,367 near and
  1,687 far in 507 KB. Sheet: `docs/board/looks/people-night-2-walkers/round-2.jpg`. Left over: the thin red line at
  walker 5's collar under lamp light was not seen on this round's sheet and was not padded on purpose; the neck's
  streaks and the brim's underside streaks remain; the pale ring at the roll's end from the side is not done; the
  scarf may still need more fullness over the crown.
- **Walkers 1 and 5 (body 1) are finished (Claude, 7 December 2026).** The same independent judge scored them 82
  and 80 in round 1 and 84 and 84 in round 2; after round 2 no single fix was worth more than about two points, so
  round 2 was body 1's last. At talk distance a player may still notice that both faces are rounder and fuller than
  the gaunt, long-jawed men in the photographs, that the head sits on a thin neck with streaks on it and under the
  brim, that walker 5's light curls under the brim are faint, and from the side a pale ring at the end of the roll.
- **Walkers, round 3 (Claude, 7 December 2026, 02:40), body 2 only: the independent judge scored walker 2 85 and
  walker 6 84 at talk distance, and the four 85 at 8 m.** The carved head was already as
  wide as the front photograph's outline (0.21 m across at the temples); the scarf read as a cap sitting high
  because the head's sides, which face sideways, were painted from the profile photograph, and at that depth the
  profile shows her cheek and ear. `frame_face` in `tools/blender/people-walker.py` now gives each face's sides its
  own front photograph wherever that photograph shows hair or cloth and the profile painted skin: on the points
  facing sideways (0.45 to 0.8), in front of 3 to 8 cm behind the head's middle, fading out from 4.5 to 2 cm above
  the chin, where her curls end in the photograph. So from the front the scarf wraps wide and low at the sides and
  walker 2's dark curls frame her face and cover her ears; walker 6's close curl at the temple comes from her own
  photograph the same way. The profile's own hair and cloth keep their texture. The scarf's cloth on both faces is
  toned (1.1, 1.0, 0.86), so by day it reads grey with its purple cast, not navy. The neck below the jaw is widened
  to the front photograph's (0.054 by 0.052 m, from 0.048 by 0.05). Body 1 is unchanged: `trial/walker-1.glb` and
  `WALKER_SHADES` are as in 1ab74e835. Body 2 has 6,367 triangles near and 1,687 far in 508 KB. The sheet keeps
  round 2's rows: `docs/board/looks/people-night-2-walkers/round-3.jpg`. Left over: from the side the borrowed
  curls are drawn out in short horizontal streaks, and walker 2's face is still rounder than in the photograph
  (left alone, as asked).
- **Walkers 2 and 6 (body 2) are finished (Claude, 7 December 2026).** The same independent judge scored them 76
  and 77 in round 1, 82 and 83 in round 2 and 85 and 84 in round 3; after round 3 another round was expected to gain
  about two points at most, so round 3 was body 2's last. At talk distance a player may still notice walker 6's neck,
  a lighter tan than her dark face, because the neck's points still lead to the first face's skin; walker 2's face,
  rounder and softer than the strong jaw in her photograph; a neck a little thin below the jaw; and from the side
  her curls drawn out in short streaks. The neck is mended for every body in the next run of
  `tools/blender/people-walker.py`, when the second face's picture takes in the neck from its own photographs.
- **Walkers, bodies 3 and 4, round 1 (Claude, 7 December 2026, 03:13): the independent judge scored walker 3 79,
  walker 7 80, Hesp 78 and walker 8 79 at talk distance, and the four 84 at 8 m.** With her neck mended, walker 6
  rose to 85. `BODIES` in
  `tools/blender/people-walker.py` now has rows for body 3 (walkers 3 and 7, 1.83 and 1.81 m) and body 4 (Hesp,
  walker 4, and walker 8, 1.69 and 1.68 m), read off `walker-3-*.jpg` and `walker-4-*.jpg`. Body 3 wears the dented
  tan field hat (its brim a ring of its own, its heights read on the profile head photograph, where the front one
  sees its sides from below), the pocketed canvas vest over the dark shirt, the pack and the oatmeal roll standing on
  end beside it on his right (`upright`). Body 4 wears the pale knotted headscarf, the long dark smock, the
  two-pocket pack and the brown roll across below it; her loose silver locks beside the jaw are two pieces cut from
  the head photographs (`head_piece`), each with a copy painted for walker 8 from walker 8's own photographs in the
  same place. The smock walks as Moss's coat sits (`drape_over_knees`, from 11 cm above the knee to near the hem,
  in seven broad folds). From the start: only clearly blue pixels are backdrop; the chin read on the front body
  photograph (body 3 at row 257, 7.5 heads tall, body 4 at row 247, 7.95); the vest and smock toned warmer for the
  game's daylight; the garment marks cut by the photographs' shirt (body 3's V narrowing from 8.5 cm either side to
  its point at row 505; body 4's collar and placket); relaxed hands; the packs, rolls and back pieces painted only
  from the rear and side photographs. Body 4's sides take her front photographs' hair (`frame`); body 3's do not,
  because under his hat the front photograph's grey hair drawn round his cheeks blotched them. Second shades
  (`WALKER_SHADES`): body 3's vest a darker grey-brown dun (0.60, 0.58, 0.56), body 4's dark smock a light fawn
  (1.70, 1.60, 1.35). The mend for every body: below the chin, the second face's copy of the head takes the second
  face's own front photograph's skin wherever it shows skin, in front of 2 to 5 cm behind the head's middle; walkers
  1 and 2 were rebuilt with that one change. Body 3 has 6,213 triangles near and 1,687 far in 501 KB; body 4 has
  6,363 and 1,687 in 505 KB (its smock 14 round and its locks 6, to fit). The camera stand draws this pair with
  `PEOPLE_STAND_TRIAL=walkers-2`, adding a row of walkers 5 and 6 at talk distance for their necks, and walking for
  Hesp's smock. Sheet: `docs/board/looks/people-night-2-walkers-2/round-1.jpg`. Left over: the stand measures body 3
  at 6.87 heads against the photograph's 7.5, so his chin or hat needs a measure; the underside of his brim and his
  collar show streaks of skin colour; body 4's colours by day read pale beside her photograph.
- **Walkers, bodies 3 and 4, round 2 (Claude, 7 December 2026, 10:59): the independent judge scored walker 3 85,
  walker 7 85, Hesp 83 and walker 8 82 at talk distance, and the four 85 at 8 m.** Measured on the models and photographs
  first. Every chin on a head photograph is now the chin's foot, where the front photographs and the body photograph
  mark it: round 1 read body 3's profile chin at the chin's front (row 900, now 947), and Hesp's chins high (708 and
  840, now 734 and 896), so body 3's head was drawn 14% too deep and Hesp's 4% too wide and 12% too deep; walker 8's
  profile eyes were read at her mouth (row 403, now 300), so her profile was painted at half size and her cheek's
  skin spread over her auburn hair. Body 3: under the brim the front outline follows his hair and ears (round 1 kept
  the brim's underside, 0.215 m across against 0.18 m), and `narrow_face` brings his face in front of the ears to the
  front photograph's own outline (0.0675 m half width at the cheeks to 0.0575 m at the jaw); the head is now 0.17 m
  across at the ears. His moustache's hair is made a neutral grey of its own lightness (`grey_hair`), so it reads
  grey, not dark brown. The vest's top 2.5 cm takes the shirt collar's colour wherever it was painted as skin
  (`collar_cloth`). His hand is drawn at bodies 1 and 2's mean share of the height (0.9 of his photograph's); the
  finger bends were already theirs. Body 4: the orange knobs were her locks' tops, cut from boxes that were two
  thirds cheek skin and the top of her ear; the boxes now hold her silver hair, and each lock is a thin hank that
  comes out of the scarf at the temple and hangs close beside the cheek. Her sleeves (1.03, 0.98, 0.86) and the pale
  shawl in the smock's picture (`pale_tones`, above lightness 105) are warmed toward the photograph's taupe. The
  second smock shade is (1.85, 1.80, 1.70), from (1.70, 1.60, 1.35): a clearer step at 13 m, and less yellow
  (a first build at (2, 1.95, 1.8) turned her shawl a clean cream). Body 3 has 6,213 triangles near and 1,686 far in
  499 KB; body 4 6,363 and 1,687 in 506 KB. The stand's measures line now also gives the height to the jaw's foot on
  the model (the lowest middle point with three quarters of the head's weight): walker 3 6.87 heads by the stand's
  chin, 7.25 to the jaw's foot, against 7.5 in the photograph (his face ends at 1.585 m on the model, 7.44 heads; the
  stand's chin reaches the neck's front at 1.562 m); Hesp 7.70 and 8.08 against 7.95. Sheet:
  `docs/board/looks/people-night-2-walkers-2/round-2.jpg` (the walkers 5 and 6 row is gone). Left over: by lamp light
  a thin dark line still crosses walkers 3 and 7's throats at the collar; Hesp's face keeps its softened lines.
  Mended afterwards (Claude, 7 December 2026, 11:23), body 4 only: the black slit at the women's right hip was each leg's dark top cap standing 2 cm out through the smock's side, because the legs were measured inside the smock at its whole width; each leg now keeps its width just below the hem (`hold_above` 1217), as Moss's and Rell's do, and the slit is gone; sheet `round-3.jpg` (`PEOPLE_STAND_TRIAL=walkers-2-body-4`), the round 2 scores standing.
- **Walkers 3, 7, 4 (Hesp) and 8 (bodies 3 and 4) are finished, and so are all eight walkers (Claude, 7 December
  2026).** The same independent judge scored walker 3 79 then 85, walker 7 80 then 85, Hesp 78 then 83 and walker 8
  79 then 82 at talk distance, and the four 85 at 8 m; after round 2 what was left on each body came to two points or
  less, so round 2 was the last for both. At 13 m each body splits into two shades, which is enough for a crowd. At
  talk distance a player may still notice orange skin streaks at body 3's collar and down the side of his jaw, with a
  thin dark line across his throat by lamp light; Hesp's and walker 8's locks falling as flat, stiff strips (from
  three-quarters walker 8's look like a cap's ear flaps); a black slit in the smock at the women's right hip beside the
  hand; and Hesp's deep lines softened by the photo painting. The black slit is closed after the merge, as a small
  mend on its own.
- **One model job at a time on the whole laptop.** Before every Blender run the session lists the processes named
  blender and waits while one runs that is not its own. The check is a step of its own and decides whether the build
  starts: twice in round 3 a check and a build written as one command started the build beside another job's Blender
  process.
- **After Wim, Rell and Dace:** Night 2's scout, pursuer and Wash crews, which reuse the three Ash bodies merged on
  6 December 2026.
- **How Night 2's Ash men wear the three Ash bodies (settled by Claude, 7 December 2026, before the code).** Today
  none of them has a body. `ashAppearance` in `src/world/ash-bodies.js` gives every `night-2-` kind no role, so the
  scout and the pursuer are drawn as the old block figures; the brand view keeps rider crews as blocks whenever
  Night 2 runs (`keepRoadCrew`); and `createMountedAsh` skips Night 2. The Ash raider buggy is an open frame with no
  driver of its own (`src/wasteland-vehicles.js`: the people line supplies the occupant), so all three buggies at the
  Wash drive round the camp with nobody in the seat. Each man takes one of the three bodies, with no new model and
  no change to the rule (pace, health, reach and routes stay as they are):

  | Who | Body | Why |
  | --- | --- | --- |
  | The scout (`night-2-scout`), who counts the lamps by the pump and runs for the wall | The smotherer, grey coat | Tall and thin, hood up, face covered: a man sent to see and not be seen, and light (40 to put down). The grey coat shows against the dark street better than the charcoal. |
  | The pursuer (`night-2-pursuer`), who cuts the player off at the west opening during the chase | The thrower, grey coat | Short and heavy: the one man in Night 2 who takes 80 to put down, and he looks it. He carries his sacks and never throws one; the drawing plays a throw only while the rule has a sack in the air, and his kind has none. |
  | The Wash crews (`night-2-wash-crew`), who climb out of a wrecked buggy and run for the camp | The raider, grey and charcoal by turn, as on the road | Every Ash Man who rides is the raider, so the man who climbs out of a buggy is the man who drove it. |
  | The three Wash riders in their buggies: on the siege ring, waiting by the car, and in the fight | The raider's lighter level, seated at the wheel | As every other Ash rider is seated; the seat empties when the crew climbs out. |

  What stays drawn in code: the health bar, the small pool, the flamer's ash cloud. Checks: `test-onfoot-figures`,
  whose Night 2 line that a stock driver comes back changes to the rider being seated (the change asked for),
  `test-night-2`, `test-night-2-rest`, `test-people-bodies`, the four guards and the build, and pictures in the running
  game at Night 2's own light of the scout at the pump, the pursuer at the west opening, a crew man from a wrecked
  buggy and a rider at the wheel of a buggy on the siege ring and in the fight.
- **How Night 2's people move into the game (settled by Claude, 7 December 2026, before the code).** Today the game
  draws all twelve with their old drawings, and only the camera stand draws the rebuilt bodies (`trialBody`).
  1. **The files.** The eight built files move from `trial/` to `people/` (`wim`, `rell`, `dace`, `moss` and
     `walker-1` to `walker-4`), each with its lines in the credits and `test-blender-output`; `test-people-bodies`
     measures the whole `people/` folder. `CAST_BODIES` gives each person his or her file; walkers 5 to 8 take the
     file of the body they share, and every walker wears the head and coat shade `WALKER_LOOKS` gives her, in the game
     as on the stand. The camera stand's `trialBody` may still name one of these bodies, and then loads it from
     `people/`; only the plain woman (`base-woman`) stays in `trial/`.
  2. **Width.** A body from `people/` is measured from its person's photographs and keeps its own width; the cast
     list's width applies only to the old shared drawings, so Rell's 1.13 no longer widens her.
  3. **Two levels.** Wim and the four walker bodies each have a near and a far level; Rell, Dace and Moss have one.
     The people view draws the far level when a person stands more than 12 m from the player's eye, and the near
     level inside that, as the Ash men are drawn.
  4. **What they carry.** Dace's lantern goes with his rebuilt body wherever it appears, and not with a borrower's
     old drawing of him. Rell's salt rake stays on the camera stand for now: her body (7,897 triangles) and the rake
     (about 1,650) together would pass the 8,000 a person may have up close (SPEC.md, Budgets), so she carries it in
     the game after a round that makes her body lighter, before this card closes. Dace's body and lantern come to
     about 7,950. The rake's and the lantern's pieces are joined by material, so each draws once for each material.
  5. **Borrowers keep the old drawings.** Many people borrow a Night 2 person's figure today: named ones in
     `CAST_STAND_INS` (Captain Imre on walker 1, Bo on Wim, Bram and Spanner on Dace, Nan Tallow on Moss's town
     drawing, and others), and unnamed ones drawn with walker figures, such as Ratchet's crowd and the tin-exile
     watch. Only the twelve, each as himself or herself, wear the rebuilt bodies. Anyone else drawn with one of their
     figures keeps that figure's old drawing (`walker-1-old` and so on, and `moss-town` for Moss's figure) until he
     or she has a body of his or her own (`PEOPLE-REBUILD-BORROWERS`), so nobody wears a Walker's carved face.
     (Revised while building, 7 December 2026: the first plan gave unnamed extras the walkers' new bodies, which
     would have put the walkers' faces on Ratchet's stallholders.) So `town/story-walkers.glb`, its recipe and its
     rows in the list of expected failures stay while any borrower draws them, and go with the last borrower. A
     borrower's row in `CAST_STAND_INS` names the old drawing he or she wears. Moss keeps his town drawing in the
     open world too (`worldJob.open`), because his scrub brush and carry bucket come from `open-figures.glb` and fit
     that drawing's hands; so his own row for it stays. His body takes those tools in the next step, with his
     movements at Bess, and then his three old drawings go: `moss-town`, the still figure among Tin Town's folk
     (`moss-folk`, inside `scablands/folk.glb`) and the figure drawn in code beside Big Bess on the Slow Ride
     (`src/world/gas-load-view.js`).
  6. **Checks.** `test-people-bodies`, `test-story-people`, `test-night-2`, `test-blender-output`,
     `test-walker-looks`, `test-walk-solids`, `test-repo-hygiene`, the lane tier and the build, the `story-people` and
     `story-night-2` scenes, and pictures in the running game: the gate at 8 m by lamp light with Rell, Dace and Wim,
     the Walkers' camp with walkers near and far, Moss at the hearth, and Captain Imre still in his old drawing.
- **Moved in (Claude, 7 December 2026).** The code above is built. Changed checks, each for the reason given
  (rule 18):
  - `tools/test-story-people.mjs`: "one skinned draw" now counts the bodies shown, because Wim and the walkers carry
    a near and a far body and show one at a time; it also asserts that Wim keeps both levels. Its approved borrowers
    are keyed by the old drawings (`walker-1-old` and so on) and include `moss-town`, and its Tin Town job has an
    open world (`open: {}`), because the residents work there and Moss keeps his town drawing there. The handcart
    check now measures the near body by name instead of the first body found (stricter, not weaker).
  - `tools/test-walker-looks.mjs`: the crowd case is replaced by a borrower check (Ratchet's stallholder and
    Captain Imre keep the old walker drawings with no second face), because the crowd no longer wears walker
    bodies.
  - `src/world/night-2-walk-outlines.js`, compared by `tools/test-walk-solids.mjs`, was cut again from the scene
    (`node tools/world-outlines.mjs night-2 --write`). Each handcart's grips are fitted to its pusher's hands
    (`fitCart`), and the rebuilt walkers' hands sit differently, so at handle height the shafts cross the
    quarter-metre cells differently. Rows [state, z, y, first x, past-last x]: walker 1's `["cart",z,3,-2,2]` for z
    -4 to -2 became `[-2,-1]` and `[1,2]` (open between the shafts); walker 8's `[-1,1]` for z -4 to -2 became
    `[-2,-1]` and `[1,2]`; walker 6's `[-1,1]` for z -4 and -3 became `[-2,2]`; walker 3, the tallest, gained
    `[-2,-1]` and `[1,2]` at y 4 for z -4 and -3. The ground rows are unchanged. `test-story-people` keeps each of
    the four pushers' hands within 4.5 cm of the iron grip through the stride.
- **Moss's next step: one body in place of his three old drawings (settled by Claude, 7 December 2026, before the
  code).** Where each old drawing is shown today, and what replaces it, in this order:
  1. **Tin Town's folk, in the released game.** The Scablands scene stands seven figures from `scablands/folk.glb`
     in Tin Town (`src/world/brand-auntie.js`, `FOLK`); Moss is the second (`moss root`), standing still, about 1.65 m
     tall. Auntie's figure there was replaced the same way already: the scene loads her own body, stands a copy of it
     in her folk place and hides the folk figure, and the copy keeps the place's stepping aside, flinch and fall. Moss
     gets the same, at his own height (1.89 m). His file rests with his arms held a little out (his hands 33 cm from
     his middle at 0.99 m), so his copy's upper arms are turned in to hang at his sides. His folk figure stays in
     `folk.glb`, hidden, as Auntie's does; rebuilding the kit for one hidden figure is not worth a Blender run.
  2. **His work in the open world.** His rebuilt body carries his tools, built in code in the people view like
     Dace's lantern and held in his right palm: a long scrubbing brush (shaft, stock and bristle block) and a pail
     with a bail (the shape the people view already makes for the Tin Town child's bucket). Only the current task's
     tool shows, so with his body's 7,764 triangles each stays within the 8,000 a person may have up close. The
     arm pitches of his tasks (`tinPoses`) were set on his old drawing; the pictures decide whether his own need
     their own. Then `bodyIdFor` no longer keeps his town drawing in the open world, and his row for it goes; the
     drawing itself stays while Nan Tallow borrows it.
  3. **The Slow Ride (`everburn-slow-ride`, behind the `story-everburn` switch, not in the released game).** A
     drawn cylinder and ball stand for him beside Big Bess (`createCinderFigure` in `src/world/gas-load-view.js`).
     His own body stands there instead, the same standing copy as in Tin Town, at the meeting and only until the gas
     is loaded, as the old figure did; he faces the player. Revised while building (Claude, 7 December 2026): the
     first plan made him a story person who walks to Bess's cab and climbs in before she drives. That needs a new
     movement and a change to when Bess starts, in the Everburn chapters, which Kyle rejected on 18 November as a
     fixed route to be rebuilt around choices. Climbing in and driving wait for that rebuild. Her cab's glass is
     painted solid in her photographed body, so nobody can be seen at her wheel, and no seated driver is drawn.
     `createCinderFigure` had no other user, so it goes, with its lines in `test-everburn-job1`.
  Each part's tests change with it, each recorded with its reason: `test-scablands-scene` (one more body loads, and
  Moss's folk figure is hidden like Auntie's), `test-story-people` (Moss's open-world work checks his code-built tools
  on his own body; the approved borrowers lose `moss-folk` and then `cinder-procedural`), `test-everburn-job4`, and
  `test-everburn-job1` only if `createCinderFigure` goes. Pictures: Moss in Tin Town among the folk, at the Bess
  shed with brush and pail, and at the Slow Ride's meeting and climbing in.
- **The two missing movements.** Standing a watch at a fence belongs to `PEOPLE-REBUILD-LATER-NIGHTS`: on the last
  night "the line" stands on the fence with pans and poles, and no scene puts a walker on a watch before then (the
  exiles' watch is borrowers in the old drawings, in the road rat's lookout pose). Sitting by a fire is the people
  view's `sit`, which any figure plays; no scene seats a walker by a fire yet, and the walkers' stand sheets have no
  seated rows, so the card closes with a picture of a walker seated by the camp's fire.
- **Rell, round 5 (Claude, 7 December 2026), scored 90 at talk distance and 89 at 8 m: she carries her salt rake in
  the game.** Her coat is now 22 round and her sleeves 12, as Moss's, and her trousers, which show only for the 33 cm
  below the coat's hem, may stray 9 mm from the photographs' outline: 7,367 triangles, from round 4's 7,897, under a recipe
  limit of 7,400 (`tools/blender/people-rell.py`, whose run line now carries `--python-exit-code 1`, because the file
  is written before its size is checked and round 5's first build, over the limit, ended as if it had passed). The rake was made lighter, 592 triangles from 1,654 (`SALT_RAKE` in
  `src/world/story-people-view.js`), so the two come to 7,959. The rake now goes with her rebuilt body wherever it is
  drawn and never with a borrower's old drawing, and is put away while she sits or sleeps. The independent judge found
  nothing worse: the rake's pale shaft reads as a thing she carries, and her grip on it looks easier.
  `tools/test-story-people.mjs` now checks, in the game's own people view, that the rake shows in her hand while she
  stands (its shaft within 3 cm of her right palm, its foot on her ground), that she and it stay within 8,000
  triangles, and that it is put away when she sits. Sheet: `docs/board/looks/people-night-2-rell/round-5.jpg`.
- The hand-overs go to the session that keeps the people line, which looks at each sheet and merges.

## Claude's list (5 December 2026, 11:28): twelve people, and this card can start after the Ash Men

Kyle put the story nights first on 5 December 2026, and the Walkers are in every chapter still to come, so this list
is written now. The two things this card left to Claude are settled here. Build in this order, and **hand Wim's sheet
back alone before any other child or youth**: her body is the first child's body in the game, and Bo and Clinker's
boy (`PEOPLE-REBUILD-LATER-NIGHTS`) are made from it.

**1. How a child's body is made.** Never by making an adult smaller. A child keeps the base body's bones, with the
same names, so every movement plays on her; the length of each bone and the girth of each part come from a table of
proportions for an age, and the surface is fitted to that. Three rows of the table are needed now:

| Age | Height | Heads tall | Legs, of the height | What changes besides |
| --- | --- | --- | --- | --- |
| 6 (Wim) | 1.16 m, as the cast list has her | 5.5 | 0.45 | A head nearly as large as an adult's, a round belly and no waist, short arms, small hands and feet, narrow shoulders no wider than the head and a half |
| 9 and 10 (Bo, Clinker's boy; built later from this table) | about 1.32 m and 1.38 m | 6 to 6.25 | 0.47 | Longer legs, the belly gone, knees and elbows that look too big |
| 14 (Dace) | 1.58 m, as the cast list has him | 7 | 0.5 | A man's length of limb before a man's width: narrow chest, long forearms, large hands and feet |

A child's head is carved from photographs like every other head. No oversized eyes, no smooth round face: a child is
a small person and not a doll. The table lives beside the recipe (`docs/ART_LINE.md`, "A person on a jointed base
body"), added in the same commit as Wim's body.

**2. The crowd.** A walker keeps no separate carved body for the crowd. The town draws a walker's lighter level
(at most 1,740 triangles) whenever she is one of many or more than twelve metres away, and her near body only when
the player stands beside her. `town/story-walkers.glb`, its recipe and its rows in the list of expected failures stay
while a borrower draws them (see "How Night 2's people move into the game" above).

**3. The people.**

| Who | The body | What reads at a glance |
| --- | --- | --- |
| **Wim** (first, alone) | The six-year-old's row of the table, on the female base | The mustard work jacket the cast list gives her, far too big, cuffs turned back twice. A knitted hat with ear flaps. She holds an adult's hand or the side of a handcart, and looks straight at whoever speaks |
| **Rell** | The female base, lean, about fifty | The rust coat, the scarf and the canvas pack the cast list gives her. Salt has whitened the coat's hem and her boots. A salt rake carried like a staff. She stands square and does not fidget |
| **Dace** | The fourteen-year-old's row, on the male base | Blue-grey clothes, a patched knee, a hip satchel. Trousers too short at the ankle. He is never quite still. He carries a lantern at the ford, a brand on the last night and a spanner at the tunnel, so his hand closes on each |
| **Moss** | The male base, 1.89 m, as the cast list has him | One body in place of the three ways he is drawn today. A driver's long oilcloth coat, a flat cap, gauntlets tucked in his belt, a face that has spent years squinting through a windscreen. Sitting at Bess's wheel and standing beside her |
| **The eight walkers** | Four bodies, two men and two women, at the heights the cast list gives; each body with two heads and two shades of coat set in code | Salt rakers on foot: layers of undyed wool and canvas, wide hats or headscarves, packs, bedrolls. One of the women is **Hesp**, the oldest, who rakes in straight lines. Nobody is clean and nothing is bright |

Each rebuilt person leaves `CAST_STAND_INS`, and Moss's three rows there are deleted with the code that reads them.

**4. The photographs.** None exist for these people. Card `PEOPLE-PHOTOS-NIGHT-2` makes one set for each of Wim,
Rell, Dace and Moss, and one for each of the four walker bodies with both heads, by
`tools/blender/references/night-1/people-photos.md`, with the same camera, light, canvas and blue field, credited
where the Night 1 sets are credited and added to the catalogue.

**5. The movements.** Each plays rest, turn, walk and talk. The Walkers also push and pull a handcart, sit by a
fire, and stand a watch at a fence. Dace runs, whistles with two fingers, and walks ahead holding a lantern up. Wim
is led by the hand and points. Moss climbs into Bess and drives. A walker who keeps a lamp on a later night lights
it with a brand, which is the movement the crew already has.

**Hand-overs, in this order, each alone:** Wim; then Rell and Dace; then Moss; then the walkers, two bodies at a
time. Each hand-over is the built body's sheet beside its photographs, near and far, at the gate at night by lamp
light and in Tin Town by day.

**Builder:** a Claude session on Opus, on the laptop (see the head of this card). **Cloud:** no: each body takes four to six rounds of building in Blender and looking at pictures of the running game, and a cloud can do neither. A body written blind in the cloud leaves all of that looking to the laptop afterwards, so nothing is gained by splitting the card.
**Order:** beside `PEOPLE-REBUILD-ASH-MEN`, in its own files.
**Design:** the recipe and the six steps every batch follows are in `docs/ART_LINE.md`, "A person on a jointed base body".

Night 2's own people, each on a jointed body with a carved head: the Walkers at their camp (Rell, Dace and Wim
first, who are main characters, then the eight walkers), and Moss, who today is drawn three different ways
(`moss-town`, `moss-folk` and a figure drawn in code, in `CAST_STAND_INS`, `src/world/cast.js`). Wim is six and
Dace is fourteen: a child is not a small adult, and the list above settles how a child's body is made. Clinker is
already rebuilt by the first batch.

The walkers' bodies are also the crowd of the town, where they are seen far off and many at once. The list above
settles that too.

**Checks, when it starts:** `test-people-bodies`, `test-story-people`, `test-night-2`, `test-blender-output`,
`test-repo-hygiene`, every older suite that names what the card changes, the four guards and `npm run build`.
The old drawings' rows in the list of expected failures (`town/story-walkers/* backdrop`) leave with the last
borrower who draws them.
