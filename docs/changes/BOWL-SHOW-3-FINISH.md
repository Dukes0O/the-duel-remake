# BOWL-SHOW-3-FINISH

Status: ready to merge

The look judge's last faults on Show Night's insane mode (round 4 verdict), drawn in code, on `lane/BOWL-SHOW-3-FINISH` cut from `lane/BOWL-SHOW-3-ROUND-4`. Everything stays behind `bowl-insane`; rules, clock and saves are untouched.

## What changed

- **The sign** (`bowl-stadium.js`): the picture stood at the same depth as the sign's metal frame, so a burst's light on the frame broke the lettering into stripes; the picture now stands 0.04 m in front. It is also drawn after the fireworks and tinted towards a burst's colour (at most 40%, never brighter), so the lettering stays readable.
- **Green bursts** (`bowl-fireworks.js`): green shells are 1.7 times bigger, 12 m nearer, and burst 5 degrees higher.
- **Launch flame** (`bowl-missile-view.js`): two soft cones whose edges wobble along their length and fade at the sides and the tip, in place of two flat cones.
- **Trail head** (`bowl-ribbon.js`): the newest seven pieces of a ribbon thin to nothing.
- Scene: none changed.

## Checks

`test-bowl-fireworks`, `test-bowl-ribbon`, `test-bowl-missile`, `test-bowl-weapons-view`, the scenes `bowl-insane-look` and `bowl-fireworks`, and the checks listed below.

## Left

Frame time with eight trucks and a burst, on Performance with the HDMI Dell alone: not measured, because the scene cannot stage eight trucks and the display cannot be switched from a session. A person at the laptop runs a Bowl night with the show up and reads the delivered p95 (rule 8). No particle counts were cut.
