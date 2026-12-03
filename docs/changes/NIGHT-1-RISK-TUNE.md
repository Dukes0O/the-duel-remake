# NIGHT-1-RISK-TUNE

Round 2 baseline (game code unchanged): plain East 10/8/9, 3.7; Wash 10/10/9, 2.1; Boneyard 10/0/10, 5.0 (met/cost/wins, mean lumps).
Responsive East 10/6/10, 4.9; Wash 10/0/10, 4.0; Boneyard 10/0/10, 4.2. The new bounds fail East plain wins and responsive cost, Wash plain wins, Boneyard plain cost and wins.

- East riders emerge ahead and can be shaken after a clean 20-second run. Night 1 ash has short patches and a 1.5-second warning.
- Boneyard scavengers run at 22 km/h and take at most one lump apiece after 1.5 seconds of contact.
- The Wash warns before the sand. Bogging slows the car over a second, costs 12 heat once, and re-arms after leaving on Easy.
- The grab uses `world.ember.spark` and the bog uses `world.ground.river-soft`.
- Easy, ten drives each (met / cost / red-fire wins, mean lumps): East 10 / 10 / 9, 3.7. Wash 10 / 10 / 9, 2.1. Boneyard 10 / 0 / 10, 5.0. Break-out 6 wins, 3.7.
- On `11c40c456`, the four guards, Night 1, road riders, Hot Delivery Easy and build passed. Easy road risk failed the cost and win bands. The full check list is in the PR.
- Changed assertions cover the new warning, chase, bog and grab timing. Added four weapon hits, Medium ash losses, floor-to-HUD recovery, and trip acceptance. Existing bounds and fingerprints kept.
- Claude's answer in `b1deeb2c3` confirms the literal bounds and cumulative road losses. Browser, hand drive, and cue review are for the laptop.
- **Removed** The resolved branch question. Integration had already replaced the named burned-fence assertion in `497eb2a7c`.
