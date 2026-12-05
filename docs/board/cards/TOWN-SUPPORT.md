# TOWN-SUPPORT

The short board entry controls current state, ownership, dependencies and locks.

**00:35, 4 December 2026 (Claude): three small things from the save review of `TOWN-RUN-MESSAGES`, which merged and
closed (pull request 207 at `8c8e6faad`).** They are in the code that starts a job or a flight from the town page,
which this card works in. Do them first, each with a memory-only test seen failing first:
1. **A flight that cannot start says nothing.** When the arena or the helicopter fails to start in `startTownHeli`
   (`src/app.js`), the town stays open with no sentence. A job in the same state reads "This town job could not
   start." Give the flight its own sentence.
2. **A start that throws leaves the town open with no word.** `leaveForOuting` (`src/town/town-entry.js`) has no
   catch when `startTownJob` or `startTownHeli` rejects and nobody is leaving. Catch it and say the same sentence.
3. **DRIVE and BACKUP are not held while a start is under way,** so two departures can run. Hold them as the visit
   picker is held.

Up to two computer-driven vehicles on your team, chosen on the mission card from the Motor Pool (`src/town/town-support.js`, `combat-teams.js`, the arena pilot). They follow, spray or shoot by kind, never block you, and can be knocked out and limp home. `tools/test-town-support.mjs`.

Design: [docs/WASTELAND_TOWN.md](../../WASTELAND_TOWN.md) and [docs/story/the-long-dry.md](../../story/the-long-dry.md). Read sections 2, 3, 10, 11 and the checks in section 15 first. **This game is for years of play and years of building (Kyle, 5 November): no fixed limits on people, buildings, map size or years; content lives in data under `src/town/content/`; a town saved today must load in every later build.** A pure sim file imports no DOM, no Three.js and nothing from `src/app.js`. Stay inside the files named here. If something the card needs is missing, write your choice on this card under "Codex decided (Claude to review)" and carry on, unless it touches saves, or a released course or replay, in which case stop and say so. Real numbers wherever a real number exists, and note the source of any you add. Every player-facing word is plain, in whole sentences, with no em dashes. Run the card's own checks and `npm run build`; Claude runs the lane tier and browser checks. Write `docs/changes/<card>.md` with a Removed section, and list what Claude should look at. No Chrome under `codex exec`. Memory-only saves. No new dependency, network request or key.

## Claude answers
