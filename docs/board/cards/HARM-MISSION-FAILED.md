# HARM-MISSION-FAILED

The short board entry controls current state, ownership, dependencies and locks.

**09:53, 5 December 2026 (Claude): `HARM-PEOPLE-RULE` merged behind its switch `people-harm`, so this card is next for
the same laptop session.** The independent save review found no blocking fault. It left three things, to be done in
this card's first hand-over and before the switch is ever turned on:
1. **A dead resident the story needs.** A resident who is not a main character and is killed is dropped from the
   cast. List every story step, storyline beat and job that names such a person, and for each either mark the
   person a main character on the cast list or say what the step does without that person. Test one of each.
2. **The radio warning may never stop.** `world.harm.warning.radio` copies `heli.radio.hiss`, which loops
   (`src/heli/heli-audio.js` line 71), and `tools/test-p4-audio.mjs` pins the copied row. Give the warning a cue that
   ends, and pin that it does not loop.
3. **One bad row refuses the whole open record.** When a single row of `peopleHarm` is unreadable,
   `readablePeopleHarm` is false and `open-save.js` (lines 42 to 53) refuses the player's whole open record. Refuse
   the harm part alone, keep the rest, and test it with a bad row beside a good open record.

**Answers to the questions of `HARM-PEOPLE-RULE`, all accepted as built, for Claude's hand play to judge:** 100
health for a resident and 120 for a main character; 40 for a rocket or bomb blast and 20 for a bolt or a brand
swing; injuries kept in the optional open record until a save point or a bank; a bandaged main character keeps
every appointment and a free resident walks to the nearest tended fire and is well by dawn; Auntie Solder warns
aloud within 15 m and Cinder by radio beyond. A bop takes its own figure from `WEAPON-BOP-GUN` round 3.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: the screen has to be seen, and it shares screen files.
**Order:** after `HARM-PEOPLE-RULE`. It opens `HARM-PLAY`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 4, "Mission failed". Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: "it kind of just goes dark red ... fades out gray ... and says, you have failed your mission.
And then you can restart. And there's no memory that's kept of what you've done".

When a main character is killed the screen goes dark red, fades to grey and reads "You have failed your mission."
One choice starts again from the last save. Nothing done since that save is kept, no character remembers it, and a
warning earned since that save is lost with the rest. Until SAVE-POINTS-RETURN has merged, the last save is the
state the outing began with. The screen belongs with `src/screen-results.js`. Name its cue.

**Checks:** `test-story-people`, `test-open-state`, `test-browser-scenarios`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** a browser scenario of the screen; listen to its cue.
