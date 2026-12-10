// HAND-DRIVE-TALKS: the hand-drive tool reads a talk and the pause screen from the page's own text, and names the key for a
// choice. The reader runs here against a stand-in page; the tool's talk steps are checked as text in its usage lines.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {choiceCode, readScreen, readScreenSource, talkKey} from './hand-drive-talk.mjs';

const node = (text, {rects = 1, children = {}} = {}) => ({
  textContent: text, getClientRects: () => (rects ? [{width: 10, height: 10}] : []),
  querySelectorAll: selector => children[selector] ?? [],
});
const page = parts => ({
  querySelectorAll: selector => parts[selector] ?? [],
  querySelector: selector => (parts[selector] ?? [])[0] ?? null,
});
const talkPage = (line, choices = [], extra = {}) => page({
  '.story-talk:not([hidden])': [node('', {children: {'.story-options button': choices.map(text => node(text, {rects: 1}))}})],
  '.story-speaker': [node('Clinker')], '.story-speech': [node('Clinker' + line)], ...extra,
});

// A line the speaker is saying, with no choice: Enter moves it on.
assert.deepEqual(readScreen(talkPage('Everything goes grey in the end.')),
  {screen: 'talk', speaker: 'Clinker', line: 'Everything goes grey in the end.', choices: []});

// Choices are numbered by their own buttons, and the number is not part of the words.
const asked = readScreen(talkPage('Will you come in?', ['1Hear Old Smoke out.', '2Get off my road.', '10  The tenth']));
assert.deepEqual(asked.choices, [{key: 1, text: 'Hear Old Smoke out.'}, {key: 2, text: 'Get off my road.'}, {key: 10, text: 'The tenth'}]);

// A choice button that is not drawn is not offered.
const partly = page({
  '.story-talk:not([hidden])': [node('', {children: {'.story-options button': [node('1Yes'), node('2No', {rects: 0})]}})],
  '.story-speaker': [node('Cinder')], '.story-speech': [node('CinderPick.')],
});
assert.deepEqual(readScreen(partly).choices.map(choice => choice.key), [1]);

// Words the page keeps but does not draw are not read: a hidden speech box holds the last line said while the choices are up.
const stale = readScreen(page({
  '.story-talk:not([hidden])': [node('', {children: {'.story-options button': [node('1Hear him', {rects: 1})]}})],
  '.story-speaker': [node('Old Smoke', {rects: 0})], '.story-speech': [node('Old Smoke' + 'A line from a talk long gone.', {rects: 0})],
}));
assert.equal(stale.line, '');
assert.equal(stale.speaker, '');

// A talk that is hidden (the game is paused, or none is open) is not on screen.
assert.equal(readScreen(page({})).screen, 'game');
assert.equal(readScreen(page({'.story-talk:not([hidden])': [node('', {rects: 0})]})).screen, 'game');

// The pause screen wins over a talk behind it, and the reading says why a talk key is refused.
const paused = readScreen(talkPage('Hello.', [], {'.pause-help': [node('ARROWS TO DRIVE')]}));
assert.equal(paused.screen, 'pause');
assert.match(paused.note, /Enter and Space/);
assert.equal(readScreen(talkPage('Hello.', [], {'.pause-help': [node('ARROWS TO DRIVE', {rects: 0})]})).screen, 'talk');

// The reader is sent to the page as text and must stand alone there.
assert.match(readScreenSource, /^\(function readScreen\(doc\)/);
assert.doesNotMatch(readScreenSource, /\bimport\b|\bchoiceCode\b|\btalkKey\b/);
const alone = new Function('document', 'return ' + readScreenSource)(talkPage('Alone.'));
assert.equal(alone.line, 'Alone.');

// Keys: the digits answer choices 1 to 9, Digit0 the tenth, and nothing else is a choice.
assert.deepEqual([1, 2, 9, 10].map(choiceCode), ['Digit1', 'Digit2', 'Digit9', 'Digit0']);
for (const bad of [0, 11, 1.5, NaN, undefined]) assert.throws(() => choiceCode(bad), /1 to 10/);
assert.deepEqual(['Enter', 'Space', 'Digit3', 'Digit0'].filter(talkKey), ['Enter', 'Space', 'Digit3', 'Digit0']);
assert.deepEqual(['ArrowUp', 'KeyW', 'Escape', 'KeyF'].filter(talkKey), []);

// The tool lists the new steps in its usage lines and refuses a talk key while the pause screen is up.
const tool = readFileSync(new URL('./hand-drive.mjs', import.meta.url), 'utf8');
for (const phrase of ['see ', 'talk:next', 'talk:pick:2', 'refused'])
  assert.ok(tool.includes(phrase), `hand-drive.mjs usage lines name ${phrase}`);
assert.match(tool, /Not sent: the pause screen is up/);
assert.match(tool, /talkKey\(code\)/);
assert.match(tool, /Digit0: 48/);

console.log('hand-drive talks: reading, choice keys and pause refusal ok');
