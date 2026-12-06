# TOWN-LAMP-GLOW-SQUARE

The short board entry controls current state, ownership, dependencies and locks.

**The fault:** at night, a dark square stands behind the glow of Tin Town's west fence lamp, against the night sky.
It shows in `tools/scenarios/look-town-lamps.mjs`'s frame `west-fence-lamp-lit` (found on 6 December 2026 while
`NIGHTS-THINGS` was built; that card did not touch the lamp's glow). The glow is a sprite added to what is behind it
(`src/world/brand-lamps.js`, `haloMaterial`), so a soft round patch should add light and never darken; something else
may be drawing the square.

**The work:** first measure what draws the square (hide the halo, the point light and the lamp's other parts in turn
and compare pixels in the same frame), name it in the change note, then fix it at its cause. The lit lamp keeps its
glow from across the town.

**Builder:** Codex, model Astra. **Cloud:** no: the frame needs the laptop's browser.

**Checks:** `look-town-lamps` with a new pixel check that the sky round the west fence lamp's glow is no darker than
the same sky with the lamp out, seen failing first; the suites that name `brand-lamps.js`; the four guards once and
`npm run build`.
