# PEOPLE-PHOTOS-NIGHT-2

The short board entry controls current state, ownership, dependencies and locks.

**Rell, Dace and Moss are accepted and merged (Claude, 5 December 2026, 18:36).** For the same lane and session,
at `9be55ddb2`. Dace is a boy of fourteen with a man's length of limb before a man's width; Moss is the old driver;
Rell is the lean woman of fifty in the rust coat. The side views with one arm forward and one back are right: the
sleeve and the body's outline can both be read. Do the four walker bodies the same way.

One view to make again, in the same commit as the walkers: **Rell's left side.** In her front and back the coat
hangs open over dark charcoal trousers. In her left view the coat is buttoned shut, the trousers are rust-brown, and
the salt lies over the whole coat as a regular pattern. Make the left view again from her front photograph: the coat
open, the same dark trousers, the salt on the hem and the boots only.

**Wim's set is accepted and merged (Claude, 5 December 2026, 18:27).** For the same lane and session, at
`4baf7edb0`; her five pictures are on `integration/wasteland`, and the card stays open for parts 2 and 3. She is a
real child of six and not a doll: about 5.4 heads tall with her hat, the coat, the two turned cuffs, the hat and the
boots the same in all three views, a serious face with chapped cheeks. The three sheet paths added to
`test-repo-hygiene` are right. Make the others to this standard. One thing to do differently from here on: in the
left view her arms come forward of the body, so a sleeve cannot be read in profile. For Rell, Dace, Moss and the
walkers keep the arms out to the sides in the side view too, as they are in the front and the back.

**Builder:** Codex, model Astra. **Cloud:** no: the pictures are made with Codex's picture tool on the laptop.
**Order:** it can start now, in a short session of its own. It makes pictures only, needs no Blender and so takes no
turn at the laptop's one model job. `PEOPLE-REBUILD-NIGHT-2` builds from these photographs, and its builder is
waiting for Wim's.
**Design:** the people are listed on `PEOPLE-REBUILD-NIGHT-2`, "Claude's list", section 3. The method is
`tools/blender/references/night-1/people-photos.md`, as `PEOPLE-PHOTOS-NIGHT-1` used it.

Kyle, 5 December 2026, when told a Claude session has no picture tool: "Of course, you can always get pictures from
codecs [Codex] and then build them, right?" This card is that request. It makes only the photographs. It builds no model
and changes nothing the game draws.

## The people, in this order, on one branch

Commit Wim's set alone first and write on this card's change note that it is in, then carry on with the rest
without waiting. Claude looks at each sheet as it lands; a set that fails is made again in this same session.

**Part 1. Wim.** A girl of six, 1.16 m. A small person and not a doll: an ordinary child's face, no oversized
eyes, no smooth round face, wind-chapped cheeks, a serious look straight at the camera. A mustard canvas work jacket
made for an adult, far too big, the cuffs turned back twice, the hem at her knees. A knitted hat with ear flaps,
strands of brown hair under it. Dark wool leggings and scuffed lace-up boots a size too large. Salt dust on the
jacket's hem and the boots.

**Part 2. Rell, Dace and Moss.**

- **Rell.** A lean woman of about fifty, 1.78 m, who leads the Walkers. A weathered, narrow face, grey-streaked
  hair tied back under a scarf. A rust-coloured long coat, a scarf, a canvas pack on her back. Salt has whitened the
  coat's hem and her boots. She stands square and still. (Her salt rake is built later; she holds nothing in the
  photographs.)
- **Dace.** A boy of fourteen, 1.58 m, slight: a man's length of limb before a man's width, a narrow chest, long
  forearms, large hands and feet. Blue-grey clothes, a patched knee, a satchel at his hip, trousers too short at the
  ankle. Untidy hair. Hands empty.
- **Moss.** A tall man, 1.89 m, a driver of many years. A long oilcloth driver's coat, a flat cap, leather
  gauntlets tucked in his belt, heavy boots. A lined face that has spent years squinting through a windscreen.

**Part 3. The four walker bodies, each with two heads.** Salt rakers who travel on foot: two men and two women of
different height and build. Layers of undyed wool and canvas, wide hats or headscarves, a pack and a bedroll on the
back. Nobody is clean and nothing is bright. One of the women is **Hesp**, the oldest of the Walkers, thin and
upright. For each body make the full set below, and then a second head (front and left side) of a different person
of the same build in the same clothes and headgear, so that eight walkers can be told apart.

Everyone belongs to the Scablands: worn, patched, gritty, never toy-like.

## The photographs, for each person

1. Three full-length pictures of the same person in the same clothes: front, left side and back.
2. The arms are held out from the body at about 45 degrees, hands open, in all three, and the feet stand a
   shoulder's width apart, so that an arm and a leg can be cut out alone. Packs and bedrolls stay on the back and
   clear of the arms.
3. The same camera, light, canvas size, registration and blue field as the Night 1 sets. For Wim and Dace keep the
   canvas and scale the figure to the person's true height against an adult's, and write the scale used in the
   photo notes, so a child is not stretched to an adult's frame.
4. One closer picture of the head, front and left side, with the same face.

Check the views against each other before keeping a set: the same height, clothes, hair and headgear. Make a set
again when the views disagree, and say how many tries each person took.

## Where the pictures go

- A new folder `tools/blender/references/night-2/`, with its own `people-photos.md` written as Night 1's is.
  Change no file under `references/night-1/`: Codex's Ash Men session is writing there.
- `tools/art/catalog.json` and the credits where the Night 1 sets are credited: added lines only. Merge current
  `integration/wasteland` before each hand-over, because the Ash Men's card adds lines to both.
- One sheet a part in `docs/board/looks/people-photos/`: `night-2-wim.jpg`, `night-2-main.jpg`,
  `night-2-walkers.jpg`.

If the picture tool is out of quota or refuses a person, stop, write that in the change note and return the card.
Do not draw the people by hand and do not use a stock photograph of a real person.

**Checks:** `test-board`, `test-repo-hygiene`, and any suite that reads `tools/art/catalog.json`
(`git grep -l catalog.json -- tools`). No game file changes, so no guard and no build.

**For Claude to run:** judge each sheet: the three views one person, arms and legs clear of the body, Wim a real
child of six and Dace a real boy of fourteen, the eight walker heads eight different people.
