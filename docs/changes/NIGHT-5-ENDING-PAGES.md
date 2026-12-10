# NIGHT-5-ENDING-PAGES

Status: ready to merge

Claude (cloud line "Night 5 mends"), 10 December 2026. The card is `docs/board/cards/NIGHT-5-ENDING-PAGES.md` (the look judge's ask when NIGHT-5-SCREENS passed, with my settled design). It changes how the
Long Cold's five ending pages look. It changes no rule, save, pay or money. It builds on batch 12 (the EMBERS plate and gate chip at 70 px) and on `cloud/NIGHT-5-COLD-ENDING-POLISH`, which this
branch merges, because the cold card's framing is changed by both.

**What changed.**

- *The ending's name is the page's title* (`src/story/ledger-ui.js`, `src/screen-router.js`, `src/story/talk-view.css`). On the Long Cold's dawn page the name is the panel's large headline and
  "What people remember" is the small label over the count; the name chip is gone. Only the Long Cold's page changes (`night: 5`); Night 1, Day 3 and the Story Wall's journal keep their look.
- *The panel sits in the lower third,* with Continue just under it, so the picture above is clear.
- *Every ending's picture is framed high* (`lowFrame` in `src/world/jobs/night-5-last.js`): the people, the pot and the fire stand in the upper part, above the panel.
- *"Shared fire" ends on the shared fire* (`shared-card`): the lit hearth with Auntie Solder and Old Smoke asleep on his stool, instead of the empty road the guests leave by.
- *A lit hearth stays lit behind the result card* (`src/world/scablands-scene.js`). The hearth's embers were read from the step in progress, and after the last step there is none, so the fire went out behind the card.

**Checks.** `tools/test-day-3-screens.mjs` holds the title markup (Night 5 titled, other nights keep the note, the plain "What people remember" headline elsewhere); `tools/test-night-5-last.mjs` and
`tools/test-night-5.mjs` pass with the shared card step. On this branch, with `origin/integration/wasteland` merged (already up to date): the four guards (`core`, `test-replays`, `test-combat-replays`, `test-world-composition`), `test-night-5`, `test-night-5-last`, `test-night-5-roads`, `test-day-3-screens`, `test-night-1`, `test-story-replay-pick`, `test-screen-places`, `test-scablands-scene`, `test-browser-scenarios` and `test-repo-hygiene` all pass (16 of 16, 925 s), and `npm run build` passes. Owed on the laptop: the hand drive and the full `story-night-5` scenario (the container renders about 1.4 fps).

**Look.** `docs/board/looks/night-5-ending-pages/round-1.jpg` and `round-1-review.md`: all five ending pages, with the old Shared fire and cold town pages beside the new ones.

**Owed on the laptop (does not hold the merge).** A hand drive of the five endings, and a look at the title on a smaller window (the panel is 800 px wide and its title wraps for the longest name).
