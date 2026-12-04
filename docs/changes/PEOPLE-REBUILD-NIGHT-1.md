# PEOPLE-REBUILD-NIGHT-1

- Auntie Solder, Dot Mulligan and Clinker each have one head carved from photographs and one rigged body across their story and open-world appearances. Static Tin Town loads Auntie with the story switches off. The forge uses `story-everburn` and the diner outpost uses `wasteland-town`. Five borrowers keep their old folk figures. No sound event was added.
- **Auntie** took 4 game-camera rounds, about 8 minutes. Lowered her arms, reduced the file and smoothed her carved cheeks. 405,208 bytes, 7,590 triangles, 606/606 mm arm travel. Her jaw reads blunt in profile and the bright side of her face loses detail.
- **Dot** took 4 rounds, about 10 minutes. Added separate scarf ties, tightened the shirt hem and fitted trousers from the exposed rear and side. 395,940 bytes, 7,694 triangles, 606/606 mm. Her hips look slightly square in profile and the apron is bright in sun.
- **Clinker** took 4 rounds, about 9 minutes. Closed the front panel, weighted the lower rows to the shins, replaced the photographed opening with cloth and varied the resting finger curl. 356,620 bytes, 6,495 triangles, 694/685 mm. The seated hem flares and his full-length photographs leave a soft face.
- Each has one draw, a maximum arm seam stretch of 1.0000× and 0 cm² of measured backdrop. The seven trial bodies passed before the move. Walker 1’s posed roll spans 332 mm across her back and meets the coat by 8 mm.
- Four stand-in rows failed the original cast assertion at `bd85ce9e7` and zero remain at `a19649da5`. Updated assertions cover nine loaded art sources, the dedicated forge and town copies, one drawn body and a separately weighted neck. The source registry now verifies that the story generator loads the head helper.
- The lane started on `a19649da5` and passed 149/152 suites, including core, race/combat replays and 65 world-composition checks. On final source `bf65868ce`, Blender registry (464), scene wear and forge fixtures, browser-scenario syntax and field battle (4,954) passed. Ember lines, Everburn line audit, story talk and world-job mode passed. The river-foot timing passed alone at 0.0714 ms (0.1642 ms in the lane, limit 0.1500 ms). `npm run build` passed. Replay fingerprints stayed unchanged.
- The `night-1-look` memory-only browser passed on Performance and High, port 43420, 38 pictures, zero warnings or errors. Dot cleared her plate by 15.96/16.46 px. From the bridge talk bearing the hem and both boots were visible, with no sand-coloured plate.
- **Removed** the separate Night 1 Clinker, his old trial, the oven builder’s figure code, four stand-in rows and the `night-1/clinker arm` exception. The borrower figures stay until PEOPLE-REBUILD-BORROWERS.

## For Claude to review

Judge `auntie.jpg`, `dot.jpg` and `clinker.jpg` in `docs/board/looks/people-trial/` and the bridge pose in `.evidence/2026-12-04/PEOPLE-REBUILD-NIGHT-1/bridge-full-body/`. Review the cast, neck, draw and source-count assertions.

## For Claude to run

Drive the merged Tin Town, forge, diner and bridge once. The controls merge followed this lane’s base. The Director verified a clean tree combination with `fb40a852b`.
