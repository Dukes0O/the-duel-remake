# NIGHT-1-RISK-TUNE

Round 3 assertion decision (Claude, 4 December, d3c0d8f91): keep the six-drive red-fire floor and measure the price of the danger as at least half a lump between the matched drivers. The former eight-drive ceiling forced whole-pot losses against the design.

**Not ready:** East plain wins/response cost and Boneyard plain cost/wins still miss the bounds after three passes. The failing assertions stay.
- East keeps pass 2: 30 seconds matching pace, Easy shots within 18 m, hit heat x3 capped at 90; the clean pace stays 65 km/h.
- Boneyard: fixed wreck passage (-8,+8), warning at 40 m, three scavengers, one-second hands, eight heat per grab; measured plain speed 67–86 km/h and no reach.
- Wash: 90 heat per Easy bog gives 8 plain wins, 1.4 lumps, versus 10 response wins, 4.0 lumps; far above the suggested 16–18. Medium/Hard stay at 12; one bog at most remains.
- Test first: baseline ran on unchanged game code; corrected post-step observation was verified on round 1 and the frozen East passes. Response ash hits cost six final East drives; pursuit costs two of those.
- Assertions: noticeable cost and both driver bounds follow item 1; driving-hit safety excludes scripted confiscation, and keeps ten-second history through talks.
- Rule assertions now check three scavengers, half/full-second contact, eight heat each, Easy bog heat, pursuit scope and the 90-heat cap; no bounds loosened.
- Checks on game code `ce172376e` plus fixture `4bc1a64ac`, Node 22.14: 34 related suites, four guards, Hot Delivery Easy (10/10), build, board and repo hygiene pass. Full Easy fails only the four bounds above; safety, break-out (6/10) and steady Wash pass. No fingerprints regenerated.
- Lines: none added or changed this round. Existing grab/bog cues stay.
- For Claude: three roads and break-out by hand; browsers `night-1-look`, `road-riders`, `everburn-job1`, `look-mission-board`, `raider-flight`, `story-night-2`, `story-talk-look`; independent code/number review.
- **Removed:** car-relative early scavenger placement, unused `spawnAhead`, and Easy pursuit matching restarted by the clean timer. Round 1's accepted ash, warnings and weapon checks stay.

| Road/pass | Change | Plain met/cost/wins; mean lumps | Responsive met/cost/wins; mean lumps |
| --- | --- | --- | --- |
| Baseline Boneyard | Round 1 | 10/0/10; 5.0 | 10/0/10; 4.2 |
| Boneyard 1 | Fixed passage, 40 m warning; two, 1.5 s | 10/0/10; 5.0 | 10/0/10; 5.0 |
| Boneyard 2 | Three scavengers | 10/0/10; 5.0 | 10/0/10; 5.0 |
| Boneyard 3 (kept) | 1 s hands, 8 heat on grab | 10/0/10; 5.0 | 10/0/10; 5.0 |
| Baseline East | Round 1; corrected cost observer | 10/10/9; 3.7 | 10/8/10; 4.9 |
| East 1 | Match 20 s, heat x1.8, cap 90 | 10/10/10; 3.5 | 10/8/10; 3.9 |
| East 2 (kept) | Match 30 s, 18 m shots, heat x3 | 10/10/10; 4.4 | 10/6/10; 4.9 |
| East 3 | Match 60 s | 10/10/10; 4.4 | 10/6/10; 4.9 |
| Baseline Wash | Bog 12 heat | 10/10/9; 2.1 | 10/0/10; 4.0 |
| Wash 1 | Bog 18 heat | 10/10/9; 2.1 | 10/0/10; 4.0 |
| Wash 2 | Bog 36 heat | 10/10/9; 2.0 | 10/0/10; 4.0 |
| Wash 3 (kept) | Bog 90 heat | 10/10/8; 1.4 | 10/0/10; 4.0 |
