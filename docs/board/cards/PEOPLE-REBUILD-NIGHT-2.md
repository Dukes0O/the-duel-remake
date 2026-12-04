# PEOPLE-REBUILD-NIGHT-2

The short board entry controls current state, ownership, dependencies and locks.

**Waits for Claude.** Claude writes the list of people and the photographs each needs when
`PEOPLE-REBUILD-NIGHT-1` has merged, from what that batch taught. Do not start this card before that list is on it.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: each body takes four to six rounds of building in Blender and looking at pictures of the running game, and a cloud can do neither. A body written blind in the cloud leaves all of that looking to the laptop afterwards, so nothing is gained by splitting the card.
**Order:** after `PEOPLE-REBUILD-ASH-MEN`.
**Design:** the recipe and the six steps every batch follows are in `docs/ART_LINE.md`, "A person on a jointed base body".

Night 2's own people, each on a jointed body with a carved head: the Walkers at their camp (Rell, Dace and Wim
first, who are main characters, then the eight walkers), and Moss, who today is drawn three different ways
(`moss-town`, `moss-folk` and a figure drawn in code, in `CAST_STAND_INS`, `src/world/cast.js`). Wim is six and
Dace is fourteen: a child is not a small adult, so Claude settles how a child's body is made from the base body
before this card starts. Clinker is already rebuilt by the first batch.

The walkers' bodies are also the crowd of the town, where they are seen far off and many at once. Claude settles
on this card whether a walker keeps a lighter carved body for the crowd.

**Checks, when it starts:** `test-people-bodies`, `test-story-people`, `test-night-2`, `test-blender-output`,
`test-repo-hygiene`, every older suite that names what the card changes, the four guards and `npm run build`.
Each rebuilt walker leaves the list of expected failures (`town/story-walkers/* backdrop`).
