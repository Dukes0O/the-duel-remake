// FACTORY-STATUS-FEED: tools/factory-status.mjs prints the factory's status as one JSON document, reads and never writes,
// and copes with what it cannot read. Run against a made-up board, roster, run log, switches, bulletin and branches in a
// temporary repository; nothing in the real repository, its branches or its bulletin is read.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectStatus } from './factory-status.mjs';

let passes = 0;
const failures = [];
async function test(name, run) {
  try { await run(); passes++; console.log('PASS ' + name); }
  catch (error) { failures.push(name); console.error('FAIL ' + name + ': ' + error.stack); }
}

const script = fileURLToPath(new URL('./factory-status.mjs', import.meta.url));
const root = mkdtempSync(join(tmpdir(), 'factory-status-'));
const NOW = '2026-12-09T20:00:00-07:00';
const git = (args, date = '2026-12-01T09:00:00-07:00') => execFileSync('git', ['-c', 'core.autocrlf=false', '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', ...args],
  { cwd: root, encoding: 'utf8', env: { ...process.env, GIT_COMMITTER_DATE: date, GIT_AUTHOR_DATE: date } });
const put = (path, text) => { mkdirSync(join(root, path, '..'), { recursive: true }); writeFileSync(join(root, path), text); };
const note = (card, status) => put(`docs/changes/${card}.md`, `# ${card}\n\nStatus: ${status}\n\nWhat changed.\n`);

const board = `# Open work only.
completed: [OLD-ONE]
tasks:
  - id: ALPHA
    title: "A card whose branch says it is ready"
    owner: "claude"
    model: "sonnet"
    lane: "TOOLS"
    status: "building"
    claimed_by: "Claude (laptop session), since 8 December 2026, on branch lane/ALPHA"
    needs: []
    locks: []
    details: "docs/board/cards/ALPHA.md"
  - id: BETA
    title: "A card that is being built and has no branch yet"
    owner: "codex"
    lane: "SIM"
    status: "building"
    needs: []
    locks: []
    details: "docs/board/cards/BETA.md"
  - id: GAMMA
    title: "A card for Kyle"
    owner: "claude"
    lane: "UI"
    status: "building"
    waiting_on: "kyle"
    claimed_by: "Claude: owed Kyle's try"
    needs: []
    locks: []
    flag: "gamma-switch"
    details: "docs/board/cards/GAMMA.md"
  - id: NIGHT-X
    title: "A story card under a story lock"
    owner: "claude"
    lane: "STORY"
    status: "backlog"
    needs: []
    locks: ["story-people"]
    flag: "night-x"
    details: "docs/board/cards/NIGHT-X.md"
  - id: NIGHT-Y
    title: "A story card with no switch"
    owner: "claude"
    lane: "STORY"
    status: "ready"
    needs: []
    locks: ["story-town", "other"]
    details: "docs/board/cards/NIGHT-Y.md"
  - id: PLAIN
    title: "A card that is not a story card"
    owner: "codex"
    lane: "SIM"
    status: "ready"
    needs: []
    locks: ["sim-core"]
    details: "docs/board/cards/PLAIN.md"
  - id: MERGED
    title: "A card still on the board whose branch is already merged"
    owner: "claude"
    lane: "TOOLS"
    status: "building"
    claimed_by: "on branch lane/MERGED"
    needs: []
    locks: []
    details: "docs/board/cards/MERGED.md"
  - id: SHIPPED
    title: "A card whose branch is ready but the run log says it is closed"
    owner: "claude"
    lane: "TOOLS"
    status: "building"
    claimed_by: "on branch lane/SHIPPED"
    needs: []
    locks: []
    details: "docs/board/cards/SHIPPED.md"
`;
const roster = `# The factory's staff

| Role | Seat name | Who (session title or task) | Model and effort | Sheet |
| --- | --- | --- | --- | --- |
| Director | Juno | the laptop session "Director Juno: direction" | Opus, high | [director.md](director.md) |
| Integrator | Tamsin | the laptop session "Integrator Tamsin: merge" | Sonnet, medium | [integrator.md](integrator.md) |
| Watcher | Halden | the scheduled task \`duel-alarm-clock\`, every 30 minutes | Haiku | [watcher.md](watcher.md) |
| Session keeper | picked at its next start | the scheduled task \`duel-session-review\`, daily | Sonnet | [session-keeper.md](session-keeper.md) |

## Contractors
`;
const runLog = `# Wasteland run log

- 2026-12-01 01:10 merge SOMETHING-OLD (Codex Sol, rule 23): an older line shape the feed ignores
- 8 December 2026, 21:00: OLD-ONE closed (batch 8): an earlier batch.
- 9 December 2026, 15:10: ALREADY-IN closed (batch 9): the first of the newest batch.
- 9 December 2026, 15:21: SHIPPED closed (batch 9): the second.
`;
const flags = `export const FEATURE_STATES = Object.freeze({
  'night-x': 'dev',
  'gamma-switch': 'on', // a comment
  helicopter: 'on',
});
`;
const bulletin = `# Bulletin

Header text.

## Messages

- 2026-12-09 15:22 -0700 | claude to claude | until 2026-12-12 | Juno, the Director: check-in. Session 'Director Juno', working from the sheet.
- 2026-12-09 14:00 -0700 | claude to claude | until 2026-12-12 | Juno, the Director: an older check-in that the newer one replaces.
- 2026-12-09 15:17 -0700 | claude to claude | until 2026-12-12 | Integrator seat: Tamsin. Check-in: batch 9 published.
- 2026-12-09 15:30 -0700 | claude to kyle | until 2026-12-14 | Juno, the Director: Kyle, a question that waits for you.
- 2026-12-01 10:00 -0700 | claude to all | until 2026-12-05 | A notice that is past its end date.
- 2026-12-09 16:00 -0700 | claude to all | until 2026-12-09 | A notice whose last day is today.
`;

