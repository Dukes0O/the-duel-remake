# Dunk asleep in his chair, round 2 (Claude, builder, 9 December 2026)

`round-2.jpg` is made by `tools/art/ratchet-walks-sheet.py --card ratchet-walks-outlines --round 2` from the
`look-ratchet-walks` scenario, run in a memory-only browser at Performance and 1280 x 720 in an open roam under the
wall, on the card's branch at d8791ea9f. Its four tiles share one stand (the player at (53, 34), 5.1 m from Dunk and out
of frame, because a sleeper is drawn only within 6 m of the player) and one camera: Dunk by day, at dusk and in the
dark, and a closer view of the dark from the doorway's side. The scenario also reads from the game what is drawn of him,
and the sheet prints it under each tile.

**What the director asked for, and what the pictures show.**

- He sleeps slumped in his chair, not lying on the ground. In the dark tiles he sits in the chair with his head dropped,
  his hat tipped over his face and his arms hanging loose, the same pose the game already draws for Old Smoke asleep on
  his stool. The report says so: `action sleep`, `seat stool`, where the day and dusk tiles say `action sit`.
- The chair and Dunk are together at his post, (55, 38.7), in all three parts of day. The chair does not move at dusk or
  dawn any more, so the dark tile shows the chair where the day tile does.
- Both are clear of the armoury door's open leaf. The leaf is a drawn plane at x 55.05, z 39.55 to 41.05, hinged by the
  doorway's east jamb with its handle at the free edge (z 39.55). It does not move in the game; swung shut it sweeps the
  quarter circle of 1.5 m about (55.05, 41.05), and its nearest point to Dunk is the free edge. Measured on the drawn
  body (a scratch script that poses the real figure asleep on the stool and reads every skinned vertex): 0.45 m in front
  of the post's middle, 0.46 m to each side, so his knees reach z 39.15, 0.40 m short of the free edge; the chair's
  front edge is at z 38.91, 0.64 m short. In the close tile the leaf stands behind his shoulder with clear air between
  it and his knees. At the old post (55, 39) his knees were 0.10 m from the edge.
- The chair's solid outline stands where the chair is drawn. `test-under-the-wall` now checks, at every part of day,
  that the drawn chair, the walking outline (the one `dunk-chair` outline; `dunk-chair/dark` is gone) and the car's box
  stand round the same middle, that the outline lies inside the car's box, that the car's box is sent once with the
  lamp's and never again at dusk or dawn, and that the chair's front edge stays half a metre short of the leaf.

**Verdict.** The dark tile no longer reads as knocked out: he reads as a man asleep on his watch. Accepted as the
builder's look. Camera and wide tiles keep Dunk small; the close tile is the one to judge the pose by. A hand look at
the real game stays with Kyle on `CLAUDE-HAND-DRIVES`. The world signatures do not move.

## Director's verdict (Claude, 9 December 2026)

Director, 9 December 2026: passes. Dunk now sleeps slumped in his chair at his post, head dropped and arms loose, with the chair and Dunk in the same place by day, at dusk and in the dark, and both clear of the armoury door (4/5). The card closes; the hand walk through the gate's gap stays in What is left.
