import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectRepository } from './test-repo-hygiene.mjs';
import { discoverSuites, selectPlan } from './run-tests.mjs';

// CLEAN-01: all scanned paths belong to throwaway fixtures. No game save,
// browser, build output, or live checkout is opened by these checks.
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const hygieneTool = join(projectRoot, 'tools/test-repo-hygiene.mjs');
const auditTool = join(projectRoot, 'tools/repo-audit.mjs');
const sandbox = mkdtempSync(join(tmpdir(), 'duel-repo-hygiene-'));
let checks = 0;
const failures = [];
const same = (actual, expected, label) => { checks++; assert.deepEqual(actual, expected, label); };
const check = (value, label) => { checks++; assert.ok(value, label); };
function test(label, action) {
  try { action(); } catch (error) { failures.push(`${label}: ${error.message}`); }
}
function put(root, name, contents = 'fixture\n') {
  const path = join(root, name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
}
function fixture(name) {
  const root = join(sandbox, name);
  mkdirSync(root, { recursive: true });
  put(root, 'package.json', '{"type":"module"}\n');
  put(root, 'src/main.js', 'export const game = true;\n');
  put(root, 'public/assets/models/current.glb', 'current runtime asset');
  return root;
}
function run(tool, root) {
  const result = spawnSync(process.execPath, [tool, '--root', root, '--json'], {
    cwd: root, encoding: 'utf8', shell: false, windowsHide: true, timeout: 15000,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
  });
  check(!result.error, `tool launches: ${result.error?.message}`);
  let report;
  try { report = JSON.parse(result.stdout); }
  catch { throw Error(`expected a JSON report; exit ${result.status}; stderr: ${result.stderr.trim() || '(empty)'}`); }
  return { ...result, report };
}
function git(root, ...args) {
  const result = spawnSync('git', ['-C', root, ...args], {
    encoding: 'utf8', shell: false, windowsHide: true,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
  });
  same(result.status, 0, `fixture Git ${args.join(' ')}: ${result.stderr.trim()}`);
  return result.stdout.trim();
}
function snapshot(root) {
  const rows = [];
  function walk(path) {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const item = join(path, entry.name);
      if (entry.isDirectory()) walk(item);
      else rows.push([relative(root, item).replaceAll('\\', '/'), createHash('sha256').update(readFileSync(item)).digest('hex')]);
    }
  }
  walk(root);
  return rows.sort(([a], [b]) => a.localeCompare(b));
}

