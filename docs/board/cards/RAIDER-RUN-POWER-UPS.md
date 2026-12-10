# RAIDER-RUN-POWER-UPS

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol, laptop lane. **Order:** first of the Codex Raider Run line (`docs/board/next-run.md`).

Kyle, 10 December 2026, after the play-tester's first goes: "there also needs to be periodic weapons upgrades. Just like
in Skyforce reloaded, the weapons upgrades include speed, fan etc." He wants "substantial effort into building out those
games themselves". Kyle's standing word on arcade games (9 December): a game "like" an old machine matches its mechanics
closely; only the name, characters, art and sound are ours (`docs/ARCADE.md`).

**What it is.** During a go, upgrades drop from destroyed enemies and turrets at a steady rhythm (and always from
certain ones, such as a convoy's lead truck): a pickup that drifts and must be driven over. Each pickup raises one
thing about the car's guns for the rest of that go, a level at a time, shown on the screen as it happens: fire rate
(speed), spread (the fan widens from one stream to three to five), power, and anything else the builder judges the
genre has (a side gun, a homing shot). Losing a life costs a level, as such games do. These in-go levels are separate
from the garage's bought upgrades (which stay), and stack on top of them.

**Settle in the first commit, in writing under "Design" on this card:** the pickups and their levels, how often they
drop on each stage, what a lost life costs, how each looks and sounds (code-drawn, The Duel's own Scablands look), and
how a second player's pickups work.

## Checks

Raider Run's own suites (`git grep -l raider-run -- tools`), with new assertions: drops at the settled rhythm from the
same seed, each level's effect on fire rate and spread, the cost of a lost life, the stack with the garage's upgrades,
and two players each keeping their own levels. A simulation driver shows a go on Easy reaches at least two levels in
stage 1. The four guards and `npm run build`. The browser scene `arcade-games` and a look sheet (each pickup, the fan at
each width, the screen's level marks) are Claude's on the laptop.
