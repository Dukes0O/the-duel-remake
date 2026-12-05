# NIGHT-1-HARD-RIDERS

| Run | Medium plain | Hard plain | Hard brake |
| --- | --- | --- | --- |
| Baseline `29d52528c` | 62/33/52 = 147, 22 lumps, 9/10 | 6/16/38 = 60, 36 lumps, 10/10 | 29/27/65 = 121, 50 lumps, 10/10 |
| Pass 1 `e20ce8ac9` | 62/33/52 = 147, 22 lumps, 9/10 | 69/66/27 = 162, 0 lumps, 0/10 | 57/91/120 = 268, 50 lumps, 10/10 |
| Pass 2 `648799af3` | 62/33/52 = 147, 22 lumps, 9/10 | 116/102/51 = 269, 10 lumps, 6/10 | 57/91/120 = 268, 50 lumps, 10/10 |

Checks on `3806d359e`: all four guards (world composition on Node 22), Night 1, full Easy, the older rider/HUD suites and build passed. Hard acceptance passed on `648799af3`. Changed assertions: added Hard trip and bolt-cap checks. Existing bounds and fingerprints kept. **Removed** None.
## For Claude to review

Horns are ram/bolt/sack. The baseline slow-car rule never activated for either plain driver. Hard riders exceeded the car by 5 mph on 77.4% of eligible frames versus 15.7% on Medium and occupied station on 7.2% versus 15.1%. Pass 1 kept speed tracking active after closing and raised Hard station time to 35.8%. Pass 2 capped the pot's heat loss from a landed Hard East bolt at 31, giving six arrivals while preserving the brake reply.
## For Claude to run

Hand-drive the East Road on Hard after the merge. The cloud checks used memory-only saves. Browser, visuals and audio are for the laptop.
