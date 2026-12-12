Status: ready for merge

# NIGHT-SCENES-NO-OWNER: all four scenes pass on current integration; no code changed

The night of 11 December tested `b493b7f488` (started 04:00). On current integration (`8886dbc61`), 12 December, headless, through the laptop
queue, each scenario passes twice in a row, unchanged: no timeout raised, nothing asked for less.

| Scenario | The night | Now | Why |
| --- | --- | --- | --- |
| `harm-mission-failed` | `Missing tin-cook` | passes, 2 of 2 | Mended by `OPEN-ROAM-TIN-COOK` (`743e49497`, 11 December 16:32, after the night): the game does not step while the Scablands loads, so the scene looked before the cook was placed. |
| `harm-thrown-out` | `Missing native resident tin-cook` | passes, 2 of 2 | The same change. |
| `look-deck-town` | `Timed out waiting for high drawing ready.` | passes, 2 of 2 | The drawing did not finish on the night's code. A later change mended it; which one is not identified. |
| `look-iron-line` | `Timed out waiting for dusk dam-lake-bed.` | passes, 2 of 2 | As for `look-deck-town`. |

For the two look scenes: both fail again with the night's own words on `b493b7f488`, run today on this laptop, so the cause was in the code and not in
the night's load. Neither scenario file has changed since, so the names they wait for were right. `VEHICLE-LOAD-NO-HANG` (`039e4b68e`, a car model
that fails to load kept the renderer waiting for good) was the first guess, and it is not the mend: with only that commit on top of `b493b7f488`
both still time out. Finding the mending commit would take a bisection of about 500 commits, roughly half an hour of browser turns.

Checks: the core suite, `test-replays`, `test-combat-replays`, `test-world-composition` and `npm run build` pass.
