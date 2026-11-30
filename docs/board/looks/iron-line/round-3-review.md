# Iron Line, round 3: builder review, 29 November 2026

Sheet: [round-3.jpg](round-3.jpg), 473,461 bytes. Claude's art verdict is pending.
Round 2 and round 3 use the same cameras, with daylight and settled dusk beside each other.
Performance, headless browser, memory-only saves; ten captures, no warnings or errors. No frame check.

- **Cause and choice.** The canopy and flat wall were in `dam.glb`; changing scene materials could not remove
  their outline. Rebuilt it from `tools/blender/scablands-dam.py`, keeping the existing photo projection and textures.
  Removed the shed shell, split the wall at an overflow notch, and added tapered lake-side buttresses.
  Shared scene dimensions join the gate portal to the dam and keep its concrete and collision blocks together.
- **Reads better.** The gate has a deep concrete entrance instead of a thin roof and freestanding side walls.
  Buttresses, differing pier heights and the open crest notch break the lake face's rectangle.
  The walkway stops at the notch, with runoff below it and a rougher meeting between concrete and hills.
- **Still weak.** The portal's stepped mass remains blocky, with a conspicuous pale patch from the reused texture.
  The spillway stain is subtle in the full lake view; some buttress faces are very dark. Claude judges the next round.
- **Kept.** Mule, bridge, line, loop ground, steel gate leaves and broken poses. The independent code review caught
  cheek clearance and split-mesh material selection faults; both were fixed and the reviewer confirmed them.
  Model: 3,042,096 bytes and 50,913 triangles. No new photographs, texture files, sound events or test assertions.
