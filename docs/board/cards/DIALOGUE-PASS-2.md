# DIALOGUE-PASS-2

The short board entry controls current state, ownership, dependencies and locks.

The second whole-sentence pass over dialogue a player reads or hears, by the Lines line, from 10 December 2026, to Kyle's
standard (every line a full conversational sentence with a clear job). Sets already passed (Night 2, the nine open-land
storylines of 26 November, Home Ground's main talk, Five Cold Nights) are left alone.

Order: (1) the Iron Mule, `src/story/iron-lines.js`; (2) Under the Wall, the four wall-town content files; (3) Home
Ground's smaller files (collection, deeds, filter, mule jobs, Vane, the second mule); (4) the open-land storylines
written after the first review (Burned Camp, Dog Came Back, Night Mail, Salt Mile, The Beacon, The Hangar, Whose Tools,
the routine offers).

Left out: sets whose files a building card holds (the road storylines, Show Night and the Bowl, the arcade cabinets,
the radio's trade talk, the Far Side), the helicopter's radio (waits for Kyle and Gratian), the ended town screen's
lines, the Water Road's notes, recorded lines (the Deep's phone and the fight voices) and the Everburn's lines.

Commit set by set so each finished set can merge. Checks: each set's story suites and any pinned-line assertions (each
changed pinned line is a rule 18 item for the Director), the four guards and the build.

**Added by the builder's survey (10 December 2026).** Night 2's road and town captions, in
`src/world/jobs/bellows-rule.js` and `src/world/jobs/brand-rule.js`, were not in the Night 2 lines review and held
clipped lines, so they are in this pass. The storylines of (4) were read and already meet the standard; the one change
there is the learner's last passenger line in `src/story/scenes/routine-offer.js`, which said "They have" of one person.
