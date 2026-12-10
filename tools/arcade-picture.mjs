// How the arcade scene (tools/scenarios/arcade-games.mjs) tells whether a paused game's picture has moved.
// A picture here is {width, height, data}: the game's canvas size, and its 320x180 copy as RGBA bytes.
// ARCADE-PAUSE-AND-HEADROOM, with the director's rule 18 review (10 December 2026): a game drawn by a software renderer
// differs in a few pixels of a glow from one frame to the next with nothing in the game moving (scattered single pixels,
// a few levels, no shape), so an exact hash measured the renderer's rounding. A paused picture holds still when no more
// than PAUSED_PIXELS pixels change by more than PAUSED_LEVELS levels, and its canvas keeps its size. The limits are
// pinned by tools/test-arcade-picture.mjs: do not widen them without a reviewed change to that test.
export const PAUSED_LEVELS = 8;
export const PAUSED_PIXELS = 16;

// How many pixels differ by more than `levels` in their largest colour channel; Infinity for pictures of different
// sizes (a canvas that was resized while paused has moved, whatever its copy looks like).
export function changedPixels(a, b, levels = PAUSED_LEVELS) {
  if (a.width !== b.width || a.height !== b.height || a.data.length !== b.data.length) return Infinity;
  let count = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    const change = Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2]));
    if (change > levels) count++;
  }
  return count;
}

export const holdsStill = (a, b) => changedPixels(a, b) <= PAUSED_PIXELS;
// After `resume` the picture must move again: any change at all.
export const movesAgain = (a, b) => changedPixels(a, b, 0) > 0;
