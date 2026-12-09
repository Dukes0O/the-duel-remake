import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, relative, resolve, join, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseBoard } from './board.mjs';
import { evidenceDate } from './evidence-date.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const LIVE_ROOT = 'C:/Users/kyleb/dev/the-duel-remake';
export const FULL_TIER_FILE = 'docs/board/checks/full-tier.json';

// Inspection must not refresh an index or contact a remote.
function git(root, args, optional = false) {
  const result = spawnSync('git', ['-C', root, ...args], {
    encoding: 'utf8', shell: false, windowsHide: true,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
  });
  if (result.error || result.status !== 0) {
    if (optional) return null;
    throw Error(`Git inspection failed (${args[0]}): ${result.error?.message || result.stderr.trim()}`);
  }
  return result.stdout;
}

export function sourceState(root) {
  const commit = git(root, ['rev-parse', 'HEAD']).trim();
  const entries = git(root, ['status', '--porcelain=v1', '-z', '--untracked-files=all', '--no-renames'])
    .split('\0').filter(Boolean);
  // Only the runner's own ledger is exempt. STATUS and every other document count.
  const paths = entries.map(entry => entry.slice(3)).filter(path => path !== FULL_TIER_FILE);
  return { commit, dirty: paths.length > 0, paths };
}

function jsonFile(path) {
  try { return { value: JSON.parse(readFileSync(path, 'utf8')), issue: null }; }
  catch (error) { return { value: null, issue: error.code === 'ENOENT' ? 'missing' : 'invalid' }; }
}

function directoryBytes(path) {
  if (!existsSync(path)) return null;
  let total = 0;
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    const child = join(path, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) total += directoryBytes(child) ?? 0;
    else if (entry.isFile()) total += statSync(child).size;
  }
  return total;
}

const SIZE_ROWS = [
  ['Build `dist/`', 'buildBytes', 'dist'],
  ['Wasteland models', 'wastelandAssetBytes', 'public/assets/models/wasteland'],
  ['Largest runtime file', 'runtimeFileBytes', null],
  ['Largest ordinary tracked file', 'ordinaryTrackedFileBytes', null],
  ['Largest art source file', 'artSourceFileBytes', null],
  ['Largest review sheet', 'lookSheetBytes', null],
  ['Review `looks/`', 'lookDirectoryBytes', 'docs/board/looks'],
  ['Added bytes in last merge', 'mergeAddedBytes', null],
  ['All `public/`', 'publicBytes', 'public'],
  ['Git objects', 'gitObjectBytes', null],
  ['Lane folders', 'laneCount', null],
];
function largestFile(path, predicate = () => true) {
  if (!existsSync(path)) return null;
  let max = 0;
  function visit(folder) {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const child = join(folder, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) visit(child);
      else if (entry.isFile() && predicate(child)) max = Math.max(max, statSync(child).size);
    }
  }
  visit(path);
  return max;
}
function lastMergeAddedBytes(root) {
  const merge = git(root, ['log', '-1', '--merges', '--format=%H'], true)?.trim();
  if (!merge) return null;
  const parent = git(root, ['rev-parse', `${merge}^1`], true)?.trim();
  if (!parent) return null;
  // Include blobs created and later removed on the lane. They remain reachable
  // through its commits and consume Git storage even if the merge tip omits them.
  const objects = [...new Set((git(root, ['rev-list', '--objects', merge, `^${parent}`], true) ?? '')
    .split('\n').filter(Boolean).map(line => line.split(' ', 1)[0]))];
  if (!objects.length) return 0;
  const result = spawnSync('git', ['-C', root, 'cat-file', '--batch-check=%(objectname) %(objecttype) %(objectsize)'], {
    input: objects.join('\n') + '\n', encoding: 'utf8', shell: false, windowsHide: true,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
  });
  if (result.error || result.status !== 0) return null;
  return result.stdout.split('\n').reduce((sum, line) => {
    const match = line.match(/^[0-9a-f]+ blob (\d+)$/);
    return sum + (match ? Number(match[1]) : 0);
  }, 0);
}
function sizes(root) {
  const targets = jsonFile(join(root, 'tools/size-targets.json')).value ?? {};
  const previous = {};
  try {
    const oldStatus = readFileSync(join(root, 'docs/board/STATUS.md'), 'utf8');
    const oldFormat = /\| Item \| Before CLEAN-/.test(oldStatus);
    for (const [label, key] of SIZE_ROWS) {
      const row = oldStatus.split(/\r?\n/).find(line => line.startsWith(`| ${label} |`));
      const cells = row?.split('|').map(cell => cell.trim()) ?? [];
      const value = cells[oldFormat ? 3 : 2]?.match(/^([\d,]+)(?: B)?$/);
      if (value) {
        const measured = Number(value[1].replaceAll(',', ''));
        if (Number.isSafeInteger(measured)) previous[key] = measured;
      }
    }
  } catch { /* A first status has no prior measurement. */ }
  const tracked = (git(root, ['ls-files', '-z'], true) ?? '').split('\0').filter(Boolean);
  let ordinaryMax = 0, artSourceMax = 0;
  for (const path of tracked) {
    if (path.startsWith('public/') || path.startsWith('docs/board/looks/')) continue;
    const full = join(root, path);
    if (!existsSync(full)) continue;
    const stat = lstatSync(full);
    if (!stat.isFile()) continue;
    if (path.startsWith('tools/blender/references/')) artSourceMax = Math.max(artSourceMax, stat.size);
    else ordinaryMax = Math.max(ordinaryMax, stat.size);
  }
  const gitCount = git(root, ['count-objects', '-v'], true);
  const packKiB = Number(gitCount?.match(/^size-pack:\s*(\d+)$/m)?.[1]);
  const looseKiB = Number(gitCount?.match(/^size:\s*(\d+)$/m)?.[1]);
  const lanePath = join(root, '.lanes');
  const laneCount = existsSync(lanePath) ? readdirSync(lanePath, { withFileTypes: true }).filter(entry => entry.isDirectory() && !entry.isSymbolicLink()).length : 0;
  const rows = SIZE_ROWS.map(([label, key, path]) => {
    const full = path ? join(root, path) : null;
    let current = full && existsSync(full) && !lstatSync(full).isSymbolicLink()
      ? (lstatSync(full).isDirectory() ? directoryBytes(full) : statSync(full).size) : null;
    if (key === 'runtimeFileBytes') current = largestFile(join(root, 'public'));
    if (key === 'ordinaryTrackedFileBytes') current = ordinaryMax;
    if (key === 'artSourceFileBytes') current = artSourceMax;
    if (key === 'lookSheetBytes') current = largestFile(join(root, 'docs/board/looks'), file => /\.(jpg|jpeg)$/i.test(file));
    if (key === 'mergeAddedBytes') current = lastMergeAddedBytes(root);
    if (key === 'gitObjectBytes') current = Number.isFinite(packKiB) && Number.isFinite(looseKiB) ? (packKiB + looseKiB) * 1024 : null;
    if (key === 'laneCount') current = laneCount;
    return { label, key, current, previous: previous[key] ?? null, target: targets[key] ?? null };
  });
  return { rows, targetIssue: jsonFile(join(root, 'tools/size-targets.json')).issue };
}

