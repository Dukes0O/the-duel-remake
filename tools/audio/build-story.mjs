// The recorded sounds of Five Cold Nights (docs/audio/cue-sheet.md section 4, the SOUND-STORY-* cards).
// Each is cut from a CC0 recording in the laptop's library (tools/audio/freesound.mjs), filtered, brought to one
// loudness and written as the one file the game loads, with its recipe and its numbers in tools/audio/catalog.json.
//   node tools/audio/build-story.mjs                 every sound
//   node tools/audio/build-story.mjs --cues ID,ID    chosen sounds only
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {prepareLoop} from './build-heli.mjs';
import {ffmpeg} from './codec.mjs';
import {loopSeam, measureLoudness} from './measurements.mjs';
import {addCatalogEntry, libraryRoot, loadCatalog, sha256} from './sourcing.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const RATE = 48000;
const recipe = (id, source, start, duration, options = {}) => Object.freeze({
  id, source: String(source), start, duration, loop: false, overlap: .4, highpass: 60, lowpass: 6000, loudness: -26, quality: 3, ...options,
});
export const STORY_RECIPES = Object.freeze([
  // SOUND-STORY-FIRE. An outdoor fire, from 16.2 s: the steadiest seven seconds of the recording (each second within
  // 2.3 dB of the middle), with none of its three loud pops, so that the loop is not heard coming round. The
  // helicopter's fire is cut from 6 s of the same recording. Its crackles are sharp, so with its peaks held under
  // -3 dB the file lands at -30 LUFS, 4 dB under what the level filter is asked for (`lands` is what the file must
  // measure, within 1.5 dB). The cue's own volume sets how loud the game plays it.
  recipe('story.fire.hearth', 868895, 16.2, 7.4, {loop: true, highpass: 70, lowpass: 5200, loudness: -26, lands: -30}),
]);
export const storyRuntimeName = spec => `story/${spec.id.slice(6).replaceAll('.', '-')}.ogg`;

export function buildStoryAudio({root = ROOT, library = libraryRoot(), recipes = STORY_RECIPES} = {}) {
  const catalogPath = join(root, 'tools/audio/catalog.json'), results = [];
  for (const spec of recipes) {
    const source = loadCatalog(catalogPath).sounds.find(row => row.source === 'freesound' && row.key === spec.source && row.license === 'CC0 1.0');
    if (!source) throw Error(`${spec.id}: no CC0 source ${spec.source} in the catalog`);
    const input = join(library, source.file);
    if (sha256(readFileSync(input)) !== source.sha256) throw Error(`${spec.id}: the library file is not the one in the catalog`);
    const cut = ffmpeg(['-threads', '1', '-filter_threads', '1', '-i', input, '-ac', '1',
      '-af', `aresample=${RATE},atrim=start=${spec.start}:duration=${spec.duration},asetpts=PTS-STARTPTS,highpass=f=${spec.highpass},lowpass=f=${spec.lowpass}`,
      '-ar', String(RATE), '-f', 'f32le', 'pipe:1']);
    if (cut.length / 4 < RATE * (spec.duration - .05)) throw Error(`${spec.id}: the recording is shorter than the cut`);
    const fades = spec.loop ? '' : `afade=t=in:d=0.012,afade=t=out:st=${Math.max(0, spec.duration - .16)}:d=0.16,`;
    const level = ffmpeg(['-threads', '1', '-filter_threads', '1', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', 'pipe:0',
      '-af', `${fades}loudnorm=I=${spec.loudness}:TP=-3:LRA=11,aresample=${RATE},alimiter=limit=0.70:level=false`,
      '-ar', String(RATE), '-fflags', '+bitexact', '-flags:a', '+bitexact', '-map_metadata', '-1', '-f', 'f32le', 'pipe:1'], {input: cut});
    // The ends are joined after the level is set, so that the join is of the sound the game plays.
    const ready = spec.loop ? prepareLoop(level, spec.overlap) : level;
    const bytes = ffmpeg(['-threads', '1', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', 'pipe:0',
      '-fflags', '+bitexact', '-flags:a', '+bitexact', '-map_metadata', '-1', '-c:a', 'libvorbis', '-q:a', String(spec.quality), '-f', 'ogg', 'pipe:1'], {input: ready});
    const measured = measureLoudness(bytes);
    if (measured.available && (measured.truePeakDbtp > -1 || Math.abs(measured.integratedLufs - (spec.lands ?? spec.loudness)) > 1.5))
      throw Error(`${spec.id}: the file's loudness or peak is off: ${JSON.stringify(measured)}`);
    const decoded = ffmpeg(['-threads', '1', '-i', 'pipe:0', '-ac', '1', '-ar', String(RATE), '-f', 'f32le', 'pipe:1'], {input: bytes});
    const samples = Float32Array.from({length: decoded.length / 4}, (_, i) => decoded.readFloatLE(i * 4));
    const seam = spec.loop ? loopSeam([samples], RATE) : null;
    if (seam && !seam.pass) throw Error(`${spec.id}: the loop's join can be heard: ${JSON.stringify(seam)}`);
    const file = `public/assets/audio/${storyRuntimeName(spec)}`;
    mkdirSync(dirname(join(root, file)), {recursive: true});
    writeFileSync(join(root, file), bytes);
    const {cue, processing, runtime, ...credit} = source;
    const row = {...credit, cue: spec.id, processing: {script: 'tools/audio/build-story.mjs', ...spec,
      loopOverlapSec: spec.loop ? spec.overlap : 0, fadeInSec: spec.loop ? 0 : .012, fadeOutSec: spec.loop ? 0 : .16,
      normalization: 'FFmpeg loudnorm, TP -3, LRA 11; limiter .70 without auto-level', codec: `Vorbis q${spec.quality}`},
      runtime: {file, sha256: sha256(bytes), bytes: bytes.length, sampleRate: RATE, channels: 1, duration: samples.length / RATE,
        integratedLufs: measured.integratedLufs ?? null, truePeakDbtp: measured.truePeakDbtp ?? null, loopSeam: seam}};
    // One recording may serve several cues: this cue gets a row of its own, and the other rows are left as they are.
    addCatalogEntry(row, catalogPath);
    results.push({cue: spec.id, ...row.runtime});
  }
  return results;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const at = process.argv.indexOf('--cues'), ids = at < 0 ? null : process.argv[at + 1]?.split(',');
  if (at >= 0 && (!ids?.length || ids.some(id => !STORY_RECIPES.some(spec => spec.id === id)))) throw Error('--cues needs the ids of story sounds');
  console.log(JSON.stringify(buildStoryAudio({recipes: ids ? ids.map(id => STORY_RECIPES.find(spec => spec.id === id)) : STORY_RECIPES}), null, 2));
}
