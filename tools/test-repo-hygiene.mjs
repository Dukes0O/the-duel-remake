import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, join, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { COMPLETED_FILE, DONE, OPEN, parseBoard } from './board.mjs';

const PROJECT_ROOT = fileURLToPath(new URL('../', import.meta.url));
const DEFAULT_TARGETS = Object.freeze({
  schema: 1, mergeAddedBytes: 5_000_000, ordinaryTrackedFileBytes: 2_000_000, artSourceFileBytes: 8_000_000,
  buildBytes: 250_000_000, wastelandAssetBytes: 60_000_000,
  runtimeFileBytes: 8_000_000, lookSheetBytes: 500_000, lookDirectoryBytes: 20_000_000,
});
const ROOT_FILES = new Set([
  '.gitattributes', '.gitignore', 'AGENTS.md', 'DECISIONS.md', 'README.md',
  'SPEC.md', 'game-icon.ico', 'index.html', 'package-lock.json',
  'package.json', 'start-game.bat', 'start-preview.bat',
  'install-preview-shortcut.ps1', 'vite.config.js',
]);
const SKIP_FOLDERS = new Set(['.git', 'node_modules', 'dist', 'dist-next', 'dist-previous',
  '.qa-dist', '.preview-dist', '.qa-blender', '.qa-art', '.evidence', 'art-build', '.lanes']);
const RAW_EVIDENCE = new Set(['.png', '.webm', '.mp4', '.wav', '.mp3', '.flac', '.ogg']);
const PORTABLE_CARS = new Set([
  'falcone_f42.glb', 'stuttgart_959s.glb', 'banshee_muscle.glb',
  'dusthawk_rally.glb', 'titan_monster.glb', 'viper_proto.glb',
]);

const BOARD_LINE_LIMITS = new Map([
  ['docs/board/decisions.md', 140],
  ['docs/board/run-log.md', 400],
]);

const SOURCE_IMAGES = new Set(['.png', '.jpg', '.jpeg', '.webp', '.hdr']);
// For each exact repository path added here, name its game loader or glTF consumer.
const WASTELAND_RUNTIME_TEXTURES = new Set([]);
const IMAGE_EVIDENCE = new Set(['.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.tif', '.tiff']);
const AUDIO_SOURCES = new Set(['.flac', '.mp3', '.ogg', '.wav']);
const SOURCE_ASSETS = new Set(['.blend', '.blend1', '.py', '.psd', '.kra', '.xcf', '.svgz', '.exr']);

// No text-file exceptions: prose and examples can quote markers inline.
// Like Git, treat files containing a NUL byte as binary, regardless of extension.
function conflictMarkers(root, name) {
  const contents = readFileSync(join(root, name));
  if (contents.includes(0)) return [];
  return contents.toString('utf8').split(/\r?\n/).flatMap((line, index) =>
    /^(?:<<<<<<< |>>>>>>> )/.test(line) || line === '======='
      ? [`${name}:${index + 1}: unresolved Git conflict marker`]
      : []);
}

function walk(root, base = '') {
  const found = [];
  for (const entry of readdirSync(join(root, base), { withFileTypes: true })) {
    const name = base ? `${base}/${entry.name}` : entry.name;
    if (name === '.claude/worktrees') continue;
    if (entry.isDirectory() && !SKIP_FOLDERS.has(entry.name)) found.push(...walk(root, name));
    else if (entry.isFile()) found.push(name);
  }
  return found;
}