export function writeFullTierEvidence(root, start, { result = null, plan = [], now = () => new Date() } = {}) {
  const end = sourceState(root);
  const complete = result !== null && plan.length > 0 && result.total === plan.length &&
    result.notRun === 0 && result.results?.length === plan.length &&
    plan.every((task, index) => result.results[index]?.label === task.label);
  const passed = complete && result.exitCode === 0 && result.passed === plan.length &&
    result.failures?.length === 0 && result.results.every(row => row.passed === true && row.exitCode === 0);
  const evidence = {
    schema: 1, commit: start.commit, time: now().toISOString(), tier: 'full', passed,
    dirty: start.dirty || end.dirty || start.commit !== end.commit,
    startDirty: start.dirty, endDirty: end.dirty, endCommit: end.commit, complete,
    total: plan.length, completed: result?.results?.length ?? 0,
    failures: result?.failures ?? [],
  };
  const target = join(root, FULL_TIER_FILE);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, JSON.stringify(evidence, null, 2) + '\n');
  return evidence;
}

function fullRun(root, integration, now) {
  const { value, issue } = jsonFile(join(root, FULL_TIER_FILE));
  let status = issue;
  if (!status) {
    const isCommit = commit => typeof commit === 'string' && /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(commit);
    const valid = value && value.schema === 1 && value.tier === 'full' &&
      isCommit(value.commit) && isCommit(value.endCommit) && typeof value.passed === 'boolean' &&
      typeof value.dirty === 'boolean' && typeof value.time === 'string' &&
      typeof value.startDirty === 'boolean' && typeof value.endDirty === 'boolean' &&
      typeof value.complete === 'boolean' && Number.isSafeInteger(value.total) && value.total > 0 &&
      Number.isSafeInteger(value.completed) && value.completed >= 0 && value.completed <= value.total &&
      Array.isArray(value.failures) && value.failures.every(failure => typeof failure === 'string') &&
      Number.isFinite(Date.parse(value.time)) && Date.parse(value.time) <= Date.parse(now);
    if (!valid) status = 'invalid';
    else if (value.commit !== integration.commit) status = 'stale';
    else if (!value.passed) status = 'failed';
    else if (value.dirty || integration.dirty) status = 'dirty';
    // A passing flag alone never grants green: require all writer provenance
    // and consistent, complete coverage, including explicit clean endpoints.
    else if (!value.complete || value.completed !== value.total || value.failures.length !== 0 ||
      value.startDirty || value.endDirty || value.endCommit !== value.commit) status = 'invalid';
    else status = 'passed';
  }
  return { status, exactHead: status === 'passed', commit: value?.commit ?? null,
    time: value?.time ?? null, evidence: value };
}


const CIRCUIT_FIELDS = new Set(['id', 'flag', 'state', 'price', 'grandPrix', 'releaseOrder']);

