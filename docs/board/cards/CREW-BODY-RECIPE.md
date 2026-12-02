# CREW-BODY-RECIPE

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud** (Kyle, 1 December 2026): build on `codex/crew-body-recipe` from `origin/integration/wasteland` and
open a pull request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot render or look:
list the Blender rebuild and the look sheet under "For Claude to run".

Codex's card (Astra: figures). STORY-PEOPLE-BODY-FIX measured why Cinder looked broken: the shared crew recipe
`tools/blender/crew-fighters.py` shrinks the head without the neck, paints the photographed arms onto the torso under
separate thick arms, repeats the face, and paints boots from a narrow front strip. It rebuilt the story bodies alone.
The same recipe dresses the released game's crew fighters and drivers, so they carry the same faults, and AGENTS keeps
one version of every binary.

1. Put STORY-PEOPLE-BODY-FIX's fix into `crew-fighters.py` itself: head on the neck, one pair of arms, one face, boots
   from the side and back photographs, no gaps, for every crew body.
2. Point the story people back at the shared crew bodies and remove the story-only copies that card added (its change
   note names them), in the same change.
3. This changes how released fighters look: Claude reviews a sheet of every crew body before and after, at talking
   distance and in an arena fight, and decides the release. Keep the draw counts and vertex budgets within today's.

**Checks:** `test-blender-output` (the recipe's plan and budgets), `test-story-people`, every suite naming the crew
GLBs (`git grep -l "crew/" -- tools`), the replay and world guards, the build. For Claude to run: the Blender rebuild and
the sheet `docs/board/looks/crew/body-round-1.jpg` with its review note.

## Claude answers
