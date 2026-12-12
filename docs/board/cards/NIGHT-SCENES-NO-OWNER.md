# NIGHT-SCENES-NO-OWNER

The short board entry controls current state, ownership, dependencies and locks.

Four browser scenarios failed in the night of 11 December's run and have no card of their own, while the five others
that failed that night do (`the-dig`, `arcade-games`, `far-region`, `look-girder-men`, `look-wash-sand`). Each of these
four needs a real browser, so Codex's lane jobs cannot take them: they are Claude's, done by a laptop helper under this
card, each closed in its own commit.

| Scenario | What the night said |
| --- | --- |
| `harm-mission-failed` | `Uncaught Error: Missing tin-cook` |
| `harm-thrown-out` | `Uncaught Error: Missing native resident tin-cook` |
| `look-deck-town` | `Timed out waiting for high drawing ready.` |
| `look-iron-line` | `Timed out waiting for dusk dam-lake-bed.` |

The first two are almost certainly one cause: a resident the scenario needs is not in the world when it looks. `tin-cook`
is a body that Ma Clutch borrows (`docs/board/cards/PEOPLE-REBUILD-BORROWERS-6.md`), so read whether the scenario wants a
body or a person, and whether something stopped placing that resident. Fixing the world is right; changing the scenario
to want less is not.

The other two time out waiting for a drawing. Find whether the drawing never finishes or the scenario waits for a name
that no longer exists, and say which. A raised timeout is not a cure and does not count.

Thirty minutes at most on each (rule 4). For any one of the four that cannot pass, write in the card why, in plain words,
and what it would take; that is a finished answer, not a failure. Never loosen a scenario to make it pass.

Checks: each scenario by name, `test-world-composition`, the four guards, the build. A scenario that passes must pass
twice in a row.
