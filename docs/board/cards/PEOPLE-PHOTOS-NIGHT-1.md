# PEOPLE-PHOTOS-NIGHT-1

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no: the pictures are made with Codex's picture tool on the laptop.
**Order:** it can start now. It opens nothing; `PEOPLE-REBUILD` uses its photographs after Kyle's verdict.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), steps 5 and 6.

Kyle, 4 December 2026: "Auntie Solder is still a man." She and Dot Mulligan are both drawn on men's bodies today
(see `STORY-PEOPLE-OUTFITS`, items 1 and 2). Whichever way of building a person wins the trial (`PEOPLE-TRIAL`),
each of them needs photographs of her own first. This card makes only the photographs. It builds no model and
changes nothing the game draws.

## The two people

- **Auntie Solder.** A broad older woman, a welder. Grey hair tied back. A heavy leather apron that
  hangs as cloth over work clothes, sleeves rolled, thick gloves tucked in her belt. A welding visor pushed up on
  her head. Soot and burns on the leather. She keeps Tin Town's hearth: steady, warm, tired.
- **Dot Mulligan.** The diner's cook, a grown woman younger than Auntie Solder. A cook's apron over a faded dress or shirt and trousers,
  sleeves pushed up, hair under a scarf. Flour and grease, not soot.

Both belong to the Scablands: worn, patched, gritty, never toy-like. Each must read as a woman from every side at
conversation distance.

## The photographs, for each person

1. Three full-length pictures of the same person in the same clothes: front, left side and back.
2. **The arms are held out from the body at about 45 degrees, hands open, in all three**, and the feet stand a
   shoulder's width apart, so that an arm and a leg can be cut out alone.
3. One flat backdrop with no floor line and no shadow, in a colour nothing on the person wears (`docs/ART_LINE.md`,
   "A white subject is photographed on a blue backdrop"). The whole person is inside the frame with room to spare.
4. Even light from the front, no strong shadow across the face.
5. One closer picture of the head, front and left side, with the same face.

Follow `docs/ART_LINE.md` for a photo set, and check the three views against each other before keeping them: the
same height, the same clothes, the same hair, the visor and the scarf in the same place. Make a set again when the
views disagree; say how many tries each person took.

Put the pictures where the story people's source photographs live (name the folder in the change note), record
them in `tools/art/catalog.json`, and put one sheet of both people's five pictures in
`docs/board/looks/people-photos/night-1.jpg`.

If the picture tool is out of quota or refuses, stop, write that in the change note and return the card: do not
draw the people by hand and do not use a stock photograph of a real person.

**Checks:** `test-board`, and any suite that reads `tools/art/catalog.json` (`git grep -l catalog.json -- tools`).
No game file changes, so no guard and no build.

**For Claude to run:** judge the sheet: each person a woman from every side, the three views one person, arms and
legs clear of the body.
