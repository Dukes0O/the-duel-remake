// WATCHER-DOORBELL (tools/doorbell.mjs): a fake lane log, a fake push and a fake booking each ring once; `wait` returns at once for an unread line and
// when a booking comes within two minutes; reading marks lines read; a restart keeps what nobody has read.
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {stopPass, collect, questionIsNew, readLines, ring, unread, wait, BOOKING_RING_MINUTES} from './doorbell.mjs';

const MIN = 60000, now = Date.UTC(2026, 11, 11, 12, 0);
const sessions = {'Play-tester': 'local_play', 'Tools and saves': 'local_tools'};
const booking = (n, minutesAway, extra = {}) => ({n, who: 'play-tester', job: 'a drive', minutes: 30, status: 'approved', at: now + minutesAway * MIN, ...extra});
let checks = 0; const check = (ok, message) => { assert.ok(ok, message); checks++; };
const dirs = [];
const fresh = () => { const dir = mkdtempSync(join(tmpdir(), 'doorbell-')); dirs.push(dir); return dir; };
const kinds = found => found.map(item => item.kind).sort().join(',');

try {
  // Each kind of finding, once.
  {
    const lane = collect({now, lanes: [{name: 'CARD-A', last: 'exit 0'}, {name: 'CARD-B', last: 'still writing code'}]});
    check(kinds(lane) === 'lane-ended' && /CARD-A/.test(lane[0].text) && /exit 0/.test(lane[0].text), 'a lane log whose last line is "exit N" rings; a lane still running does not');
    check(collect({now, lanes: [{name: 'CARD-C', last: 'exit 1'}]}).length === 1, 'a lane that exited with an error rings too');

    const tips = collect({now, pushes: [{branch: 'codex/X', sha: 'bbbbbbbbbbbb'}, {branch: 'codex/Y', sha: 'cccccccccccc'}, {branch: 'codex/Z', sha: 'dddddddddddd'}],
      previousTips: {'codex/X': 'aaaaaaaaaaaa', 'codex/Y': 'cccccccccccc'}});
    check(tips.length === 1 && /codex\/X/.test(tips[0].text), 'a branch with a new tip rings; an unchanged tip and a branch first seen do not');

    const ready = collect({now, ready: [{branch: 'lane/R', card: 'R', sha: 'eeeeeeeeeeee', status: 'ready to merge', tipAt: now, merged: false, fresh: true},
      {branch: 'lane/M', card: 'M', sha: 'ffffffffffff', status: 'ready to merge', tipAt: now, merged: true}]});
    check(kinds(ready) === 'ready' && /^R on lane\/R/.test(ready[0].text), 'a change note saying ready to merge rings; a merged branch does not');
    const old = [{branch: 'lane/O', card: 'O', sha: 'abababababab', status: 'ready to merge', tipAt: now - 10 * 86400000, merged: false, fresh: false}];
    check(collect({now, ready: old}).length === 0, 'a ready branch that is not new, and is days old, is not reported (the first look does not list every old branch)');
    check(collect({now, ready: [{...old[0], tipAt: now - 5 * 3600000}]}).some(item => item.kind === 'ready-late'), 'a recent ready branch still unmerged after 3 hours is reported once');

    const question = collect({now, questions: [{branch: 'codex/Q', file: 'docs/board/questions/Q.md', sha: '1234'}]});
    check(kinds(question) === 'question' && /git show origin\/codex\/Q:docs\/board\/questions\/Q\.md/.test(question[0].text), 'a question file rings with the command to read it');

    check(questionIsNew({blob: 'b1', base: undefined, integration: undefined}), 'a question file the branch added is new');
    check(questionIsNew({blob: 'b2', base: 'b1', integration: 'b1'}), 'a question file the branch changed is new');
    check(!questionIsNew({blob: 'b1', base: 'b1', integration: undefined}), 'a question file the branch carries unchanged from the merge base, which integration has deleted, is stale');
    check(!questionIsNew({blob: 'b1', base: 'b1', integration: 'b1'}) && !questionIsNew({blob: 'b2', base: null, integration: 'b2'}), 'an unchanged file, or one integration holds the same, is not new');

    const far = collect({now, schedule: {requests: [booking(1, 30)]}, sessions}), near = collect({now, schedule: {requests: [booking(2, BOOKING_RING_MINUTES)]}, sessions});
    check(!far.some(item => item.kind === 'booking') && kinds(near.filter(item => item.kind === 'booking')) === 'booking', 'a booking rings within 2 minutes of its start, not 30 minutes before');
    check(/local_play/.test(near.find(item => item.kind === 'booking').text) && /wait play-tester --booking 2/.test(near.find(item => item.kind === 'booking').text), 'the booking line names the session and the wait command');
    const late = collect({now: now + 25 * MIN, schedule: {requests: [booking(3, 0)]}, sessions});
    check(!late.some(item => item.kind === 'booking'), 'a booking more than 20 minutes past its start no longer rings');
    check(collect({now, schedule: {requests: [booking(4, -60, {status: 'lapsed'})]}, sessions}).some(item => item.kind === 'lapsed'), 'a lapsed booking rings');
    check(collect({now, schedule: {requests: [booking(8, -48 * 60, {status: 'lapsed'})]}, sessions}).every(item => item.kind !== 'lapsed'), 'a booking that lapsed two days ago does not ring');
    check(collect({now, schedule: {requests: [booking(5, 90)], turns: []}, sessions}).some(item => item.kind === 'idle'), 'a free gap of 20 minutes or more rings');
    check(collect({now, schedule: {requests: [booking(6, 90)], turns: [{who: 'x'}]}, sessions}).every(item => item.kind !== 'idle'), 'no free gap rings while a turn is held');
  }

  // A key goes in once; reading marks read; a restart keeps the unread.
  {
    const dir = fresh();
    const items = collect({now, lanes: [{name: 'CARD-A', last: 'exit 0'}]});
    check(ring(items, {dir, now}).length === 1 && ring(items, {dir, now}).length === 0 && readLines(dir).length === 1, 'the same finding is written once however often it is found');
    ring([{kind: 'push', key: 'push:b:1', text: 'b has a new push'}], {dir, now});
    check(unread({dir}).length === 2 && unread({dir}).length === 2, 'looking at the unread lines does not mark them read');
    check(unread({dir, mark: true}).length === 2 && unread({dir, mark: true}).length === 0, 'reading marks the lines read');
    ring([{kind: 'push', key: 'push:b:2', text: 'b has another push'}], {dir, now});
    check(unread({dir}).length === 1 && unread({dir})[0].key === 'push:b:2', 'only the line written since the last read is unread');
    ring(items, {dir, now});
    check(readLines(dir).length === 3, 'a finding already read is not written again after a restart');
  }

  // `wait` returns at once for an unread line, and at a booking's ring time with nothing else written.
  {
    const dir = fresh();
    ring([{kind: 'lane-ended', key: 'lane:A:exit 0', text: 'lane A ended'}], {dir, now});
    const got = await wait({dir, now: () => now, poll: 5, maxMs: 1000, schedule: () => ({requests: []}), sessions});
    check(got.length === 1 && got[0].kind === 'lane-ended', 'wait returns the unread line at once');

    let clock = now;
    const later = await wait({dir, now: () => (clock += MIN / 4), poll: 1, maxMs: 24 * 60 * MIN, schedule: () => ({requests: [booking(7, 95)]}), sessions});
    check(later.length === 1 && later[0].kind === 'booking' && /Booking 7/.test(later[0].text) && clock >= now + 90 * MIN, 'wait with nothing unread returns when the next booking comes within 2 minutes');
    const none = await wait({dir, now: (() => { let t = now; return () => (t += MIN); })(), poll: 1, maxMs: 5 * MIN, schedule: () => ({requests: []}), sessions});
    check(none.length === 0, 'wait gives up with nothing at its limit');
  }

  // The command line: ring, read, and wait --max on an empty file.
  {
    const dir = fresh(), env = {...process.env, DOORBELL_DIR: dir, LAPTOP_TURN_FILE: join(dir, 'schedule.json')};
    const script = fileURLToPath(new URL('./doorbell.mjs', import.meta.url));
    const run = (...args) => spawnSync(process.execPath, [script, ...args], {env, encoding: 'utf8', windowsHide: true, timeout: 60000});
    check(run('ring', 'lane-ended', 'The Codex lane CARD-Z has ended (exit 0).').stdout.includes('rang:'), 'the ring command writes a line');
    const read = run('read');
    check(read.status === 0 && /^\[lane-ended\] The Codex lane CARD-Z/.test(read.stdout) && run('read').stdout === '', 'the read command prints the line once');
    check(run('wait', '--max', '0').status === 0 && readFileSync(join(dir, 'doorbell.jsonl'), 'utf8').split('\n').filter(Boolean).length === 1, 'wait --max 0 on an empty bell returns at once and writes nothing');
    const again = run('ring', 'lane-ended', 'The Codex lane CARD-Z has ended (exit 0). Its last message is in a file.');
    const lines = readFileSync(join(dir, 'doorbell.jsonl'), 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line));
    check(lines.some(line => line.key === 'lane:CARD-Z:exit 0') && ring(collect({now, lanes: [{name: 'CARD-Z', last: 'exit 0'}]}), {dir}).length === 0 && again.stdout.includes('nothing to ring'),
      'a lane exit rung by the run script and found by watch is one line');
    check(run().status === 2, 'no command prints the usage and exits 2');
  }
  // CLOUD-REGISTER: a registered cloud branch still for 3 hours rings once per tip; a ready note or a fresh push does not.
  {
    const hours = h => now - h * 3600000, row = (card, sha, tipAt, status = '') => ({card, branch: 'cloud/' + card, sha, tipAt, status});
    const still = collect({now, cloud: [row('CARD-A', 'a1a1a1a1a1a1', hours(4)), row('CARD-B', 'b2b2b2b2b2b2', hours(1)), row('CARD-C', 'c3c3c3c3c3c3', hours(9), 'ready to merge'),
      row('CARD-D', 'd4d4d4d4d4d4', hours(3), 'building')]});
    check(collect({now, cloud: [row('CARD-E', 'e5e5e5e5e5e5', hours(9), 'done, ready to merge, hand drive owed')]}).length === 0, 'a note that says done, ready to merge does not ring');
    check(still.length === 2 && still.every(item => item.kind === 'cloud-still'), 'a registered branch with no push for 3 hours rings; a fresh one and a ready one do not');
    check(/cloud line CARD-A has not pushed for 4 hours/.test(still[0].text), 'it says the card and the hours');
    check(collect({now, cloud: [row('CARD-A', 'a1a1a1a1a1a1', hours(5))]})[0].key === still[0].key, 'the same tip keeps its key, so it rings once');
    check(collect({now, cloud: [row('CARD-A', 'eeeeeeeeeeee', hours(3.5))]})[0].key !== still[0].key, 'a new push is a new tip and rings again after another 3 still hours');
    check(collect({now, cloud: [row('CARD-A', 'ffffffffffff', hours(0.2))]}).length === 0, 'a new push resets it');
    const dir = fresh();
    ring(still, {dir, now}); ring(collect({now, cloud: [row('CARD-A', 'a1a1a1a1a1a1', hours(5))]}), {dir, now});
    check(unread({dir}).filter(line => /CARD-A/.test(line.text)).length === 1, 'rung once across passes');
  }
  // A pass of `watch` runs the laptop-turn sweep with stopping on, and rings each job it stopped once.
  {
    let asked = 0;
    const row = {who: 'runner', pid: 4242, at: now - MIN, from: now - MIN, to: now + 60 * MIN, reason: 'a call'};
    const found = await stopPass({now, sweep: async () => { asked++; return {stopped: [row, {...row, who: 'old', at: now - 3 * 60 * MIN}]}; }});
    check(asked === 1, 'each pass makes the sweep once');
    check(found.length === 1 && found[0].kind === 'job-stopped' && /runner's job \(process 4242\) was stopped/.test(found[0].text), 'a job stopped in the last hour rings; an older one does not');
    const dir = fresh();
    ring(found, {dir, now}); ring(await stopPass({now, sweep: async () => ({stopped: [row]})}), {dir, now});
    check(unread({dir}).length === 1, 'the same stop rings once across passes');
    const notStopped = await stopPass({now, sweep: async () => ({notes: ["could not stop runner's job (process 4242) in the closed window 10:00 to 11:00"]})});
    check(notStopped.length === 1 && notStopped[0].kind === 'job-not-stopped' && /keeps running/.test(notStopped[0].text), 'a stop that failed rings too');
    check((await stopPass({now, sweep: async () => ({notes: []})})).length === 0, 'a pass with nothing stopped rings nothing');
  }
} finally {
  for (const dir of dirs) rmSync(dir, {recursive: true, force: true});
}
console.log(`Doorbell: ${checks} checks passed.`);
