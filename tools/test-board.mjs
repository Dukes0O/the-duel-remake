import {rmSync} from 'node:fs';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdirSync, mkdtempSync, cpSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { COMPLETED_FILE, DONE, OPEN, OWNERS, ownerOf, orphanCards, parseBoard, parseCompleted, readCloudRegister, workSplit,
  BULLETIN_HEAD, addMessage, clockFromIdent, dropMessages, liveMessages, parseBulletin, trimBulletin } from './board.mjs';
import { stampLine } from './new-line-cards.mjs';

// The work board stays pullable: every card is well formed, and Codex is
// never offered a card that belongs to Claude or Kyle.
let checks = 0;
const check = (value, message) => { assert.ok(value, message); checks++; };
const text = readFileSync(new URL('../docs/board/board.yaml', import.meta.url), 'utf8');
const completedText = readFileSync(new URL('../' + COMPLETED_FILE, import.meta.url), 'utf8');
const cards = parseBoard(text, { completedText });
const ids = cards.map(card => card.id);

check(cards.length > 0, `the open board parses (${cards.length} cards)`);
check(cards.every(card => OPEN.has(card.status)), 'finished cards leave the open board');
check(cards.completed instanceof Set, 'removed completed prerequisites remain explicit');
// BOARD-SLIM: the closed ids live in docs/board/completed.txt, one a line, not in a line of board.yaml.
check(!/^completed:/m.test(text), 'board.yaml holds no completed line; the closed ids are in docs/board/completed.txt');
{
  const closed = parseCompleted(completedText);
  check(closed.length > 0 && closed.length === new Set(closed).size, 'completed.txt lists each closed id once');
  check(closed.every(id => /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id)), 'completed.txt holds one plain id a line');
  check(closed.every(id => !ids.includes(id)), 'a closed id is not also an open card');
  check(cards.completed.has(closed[0]) && cards.completed.size === closed.length, 'the parser reads the file into the settled set');
  check(parseCompleted('# note\nA-1  # why\n\nB-2\r\n').join() === 'A-1,B-2', 'comments and blank lines are ignored');
  check(parseBoard('completed: [X-1]\ntasks:\n', { completedText: 'Y-2\n' }).completed.size === 2, 'a completed line in the text and the file both count');
}
// BOARD-ORPHAN-CHECK: no card file without a board entry or a completed id, and no closed card's file left behind.
{
  const files = readdirSync(new URL('../docs/board/cards', import.meta.url)).filter(name => name.endsWith('.md')).map(name => name.slice(0, -3));
  const faults = orphanCards(files, ids, parseCompleted(completedText));
  check(faults.length === 0, 'every card file is on the board or in completed.txt, and no closed card keeps its file' + (faults.length ? ':\n  ' + faults.join('\n  ') : ''));
  const sample = orphanCards(['A-1', 'B-2', 'C-3'], ['A-1'], ['B-2']);
  check(sample.length === 2 && /^B-2: .*closed.*delete the file/.test(sample[0]) && /^C-3: .*no entry on the board/.test(sample[1]),
    'a fault names the card and says whether it is closed or has no entry');
  check(orphanCards(['A-1'], ['A-1'], []).length === 0, 'an open card with a file is fine');
}
// CLOUD-REGISTER: each line of docs/board/cloud.md names a card on the board or in completed.txt, a cloud/<CARD> branch of the same name, and is not listed twice.
{
  const rows = readCloudRegister(readFileSync(new URL('../docs/board/cloud.md', import.meta.url), 'utf8'));
  const closedIds = parseCompleted(completedText);
  check(rows.length > 0, 'the cloud register lists the cloud sessions running');
  const written = readFileSync(new URL('../docs/board/cloud.md', import.meta.url), 'utf8').split(/\r?\n/).filter(line => /^- /.test(line));
  check(written.length === rows.length, 'every register line follows the form (a line that does not would never be watched)');
  check(rows.every(row => ids.includes(row.card) || closedIds.includes(row.card)), 'each cloud register line names a card on the board or in completed.txt');
  check(rows.every(row => row.branch === 'cloud/' + row.card) && new Set(rows.map(row => row.card)).size === rows.length, 'each line names cloud/<CARD>, once');
  check(readCloudRegister('- A-1 | cloud/A-1 | session: x | started: 2026-12-11 | by: y\n- bad line\n').length === 1, 'a line that does not follow the form is not read');
}
// The default view is one short line a card; --full keeps every title.
{
  const run = flags => spawnSync(process.execPath, [fileURLToPath(new URL('./board.mjs', import.meta.url)), '--no-fetch', ...flags], { encoding: 'utf8', windowsHide: true });
  const short = run([]), full = run(['--full']);
  check(short.status === 0 && full.status === 0, 'board.mjs runs in both views');
  check(short.stdout.length < full.stdout.length, 'the default view is shorter than --full');
  check(short.stdout.split('\n').every(line => line.length <= 160), 'no line of the default view runs past 160 characters');
}
const yaml = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['-c', 'import json,sys,yaml; print(json.dumps(yaml.safe_load(sys.stdin.read())))'], {input:text,encoding:'utf8',windowsHide:true});
assert.equal(yaml.status, 0, 'the board loads as standard YAML: '+yaml.stderr);
assert.equal(JSON.parse(yaml.stdout).tasks.length,cards.length);
checks+=2;
for(const card of cards)check(card.details&&existsSync(new URL('../'+card.details,import.meta.url)),`${card.id} has its own detail note`);
check(new Set(ids).size === ids.length, 'card ids are unique');
check((text.match(/^  - id: /gm) || []).length === cards.length, 'every card entry is read');
for (const card of cards) {
  check(DONE.has(card.status) || OPEN.has(card.status), `${card.id} has a known status (${card.status})`);
  // Needs name cards, or Kyle's standing decisions D1, D2 ... in SPEC.md.
  for (const need of card.needs) check(ids.includes(need) || cards.completed.has(need) || /^D\d+$/.test(need), `${card.id} needs an existing card or decision (${need})`);
  if (card.owner) {
    const owner = String(card.owner).toLowerCase();
    check(OWNERS.has(owner) || /^(kyle|claude|codex|future)/.test(owner), `${card.id} has a known owner`);
  }
  if (card.waiting_on) check(['claude', 'kyle'].includes(card.waiting_on), `${card.id} waits on Claude or Kyle`);
  if (ownerOf(card) === 'claude' && ['building', 'in-progress', 'active', 'review'].includes(card.status))
    check(!!card.claimed_by, `${card.id}: Claude's work in progress says who and since when`);
}