try {
  test('lane tier always runs placement checks', () => {
    const suites = discoverSuites();
    check(suites.includes('tools/test-repo-hygiene.mjs'), 'placement suite is discovered');
    const lane = selectPlan(suites, { tier: 'lane', affected: ['tools/test-speed-format.mjs'] });
    check(lane.some(task => task.suite === 'tools/test-repo-hygiene.mjs'),
      'unrelated changes still run the placement check in the lane tier');
  });

  test('correctly placed files pass', () => {
    const root = fixture('valid-placement');
    const { status, report } = run(hygieneTool, root);
    same(status, 0, 'valid repository exits successfully');
    same(report.failures, [], 'runtime assets and normal source files have valid homes');
  });

  for (const [label, path, contents] of [
    ['raw audio source in public', 'public/assets/audio/engine-source.wav', 'RAW SOURCE'],
    ['raw tire source in public', 'public/assets/audio/tire-squeal.wav', 'RAW SOURCE'],
    ['loose Wasteland photo', 'public/assets/models/wasteland/yard/source.PNG', 'SOURCE'],
    ['portable export in public', 'public/assets/models/unlocks/titan_monster.glb', 'DONOR'],
    ['classic manifest in public', 'public/assets/models/classics/manifest.json', '{}'],
    ['unlock manifest in public', 'public/assets/models/unlocks/manifest.json', '{}'],
    ['shared reference in public', 'public/assets/reference/nested/credits.md', 'REFERENCE'],
    ['shared reference in mixed-case public folder', 'public/assets/Reference/sheet.png', 'REFERENCE'],
    ['Blender source in public', 'public/assets/models/source.blend', 'BLENDER'],
    ['Blender script in public', 'public/assets/models/source.py', 'SOURCE'],
    ['raw review evidence in docs', 'docs/board/looks/race-capture.png', 'RAW CAPTURE'],
    ['raw audio in checks', 'docs/board/checks/race-capture.wav', 'RAW AUDIO'],
    ['raw video in tools', 'tools/captures/race.webm', 'RAW VIDEO'],
    ['raw JPG in tools', 'tools/captures/race.jpg', 'RAW JPG'],
    ['raw people portrait', 'docs/board/looks/people/clinker-front.jpg', 'RAW FRAME'],
    ['raw scout capture', 'docs/board/looks/ash-vehicles/scout-round-1-front.jpg', 'RAW FRAME'],
    ['raw hauler capture', 'docs/board/looks/ash-vehicles/hauler-round-1-side.jpg', 'RAW FRAME'],
    ['raw trial portrait', 'docs/board/looks/people-trial/clinker-front.jpg', 'RAW FRAME'],
    ['rejected Night 2 paint take', 'tools/art/story-plates/night-2-try-1.jpg', 'UNSELECTED TAKE'],
    ['raw Night 2 Blender capture', 'docs/board/looks/story-plates/night-2-base.jpg', 'RAW FRAME'],
    ['unapproved second plate', 'tools/art/story-plates/night-3-painting.jpg', 'UNAPPROVED PLATE'],
    ['raw WebP in checks', 'docs/board/checks/race.webp', 'RAW WEBP'],
    ['earned-car raw PNG', 'docs/board/looks/earned-cars/car-2-round-2.png', 'RAW PNG'],
    ['earned-car unapproved JPEG extension', 'docs/board/looks/earned-cars/car-2-round-2.jpeg', 'RAW JPEG'],
    ['earned-car index zero', 'docs/board/looks/earned-cars/car-0-round-1.jpg', 'MISNAMED'],
    ['earned-car index beyond card range', 'docs/board/looks/earned-cars/car-4-round-1.jpg', 'MISNAMED'],
    ['earned-car round zero', 'docs/board/looks/earned-cars/car-2-round-0.jpg', 'MISNAMED'],
    ['earned-car round beyond cap', 'docs/board/looks/earned-cars/car-2-round-4.jpg', 'MISNAMED'],
    ['earned-car raw view suffix', 'docs/board/looks/earned-cars/car-2-round-2-front.jpg', 'RAW VIEW'],
    ['earned-car name in another family', 'docs/board/looks/crew/car-2-round-2.jpg', 'WRONG FAMILY'],
    ['earned-car nested raw directory', 'docs/board/looks/earned-cars/car-2/round-2.jpg', 'WRONG DIRECTORY'],
    ['unexpected root file', 'stray-output.bin', 'scratch'],
  ]) test(`${label} fails placement`, () => {
    const root = fixture(label.replaceAll(' ', '-').toLowerCase());
    put(root, path, contents);
    const { status, report } = run(hygieneTool, root);
    same(status, 1, `${label} is a failing placement violation`);
    check(Array.isArray(report.failures), 'failure list is machine readable');
    check(report.failures.some(failure => String(failure).replaceAll('\\', '/').includes(path)),
      `failure identifies ${path}`);
  });

  test('a runtime texture allowlist matches the exact Wasteland path', () => {
    const root = fixture('runtime-texture');
    const approved = 'public/assets/models/wasteland/yard/runtime.webp';
    const other = 'public/assets/models/wasteland/cars/runtime.webp';
    put(root, approved);
    put(root, other);
    const allowlist = new Set([approved]);
    same(inspectRepository(root, [approved], allowlist).failures, [], 'approved consumer path passes');
    check(inspectRepository(root, [other], allowlist).failures.some(entry => entry.includes(other)),
      'the same filename in another folder still fails');
  });

  test('Blender reference photos and credits have a permanent home', () => {
    const root = fixture('blender-references');
    put(root, 'tools/blender/references/yard/photo.png');
    put(root, 'tools/blender/references/yard/CREDITS.md');
    same(run(hygieneTool, root).report.failures, [], 'source photo and credit pass placement');
  });

  test('Claude scratch is ignored and force-added scratch fails placement', () => {
    const root = fixture('claude-scratch');
    git(root, 'init', '--quiet');
    git(root, 'config', 'core.ignoreCase', 'false');
    put(root, '.gitignore', readFileSync(join(projectRoot, '.gitignore')));
    const scratch = ['crew-voices.html', 'evening-art.jpg', 'nested/proof.PNG', 'sheet.JPEG',
      'new-session-prompt.md', 'next-instructions.md', 'nested/Session-Prompt.TXT'].map(name => '.claude/' + name);
    for (const path of scratch) put(root, path);
    put(root, '.claude/launch.json', '{}');
    put(root, '.claude/skills/example/SKILL.md', '# Maintained skill');
    same(git(root, 'check-ignore', '--', ...scratch).split(/\r?\n/).sort(), [...scratch].sort(),
      'the repository ignore rules cover each kind of scratch');
    const visible = git(root, 'ls-files', '--others', '--exclude-standard', '--', '.claude').split(/\r?\n/);
    same(visible.sort(), ['.claude/launch.json', '.claude/skills/example/SKILL.md'], 'configuration stays visible');
    same(run(hygieneTool, root).report.failures, [], 'local ignored files do not fail placement');
    git(root, 'add', '--force', '--', ...scratch);
    // Placement must still reject the staged blob after its working copy is removed.
    rmSync(join(root, scratch[0]));
    const { status, report } = run(hygieneTool, root);
    same(status, 1, 'tracked scratch fails placement');
    for (const path of scratch) check(report.failures.includes(path + ': local Claude scratch must stay out of Git'),
      path + ' is identified even after a forced add');
  });

  test('change notes and card files follow the board', () => {
    const root = fixture('board-documents');
    put(root, 'docs/board/board.yaml', [
      'completed: [DONE-1, DEEP-LIFE]',
      'tasks:',
      '  - id: OPEN-1',
      '    status: backlog',
      '    needs: [NEED-1]',
      '  - id: CLOSED-1',
      '    status: merged',
    ].join('\n'));
    for (const id of ['OPEN-1', 'DEEP-LIFE', 'DRIVE-LESSON-3', 'DRIVE-LESSON-FINISH',
      'HELI-PAY-CONTINUE', 'LAB-TUNE', 'LESSONS-V2-LINES']) put(root, 'docs/changes/' + id + '.md');
    put(root, 'docs/board/cards/OPEN-1.md');
    same(run(hygieneTool, root).report.failures, [], 'open work and the six legacy notes pass');
    const offenders = ['docs/changes/NEED-1.md', 'docs/changes/OPEN-10.md', 'docs/changes/DONE-1.md',
      'docs/changes/CLOSED-1.md', 'docs/changes/LAB-TUNE-2.md', 'docs/board/cards/DONE-1.md',
      'docs/board/cards/CLOSED-1.md', 'docs/board/cards/DEEP-LIFE.md'];
    for (const path of offenders) put(root, path);
    const {status, report} = run(hygieneTool, root);
    same(status, 1, 'stale board documents fail the command');
    same(report.failures.map(message => message.split(':')[0]).sort(), offenders.sort(),
      'completed and unknown notes fail, and the note exception never covers a completed card');
  });

  test('board document caps count blank and unterminated lines', () => {
    const root = fixture('board-line-limits');
    const decisions = 'docs/board/decisions.md';
    const log = 'docs/board/run-log.md';
    put(root, decisions, '\n'.repeat(140));
    put(root, log, 'entry\r\n'.repeat(399) + 'last entry');
    same(run(hygieneTool, root).report.failures, [], 'both caps are inclusive');
    put(root, decisions, '\n'.repeat(140) + 'one more');
    put(root, log, 'entry\r\n'.repeat(401));
    const {status, report} = run(hygieneTool, root);
    same(status, 1, 'line caps are hard failures');
    same(report.failures.sort(), [
      decisions + ': 141 lines exceed the 140-line limit',
      log + ': 401 lines exceed the 400-line limit',
    ], 'both overruns report the document, count and limit');
  });

  test('a kept audio take has a valid home in audio-src', () => {
    const root = fixture('kept-audio');
    put(root, 'audio-src/voices/gatekeeper-welcome.mp3', 'kept voice take');
    const { status, report } = run(hygieneTool, root);
    same(status, 0, 'SPEC 0.9 kept audio passes placement');
    same(report.failures, [], 'audio in audio-src is a kept source, not a raw capture');
  });

  test('runtime vehicles and their armor kits keep their public homes', () => {
    const root = fixture('runtime-vehicle-models');
    for (const name of ['car-concept.glb', 'unlocks/nissan_skyline_gtr_r34.glb',
      'unlocks/mcmurtry_speirling.glb', 'wasteland/kits/titan_monster.glb']) {
      put(root, 'public/assets/models/' + name, 'RUNTIME MODEL');
    }
    same(run(hygieneTool, root).report.failures, [], 'runtime GLBs pass placement');
  });

  test('size targets report without blocking a lane', () => {
    const root = fixture('large-runtime-file');
    const path = 'public/assets/models/large-runtime.glb';
    put(root, path, Buffer.alloc(9 * 1024 * 1024, 1));
    const { status, report } = run(hygieneTool, root);
    same(status, 0, 'an oversized runtime asset is advisory');
    same(report.failures, [], 'size alone creates no placement failures');
    check(report.targets && typeof report.targets === 'object', 'size target results are reported');
    check(JSON.stringify(report.targets).includes(path), 'advisory result identifies the large runtime file');
  });

  test('art and ordinary files use separate advisory limits', () => {
    const root = fixture('art-size-target');
    put(root, 'tools/size-targets.json', JSON.stringify({artSourceFileBytes: 8, ordinaryTrackedFileBytes: 2}));
    const small = 'tools/blender/references/shared/small.png';
    const large = 'tools/blender/references/shared/large.png';
    const ordinary = 'tools/recipe.txt';
    put(root, small, Buffer.alloc(8));
    put(root, large, Buffer.alloc(9));
    put(root, ordinary, 'abc');
    const {failures, targets} = inspectRepository(root, [small, large, ordinary]);
    same(failures, [], 'size limits are advisory');
    same(targets.advisory.oversizedArtSourceFiles, [{path: large, bytes: 9}], 'only art above its target is reported');
    same(targets.advisory.oversizedOrdinaryFiles, [{path: ordinary, bytes: 3}], 'other files keep the ordinary target');
  });

  test('one round summary JPG has a valid review home', () => {
    const root = fixture('round-summary');
    put(root, 'docs/board/looks/crew/round-1.jpg', 'compressed review sheet');
    put(root, 'docs/board/looks/ash-vehicles/scout-round-1.jpg', 'compressed scout comparison sheet');
    put(root, 'docs/board/looks/ash-vehicles/hauler-round-1.jpg', 'compressed hauler comparison sheet');
    put(root, 'docs/board/looks/people/clinker.sheet.jpg', 'current movement strips');
    put(root, 'docs/board/looks/crew/round-1-review.md', '# Review\n');
    const { status, report } = run(hygieneTool, root);
    same(status, 0, 'the approved review sheet and note pass placement');
    same(report.failures, [], 'round summary JPG is not treated as a raw capture');
  });

  test('a look-test sheet JPG has a valid review home', () => {
    const root = fixture('look-sheet');
    put(root, 'docs/board/looks/the-deep/look-1.jpg', 'compressed look sheet');
    put(root, 'docs/board/looks/the-deep/look-1-review.md', '# Review\n');
    const { status, report } = run(hygieneTool, root);
    same(status, 0, 'a look-test sheet and its note pass placement');
    same(report.failures, [], 'look-N.jpg is a review sheet, not a raw capture');
  });

  test('the single Night 2 trial keeps its review sheet and original painting outside public', () => {
    const root = fixture('night-two-painting');
    put(root, 'docs/board/looks/story-plates/night-2.jpg', 'comparison with its laptop panel');
    put(root, 'tools/art/story-plates/night-2-painting.jpg', 'selected original painting');
    const {status,report} = run(hygieneTool, root);
    same(status, 0, 'the two Night 2 paths pass placement');
    same(report.failures, [], 'the card-prescribed sheet and selected source have review homes');
  });

  test('the three earned-car cards have exact bounded review sheet names', () => {
    const root = fixture('earned-car-sheets');
    for (const car of [1, 2, 3]) {
      put(root, `docs/board/looks/earned-cars/car-${car}-review.md`, '# Current car review\n');
      for (const round of [1, 2, 3])
        put(root, `docs/board/looks/earned-cars/car-${car}-round-${round}.jpg`, 'compressed car sheet');
    }
    const { status, report } = run(hygieneTool, root);
    same(status, 0, 'all nine exact card-prescribed car/round paths pass placement');
    same(report.failures, [], 'only the explicit earned-cars names join the existing round/look names');
  });

  test('aggregate review size above its unchanged target is reported without blocking placement', () => {
    const root = fixture('large-look-directory'), sheetBytes = 490_000, sheetCount = 41;
    for (let round = 1; round <= sheetCount; round++)
      put(root, `docs/board/looks/crew/round-${round}.jpg`, Buffer.alloc(sheetBytes, 1));
    const { status, report } = run(hygieneTool, root);
    same(status, 0, 'correctly placed bounded sheets do not fail solely for aggregate size');
    same(report.failures, [], 'size targets remain advisory under current AGENTS');
    same(report.targets.limits.lookDirectoryBytes, 20_000_000, 'the literal aggregate target stays unchanged');
    same(report.targets.advisory.lookDirectoryBytes, sheetBytes * sheetCount, 'aggregate byte reporting is exact');
    check(report.targets.advisory.lookDirectoryBytes > report.targets.limits.lookDirectoryBytes,
      'fixture actually exceeds the target');
    same(report.targets.advisory.oversizedLookSheets, [], 'each fixture sheet remains within the 500 KB publication limit');
  });

  test('audit reports cleanup candidates without changing files', () => {
    const root = fixture('audit');
    put(root, 'public/assets/models/orphan.glb', 'unreferenced runtime asset');
    put(root, 'src/orphan.js', 'export const unusedThing = true;\n');
    put(root, 'src/tool-used.js', 'export const usedThing = true;\n');
    put(root, 'tools/consumer.mjs', "import {usedThing} from '../src/tool-used.js';\n");
    put(root, 'src/core-entry.js', 'export const coreEntry = true;\n');
    put(root, 'tools/run-suite.mjs', "const CORE_SUITE = 'src/core-entry.js';\n");
    put(root, 'src/comment-only.js', 'export const trulyUnused = true;\n');
    put(root, 'tools/comment.mjs', '// src/comment-only.js has no import or entry\n');
    put(root, 'src/feature-flags.js', "export const FEATURE_STATES = Object.freeze({ 'old-switch': 'on' });\n");
    put(root, 'tests/legacy-removed.test.js', 'export const removedBehavior = true;\n');
    put(root, 'docs/README.md', '# Current docs\n\n- [Index](README.md)\n');
    put(root, 'docs/extra.md', '# Unindexed fixture note\n');
    put(root, '.lanes/old-lane/note.txt', 'idle lane fixture\n');
    const before = snapshot(root);
    const { status, report } = run(auditTool, root);
    same(status, 0, 'audit completes without treating candidates as failures');
    for (const key of ['largestFiles', 'folderSizes', 'runtimeAssetCandidates', 'moduleCandidates',
      'exportCandidates', 'removedFeatureTestCandidates', 'unindexedDocs', 'fullyOnSwitches', 'lanes']) {
      check(report[key] !== undefined, `audit includes ${key}`);
    }
    check(JSON.stringify(report.largestFiles).includes('orphan.glb'), 'largest file list names fixture files');
    check(JSON.stringify(report.folderSizes).includes('public'), 'folder sizes include public assets');
    check(JSON.stringify(report.runtimeAssetCandidates).includes('orphan.glb'), 'unreferenced runtime asset is flagged');
    check(JSON.stringify(report.moduleCandidates).includes('orphan.js'), 'unimported module is flagged');
    check(!JSON.stringify(report.moduleCandidates).includes('tool-used.js'), 'module imported only by a tool is retained');
    check(!JSON.stringify(report.moduleCandidates).includes('core-entry.js'), 'named test entry is retained');
    check(report.moduleCandidates.some(row => row.path === 'src/comment-only.js'),
      'a comment mentioning a module does not prove it is used');
    check(JSON.stringify(report.exportCandidates).includes('unusedThing'), 'unreferenced export is flagged');
    check(!report.exportCandidates.some(row => row.name === 'usedThing'), 'export imported only by a tool is retained');
    check(JSON.stringify(report.removedFeatureTestCandidates).includes('legacy-removed.test.js'),
      'test for removed behavior is flagged');
    check(JSON.stringify(report.unindexedDocs).includes('extra.md'), 'unindexed document is flagged');
    check(JSON.stringify(report.fullyOnSwitches).includes('old-switch'), 'fully enabled switch is flagged');
    check(JSON.stringify(report.lanes).includes('old-lane'), 'stale lane folder is reported, not removed');
    same(snapshot(root), before, 'audit leaves every fixture file unchanged');
  });

  test('audit distinguishes merged, dirty, and unmerged lane worktrees', () => {
    const root = fixture('git-lanes/integration');
    git(root, 'init', '-b', 'integration/wasteland');
    git(root, 'config', 'user.name', 'Repo audit fixture');
    git(root, 'config', 'user.email', 'fixture@example.invalid');
    git(root, 'add', '.');
    git(root, 'commit', '-m', 'fixture baseline');
    const mergedPath = join(sandbox, 'git-lanes', 'lane-merged');
    const unmergedPath = join(sandbox, 'git-lanes', 'lane-unmerged');
    git(root, 'worktree', 'add', '-b', 'lane/tool/merged', mergedPath);
    git(root, 'worktree', 'add', '-b', 'lane/tool/unmerged', unmergedPath);
    put(mergedPath, 'uncommitted-note.txt', 'dirty lane\n');
    put(unmergedPath, 'new-work.txt', 'unmerged lane work\n');
    git(unmergedPath, 'add', 'new-work.txt');
    git(unmergedPath, 'commit', '-m', 'unmerged fixture work');
    const { status, report } = run(auditTool, root);
    same(status, 0, 'audit reads temporary worktree state');
    const merged = report.lanes.find(row => row.branch === 'lane/tool/merged');
    const unmerged = report.lanes.find(row => row.branch === 'lane/tool/unmerged');
    check(merged, 'merged lane appears in audit');
    check(unmerged, 'unmerged lane appears in audit');
    same(merged.mergedIntoIntegration, true, 'merged ancestry is reported');
    same(merged.dirty, true, 'uncommitted lane work is reported');
    same(unmerged.mergedIntoIntegration, false, 'unmerged lane is not called merged');
    same(unmerged.dirty, false, 'clean lane is reported clean');
    check(typeof merged.lastActivity === 'string' && merged.lastActivity.length > 0,
      'merged lane has last activity time');
    check(typeof unmerged.lastActivity === 'string' && unmerged.lastActivity.length > 0,
      'unmerged lane has last activity time');
    check(existsSync(mergedPath) && existsSync(unmergedPath), 'audit leaves both lane folders in place');
  });
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

console.log(`CLEAN-01 repository hygiene: ${checks} checks, ${failures.length} failures.`);
for (const failure of failures) console.error(`FAIL ${failure}`);
if (failures.length) process.exitCode = 1;
