# PEOPLE-REBUILD-NIGHT-2

The short board entry controls current state, ownership, dependencies and locks.

**Waits for Claude.** Claude writes the list of people and the photographs each needs when
`PEOPLE-REBUILD-NIGHT-1` has merged, from what that batch taught. Do not start this card before that list is on it.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane.
**Order:** after `PEOPLE-REBUILD-ASH-MEN`.
**Design:** the recipe and the six steps every batch follows are in `docs/ART_LINE.md`, "A person on a jointed base body".

Night 2's own people, each a row of the kit with a carved head: the Walkers at their camp (Rell, Dace and Wim
first, who are main characters, then the eight walkers), and Moss, who today is drawn three different ways
(`moss-town`, `moss-folk` and a figure drawn in code, in `CAST_STAND_INS`, `src/world/cast.js`). Wim is six and
Dace is fourteen: each is built on a child's type of the kit (`PEOPLE-REBUILD-KIT`). Clinker is already rebuilt
by `PEOPLE-REBUILD-NIGHT-1`.

The walkers' bodies are also the crowd of the town, where they are seen far off and many at once. Claude settles
on this card whether a walker keeps a lighter carved body for the crowd.

**Checks, when it starts:** `test-people-bodies`, `test-story-people`, `test-night-2`, `test-blender-output`,
`test-repo-hygiene`, every older suite that names what the card changes, the four guards and `npm run build`.
Each rebuilt walker leaves the list of expected failures (`town/story-walkers/* backdrop`).