const split = workSplit(cards);
const offered = new Set(split.codexCanStart.map(item => item.id));
check([...offered].every(id => ownerOf(cards.find(card => card.id === id)) === 'codex'),
  'Codex is only offered Codex cards');
check(![...offered].some(id => cards.find(card => card.id === id).waiting_on),
  'a card waiting on a review or go-ahead is not offered');
check(split.codexCanStart.every(item => item.blockedBy.length === 0), 'offered cards have every need done');

// The rules on a tiny board.
const tiny = parseBoard(`tasks:
  - id: A
    title: "Done thing"
    status: merged
  - id: B
    title: "Codex next"
    status: ready
    needs: [A]
  - id: C
    title: "Claude's"
    owner: claude
    status: ready
    needs: []
  - id: D
    title: "Blocked by B"
    owner: codex
    status: ready
    needs: [B]
  - id: E
    title: "Claude working"
    owner: Claude
    status: building
    claimed_by: "Claude, today"
  - id: F
    title: "Needs a go-ahead"
    owner: claude
    status: ready
    waiting_on: kyle
`);
const tinySplit = workSplit(tiny);
assert.deepEqual(tinySplit.codexCanStart.map(item => item.id), ['B']);
assert.deepEqual(tinySplit.codexWaiting.map(item => item.id), ['D']);
assert.deepEqual(tinySplit.claudeWorking.map(item => item.id), ['E']);
assert.deepEqual(tinySplit.claudeNext.map(item => item.id), ['C', 'F']);
assert.deepEqual(tinySplit.waitingOnKyle.map(item => item.id), ['F']);
checks += 5;


// Removed completed cards still settle dependencies; unknown ids cannot unlock work.
const lean = parseBoard(`completed: [DONE-1]
tasks:
  - id: HOLDER
    title: "Course lock holder"
    owner: codex
    status: building
    locks: [circuit-registry, reference-laps]
  - id: NEXT
    title: "Another course"
    owner: codex
    status: ready
    needs: [DONE-1]
    locks: [circuit-registry]
  - id: FREE
    title: "Independent feature"
    owner: codex
    status: ready
    needs: [DONE-1]
    locks: [save-shape]
  - id: UNKNOWN
    title: "Unknown prerequisite"
    status: ready
    needs: [MISSING]
  - id: REVIEW
    title: "Waiting for Claude"
    status: building
    waiting_on: claude
    locks: [save-shape]
`);
assert.deepEqual(workSplit(lean).codexCanStart.map(row=>row.id),['FREE']);
assert.deepEqual(workSplit(lean).waitingOnLocks.map(row=>[row.id,row.lockedBy]),[['NEXT',[{lock:'circuit-registry',holder:'HOLDER'}]]]);
assert.deepEqual(workSplit(lean).codexWaiting.map(row=>row.id),['UNKNOWN']);
const doneHolder=parseBoard(`completed: [DONE-1]
tasks:
  - id: NEXT
    status: ready
    needs: [DONE-1]
    locks: [circuit-registry]
`);
assert.deepEqual(workSplit(doneHolder).codexCanStart.map(row=>row.id),['NEXT']);
checks+=4;