export function projectFiles(root) {
  const result = spawnSync('git', ['-C', root, 'ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    { encoding: 'utf8', shell: false, windowsHide: true, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } });
  if (result.status === 0) return [...new Set(result.stdout.split('\0').filter(Boolean).map(path => path.replaceAll('\\', '/')))];
  return walk(root);
}

function folderBytes(root, name) {
  try {
    return walk(join(root, name)).reduce((sum, path) => sum + statSync(join(root, name, path)).size, 0);
  } catch { return null; }
}

function boardDocumentFailures(root, files) {
  const documents = files.filter(({path}) =>
    /^docs\/changes\/[^/]+\.md$/i.test(path) || path.startsWith('docs/board/cards/'));
  if (!documents.length) return [];
  const boardPath = 'docs/board/board.yaml';
  if (!existsSync(join(root, boardPath))) return [boardPath + ': missing board for checking card files and change notes'];
  const completedPath = join(root, COMPLETED_FILE);
  const cards = parseBoard(readFileSync(join(root, boardPath), 'utf8'), {completedText: existsSync(completedPath) ? readFileSync(completedPath, 'utf8') : ''});
  const completed = new Set(cards.completed);
  const active = new Set();
  for (const card of cards) {
    if (DONE.has(card.status)) completed.add(card.id);
    if (OPEN.has(card.status)) active.add(card.id);
  }

  const failures = [];
  for (const {path} of documents) {
    const id = basename(path, extname(path));
    if (path.startsWith('docs/board/cards/')) {
      if (completed.has(id)) failures.push(`${path}: remove the completed card file for ${id}`);
    } else if (!active.has(id) || completed.has(id)) {
      failures.push(`${path}: no active board card named ${id}`);
    }
  }
  return failures;
}

export function inspectRepository(root = PROJECT_ROOT, files = projectFiles(root), runtimeTextures = WASTELAND_RUNTIME_TEXTURES) {
  const failures = [];
  let settings = DEFAULT_TARGETS;
  try { settings = { ...DEFAULT_TARGETS, ...JSON.parse(readFileSync(join(root, 'tools/size-targets.json'), 'utf8')) }; }
  catch { /* A fixture may omit targets; the repository keeps its checked-in copy. */ }
  const fileSizes = [];
  for (const path of files) {
    const name = path.replaceAll('\\', '/');
    const extension = extname(name).toLowerCase();
    if (name.startsWith('.claude/') && (['.htm', '.html', '.jpg', '.jpeg', '.png'].includes(extension) ||
        /(?:prompt|instructions)[^/]*\.(?:md|txt)$/i.test(name)))
      failures.push(`${name}: local Claude scratch must stay out of Git`);
    const lower = name.toLowerCase();
    const filename = lower.split('/').at(-1);
    if (lower.startsWith('public/assets/models/classics/') ||
        lower === 'public/assets/models/unlocks/manifest.json' ||
        (lower.startsWith('public/') && PORTABLE_CARS.has(filename) &&
         lower !== 'public/assets/models/wasteland/kits/' + filename))
      failures.push(`${name}: generate portable vehicle exports under art-build/vehicle-exports/`);
    if (name.toLowerCase().startsWith('public/assets/reference/'))
      failures.push(`${name}: keep shared reference art in tools/blender/references/shared/`);
    let bytes;
    try { bytes = statSync(join(root, name)).size; } catch { continue; }
    fileSizes.push({ path: name, bytes });
    failures.push(...conflictMarkers(root, name));
    if (BOARD_LINE_LIMITS.has(name)) {
      const limit = BOARD_LINE_LIMITS.get(name);
      const lines = readFileSync(join(root, name), 'utf8').split('\n');
      if (lines.at(-1) === '') lines.pop();
      if (lines.length > limit) failures.push(`${name}: ${lines.length} lines exceed the ${limit}-line limit`);
    }
    if (!name.includes('/') && !ROOT_FILES.has(name)) failures.push(`${name}: unexpected repository-root file`);
    if (name.startsWith('.evidence/') || name.startsWith('art-build/') || name.startsWith('.qa-dist/'))
      failures.push(`${name}: generated or review output must stay out of Git`);
    if (name.startsWith('public/assets/models/wasteland/') && SOURCE_IMAGES.has(extension) && !runtimeTextures.has(name))
      failures.push(`${name}: keep Blender source images in tools/blender/references/`);
    if (name.startsWith('public/') && (SOURCE_ASSETS.has(extension) || ['.mp4', '.webm'].includes(extension)))
      failures.push(`${name}: source or review asset is in the runtime public folder`);
    if (name.startsWith('public/assets/audio/') && (/(?:-source|tire-squeal)\.(?:wav|mp3|ogg|flac)$/.test(name)))
      failures.push(`${name}: raw audio source belongs outside public; keep its recipe`);
    const roundSheet = extension === '.jpg' && (
      name === 'docs/board/looks/ash-vehicles/scout-round-1.jpg' ||
      name === 'docs/board/looks/ash-vehicles/hauler-round-1.jpg' ||
      name === 'docs/board/looks/story-plates/night-2.jpg' ||
      name === 'docs/board/looks/people-photos/night-1.jpg' ||
      name === 'docs/board/looks/people-photos/night-2-wim.jpg' ||
      name === 'docs/board/looks/people-photos/night-2-main.jpg' ||
      name === 'docs/board/looks/people-photos/night-2-walkers.jpg' ||
      name === 'docs/board/looks/people-photos/later-nights.jpg' ||
      name === 'docs/board/looks/people-photos/borrowers-1.jpg' ||
      name === 'docs/board/looks/people-photos/borrowers-2.jpg' ||
      name === 'docs/board/looks/story-people/body-fix-round-1.jpg' ||
      /^docs\/board\/looks\/people\/[a-z0-9]+(?:-[a-z0-9]+)*\.sheet\.jpg$/.test(name) ||
      // PEOPLE-TRIAL: one camera-stand sheet for each subject (clinker.jpg), today's body beside the trial bodies.
      /^docs\/board\/looks\/people-trial\/[a-z0-9]+\.jpg$/.test(name) ||
      name === 'docs/board/looks/wildlife/north-woods-round-1.jpg' ||
      name === 'docs/board/looks/wildlife/north-woods-round-3.jpg' ||
      /^docs\/board\/looks\/wildlife\/west-australia-round-[1-3][ab]?\.jpg$/.test(name) ||
      /^docs\/board\/looks\/wildlife\/europe-round-[1-3][ab]?\.jpg$/.test(name) ||
      /^docs\/board\/looks\/[^/]+\/(?:v\d+-)?(?:round|look)-\d+\.jpg$/.test(name) ||
      name === 'docs/board/looks/kogane-pass/c5-round-2.jpg' ||
      /^docs\/board\/looks\/home-ground\/(?:hens-round|bike-round|step)-\d+\.jpg$/.test(name) ||
      name === 'docs/board/looks/home-ground/fix-c.jpg' ||
      name === 'docs/board/looks/home-ground/level-2.jpg' ||
      name === 'docs/board/looks/home-ground/tin-round-1.jpg' ||
      name === 'docs/board/looks/home-ground/vane-round-2.jpg' ||
      name === 'docs/board/looks/under-the-wall/rooms-round-1.jpg' ||
      name === 'docs/board/looks/kogane-pass/wall-round-1.jpg' ||
      name === 'docs/board/looks/eifel-crown/c5-round-2.jpg' ||
      /^docs\/board\/looks\/lab-2\/lab-lessons-snow-[1-3]\.jpg$/.test(name) ||
      /^docs\/board\/looks\/lab-2\/lab-lessons-tunnel-[1-3]\.jpg$/.test(name) ||
      /^docs\/board\/looks\/earned-cars\/(?:car-[1-3]-round-[1-3]|outline-round)\.jpg$/.test(name) || /^docs\/board\/looks\/lab-2\/lab-lessons-workshop-[1-3]\.jpg$/.test(name));
    // SPEC 0.9: audio takes that cannot be regenerated live in audio-src/.
    const keptAudio = name.startsWith('audio-src/') && AUDIO_SOURCES.has(extension);
    // The Night 2 trial keeps one original painting outside the game until its laptop look.
    const keptPlate = name === 'tools/art/story-plates/night-2-painting.jpg';
    const keptBlenderSource = name.startsWith('tools/blender/references/') && SOURCE_IMAGES.has(extension);
    if (!name.startsWith('public/') && !roundSheet && !keptAudio && !keptPlate && !keptBlenderSource && (RAW_EVIDENCE.has(extension) || IMAGE_EVIDENCE.has(extension)))
      failures.push(`${name}: raw capture belongs in ignored .evidence, not the repository`);
  }
  failures.push(...boardDocumentFailures(root, fileSizes));
  const advisory = {
    buildBytes: folderBytes(root, 'dist'),
    publicBytes: folderBytes(root, 'public'),
    wastelandAssetBytes: folderBytes(root, 'public/assets/models/wasteland'),
    lookDirectoryBytes: folderBytes(root, 'docs/board/looks'),
    oversizedRuntimeFiles: fileSizes.filter(file => file.path.startsWith('public/') && file.bytes > settings.runtimeFileBytes),
    oversizedOrdinaryFiles: fileSizes.filter(file => !file.path.startsWith('public/') &&
      !file.path.startsWith('tools/blender/references/') && file.bytes > settings.ordinaryTrackedFileBytes),
    oversizedArtSourceFiles: fileSizes.filter(file => file.path.startsWith('tools/blender/references/') &&
      file.bytes > settings.artSourceFileBytes),
    oversizedLookSheets: fileSizes.filter(file => file.path.startsWith('docs/board/looks/') && file.path.endsWith('.jpg') && file.bytes > settings.lookSheetBytes),
  };
  return { failures, targets: { limits: settings, advisory } };
}

function parseArgs(args) {
  let root = PROJECT_ROOT, json = false;
  for (let index = 0; index < args.length; index++) {
    if (args[index] === '--root' && args[index + 1]) root = resolve(args[++index]);
    else if (args[index] === '--json') json = true;
    else throw Error(`Unknown hygiene argument: ${args[index]}`);
  }
  return { root, json };
}

export function main(args = process.argv.slice(2)) {
  const { root, json } = parseArgs(args);
  const result = inspectRepository(root);
  if (json) console.log(JSON.stringify(result));
  else {
    for (const failure of result.failures) console.error('PLACEMENT ' + failure);
    console.log(`Repository placement: ${result.failures.length ? 'failed' : 'passed'}; size targets are advisory.`);
    console.log(`Size targets: ${JSON.stringify(result.targets.advisory)}`);
  }
  return result.failures.length ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main();
