# CTRL-PROMPTS-CORE

Preview prompts use the active set for driving, on foot and in flight. The fire truck uses the standard pad’s vehicle fire button, D-pad Up. Guided confirmations name physical controls. A declined Help upgrade stays quiet until the next sitting and leaves settings alone.
- Node 22.23.5 lane at `e6b92192f` completed 153 suites with 151 passes. All four guards and six supplemental older suites passed. The Ambush assertion passed on `0b8e90aa0`.
- At `ffb72f953` all 25 targeted checks passed, including both lane failures and all four guards. The Night 1 East Road slice passed 10/10 seeds. The production build passed. Replay and world signatures matched.
- At `e6b92192f` 81 page program shapes in `controls-help` parsed with `new Function`. The browser runs and pictures are pending.
- **Changed assertions** Ambush retains its legacy wording check and now verifies the keyboard and hardware briefings. New checks cover pad spray, the live flight binding, setup labels and Done/Esc dismissal, plus the mapped road recovery and flame instructions.
- **Removed** Preview’s fixed shortcuts in core prompts, mouse-capture instructions for controller play, and repeated Help-upgrade offers. The scanner caps the remaining 311 exceptions in 54 files.

## For Claude to review
Review which input selects the prompt set, the standard pad’s spray and retained driving controls, and the Ambush and setup assertions.

## For Claude to run
In memory-only Preview, read the car, foot and flight prompts with both sets and check transition timing. Run `controls-help`, `arena-ambush-alley`, `onfoot-controls-camera`, `heli-jobs` and `town-fire-save` on the laptop. The lane deferred `test-course-kit`, `test-drive-through`, `test-earned-cars-ui`, `test-full-check`, `test-medals` and `test-salt-flats` to the laptop.
