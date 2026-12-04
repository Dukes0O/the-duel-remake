# CTRL-ACTIONS-FOOT

The foot context now owns movement, turning, use and car entry, jump, look, aim, fire and gear. All 103 recorded keyboard and mouse ticks match the original fighter commands.
Half stick gives 4.5 m/s and full stick gives 7.5 m/s. Keyboard pace still uses Shift to sprint. Carrying cargo or the valve still limits pace. CREW now describes left-stick sidestepping.

Checks passed across `837be9251` and the test-only follow-up `1bfa7d322`: all seven card suites and 119/119 lane suites. The build passed on `837be9251`.
Race and combat replay fingerprints and world signatures matched. The first lane run stopped at the camera assertion below. Its repair and the unrun suites passed.
**Removed** Direct mouse button lookups, separate foot controller button mappings, and unused press edges for held foot actions.

## For Claude to review
The camera suite now pins the same buttons as held actions for jump, fire, aim and car entry. The movement suite expects stick amounts .9 and .6 instead of booleans. The hints suite checks F under both `use` and `enter-car`.

## For Claude to run
Play one arena fight on foot with the keyboard and mouse.
