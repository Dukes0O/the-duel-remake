# DIALOGUE-PASS-3

The short board entry controls current state, ownership, dependencies and locks.

The third whole-sentence dialogue pass, for the Lines line, after DIALOGUE-PASS-2 (merged in batch 49 on 10 December
2026). Take each set when the card that holds its files has merged:

- the road storylines (Long Haul with Tally and Sump's rider, the Rolling Roadblock, the Ash Wagon with Hetty's radio),
  after OPEN-T-ROAD-SECOND-DRIVE;
- Show Night and the Bowl (`bowl-lines.js`), after the Show Night challenge cards;
- the arcade cabinets' text, after the Raider Run and arcade batch;
- the radio's trade talk, after RADIO-WANTS;
- the Far Side (`far-lines.js`, the largest set), after FAR-REGION;
- the shared screen text in `src/world/world-hud.js`, after DAY-4-SCREENS and FAR-REGION;
- the mission board's time labels in `src/story/mission-board.js`.

Not in this card: the helicopter's radio (waits for Kyle and Gratian); lines already in the released game (the race
courses' pace notes, the Water Road's notes, the Everburn's lines and chase calls, Rook's "Salt riders" call), which go
in a release card with its checks; recorded lines, whose words must match their sound.

Commit set by set. Checks: each set's suites, each changed pinned line listed for the Director's rule 18 review, the
four guards and the build.

## What counts as a burst, and what does not (the Director, 12 December 2026)

The Far Side's words are already on integration (`src/story/far-lines.js`, copied from section 4 of
`docs/story/the-far-side.md`) and many are short on purpose, so this card needs the line drawn before it starts.

Kyle's standard of 19 November was that Night 2's lines read as staccato bursts, and that every line should be a full
conversational sentence with a clear job. **The fault he named was a whole scene written in fragments, not the fact that
a line is short.** So the test is not length:

- **A short sentence that a person would say is a sentence. Keep it.** "That's mud. Real mud." stays as it is: both are
  sentences, and the shortness is the wonder in them. Joining them would flatten the moment, not mend it.
- **Join anything that is not a sentence and that nobody would say aloud.** A line with no subject, or a phrase a
  person would never speak in that situation, is the fault Kyle named.
- **A written record keeps its own form.** The pilot's "Day 2. Air's gone thin. Sat down for a rest." is a log, and a
  person writing a log in a dying machine writes like that. Keep it clipped, and keep it clearly a written thing. If any
  character speaks those words aloud, they become speech and the rule above applies to them.
- **A voice that is clipped by character stays clipped**, but every one of its lines is still a sentence, and the people
  around that character speak at length, so the shortness reads as the person rather than the writer.
- **Read each scene as a whole.** If every line in it is short, that is the writer's habit and not four different
  people, whatever the individual lines look like. That is the thing to mend.

**Do not edit `src/story/far-lines.js` or `docs/story/the-far-side.md` yet.** The Far Side is being built in a cloud
session on `cloud/FAR-REGION`, claimed since 8 December. Draft the joined lines and hold them until it merges, then
change the page and the code in the same commit, the page first.

