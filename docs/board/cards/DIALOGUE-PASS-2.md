# DIALOGUE-PASS-2

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Claude, laptop session (the Lines line), model Fable, effort high, on branch `lane/DIALOGUE-PASS-2`.

The Director asked for this on 10 December 2026, after FIVE-COLD-NIGHTS-LINES merged (batch 47). Kyle's standard of
19 November 2026 is that every line a player reads or hears is a full conversational sentence with a clear job. Night 2,
nine open-land storylines, Home Ground's main talk and Five Cold Nights have had that pass. This card gives it to the
sets that have not, where no other card is building their files.

**What to do.** Rewrite to the same standard every spoken line, caption, note and choice in these sets, in this order.
The meaning, the costs and where each choice leads do not change, no line is added or removed, and no id changes. A
person's own way of speaking stays (Pim is dry, Mr Crisp says sorry, Captain Imre has nothing to report); only a line
that is not a sentence, or a run of clipped ones, is mended. Where a design page lists the lines, the page changes with
the file.

1. The Iron Mule: `src/story/iron-lines.js` with `docs/story/iron-mule.md` section 3, and Home Ground's adapted copies
   in `src/world/open/content/home-mule-jobs.js`.
2. Under the Wall: `src/world/open/content/wall-town-asks.js`, `wall-town-bell.js`, `wall-town-people.js` and
   `wall-town-trade.js`, with `docs/story/under-the-wall.md`.
3. Home Ground's smaller files: `home-collection.js`, `home-deeds.js`, `home-filter.js`, `home-mule.js`, `home-vane.js`
   under `src/world/open/content/`, and `src/world/open/home-mule-two-rule.js`.
4. The open-land storylines written after OPEN-DIALOGUE-REVIEW of 26 November: Burned Camp, Dog Came Back, Night Mail,
   Salt Mile, The Beacon, The Hangar and Whose Tools (`src/story/threads/content/`, each with its page in
   `docs/story/threads/`), and `src/story/scenes/routine-offer.js`.

**Leave alone.** The road storylines (Long Haul, Rolling Roadblock, Ash Wagon), which OPEN-T-ROAD-SECOND-DRIVE is
building. Day 4 and Night 5, which cloud lines are on. The Bowl and Show Night, the arcade cabinets, the radio's trade
talk and the Far Side, each of which a building card holds. The helicopter's radio, which waits for Kyle and Gratian.
The Deep's phone lines and the fight voices, which are recorded, so the words must match the sound. The Water Road's
notes, which are in the released game. The town screen's lines and the Everburn's lines, which are no longer played.

**Commit in pieces,** one set to a commit, so that whatever is finished can merge. Every switch these sets sit behind is
`dev`, so the checks are those of rule 23: the suites that name the changed files, the four guards and the build. Each
changed assertion is recorded in the change note with its reason (rule 18). The change note lists every changed
player line for the look judge, and the Integrator gets the list of suites each piece touches.

**Done when** every set above is rewritten or named in the change note as not reached, the checks pass on the branch
with current `integration/wasteland` merged in, and the branch is handed to the Integrator.
