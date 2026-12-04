# WEAPON-ROCKETS-RARE

Before this card, outings, story jobs, Home Ground and on-foot arenas start with three rockets. Entering the car refills the belt (also legacy crew gear where enabled). Roadside salvage gives one rocket, and the Bellows defence at Hollis's well issues a scripted refill. Ratchet's armoury crates are cargo. Town shops and the Home Ground tower have no separate launcher refill.

With `belt`, outings carry two rockets and the three on-foot arenas issue three. The HUD names the refill source at one and zero; car re-entry, salvage and the scripted refill respect capacity. Ratchet hears a rocket launch as a bang (`weapon.rpg.fire`, then `wall.bell`); other belt launches use nearby hearing.

Checked `d6de64f4d51660c1cf9b9879202a9631556ddeb8` with memory-only saves. All 66 native suites passed, including the four card suites and four guards (world composition on Node 22). On-foot balance, board, hygiene, the production build and 278 people-stand expression parses passed.
Changed assertions in `test-onfoot-weapons`, `test-night-1`, `test-open-roam` and the people-stand fixture use two rockets and the resulting post-shot counts. The stock check tracks launch serial on the last held press. Defend refill checks cover both capacities; the HUD checks the new sentence at one and zero. Replay and world fingerprints matched.
**Removed** The belt's all-caps empty-only refill prompt and the use of its shared gear timing as the bang signal.

## For Claude to review
Review the two-rocket limit, the directions when the car is away and Ratchet's response to rocket and signature launches.

## For Claude to run
With `belt` enabled, run out in town and follow the HUD to the car. Check that getting in refills it, listen for the launch and Ratchet bell, and run the people-stand hands scenario for the HUD and reload pose.
