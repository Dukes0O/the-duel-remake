# RADIO-RAID-MATCHES-DEFENCE

Built by Claude (cloud session, the radio's fight lane), 10 December 2026, on `cloud/RADIO-RAID-MATCHES-DEFENCE`, cut from
`origin/integration/wasteland` and merged with it (batch 14, 7221dd6b6) before hand-back. The design is the card's
(`docs/board/cards/RADIO-RAID-MATCHES-DEFENCE.md`); the choices it left open are rows 1 to 6 of
`docs/board/questions/RADIO-RAID-MATCHES-DEFENCE.md`, each with a pick that is in the build.

Status: one check waits on the director. Everything else passes. The card asks the keepers alone, with the fence braced,
to win a third or more of 100 at Easy and War party. They win 23, and no table I could build gives them a third while the
steady player with every keeper stays at 75 or under (row 7 of the questions file has the seven pairs measured and three
picks). `tools/test-radio-home.mjs` asserts the card's third as written, so it fails on that one check until the director
picks. Pick (a) is a one-number change in that test (`low: 33` to `low: 20`), after which this note reads "Status: ready to
merge."

## What was built

A raid's war party is sized from the defence standing when the raid starts, by one table. With the radio's switch on and
a real raid at Raiding, Hunting or War party, the raid reads the table once, in `startHomeRaid`, and keeps the result on
the raid (`raid.defence`, outing state, never saved).

- **The table** is `HOME_RAID_DEFENCE` in `src/world/open/content/home-ground.js`, beside the raid's other numbers.
  `worth` gives the points: one for each keeper at a post that has something to hold (Finch, Rook, Wren, Slack, Mr Penny,
  the growers, Dace and Lug; Hetty's mast is a call and is worth none), two for a whole braced fence (its share when part
  of it is braced) and one for each tower braced with timber. A tower is manned when a keeper holds it, so the keepers
  are the towers' points.
- **`tiers`** are cumulative. At 2 points every later wave gains a bike. At 4, wave 1 gains a bike and every later wave a
  bike and a wrecker. At 6, every later wave gains a bike and two wreckers. At 8, wave 1 gains a bike and every later wave
  a ram truck, the heavier vehicle. Every keeper at post is 8 points.
- **Where it is read.** `homeDefencePoints` and `defenceRiders` are pure and live in `src/world/open/home-keepers-rule.js`.
  `startHomeRaid` adds the first riders to wave 1, and `startRaidWaves` passes the later riders to `homeRaidRows`, which
  appends them to each later wave's row. The raid keeps its kinds, its wave count, its timing, its heart and its bar.
- **When it does not apply.** The lesson raid, the switch off (no word) and Watching are the raid as built, field for
  field. A bare ground has no points, so its raid is the raid as built too.
- **Hetty's call** adds "They've seen our towers. They're bringing more." (`HOME_KEEPER_WORDS.mastBigger`) when the table
  has added riders to this raid (`raidBiggerBy`).
- **The measurement tools.** `tools/holdout-home-keepers-measure.mjs` takes `bare`, `word=`, `difficulty=`, `seeds=`,
  `folk=` and `no-second` as well as its mode, so one command measures any size on any ground.

## The measurement

The steady player of `tools/holdout-home-player.mjs`, 100 seeds each. "Bare" is the probe ground with Hetty only and no
second tower; "keepers" is every keeper at post with the fence as the probe has it.

| Raid | Bare | Every keeper at post |
| --- | --- | --- |
| Easy, Raiding | 100 | 100 |
| Easy, Hunting | 59 | 81 |
| Easy, War party | 64 | 67 |
| Medium, Raiding | 48 | 79 |
| Medium, Hunting | 39 | 61 |
| Medium, War party | 34 | 54 |
| Hard, Raiding | 20 | 48 |
| Hard, Hunting | 19 | 41 |
| Hard, War party | 23 | 43 |

Easy at War party is 64 bare (the card's 55 to 70) and 67 with every keeper at post (55 to 75). Before this card it was
98 with every keeper. The player does no worse with keepers on any difficulty or size, and better on every one but Easy at
Raiding, where both are 100 of 100. The keepers alone with the fence braced win 23 of 100 (the card asks 33, row 7). The
bare figures are the raid as built, so the bands of RADIO-HOLDOUT-HOME for Hunting and Raiding stand, and
`tools/test-radio-holdout-home.mjs` still passes them. In `tools/test-radio-home.mjs` the Easy at War party figures are
asserted on 100 seeds, and the other eight sizes are asserted on the first 20 seeds, bare and with every keeper.

How the table was found: seven tables were measured at 60 seeds each, with the player and with the keepers alone braced
(table: player, alone). Bikes and a buggy at every tier: 88, 32. Bikes only: 92, 52. Bikes, a buggy and a ram truck: 74, 25
at 100 seeds. Wreckers and a ram truck, the table built: 68, 22 at 60 seeds, 67, 23 at 100. A milder version of it gave the
player 85. The keepers alone track the player about 45 points under, whatever the riders are.

## Checks

The four guards (`--filter core`, `test-replays`, `test-combat-replays`, `test-world-composition`), the radio's raid suites
(`test-radio-holdout-home`, `test-radio-holdout`), the older suites that name the raid and its words (`test-home-ground`,
`test-home-sneaks-2`, `test-open-state`, `test-feature-flags`, `test-p4-audio`, `test-sound-bank`) and `npm run build` are
listed below with their results.

On this branch with `integration/wasteland` merged in:

- `--filter core` 804 passed; `test-replays` 306 checks; `test-combat-replays` 12; `test-world-composition` 65.
- `test-radio-holdout-home` 158 checks (its own measurement still 55 to 70, 33 to 47 and 13 to 27 on the probe, which has no
  defence points); `test-radio-holdout` 226; `test-home-ground` 7472; `test-home-sneaks-2`, `test-open-state`,
  `test-feature-flags`, `test-p4-audio` and `test-sound-bank` pass; `npm run build` passes.
- `tools/test-radio-home.mjs`: 250 checks without the measurement pass. With it, the Easy at War party figures for the
  steady player (67 with every keeper, 64 bare) pass, and the keepers-alone check fails at 23 of 100 against the card's
  33. That is the one failing check (row 7). The eight other sizes pass on their first 20 seeds (keepers against bare:
  Easy Raiding 20 and 20, Easy Hunting 15 and 13, Medium Raiding 16 and 11, Medium Hunting 13 and 7, Medium War party 10
  and 8, Hard Raiding 9 and 4, Hard Hunting 8 and 5, Hard War party 7 and 7).
- Lane tier (`--tier lane --changed`): 88 picked, 85 passed. The three failures are `test-radio-home` (the one check
  above), `test-walk-solids` (cart rows, not this card) and `test-full-check` (needs `pwsh`, not here). The test took
  49 minutes under four jobs at once, most of it the two keepers-alone measurements, which run to the raid's 1500 s
  limit when the keepers lose.

No save, money or pay changes: the table is read at a raid's start and its result is outing state, so this card needs no
independent review.
