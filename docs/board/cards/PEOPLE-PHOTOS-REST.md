# PEOPLE-PHOTOS-REST

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no: the pictures are made with Codex's picture tool on the laptop.
**Order:** from 11 December 2026, when Codex's allowance returns, in one continuing session. It makes pictures only,
needs no Blender and so takes no turn at the laptop's one model job.
**Design:** the people and the batches are on `PEOPLE-REBUILD-LATER-NIGHTS` ("Claude's list") and
`PEOPLE-REBUILD-BORROWERS` (the table); the method is `tools/blender/references/night-1/people-photos.md` and
`tools/blender/references/night-2/people-photos.md`, as `PEOPLE-PHOTOS-NIGHT-1` and `PEOPLE-PHOTOS-NIGHT-2` used them.
**Why:** Kyle, 5 December 2026, when told a Claude session has no picture tool: "Of course, you can always get
pictures from codecs [Codex] and then build them, right?" Claude builds the bodies from these photographs, one
person at a time. This card makes only the photographs. It builds no model and changes nothing the game draws.

## The order, on one branch, each part handed over alone

Commit each part when it is made, merge current `integration/wasteland` into it, and write on this card's change note
which part is in; then carry on with the next without waiting. Claude looks at each sheet as it lands, and a set that
fails is made again in this same session. **Clinker's boy's set comes first and alone**: he is the first body made
from the child's table's row for nine and ten, and Claude builds him while the rest are photographed.

**Part 1. The later nights' people (`PEOPLE-REBUILD-LATER-NIGHTS`), Clinker's boy's set alone first.** The line of
families is made from bodies that exist and Clinker sitting is his own body, so neither needs photographs.

- **Clinker's boy**, ten, 1.35 m (the child's table's row for nine and ten, `tools/blender/child_proportions.py`,
  about 6.1 heads tall). Grey with ash to the eyebrows. A man's jacket cut down, the
  sleeves rolled. His hands held a little away from his sides (in the photographs, the arms as for everyone else).
- **Bo**, nine, a little smaller, about 1.31 m. A knitted hat, a coat buttoned wrong, mittens on a string through the
  sleeves. In the head pictures he looks to one side of the camera, as a boy who looks at the car and not at the person
  speaking; in the body pictures, straight ahead like everyone else.
- **Miss Quill**, very old, thin and upright. A coat too light for the cold, a scarf wound twice round her neck,
  chalk dust on one sleeve. Her piece of chalk is built later; her hands stay empty.
- **Old Smoke**, old, a heavy, slow man. A long coat stiff with soot to the hem, a wide-brimmed hat, a face mostly
  in shadow under it. He is read at the edge of lamp light, so his outline (the hat's brim, the coat's width) matters
  more than his face; still, the head pictures show his face clearly enough to carve.

**Parts 2 to 9. The borrowers, one part a batch (`PEOPLE-REBUILD-BORROWERS-1` to `-8`).** What the story says of
each person's look is gathered here with its page; where the story says nothing, Claude has chosen (7 December
2026), as `PEOPLE-FIRST-SHEET` asks, and the batch card enters each choice in `src/world/cast.js` and on the story
page when the body is built, with its sheet sent to Kyle. Adults are registered as the Night 1 adults are; each
child's height is given for the scale. Things held in the hand are built in code later, so the hands stay empty;
things worn (a cap, keys on a belt, an armband, goggles) are in the photographs.

Part 2 (batch 1):

- **Captain Imre**, very old (Year 22). Captain of the Deck Folk on the stranded ships, who still keeps the ship's watch
  more than thirty years aground: "Nothing to report. Sea's late." (`docs/story/the-long-dry.md`). Chosen: tall and
  still straight, a long white beard kept trim, a dark double-breasted reefer jacket gone green at the seams with
  tarnished buttons, a peaked captain's cap, a knitted scarf, sea boots. Salt on the cuffs.
- **Mr Penny**, about seventy. Night watchman of the Dead Mall: "an old man in a peaked cap ... with a torch that is
  switched off and a ring of keys" (`docs/story/threads/dry-pump.md`). Chosen: thin and neat, a faded watchman's
  uniform jacket with a cloth badge, a tie, a peaked cap, the ring of keys on his belt, polished worn shoes. The torch
  is built later.
- **Gasket**, a woman (`docs/board/cards/PEOPLE-FIRST-SHEET.md`), who leads the Bus Ring tinkers and mends anything
  with a wheel. Chosen: about forty, strong forearms, hair cut short with a bandanna over it, oil-black overalls tied
  at the waist by the sleeves over a vest, a tool belt, heavy boots. Her spanner is built later.
