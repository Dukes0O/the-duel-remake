import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseAst} from 'rolldown/parseAst';
import {INPUT_CONTEXTS, inputActions} from '../src/input-contexts.js';

// Count hard-coded control instructions in strings and markup, including the
// static parts of templates. Comments, input codes and translated labels
// inserted by the formatter do not name a control on screen.
const key = String.raw`(?:[A-Z0-9]|Esc(?:ape)?|ENTER|Enter|SPACE(?:BAR)?|Space(?:bar)?|SHIFT|Shift|Tab|[Aa]rrow keys|[Ll]eft.click|[Rr]ight.click|(?:the )?(?:left|right) mouse button)`;
const hardCoded = new RegExp([
  String.raw`<(?:kbd)\b[^>]*>\s*${key}\s*</kbd>`,
  String.raw`\b(?:[Pp]ress|PRESS|[Hh]old(?: down)?|HOLD(?: DOWN)?|[Tt]ap|TAP|[Rr]elease|RELEASE)\s+${key}(?=\s+(?:to|TO|for|FOR|again|first|at|and|beside|by|or|near|until)\b|[.!?;,:)]|$)`,
  String.raw`\b${key}\s+(?:to|TO|for|FOR)\s+(?:hook|pour|spray|pause|help|jump|boost|sprint|fire|exit|leave|open|close|talk|enter|walk|drive|steer|use|dig|build|return|release|get)\b`,
  String.raw`\b[A-Z]\s*/\s*[A-Z](?:\s*/\s*[A-Z])?\s*:\s*(?:move|turn|sidestep|walk|drive|steer)\b`,
  String.raw`^[A-Z]\s+·\s*$`,
  String.raw`(?:^|[.!?]\s+)[A-Z]\s+(?!(?:was|has)\b)[a-z]{2,}s(?=\s+(?:a|an|the|your|it|them)\b)`,
  // A list that ends in "and" is left to the list rule below, so it is counted once. Any other list is still counted here.
  String.raw`\bwith\s+[A-Z](?!(?:,\s*[A-Z])+,?\s+and\s+[A-Z]\b)(?=\s+to\b|[.,;!?)]|$)`,
  String.raw`\b[A-Z](?:,\s*[A-Z])+(?:,?\s+and\s+[A-Z])\b`,
].join('|'), 'g');

function staticString(node) {
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
  if (node.type !== 'BinaryExpression' || node.operator !== '+') return null;
  const left = staticString(node.left), right = staticString(node.right);
  return left === null || right === null ? null : left + right;
}

const knownKeys = new Set([...Object.keys(INPUT_CONTEXTS), 'ski'].flatMap(context =>
  Object.values(inputActions(context, true) ?? {}).flatMap(binding => binding.keyboard)));

function invalidAction(node) {
  if (node.type !== 'CallExpression' || node.callee.name !== 'controlKey') return false;
  const [context, action, key] = node.arguments.map(arg => arg.type === 'Literal' ? arg.value : undefined);
  const actionExists = context === 'play' && action === 'interact' ||
    typeof context === 'string' && typeof action === 'string' && Object.hasOwn(inputActions(context, true) ?? {}, action);
  return !knownKeys.has(key) && (!actionExists || node.arguments.length > 2 && key !== '');
}

function findings(source, scanCopy = true) {
  const hits = [], invalid = [];
  const pending = [parseAst(source)];
  while (pending.length) {
    const node = pending.pop();
    if (invalidAction(node)) invalid.push(node.start);
    const words = node.type === 'TemplateElement' ? node.value.cooked : staticString(node);
    if (typeof words === 'string') {
      if (scanCopy) for (const match of words.matchAll(hardCoded)) hits.push({offset: node.start, words: match[0]});
      continue;
    }
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) {
        for (const item of child) if (item?.type) pending.push(item);
      } else if (child?.type) pending.push(child);
    }
  }
  return {hits, invalid};
}

