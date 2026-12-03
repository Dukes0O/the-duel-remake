# GEARBOX-KICKDOWN-PULL

- The Banshee ramp run lost 0.010 mph per step before kick-down and 0.120 mph on the following step. Take-off fell to 96.35 mph and peak height to 3.1481 m.
- Base automatic shifts now choose drivetrain pull and ceilings. A separate audible gear drives the shift cue and rev counter, with the existing cooldown.
- Per-step speed, physical gear, position and height match the pre-ENGINE-SOUND-NITRO drivetrain across all 33 ramp approaches and 38,656 Scablands nitro-drive steps.
- Audio assertions use emitted gears for nitro depletion, lower-gear eligibility and settlement, refused-nitro reversals and the weave shift budget. Nitro Ram verifies the absent shift cue and the original gear’s displayed revs.
- The engine-curve Titan floor is now 0.7455156041300878 (was 0.7455731133031258), the measured minimum on the restored speed trace. Other audio, ramp and replay pins retain their values.
- Checked implementation `6f23b388c`: ramp sides, audio, P4 audio, Titan handling, arena steering and ceiling, arena shove, on-foot hints, and `npm run build` passed.
- Node 22 lane tier: 28 passed, one Windows Junction fixture failed with `spawnSync pwsh ENOENT`. Core, both replay guards, world composition, crash-switch removal and tunnels passed. Deep look zone passed separately on Node 22.
- For Claude: run `node tools/test-full-check.mjs` on Windows and verify the shift sound and rev counter in the post-nitro hand drive.
- **Removed** — the kick-down’s write to the drivetrain gear.
