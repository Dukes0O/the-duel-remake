# CTRL-PROMPTS-REST — Skis

The ski strip, local Help, camera caption and both Aerials tips name the active controls. Preview uses learned and rebound ski bindings.
**Keyboard wording** No replacements. The 51 mounted HUD and Help captures match `4ef82f027` byte-for-byte.
**Checks** Node 22.14.0 at `fc88a9763` passed the ordinary Cloud lane (124/124, both named suites and all four guards), nine older suites, the production build and 21 ski-view page-program parses. The ski test used memory-only saves.
**Changed assertions** Added mounted-screen checks for keyboard and pad prompts, wheel and joystick Tuck, an in-place rebind, disconnect, and the scanner's “Hold down” pattern. Existing assertions kept.
**Removed** Hand-written binding labels from the ski HUD, Help and Aerials tips.

## For Claude to review

Check that the Preview reuse of the wheel's boost button and the stick's thumb button for Tuck agrees with the learned layout and that the displayed binding changes with a manual assignment.

## For Claude to run

Run `ski-view` and read both Aerials tips, the strip and Help on hardware. Check rebind, disconnect and layout. Laptop-only lane picks are course-kit, drive-through, earned-cars-ui, full-check, medals and salt-flats.
