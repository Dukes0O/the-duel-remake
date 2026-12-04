# CTRL-ACTIONS-HELI

- Helicopter keyboard and pad commands now come from the action table. Left bracket reels in and right bracket pays out with the Medevac winch. H with W or S still works. The existing winch cue is `heli.winch`. The before-change pin covers the helicopter and the fire truck's driving, water and bell.
- Every prior launch selected Assisted. Players missed Real's manual control and existing dispatch premium. Helipad now offers Real behind `heli-real-mode`, with Assisted the default. Lab and town visits use Assisted.
- **Checks.** `339d81279`: lane 79/82, build, eight older entry suites, and private `heli-first-flight` (cruise leg skipped). Flight, lesson and pay checks passed. `8ab1e9e41`: all three switch-related failures passed after the fix, and private `preview-storage` passed.
- **Changed assertion.** The exact switch count increases by one for `heli-real-mode`. Added checks cover its release state. Race fingerprints and world signatures match their pins.
- **Removed.** The helicopter's separate pad-axis mapping and edge table. The controller setup uses the photo context. The machine context is for CTRL-MACHINES.

## For Claude to review
Review the Helipad choice, access to the existing Real dispatch premium, and the switch-count assertion.

## For Claude to run
Fly one job on the keyboard. Enable `heli-real-mode` to try the Real choice. If the Medevac winch is fitted, try both bracket keys.
