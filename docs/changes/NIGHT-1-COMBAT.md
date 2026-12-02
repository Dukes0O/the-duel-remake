# NIGHT-1-COMBAT

- Night 1 uses the race combat roster, armour and weapon contacts on the Scablands floor. East and Wash riders can fight, be wrecked, or fall behind and turn back.
- Speed can bog the car and expose it to the Wash scout. Boneyard scavengers can take a lump each. The note and Cinder name the dangers, and a feud rise gets a caption immediately.
- The two ash banks stay solid. The breakout route and riders use the open lanes. The bridge gives a Cinder warning, one second of visible warning per ash fall, and half the normal crossing ash loss on Easy.
- Scripted talk stops preserve heat. Clinker leaves the last lump. Bridge-specific recovery guidance requires a car below the deck.
- Sounds reuse `arena.tell` for pursuers and the feud warning, `world.ground.river-soft` for bogging, `world.ember.spark` for theft, and the radio click and `world.bridge.ash` at the bridge.
- Added checks for the real ground and weapons, the road dangers, the note, the crossbow cue, and Claude's bridge findings. The former ash-bank burn assertions now check the ruling that the banks stay solid.
- Node 22.23.5 on `7eef4029a` passed all 13 targeted suites, both scenario syntax checks, and the build.
- Everburn Easy with `--job hot-delivery` and `test-run-gas.mjs` also passed on that source.
- The broader sweep passed 45 suites, including full Everburn Easy and Run Gas Medium. P4 audio passed on the final rerun after the sound routing fix.
- Easy wins out of ten were East 10, Wash 9, Boneyard 10, breakout 6, and tip-half 10. Each steady Wash drive at 52, 55, and 58 km/h brought four lumps home with the feud Watching.
- Removed the two idle job cars, Night 1's generic crew callout, and the false burn hint on the bridge.
- For Claude to card with Astra, give the two banks distinct silhouettes and a visible open side from 80 m. The driving hint starts at that distance.