- **Pim**, old, "and still on time" (the old Sea Works page, in git before 8 December 2026). Keeper of the Rail Halt, who keeps the only
  working clock in the Wasteland and a timetable for trains that do not exist (`docs/story/the-long-dry.md`). Chosen:
  small and upright, a railway porter's waistcoat and jacket with brass buttons, a stationmaster's cap, a watch chain
  across the waistcoat, trousers pressed with a crease.

Part 3 (batch 2):

- **Old Tam**, older than anyone knows (the old Sea Works page, in git before 8 December 2026). A hermit on the Ridge who keeps goats and was
  once the driver of the 2:15; he calls everyone "driver" (`docs/story/strands-set-aside.md`, There Is No 2:15). Chosen: bent and thin, a
  wild grey beard, a goatskin waistcoat over layers of wool, a train driver's old cap gone shapeless, a rope belt,
  wrapped boots.
- **Lug**, a man, a rider of the Road Rats who wants a fan belt (`docs/story/threads/market-day.md`). The Rats'
  dress: "A Rat's jacket and goggles" (`docs/story/under-the-wall.md`). Chosen: young, rangy, the Rat
  jacket patched with tyre rubber, goggles pushed up on his head, fingerless gloves, a scarf, riding boots.
- **Mrs Vane**, a woman; nobody knows her age, and she looks the same by Year 22 (the old Sea Works page, in git before 8 December 2026).
  The water men's leader, drawn as "a walker model in white" who walks up, speaks and walks away. Chosen:
  tall, composed, a long clean white coat (the only clean person in the Scablands), white gloves, grey hair in a
  neat roll, pale low boots.
- **Nan Tallow**, a woman, a carter who sells candles and lamp fat from a three-wheeled van
  (`docs/story/threads/mall-road-toll.md`). Chosen: about sixty, stout, a waxed cape over a quilted coat with
  drips of tallow down the front, a knitted cap, fingerless mittens, a satchel of candles at her hip.

Part 4 (batch 3):

- **Slack** (his own name is Nat), about twelve, thin and small, about 1.42 m. A runaway stoker's boy from the Grey
  Camp, "grey with ash to the eyebrows" and "grey from his hair to his boots" (`docs/story/threads/runaway.md`).
  Chosen: a stoker's smock too big for him, trousers tied at the ankle with string, cracked boots, everything grey
  with ash. (Ash washes off: a second, clean set of him is not needed; the ash is painted.) His tyre lever is built
  later.
- **Mr Crisp**, over seventy (Year 22), Mrs Vane's foreman, who walks once outside the fence "with a clipboard and
  tape" (`docs/HOME_GROUND.md`). Chosen: stooped, a white coat like his employer's but worn
  and stained at the hem, a flat cap, round spectacles, a tape measure clipped to his breast pocket. The clipboard is
  built later.
- **Mr Pell**, "Pell, Accounts" (`docs/story/iron-mule.md`), who works through Mrs Vane's invoices at a desk.
  Chosen: short and round-shouldered, a grey clerk's suit with ink on the cuffs, sleeve protectors, a pencil behind
  one ear, spectacles. The ledger is built later.
- **The Tollkeeper**, a man who loves paperwork, once a ticket collector on the 2:15 (`docs/story/strands-set-aside.md`, There Is No 2:15).
  Chosen: broad and heavy, a conductor's long coat with brass buttons, a conductor's cap, a pen behind his ear. No
  ticket punch: the player finds his old punch and gives it back to him (`rail.9.toll.give`).

Part 5 (batch 4), the Deck Folk of Lights on the Whites, in "ships' coats that are white to the knees"
(`docs/story/threads/lights-on-the-whites.md`):

- **Wick**, the lamp trimmer, who also keeps the galley. The story gives no age and leaves Wick's sex out of the
  register, though Night Mail and The Beacon call Wick "he"; chosen: a man of about forty, wiry and anxious, lamp black
  on his fingers, a knitted cap. His lamp is built later.
- **Fathom**, sixty, the Patience's leadsman, proud of a log with no blank lines. Chosen: weathered, a grey beard, a
  sou'wester hat, a coil of line over one shoulder. His lead weight is built later.
- **Sprat**, a girl of eleven, "the smallest and the coldest of them", about 1.38 m. Chosen: the white coat far too
  big, its sleeves rolled, a scarf to her nose, a knitted hat.
- **Kedge**, "a big cheerful deckhand". Chosen: very broad and tall, a short beard, the white coat open over a
  striped jersey, one ankle bandaged over the boot top (both boots on in the photographs).

Part 6 (batch 5):

- **Tally**, a woman of about fifty, a hauler who carries tyres, salt, seed and news between the camps
  (`docs/story/threads/stranded-hauler.md`). Chosen: solid, a quilted driver's vest over a check shirt, a pencil behind
  her ear, cropped grey hair, driving gloves tucked in a pocket, work boots.