function variantOptions(source, offset, invalid) {
  // Nested placement callbacks can contain commas and objects. Only read options at the call’s top level.
  const tokens = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:[^'\\\r\n]|\\[^\r\n])*'|"(?:[^"\\\r\n]|\\[^\r\n])*"|[{}()[\]]|,|[^{}()[\],"'\/\x60]+|\/(?![/*])/y;
  const closing = { '{': '}', '[': ']', '(': ')' };
  const stack = ['}'];
  const comments = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:[^'\\\r\n]|\\[^\r\n])*'|"(?:[^"\\\r\n]|\\[^\r\n])*"/g;
  const options = new Map();
  const readOption = end => {
    const option = source.slice(offset, end).replace(comments, token => token.startsWith('/') ? ' ' : token).trim();
    if (!option) return;
    const property = /^(\w+)\s*:\s*([\s\S]+)$/.exec(option);
    if (!property || options.has(property[1])) throw invalid();
    options.set(property[1], property[2]);
  };

  tokens.lastIndex = offset;
  for (let token; (token = tokens.exec(source));) {
    const value = token[0];
    if (Object.hasOwn(closing, value)) stack.push(closing[value]);
    else if (value === '}' || value === ')' || value === ']') {
      if (stack.pop() !== value) throw invalid();
      if (stack.length === 0) {
        readOption(token.index);
        if (!/^\s*\)/.test(source.slice(tokens.lastIndex))) throw invalid();
        return options;
      }
    } else if (value === ',' && stack.length === 1) {
      readOption(token.index);
      offset = tokens.lastIndex;
    }
  }
  throw invalid();
}

