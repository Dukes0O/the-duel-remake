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

**One of those four picks no longer holds (the Director, 12 December 2026).** "A crate is collected only by steering
over it" was replaced by `RAIDER-RUN-PICKUPS-MISSED`, because a player who drove onto a crate and slowed or stopped on
it watched it sit there, which reads as the game cheating him. A crate is now taken on first contact with a car that is
being driven at all (`37946041b`). What that pick was protecting, an abandoned go playing itself to a clear, is held
instead by the go ending 120 seconds after the last thing either driver did, in any phase, with its scores kept
(`5390431f9`). Build from this paragraph, not from the 10 December line above it.

## The crate rate, ruled (the Director, 12 December 2026, from the arcade lead's measurements)

The arcade lead measured stage 1 over 40 seeds a case, with a scripted player the rules suite tunes to clear it about
half the time with crates off, for three kinds of player: one who never steers for a crate, one who takes about half,
one who takes every crate. As merged, Normal cleared 40 of 40 for all three and Hard went from 2 of 40 to nearly
always: the upgrades had taken losing out of the game. The full tables are with the arcade lead.

**Build these numbers.**

- **Normal.** One crate every 6 kills on stages 1 and 2, every 4 on stages 3 and 4. A convoy's lead truck still always
  carries one. SPEED and POWER keep the steps they merged with (0.8 of the firing interval, 25% more damage per level
  is *not* wanted: 50% stands). The fan's outer streams do 0.7 of the centre stream's damage. Raiders and boss parts on
  Normal take 1.45 times the hits. Measured: 23, 34 and 40 of 40, stage 1 lasting 179, 153 and 121 seconds, players
  ending it with 1, 2 and 3 levels.
- **Hard.** One crate every 8 kills on stages 1 and 2, every 5 on stages 3 and 4, with Hard's toughness unchanged at
  1.35 and 1.3. Measured: 15, 21 and 21 of 40. Hard then sits clearly below Normal, at about a coin flip for a player
  who goes for crates.

**Why the levels keep their punch.** Kyle asked for upgrades "just like games themselves", and in the machines these
games follow, the first upgrade feels like a jump. Balance was bought from the enemies, where it costs a player nothing
he enjoys, and not by making the reward dull. The one exception is the fan's outer streams, because three to five
streams at full damage is the single biggest jump in the game.

**A known cost on Hard, which is not a fault to fix blindly.** At the reduced rate, a player who takes every crate on
Hard does no better than one who takes half (21 and 21): the crates run out as a lever before skill does. The slope was
kept on Normal instead, where most play happens. Toughness cannot buy it back: on Hard, toughness is a cliff, not a
slope, because stage 1 is 62 seconds of raiders and then a boss that stays until it is downed, so 1.5 times the hits
gives 22, 25 and 34 while 1.6 gives 4, 3 and 6. If we ever want mastery to pay on Hard, the place to look is the boss,
not the rate.

**A guard against this happening again.** Add a 40-seed check with generous bands, where the long suites live so no
lane tier runs it: Normal's crate-ignorer between 16 and 28 of 40, and Hard below Normal for every kind of player. It
exists to catch a change that quietly deletes losing. Name in it that `RAIDER-RUN-PICKUPS-MISSED` moves these numbers,
since a still car collecting crates changes what a careless player gets.