- **Sump's rider**, a man, whichever Road Rat is sent to collect (`docs/story/threads/mall-road-toll.md`). Chosen: the
  Rats' jacket and goggles, heavy and silent, a scarf over his mouth, a cargo hook on his belt.
- **Parrot**, a woman, a Road Rat who can do anybody's voice and would sooner read the weather
  (`docs/story/threads/radio-hill-voice.md`). Chosen: young, quick, the Rats' jacket and goggles, headphones round her
  neck on a cord, a bright scarf faded nearly grey.
- **Miss Pell**, a woman, the water men's surveyor, "exact, tired and fair", who reads everything from a printed card
  (`docs/story/threads/somebody-elses-flag.md`). Chosen: about thirty-five, the water men's white coat, a satchel of
  forms, hair pinned back, sensible boots, tired eyes.

Part 7 (batch 6), Ratchet's people (`docs/story/under-the-wall.md`); the town's guards wear an armband:

- **Chain**, a man, "a large man with a slate" who counts everything twice. Chosen: huge, bald, a leather apron over
  a heavy shirt, strings of traders' tags hanging from his belt, a guard's armband.
- **Dunk**, a man, the guard who sits on a chair at the armoury door and could sleep through a buggy race.
  Chosen: middle-aged, heavy-lidded, a guard's armband on a padded coat, the armoury key on a cord round his neck.
- **Ma Clutch**, a woman who runs the Flat Tyre bar and folds her arms. Chosen: about fifty-five, wide,
  arms that fold, a striped apron over a dress, sleeves pushed up, hair in a scarf.
- **Magpie**, a woman, a trader who buys anything at half what it is worth, "the only one here who looks up". Chosen:
  about forty, thin, quick-eyed, a coat hung with pockets and small salvaged things pinned to it, a scarf, fingerless
  gloves.
- **The stores guard and the lamp guard** (`ratchet-stores-guard`, `ratchet-lamp-guard`), two of the town's guards,
  named so that nobody can hurt them, drawn today on the Road Rats' lamp man. Choose each and write it in the notes;
  both wear the guard's armband, and they must not look like each other or like Chain and Dunk.

Part 8 (batch 7), Ratchet's people (`docs/story/under-the-wall.md`):

- **Spanner**, a girl of about thirteen, "with a pencil behind each ear", about 1.52 m. Chosen: a counting-house
  apron over an old jumper, hair tied back, ink on her fingers.
- **Tappet**, a man, who runs the Works where the Rats' buggies are built. Chosen: about fifty, thick arms, the works
  apron of oiled canvas (a bib to the chest, a skirt to the knee, `WALL-KEPT-LOOK fixed 8 December`), welding goggles round his neck,
  a cap.
- **Bonnet Bill**, a man who beats a car bonnet in the band. Chosen: lanky, about thirty, a battered top hat, a
  long frayed coat, fingerless gloves, a grin with missing teeth. His bonnet is built later.
- **Nan Sprocket**, an old woman who lives in a bus in the Rows and fed Finch soup through the wire. Chosen: small and
  round, a cardigan over a long skirt, a shawl, a soup-stained apron, a headscarf.
- **Jinx**, a girl of nine, about 1.31 m, one of the Rattlings, whose kite is stuck on the armoury's roof. Chosen:
  scabbed knees, a too-big jumper with holes at the elbows, shorts over leggings, a cap on backwards.

Part 9 (batch 8), the woodcutters of the Sawpit (`docs/HOME_GROUND.md`); the story gives none of the three a sex,
an age or a relation, so all three are chosen:

- **Agnes**, a woman of about sixty who keeps the food-for-timber trade at her bench: strong, a leather jerkin over
  wool, sawdust in her grey plait, leather gauntlets tucked in her belt.
- **Bram**, a man of about twenty, broad from sawing, "I cut these straight": a sleeveless jerkin over a thermal
  shirt, braces, sawdust everywhere, heavy boots.
- **Tolly**, a boy of about twelve, about 1.45 m, who stacks the dry wood: a cut-down jacket, a knitted hat, a sack
  apron.

Part 10, Marigold (`MARIGOLD-REBUILD`), added by MARIGOLD-FACE on 8 December 2026. Her face in the game today is a
stand-in derived from Auntie Solder's photographs, and nobody is finished from another person's:

- **Marigold**, a woman, old and wide (`character('female', 'old', 'wide', ...)` in `src/world/cast.js`), who keeps
  the Glasshouse and leads its nine growers; Finch is her grandson. Chosen, from the figure the game draws today:
  about seventy, broad and solid, sun-weathered, grey hair in one plait over her left shoulder, a long green poncho
  over a faded blue work shirt, a sage scarf, worn brown leather work gloves, trousers with soil at the knees, work
  boots. Her tin brim is built in code, so she is bareheaded in the photographs.

