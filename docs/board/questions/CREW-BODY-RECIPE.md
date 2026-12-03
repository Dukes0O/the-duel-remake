# CREW-BODY-RECIPE round 2 decisions

- **Arm boundary:** use independent closed arm solids, or split only the weights. Pick independent solids, as Claude specified. Trace the photographed armpit air row by row; continue its trunk edge vertically through touching gloves. Remove one voxel between parts below the armpit. Keep shoulder caps overlapping the trunk.
- **Weights:** classify vertices by their carved part, or infer again from horizontal position. Pick part membership so no trunk vertex below the armpit receives an arm bone. Blend within each limb at its joints.
- **Unseen faces:** project another face onto them, or use the closest photographed colour of the same part. Pick the closest same-part front pixel for the newly exposed inner arm and flank.
- **Deformation check:** near only, or both levels. Pick both, all triangle edges at each clip midpoint. Before rebuilding: 26 existing checks pass, eight new checks fail; maximum 16.2893x (Cinder, near, fire). Full per-pose results are in `.evidence/crew-body-recipe-2/before-check.txt`.
- **Waist measure:** measure the posed triangle intersection at the rig's rest waist height (1.02 m scaled by standing height / 1.83), from leftmost to rightmost crossing, in metres. This is reproducible without a browser.
