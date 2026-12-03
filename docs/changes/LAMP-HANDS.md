# LAMP-HANDS

The click that captures the mouse takes no action. Night 1 uses the visible item in the hand. Each press swings the brand once and plays `world.brand.swing` even in open air.
Checks at `92a2dcd7f`: lane 184/185, including core, the named Night 1, weapon, Arena and Home Ground suites, and unchanged race replays, combat replays and world signatures. Only the historical audio projection failed on the new cue.
Checks at `a77783601`: `test-p4-audio`, `test-onfoot-controls-camera`, `test-gamepad-weapons`, `test-story-talk-input`, `test-onfoot-camera-choice`, `test-crew-gear`, and `npm run build` passed. The historical audio hash matched.
Changed assertions: App lifecycle and Night 2 separate capture from action, including working on-canvas input after a refusal. The P4 audio projection excludes exactly the new swing cue.
**Removed**: Night 1's unused holster mark, the hidden flamer loan and advice to fire it at the lamp.

## For Claude to review
Keep [Hands](../ON_FOOT.md#hands) with LAMP-WALK-SOLIDS' section. LAMP-FIGHT-LOOK can use the existing swing cue for the animation. The four browser scripts now capture before acting.

## For Claude to run
Use the private memory-only hand drive. Release the mouse with Esc in Night 1 and in an arena fight. Resume if paused. The first click takes no action. The second swings the brand in Night 1 and fires the visible weapon in the arena.
