# CTRL-PROMPTS-REST — Bowl HUD

The Trick Card, featured and school diagrams, school instructions, weapon HUD and Scrapasaurus release cue use the active set’s bindings. Secret sequences appear after discovery.

- **Keyboard text changed** None. All 18 production snapshots match base `b57a4ba04` byte for byte.
- **Changed assertions** Added mounted-screen checks for keyboard text, paired wheel and pedals, pad, rebind, disconnect, switch-off, unbound labels and secret visibility. The scanner also catches a fixed key before a HUD separator.
- **Removed** Hard-coded control labels in the migrated HUD content. The scanner now lists 301 existing exceptions in 52 files.
- **Cloud checks** Node 22.23.5 on `d6d4c2052`. The changed lane passed 128/129, including the card checks, older suites and all four guards. The Lab audio hash mismatch reproduced at the base. Production build and keyboard comparison passed. Tests that exercise saves used memory-only storage.
- **Remaining** Deep, skis, machines and Home Ground, story and world, helicopter and course corrections, and the remaining shared wording and scanner work.

## For Claude to review

Read the controller names and check wrapping in the Trick Card and school panel. Check that undiscovered secrets stay hidden.

## For Claude to run

With memory-only saves, run `bowl-hud-layout` and read the prompts on keyboard and on wheel, pedals and joystick. The lane deferred course-kit, earned-cars-ui, full-check, medals and salt-flats to the laptop.
