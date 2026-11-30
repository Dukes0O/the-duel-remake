# DECK-TOWN-LOOK-2: derived files

The lockup's collision skin is generated in `src/world/ships-outlines.js`; changing its shape requires rebuilding that file to meet the card's matching-solids requirement.
Options: retain the old box shape, or rebuild the existing skin from the new geometry. Pick: rebuild, preserving all ship and tower cells outside the changed fittings.
The existing `tools/art/deck-town-sheet.py` also needs a round-two mode to reproduce the requested comparison. Pick: extend that recipe, using round one's own sheet as the previous-view source.
The beam uses a real rotating light, so any lit mesh crossing its shaft receives light without changing simulation state or adding an event. No new sound cue is needed.
