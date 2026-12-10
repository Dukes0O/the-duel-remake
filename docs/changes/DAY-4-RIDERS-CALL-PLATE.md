# DAY-4-RIDERS-CALL-PLATE

Status: ready to merge

The look judge scored the riders' call 3 out of 5 (`docs/board/looks/day-4-arrival-gate/round-2-verdict.md`): pale gold on the pale
sky, about 2.1 to 1, weaker on salt. Day 4 stays behind `story-day-4`; nothing is saved differently.

## What changed

- The call stands on a dark plate: near-black (`#191914`, 95 percent opaque) with the small orange left edge Night 1's bridge line
  uses, letters in the same pale gold, one line, 26 px at most. Letters on the plate are about 13 to 1.
- The plate is an option the caller passes with the caption, as the Director asked, not a match on its words: the call is raised with
  `_storyCallout(text, 6, true, false, {plate: true})` (`src/arena/modes/world-job.js`), the caption queue keeps the option on the line
  (`plate`, read by `captions.plated()` in `src/story/caption-queue.js`), and the hud (`src/screen-hud.js`) marks the caption
  `rider-call` while a plated line is on screen. `src/world/world-hud.css` styles that class. A reworded line keeps its plate; no
  other caption changes.

## Checks

`tools/test-day-4.mjs` is 36 tests: one holds that a caption is plated by the option and not by its words; another reads the plate and the letters out of the style sheet and holds 4.5 to 1 and a nearly
opaque plate. Pictures: `docs/board/looks/day-4-riders-call-plate/round-1.jpg` over the dusk ridge and over the white salt (the brightest
ground on the road), before and after. The lane tier, the four guards and the build are listed below.

Lane tier since the card's base with `test-day-4` and `test-review-evidence` added: 60 suites, 59 passed; the one failure is
`test-full-check` (needs `pwsh`, missing in the cloud container). The four guards (`core`, `test-replays`, `test-combat-replays`,
`test-world-composition`) and `npm run build` pass with current `integration/wasteland` merged in. Left to the night:
`test-convoy-tanker-art` (picked by the style sheet).

## The ember that read 29 before the surround and 73 after the breakout

Meant, not a fault. The pot holds two lumps, and the ember bar shows only the lump that is burning (`src/world/jobs/night-1-rule.js`, the
pot rule: when its heat reaches zero the lump is spent and the next is lit at a full 100, `pot.lumps--` then `heat += EMBER_RULE.start`).
A bar at 29 is the first lump nearly out; the surround and the breakout take it the rest of the way (the rams before the box, and
any during the run, cost heat, and the pot cools on its own), the second lump is lit at 100 and cools to 73 by the end. So the 73
is the second lump, and the two dots over the bar fall from two to one. My own drives showed the same thing (a bar at 14, then 0,
then 100 with one lump left). It is the rule the ships step is judged by: delivery counts only if both lumps are alight, so a surround
that costs a lump costs the delivery, as the story's choice intends. If the line wants the bar to say so, that is a card of its own
(a word on screen when a lump goes out).
