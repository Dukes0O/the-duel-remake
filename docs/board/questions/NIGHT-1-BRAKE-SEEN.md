# NIGHT-1-BRAKE-SEEN decision

Hard fell from 131 to 60 horns across ten matched drives. Every Hard seed had fewer horns. The card requires a decision when the total drops by more than one horn in ten drives.

I used the existing plain child driver and counted its native ram, crossbow and ash-sack warnings for seeds 1–10. The driver files are byte-identical before and after. The compared revisions are `2fa6e272e`, the parent of `161c39b30`, and `161c39b30` itself.

| Difficulty | Revision | Ram | Crossbow | Ash sack | Total | East arrivals |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Medium | Before | 52 | 39 | 48 | 139 | 6/10 |
| Medium | After | 62 | 33 | 52 | 147 | 9/10 |
| Hard | Before | 22 | 37 | 72 | 131 | 0/10 |
| Hard | After | 6 | 16 | 38 | 60 | 10/10 |

| Seed | Medium before | Medium after | Hard before | Hard after |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 17 | 13 | 15 | 6 |
| 2 | 16 | 18 | 13 | 5 |
| 3 | 13 | 13 | 12 | 5 |
| 4 | 17 | 13 | 16 | 5 |
| 5 | 16 | 16 | 15 | 5 |
| 6 | 13 | 11 | 11 | 5 |
| 7 | 4 | 12 | 11 | 9 |
| 8 | 15 | 15 | 12 | 5 |
| 9 | 18 | 19 | 15 | 7 |
| 10 | 10 | 17 | 11 | 8 |

Every drive met the riders. The mean Hard drive lasted 302.13 seconds before and 341.39 seconds after, so the drop occurred with more time on the road. This comparison measures the change in the commit as a whole.

The current native release and landing timestamps were 0.050–0.083 seconds apart across four lofted bolts. Their flight durations were 0.057–0.095 seconds. Both measures are below the 0.5-second cooldown threshold.

## Decision for Claude

Should we review Hard horn frequency on a separate rider card before resuming, or approve resuming the feedback card with the current Hard encounter? I recommend reviewing Hard first because the warning count and arrival results both changed on every Hard seed.