Part 11, the people who still own an old figure (`PEOPLE-REBUILD-OPEN-FIGURES`, `-TIN-TOWN-FOLK`, `-TRAVELLERS` and
`PEOPLE-REBUILD-OWN-BODIES`), added by PEOPLE-WHOLE-CHECK on
8 December 2026. Each is described by his or her row in `CAST` (`src/world/cast.js`), the thread that names him or her,
and the figure the game draws today; choose the rest and write it in the notes:

- **The Glasshouse and Radio Hill:** Finch (a boy of twelve, small, Marigold's grandson), Hetty (a woman in a coat of
  seat covers, who keeps the news stall), Bern (a woman), and three of the growers.
- **The Road Rats:** Sump (a man, who keeps the pass on the Mall Road), the lamp man and the lookout.
- **Tin Town:** the cook, the porter and the child, and the three residents (`tin-town-resident-1` to `-3` in
  `scablands/folk.glb`).
- **Night 2's walkers' road:** Maud Bolt (a woman in a work coat), Kit Bolt (a slight man in canvas work clothes),
  Vera Spoke (a woman in a travelling coat) and Ned Spoke (a slight teenage boy in patched travelling clothes).
- **The Lab:** Brian, as the Lab draws him today.

Everyone belongs to the Scablands: worn, patched, gritty, never toy-like. Nobody is clean and nothing is bright. A
child is a small person and not a doll: an ordinary child's face, no oversized eyes, no smooth round face. Where this
card gives no detail, keep to what the person's role says, and write in the photo notes what was chosen.

## The photographs, for each person

1. Three full-length pictures of the same person in the same clothes: front, left side and back.
2. The arms held out and down at about 45 degrees, hands open and empty, in all three; in the left side, one arm
   forward and one back in the picture's plane, as Rell's, Dace's and Moss's were, so a sleeve can be read; the feet
   a shoulder's width apart. Packs, bags and bedding stay on the back and clear of the arms. What a person carries in
   his or her hand is built in code later: leave the hands empty, and write what it is in the notes.
3. The same camera, light, canvas, registration and blue field as the Night 1 and Night 2 sets. For a child, keep
   the canvas and scale the figure to the child's true height against an adult's (1,392 pixels for 1.70 m), and
   write the scale in the notes.
4. One closer picture of the head and shoulders, front and left side, with the same face, hair and headgear.

Check the views against each other before keeping a set: the same height, clothes, hair and headgear. Make a set
again when the views disagree, and say how many tries each person took.

## Where the pictures go

- `tools/blender/references/later-nights/` for part 1, `tools/blender/references/borrowers/` for parts 2 to 9 and
  `tools/blender/references/scablands/` for parts 10 and 11, each with its own `people-photos.md` written as Night 2's is,
  the files named `<id>-front.jpg`, `<id>-left.jpg`, `<id>-rear.jpg`, `<id>-head-front.jpg` and `<id>-head-left.jpg`
  with the ids in `src/world/cast.js`.
- `tools/art/catalog.json` and the credits where the Night 1 and Night 2 sets are credited: added lines only.
- One folder a part, each sheet named for its round with a review note beside it: part 1's
  `docs/board/looks/people-photos/later-nights.jpg` (done), then `docs/board/looks/people-photos-borrowers-1/round-1.jpg`
  and `round-1-review.md` to `people-photos-borrowers-8/`, then `people-photos-marigold/`, then
  `people-photos-own-bodies/`; a second round is `round-2.jpg`. Each sheet under 500 KB. `test-repo-hygiene` and
  `test-review-evidence` already accept this form: add no name to either.

If the picture tool is out of allowance or refuses a person, stop, write that in the change note and return the card.
Do not draw the people by hand and do not use a stock photograph of a real person.

**Checks:** `test-board`, `test-repo-hygiene`, `test-review-evidence`, and any suite that reads
`tools/art/catalog.json` (`git grep -l catalog.json -- tools`). No game file changes, so no guard and no build.

**For Claude to run:** judge each sheet as it lands: the three views one person, the arms and legs clear of the body,
each child a real child of the age given, and the people of one batch told apart at a glance.

## Claude answers (the Director, 10 December 2026, to the lane's Part 1 questions file)

Every Part 1 choice stands: the start on 10 December, part by part as the Director's brief says; the chosen clothes and
faces; the Night 2 registration; the front-first method; and the two Blender suites handed to the merge. The look judge
passed Part 1 the same day.

## Claude answers to part 2 (the Director, 10 December 2026)

All four part 2 choices stand: the four people in order, their chosen faces, the common registration with heights left
to the rebuild card, and the two Blender catalog suites handed to Claude at the merge. The look judge passed the batch
(`c/look-verdicts` d23e18249; Imre 4, the others 5).
