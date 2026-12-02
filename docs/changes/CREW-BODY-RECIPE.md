# CREW-BODY-RECIPE

The released crew, drivers and story people share one photographed hull per fighter, with a continuous head and neck, side/back boot projections, seeded arm/leg openings, the existing skins and twelve clips. Vesper inherits repaired Odessa. Shared Scablands folk retain Clinker's fitted costume.
All nine crew comparisons against `448502be7` use one draw per LOD and fewer vertices, 2,739–2,873 near and 1,380–1,464 far. Story IDs, state, saves, flags and replay data are unchanged.

- **Removed** the story-only Cinder, Jax and folk GLBs, their generator, path-plan entries and obsolete Night 2 route. Cinder/Jax now load crew exports. The folk load the shared Scablands model.
- **Assertions** Crew checks require one draw, both shins separated at 45 cm and each fighter's former vertex budget. Vesper's pins follow its new donor and recipe. Its measured near mesh dropped from 4,876 to 4,200 triangles. Story body assertions stand. First-person QA now unlinks its test junction portably.
- **Checks** Node 22.23.5, `ac4d5e652`, lane and build; 84/86 initially. Vesper passed after the donor-count update at `57a610b9e` (21/21). Laptop-only full-check needs PowerShell. Blender placement 452/452. Core 804, replays 306, combat 12 and world 65 passed with unchanged fingerprints.
- **Named suites** Story people, crew fighters, Everburn job 1, first-person gear/polish, pit lane, repo hygiene rules, Rook P2 review, runtime art sources and Vesper passed. Rook P2 candidate 25/31. Six Blender render checks require OpenImageDenoise on the laptop.
- **Follow-up** At `5268a2fb4`, crew checks passed 26/26, first-person polish 24/24. Tested the sheet compositor with 36 temporary inputs under the 500 KB cap.
- **For Claude to run** Rebuild the eight crew and their Vesper/folk dependents. Collect matched talk/arena captures of all nine against `448502be7`, then run `python tools/art/crew-body-sheet.py <evidence-folder>`. Review `docs/board/looks/crew/body-round-1.jpg` and record the release verdict in its review note. Real comparison and game inspection are pending.
- **Handoff** Base `448502be7`, first claim `591e3359f`. Refreshed to `7994d1f25` after the Night 1 hand drive and regenerated the status page. STORY-PEOPLE-OUTFITS stays queued until the laptop merges this PR and releases the shared lock.
