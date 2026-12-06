# DAY-3-MESA — Hesp's cast entry

**Decision for Claude.** May Day 3 Mesa list Hesp in the existing `writtenOnly` test set until her figure lands in PEOPLE-REBUILD-NIGHT-2?

On `c047742d2`, `node tools/test-story-people.mjs` failed with `AssertionError [ERR_ASSERTION]: Missing named character hesp` at [the exact assertion](../../../tools/test-story-people.mjs#L238).

```js
assert.ok(Object.hasOwn(CAST, id), 'Missing named character ' + id);
```

Day 3 registers Hesp as a Walker, so she enters `PERSONS`. The cast check requires a figure for each named person other than growers and the existing `writtenOnly` entries. A second assertion requires every `writtenOnly` entry to leave that set as soon as its figure enters `CAST`.

[Five Cold Nights, section 12, “Under the mesa”](../../story/five-cold-nights.md#4-under-the-mesa-dig-or-fight-it-out) gives the in-person line to Rell. “Hesp will do it. She raked salt in straight lines for twenty years, and digging through a hill is just slower raking.” [Section 8](../../story/five-cold-nights.md#8-where-this-story-meets-the-rest-of-the-game) puts the apprentice's appeal on the radio. Mesa follows that staging when Hesp finishes the cut. [PEOPLE-REBUILD-NIGHT-2](../cards/PEOPLE-REBUILD-NIGHT-2.md#3-the-people) assigns her figure to the eight Walkers and identifies her as their oldest woman.

## Options

1. Add only `hesp` to `writtenOnly` now. Keep both assertions and remove that entry in the same change that registers her figure.
2. Keep the cast check as it is and hold Mesa until PEOPLE-REBUILD-NIGHT-2 supplies Hesp's figure.
3. Move Hesp's figure into Mesa. Claude would need to transfer the art work from PEOPLE-REBUILD-NIGHT-2 and add a figure review to Mesa.

**Recommendation.** Choose option 1. Rell delivers the authored in-person line and Hesp speaks on the radio. The existing set accounts for that staging and already enforces removal when the planned figure arrives. Please record the ruling in writing before the builder changes the fixture.