function variantMetadata(source, invalid) {
  const light = /^const\s+variant\s*=\s*lightVariant\(\s*\w+\s*,\s*parentManifest\s*,\s*\{/m.exec(source);
  const reverse = /^export\s+const\s+\{\s*definition\s*,\s*manifest\s*\}\s*=\s*reverseVariant\(\s*\w+\s*,\s*parentManifest\s*,\s*\{/m.exec(source);
  const exportsLight = /^export\s+const\s+manifest\s*=\s*variant\.manifest\s*;/m.test(source);
  const call = exportsLight ? light : reverse;
  const helper = exportsLight ? 'lightVariant' : 'reverseVariant';
  const helpers = /^import\s+\{([^}\n]+)\}\s+from\s+['"]\.\.\/circuit-variants\.js['"]/m.exec(source);
  if (!call || !helpers?.[1].split(',').some(name => name.trim() === helper)) throw invalid();

  const options = variantOptions(source, call.index + call[0].length, invalid);
  const allowed = exportsLight ? ['id', 'state', 'releaseOrder', 'name', 'look'] :
    ['id', 'state', 'releaseOrder', 'name', 'scriptStart', 'placements', 'adjust'];
  if ([...options.keys()].some(key => !allowed.includes(key))) throw invalid();
  const id = /^(['"])([a-z][a-z0-9-]*)\1$/.exec(options.get('id'))?.[2];
  const state = /^(['"])(dev|beta|on)\1$/.exec(options.get('state'))?.[2];
  const order = options.get('releaseOrder');
  const releaseOrder = /^(?:0|[1-9]\d*)$/.test(order) ? Number(order) : NaN;
  if (!id || !state || !Number.isSafeInteger(releaseOrder)) throw invalid();
  return { id, flag: id, state, releaseOrder };
}

function inheritsSummitSwitch(source, file, start) {
  if (file !== 'summit-time-attack.js' || !start) return false;
  const imported = /^import\s+\{[^}\n]*\bmanifest\s+as\s+(\w+)[^}\n]*\}\s+from\s+['"]\.\/summit-run\.js['"]/m.exec(source);
  if (!imported) return false;
  // Recognize the inherited flag and state in the Summit manifest's authored header.
  const header = source.slice(start.index + start[0].length);
  const fields = /^\s*id:\s*SUMMIT_ATTACK_ID\s*,\s*flag:\s*(\w+)\.flag\s*,\s*state:\s*(\w+)\.state\s*,/.exec(header);
  return fields?.[1] === imported[1] && fields[2] === imported[1];
}

function circuitMetadata(source, file) {
  const invalid = () => Error('Circuit manifest ' + file + ' has unknown or malformed literal metadata.');
  const start = /^export\s+const\s+manifest\s*=\s*Object\.freeze\(\s*\{/m.exec(source);
  if (inheritsSummitSwitch(source, file, start)) return null;
  if (!start) return variantMetadata(source, invalid);

  // Read one field at a time so commas and comment markers inside strings stay literal.
  const trivia = /(?:\s|\/\*[\s\S]*?\*\/|\/\/[^\n]*)*/y;
  const driver = /driver\s*:\s*Object\.freeze\(\s*\{/y;
  const field = /([a-zA-Z_$][\w$]*)\s*:\s*(?:'((?:[^'\\\r\n]|\\[^\r\n])*)'|"((?:[^"\\\r\n]|\\[^\r\n])*)"|([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)|(true|false))/y;
  const fields = {};
  let offset = start.index + start[0].length;
  while (true) {
    trivia.lastIndex = offset;
    trivia.exec(source);
    driver.lastIndex = trivia.lastIndex;
    if (driver.test(source)) break;
    field.lastIndex = trivia.lastIndex;
    const match = field.exec(source);
    if (!match) throw invalid();
    trivia.lastIndex = field.lastIndex;
    trivia.exec(source);
    if (source[trivia.lastIndex] !== ',') throw invalid();
    offset = trivia.lastIndex + 1;

    const [, key, singleQuoted, doubleQuoted, number, boolean] = match;
    if (!CIRCUIT_FIELDS.has(key)) continue;
    if (Object.hasOwn(fields, key)) throw invalid();
    fields[key] = singleQuoted ?? doubleQuoted ?? (number === undefined ? boolean === 'true' : Number(number));
  }
  if (typeof fields.id !== 'string' || typeof fields.flag !== 'string' ||
    !/^[a-z][a-z0-9-]*$/.test(fields.id) || !/^[a-z][a-z0-9-]*$/.test(fields.flag) ||
    !['dev', 'beta', 'on'].includes(fields.state) || !Number.isSafeInteger(fields.releaseOrder) || fields.releaseOrder < 0 ||
    !Number.isSafeInteger(fields.price) || fields.price < 0 || typeof fields.grandPrix !== 'boolean') throw invalid();
  return fields;
}

function circuitFeatureEntries(root, issues) {
  const folder = join(root, 'src/circuits');
  const rows = [], names = new Set(), ids = new Set(), orders = new Set();
  if (!existsSync(folder) || lstatSync(folder).isSymbolicLink()) {
    issues.push('Circuit manifests directory is unavailable.');
    return [];
  }
  const files = readdirSync(folder, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name));
  for (const file of files) {
    if (!file.isFile() || !/^[a-z][a-z0-9-]*\.js$/.test(file.name) || file.name === 'index.js') continue;
    try {
      const source = readFileSync(join(folder, file.name), 'utf8');
      if (!/^export\s+const\s+(?:manifest\b|\{[^}\n]*\bmanifest\b[^}\n]*\})/m.test(source)) continue;
      const fields = circuitMetadata(source, file.name);
      if (!fields) continue;
      if (names.has(fields.flag) || ids.has(fields.id) || orders.has(fields.releaseOrder))
        throw Error('Circuit manifest ' + file.name + ' has a duplicate id, flag or releaseOrder.');
      names.add(fields.flag); ids.add(fields.id); orders.add(fields.releaseOrder); rows.push(fields);
    } catch (error) {
      if (error.code) issues.push('Circuit manifest ' + file.name + ' could not be read (' + error.code + ').');
      else issues.push(error.message);
    }
  }
  return rows.sort((a, b) => a.releaseOrder - b.releaseOrder).map(row => [row.flag, row.state]);
}

function featureStates(root, issues) {
  // Read the declarative catalog, never import game code or access its storage.
  const source = readFileSync(join(root, 'src/feature-flags.js'), 'utf8');
  const catalog = source.match(/export\s+const\s+FEATURE_STATES\s*=\s*Object\.freeze\(\s*\{([^}]*)\}\s*\)/);
  if (!catalog) throw Error('Feature catalog format is unknown.');
  const body = catalog[1].replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '').trim()
    .replace(/\.\.\.\s*Object\.fromEntries\(\s*CIRCUIT_MANIFESTS\.map\(\s*manifest\s*=>\s*\[\s*manifest\.flag\s*,\s*manifest\.state\s*\]\s*\)\s*\)/g, '__CIRCUIT_MANIFESTS__');
  const entries = body.split(',').map(entry => entry.trim()).filter(Boolean);
  return Object.fromEntries(entries.flatMap(entry => {
    if (entry === '__CIRCUIT_MANIFESTS__') return circuitFeatureEntries(root, issues);
    const match = entry.match(/^(?:'([a-z][a-z0-9-]*)'|"([a-z][a-z0-9-]*)"|([a-z][a-z0-9-]*))\s*:\s*['"](dev|beta|on)['"]$/);
    if (!match) throw Error('Feature catalog entry is unknown: ' + entry);
    return [[match[1] || match[2] || match[3], match[4]]];
  }));
}

function worktrees(root) {
  const rows = [], fields = git(root, ['worktree', 'list', '--porcelain', '-z']).split('\0');
  let row = null;
  for (const field of fields) {
    if (field.startsWith('worktree ')) { row = { path: field.slice(9) }; rows.push(row); }
    else if (row && field.startsWith('branch ')) row.branch = field.slice(7).replace(/^refs\/heads\//, '');
    else if (row && field.startsWith('HEAD ')) row.commit = field.slice(5);
    else if (row && field.startsWith('locked')) row.locked = true;
    else if (row && field.startsWith('prunable')) row.prunable = true;
  }
  return rows;
}


function boardBranchCards(root, issues) {
  const path = join(root, 'docs/board/board.yaml'), result = new Map();
  if (!existsSync(path)) return result; // Legacy fixture/checkout without a board uses the name fallback.
  const text = readFileSync(path, 'utf8');
  for (const block of text.split(/(?=^  - id: )/m)) {
    const card = parseBoard(block)[0], branchLine = block.match(/^    branch: (.*)$/m);
    if (!card || !branchLine) continue;
    const raw = branchLine[1].trim();
    let branch = raw;
    if (raw.startsWith('"')) { try { branch = JSON.parse(raw); } catch { branch = null; } }
    else if (raw.startsWith("'")) branch = raw.match(/^'([^']*)'$/)?.[1] ?? null;
    if (typeof branch !== 'string' || !/^[a-zA-Z0-9_./+-]+$/.test(branch)) {
      issues.push('Card ' + card.id + ' has an unknown branch scalar.'); continue;
    }
    if (result.has(branch) && result.get(branch) !== card.id) {
      issues.push('Board branch ' + branch + ' belongs to multiple cards.'); result.set(branch, null);
    } else result.set(branch, card.id);
  }
  return result;
}

function lanes(root, liveRoot, commit, now, skipLanes, cardBranches) {
  const skippedBranches = new Set(skipLanes);
  const trees = worktrees(root);
  return git(root, ['for-each-ref', '--format=%(refname:short)%09%(objectname)%09%(committerdate:iso-strict)', 'refs/heads'])
    .trim().split('\n').filter(Boolean).map(line => line.split('\t'))
    .filter(([branch]) => /^(codex|lane)\//.test(branch)).map(([branch, head, date]) => {
      const tree = trees.find(row => row.branch === branch);
      const merged = git(root, ['merge-base', '--is-ancestor', head, commit], true) !== null;
      const changed = merged ? [] : (git(root, ['diff', '--name-only', `${commit}...${head}`], true) ?? '').trim().split('\n').filter(Boolean);
      let dirty = null, issue = null, dirtyPaths = [];
      const inspectionSkipped = skippedBranches.has(branch);
      if (tree && !inspectionSkipped) {
        try {
          // Lane cleanup must also preserve uncommitted evidence.
          const status = git(tree.path, ['status', '--porcelain=v1', '--untracked-files=all']);
          dirtyPaths = status.split('\n').filter(Boolean).map(line => line.slice(3).trim());
          dirty = dirtyPaths.length > 0;
        } catch (error) { issue = error.message; }
      }
      const protectedRoot = tree && [root, liveRoot].filter(Boolean).some(path => resolve(path) === resolve(tree.path));
      const card = cardBranches.has(branch) ? cardBranches.get(branch) ?? 'unknown'
        : branch.match(/(?:^|\/)([a-z]+-\d+(?:-p\d+)?)(?:-|$)/i)?.[1].toUpperCase() ?? 'unknown';
      return { branch, commit: head, ageDays: Math.max(0, Math.floor((Date.parse(now) - Date.parse(date)) / 86400000)),
        path: tree?.path ?? null, dirty, merged, card, lastCommit: date, inspectionSkipped,
        activity: inspectionSkipped ? 'inspection skipped by request; uncommitted state unknown'
          : dirty ? 'uncommitted changes; exact activity time unknown' : `last commit ${date}`,
        holds: [...new Set([...changed, ...dirtyPaths])].slice(0, 5).join(', ') || 'no file difference',
        removable: Boolean(tree && !inspectionSkipped && !protectedRoot && !tree.locked && !tree.prunable && merged && dirty === false), issue };
    });
}

function backups(root, liveRoot) {
  const branches = ['master', 'main', 'integration/wasteland'];
  const local = Object.fromEntries(branches.map(branch => [branch,
    git(root, ['rev-parse', '--verify', 'refs/heads/' + branch], true)?.trim() ?? null]));
  const remotes = git(root, ['remote']).trim().split('\n').filter(Boolean);
  const remoteTracking = remotes.flatMap(remote => branches.map(branch => {
    const commit = git(root, ['rev-parse', '--verify', `refs/remotes/${remote}/${branch}`], true)?.trim() ?? null;
    let status = !commit ? 'missing' : !local[branch] ? 'local branch missing' : 'diverged';
    if (commit && local[branch]) {
      if (commit === local[branch]) status = 'matches local';
      else if (git(root, ['merge-base', '--is-ancestor', commit, local[branch]], true) !== null) status = 'behind local';
      else if (git(root, ['merge-base', '--is-ancestor', local[branch], commit], true) !== null) status = 'ahead of local';
    }
    return { remote, branch, commit, status };
  }));
  const rollback = liveRoot ? jsonFile(join(liveRoot, 'dist-previous/build-version.json')) : { value: null, issue: 'not checked' };
  return { local, remotes, remoteTracking,
    rollback: { version: rollback.value?.id ?? null, status: rollback.issue ?? 'manifest present' },
    freshness: 'Remote-tracking refs are cached locally; no fetch or remote verification was performed.' };
}

const cell = value => String(value ?? 'unknown').replaceAll('|', '\\|').replace(/[\r\n]/g, ' ');
const bytes = (value, unit = 'B') => value === null ? 'unavailable' : `${value.toLocaleString('en-US')}${unit ? ` ${unit}` : ''}`;
// QA-NIGHT-SIZED: a night record counts as a full-tier pass only when it was a full night and
// it passed. A night record with no size was written before nights had sizes, and was full.
// A partial night is never an answer to the release's question "is there a full-tier pass
// that covers this commit"; docs/board/checks/full-tier.json (tier "full") stays the source of
// that answer, and a partial night never writes it.
// QA-NIGHT-TIME-LIMIT: a night that ran out of time and left browser scenarios unrun is not a full-tier pass either,
// because a release needs every scenario run. Those scenarios are neither passed nor failed; they run first next night.
export function nightNotRun(record) {
  const names = record?.stages?.find?.(stage => stage?.id === 'browser')?.notRun;
  return Array.isArray(names) ? names : [];
}
// QA-NIGHT-TIME-LIMIT part 2: a night counts only when it is cured, that is, every check passed. A night with known standing
// failures (status 'standing') ran everything but did not pass everything, so it no longer counts.
export function nightIsFullTierPass(record) {
  return (record?.size ?? 'full') === 'full' && record?.status === 'passed' && nightNotRun(record).length === 0;
}
// RELEASE-COVER-RULE-19: the release question (HOW_WE_WORK rule 19), answered from the night records. The newest full night,
// whatever its result, and every night since it cover the commits up to the newest night's own. Each failure they found must
// have run again later in that chain and passed, and each scene left for time must have run. Each night since must have
// compared with the night before it, so that no commit between two nights escapes (a night with nothing to check writes no
// record, and the next night compares with the last record, so it leaves no gap).
// `records` are the valid night records; `covers(source, commit)` says whether `commit` adds nothing to `source` that a night
// would need to test (the same commit, or notes and board files only).
// Rule 19 also lets a lane tier cover the commits after the last night, and lets a failure behind an off switch stand. No night
// record shows either, so the answer here is never yes on their account: `toCheck` names what a person still has to check.
const listOf = value => Array.isArray(value) ? value : [];
const stageOf = (row, id) => listOf(row?.stages).find(stage => stage?.id === id) ?? null;
// What a night record says failed, as 'stage: name' or a bare stage. A suite run in shards counts once, as its suite.
function recordedFailures(row) {
  const names = [...listOf(row.failures).map(item => item?.name), ...listOf(row.stages).flatMap(stage => listOf(stage?.failureNames))];
  return [...new Set(names.filter(name => typeof name === 'string' && name).map(name => name.replace(/ \[\d+\/\d+\]$/, '')))];
}
// Did this night run the failed thing again, and did it pass?
function passedAgain(row, failure) {
  const match = /^(full|browser|frames): (.+)$/.exec(failure);
  if (match) {
    const [, kind, name] = match;
    return (kind === 'full' ? ['full'] : ['browser', 'frames']).some(id => {
      const stage = stageOf(row, id);
      return listOf(stage?.carried?.passed).includes(name) || listOf(stage?.passedNames).includes(name);
    });
  }
  // The frame check and combat balance are the same check every time, so a later pass of the stage is a pass again.
  if (failure === 'frames' || failure === 'combat') return stageOf(row, failure)?.passed === true;
  // A bare 'full' or 'browser', 'context' or 'night' says that a night did not run its checks, and a later usual night does
  // not run them for it: only the next full night, which starts a new chain, makes that good.
  if (['full', 'browser', 'context', 'night'].includes(failure)) return false;
  // Anything else is a fault in the night tool itself (publication, clean-up, the standing list).
  return row.status === 'passed';
}
export function releaseCover(records, commit, covers = (source, other) => source === other) {
  const nights = [...records].filter(row => row?.schema === 1 && row.source && row.date)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  let start = -1;
  nights.forEach((row, index) => { if ((row.size ?? 'full') === 'full') start = index; });
  if (start < 0) return {covered: false, reason: 'no full night is on record', fullNight: null, nights: [], toCheck: null};
  const chain = nights.slice(start), full = chain[0], since = chain.slice(1);
  const answer = (covered, reason, toCheck = null) => ({covered, reason, fullNight: full.date, nights: since.map(row => row.date), toCheck});
  // Each map holds what is still open, with the newest night that left it so. A failed night that names nothing cannot be cured.
  const failing = new Map(), unrun = new Map(), unnamed = [];
  let before = null;
  for (const row of chain) {
    if (before && row.sizeDetail?.base !== before.source) return answer(false, `the night of ${row.date} did not compare with the night of ${before.date}, so some commits were never tested`);
    const failures = recordedFailures(row);
    for (const name of [...failing.keys()]) if (passedAgain(row, name)) failing.delete(name);
    for (const scene of [...unrun.keys()]) if (passedAgain(row, `browser: ${scene}`) || failures.includes(`browser: ${scene}`)) unrun.delete(scene);
    for (const name of failures) failing.set(name, row);
    for (const scene of nightNotRun(row)) unrun.set(scene, row);
    if (row.status !== 'passed' && !failures.length) unnamed.push(row);
    before = row;
  }
  const newest = rows => rows.sort((a, b) => String(a.date).localeCompare(String(b.date))).at(-1);
  const bad = newest([...failing.values(), ...unnamed]), late = newest([...unrun.values()]);
  const later = !covers(before.source, commit);
  if (!bad && !late && !later) {
    const nightsSince = `${since.length} night${since.length === 1 ? '' : 's'} since`;
    const clean = chain.every(row => row.status === 'passed');
    return answer(true, since.length ? `the full night of ${full.date} and ${nightsSince}, ${clean ? 'all passed' : 'and every failure they found has passed again'}`
      : `the full night of ${full.date} passed`);
  }
  const reason = bad ? `the night of ${bad.date} ${bad.status === 'standing' ? 'has known failures that are still standing' : 'failed'}, so it is not cured`
    : late ? `the night of ${late.date} left ${[...unrun.values()].filter(row => row === late).length} browser scenes not run for time`
      : `commits after the night of ${before.date} (${String(before.source).slice(0, 9)}) have not been tested by a night`;
  return answer(false, reason, {failures: [...failing.keys()], unnamed: unnamed.map(row => row.date), notRun: [...unrun.keys()],
    laneSince: later ? before.source : null});
}
// The second line of the release answer: what rule 19 still asks for, in words.
function releaseToCheck(left) {
  if (!left) return [];
  const some = names => names.length <= 10 ? names.join(', ') : `${names.slice(0, 10).join(', ')} and ${names.length - 10} more`;
  const parts = [
    ...(left.failures.length ? [`each of these that a player can reach must be cured and pass again: ${some(left.failures)}`] : []),
    ...(left.unnamed.length ? [`someone must read the failures that the record of ${left.unnamed.join(' and ')} does not name`] : []),
    ...(left.notRun.length ? [`${left.notRun.length} browser scenes left for time must run and pass: ${some(left.notRun)}`] : []),
    ...(left.laneSince ? [`the commits after the newest night need the lane tier since it (\`node tools/run-tests.mjs --tier lane --changed --since ${left.laneSince.slice(0, 9)} --jobs 4\`)`] : []),
  ];
  return [`Rule 19 still asks for: ${parts.join('; ')}. This page cannot see a lane run or what is behind a switch.`, ''];
}
export function nightRecords(root) {
  const directory = join(root, 'docs/board/checks');
  let names;
  try { names = readdirSync(directory).filter(name => /^night-\d{4}-\d{2}-\d{2}\.json$/.test(name)).sort(); }
  catch { return []; }
  return names.flatMap(name => {
    const value = jsonFile(join(directory, name)).value;
    return value?.schema === 1 && value.source && /^[a-f0-9]{40}$/.test(value.source) && value.status ? [{...value, date: value.date || name.slice(6, 16)}] : [];
  });
}
// A later commit adds nothing to test when the files that changed since the night are all notes or board files.
function onlyNotesBetween(root, from, to) {
  if (from === to) return true;
  const out = git(root, ['diff', '--name-only', '--no-renames', from, to, '--'], true);
  if (out === null) return false;
  return out.split(/\r?\n/).filter(Boolean).every(file => /^docs\//.test(file) || /\.md$/i.test(file));
}
export function releaseCoverFor(root, commit) {
  return releaseCover(nightRecords(root), commit, (source, other) => onlyNotesBetween(root, source, other));
}
export function latestNight(root, now) {
  const directory = join(root, 'docs/board/checks');
  let names;
  try { names = readdirSync(directory).filter(name => /^night-\d{4}-\d{2}-\d{2}\.json$/.test(name)).sort().reverse(); }
  catch { return null; }
  for (const name of names) {
    const value = jsonFile(join(directory, name)).value;
    if (value?.schema !== 1 || !value.date || !value.source || !value.status) continue;
    const today = evidenceDate(new Date(now));  // the night's date is the laptop's local date (evidence-date.mjs)
    const nights = Math.max(0, Math.floor((Date.parse(today+'T00:00:00Z') - Date.parse(value.date+'T00:00:00Z')) / 86400000));
    return {date:value.date, commit:value.source, result:value.status, nights,
      size: value.size === 'partial' ? 'partial' : 'full', fullTierPass: nightIsFullTierPass(value),
      ...(nightNotRun(value).length ? {notRun: nightNotRun(value).length} : {})};
  }
  return null;
}
export function renderStatus(report, root = ROOT) {
  const integrationFolder = resolve(root);
  const laneFolder = path => {
    if (!path) return 'unknown';
    const folder = resolve(path);
    // Windows relative() compares path components case-insensitively.
    const pathFromIntegration = relative(integrationFolder, folder);
    if (isAbsolute(pathFromIntegration) || pathFromIntegration === '..' || pathFromIntegration.startsWith('..' + sep)) {
      return `outside ${basename(folder)}`;
    }
    return pathFromIntegration.split(sep).join('/') || '.';
  };
  const lines = ['# Build status', '', `Observed at: ${report.time}`, '',
    `Observation commit: ${report.observationCommit}`, '',
    'This snapshot applies only to the observation commit and source state shown below. A later commit, including a metadata commit, does not inherit its full-run result.', '',
    `Integration HEAD: ${report.integration.commit}`, '',
    `Integration source: ${report.integration.dirty ? 'dirty' : 'clean'} (only the full-tier evidence ledger is excluded).`, '',
    `Live commit: ${report.live.commit ?? (report.live.checked ? 'unknown' : 'not checked')}`, '',
    `Live build version: ${report.live.version ?? (report.live.checked ? 'missing or invalid manifest' : 'not checked')}`, '',
    `Full tier: ${report.fullRun.status}; exact HEAD passed: ${report.fullRun.exactHead ? 'yes' : 'no'}.`, '',
    `Last recorded full run: ${report.fullRun.time ?? 'unknown'}; tested commit: ${report.fullRun.commit ?? 'unknown'}.`, '',
    `Latest nightly check: ${report.night ? `${report.night.date}; commit ${report.night.commit}; ${report.night.size === 'partial' ? 'partial night, not a full-tier pass; ' : ''}${report.night.notRun ? `${report.night.notRun} browser scenes not run for time, so not a full-tier pass; ` : ''}${report.night.result}${report.night.nights > 1 ? `; none for ${report.night.nights} nights` : ''}.` : 'none recorded.'}`, '',
    ...(report.release ? [`Release cover from nights: ${report.release.covered ? 'yes' : 'no'}; ${report.release.reason}.`, '',
      ...releaseToCheck(report.release.toCheck)] : []),
    '## Feature switches', '', '| Switch | State |', '| --- | --- |',
    ...Object.entries(report.features).map(([name, state]) => `| ${cell(name)} | ${cell(state)} |`), '',
    '## Lane branches', '', 'Age is whole days since the last branch commit. Removal candidates are suggestions only; this tool never removes a worktree.', '',
    '| Branch | Age (days) | Dirty | Merged | Removable | Folder |', '| --- | --- | --- | --- | --- | --- |',
    ...report.lanes.map(row => `| ${cell(row.branch)} | ${row.ageDays} | ${cell(row.dirty)} | ${row.merged} | ${row.removable} | ${cell(laneFolder(row.path))} |`), '',
    '## Unmerged branches for idle review', '', 'These branches stay in place. Uncommitted changes may be newer than the last commit, so their exact activity time is unknown. This tool never deletes a branch.', '',
    '| Branch | Card | Last commit | Age (days) | Activity | Holds |', '| --- | --- | --- | ---: | --- | --- |',
    ...report.lanes.filter(row => !row.merged).map(row => `| ${cell(row.branch)} | ${cell(row.card)} | ${cell(row.lastCommit)} | ${row.ageDays} | ${cell(row.activity)} | ${cell(row.holds)} |`), '',
    '## Size targets', '', 'Targets are advisory. Change compares with the previous status observation when available. Git object storage uses Git\'s KiB estimate.', '',
    '| Item | Current | Change | Target |', '| --- | ---: | ---: | ---: |',
    ...report.sizes.rows.map(row => {
      const unit = row.key === 'laneCount' ? '' : 'B';
      const delta = row.current === null || row.previous === null ? 'unavailable' :
        `${row.current - row.previous >= 0 ? '+' : ''}${(row.current - row.previous).toLocaleString('en-US')}${unit ? ` ${unit}` : ''}`;
      return `| ${row.label} | ${bytes(row.current, unit)} | ${delta} | ${bytes(row.target, unit)} |`;
    }), '',
    '## Backups', '', 'Local branch refs preserve committed history in this repository; they are not a separate off-machine backup.', '',
    ...Object.entries(report.backups.local).map(([branch, commit]) => `- Local ${branch}: ${commit ?? 'missing'}`), '',
    `Local rollback build (dist-previous): ${report.backups.rollback.version ?? report.backups.rollback.status}. Manifest presence does not verify the full rollback build.`, '',
    report.backups.freshness, '',
    ...(report.backups.remotes.length ? report.backups.remoteTracking.map(row =>
      `- Remote ${row.remote}/${row.branch}: ${row.status}; cached commit ${row.commit ?? 'missing'}.`) : ['Remote backup: none configured.']), '',
    ...report.issues.map(issue => `Issue: ${cell(issue)}`), ''];
  return lines.join('\n').replace(/\n*$/, '\n');
}

export function collectStatus({ root = ROOT, liveRoot = null, now = new Date().toISOString(), skipLanes = [] } = {}) {
  if (!Array.isArray(skipLanes) || skipLanes.some(branch => typeof branch !== 'string' || !branch.trim())) {
    throw Error('skipLanes must be an array of nonempty exact branch names.');
  }
  const integration = sourceState(root), issues = [];
  const manifest = liveRoot ? jsonFile(join(liveRoot, 'dist/build-version.json')) : { value: null };
  const live = { checked: Boolean(liveRoot), commit: liveRoot ? git(liveRoot, ['rev-parse', 'HEAD'], true)?.trim() ?? null : null,
    version: typeof manifest.value?.id === 'string' ? manifest.value.id : null };
  if (liveRoot && !live.commit) issues.push('Live Git commit unavailable.');
  if (liveRoot && !live.version) issues.push('Live build manifest missing or invalid.');
  let features = {};
  try { features = featureStates(root, issues); } catch (error) { issues.push(error.message); }
  const cardBranches = boardBranchCards(root, issues);
  const laneRows = lanes(root, liveRoot, integration.commit, now, skipLanes, cardBranches);
  issues.push(...laneRows.filter(row => row.issue).map(row => `${row.branch}: ${row.issue}`));
  const sizeReport = sizes(root);
  if (sizeReport.targetIssue) issues.push(`Size targets ${sizeReport.targetIssue}.`);
  return { schema: 1, time: now, observationCommit: integration.commit, integration, live,
    fullRun: fullRun(root, integration, now), night: latestNight(root, now), release: releaseCoverFor(root, integration.commit), features, lanes: laneRows, sizes: sizeReport,
    backups: backups(root, liveRoot), issues };
}

export function main(args = process.argv.slice(2)) {
  const options = {};
  let json = false;
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--json') json = true;
    else if (arg === '--skip-lane') {
      const branch = args[++index];
      if (!branch || !branch.trim() || branch.startsWith('--')) throw Error('--skip-lane needs a value.');
      (options.skipLanes ??= []).push(branch);
    } else if (['--root', '--live-root', '--now'].includes(arg)) {
      const value = args[++index];
      if (!value || value.startsWith('--')) throw Error(`${arg} needs a value.`);
      options[{ '--root': 'root', '--live-root': 'liveRoot', '--now': 'now' }[arg]] = value;
    } else throw Error('Unknown argument: ' + arg);
  }
  const root = realpathSync(resolve(options.root ?? ROOT));
  let liveRoot = options.liveRoot ? resolve(options.liveRoot) : null;
  if (liveRoot) try { liveRoot = realpathSync(liveRoot); } catch { /* Missing live roots remain unknown. */ }
  const insideLive = path => [LIVE_ROOT, liveRoot].filter(Boolean).some(protectedRoot => {
    const rel = relative(protectedRoot, path);
    return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
  });
  if (insideLive(root)) throw Error('Status output must be outside the live checkout.');
  const now = new Date(options.now ?? Date.now()).toISOString();
  const target = join(root, 'docs/board/STATUS.md');
  // Resolve existing parent links before creating output directories.
  let parent = target;
  while (true) {
    try { if (insideLive(realpathSync(parent))) throw Error('Status output resolves into the live checkout.'); break; }
    catch (error) { if (error.code !== 'ENOENT') throw error; parent = dirname(parent); }
  }
  const report = collectStatus({ root, liveRoot, now, skipLanes: options.skipLanes });
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, renderStatus(report, root));
  console.log(json ? JSON.stringify(report) : `Wrote ${target}; full tier ${report.fullRun.status} for ${report.observationCommit}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { main(); } catch (error) { console.error('Build status: ' + error.message); process.exitCode = 1; }
}
