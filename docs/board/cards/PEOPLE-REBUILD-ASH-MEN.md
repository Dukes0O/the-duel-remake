# PEOPLE-REBUILD-ASH-MEN

The short board entry controls current state, ownership, dependencies and locks.

**Waits for Claude.** Claude writes the list of bodies, the photographs each needs and the movements each plays
when `PEOPLE-REBUILD-CREW` has merged, because the crew batch proves the fighter's body and its lighter level, and
the Ash Men are built the same way. Do not start this card before that list is on it.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: each body takes four to six rounds of building in Blender and looking at pictures of the running game, and a cloud can do neither. A body written blind in the cloud leaves all of that looking to the laptop afterwards, so nothing is gained by splitting the card.
**Order:** after `PEOPLE-REBUILD-CREW`.
**Design:** the recipe and the six steps every batch follows are in `docs/ART_LINE.md`, "A person on a jointed base body".

Kyle, 4 December 2026: "the ashmen are still a collection of rudimentary geometry. I thought those were to be
fixed". The Ash Men are the men the
player fights on foot at the lamp in Night 1 and in Night 2, and the riders and raiders of the Scablands. This
batch gives them bodies that are men: built on the male base body, with heads carved from photographs, who walk,
strike, are knocked down and lie flat.

Kyle, 4 December 2026, after his own try of the lamp: "It took a couple strikes for the first guy to go down. He just
went flat. He didn't collapse. He just went from standing, if I recall correctly, he just went from standing to
being flat on the ground with no intermediate fall." Today the whole figure turns from standing to lying in a third
of a second as one stiff piece (`lampFighterPose` in `src/world/brand-ash-view.js`). On the jointed body a struck
man falls where the player can see it happen: about a second, away from the blow, the knees giving first, then the
hips, the arms and head following, and he comes to rest where the rule says he lies. The rule's own timing does
not change.

## What Claude settles first, on this card

- How many different Ash Men there are (a few bodies with different heads and coats serve a whole raid), and
  which is which: the smotherer at the lamp, the bellows thief, the raider drawn as `ash-man-raider-1`.
- Whether a man seen only across a fight needs the jointed body at all, or the lighter level alone.
- The photographs: none exist. Each man needs a set by `tools/blender/references/night-1/people-photos.md`.
- Which movements each plays, and whether the men drawn in code by LAMP-FIGHT-LOOK and FIGHT-NIGHT-2-LOOK (the
  thump and the ash cloud) keep their code-drawn end.

**Checks, when it starts:** `test-people-bodies`, `test-onfoot-figures`, `test-night-1`, `test-night-2`,
`test-blender-output`, `test-repo-hygiene`, every older suite that names what the card changes, the four guards
and `npm run build`.
