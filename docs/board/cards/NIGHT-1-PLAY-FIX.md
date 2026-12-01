# NIGHT-1-PLAY-FIX

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: rules and screens). From Kyle's first play of Night 1, 1 December 2026 (`docs/board/decisions.md`,
"Kyle played Night 1"). Behind `story-choices` (rule 23). The words themselves are being rewritten in a separate prose
review by Claude: build the screens and rules so they show whatever words the story files hold, and change no line of
dialogue here.

1. **The board's note shows labelled facts:** each note shows its description as prose (the note's `text`), then its
   facts as labelled fields, one per line: "Where:", "Mission time:", "Danger:" (the skulls drawn as icons that render
   on every font, not as characters that come out garbled), "What it changes:". No bare fragment lines. The data stays
   in `src/story/mission-board.js`; add the fields it lacks.
2. **Choices that say what they are:** the talk shows the questions under a heading ("Ask Cinder") and the decisions
   under another ("Choose your road"), with a line under each decision saying what it means in play. A question is
   asked and answered; a decision starts the drive. Keep the numbers and the shapes.
3. **The road you drive is the road you took:** the road chosen at the gate is his plan and sets the markers. If he
   leaves it for another road, the game notices once he is clearly on the other road, Cinder says so on the radio in
   one plain sentence, and the markers, Dot, the bridge and the night's marks follow the road he is actually on. No
   dead end, no failure for changing his mind.
4. **People are solid:** a car cannot drive through a standing person. Story people and Tin Town's people either step
   aside from a car coming at walking pace or stop it as a solid would. Never knock down or harm a story person.
5. **The walk to the hearth:** when the drive ends at Tin Town's gate, the screen says plainly, in large text, "Stop
   and hold F to get out. Carry the pot to the hearth." with an arrow to the hearth; driving on past the gate shows the
   same prompt and does not lose the pot. The hearth step also accepts arriving from any side.

The renderer, HUD and menus never change race state. Never weaken a test; a changed assertion goes in the change note
with its reason. Name a sound cue for anything added.

**Checks:** grow `tools/test-night-1.mjs` and `tools/test-mission-board.mjs` with each rule proved without driving (the
note's fields, the headings, the switch of road and its radio line, solid people, the prompt at the gate);
`test-night-1-easy`; `test-story-talk`; the rule 23 small set; the build; the `night-1-look` and `look-mission-board`
scenarios once, memory-only.

## Browser assertions for Claude to review

- `story-night-2`: still requires exactly seven full-size, unclipped choice buttons. Count and inspect buttons rather than the new headings.
- `story-talk-look`: keep every choice button's font and clipping checks; headings are separate content. Thought checks are unchanged.
- No count, font threshold, clipping tolerance, replay fingerprint or world signature was loosened or regenerated.

## Claude answers
