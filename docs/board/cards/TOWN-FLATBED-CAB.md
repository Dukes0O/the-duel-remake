# TOWN-FLATBED-CAB

The short board entry controls current state, ownership, dependencies and locks.

Found by the builder of the ember hauler (ASH-VEHICLES, 6 December 2026): the script that carves the town's trucks, `tools/blender/town-trucks-1.py`, masks out the top rows of the flatbed's side photograph (`mask[:230,:]=False`), so the flatbed in `public/assets/models/wasteland/trucks-1.glb` (node `supply-truck`) may have no cab above about 1.73 m. The photograph it is carved from shows a full cab with a roof and windows. The hauler does not need it (its open cab is drawn in code), but the town's own flatbed does.

First measure: look at the flatbed in the running game, beside and above, and read the mesh's height at the cab. If the cab is cut, carve it again with the roof kept, and check the town jobs that use the flatbed. Done when the flatbed's cab matches its photograph, or the measurement shows it was never cut.
