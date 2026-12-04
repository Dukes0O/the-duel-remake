# CTRL-PROMPTS-REST — Home Ground and the machines

The Dig’s loader and Borer prompts and Home Ground’s overhead and borrowed-rig guidance read the active bindings. Control rows refresh when bindings, devices or the displayed machine mode change.
**Keyboard wording** No replacements. Compared 165 Home Ground content lines, ten mounted Home Ground HUD strings and 42 mounted Dig strings byte-for-byte against `21138f625`.
**Checks** Node 22.14.0 at `13f4d7af0` passed the ordinary Cloud lane (146/146, both named suites and all four guards), 12 older suites and production build. Mounted tests used memory-only saves.
**Changed assertions** Added mounted wheel and joystick, rebind and disconnect checks, plus Home Ground mark and clear checks. The old scanner at `458864a4d` missed both exact fragments. Current checks require both.
**Removed** Fixed key labels from the loader and Borer prompts, the borrowed-digger rows and the Home Ground build and overhead wording.

## For Claude to review

Check the rig’s drive and work labels and the overhead hammer prompt against the active bindings. Controls that already require the keyboard still name their real keys.

## For Claude to run

Run `open-home-ground,open-home-ground-digger,machine-plant,machine-borer-apprentice` in private QA. Check rebind, disconnect and layout. Laptop-only lane picks are course-kit, drive-through, earned-cars-ui, full-check, medals and salt-flats.
