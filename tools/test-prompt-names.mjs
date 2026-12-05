import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseAst} from 'rolldown/parseAst';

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

function findings(source) {
  const hits = [];
  const pending = [parseAst(source)];
  while (pending.length) {
    const node = pending.pop();
    const words = node.type === 'TemplateElement' ? node.value.cooked : staticString(node);
    if (typeof words === 'string') {
      for (const match of words.matchAll(hardCoded)) hits.push({offset: node.start, words: match[0]});
      continue;
    }
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) {
        for (const item of child) if (item?.type) pending.push(item);
      } else if (child?.type) pending.push(child);
    }
  }
  return hits;
}

function* sources(dir, relative = '') {
  for (const entry of readdirSync(dir, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
    const name = relative + entry.name;
    // The Lab exemption is for src/lab, even if another area has a lab folder.
    if (entry.isDirectory() && name !== 'lab') yield* sources(join(dir, entry.name), name + '/');
    if (entry.isFile() && /\.[cm]?js$/.test(name)) yield [name, readFileSync(join(dir, entry.name), 'utf8')];
  }
}

assert.equal(findings('const p = "Hold F to get out.";').length, 1);
assert.equal(findings('const p = "Hold down Shift to tuck on the inrun.";').length, 1);
assert.equal(findings('const p = `Hold down ${name} to tuck on the inrun.`;').length, 0);
assert.equal(findings('const p = "<kbd>ENTER</kbd> to cruise.";').length, 1);
assert.equal(findings('const p = `Press ${name} to hook`; // Press H to hook').length, 0);
assert.equal(findings('const p = `F · ${weapon}`;').length, 1);
assert.equal(findings('const p = `${use} · ${weapon}`;').length, 0);
assert.equal(findings('const key = "KeyF"; const p = "Hold a steady line.";').length, 0);

assert.equal(findings('const p = "H hooks a crate.";').length, 1);
assert.equal(findings('const p = "I was a driver.";').length, 0);
assert.equal(findings('const p = "Hold " + "F" + " to get out.";').length, 1);
assert.equal(findings('const p = "<kbd>" + "F" + "</kbd>";').length, 1);
assert.equal(findings('const p = "Hold " + label + " to get out.";').length, 0);
assert.deepEqual(findings('const p = "Push into the pile with W to fill the bucket.";').map(hit => hit.words), ['with W']);
assert.deepEqual(findings('const p = "Use W, A, S and D to drive.";').map(hit => hit.words), ['W, A, S and D']);
assert.deepEqual(findings('const p = "Move the outline with W, A, S and D.";').map(hit => hit.words), ['W, A, S and D']);
assert.deepEqual(findings('const p = "Steer with A, D.";').map(hit => hit.words), ['with A']);
assert.deepEqual(findings('const p = "Lift the boom with W, S";').map(hit => hit.words), ['with W']);
assert.equal(findings('const p = `Push into the pile with ${forward} to fill the bucket.`;').length, 0);
assert.equal(findings('const p = `Use ${directions} to drive.`;').length, 0);

// Existing debt by path and maximum count. When migrating a file, lower its
// limit or remove the row. CTRL-PROMPTS-REST owns the remaining conversions.
const remaining = new Map([
  ['bowl/bowl-lines.js', 2],
  ['bowl/bowl-screens.js', 1],
  ['controls-help.js', 2],
  ['convoy-prompt.js', 3],
  ['deep/deep-phone-lines.js', 4], // Verbatim recordings. The HUD formats their controller captions.
  ['heli/heli-radio-lines.js', 2],
  ['heli/pilot-map-view.js', 1],
  ['lessons/drive-lesson-ui.js', 1],
  ['screen-arena.js', 8],
  ['screen-hud.js', 2],
  ['screen-menu.js', 3],
  ['story/board-lines.js', 3],
  ['story/ember-lines.js', 4],
  ['story/far-lines.js', 2],
  ['story/iron-lines.js', 4],
  ['story/mission-board-briefing.js', 2],
  ['story/rail-lines.js', 4],
  ['story/sea-lines.js', 1],
  ['story/talk-view.js', 1],
  ['town/content/jobs.js', 3],
  ['town/content/lines.js', 1],
  ['town/ui/town-mission-card.js', 2],
  ['town/ui/town-wasteland-map.js', 1],
  ['world/jobs/brand-rule.js', 1],
  ['world/jobs/night-2.js', 1],
  ['world/jobs/steps/douse.js', 1],
  ['world/jobs/steps/repair.js', 1],
  ['world/open/content/home-ground.js', 33],
  ['world/open/content/home-timber.js', 6],
  ['world/open/home-collection-recovery.js', 3],
  ['world/open/home-collection-rule.js', 7],
  ['world/open/home-deeds-rule.js', 8],
  ['world/open/home-filter-rule.js', 14],
  ['world/open/home-grow-rule.js', 1],
  ['world/open/home-mule-rule.js', 12],
  ['world/open/home-mule-two-rule.js', 23],
  ['world/open/home-raidout-rule.js', 3],
  ['world/open/home-timber-rule.js', 2],
  ['world/open/home-vane-rule.js', 1],
  ['world/open/looks/home-ground-look.js', 1],
  ['world/open/parts/home.js', 10],
  ['world/open/parts/mission-board.js', 1],
  ['yard-things-to-try.js', 1],
]);
const failure = [];
let count = 0;
let files = 0;
for (const [name, source] of sources(fileURLToPath(new URL('../src/', import.meta.url)))) {
  const hits = findings(source);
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
