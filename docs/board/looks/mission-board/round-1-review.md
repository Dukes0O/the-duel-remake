# Mission board, round 1

30 November 2026. Builder's review; Claude gives the art verdict. Drawing code: `465a14b1f`.
Sheet: `round-1.jpg`, 387,303 bytes. All pictures are our game; no reference photograph is copied or fetched.

The board now reads as a roadside place for work: two iron posts, a riveted face, a pitched corrugated hood,
a small shaded lamp and worn hazard paint. It stands beside the Tin Town gate road, rather than borrowing the
home news board. Its six slightly bent notes read the catalog, with red danger skulls, nails, twine and bent bolts.
Fresh pins are silver; seen pins are rusty. Three carried scraps sit above the driving mirror without covering it.

What is still weak: the scratched tin looks close to pale paper at this distance, and the sacking weave is subtle.
At the road camera, the silhouette, lamp and light notes read, but individual copy and fresh pins do not. F retains
the full readable briefing. The wind frame shows detachment; a still cannot establish the whole flight. There is
no chase or bonus-pay rule in this card. Builder scores: silhouette 4/5, surfaces 3/5, close readability 4/5, dusk 4/5.

One completed look scenario on Performance, 1440 by 900, in a private memory-only Chrome tab: six captures,
zero warnings or errors. Close eye `(5983.7, 1.697, 88.3)`, target `(5984, 1.697, 84)`, about 4.3 m away;
road eye `(5978, 1.697, 102)`, same target, about 19 m away. Day and dusk use matched cameras; dusk reports 1.00.
The last two frames show the ordinary driving HUD. Pocket cards end above 60 px; the mirror begins at 90 px.
The fixture contains six pinned and three carried catalog notes; it is not a claim that these unlock together.
Rendering through the wind left its record byte-for-byte unchanged. No real player save was read or written.

Earlier attempts found a sandbox Chrome failure, the merged rules' fractional choice-id fault, and a wind wait
shorter than the renderer's minute. The completed run uses a frozen open-roam fixture before rule ticks; see
`docs/board/questions/MISSION-BOARD-LOOK.md`. The rule fault is not fixed or hidden by this art result.
Independent code review found a mirror overlap in the first layout and confirmed the corrected layout and check.
Rebuild: run `node tools/browser-harness.mjs scenario look-mission-board --output-dir .evidence/2026-11-30/mission-board-look`,
then `python tools/art/mission-board-sheet.py --pictures .evidence/2026-11-30/mission-board-look`.
