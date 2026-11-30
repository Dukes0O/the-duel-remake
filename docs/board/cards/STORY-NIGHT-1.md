# STORY-NIGHT-1

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: story, choices, words). Five Cold Nights, **Night 1: Carry it in**. Kyle, 29 November 2026: he and
Gratian looked for Night One and could not find it; the Story Wall says "Night 1 is still to come" (`src/screen-yard-
home.js`). Its design has been written in full since November: `docs/story/five-cold-nights.md` section 13, under the
rules of sections 2 and 11 (bubbles, thoughts, nothing shown that a person standing there would not know; Kyle's ruling
of 18 November that a story is real decisions with consequences). Build it as written there. Behind `story-choices`
(dev), beside the built Night 2 (`src/story/scenes/night-2.js`, `src/story/night-2-save.js`); it changes the save, so it
keeps the lane tier and one independent review.

## Design, settled by Claude before code

**As section 13 has it,** in order: Scene 1 at the yard's back gate (Cinder, Auntie Solder, Hollis's note; the questions
that cost nothing; the decision of three ways), the pot of six lumps with its bar of heat and the existing pot run's rule
(`test-ember-pot`), the three ways with their own drives and consequences (the East Road and the Girder Bridge with
Clinker's surround and its two answers; the Wash; the Boneyard road and Dot's Diner with her three answers), Scene 2 at
Tin Town at dusk, the gate lamp after dark, how the night closes, and how you can lose it. Every line is section 13's,
whole and plain. The ledger begins on this night: its marks, the Ash Men's feud, Dot's state and "You know the Wash" are
written exactly as the section names them.

**The Story Wall.** The Five Cold Nights panel offers "Night 1 · Carry it in" first; "Night 1 is still to come" goes.
A player who skipped Night 1 can still start Night 2, which then begins with four embers as today.

**Night 2 reads Night 1.** Night 2's lines that say "four embers" (`src/story/scenes/night-2.js`) say the real count in
words (one to six), from the store Night 1 left; four when Night 1 was not played. Auntie Solder's closing count on Night
1 says the real number too. Nothing else in Night 2 changes.

**The pot's six dots** above the bar of heat are new on the screen (section 13, "The pot"); they use the HUD's existing
style. Cues: name and register any new one behind `story-choices` (the pot's lump going grey, the lamp catching, Dot's
oven catching), reusing existing sounds as aliases.

**Fair for a pre-teen** (Kyle, 20 November: losing is fine, Easy about six in ten): an Easy child-pace driver finishes
each of the three ways with at least one red lump about six times in ten or better, and section 13's "How you can lose
tonight" happens as written, never a dead end.

**The save:** Night 1's record and the ledger's first marks join the story save beside Night 2's; older saves load
unchanged after the verified backup, and a player who has played Night 2 already keeps it.

## Checks

- A Night 1 suite by behaviour: each way and its marks; the questions change nothing; the bridge's two answers; Dot's three
  answers and the promise; the lamp; losing each way; the Story Wall order; Night 2's count follows the store; a save from
  before the card loads unchanged.
- An Easy proof (the `tools/water-easy-driver.mjs` pattern) for the three ways; `test-night-2`, `test-night-2-scenario`,
  `test-night-2-polish`, `test-ember-pot`, `test-ember-save`, `test-story-talk`, every suite naming the ledger or the
  Story Wall, the lane tier and `npm run build`. One independent review. Claude drives every way by hand before Kyle and
  Gratian try it.

## Claude answers

**29 November 2026, the decisions** (the questions file, commit `76680ae39`): approved, with one change.
- A player who already told Night 2 keeps it; the existing comparison is offered before Night 1 is inserted, with the
  skipped opening's four embers as the baseline; keeping the old telling writes nothing.
- The reserve lump: when the pot goes out, Cinder's kept lump **is** the one ember the act begins with. Nothing burns
  that night, so the store at dawn is one, never zero; Auntie Solder's count says one. (Section 13's nightly burn applies
  whenever two or more arrive.) Never leave a player with an empty store from Night 1.
- The narrow hooks in `app.js` (launch and settle through the verified profile-save path) and `render3d.js` (two
  read-only selections for the camera and the darkness) are approved; say each in the change note.

**29 November 2026, the reserve trip** (commit `8e3cfbbb5`): approved, with the same rule as before: Night 1 never leaves
the store empty. On the reserve trip only, the one lump that reaches town cannot be lost at the gate: if the lamp is
smothered that night, the lamp goes out but the last ember stays in the store (Auntie Solder: "That's the last one. I'm
not letting that go anywhere."), and nothing burns that night. Every other road keeps the gate loss and the nightly burn
as section 13 has them.
