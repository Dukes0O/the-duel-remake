# NIGHT-5-SCREENS

Status: ready to merge

Claude (cloud line "Night 5 mends"), 9 December 2026. The card (`docs/board/cards/NIGHT-5-SCREENS.md`) holds the director's picks and the settled design.
This card changes screens and one talk order. It changes no save, no pay and no money.

**What changed.**

- *The EMBERS tile is one plate in one place* (`src/world/world-hud.js`, `world-hud.css`, `src/story/talk-view.css`). It is no longer a second
  line of the top caption: it is its own small plate under the logo. The caption is the step's own line again, centred, so it cannot grow into the
  rear-view mirror. In a talk the plate stays hidden except at the hearth; at the gate the talk's own chip takes the same corner, under the logo.
- *The "YOUR CAR" pill* (`src/combat-hud.js`): shown only while the car is within 300 m (`CAR_PILL_METRES`, `carPillShown`), in every chapter.
- *The ending name* (`src/story/ledger-ui.js`, `src/screen-router.js`, `src/story/talk-view.css`): on a Night 5 dawn page the name is pinned at the top,
  above the picture and the panel.
- *The gate lists actions first* (`src/story/talk.js`, `src/story/scenes/night-5.js`): a scene may say `actionsFirst`; only the gate does. The view's own
  headings read "Choose what to do", then "Ask".

**Checks.** `test-night-5`, `test-combat-hud` (new pill test), `test-world-hud`, `test-screen-places` (a stale entry for the removed `.is-long-cold`
rule is gone, no test weakened), `test-day-3-screens` (new Night 5 marker test), `test-night-1`, `test-story-replay-pick`, with integration merged in.
The four guards (`core`, `test-replays`, `test-combat-replays`, `test-world-composition`), `test-browser-scenarios`, `test-night-5`, `test-repo-hygiene` (9 files, all pass, with `integration/wasteland` of 9 December merged in) and `npm run build` pass. The scenario `story-night-5` was updated to read the new plate and chip.

**Look.** `docs/board/looks/night-5-screens/round-1.jpg` and `round-1-review.md`.

**Owed on the laptop (they do not hold the merge).** A hand drive of the gate list, a car step and both ending cards; the full `story-night-5` scenario,
which cannot finish in this container.
