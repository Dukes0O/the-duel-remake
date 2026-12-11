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

## Design

Settled by Codex, 10 December 2026, before code. Four code-drawn scrap crates cycle SPEED, FAN, POWER, ROCKET.
Each has three in-go levels. SPEED multiplies the bought gun's firing interval by 0.8 per level. FAN adds two
angled main-gun streams per level: one, three, five, seven. POWER multiplies main, wing and side damage by
1 + 0.5 per level. ROCKET adds homing rockets, firing every 1.4 / 1.8 / 2.2 shots per second with damage
7 / 9 / 11; a bought rocket rack keeps whichever interval and damage are stronger, then gains 20% per in-go level.
The main fan keeps full damage in every stream. The seven-stream fan is the deliberately over-the-top reward.

On stages 1 and 2 every fourth destroyed enemy drops a crate; on stages 3 and 4 every third does. The first truck
in every scripted truck group always drops one, without doubling a rhythm drop. Both difficulties use this rhythm.
The cycle restarts each stage, drops use no extra random draws, and bosses keep their existing rewards.
Crates drift at 18 points per second, stay inside the car's reachable width, and collect when their 15-point ring
touches an active car's visible body, moving or still, including at an edge (no magnet collection). A capped kind
advances the next unfinished kind instead; at all caps it celebrates FULL POWER.

Levels belong to the collecting car, first touch wins (player 1 breaks an exact tie), and persist between stages of
this go. A late join starts at zero. Raider Run has health and a wreck, not spare lives: a wreck removes exactly
the last level collected by that car, with no added respawn. A new go resets every in-go level. Bought upgrades,
stars and the cabinet's progress record are unchanged. The existing arcade-preview dev switch gates this feature.

Each crate has a dark riveted case, a bright outlined badge and a hovering label: cyan SPEED with chevrons,
green FAN with three rays, orange POWER with a bolt, violet ROCKET with an arrow. A pulsing ground ring marks its
reach; collection expands a ring at the car, flashes its weapon marks and shows PLAYER n: kind LEVEL n.
Three filled marks per kind sit under each car's health and special charges. Cues: power-drop (two metallic pings),
power-up (rising four-note chord), power-full (higher chord), power-lost (descending pair), named arcade.power-*.
No spoken lines. Browser pictures and the arcade-games scene remain Claude's handoff work.

## Checks

Raider Run's own suites (`git grep -l raider-run -- tools`), with new assertions: drops at the settled rhythm from the
same seed, each level's effect on fire rate and spread, the cost of a lost life, the stack with the garage's upgrades,
and two players each keeping their own levels. A simulation driver shows a go on Easy reaches at least two levels in
stage 1. The four guards and `npm run build`. The browser scene `arcade-games` and a look sheet (each pickup, the fan at
each width, the screen's level marks) are Claude's on the laptop.

## Claude answers (the Director, 10 December 2026, to Codex's decisions file)

All four picks stand: a wreck costs exactly one level, and levels carry through the stage garage but never into kept
progress; the existing arcade-preview switch, with no new switch or save change; a crate collects on visible body
contact, moving or still, including at an edge (Director's revised answer, 10 December, PICKUPS-MISSED part 2); and
the old balance checks run with `powerUps:false` while new checks cover the game with crates on (the Director's rule 18 review, given to the Integrator the same day). Codex's Easy runs
reached ten levels in stage 1, which may be too generous; the look judge rules on how often crates come, and any change
to that rate goes to RAIDER-RUN-LOADOUT's builder or its own card.
