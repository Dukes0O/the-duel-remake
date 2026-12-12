# CAPTION-BACKING, round 1 (11 December 2026)

Sheet: `round-1.jpg`, made by `node tools/caption-backing-sheet.mjs` (Chrome without a window, its own browser turn, no
save read or written). The game's own caption, drawn by the game's own style sheets at the letters' true size, without
the band and with it, over pieces of five real game pictures from earlier look sheets (enlarged).

- Change: one soft dark band behind each line of the bare caption (`src/caption-backing.css`): the game's warm dark at
  .76 strength (.84 behind the orange crash call), blurred at every edge, the words two blur widths inside it. The words
  stand and wrap exactly where they did.
- Contrast, measured from the pixels behind the letters' lines with the letters taken away ("usual" is the value 95 in
  100 pixels beat, "worst" the worst pixel), before and then after:

| Background | Before, usual / worst | After, usual / worst |
| --- | --- | --- |
| Pale cloud (the raid on the tin fence) | 1.8 / 1.5 | 8.9 / 8.2 |
| A lit forge (Old Smoke's furnace door; the crash call, orange) | 1.1 / 1.0 | 5.5 / 5.3 |
| Salt (the Salt Mile) | 2.1 / 2.0 | 9.2 / 9.0 |
| Fire (a flamethrower at full burst) | 1.1 / 1.0 | 7.6 / 6.4 |
| Dark night (Tin Town's gate), the control | 14.5 / 9.0 | 14.2 / 13.0 |

Verdict (the look judge, `c/look-verdicts` 54bd20514, `round-1-verdict.md`): **passes and merges, no round 2.** Legible
on the hard backgrounds 5, a soft band and not a box 4, keeps the game's look 4, the words stay where they were 5, the
dark night control 5. The judge agrees with every caption left alone, the arcade words included.

Not held: the small line above a call has its own strip with a firmer top edge, so the forge picture shows a stepped
shape. If the band is touched again, the small line should share the main band's soft edge.
