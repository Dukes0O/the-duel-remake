# Home Ground tin: builder's review, 28 November 2026

The second pass reads as continuous weathered sheet metal at 3 m and 20 m in daylight and dusk. Claude's visual verdict remains due. The single sheet replaces the first pass at the card's requested filename; it is 329,624 bytes.

- The first pass was too pale, with strong regular highlights and a solid brown foot. The second softens the normal-map ridges, darkens the zinc and breaks up the edge corrosion. Nail heads, rust collars and downward runs now show at close range. The sheets overlap by one 76 mm ridge; shallow dents and lifted corners keep the sheet from being perfectly flat.
- The coop, shed, hut and timber-braced panels keep their shape and use the same material. The actual loaded tower is shown in two views. Its imported `town/safety.glb` skin uses another material, outside these two owned drawing files; it still differs from the new tin. Claude should decide whether to slice a tower-skin follow-up.
- Builder scores out of five: resemblance 4, readability 4, grounding 4, scene consistency 4. Draw/triangle budgets pass. No frame score or frame check for this hidden art round.
- Remaining differences: ridges still repeat evenly; rust lacks physical flakes; dents and the lifted corner are subtle at 20 m; the scene's warm light differs from the daylight photo; the imported tower has a different sheet finish. These are limits for Claude to judge, not a release verdict.

## References and capture

- Daylight: the [reclaimed timber and corrugated-iron gate photograph](https://images.squarespace-cdn.com/content/v1/571aad35c2ea511fcc00e43b/1461485111635-AU8P8QG56M4WX2Z80LQL/Reclaimed%2BCorrugated%2BMetal%2BFence%2BGate.jpg?format=750w), also used on the level-2 sheet.
- Evening: National Geographic's [The Border](https://www.natgeotv.com/za/shows/natgeo/the-border), [photograph](https://sire-media-natgeo.techops.disn.io/generic/serie-main/2542.1024x576.jpg). This is a different fence, with horizontal corrugations, used only to compare dull metal in evening light. It is not a claimed dusk photograph of the daylight gate. Neither photograph is a game texture.
- The existing browser harness ran a temporary copy of `look-home-level-2` on private port 48816 with memory-only saves. Eleven final captures passed, without browser issues or warnings. It used headless Chrome, not a hand drive or visible-window test.
- Reproduce by placing three panels at cells (4,3), (5,3) and (6,3), the last braced; finished tower (13,8), coop (2,13), shed (8,13), hut (13,13). Aim at `groundPoint(5.5,3)` from offsets (-1.2,2.75) and (-8,sqrt(336)), at eye heights 1.5/1.6 m. Capture with settled evening values 0 and 1, then the buildings and a low oblique dusk view. Capture the game's renderer unchanged; labels stay outside the images.
- Independent code review found coop laps/corners and an unrelated text-encoding slip; both were fixed and confirmed. No remaining code defect was reported. No test assertion or replay/world fingerprint was loosened.
