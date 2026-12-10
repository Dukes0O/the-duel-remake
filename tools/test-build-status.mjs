import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
// The status CLI runs several git commands; under a full-tier load it took over
// 15 s twice on 27 September 2026 and was cut off with no error. This is a
// time allowance for the child process, not a check on its result.
const STATUS_CLI_TIMEOUT_MS = 60000;
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { main as runTests } from './run-tests.mjs';
import { collectStatus, renderStatus, nightIsFullTierPass, nightNotRun, releaseCover, nightRecords } from './build-status.mjs';

// TRACK-01, SPEC 0.5/0.6. All inspected repositories, builds and evidence are
// throwaway fixtures. No game, browser, real save or live checkout is opened.
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const statusTool = join(projectRoot, 'tools/build-status.mjs');
const sandbox = mkdtempSync(join(tmpdir(), 'duel-build-status-'));
const now = '2026-09-23T12:00:00.000Z';
const old = '2026-09-20T12:00:00.000Z';
let checks = 0;
const failures = [];
const guard = join(sandbox, 'inspection-guard.mjs');
put(guard, `
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
const denied = () => { throw Error('TRACK-01 status inspection attempted network access'); };
http.request = http.get = https.request = https.get = denied;
net.connect = net.createConnection = tls.connect = globalThis.fetch = denied;
for (const [object, method] of [[fs, 'readFileSync'], [fs, 'readFile'], [fsp, 'readFile']]) {
  const original = object[method];
  object[method] = function(path, ...rest) {
    guarded(path);
    if (String(path).includes('player-save-fixture')) throw Error('TRACK-01 status inspection attempted save access');
    return original.call(this, path, ...rest);
  };
}
const forbidden = JSON.parse(process.env.STATUS_SKIP_FORBIDDEN_PATHS || '[]')
  .map(path => String(path).replaceAll('\\\\', '/').toLowerCase());
const guarded = path => {
  const value = String(path).replaceAll('\\\\', '/').toLowerCase();
  if (forbidden.some(root => value === root || value.startsWith(root + '/')))
    throw Error('FIX-STATUS-SCOPE inspected skipped lane: ' + value);
};
for (const method of ['existsSync', 'readdirSync', 'statSync', 'lstatSync',
  'realpathSync', 'accessSync', 'openSync']) {
  const original = fs[method];
  fs[method] = function(path, ...rest) { guarded(path); return original.call(this, path, ...rest); };
}
const spawn = childProcess.spawnSync;
childProcess.spawnSync = function(command, args, ...rest) {
  if (command === 'git' && Array.isArray(args) && args[0] === '-C') guarded(args[1]);
  return spawn.call(this, command, args, ...rest);
};
syncBuiltinESMExports();
`);
const check = (value, label) => { checks++; assert.ok(value, label); };
const same = (actual, expected, label) => { checks++; assert.deepEqual(actual, expected, label); };
async function test(label, action) {
  try { await action(); } catch (error) { failures.push(`${label}: ${error.message}`); }
}
function put(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, value, 'utf8');
}
function git(root, ...args) {
  const result = spawnSync('git', ['-C', root, ...args], {
    encoding: 'utf8', shell: false, windowsHide: true,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_AUTHOR_DATE: old, GIT_COMMITTER_DATE: old },
  });
  assert.equal(result.status, 0, `fixture git ${args.join(' ')}: ${result.stderr}`);
  return result.stdout.trim();
}
function fixture(name) {
  const home = join(sandbox, name), root = join(home, 'integration');
  mkdirSync(root, { recursive: true });
  git(root, 'init', '-b', 'master');
  git(root, 'config', 'user.name', 'Build status fixture');
  git(root, 'config', 'user.email', 'fixture@example.invalid');
  git(root, 'config', 'core.autocrlf', 'false');
  put(join(root, '.gitignore'), 'dist/\n.lanes/\ndocs/board/STATUS.md\ndocs/board/checks/full-tier.json\n');
  put(join(root, 'package.json'), '{"type":"module"}\n');
  put(join(root, 'src/feature-flags.js'), "export const FEATURE_STATES = Object.freeze({ 'hidden-road': 'dev', crew: 'beta', arena: 'on' });\n");
  put(join(root, 'source.txt'), 'unchanged source\n');
  put(join(root, 'tools/size-targets.json'), JSON.stringify({ buildBytes: 100, wastelandAssetBytes: 100, runtimeFileBytes: 100, ordinaryTrackedFileBytes: 100, artSourceFileBytes: 800, lookSheetBytes: 100, lookDirectoryBytes: 100, mergeAddedBytes: 100 }));
  put(join(root, 'public/assets/models/wasteland/rustwall/wall.glb'), 'fixture wall');
  put(join(root, 'tools/blender/references/shared/board.png'), Buffer.alloc(600));
  put(join(root, 'docs/board/looks/fixture.jpg'), 'fixture review sheet');
  put(join(root, 'dist/fixture.bin'), '12345');
  git(root, 'add', '.');
  git(root, 'commit', '-m', 'fixture baseline');
  const base = git(root, 'rev-parse', 'HEAD');
  git(root, 'checkout', '-b', 'integration/wasteland');
  const live = join(home, 'live');
  git(root, 'worktree', 'add', live, 'master');
  put(join(live, 'dist/player-save-fixture.json'), '{"fictional":true}');
  put(join(live, 'dist/build-version.json'), JSON.stringify({ schema: 1, id: 'fixture-live-build', label: 'Fixture build', builtAt: old }));
  const evidencePath = join(root, 'docs/board/checks/full-tier.json');
  const statusPath = join(root, 'docs/board/STATUS.md');
  function evidence(overrides = {}) {
    const commit = git(root, 'rev-parse', 'HEAD');
    put(evidencePath, JSON.stringify({
      schema: 1, commit, time: now, tier: 'full', passed: true, dirty: false,
      startDirty: false, endDirty: false, endCommit: commit, complete: true,
      total: 213, completed: 213, failures: [], ...overrides,
    }));
  }
  return { home, root, live, base, evidencePath, statusPath, evidence };
}
function report(f, extraArgs = [], extraEnv = {}) {
  const child = spawnSync(process.execPath, ['--import', pathToFileURL(guard).href, statusTool, '--root', f.root, '--live-root', f.live, '--now', now, '--json', ...extraArgs], {
    cwd: f.root, encoding: 'utf8', shell: false, windowsHide: true, timeout: STATUS_CLI_TIMEOUT_MS,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', ...extraEnv },
  });
  same(child.status, 0, `build-status CLI generates fixture status successfully: ${child.stderr.split(/\r?\n/).find(line => line.startsWith('Error')) || child.stderr.trim()}`);
  const value = JSON.parse(child.stdout);
  check(existsSync(f.statusPath), 'default destination is docs/board/STATUS.md');
  return { ...value, markdown: readFileSync(f.statusPath, 'utf8') };
}
function snapshot(root, ignored = new Set()) {
  const rows = [];
  function walk(path) {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const item = join(path, entry.name);
      if (ignored.has(item)) continue;
      if (entry.isDirectory()) walk(item);
      else rows.push([item.slice(root.length), createHash('sha256').update(readFileSync(item)).digest('hex')]);
    }
  }
  walk(root);
  return rows.sort(([a], [b]) => a.localeCompare(b));
}

