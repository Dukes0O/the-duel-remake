// CAPTION-BACKING (docs/board/cards/CAPTION-BACKING.md): the caption's shared soft backing reads at 4.5 to 1 or better over
// the brightest thing a picture can hold (white), for the cream words and for the crash call's orange, fades out instead of
// ending in a hard edge, leaves the plated captions alone, and is loaded after the caption's own styles.
// The band blends with the picture the way a browser blends colours: each colour channel of the result is
// (1 - strength) x picture + strength x ink, in the screen's own 0 to 255 values.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const css = read('src/caption-backing.css').replace(/\/\*[\s\S]*?\*\//g, '');
const style = read('src/style.css'), hud = read('src/world/world-hud.css');

const linear = c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
const luminance = rgb => .2126 * linear(rgb[0]) + .7152 * linear(rgb[1]) + .0722 * linear(rgb[2]);
const hex = text => [1, 3, 5].map(i => parseInt(text.slice(i, i + 2), 16));
const contrast = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
const blend = (picture, ink, strength) => picture.map((c, i) => (1 - strength) * c + strength * ink[i]);

const ink = css.match(/--caption-ink:\s*(\d+)\s+(\d+)\s+(\d+)/).slice(1).map(Number);
const strength = Number(css.match(/:root\s*\{[^}]*--caption-strength:\s*([\d.]+)/)[1]);
const crashStrength = Number(css.match(/\.crash-callout\s*\{[^}]*--caption-strength:\s*([\d.]+)/)[1]);
const words = hex(style.match(/\.race-callout>b\{[^}]*color:(#[0-9a-f]{6})/)[1]);
const crash = hex(style.match(/\.crash-callout>b\{[^}]*color:(#[0-9a-f]{6})/)[1]);
const kicker = hex(style.match(/\.race-callout>span\{[^}]*color:(#[0-9a-f]{6})/)[1]);
const WHITE = [255, 255, 255];

test('the cream words and the small line above them read at 4.5 to 1 or better on the band over white', () => {
  const behind = luminance(blend(WHITE, ink, strength));
  for (const [name, colour] of [['words', words], ['small line', kicker]]) {
    const value = contrast(luminance(colour), behind);
    assert(value >= 4.5, `the ${name} read at ${value.toFixed(2)} to 1 over white`);
  }
});

test('the crash call\'s orange reads at 4.5 to 1 or better on its stronger band over white', () => {
  const value = contrast(luminance(crash), luminance(blend(WHITE, ink, crashStrength)));
  assert(value >= 4.5, `the crash call reads at ${value.toFixed(2)} to 1 over white`);
  assert(crashStrength >= strength, 'the crash band is at least as strong as the caption band');
});

test('the band is the game\'s warm dark and not a near-solid box', () => {
  assert(ink.every(c => c <= 40) && ink[0] >= ink[2], 'the ink is a dark warm colour');
  assert(strength < .9 && crashStrength < .9, 'some of the picture still shows through the band');
});

test('the band fades out on every side: a blurred band behind the words, with room for the blur inside it', () => {
  const band = css.match(/\.race-callout[^{]*>\s*:is\(b,\s*span\):not\(:empty\)::before\s*\{([^}]*)\}/);
  assert(band, 'one rule draws the band behind the caption\'s words and its small line');
  assert.match(band[1], /filter:\s*blur\(var\(--caption-feather\)\)/, 'the band is blurred, so it has no hard edge');
  assert.match(band[1], /background:\s*rgb\(var\(--caption-ink\)\s*\/\s*var\(--caption-strength\)\)/);
  assert.match(band[1], /z-index:\s*-1/, 'the band lies behind the words');
  const feather = Number(css.match(/--caption-feather:\s*([\d.]+)em/)[1]);
  const line = css.match(/\.race-callout[^{]*>\s*:is\(b,\s*span\):not\(:empty\)\s*\{([^}]*)\}/)[1];
  const [top, sides] = line.match(/padding:\s*([\d.]+)em\s+([\d.]+)em/).slice(1).map(Number);
  // A blur reaches 98 in 100 of its strength two spreads inside its edge: every side of the words' line lies at least that
  // far in, the ends further still for the slant of the letters.
  assert(feather >= .15 && feather <= .5, `the feather is ${feather} em`);
  assert(sides >= 2 * feather * 1.5, `the words' ends lie ${sides} em in, for a feather of ${feather} em`);
  assert(top >= 2 * feather, `the line's top lies ${top} em in, for a feather of ${feather} em`);
  const room = line.match(/padding:\s*([^;]+);/)[1].trim(), margin = line.match(/margin:\s*([^;]+);/)?.[1].trim();
  assert.equal(margin, room.split(/\s+/).map(value => '-' + value).join(' '), 'the band\'s room is taken back, so the words do not move');
});

test('plated captions keep their plates, an empty line takes no band, and the band is loaded after the caption styles', () => {
  const selector = css.match(/(\.race-callout[^{]*)::before\s*\{/)[1];
  for (const plated of ['.rider-call', '.bridge-line', '.world-map-open *']) assert(selector.includes(plated), `${plated} is left out`);
  assert(selector.includes(':not(:empty)'), 'an empty line (the small line in a job) takes no band');
  assert(/\.race-callout\.rider-call\{[^}]*background:/.test(hud) && /\.world-map-open \.race-callout\{[^}]*background:/.test(hud),
    'the plated captions still have their own plates');
  const router = read('src/screen-router.js');
  const at = name => router.indexOf(`import './${name}';`);
  assert(at('caption-backing.css') > at('style.css') && at('style.css') > 0, 'the band is loaded after style.css');
});
