# HARM-MISSION-FAILED

The short board entry controls current state, ownership, dependencies and locks.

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