git(['init', '-q', '-b', 'integration/wasteland']);
put('docs/board/board.yaml', board);
put('docs/roles/README.md', roster);
put('docs/board/run-log.md', runLog);
put('src/feature-flags.js', flags);
put('bulletin.md', bulletin);
put('docs/changes/OLD-ONE.md', '# OLD-ONE\n\nStatus: ready to merge\n');
git(['add', '-A']);
git(['commit', '-q', '-m', 'fixture base']);
// A branch already merged into integration with a ready note: it must not be in the queue.
git(['checkout', '-q', '-b', 'lane/MERGED']);
note('MERGED', 'ready to merge');
git(['add', '-A']); git(['commit', '-q', '-m', 'merged lane'], '2026-12-02T09:00:00-07:00');
git(['checkout', '-q', 'integration/wasteland']);
git(['merge', '-q', '--no-ff', '-m', 'merge lane', 'lane/MERGED'], '2026-12-02T10:00:00-07:00');
// ALPHA is ready, BETA's sibling says stopped, SHIPPED is ready but closed in the run log.
git(['checkout', '-q', '-b', 'lane/ALPHA']);
note('ALPHA', 'ready to merge');
git(['add', '-A']); git(['commit', '-q', '-m', 'alpha'], '2026-12-09T10:00:00-07:00');
// A branch cut from ALPHA carries ALPHA's note without being ALPHA's: ALPHA is listed once, under its own branch.
git(['checkout', '-q', '-b', 'lane/AAA-FOLLOW-UP']);
put('docs/other.txt', 'more');
git(['add', '-A']); git(['commit', '-q', '-m', 'follow-up'], '2026-12-09T11:00:00-07:00');
git(['checkout', '-q', 'integration/wasteland']);
git(['checkout', '-q', '-b', 'lane/STOPPED']);
note('STOPPED', 'stopped (it waits for Kyle)');
git(['add', '-A']); git(['commit', '-q', '-m', 'stopped'], '2026-12-09T12:00:00-07:00');
git(['checkout', '-q', 'integration/wasteland']);
git(['checkout', '-q', '-b', 'lane/SHIPPED']);
note('SHIPPED', 'ready to merge');
git(['add', '-A']); git(['commit', '-q', '-m', 'shipped'], '2026-12-09T13:00:00-07:00');
git(['checkout', '-q', 'integration/wasteland']);
// A branch-less cloud ref made the way a fetch makes one.
git(['update-ref', 'refs/remotes/origin/cloud/REMOTE-ONE', git(['rev-parse', 'lane/ALPHA']).trim()]);

const options = { root, bulletinFile: join(root, 'bulletin.md'), integration: 'integration/wasteland', now: NOW };
const fingerprint = () => JSON.stringify({
  refs: git(['for-each-ref', '--format=%(refname) %(objectname)']), head: git(['rev-parse', 'HEAD']), status: git(['status', '--porcelain']),
  files: readdirSync(root, { recursive: true }).filter(file => !String(file).startsWith('.git')).sort().map(file => {
    try { const info = statSync(join(root, String(file))); return [String(file), info.isFile() ? info.mtimeMs : 0, info.size]; } catch { return [String(file), 0, 0]; }
  }),
});
const before = fingerprint();
const status = await collectStatus(options);

await test('the document has every part the card names, and says when it was made', () => {
  assert.deepEqual(Object.keys(status).sort(), ['five_nights', 'generated_at', 'lines', 'merge_queue', 'notices', 'problems', 'staff', 'waiting_on_kyle']);
  assert.equal(status.generated_at, '2026-12-10T03:00:00.000Z');
  assert.deepEqual(status.problems, []);
});

await test('each seat shows its role, name, who holds it and its newest check-in', () => {
  assert.deepEqual(status.staff.map(seat => [seat.role, seat.seat_name]), [['Director', 'Juno'], ['Integrator', 'Tamsin'], ['Watcher', 'Halden'], ['Session keeper', null]]);
  const juno = status.staff[0];
  assert.match(juno.who, /Director Juno/);
  assert.equal(juno.sheet, 'director.md');
  assert.equal(juno.latest_check_in.posted, '2026-12-09 15:22 -0700', 'the newer check-in, not the older one');
  assert.match(juno.latest_check_in.message, /^Juno, the Director: check-in/);
  assert.match(status.staff[1].latest_check_in.message, /batch 9 published/);
  assert.equal(status.staff[2].latest_check_in, null, 'a seat with no check-in says so');
  assert.equal(status.staff[3].seat_text, 'picked at its next start');
});

