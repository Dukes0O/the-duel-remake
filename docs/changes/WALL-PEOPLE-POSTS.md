# WALL-PEOPLE-POSTS

Claude (cloud session), 8 December 2026. Each post, where its person now stands and why are at the top of the card.

**What changed.** Every Ratchet post a walker's body could not stand on moved to clear ground beside its place; no
room or fitting moved (`content/wall-town-people.js`). A resident goes in and out of a room or the Stores yard by its
door or gate, a walker between the gate side and the town follows corners round the Rats' Nest, and the guards walk
their night round east of a lean-to they used to walk through (`wall-town-people-rule.js`, `parts/people.js`). The
stores and lamp guards wear their Road Rat body as listed stand-ins (`cast.js`): since 5 December the game drew nobody
in Ratchet while either guard was near. Each `look-wall-town-people` picture waits until the people in view are drawn:
the cloud browser, with no graphics card, drew nothing for 19 s while the game built shaders for new bodies, and a
screenshot may take only 20 s.

**Checks**, with integration merged in at 005c06190: the four guards, `test-open-routines`, `test-under-the-wall` (the
reach check passes for every post), 21 older suites that name a changed file, `test-people-whole`, `npm run build` and
`look-wall-town-people` (30 pictures) all pass. No frame check; no world signature changed. Integration's
`test-people-whole` has checked since 5156489d6 that at most 56 people stand on the old figures; the guard rows make 58,
and the laptop session raises that number at the merge.

**Changed assertions.** `test-open-routines`: Ratchet's people at their posts 120 s after each change of the part of day
now number 34, 40, 36, 39 and 32 (were 23, 40, 23, 39 and 22), reason in its comment. `ratchet-reach-check`: no person
is left on its expected misses. `test-story-people`: the guards' stand-in is approved, and every Ratchet row with a
cast entry is checked.

**Removed:** the posts inside solids, the reach check's person entries and the round's leg through the lean-to.