try {
  await test('clean exact-HEAD report', () => {
    const f = fixture('clean'); f.evidence();
    const result = report(f);
    same(result.observationCommit, f.base, 'observation names the full integration commit');
    same(result.integration.commit, f.base, 'integration HEAD is read from Git');
    same(result.integration.dirty, false, 'clean integration is reported clean');
    same(result.live.commit, f.base, 'live commit is read independently from its Git checkout');
    same(result.live.version, 'fixture-live-build', 'live build comes from its dist manifest');
    same(result.features, { 'hidden-road': 'dev', crew: 'beta', arena: 'on' }, 'every configured feature state is shown');
    same(result.fullRun.status, 'passed', 'clean successful full evidence is passed');
    same(result.fullRun.exactHead, true, 'only current clean full evidence qualifies as exact HEAD');
    for (const value of [f.base, 'fixture-live-build', 'hidden-road', 'crew', 'arena', 'dev', 'beta', 'on', '2026-09-23']) {
      check(result.markdown.includes(value), `status page includes ${value}`);
    }
    check(/observ/i.test(result.markdown), 'page labels its observation commit explicitly');
    check(/backup/i.test(result.markdown), 'page includes backup state');
    same(result.sizes.rows.find(row => row.key === 'buildBytes').current, 5, 'build size is measured in bytes');
    const art = result.sizes.rows.find(row => row.key === 'artSourceFileBytes');
    same([art.label, art.current, art.target], ['Largest art source file', 600, 800], 'reference art has its own row and target');
    check(result.sizes.rows.find(row => row.key === 'ordinaryTrackedFileBytes').current < 600,
      'reference art is excluded from the ordinary file maximum');
    check(result.markdown.includes('## Size targets'), 'status reports size targets');
  });


  await test('factory manifest spread stays data-only and release ordered', () => {
    const f = fixture('factory-manifests');
    put(join(f.root, 'src/feature-flags.js'), "throw Error('feature game source must not execute');\nexport const FEATURE_STATES = Object.freeze({ 'hidden-road': 'dev', crew: 'beta', ...Object.fromEntries(CIRCUIT_MANIFESTS.map(manifest => [manifest.flag, manifest.state])), arena: 'on' });\n");
    for (const [file, flag, state, order] of [['alpha', 'fixture-on', 'on', 2], ['zeta', 'fixture-dev', 'dev', 0]]) {
      put(join(f.root, 'src/circuits/' + file + '.js'), "throw Error('circuit game source must not execute');\nexport const manifest = Object.freeze({ id: '" + file + "', flag: '" + flag + "', state: '" + state + "', price: 1600, grandPrix: true, releaseOrder: " + order + ", name: 'Fixture, West // loop', kind: 'circuit', slot: 9, lit: true, driver: Object.freeze({ car: 'falcone_f42', driverId: 'club', controller: 'racing-line', skill: .95 }) });\n");
    }
    put(join(f.root, 'src/circuits/helper.js'), "export function helper() { throw Error('helper must not execute'); }\n");
    const before = snapshot(f.home, new Set([f.statusPath]));
    const result = report(f);
    same(result.features, {'hidden-road': 'dev', crew: 'beta', 'fixture-dev': 'dev', 'fixture-on': 'on', arena: 'on'}, 'literal and manifest states are complete');
    same(Object.keys(result.features), ['hidden-road', 'crew', 'fixture-dev', 'fixture-on', 'arena'], 'spread follows release order at its authored position');
    check(!result.issues.some(issue => /catalog|manifest/i.test(issue)), 'current factory format and helpers have no invented warning');
    same(snapshot(f.home, new Set([f.statusPath])), before, 'source inspection writes only STATUS and never executes game modules');
  });

  for (const [label, header] of [
    ['invalid state', "flag: 'fixture', state: 'unknown', releaseOrder: 0"],
    ['computed state', "flag: 'fixture', state: chooseState(), releaseOrder: 0"],
    ['missing flag', "state: 'dev', releaseOrder: 0"],
    ['duplicate flag field', "flag: 'fixture', flag: 'other', state: 'dev', releaseOrder: 0"],
    ['computed extra field', "flag: 'fixture', state: 'dev', releaseOrder: 0, name: chooseName()"],
  ]) await test('factory manifest ' + label + ' stays visibly unknown', () => {
    const f = fixture('factory-invalid-' + label.replaceAll(' ', '-'));
    put(join(f.root, 'src/feature-flags.js'), "export const FEATURE_STATES = Object.freeze({ crew: 'beta', ...Object.fromEntries(CIRCUIT_MANIFESTS.map(manifest => [manifest.flag, manifest.state])) });\n");
    put(join(f.root, 'src/circuits/fixture.js'), "export const manifest = Object.freeze({ id: 'fixture', " + header + ", price: 1, grandPrix: true, driver: Object.freeze({ car: 'falcone_f42', driverId: 'club', controller: 'racing-line', skill: .95 }) });\n");
    put(join(f.root, 'src/circuits/valid.js'), "export const manifest = Object.freeze({ id: 'valid', flag: 'valid', state: 'on', releaseOrder: 1, price: 1, grandPrix: true, driver: Object.freeze({}) });\n");
    const result = report(f);
    same(result.features, { crew: 'beta', valid: 'on' }, 'only the malformed manifest loses its switch');
    check(result.markdown.includes('| valid | on |'), 'readable circuit switch is still rendered');
    check(result.issues.includes('Circuit manifest fixture.js has unknown or malformed literal metadata.'),
      'issue names the malformed file');
  });

  for (const field of ['id', 'flag', 'releaseOrder']) await test('duplicate circuit ' + field, () => {
    const f = fixture('factory-duplicate-' + field);
    put(join(f.root, 'src/feature-flags.js'), 'export const FEATURE_STATES = Object.freeze({ ...Object.fromEntries(CIRCUIT_MANIFESTS.map(manifest => [manifest.flag, manifest.state])) });\n');
    for (const [index, name] of ['alpha', 'zeta'].entries()) {
      const id = field === 'id' ? 'shared' : name;
      const flag = field === 'flag' ? 'shared' : name;
      const order = field === 'releaseOrder' ? 0 : index;
      put(join(f.root, 'src/circuits', name + '.js'),
        `export const manifest = Object.freeze({ id: '${id}', flag: '${flag}', state: '${index ? 'dev' : 'on'}', price: 1, grandPrix: true, releaseOrder: ${order}, driver: Object.freeze({}) });\n`);
    }
    const result = report(f);
    same(result.features, { [field === 'flag' ? 'shared' : 'alpha']: 'on' }, 'first readable switch survives a duplicate');
    check(result.issues.includes('Circuit manifest zeta.js has a duplicate id, flag or releaseOrder.'),
      'duplicate issue names the second file');
  });

  await test('helper variant requires plain switch metadata without executing source', () => {
    const f = fixture('factory-variants');
    put(join(f.root, 'src/feature-flags.js'), 'export const FEATURE_STATES = Object.freeze({ ...Object.fromEntries(CIRCUIT_MANIFESTS.map(manifest => [manifest.flag, manifest.state])) });\n');
    for (const [file, state] of [['valid', "'dev'"], ['computed', 'chooseState()']]) {
      put(join(f.root, 'src/circuits', file + '.js'), `
import {reverseVariant} from '../circuit-variants.js';
throw Error('variant game source must not execute');
export const {definition, manifest} = reverseVariant(ROAD, parentManifest, {
  // Options are read at the top level.
  id: '${file}', state: ${state}, releaseOrder: 1,
  placements: (definition, {spans}) => [{id: 'decoration', state: 'on', rows: spans([1, 2])}],
});
`);
    }
    const result = report(f);
    same(result.features, { valid: 'dev' }, 'only the literal variant switch survives');
    same(result.issues.filter(issue => issue.startsWith('Circuit manifest ')),
      ['Circuit manifest computed.js has unknown or malformed literal metadata.'], 'computed option issue names the variant');
  });

  await test('checkout lists the full circuit catalog and story switches', async () => {
    const { CIRCUIT_MANIFESTS } = await import('../src/circuit-manifests.js');
    const result = collectStatus({ root: projectRoot });
    const markdown = renderStatus(result, projectRoot);
    const circuits = Object.fromEntries(CIRCUIT_MANIFESTS.map(({ flag, state }) => [flag, state]));
    for (const [flag, state] of Object.entries(circuits)) {
      same(result.features[flag], state, 'checkout circuit switch matches its manifest: ' + flag);
      check(markdown.includes(`| ${flag} | ${state} |`), 'checkout circuit switch is rendered: ' + flag);
    }
    same(result.issues.filter(issue => issue.startsWith('Circuit manifest')), [], 'checkout has no circuit issues');
    for (const [flag, state] of Object.entries({ 'eifel-crown': 'dev', 'kogane-pass': 'on', 'story-choices': 'dev' })) {
      same(result.features[flag], state, 'checkout switch is read: ' + flag);
      check(markdown.includes(`| ${flag} | ${state} |`), 'checkout switch is rendered: ' + flag);
    }
  });

  await test('unknown feature spread is not evaluated or accepted', () => {
    const f = fixture('factory-unknown-spread');
    put(join(f.root, 'src/feature-flags.js'), 'export const FEATURE_STATES = Object.freeze({ ...chooseCatalog() });\n');
    const result = report(f);
    same(result.features, {}, 'unsupported expressions cannot become a catalog');
    check(result.issues.some(issue => /catalog/i.test(issue)), 'unknown catalog expression reports an issue');
  });

  await test('Leanboard branches identify exact current cards before legacy names', () => {
    const f = fixture('factory-board');
    put(join(f.root, 'docs/board/board.yaml'), 'completed: [FAC-04]\ncards:\n  - id: P4-GP-EXISTING\n    branch: "codex/p4-gp-existing"\n  - id: DEEP-SAVE\n    branch: \'codex/deep-save\'\n  - id: QA-STATUS-FACTORY\n    branch: codex/qa-status-factory\n  - id: QA-EXPLICIT\n    branch: "codex/bal-02"\n');
    for (const name of ['codex/p4-gp-existing', 'codex/deep-save', 'codex/qa-status-factory', 'codex/bal-02', 'codex/gfx-01-p2']) git(f.root, 'branch', name, f.base);
    const result = report(f), lane = name => result.lanes.find(row => row.branch === name);
    for (const [branch, id] of [['codex/p4-gp-existing', 'P4-GP-EXISTING'], ['codex/deep-save', 'DEEP-SAVE'], ['codex/qa-status-factory', 'QA-STATUS-FACTORY'], ['codex/bal-02', 'QA-EXPLICIT']]) same(lane(branch).card, id, 'exact current board association wins for ' + branch);
    same(lane('codex/gfx-01-p2').card, 'GFX-01-P2', 'unmapped legacy phase branch retains its full fallback');
  });
  await test('ambiguous board branch stays unknown with an issue', () => {
    const f = fixture('factory-board-ambiguous');
    put(join(f.root, 'docs/board/board.yaml'), 'completed: []\ncards:\n  - id: DEEP-A\n    branch: "codex/deep-shared"\n  - id: DEEP-B\n    branch: "codex/deep-shared"\n');
    git(f.root, 'branch', 'codex/deep-shared', f.base);
    const result = report(f);
    same(result.lanes.find(row => row.branch === 'codex/deep-shared').card, 'unknown', 'ambiguous association cannot choose a card');
    check(result.issues.some(issue => /branch.*codex\/deep-shared|codex\/deep-shared.*branch/i.test(issue)), 'ambiguous branch issue is visible');
  });

  await test('size changes compare with the previous observation', () => {
    const f = fixture('size-delta'); f.evidence();
    const first = report(f);
    same(first.sizes.rows.find(row => row.key === 'buildBytes').previous, null, 'first observation has no invented baseline');
    put(join(f.root, 'dist/fixture.bin'), '123456789');
    const second = report(f);
    const build = second.sizes.rows.find(row => row.key === 'buildBytes');
    same(build.current, 9, 'growth is measured');
    same(build.previous, 5, 'previous observation is retained');
    check(second.markdown.includes('+4 B'), 'growth appears as a signed delta');
    const third = report(f);
    same(third.sizes.rows.find(row => row.key === 'buildBytes').previous, 9, 'repeated observation uses the immediately preceding measurement');
    check(third.markdown.includes('+0 B'), 'an unchanged repeated observation reports zero change');
    rmSync(join(f.root, 'dist/fixture.bin'));
    const missing = report(f);
    same(missing.sizes.rows.find(row => row.key === 'buildBytes').current, 0, 'empty build folder measures zero bytes');
    check(missing.markdown.includes('-9 B'), 'shrinkage appears as a signed delta');
    rmSync(join(f.root, 'dist'), { recursive: true });
    same(report(f).sizes.rows.find(row => row.key === 'buildBytes').current, null, 'missing build folder is unavailable');
    put(f.statusPath, '| Item | Current | Change | Target |\n| Build `dist/` | 999999999999999999999999 B | +0 B | 100 B |\n');
    same(report(f).sizes.rows.find(row => row.key === 'buildBytes').previous, null, 'invalid prior measurement is rejected');
  });

  await test('default status collection does not inspect live metadata', () => {
    const f = fixture('offline-live'); f.evidence();
    const child = spawnSync(process.execPath, [statusTool, '--root', f.root, '--now', now, '--json'], {
      cwd: f.root, encoding: 'utf8', shell: false, windowsHide: true, timeout: STATUS_CLI_TIMEOUT_MS,
      env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
    });
    same(child.status, 0, 'status runs without a live-root argument');
    const result = JSON.parse(child.stdout);
    same(result.live.commit, null, 'default status does not claim a live commit');
    same(result.live.version, null, 'default status does not claim a live build version');
  });

  await test('Git storage includes loose objects and a replacement binary counts as added', () => {
    const f = fixture('git-growth');
    const before = report(f).sizes.rows.find(row => row.key === 'gitObjectBytes').current;
    put(join(f.root, 'large.txt'), randomBytes(16384).toString('hex'));
    git(f.root, 'add', 'large.txt'); git(f.root, 'commit', '-m', 'grow loose object storage');
    const after = report(f).sizes.rows.find(row => row.key === 'gitObjectBytes').current;
    check(after > before, 'Git storage grows when new loose objects are committed');
    put(join(f.root, 'source.bin'), 'A'.repeat(200));
    git(f.root, 'add', 'source.bin'); git(f.root, 'commit', '-m', 'old binary');
    git(f.root, 'checkout', '-b', 'lane/sim/binary-replacement');
    put(join(f.root, 'source.bin'), 'B'.repeat(150));
    git(f.root, 'add', 'source.bin'); git(f.root, 'commit', '-m', 'replace binary');
    git(f.root, 'checkout', 'integration/wasteland');
    git(f.root, 'merge', '--no-ff', 'lane/sim/binary-replacement', '-m', 'merge replacement');
    const added = report(f).sizes.rows.find(row => row.key === 'mergeAddedBytes').current;
    check(added >= 150, 'new replacement blob counts despite a smaller tip tree');
    git(f.root, 'checkout', '-b', 'lane/sim/transient-binary');
    put(join(f.root, 'transient.bin'), randomBytes(8192).toString('hex'));
    git(f.root, 'add', 'transient.bin'); git(f.root, 'commit', '-m', 'add temporary binary');
    rmSync(join(f.root, 'transient.bin'));
    git(f.root, 'add', '-u'); git(f.root, 'commit', '-m', 'remove temporary binary');
    git(f.root, 'checkout', 'integration/wasteland');
    git(f.root, 'merge', '--no-ff', 'lane/sim/transient-binary', '-m', 'merge transient history');
    const transient = report(f).sizes.rows.find(row => row.key === 'mergeAddedBytes').current;
    check(transient >= 16384, 'binary added and removed in lane history still counts toward merge');
  });

  for (const [label, overrides, expected] of [
    ['missing', null, 'missing'],
    ['failed', { passed: false, failures: ['tools/test-fixture.mjs'] }, 'failed'],
    ['dirty', { dirty: true, startDirty: true }, 'dirty'],
    ['stale', { commit: '0'.repeat(40), endCommit: '0'.repeat(40) }, 'stale'],
    ['wrong tier', { tier: 'lane' }, null],
    ['missing source state', { dirty: undefined }, null],
    ['missing time', { time: undefined }, null],
  ]) await test(`${label} evidence cannot turn HEAD green`, () => {
    const f = fixture(`evidence-${label.replaceAll(' ', '-')}`);
    if (overrides) f.evidence(overrides);
    const result = report(f);
    same(result.fullRun.exactHead, false, `${label} evidence does not qualify as exact-HEAD green`);
    check(result.fullRun.status !== 'passed', `${label} evidence does not claim a passing current full run`);
    if (expected) same(result.fullRun.status, expected, `${label} evidence has an honest status`);
  });

  // Reviewer regression: a passing flag cannot override absent provenance or
  // contradictory coverage. Keep this fixture aligned with the runner ledger.
  const ledgerFixture = fixture('ledger-schema');
  const missingFields = ['complete', 'startDirty', 'endDirty', 'endCommit', 'total', 'completed', 'failures'];
  for (const [label, overrides] of [
    ...missingFields.map(field => [`missing ${field}`, { [field]: undefined }]),
    ['contradictory completion and failures', { completed: 0, failures: ['tools/test-fixture.mjs'] }],
    ['incomplete suite count', { completed: 212 }],
    ['failed suite in passing ledger', { failures: ['tools/test-fixture.mjs'] }],
    ['zero-suite passing ledger', { total: 0, completed: 0 }],
    ['noninteger suite counts', { total: 1.5, completed: 1.5 }],
    ['nonboolean completion', { complete: 'true' }],
    ['nonboolean start state', { startDirty: 'false' }],
    ['nonboolean end state', { endDirty: 'false' }],
    ['nonarray failures', { failures: '' }],
    ['explicitly incomplete passing ledger', { complete: false, completed: 0 }],
  ]) await test(`${label} cannot certify HEAD`, () => {
    ledgerFixture.evidence(overrides);
    const result = report(ledgerFixture);
    same(result.fullRun.exactHead, false, `${label} cannot certify exact HEAD`);
    check(result.fullRun.status !== 'passed', `${label} stays visibly unsuccessful`);
  });
  await test('valid failed and unfinished ledgers remain unsuccessful', () => {
    for (const overrides of [
      { passed: false, failures: ['tools/test-fixture.mjs'] },
      { passed: false, complete: false, completed: 0 },
    ]) {
      ledgerFixture.evidence(overrides);
      const result = report(ledgerFixture);
      same(result.fullRun.exactHead, false, 'valid failed or unfinished evidence never certifies HEAD');
      check(result.fullRun.status !== 'passed', 'failed or unfinished run remains visibly unsuccessful');
    }
  });

  await test('malformed evidence and absent build manifest', () => {
    const f = fixture('malformed');
    put(f.evidencePath, '{unfinished');
    rmSync(join(f.live, 'dist/build-version.json'));
    const result = report(f);
    same(result.fullRun.exactHead, false, 'malformed JSON cannot certify HEAD');
    check(result.fullRun.status !== 'passed', 'malformed evidence remains visibly unverified');
    check(result.live.version == null || /missing|unknown|unavailable/i.test(result.live.version), 'absent live manifest has no invented build version');
    check(/missing|unknown|unavailable/i.test(result.markdown), 'missing metadata is visible in the page');
  });

  await test('source edits after successful evidence', () => {
    const f = fixture('source-dirty'); f.evidence();
    put(join(f.root, 'source.txt'), 'edited since full run\n');
    const result = report(f);
    same(result.integration.dirty, true, 'current tracked source edits are visible');
    same(result.fullRun.exactHead, false, 'clean old evidence cannot certify dirty current source');
  });

  await test('later metadata commit must not inherit green', () => {
    const f = fixture('later-commit'); f.evidence();
    report(f);
    git(f.root, 'add', '-f', 'docs/board/STATUS.md');
    git(f.root, 'commit', '-m', 'record observed status');
    const next = git(f.root, 'rev-parse', 'HEAD');
    check(next !== f.base, 'fixture makes a later metadata-only commit');
    const result = report(f);
    same(result.observationCommit, next, 'refresh explicitly names the new observation commit');
    same(result.fullRun.exactHead, false, 'metadata descendants need their own full run');
    same(result.fullRun.status, 'stale', 'old successful evidence is stale after metadata commit');
  });

  await test('lanes and backup inspection has no side effects', () => {
    const f = fixture('lanes'); f.evidence();
    const clean = join(f.home, 'clean-lane'), dirty = join(f.home, 'dirty-lane'), pending = join(f.home, 'pending-lane');
    git(f.root, 'worktree', 'add', '-b', 'codex/merged-clean', clean);
    git(f.root, 'worktree', 'add', '-b', 'codex/merged-dirty', dirty);
    put(join(dirty, 'untracked.txt'), 'keep this work\n');
    git(f.root, 'worktree', 'add', '-b', 'codex/pending', pending);
    put(join(pending, 'pending.txt'), 'unmerged work\n');
    git(pending, 'add', '.'); git(pending, 'commit', '-m', 'pending fixture work');
    put(join(pending, 'fresh-work.txt'), 'new uncommitted work\n');
    git(f.root, 'branch', 'codex/parked', git(pending, 'rev-parse', 'HEAD'));
    const inside = join(f.root, '.lanes', 'inside-lane');
    git(f.root, 'worktree', 'add', '-b', 'codex/inside', inside);
    for (const name of ['codex/gfx-01-p2', 'codex/egg-02-p1',
      'codex/gfx-01-p2-neutral-review', 'codex/bal-02', 'codex/notes-only'])
      git(f.root, 'branch', name, f.base);
    const before = snapshot(f.home);
    const result = report(f);
    const lane = name => result.lanes.find(row => row.branch === name);
    const normalizedPath = value => value.replaceAll('\\', '/').toLowerCase();
    const markdown = normalizedPath(result.markdown);
    for (const path of [f.root, f.home]) {
      check(!markdown.includes(normalizedPath(path)), 'written status omits the full fixture path');
    }
    const folderRows = result.markdown.split('## Lane branches\n')[1].split('\n## ')[0].split('\n');
    for (const [branch, folder] of [
      ['codex/inside', '.lanes/inside-lane'],
      ['codex/merged-clean', 'outside clean-lane'],
      ['codex/merged-dirty', 'outside dirty-lane'],
      ['codex/pending', 'outside pending-lane'],
      ['codex/parked', 'unknown'],
    ]) {
      check(folderRows.some(row => row.startsWith(`| ${branch} | `) && row.endsWith(`| ${folder} |`)),
        `written status shows ${folder} for ${branch}`);
    }
    same(normalizedPath(lane('codex/inside').path), normalizedPath(inside),
      'JSON retains the full inside worktree path');
    same(normalizedPath(lane('codex/merged-clean').path), normalizedPath(clean),
      'JSON retains the full outside worktree path');
    check(lane('codex/pending'), 'branch with unmerged work appears');
    same(lane('codex/pending').merged, false, 'pending lane is not merged');
    same(lane('codex/pending').removable, false, 'pending lane cannot be removed');
    same(lane('codex/pending').ageDays, 3, 'lane age uses last branch commit and observation time');
    check(lane('codex/pending').lastCommit?.includes('2026-09-20'), 'unmerged branch reports last commit time');
    check(lane('codex/pending').holds.includes('pending.txt'), 'unmerged branch reports retained committed work');
    same(lane('codex/pending').card, 'unknown', 'branch without a card ID is marked unknown');
    same(lane('codex/gfx-01-p2').card, 'GFX-01-P2', 'phase-2 graphics card keeps its full ID');
    same(lane('codex/egg-02-p1').card, 'EGG-02-P1', 'phase-1 canyon card keeps its full ID');
    same(lane('codex/gfx-01-p2-neutral-review').card, 'GFX-01-P2',
      'branch description after the phase does not become part of the card ID');
    same(lane('codex/bal-02').card, 'BAL-02', 'ordinary base card ID is unchanged');
    same(lane('codex/notes-only').card, 'unknown', 'branch without a card ID remains unknown');
    check(result.markdown.includes('## Unmerged branches for idle review'), 'status presents unmerged branch review list');
    check(lane('codex/pending').activity.includes('exact activity time unknown'), 'dirty worktree is not falsely dated by its last commit');
    check(lane('codex/pending').holds.includes('fresh-work.txt'), 'uncommitted file is named in retained work');
    check(lane('codex/parked'), 'unmerged branch without a worktree is still listed');
    same(lane('codex/merged-clean').removable, true, 'clean merged lane can be removed');
    same(lane('codex/merged-dirty').merged, true, 'dirty lane can still have merged commits');
    same(lane('codex/merged-dirty').dirty, true, 'untracked work makes a merged lane dirty');
    same(lane('codex/merged-dirty').removable, false, 'dirty merged lane is never eligible for removal');
    check(!result.lanes.some(row => ['master', 'integration/wasteland'].includes(row.branch) && row.removable), 'live and integration roots cannot be removal candidates');
    check(/remote.*(?:none|missing|absent|unconfigured|unavailable)|(?:none|missing|absent|unconfigured|unavailable).*remote/i.test(result.markdown), 'absent remote backup is explicit');
    same(snapshot(f.home, new Set([f.statusPath])), before, 'report writes only STATUS: repositories, live manifest, branches and all worktrees survive byte-for-byte');
    git(f.root, 'remote', 'add', 'origin', join(f.home, 'offline-remote.git'));
    git(f.root, 'update-ref', 'refs/remotes/origin/master', f.base);
    git(f.root, 'update-ref', 'refs/remotes/origin/integration/wasteland', f.base);
    const withRemote = snapshot(f.home, new Set([f.statusPath]));
    const backed = report(f);
    check(backed.markdown.includes('origin'), 'configured remote backup is named');
    check(backed.markdown.includes('master') && backed.markdown.includes('integration/wasteland'), 'both backup branches are reported');
    check(/local|rollback|dist-previous/i.test(backed.markdown), 'local backup availability is stated');
    same(snapshot(f.home, new Set([f.statusPath])), withRemote, 'backup inspection never fetches, pushes or removes a worktree');
  });

  await test('exact skipped lanes remain visible without inspecting their worktrees', () => {
    const f = fixture('skip-lanes'); f.evidence();
    const merged = join(f.home, 'private-merged');
    const pending = join(f.home, 'private-pending');
    const ordinary = join(f.home, 'ordinary-dirty');
    git(f.root, 'worktree', 'add', '-b', 'codex/private-merged', merged);
    put(join(merged, 'uncommitted.txt'), 'preserve without inspection\n');
    git(f.root, 'worktree', 'add', '-b', 'codex/private-pending', pending);
    put(join(pending, 'pending.txt'), 'unmerged committed work\n');
    git(pending, 'add', 'pending.txt'); git(pending, 'commit', '-m', 'pending lane work');
    put(join(pending, 'uncommitted.txt'), 'preserve without inspection\n');
    git(f.root, 'worktree', 'add', '-b', 'codex/private-merged-extra', ordinary);
    put(join(ordinary, 'uncommitted.txt'), 'ordinary lane is inspected\n');
    const forbidden = JSON.stringify([merged, pending]);
    const args = ['--skip-lane', 'codex/private-merged', '--skip-lane', 'codex/private-pending'];
    const result = report(f, args, { STATUS_SKIP_FORBIDDEN_PATHS: forbidden });
    check(!result.issues.some(issue => /FIX-STATUS-SCOPE inspected skipped lane/.test(issue)),
      'CLI does not mask forbidden lane inspection as an issue');
    const lane = name => result.lanes.find(row => row.branch === name);
    for (const [name, path, mergedState] of [
      ['codex/private-merged', merged, true],
      ['codex/private-pending', pending, false],
    ]) {
      const row = lane(name);
      check(row, `${name} remains listed from integration refs`);
      same(row.path?.replaceAll('\\', '/'), path.replaceAll('\\', '/'),
        `${name} retains its registered path`);
      check(/^[0-9a-f]{40}$/.test(row.commit), `${name} retains its commit`);
      same(row.merged, mergedState, `${name} merge state comes from integration refs`);
      same(row.dirty, null, `${name} dirty state is unknown`);
      same(row.removable, false, `${name} cannot be removed without inspection`);
      check(/inspection skipped/i.test(row.activity), `${name} activity names skipped inspection`);
    }
    same(lane('codex/private-merged-extra').dirty, true,
      'a similar branch name is still inspected normally');
    same(lane('codex/private-merged-extra').removable, false,
      'ordinary dirty lane retains existing removal safety');
    const expression = `import {collectStatus} from ${JSON.stringify(pathToFileURL(statusTool).href)};` +
      `console.log(JSON.stringify(collectStatus({root:${JSON.stringify(f.root)},` +
      `liveRoot:${JSON.stringify(f.live)},now:${JSON.stringify(now)},` +
      `skipLanes:['codex/private-merged','codex/private-pending']})));`;
    const direct = spawnSync(process.execPath,
      ['--import', pathToFileURL(guard).href, '--input-type=module', '-e', expression],
      { cwd:f.root, encoding:'utf8', shell:false, windowsHide:true, timeout:STATUS_CLI_TIMEOUT_MS,
        env:{...process.env, GIT_OPTIONAL_LOCKS:'0', STATUS_SKIP_FORBIDDEN_PATHS:forbidden} });
    same(direct.status, 0, `direct collector honors skipLanes: ${direct.stderr}`);
    const directReport = JSON.parse(direct.stdout);
    check(!directReport.issues.some(issue => /FIX-STATUS-SCOPE inspected skipped lane/.test(issue)),
      'direct collector does not mask forbidden lane inspection as an issue');
    const directRows = directReport.lanes;
    same(directRows.find(row => row.branch === 'codex/private-pending').dirty, null,
      'direct collector also leaves skipped worktree dirty state unknown');
  });

  await test('skip-lane rejects a missing branch value before writing status', () => {
    const f = fixture('skip-missing');
    const child = spawnSync(process.execPath,
      [statusTool, '--root', f.root, '--skip-lane', '--json'],
      { cwd:f.root, encoding:'utf8', shell:false, windowsHide:true, timeout:STATUS_CLI_TIMEOUT_MS,
        env:{...process.env, GIT_OPTIONAL_LOCKS:'0'} });
    check(child.status !== 0, 'missing skip-lane value fails');
    check(/--skip-lane needs a value/i.test(child.stderr), 'error names required value');
    check(!existsSync(f.statusPath), 'invalid CLI does not write STATUS');
  });

  async function runFixture(f, args, { fail = false, during = () => {} } = {}) {
    return runTests(args, {
      projectRoot: f.root, now: () => new Date(now),
      discover: () => ['tools/test-fixture.mjs'],
      run: async plan => {
        during();
        return { exitCode: fail ? 1 : 0, passed: fail ? 0 : plan.length, total: plan.length,
          failures: fail ? ['tools/test-fixture.mjs'] : [], notRun: 0, durationMs: 1,
          results: plan.map(task => ({ suite: task.suite, label: task.label, passed: !fail, exitCode: fail ? 1 : 0 })) };
      }, log: () => {}, error: () => {},
    });
  }
  for (const fail of [false, true]) await test(`runner records ${fail ? 'failed' : 'passed'} full evidence`, async () => {
    const f = fixture(`runner-${fail}`);
    same(await runFixture(f, ['--tier', 'full', '--json'], { fail }), fail ? 1 : 0, 'recording preserves run exit code');
    check(existsSync(f.evidencePath), 'complete full run writes persistent evidence');
    const evidence = JSON.parse(readFileSync(f.evidencePath, 'utf8'));
    same(evidence.commit, f.base, 'evidence records the commit actually tested');
    same(evidence.time, now, 'evidence records the full-run time');
    same(evidence.tier, 'full', 'evidence names its tier');
    same(evidence.passed, !fail, 'evidence records passing and failing results honestly');
    same(evidence.dirty, false, 'clean fixture source is recorded clean');
    const status = report(f);
    same(status.fullRun.exactHead, !fail, 'status accepts complete real writer output only when passed');
    same(status.fullRun.status, fail ? 'failed' : 'passed', 'real writer ledger retains its pass or fail result');
  });
  for (const timing of ['before', 'during']) await test(`runner captures source edits ${timing} testing`, async () => {
    const f = fixture(`runner-dirty-${timing}`);
    const edit = () => put(join(f.root, 'source.txt'), 'source edit\n');
    if (timing === 'before') edit();
    await runFixture(f, ['--tier', 'full'], { during: timing === 'during' ? edit : () => {} });
    check(existsSync(f.evidencePath), 'dirty run still writes honest evidence');
    same(JSON.parse(readFileSync(f.evidencePath, 'utf8')).dirty, true, `${timing}-run edit cannot produce clean evidence`);
  });
  await test('runner cannot certify a commit made during testing', async () => {
    const f = fixture('runner-head-changed');
    await runFixture(f, ['--tier', 'full'], { during: () => {
      put(join(f.root, 'source.txt'), 'new committed source\n');
      git(f.root, 'add', 'source.txt'); git(f.root, 'commit', '-m', 'concurrent change');
    } });
    check(existsSync(f.evidencePath), 'changed HEAD run has evidence');
    const evidence = JSON.parse(readFileSync(f.evidencePath, 'utf8'));
    check(evidence.dirty === true || evidence.passed === false, 'changing HEAD during execution invalidates its clean pass');
    same(evidence.commit, f.base, 'run evidence keeps its starting commit');
  });
  await test('runner excludes only its evidence from source dirt', async () => {
    const f = fixture('runner-evidence-dirty'); f.evidence();
    git(f.root, 'add', '-f', 'docs/board/checks/full-tier.json');
    git(f.root, 'commit', '-m', 'previous full evidence');
    f.evidence({ passed: false });
    await runFixture(f, ['--tier', 'full']);
    same(JSON.parse(readFileSync(f.evidencePath, 'utf8')).dirty, false, 'rewriting full-tier evidence does not contaminate source state');
    put(join(f.root, 'notes.md'), 'untracked documentation change\n');
    await runFixture(f, ['--tier', 'full']);
    same(JSON.parse(readFileSync(f.evidencePath, 'utf8')).dirty, true, 'untracked documentation is still dirty source');
  });
  await test('filtered, listed and night runs preserve full evidence', async () => {
    const f = fixture('runner-partial'); f.evidence({ passed: false });
    const before = readFileSync(f.evidencePath, 'utf8');
    for (const args of [['--tier', 'full', '--filter', 'fixture'], ['--tier', 'full', '--list'], ['--tier', 'night', '--since', 'HEAD', '--also', 'tools/test-fixture.mjs']]) {
      same(await runFixture(f, args), 0, `${args.join(' ')} completes`);
      same(readFileSync(f.evidencePath, 'utf8'), before, `${args.join(' ')} never overwrites complete full-tier evidence`);
    }
  });
  // QA-NIGHT-TIME-LIMIT: browser scenes the night had no time to start are neither passed nor failed, and a release needs them run.
  await test('a night with browser scenes not run for time is not a full-tier pass, and the status page says so', () => {
    const full = { schema: 1, date: '2026-09-22', source: 'a'.repeat(40), status: 'passed', size: 'full' };
    const unrun = { ...full, stages: [{ id: 'browser', passed: true, notRun: ['lab-view', 'story-kogane'], notRunReason: 'stop-at' }] };
    check(nightIsFullTierPass(full), 'a full night that passed is a full-tier pass');
    check(!nightIsFullTierPass(unrun), 'the same night with scenes not run is not');
    check(nightIsFullTierPass({ ...full, stages: [{ id: 'browser', passed: true }] }), 'a browser stage with nothing unrun still counts');
    check(nightIsFullTierPass({ ...unrun, stages: [{ id: 'frames', passed: true, notRun: ['x'] }] }), 'only the browser stage speaks for scenes');
    same(nightNotRun(unrun), ['lab-view', 'story-kogane'], 'the record names the scenes');
    same(nightNotRun(full), [], 'a record with no browser stage has none');
    const f = fixture('night-not-run');
    put(join(f.root, 'docs/board/checks/night-2026-09-22.json'), JSON.stringify(unrun));
    const result = report(f);
    same([result.night.result, result.night.fullTierPass, result.night.notRun], ['passed', false, 2], 'the status report counts them without calling the night a failure');
    const line = renderStatus(result, f.root).split('\n').find(row => row.startsWith('Latest nightly check:'));
    check(/2 browser scenes not run for time, so not a full-tier pass; passed/.test(line), 'the status page says it in plain words: ' + line);
    put(join(f.root, 'docs/board/checks/night-2026-09-22.json'), JSON.stringify(full));
    const clean = report(f);
    same([clean.night.fullTierPass, clean.night.notRun], [true, undefined], 'a night with nothing unrun is unchanged');
    check(!renderStatus(clean, f.root).includes('not run for time'), 'and the status page adds nothing');
  });
  // QA-NIGHT-TIME-LIMIT part 2: the release question is answered by the newest full night plus every night since it.
  await test('release cover: the newest full night and every night since, each cured and each comparing with the night before', () => {
    const sha = letter => letter.repeat(40);
    const full = (date, source, extra = {}) => ({ schema: 1, date, source, status: 'passed', size: 'full', ...extra });
    const usual = (date, source, base, extra = {}) => ({ schema: 1, date, source, status: 'passed', size: 'partial', sizeDetail: { base }, ...extra });
    const sameCommit = (source, commit) => source === commit;
    const cover = (records, commit) => releaseCover(records, commit, sameCommit);
    const A = full('2026-12-06', sha('a')), B = usual('2026-12-07', sha('b'), sha('a')), C = usual('2026-12-08', sha('c'), sha('b'));
    same(cover([A], sha('a')).covered, true, 'a full night that passed covers its own commit');
    same(cover([A, B, C], sha('c')).covered, true, 'a full night and the usual nights since, each comparing with the one before, cover the last night\'s commit');
    same(cover([C, A, B], sha('c')).nights, ['2026-12-07', '2026-12-08'], 'the records may come in any order; the nights since are named');
    same(cover([A, B, C], sha('d')).covered, false, 'a commit after the last night is not covered');
    check(/commits after the night of 2026-12-08 \(ccccccccc\) have not been tested/.test(cover([A, B, C], sha('d')).reason), 'and the reason says which night it follows');
    same(releaseCover([A, B, C], sha('d'), (source, commit) => commit === sha('d')).covered, true, 'notes added after the last night do not matter (the caller decides what counts as notes)');
    const gap = cover([A, usual('2026-12-08', sha('c'), sha('z'))], sha('c'));
    same(gap.covered, false, 'a night that compared with some other commit leaves commits between the nights untested');
    check(/did not compare with the night of 2026-12-06/.test(gap.reason), 'the reason names the night it should have compared with');
    same(cover([A, { ...B, sizeDetail: undefined }], sha('b')).covered, false, 'a night that does not say what it compared with cannot show the chain is whole');
    const standing = cover([A, { ...B, status: 'standing' }, C], sha('c'));
    same(standing.covered, false, 'a night with known failures still standing is not cured');
    check(/still standing/.test(standing.reason), 'the reason says so: ' + standing.reason);
    const failed = cover([A, { ...B, status: 'failed' }, C], sha('c'));
    same(failed.covered, false, 'a failed night is not cured either');
    check(/night of 2026-12-07 failed/.test(failed.reason), 'the reason says so: ' + failed.reason);
    const unrun = { stages: [{ id: 'browser', passed: true, notRun: ['lab-view'], notRunReason: 'stop-at' }] };
    same(cover([A, { ...B, ...unrun }, C], sha('c')).covered, false, 'a usual night with scenes not run for time leaves them untested');
    same(cover([{ ...A, ...unrun }], sha('a')).covered, false, 'a full night with scenes not run does not cover them');
    same(cover([{ ...A, status: 'standing' }], sha('a')).covered, false, 'a full night with known failures standing does not cover its commit');
    same(cover([A, { ...B, status: 'failed' }, full('2026-12-08', sha('c'), { sizeDetail: { base: sha('b') } })], sha('c')).covered, true, 'a later full night starts the chain again, whatever came before it');
    same(cover([A, usual('2026-12-07', sha('b'), sha('a'))], sha('b')).fullNight, '2026-12-06', 'the answer names the full night');
    same(cover([], sha('a')).covered, false, 'no night at all covers nothing');
    same(cover([usual('2026-12-07', sha('b'), sha('a'))], sha('b')).covered, false, 'usual nights alone cover nothing without a full night');
    // The status page reads the real records and says the answer in one line.
    const f = fixture('release-cover');
    put(join(f.root, 'docs/board/checks/night-2026-12-06.json'), JSON.stringify(A));
    put(join(f.root, 'docs/board/checks/night-2026-12-07.json'), JSON.stringify(B));
    put(join(f.root, 'docs/board/checks/night-2026-12-08.json'), 'not json');
    same(nightRecords(f.root).map(row => row.date), ['2026-12-06', '2026-12-07'], 'an unreadable record is skipped');
    const result = report(f);
    same(result.release.covered, false, 'the fixture\'s own commit follows those nights, so it is not covered');
    const line = renderStatus(result, f.root).split('\n').find(row => row.startsWith('Release cover from nights:'));
    check(/^Release cover from nights: no; commits after the night of 2026-12-07 /.test(line), 'the status page gives the answer in words: ' + line);
  });
  // RELEASE-COVER-RULE-19: "every failure they found is cured and has passed again" is read from the records, and what the
  // records cannot show (a lane run, an off switch) is named for a person to check.
  await test('release cover follows rule 19: a failure that passed again no longer holds, and what is left is named', () => {
    const sha = letter => letter.repeat(40);
    const night = (date, source, extra = {}) => ({ schema: 1, date, source, status: 'passed', size: 'partial', ...extra });
    const failedFull = night('2026-12-06', sha('a'), { size: 'full', status: 'failed',
      failures: [{ name: 'full: tools/test-a.mjs [2/4]' }, { name: 'browser: scene-x' }, { name: 'frames' }] });
    const cure = (extra = {}) => night('2026-12-07', sha('b'), { sizeDetail: { base: sha('a') }, stages: [
      { id: 'full', passed: true, carried: { passed: ['tools/test-a.mjs'], failed: [] } },
      { id: 'frames', passed: true },
      { id: 'browser', passed: true, passedNames: ['scene-x', 'scene-late'] }], ...extra });
    const cured = releaseCover([failedFull, cure()], sha('b'));
    same([cured.covered, cured.fullNight, cured.toCheck], [true, '2026-12-06', null],
      'the newest full night starts the chain even though it failed, and a later night that passed each failure again cures it');
    check(/every failure they found has passed again/.test(cured.reason), 'the answer does not claim the nights all passed: ' + cured.reason);

    const open = releaseCover([failedFull, cure({ stages: [{ id: 'browser', passed: true, passedNames: ['scene-x'] }] })], sha('b'));
    same([open.covered, open.toCheck.failures, open.toCheck.laneSince], [false, ['full: tools/test-a.mjs', 'frames'], null],
      'a suite and a frame check that did not run again stay open, a sharded suite once under its own name');
    same(releaseCover([failedFull, cure({ status: 'failed', failures: [{ name: 'browser: scene-x' }], stages: [] })], sha('b')).toCheck.failures,
      ['full: tools/test-a.mjs', 'browser: scene-x', 'frames'], 'a thing that failed again is still open, once');

    const left = night('2026-12-06', sha('a'), { size: 'full', stages: [{ id: 'browser', passed: true, notRun: ['scene-late', 'scene-never'] }] });
    const partly = releaseCover([left, cure()], sha('b'));
    same([partly.covered, partly.toCheck.notRun], [false, ['scene-never']], 'a scene left for time stays open until a later night runs it');
    same(releaseCover([night('2026-12-06', sha('a'), { size: 'full', status: 'failed', failures: [{ name: 'browser' }] }), cure()], sha('b')).covered,
      false, 'a stage that never ran its checks is not made good by a later usual night');

    const after = releaseCover([failedFull, cure()], sha('c'));
    same([after.covered, after.toCheck.failures, after.toCheck.laneSince], [false, [], sha('b')],
      'commits after the newest night are never called covered, and the lane tier since that night is what they need');
    same(releaseCover([failedFull, cure({ sizeDetail: { base: sha('z') } })], sha('b')).toCheck, null, 'a broken chain offers nothing to check by hand');

    const f = fixture('release-cover-rule-19');
    put(join(f.root, 'docs/board/checks/night-2026-12-06.json'), JSON.stringify(failedFull));
    const page = renderStatus(report(f), f.root);
    const line = page.split('\n').find(row => row.startsWith('Rule 19 still asks for:'));
    check(line?.includes('full: tools/test-a.mjs, browser: scene-x, frames'), 'the page names what has not passed again: ' + line);
    check(line?.includes('`node tools/run-tests.mjs --tier lane --changed --since aaaaaaaaa --jobs 4`'), 'and the lane run for the later commits');
    check(line?.endsWith('This page cannot see a lane run or what is behind a switch.'), 'and what it cannot see');
  });
} finally {
  // Only the unique temporary fixture directory created above is removed.
  rmSync(sandbox, { recursive: true, force: true });
}
for (const failure of failures) console.error(`FAIL ${failure}`);
console.log(`Build status: ${checks} checks, ${failures.length} failing scenarios.`);
if (failures.length) process.exitCode = 1;