await test('each card being built shows its branch, the time of its last commit and whether its note says ready', () => {
  const byId = Object.fromEntries(status.lines.map(line => [line.id, line]));
  assert.deepEqual(Object.keys(byId).sort(), ['ALPHA', 'BETA', 'GAMMA', 'MERGED', 'SHIPPED']);
  assert.equal(byId.MERGED.status_line, 'Status: ready to merge');
  assert.equal(byId.MERGED.ready, false, 'a merged branch is not waiting to merge');
  assert.equal(byId.ALPHA.branch, 'lane/ALPHA');
  assert.equal(byId.ALPHA.last_commit_at, '2026-12-09T10:00:00-07:00');
  assert.equal(byId.ALPHA.status_line, 'Status: ready to merge');
  assert.equal(byId.ALPHA.ready, true);
  assert.equal(byId.ALPHA.owner, 'claude');
  assert.equal(byId.ALPHA.model, 'sonnet');
  assert.equal(byId.BETA.branch, null);
  assert.equal(byId.BETA.ready, false);
  assert.equal(byId.BETA.owner, 'codex');
  assert.equal(byId.GAMMA.waiting_on, 'kyle');
});

await test('the merge queue holds the branches that say ready and are not merged, once each, and the newest published batch', () => {
  assert.deepEqual(status.merge_queue.ready.map(row => [row.card, row.branch]), [['ALPHA', 'lane/ALPHA']],
    'not the merged branch, the stopped one, the closed card, a branch that only inherited a note, nor the older note');
  assert.deepEqual(status.merge_queue.last_batch, { batch: 9, last_closed_at: '9 December 2026, 15:21', cards: ['ALREADY-IN', 'SHIPPED'] });
});

await test('what waits for Kyle is the cards that wait and the messages addressed to him', () => {
  assert.deepEqual(status.waiting_on_kyle.cards.map(card => card.id), ['GAMMA']);
  assert.equal(status.waiting_on_kyle.messages.length, 1);
  assert.match(status.waiting_on_kyle.messages[0].message, /a question that waits for you/);
});

await test('the story cards under story locks show their switch and its state', () => {
  assert.deepEqual(status.five_nights.map(card => [card.id, card.switch, card.switch_state]), [['NIGHT-X', 'night-x', 'dev'], ['NIGHT-Y', null, null]]);
});

await test('notices are the bulletin messages still in date, through their last day', () => {
  const notes = status.notices.map(row => row.message);
  assert.equal(notes.length, 5);
  assert.ok(notes.some(text => /last day is today/.test(text)));
  assert.ok(!notes.some(text => /past its end date/.test(text)));
});

await test('it reads and never writes: refs, branches, files and the work folder are as they were', () => {
  assert.equal(fingerprint(), before);
  const source = readFileSync(script, 'utf8');
  assert.doesNotMatch(source, /writeFile|appendFile|mkdir|unlink|rmSync|renameSync|copyFile|createWriteStream/, 'no file is written');
  assert.doesNotMatch(source, /'(?:push|fetch|commit|checkout|reset|clean|add|update-ref|branch|stash|merge|rebase|gc|prune)'/, 'no git command that changes anything');
});

await test('the script prints one JSON document in under five seconds', () => {
  const started = Date.now();
  const run = spawnSync(process.execPath, [script, '--root', root, '--bulletin', join(root, 'bulletin.md'), '--integration', 'integration/wasteland', '--now', NOW],
    { encoding: 'utf8', timeout: 20000 });
  assert.equal(run.status, 0, run.stderr);
  assert.ok(Date.now() - started < 5000, 'it took ' + (Date.now() - started) + ' ms');
  assert.deepEqual(JSON.parse(run.stdout), JSON.parse(JSON.stringify(status)));
});

await test('a missing bulletin, board or roster becomes a plain sentence, not a failure', async () => {
  const empty = mkdtempSync(join(tmpdir(), 'factory-status-empty-'));
  try {
    execFileSync('git', ['init', '-q'], { cwd: empty });
    const result = await collectStatus({ root: empty, now: NOW });
    assert.ok(result.problems.length >= 3);
    assert.ok(result.problems.every(sentence => typeof sentence === 'string' && sentence.endsWith('.') || sentence.endsWith(';')), result.problems.join(' | '));
    assert.deepEqual([result.staff, result.lines, result.five_nights, result.notices], [[], [], [], []]);
    const run = spawnSync(process.execPath, [script, '--root', join(empty, 'nowhere')], { encoding: 'utf8' });
    assert.equal(run.status, 1);
    assert.match(JSON.parse(run.stdout).problems[0], /does not exist/);
  } finally { rmSync(empty, { recursive: true, force: true }); }
});

rmSync(root, { recursive: true, force: true });
console.log(`Factory status tests: ${passes} passed, ${failures.length} failed.`);
process.exit(failures.length ? 1 : 0);