// A claimant must acquire all of its locks before it holds any of them.
const collision=parseBoard(`tasks:
  - id: A
    owner: codex
    status: building
    locks: [X]
  - id: B
    owner: claude
    status: building
    claimed_by: Claude
    locks: [X, Y]
  - id: C
    owner: codex
    status: ready
    locks: [Y]
`);
const collisionSplit=workSplit(collision);
assert.deepEqual(collisionSplit.codexWorking.map(row=>row.id),['A']);
assert.deepEqual(collisionSplit.claudeWorking,[]);
assert.deepEqual(collisionSplit.waitingOnLocks.map(row=>[row.id,row.lockedBy]),[['B',[{lock:'X',holder:'A'}]]]);
assert.deepEqual(collisionSplit.codexCanStart.map(row=>row.id),['C']);
checks+=4;

// Run the same board checks on an isolated copy, without recursively stamping.
// These file fixtures require Windows Recycle Bin cleanup. Pure board checks
// above remain portable; cloud lanes report this laptop-only coverage as unrun.
if (!process.env.DUEL_STAMP_FIXTURE && process.platform === 'win32') {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const scratch = resolve(root, '.qa-dist');
  mkdirSync(scratch, { recursive: true });
  const fixture = mkdtempSync(join(scratch, 'line-stamp-'));
  const quiet = { root: fixture, log: () => {} };
  const snapshot = () => {
    const files = {};
    const walk = path => {
      for (const item of readdirSync(join(fixture, path), { withFileTypes: true })) {
        const next = join(path, item.name);
        if (item.isDirectory()) walk(next);
        else files[next] = readFileSync(join(fixture, next), 'utf8');
      }
    };
    walk('');
    return files;
  };
  try {
    cpSync(join(root, 'docs/board'), join(fixture, 'docs/board'), { recursive: true });
    cpSync(join(root, 'docs/FACTORY.md'), join(fixture, 'docs/FACTORY.md'));
    mkdirSync(join(fixture, 'tools'));
    for (const name of ['board.mjs', 'test-board.mjs', 'new-line-cards.mjs'])
      cpSync(join(root, 'tools', name), join(fixture, 'tools', name));
    const before = snapshot();
    const preview = [];
    stampLine(['course', 'test-coast', 'Test "Coast": #1', '--dry-run'], { root: fixture, log: text => preview.push(text) });
    assert.deepEqual(snapshot(), before, 'dry run writes no file or directory');
    check(preview.join('\n').includes('TEST-COAST-C7'), 'dry run lists planned cards');
    // A model number is a word: nissan-skyline-gtr-r34 stamps, but an id cannot start with a digit.
    stampLine(['car', 'test-car-r34', 'Test R34', '--dry-run'], { root: fixture, log: () => {} });
    for (const id of ['Upper', '../escape', 'bad_id', '-bad', 'bad-', 'bad--id', '', '9lives']) {
      assert.throws(() => stampLine(['course', id, 'Invalid'], quiet), /Id must/);
      assert.deepEqual(snapshot(), before, 'invalid id changes no files');
      checks++;
    }
    for (const id of ['con', 'prn', 'aux', 'nul']) {
      assert.throws(() => stampLine(['course', id, 'Invalid'], quiet), /reserved Windows/);
      assert.deepEqual(snapshot(), before, 'reserved filename refuses before any write');
      checks++;
    }
    const graphs = {
      course: [[], [], [2], [1], [2, 4], [3, 5], [6]],
      car: [[], [1], [2], [], [], [3, 4, 5], [6]],
    };
    for (const [kind, graph] of Object.entries(graphs)) {
      const id = kind === 'course' ? 'test-coast' : 'test-car';
      const prefix = kind === 'course' ? 'C' : 'V';
      const args = [kind, id, 'Test "Name": #1'];
      const rows = stampLine(args, quiet);
      check(rows.every(row => row.status === 'backlog'), 'default leaves all stages in backlog');
      const parsed = parseBoard(readFileSync(join(fixture, 'docs/board/board.yaml'), 'utf8'));
      for (let index = 0; index < 7; index++) {
        const row = parsed.find(row => row.id === `${id.toUpperCase()}-${prefix}${index + 1}`);
        assert.deepEqual(row.needs, graph[index].map(n => `${id.toUpperCase()}-${prefix}${n}`));
        assert.equal(row.owner, (kind === 'course' && index === 5) || index === 6 ? 'claude' : 'codex');
        const detail = readFileSync(join(fixture, row.details), 'utf8');
        check(detail.includes(rows[index].gate) && detail.includes('## Prerequisites and graph'), 'card includes gate and graph');
      }
      const folder = kind === 'course' ? 'docs/courses' : 'docs/cars';
      const packet = join(fixture, folder, `${id}.md`);
      const contents = readFileSync(packet, 'utf8');
      assert.equal((contents.match(/^## \d+\./gm) || []).length, 10);
      check(contents.includes('fire bucket') && contents.includes('Claude must'), 'packet retains wrapped checklist text and approval prerequisite');
      const stamped = snapshot();
      assert.throws(() => stampLine(args, quiet), /already exists/);
      assert.deepEqual(snapshot(), stamped, 'duplicate refusal writes nothing');
      checks++;
      const readyId = `${id}-ready`;
      const readyPacket = join(fixture, folder, `${readyId}.md`);
      writeFileSync(readyPacket, 'Claude approved this packet.\n');
      const ready = stampLine([kind, readyId, 'Ready line', '--ready'], quiet);
      assert.deepEqual(ready.filter(row => row.status === 'ready').map(row => row.number), kind === 'course' ? [1, 2] : [1, 4, 5]);
      assert.equal(readFileSync(readyPacket, 'utf8'), 'Claude approved this packet.\n');
      checks += 2;
    }
    // Collision in the final stage must refuse the whole operation, including packet creation.
    for (const completed of [false, true]) {
      const boardPath = join(fixture, 'docs/board/board.yaml');
      const original = readFileSync(boardPath, 'utf8');
      const donePath = join(fixture, COMPLETED_FILE), doneOriginal = readFileSync(donePath, 'utf8');
      if (completed) writeFileSync(donePath, doneOriginal + 'COLLISION-C7\n');
      else writeFileSync(boardPath, original + '\n  - id: COLLISION-C7\n    status: backlog\n');
      const colliding = snapshot();
      assert.throws(() => stampLine(['course', 'collision', 'Collision'], quiet), /already exists/);
      assert.deepEqual(snapshot(), colliding);
      writeFileSync(boardPath, original); writeFileSync(donePath, doneOriginal);
      checks++;
    }
    writeFileSync(join(fixture, 'docs/board/cards/ORPHAN-V7.md'), 'Keep this original.');
    const orphan = snapshot();
    assert.throws(() => stampLine(['car', 'orphan', 'Orphan'], quiet), /already exists/);
    assert.deepEqual(snapshot(), orphan);
    checks++;
    rmSync(join(fixture, 'docs/board/cards/ORPHAN-V7.md'));   // the fixture's own test-board run checks that every card file has a board entry
    const validated = spawnSync(process.execPath, [join(fixture, 'tools/test-board.mjs')], {
      encoding: 'utf8', windowsHide: true, env: { ...process.env, DUEL_STAMP_FIXTURE: '1' },
    });
    assert.equal(validated.status, 0, validated.stdout + validated.stderr);
    checks++;
    const cli = spawnSync(process.execPath, [join(fixture, 'tools/new-line-cards.mjs'), 'car', 'test-car', 'Duplicate'], { encoding: 'utf8', windowsHide: true });
    check(cli.status !== 0 && cli.stderr.includes('already exists'), 'CLI duplicate exits nonzero');
  } finally {
    assert.ok(fixture.startsWith(scratch + '\\') && /^line-stamp-[a-zA-Z0-9]+$/.test(fixture.slice(scratch.length + 1)));
    rmSync(fixture, {recursive: true, force: true, maxRetries: 5, retryDelay: 200});
  }
}

if (!process.env.DUEL_STAMP_FIXTURE && process.platform !== 'win32')
  console.log('Line stamp file fixtures: not run here; require Windows Recycle Bin cleanup.');

// The bulletin: messages keep their order, run out after their end date, and a post drops the stale ones.
{
  // Clocks on the laptop's zone, seven hours behind UTC all year.
  const laptop = (day, hour, minute) => ({ms: Date.UTC(2026, 11, day, hour + 7, minute), offset: -420});
  const sixth = laptop(6, 22, 50), thirteenth = laptop(13, 23, 59), fourteenth = laptop(14, 0, 1);
  assert.deepEqual(clockFromIdent('Someone <someone@example.com> 1765086000 -0700'), {ms: 1765086000000, offset: -420});
  check(clockFromIdent('no time here') === null, 'an ident without a time gives no clock');
  const first = addMessage('', {from: 'claude', to: 'all', message: 'Codex reads the board  twice a day\nuntil Friday.', now: sixth});
  check(first.startsWith(BULLETIN_HEAD), 'a new bulletin starts with its heading');
  const [row] = parseBulletin(first);
  assert.deepEqual(row, {posted: '2026-12-06 22:50 -0700', from: 'claude', to: 'all', until: '2026-12-13',
    message: 'Codex reads the board twice a day until Friday.'});
  checks++;
  const second = addMessage(first, {from: 'codex', to: 'claude', message: 'A pipe | inside stays.', days: 1, now: sixth});
  assert.deepEqual(parseBulletin(second).map(item => item.from), ['claude', 'codex']);
  check(parseBulletin(second)[1].message === 'A pipe | inside stays.' && parseBulletin(second)[1].until === '2026-12-07',
    'a message keeps its words and its own end date');
  check(liveMessages(parseBulletin(second), thirteenth).length === 1, 'a message is shown up to and including its end date');
  check(liveMessages(parseBulletin(second), fourteenth).length === 0, 'a message past its end date is not shown');
  const later = addMessage(second, {from: 'kyle', to: 'codex', message: 'Next week.', now: fourteenth});
  assert.deepEqual(parseBulletin(later).map(item => item.from), ['kyle'], 'a post drops the messages past their end date');
  checks++;
  check(trimBulletin(second, fourteenth) === BULLETIN_HEAD, 'trimming an all-stale bulletin leaves its heading');
  check(trimBulletin(second, sixth) === second, 'trimming keeps every message still in date');
  check(parseBulletin('- 2026-12-06 21:40 | claude to all | until 2026-12-11 | An older line.').length === 1,
    'a line written before times carried their offset still reads');
  check(parseBulletin(addMessage('', {from: 'codex', to: 'claude', message: 'From the cloud.', now: {ms: Date.UTC(2026, 11, 7, 5, 50), offset: 0}}))[0].posted === '2026-12-07 05:50 +0000',
    'a post from a machine on UTC carries its own offset');
  for (const bad of [{from: 'all', to: 'codex'}, {from: 'someone', to: 'codex'}, {from: 'claude', to: 'nobody'},
    {from: 'claude', to: 'codex', message: '   '}, {from: 'claude', to: 'codex', days: 0}, {from: 'claude', to: 'codex', days: 31},
    {from: 'claude', to: 'codex', days: Number('two')}])
    assert.throws(() => addMessage(first, {message: 'Words.', now: sixth, ...bad}), /message|days/);
  checks++;
}

// BULLETIN-TIDY: seats post under their own names, a check-in lasts a day by default, and messages come off by number.
{
  const now = { ms: Date.UTC(2026, 11, 10, 12), offset: 0 };
  const seat = addMessage('', { from: 'look-judge', to: 'director', message: 'A sheet is judged.', now });
  check(parseBulletin(seat)[0].from === 'look-judge' && parseBulletin(seat)[0].to === 'director', 'a seat posts and is read back under its own name');
  check(parseBulletin(seat)[0].until === '2026-12-17', 'an ordinary message lasts seven days');
  const checkIn = addMessage('', { from: 'integrator', to: 'all', message: 'Tamsin, the Integrator: check-in. Batch 44 queued.', now });
  check(parseBulletin(checkIn)[0].until === '2026-12-11', 'a check-in lasts one day by default');
  const longer = addMessage('', { from: 'watcher', to: 'all', message: 'Marlow: check-in, away until Monday.', days: 5, now });
  check(parseBulletin(longer)[0].until === '2026-12-15', 'a check-in with its own days keeps them');
  assert.throws(() => addMessage('', { from: 'nobody', to: 'all', message: 'x', now }), /from claude, codex, kyle or a seat/);
  assert.throws(() => addMessage('', { from: 'all', to: 'all', message: 'x', now }), /from claude, codex, kyle or a seat/);
  checks += 2;
  const three = addMessage(addMessage(addMessage('', { from: 'claude', to: 'all', message: 'One.', now }), { from: 'codex', to: 'all', message: 'Two.', now }), { from: 'kyle', to: 'all', message: 'Three.', now });
  check(parseBulletin(dropMessages(three, [1, 3], now)).map(row => row.message).join() === 'Two.', 'drop takes messages off by number');
  assert.throws(() => dropMessages(three, [4], now), /There is no message 4/);
  checks++;
}

console.log(`Work board: ${checks} checks passed; Codex can start ${split.codexCanStart.length} card(s).`);
