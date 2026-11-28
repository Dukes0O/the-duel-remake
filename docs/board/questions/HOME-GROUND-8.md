# HOME-GROUND-8 implementation decisions

- The card names `lastLoud` without a type. Options: a wall-clock date or the completed raid number. Pick: null until a loud win, then its `done` number. This needs no new clock.
- Step 7B saves no stolen egg count. Pick: version 13 adds `rats: {raids, eggs, darkEggs}` alongside `raidsOut: {done, quiet, lastLoud}`. `raids` is the remaining two home raids with an extra bike; eggs track only losses recorded from this version onward. No old loss is guessed. Dark eggs remain a subset.
- Consume one added-raider turn when a real home raid starts, including a raid the player leaves. The harmless lesson does not consume it. A new qualifying loud win resets the count to two, rather than stacking it.
- `done` and `quiet` count successful returns with cargo. Abandoning or losing discards only the outing's unbanked cargo. Food deliberately eaten keeps its existing rules.
- The party panel follows the rescue party's repeated choices. It also offers the existing news-board work so planning never prevents invitations, builders or carters.
