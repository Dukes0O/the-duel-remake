# CAPTION-BACKING

## 11 December 2026: one soft dark band behind the bare captions

The look judge measured the raid's call ("Rats are on the road from the west, so get up the tower!") at 1.7 to 1 over pale
cloud (RAID-AND-RACE-SIGNALS round 1). Every bare caption in the game is drawn the same way: cream letters with a faint
dark shadow, straight over the picture.

### Which captions take the band

All the game's captions were looked at before choosing:

- **Bare, over the open picture: `#race-callout`** (`src/screen-hud.js`). It carries the story's lines in a job, race
  calls, crash calls, warnings and urgent calls, with the small line above them. These take the band.
- **Already on their own plate, left as they are**: the riders' call and the bridge line (`src/world/world-hud.css`, at
  .9 or more), the caption over the open big map, the story's strip at the top of the screen (`#story-caption`, .86), the
  spoken lines (`.combat-fight-subtitle`), the world prompts and the home ground's prompt (.86), the convoy prompt, the
  Lab and lesson captions, and the story talk's speech plates. Each already reads at 4.5 to 1 or better on its plate
  (the riders' call is checked in `tools/test-day-4.mjs`).
- **Arcade words, left as they are**: the arcade games draw their words on their own canvas, each letter outlined by a
  hard dark ring at .85 strength (Junk Giant and Raider Run) or on the night-black field (Hold the Wall). The ring is the
  letters' own backing: the cream reads at about 11 to 1 against it over any sky. The arcade games may not load the
  game's style sheets (`docs/ARCADE.md`), and a soft band would change the old-machine look the look judge passed.

### The band

`src/caption-backing.css` is the one shared style, loaded after `style.css`, with three values in `:root`: the ink (the
game's warm dark, 25 22 17), the strength (.76; the crash call's orange takes .84) and the feather (.18 of a letter's
height). Behind each line with words lies a band of that ink, blurred at every edge, with the words at least two feathers
inside its edge, where it is full. An equal margin takes back the band's room, so the words stand exactly where they stood
and wrap exactly as they wrapped. An empty line (the small line in a job) takes no band.

How dark: the band blends with the picture, so over pure white each colour comes to 255 - 230 x strength. At .76 the cream
reads at about 6.3 to 1 over white, and at .84 the crash call's orange about 5.2 to 1. Nothing in a picture is brighter
than white.

### The sheet

`docs/board/looks/caption-backing/round-1.jpg`, made by `node tools/caption-backing-sheet.mjs` (it takes its own browser
turn). The game's own caption is drawn by the game's own style sheets, without the band and with it, over pieces of five real
game pictures from earlier look sheets. The contrast is measured from the pixels behind the letters' lines, with the
letters taken away. "Usual" is the value that 95 in 100 pixels beat; "worst" is the worst pixel.

| Background | Before, usual / worst | After, usual / worst |
| --- | --- | --- |
| Pale cloud (the raid on the tin fence) | 1.8 / 1.5 | 8.9 / 8.2 |
| A lit forge (Old Smoke's furnace door glowing; the crash call, orange) | 1.1 / 1.0 | 5.5 / 5.3 |
| Salt (the Salt Mile) | 2.1 / 2.0 | 9.2 / 9.0 |
| Fire (a flamethrower at full burst) | 1.1 / 1.0 | 7.6 / 6.4 |
| Dark night (Tin Town's gate), the control | 14.5 / 9.0 | 14.2 / 13.0 |

The first round had a sharper edge with a box shadow and looked like a box; the second, blurred, fell to 4.4 to 1 at the
forge because the band thinned near the top of the line. The third gives the words two feathers of room and passes
everywhere.

### Checks

- `tools/test-caption-backing.mjs` (new): the band reads at 4.5 to 1 or better over white for the cream, the small line
  and the crash orange; the ink is a warm dark and lets some picture through; the band is blurred and the words lie two
  feathers inside it; the words do not move; the plated captions keep their plates; the file loads after `style.css`.

### The look judge's verdict

Round 1 passes and merges with no round 2 (`c/look-verdicts` 54bd20514): legible on the hard backgrounds 5, a soft band
and not a box 4, keeps the game's look 4, the words stay where they were 5, the dark night control 5. The judge agrees
with every caption left alone, the arcade words included. Not held: the small line above a call has its own strip with a
firmer top edge, a stepped shape at the forge; if the band is touched again, the small line should share the main band's
soft edge. The review note is `docs/board/looks/caption-backing/round-1-review.md`.
