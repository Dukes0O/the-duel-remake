Status: checking

- Design: 97819c38b, refined in 4568245e6; jump box left of speed, top aligned; mouse hint first in hands column.
- Built: jump box clears standings; capture guidance wraps above action/equipment; holstered gear leaves no empty box.
- Removed: unreachable SEEN model, DOM and CSS in world-hud.js/.css, and stepGlassSeen in furnace-sightings.js.
- Removed tests: none. Search of tools/ found no assertions solely checking SEEN or stepGlassSeen; no test lines removed.
- Changed assertion: tools/test-jump-height-hud.mjs:25 replaces above-speed CSS requirement with left-of-speed/top-aligned placement; old location caused overlap. No weakening.
- Added assertions: tools/test-onfoot-hints.mjs checks hint precedes action and is outside equipment.
- New player lines or sounds: none. Existing mouse-capture words retained.
- Save, money, pay: no changes to storage, rewards or settlement functions.
- Checks: pending HUD suites, older affected suites, four guards, build.
- Claude: onfoot-controls-camera scene and picture; arena jump scene/picture with full standings, airborne and landed peak, at laptop size. Browser cannot run in this sandbox.
- Differences: none. Browser/look review belongs to Claude.
