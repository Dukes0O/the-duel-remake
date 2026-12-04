# CTRL-COURSES-DRIVE round 2

The parked car uses the same four weapon controls as the game. Only crossbow hits count for the two targets, and the ramp needs accelerator input. Pause and Help count after opening and closing.
The screen uses sentence-form controls, offers Confirm for missing bindings, and returns to the course list with finished courses marked for this sitting.
- Node 22.23.5 at `774d73a2c` passed the five card checks, four Rule 23 guards, 48 older suites and the production build. Checks used memory-only saves.
- **Changed assertions** The course suite checks each prompt for both sets, native weapon slots, wrong-weapon hits, a coasting ramp, missing bindings and Confirm, the pause and Help cycles, yard Confirm and Back, save isolation and the restored menu event.
- **Removed** Practice-only weapon selection, keyboard fallback for an active controller, and the return to the first page of setup.

## For Claude to review
Check slot names, missing-binding prompts, and the course list reached after the menu renderer receives its restored state.

## For Claude to run
Play all three courses once on each set in private Preview with memory-only saves. Read every prompt aloud and look at the menu behind setup after leaving a course.
