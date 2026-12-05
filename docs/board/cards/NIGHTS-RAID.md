# NIGHTS-RAID

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: the raid is seen and fought in a real browser.
**Session:** a new session, the first card of the line "Five Cold Nights, the last night". It starts from the merge
of `NIGHTS-GROUNDWORK` and goes on to `NIGHT-5-GATE` and `NIGHT-5-LAST`.
**Design:** [Five Cold Nights](../../story/five-cold-nights.md), section 14 ("After dark: they come over the wall",
"How the night closes", "How you can lose today"), section 15 ("The last night") for what Night 5 will ask of it,
section 17 for the names it reads and writes.

The Ash Men come over Tin Town's wall for the lamps and then the store. Day 4 ends with this raid, and Night 5 runs
it again, larger. It is built once here, as a part that both chapters call.

## What it builds

1. **Five lamps:** the gate, the pump, the mast, the forge yard and the west fence. Three exist. Add two of the same
   lamp. Before dark the player chooses which to light. A lit lamp shows the alleys round it, so raiders there can
   be seen.
2. **How many come,** by the feud: four at Watching, six at Raiding, eight at Hunting, ten at War party, and two more
   if the Ash Men came a night sooner. Clinker stands on the wall and does not come down.
3. **The raid, on foot, about four minutes,** with a brand in one hand and the Hand Flamer in the other.
   - Throwers smother lamps with sacks of ash. A smothered lamp is lit again by standing in its circle with the brand.
   - The Ash Men put out every lit lamp first. Only when the last is dark does a raider with a sack go for the
     store, and each one who reaches it carries one ember over the wall.
   - A town with no lamp lit is raided in the dark, at the store, at once.
   - A raider who has had enough of the fire turns, and a turned raider is driven out by the gate. When half of them
     have been driven out, the rest go.
4. **The store as a thing that can be robbed:** the count on the screen falls as each ember is carried off, with the
   cue `story.store.robbed`.
   **This card adds every cue the three chapters play and the sound bank lacks,** so that no later card of either
   story line changes the sound bank. Section 16 of the design names ten. Reuse what exists: `town.gate.bell` is the
   gate bell, and Night 1 already has the grey lump, the scoop of dust and the sack. Add only the missing ones
   (expected: `story.store.robbed`, `story.tower.raised`, `story.rule.shouted`, `story.furnace.doors`,
   `story.lights.far`, `story.hearth.out`), each behind `story-choices`, each one that ends and does not loop.
5. **The earlier choices said aloud,** each only if its choice was made, each by the person section 14 names, with
   the line as written: the scout's count and the weakest lamp; Dace on the wall beside Clinker; the footpaths and
   the open west side; Dace's whistle twenty seconds early; the Walkers lighting one lamp again; a tower's side shown
   on the map and the night begun at the right lamp; and Clinker's offer over the wall if the toll was paid at the
   bridge (two embers thrown over, and nobody comes down).
6. **The close:** Auntie Solder banks the hearth and says the count and what is still lit. Every lamp dark at dawn:
   two families are gone in the morning, and she says which way they walked. A tower with no keeper is burned.
7. **The ledger,** by the names of section 17: `ash-raid`, `paid-over-wall`, `families-left`, the embers taken, the
   lamps still lit, a tower burned.

## Built so that Night 5 can run it larger

The raid takes its size and its targets as data, and the ledger. `NIGHT-5-LAST` will pass: more raiders, the hearth
itself as a target that can be smothered, a west gate that can be opened from inside, a side held by a tower until
the tower is put out, and friends who keep lamps alight without the player. Build the fourth night's raid now, and
leave those as named options that Night 5 turns on. Do not build Night 5's parts here.

## Settled here

- **Kyle, 5 December 2026:** "That's a ridiculously easy and uninteresting game mechanic for the player to one-shot
  everyone." No hand weapon ends a man at full health with one hit. A raider turns when the health of his kind in `src/world/jobs/foot-fight-rule.js` is spent, by
  the figures merged there (the Hand Flamer burns at 40 a second, a brand takes 20). Claude judges the figures in a
  hand play. Do not add a touch that turns a man at once.
- **Reuse before building:** Light the Town's fight (`src/world/jobs/brand-rule.js`, `brand-sites.js`), Night 1's
  gate lamp and its smotherer, Night 2's pump lamp, the thrower and the raider of `foot-fight-rule.js`. The raid is
  not a copy of Light the Town: say in the change note what is shared and what is the raid's own.
- **Its files are its own:** `src/world/jobs/town-raid.js` and `src/world/jobs/town-raid-rule.js`, each under 450
  lines. It adds no branch on a chapter's id in `world-job.js`.
- **No player can reach it until `DAY-4` is merged.** For the checks and for Claude's hand play, the browser
  scenario starts the raid from a named ledger, and `tools/hand-drive.mjs` can start it the same way. Add no button
  for it.
- It saves nothing by itself. `DAY-4` and `NIGHT-5-LAST` write its result with their own night.

## Checks

New `tools/test-town-raid.mjs`: the count of raiders at each feud, lamps first and then the store, no lamp lit, a
lamp lit again, an ember taken for each raider who reaches the store, half driven out ending it, each of the seven
things said aloud present with its choice and absent without it, Clinker's offer paid and refused, the two families
gone, and the same seed giving the same raid twice. New browser scenario `tools/scenarios/look-town-raid.mjs` with
memory-only storage: the five lamps at dusk, a lamp smothered and lit again, a raider at the store, the raid broken.

Also `test-everburn-job2` and every other suite that names `brand-rule.js` or `foot-fight-rule.js`, `test-night-1.mjs`,
`test-night-2.mjs`, `test-night-2-rest`, `test-story-chapters`, `test-story-ledger`, `test-p4-audio`,
`test-sound-bank`, the four guards and `npm run build`. The browser scenarios `look-night-1-lamp`,
`look-night-2-fight` and `story-night-2` still pass.

Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

## For Claude to run

The scenario in a real browser. Then the raid by hand on Medium with sound at Watching and at Hunting, once with
three lamps lit and once with none, to judge how long a raider stands in the fire and whether four minutes is right. Listen to each new cue.
