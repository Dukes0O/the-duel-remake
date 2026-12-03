# NIGHT-1-RISK-TUNE

**Not ready:** East plain wins and Boneyard plain cost/wins still miss the bounds after three passes. The failing assertions stay.
- East keeps pass 2: 30 seconds matching pace, Easy shots within 18 m, hit heat x3 capped at 90; the clean pace stays 65 km/h.
- Boneyard: fixed wreck passage (-8,+8), warning at 40 m, three scavengers, one-second hands, eight heat per grab; measured plain speed 67–86 km/h and no reach.
- Wash: final pass tests 90 heat per Easy bog, far above the suggested 16–18; Medium/Hard stay at 12. One bog at most remains.
- Test first: baseline ran on unchanged game code; the event observer was then corrected to read the new job state. East costs are being rechecked.
- Assertions: noticeable cost and both driver bounds follow item 1; driving-hit safety excludes scripted confiscation, and keeps ten-second history through talks.
- Rule assertions now check three scavengers, half/full-second contact, eight heat each, Easy bog heat, pursuit scope and the 90-heat cap; no bounds loosened.
- Checks: final run and required suites pending. No fingerprints regenerated; Hot Delivery's river bed is unchanged.
- Lines: none added or changed this round. Existing grab/bog cues stay.
- For Claude: three roads and break-out by hand; `night-1-look`, `road-riders`, and affected browser scenarios from the tool search; independent code/number review.
- **Removed:** car-relative early scavenger placement, unused `spawnAhead`, and Easy pursuit matching restarted by the clean timer. Round 1's accepted ash, warnings and weapon checks stay.

| Road/pass | Change | Plain met/cost/wins; mean lumps | Responsive met/cost/wins; mean lumps |
| --- | --- | --- | --- |
| Baseline Boneyard | Round 1 | 10/0/10; 5.0 | 10/0/10; 4.2 |
| Boneyard 1 | Fixed passage, 40 m warning; two, 1.5 s | 10/0/10; 5.0 | 10/0/10; 5.0 |
| Boneyard 2 | Three scavengers | 10/0/10; 5.0 | 10/0/10; 5.0 |
| Boneyard 3 (kept) | 1 s hands, 8 heat on grab | 10/0/10; 5.0 | 10/0/10; 5.0 |
| Baseline East | Round 1; costs awaiting corrected observer | 10/8/9; 3.7 | 10/6/10; 4.9 |
| East 1 | Match 20 s, heat x1.8, cap 90; costs awaiting recheck | 10/9/10; 3.5 | 10/7/10; 3.9 |
| East 2 (kept) | Match 30 s, 18 m shots, heat x3; costs awaiting recheck | 10/10/10; 4.4 | 10/2/10; 4.9 |
| East 3 | Match 60 s; costs awaiting recheck | 10/10/10; 4.4 | 10/2/10; 4.9 |
| Baseline Wash | Bog 12 heat | 10/10/9; 2.1 | 10/0/10; 4.0 |
| Wash 1 | Bog 18 heat | 10/10/9; 2.1 | 10/0/10; 4.0 |
| Wash 2 | Bog 36 heat | 10/10/9; 2.0 | 10/0/10; 4.0 |
| Wash 3 (kept) | Bog 90 heat | 10/10/8; 1.4 | 10/0/10; 4.0 |
