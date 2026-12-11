# CAPTION-BACKING

The short board entry controls current state, ownership, dependencies and locks.

From the look judge's verdict on RAID-AND-RACE-SIGNALS (11 December 2026, `c/look-verdicts` 2b025077b): every caption in
the game is the same cream text with a dark edge, and over pale cloud (the Home Ground raid's call) it reads at about
1.7 to 1. A pre-teen must be able to read every line at a glance, on every sky.

Give captions a soft dark backing (a feathered band or panel, not a hard box) so the text reads at 4.5 to 1 or better
over the palest sky and the brightest fire in the game, while keeping the cream text and the game's look. One shared
style in the caption layer, so every caption changes at once: story talk, prompts, urgent calls, arcade text.

Show the look judge a sheet of before and after over the five hardest backgrounds (pale cloud, a lit forge, snow or salt,
fire, and a dark night as a control), with measured contrast. Checks: every suite that reads caption styles or the hud
layout, the story scenes, the four guards and the build.

## Built (11 December 2026, lane/CAPTION-BACKING)

`src/caption-backing.css`: one soft dark band behind each line of the bare caption (`#race-callout`); plated captions and
the arcade words are left as they are, with the reasons in `docs/changes/CAPTION-BACKING.md`. Sheet
`docs/board/looks/caption-backing/round-1.jpg` (`tools/caption-backing-sheet.mjs`): the worst pixel reads at 5.3 to 1 or
better on all five backgrounds (pale cloud 1.5 before, 8.2 after). The look judge passed it with no round 2
(`c/look-verdicts` 54bd20514). Check: `tools/test-caption-backing.mjs`.
