# ARMOR-KIT-COUNTDOWN-LOAD

Status: ready to merge

**What changed.** The renderer now names the fight's cars to the armour-kit code (`preloadArmorKits`) before the gates
that can hold the first fight frame (road ready, combat effects warmed). Each kit file starts loading at once; the
request went out 2.7 s later before. The same files are asked for as before (none for the Ash Men's vehicles, a menu, an
ordinary race or a convoy tanker). A kit still not ready when the countdown ends leaves the car bare until it arrives;
the start is not held. No stand-in shape came back. Files: `src/armor-kit-meshes.js`, `src/combat-scene.js`,
`src/render3d.js`.

**Changed assertions (rule 18).** None changed. `test-armor-kit-visuals` gained one test: loads start from the car names
alone, before any car exists and with the countdown at 3, one request is shared by four cars, the kits fit on the next
turn, and a menu, an ordinary race and the Ash Men's vehicles ask for nothing.

**Look.** [Round 1](../board/looks/armor-kit-countdown-load/round-1-review.md): the player and three opponents wearing
kits at the last second of the countdown and at 00:00.20. Builder's verdict: does what the card asked; not yet scored.
My earlier note on ARMOR-KIT-NO-BOXES said the kits came after "go"; that compared real seconds with a game clock that
does not run while the page prepares frames. In the test page the kits were fitted while the clock still read 3.0, both
before and after this change. The change still moves the request about 2.7 s earlier.

**Checks.** Lane tier against `origin/integration/wasteland`: 72 of 72 suites pass, including the four guards. Scenes
`armor-kit-visuals`, `armor-kit-purchase`, `blackiron`, `gunn` and `sal-art` pass. `npm run build` passes.
`test-convoy-tanker-art` was left to the night by `package.json`.

**Left.** Nothing found. A real-machine reading of kit arrival against the countdown (a hand drive) is open.
