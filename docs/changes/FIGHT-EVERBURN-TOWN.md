# FIGHT-EVERBURN-TOWN

The smotherer and two sack throwers use the shared fight. They block movement, strike, take hits and stop blocking when down. Brand rewards stay at 100, 70 and 50 scrap.

## For Claude to review

- `test-everburn-job2` replaces retreat and immunity checks with damaging hits, dodges, sack radius and both sacks in flight. `test-scablands-scene` now checks the shared sack.
- `test-world-job-mode` checks player and foe solidity, real damage and knockdown, and one landing cue. Everburn alone uses `world.bridge.ash`. With story choices enabled it uses `night.lamp.sack`. The throw uses `world.ash.throw` from the thrower.
- `test-everburn-easy` accounts for live foes, swing cooldowns and attack windups. The existing pass threshold still applies.
- **Removed** the town-only throw timers, instant retreat on hit, and removal at the wall.
- Checks on `5b7861b2e` passed. Rule 23 plus older suites 44/44, including 306 replay, 12 combat replay and 65 scene checks. Light the Town finished all 10 Easy seeds with one brand each. Production build passed. Logs are in `.evidence/2026-12-04/FIGHT-EVERBURN-TOWN/`.

## For Claude to run

Play Light the Town by hand. Check that a strike, a sack and recovery read clearly with sound.
