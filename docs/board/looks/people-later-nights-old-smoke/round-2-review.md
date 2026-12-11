# Old Smoke on foot, round 2: review note

Sheet: `round-2.jpg`, the same camera stand as round 1 (`tools/scenarios/people-stand/old-smoke.mjs`), with the game's
picture of him on the furnace's step (`look-furnace-open`, its picture `furnace-open-near`) pasted into the sitting row.

Asked in round 1 (the look judge's verdict, `round-1-verdict.md` on `c/look-verdicts` at 2cf4340f5): on the step his
collar band measured 146 against 33 for the coat below it and read as a white fur collar he does not have; the surface,
not the colour, was to change, and a by-day talk picture was to show that no grey plate appears.

What changed:

- **His collar and shoulder tops**: their colour is unchanged. Every corner between his shoulders and his chin whose face
  looked up is now shaded as if tipped outward, away from his neck, to at most 25 degrees above level (1,111 corners
  near, 172 far; `tip_collar` in `tools/blender/people-old-smoke.py`). His shape does not move.
- **On the step**, measured from the game's picture: the collar band now reads 110 at its brightest against 40 for the
  coat below (the same measure as the look judge's: the brightest twentieth of the band against the coat's middle
  value). It shows as the coat's own brown, lit from above, with no white ring.
- **By day at talk distance**: the collar shows as it did in round 1, the coat's dark brown under his beard, with no
  grey plate.
- Nothing else changed: 6,401 triangles near and 1,713 far, 452,632 bytes.

Not changed, as the look judge's note said:

- Asleep on the stool, his hands come up before his face. That is the game's shared asleep pose
  (`src/world/story-people-view.js`, the arm and forearm bends for sleep), which every sleeper on a stool takes, not
  his body.
- His back from behind is darker than the photograph because of the stand's sun; his side matches.

Verdict: waiting for Argus, the look judge.