function* sources(dir, relative = '') {
  for (const entry of readdirSync(dir, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
    const name = relative + entry.name;
    // All directories validate action ids. Only the root Lab is exempt from hard-coded copy counts.
    if (entry.isDirectory()) yield* sources(join(dir, entry.name), name + '/');
    if (entry.isFile() && /\.[cm]?js$/.test(name)) yield [name, readFileSync(join(dir, entry.name), 'utf8')];
  }
}

const hardCodedCopy = source => findings(source).hits;
assert.equal(findings('controlKey("play", "interact")').invalid.length, 0);
assert.equal(findings('controlKey("foot", "us")').invalid.length, 1);
assert.equal(findings('controlKey("menu", "menu-back", "KeyB")').invalid.length, 0);
assert.equal(findings('controlKey("foot", "us", "KeyF")').invalid.length, 1);
assert.equal(findings('controlKey("scoped", "back", "KeeyB")', false).invalid.length, 1);

assert.equal(hardCodedCopy('const p = "Hold F to get out.";').length, 1);
assert.equal(hardCodedCopy('const p = "Hold down Shift to tuck on the inrun.";').length, 1);
assert.equal(hardCodedCopy('const p = `Hold down ${name} to tuck on the inrun.`;').length, 0);
assert.equal(hardCodedCopy('const p = "<kbd>ENTER</kbd> to cruise.";').length, 1);
assert.equal(hardCodedCopy('const p = `Press ${name} to hook`; // Press H to hook').length, 0);
assert.equal(hardCodedCopy('const p = `F · ${weapon}`;').length, 1);
assert.equal(hardCodedCopy('const p = `${use} · ${weapon}`;').length, 0);
assert.equal(hardCodedCopy('const key = "KeyF"; const p = "Hold a steady line.";').length, 0);

assert.equal(hardCodedCopy('const p = "H hooks a crate.";').length, 1);
assert.equal(hardCodedCopy('const p = "I was a driver.";').length, 0);
assert.equal(hardCodedCopy('const p = "Hold " + "F" + " to get out.";').length, 1);
assert.equal(hardCodedCopy('const p = "<kbd>" + "F" + "</kbd>";').length, 1);
assert.equal(hardCodedCopy('const p = "Hold " + label + " to get out.";').length, 0);
assert.deepEqual(hardCodedCopy('const p = "Push into the pile with W to fill the bucket.";').map(hit => hit.words), ['with W']);
assert.deepEqual(hardCodedCopy('const p = "Use W, A, S and D to drive.";').map(hit => hit.words), ['W, A, S and D']);
assert.deepEqual(hardCodedCopy('const p = "Move the outline with W, A, S and D.";').map(hit => hit.words), ['W, A, S and D']);
assert.deepEqual(hardCodedCopy('const p = "Steer with A, D.";').map(hit => hit.words), ['with A']);
assert.deepEqual(hardCodedCopy('const p = "Lift the boom with W, S";').map(hit => hit.words), ['with W']);
assert.equal(hardCodedCopy('const p = `Push into the pile with ${forward} to fill the bucket.`;').length, 0);
assert.equal(hardCodedCopy('const p = `Use ${directions} to drive.`;').length, 0);

// Existing debt by path and maximum count. When migrating a file, lower its
// limit or remove the row. CTRL-PROMPTS-REST owns the remaining conversions.
const remaining = new Map([
  ['bowl/bowl-lines.js', 2], // Verbatim Rex speech; the Bowl supplies its active-control captions separately.
  ['bowl/bowl-screens.js', 1], // The original illustrated Rex walkthrough repeats the keyboard reference.
  ['convoy-prompt.js', 1], // The original cross-device hint shown with controller setup off.
  ['deep/deep-phone-lines.js', 4], // Verbatim recordings. The HUD formats their controller captions.
  ['heli/heli-radio-lines.js', 2], // Verbatim recordings; the flight HUD formats their controller captions.
  ['lessons/drive-lesson-ui.js', 1], // The original keyboard-only lesson readout; Preview courses build their own prompts.
  ['screen-menu.js', 3], // The legacy main-menu keyboard reference, outside the flight and story screens.
  ['yard-things-to-try.js', 1], // The Yard’s written Things to Try list gives the keyboard shortcut as a reference.
]);
const failure = [];
let count = 0;
let files = 0;
for (const [name, source] of sources(fileURLToPath(new URL('../src/', import.meta.url)))) {
  const {hits, invalid} = findings(source, !name.startsWith('lab/'));
  for (const offset of invalid) failure.push(`${name}:${source.slice(0, offset).split('\n').length}: controlKey needs an action in its input set or an explicit key code`);
  const limit = remaining.get(name) ?? 0;
  remaining.delete(name);
  count += hits.length;
  if (hits.length) files++;
  if (hits.length !== limit) {
    const detail = hits.map(hit => (source.slice(0, hit.offset).split('\n').length) + ' ' + hit.words).join(', ');
    failure.push(`${name}: ${hits.length} / ${limit} hard-coded controls${detail ? ' (' + detail + ')' : ''}`);
  }
}
for (const path of remaining.keys()) failure.push(path + ' is gone. Remove it from the list.');
assert.equal(failure.length, 0, failure.join('\n'));
console.log(`Prompt names: ${count} existing exceptions in ${files} files. Every new instruction must take its control name from the table.`);
