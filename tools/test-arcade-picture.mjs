// The paused-picture comparison of the arcade scene, with made pictures (ARCADE-PAUSE-AND-HEADROOM). These limits are the
// check's purpose: a paused game's picture does not move. Widening them is a reviewed change to this test.
import assert from 'node:assert/strict';
import test from 'node:test';
import {PAUSED_LEVELS, PAUSED_PIXELS, changedPixels, holdsStill, movesAgain} from './arcade-picture.mjs';

const W = 320, H = 180;
const picture = (width = W, height = H) => {
  const data = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < data.length; i += 4) { data[i] = 40; data[i + 1] = 80; data[i + 2] = 120; data[i + 3] = 255; }
  return {width, height, data};
};
const paint = (p, x, y, level) => { const i = (y * W + x) * 4; p.data[i] = level; p.data[i + 1] = level; p.data[i + 2] = level; };
const sprite = (p, x0, size, level = 250) => { for (let y = 60; y < 60 + size; y++) for (let x = x0; x < x0 + size; x++) paint(p, x, y, level); };

test('the limits are the director\'s: more than 16 pixels, by more than 8 levels', () => {
  assert.equal(PAUSED_PIXELS, 16);
  assert.equal(PAUSED_LEVELS, 8);
});
test('the same picture holds still', () => assert.equal(holdsStill(picture(), picture()), true));
test('a canvas that was resized fails, whatever its copy shows', () => {
  assert.equal(holdsStill(picture(1088, 680), picture(857, 536)), false);
  assert.equal(changedPixels(picture(1088, 680), picture(857, 536)), Infinity);
});
test('a sprite moved by its own width, or by 2 pixels, fails (about 48 pixels at full size)', () => {
  const before = picture(), far = picture(), near = picture();
  sprite(before, 100, 14); sprite(far, 114, 14); sprite(near, 102, 14);
  assert.equal(holdsStill(before, far), false);
  assert.equal(holdsStill(before, near), false);
});
test('a 2-pixel shimmer of a few levels passes', () => {
  const a = picture(), b = picture();
  paint(b, 10, 10, 58); paint(b, 11, 10, 60);
  assert.equal(changedPixels(a, b), 2);
  assert.equal(holdsStill(a, b), true);
});
test('one pixel changed by 200 levels passes, 16 pass, 17 fail', () => {
  for (const [count, holds] of [[1, true], [16, true], [17, false]]) {
    const a = picture(), b = picture();
    for (let i = 0; i < count; i++) paint(b, i, 5, 240);
    assert.equal(holdsStill(a, b), holds, `${count} pixels`);
  }
});
test('a change of exactly 8 levels is not counted, 9 levels is', () => {
  const a = picture(), exact = picture(), over = picture();
  for (let i = 0; i < 100; i++) { const k = (5 * W + i) * 4; exact.data[k] = 48; over.data[k] = 49; }
  assert.equal(changedPixels(a, exact), 0);
  assert.equal(changedPixels(a, over), 100);
});
test('after resume any change counts as moving', () => {
  const a = picture(), b = picture();
  assert.equal(movesAgain(a, b), false);
  paint(b, 3, 3, 41);
  assert.equal(movesAgain(a, b), true);
});
