import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import * as suite from './run-browser-scenarios.mjs';

const root = resolve('browser runner mock project');
const archive = resolve(suite.PROJECT_ROOT ?? root, '.evidence', 'FAC-07-pure');
const turn = () => new Promise(setImmediate);

test('Story talk look sends valid page programs at every specimen and size without a browser', async () => {
  const {run} = await import('./scenarios/story-talk-look.mjs');
  const outputDir = await mkdtemp(join(tmpdir(), 'duel-talk-room-'));
  const shots = [];
  const parse = source => { new Function('return (' + source + ')'); };
  try {
    await run({outputDir, command: async () => {}, navigate: async path => {
      const {pathname, searchParams} = new URL(path, 'http://duel.invalid');
      assert.equal(pathname, '/tools/menu-check.html');
      assert.equal(searchParams.get('harness'), 'story-talk');
      const entry = await readFile(new URL('./menu-check.js', import.meta.url), 'utf8');
      assert.match(entry, /if \(qaParams\.get\('harness'\) === 'story-talk'\)[\s\S]+window\.__qaMountTalkView = host => mountTalkView/);
    },
      waitFor: async source => parse(source),
      evaluate: async source => { parse(source); return {x: 0, y: 0, width: 100, height: 100}; },
      screenshot: async name => shots.push(name)});
    const expected = [];
    for (const width of [1280, 1920]) {
      expected.push('speaker-room-' + width, 'basket-amounts-' + width + '-after', 'control-in-speech-' + width + '-after');
      for (const look of ['before', 'after'])
        for (const id of ['note', 'wash-thought', 'cinder', 'four-answers', 'answers', 'thoughts', 'radio-answers',
          'first-telling', 'replay', 'replay-confirm']) expected.push(`${id}-${width}-${look}`);
    }
    assert.deepEqual(shots.sort(), expected.sort(), 'every specimen and size reached its capture');
  } finally { await rm(outputDir, {recursive: true, force: true}); }
});

test('Iron Line look sends valid page programs without starting a browser', async () => {
  const {run} = await import('./scenarios/look-iron-line.mjs');
  const parse = source => { new Function(`return (${source})`); };
  const view = {car:{x:0,z:0}, eye:{x:10,y:3,z:10}, look:{x:0,y:1,z:0}, dusk:true};
  const shots = [];
  await run({command:async()=>{}, navigate:async()=>{}, waitFor:async source=>parse(source),
    evaluate:async source=>{parse(source);return view;}, screenshot:async name=>shots.push(name)});
  assert.ok(shots.includes('mule-dusk-performance') && shots.includes('dam-gate-broken-performance'));
});

test('WALL-KEPT look sends valid page programs without starting a browser', async () => {
  const {run, CLOSE_PICTURES} = await import('./scenarios/look-wall-town-people.mjs');
  const outputDir = await mkdtemp(join(tmpdir(), 'duel-wall-kept-'));
  const parse = source => { new Function(`return (${source})`); };
  const shots = [];
  try {
    await run({outputDir, command: async () => {}, navigate: async () => {},
      waitFor: async source => parse(source),
      evaluate: async source => {
        parse(source);
        return {id: 'ratchet/wash-house', origin: {x: 0, z: 0}, at: [0, 0], size: [10, 10, 4], floor: 0};
      },
      screenshot: async name => shots.push(name),
    });
  } finally {
    await rm(outputDir, {recursive: true, force: true});
  }
  assert(shots.includes('buggy-line-apron'));
  assert(shots.includes('market-carried-crate'));
  assert(shots.includes('gate-chained') && shots.includes('sump-in-the-pen'));
  // WALL-KEPT-LOOK: a close picture of each dress and each kind of load.
  for (const dress of ['apron', 'armband', 'jacket', 'tag'])
    assert(CLOSE_PICTURES.some(row => row.dress === dress && shots.includes(row.name)), dress);
  for (const kind of ['fireworks', 'rockets', 'glasshouse', 'mall-road', 'panels'])
    assert(shots.includes('close-crate-' + kind), kind);
});

test('The mission failure scenario proves restart and refusal using the native result', async () => {
  const {run} = await import('./scenarios/harm-mission-failed.mjs');
  const parse = source => { new Function('return (' + source + ')'); };
  const frames = [], sent = [];
  let frame = 0;
  await run({
    command: async (name, params) => sent.push([name, params]),
    navigate: async url => assert.equal(url, '/tools/menu-check.html?flags=story-choices,save-points,people-harm'),
    waitFor: async source => parse(source),
    evaluate: async source => {
      parse(source);
      if (source.includes('sameStop:')) return {sameStop: true, sameBytes: true, forgotten: true, citizen: true};
      if (source.includes('refusal:')) return {refusal: 'The last save is unavailable. Try again.',
        actions: ['Restart from the last save', 'Back to the yard']};
      if (source.includes('yardSaveUntouched:')) return {yardSaveUntouched: true, ownerPreserved: true};
      if (!source.includes('animation.currentTime')) return true;
      const color = ['rgb(57, 13, 16)', 'rgb(50, 24, 28)', 'rgb(40, 40, 40)'][frame++];
      return {color, opacity: frame === 1 ? '0' : '1', heading: 'You have failed your mission.',
        actions: ['Restart from the last save'], cues: ['world.harm.mission-failed']};
    },
    screenshot: async name => frames.push(name),
  });
  assert.equal(sent[0][0], 'Emulation.setEmulatedMedia');
  assert.deepEqual(frames, ['01-dark-red', '02-grey-failure', '03-last-save', '04-refused-restart', '05-back-to-yard']);
});

test('Night 2 captures the approved pose in a fresh or pre-staged scenario directory', async () => {
  const {run}=await import('./scenarios/story-plate-reference.mjs');
  const approved=JSON.parse(await readFile(new URL('./art/story-plates/night-2-pose.json',import.meta.url),'utf8'));
  const outputDir=await mkdtemp(join(tmpdir(),'duel-night-two-'));
  const stagedFile=join(outputDir,'camera-and-cast.json');
  const reachedDraw=new Error('Reached the native screenshot command');
  async function trace() {
    const calls=[];
    await assert.rejects(run({outputDir,
      command:(name,options)=>calls.push([name,options]),
      navigate:url=>calls.push(url), waitFor:source=>calls.push(source),
      evaluate:source=>{
        new Function('return '+source);
        calls.push(source);
        if (source.includes('canvas.toDataURL')) throw reachedDraw;
      }}), error=>error===reachedDraw);
    return calls;
  }
  try {
    const fresh=await trace();
    assert.equal(fresh[0][0],'Emulation.setDeviceMetricsOverride');
    await writeFile(stagedFile,JSON.stringify({...approved,ids:['offline object IDs']}));
    assert.deepEqual(await trace(),fresh);
    await writeFile(stagedFile,JSON.stringify({...approved,camera:{...approved.camera,far:9000}}));
    await assert.rejects(run({outputDir}),/disagrees with the approved camera/);
  } finally { await rm(outputDir,{recursive:true,force:true}); }
});

function fixture(names, overrides = {}) {
  const calls = [], reports = new Map(), rows = [];
  let active = 0, maximum = 0, bundle, summary;
  const operations = {
    discover: async () => names,
    build: async () => { calls.push('build'); bundle = join(root, '.qa-dist', 'browser-suite-owned'); return bundle; },
    mkdir: async () => { calls.push('mkdir'); },
    scenario: async (name, outputDir, sharedBundle) => {
      assert.equal(sharedBundle, bundle, 'every child reads the one completed bundle');
      active++; maximum = Math.max(maximum, active); calls.push('start:' + name);
      const quiet = suite.QUIET_SCENARIOS?.includes(name);
      if (quiet) assert.equal(active, 1, 'timing begins only after all prior children close');
      await turn(); await turn();
      if (quiet) assert.equal(active, 1, 'no new scenario overlaps a timing child');
      active--; calls.push('close:' + name);
      const reportPath = join(outputDir, 'report.json');
      reports.set(reportPath, {passed: true, memoryOnlySaves: true, screenshots: [name + '.png'], warnings: [], issues: []});
      rows.push(name);
      return {exitCode: 0, output: '', reportPath};
    },
    read: async path => JSON.stringify(reports.get(path)),
    write: async (path, value) => { assert.equal(active, 0); summary = JSON.parse(value); calls.push('summary'); },
    cleanup: async path => { assert.equal(path, bundle); assert.equal(active, 0, 'owned bundle cleanup waits for every child'); calls.push('cleanup'); },
    log: () => {}, error: () => {},
    ...overrides,
  };
  return {operations, calls, reports, rows, get maximum() {return maximum;}, get summary() {return summary;}};
}

test('suite CLI retains all/output and rejects unsafe or ambiguous input before work', () => {
  assert.equal(typeof suite.parseSuiteArguments, 'function', 'explicit suite arguments are parsed before building');
  assert.deepEqual(suite.parseSuiteArguments(['--all']), {all: true, names: null, jobs: 4, outputDir: null});
  assert.deepEqual(suite.parseSuiteArguments(['--output-dir', '.evidence/test', '--scenarios', 'menu,night-race', '--jobs', '2']),
    {all: false, names: ['menu', 'night-race'], jobs: 2, outputDir: '.evidence/test'});
  for (const args of [[], ['--all', '--all'], ['--all', '--scenarios', 'menu'], ['--scenarios', '../private'],
    ['--scenarios', 'menu,menu'], ['--scenarios', 'menu,'], ['--all', '--jobs', '0'], ['--all', '--jobs', '5'],
    ['--all', '--jobs', '1.5'], ['--all', '--jobs'], ['--all', '--output-dir'], ['--all', '--unknown']])
    assert.throws(() => suite.parseSuiteArguments(args));
});

test('one completed build feeds up to four private child runs and ordered unchanged results', async () => {
  const names = ['one', 'two', 'three', 'four', 'five', 'six'];
  const f = fixture(names);
  assert.equal(await suite.main(['--all', '--jobs', '4', '--output-dir', archive], f.operations), 0);
  assert.equal(f.maximum, 4, 'four children actually overlap, never five');
  assert.equal(f.calls.filter(call => call === 'build').length, 1);
  assert.equal(f.calls.at(-1), 'cleanup');
  assert.deepEqual(f.summary.rows.map(row => row.name), names);
  assert.deepEqual([f.summary.schema, f.summary.count, f.summary.passed, f.summary.failed], [1, 6, 6, 0]);
  for (const row of f.summary.rows) assert.deepEqual([row.passed, row.exitCode, row.screenshots, row.warnings, row.issues, row.error],
    [true, 0, [row.name + '.png'], 0, 0, null]);
});

test('all/jobs4 drains around timing scenarios even when an earlier child fails', async () => {
  assert.ok(suite.QUIET_SCENARIOS?.includes('frame-pacing'));
  assert.ok(suite.QUIET_SCENARIOS?.includes('grand-prix'), 'embedded timing is exclusive too');
  const f = fixture(['one', 'two', 'frame-pacing', 'three', 'grand-prix', 'four']);
  const actual = f.operations.scenario;
  f.operations.scenario = async (...args) => {
    const run = await actual(...args);
    if (args[0] === 'one') run.exitCode = 1;
    return run;
  };
  assert.equal(await suite.main(['--all', '--jobs', '4', '--output-dir', archive], f.operations), 1);
  const start = f.calls.indexOf('start:frame-pacing');
  assert.ok(f.calls.indexOf('close:one') < start && f.calls.indexOf('close:two') < start);
  assert.ok(f.calls.indexOf('close:frame-pacing') < f.calls.indexOf('start:three'));
  assert.equal(f.summary.count, 6, 'failure preserves every scenario result');
  assert.equal(f.summary.failed, 1);
});

test('real-time recipes run serially after the jobs-4 pool and retain every result in selection order', async () => {
  const names = ['lab-walk', 'one', 'lab-restore', 'two', 'arsenal-wave1-audio', 'three', 'lab-view', 'four'];
  for (const selection of [['--all'], ['--scenarios', names.join(',')]]) {
    const f = fixture(names), actual = f.operations.scenario;
    f.operations.scenario = async (...args) => {
      const run = await actual(...args);
      if (args[0] === 'two') run.exitCode = 1;
      return run;
    };
    assert.equal(await suite.main([...selection, '--jobs', '4', '--output-dir', archive], f.operations), 1);
    assert.equal(f.maximum, 4, 'ordinary work keeps its four workers');
    assert.deepEqual(f.rows, ['one', 'two', 'three', 'four', 'lab-walk', 'lab-restore', 'arsenal-wave1-audio', 'lab-view']);
    for (const name of suite.REALTIME_SCENARIOS) assert.ok(suite.QUIET_SCENARIOS.includes(name));
    assert.deepEqual(f.summary.rows.map(row => row.name), names);
    assert.equal(f.summary.failed, 1, 'an earlier failure neither skips nor passes a recipe');
  }
});

test('explicit touched-only selection uses caller order and rejects unknown names without a build', async () => {
  const f = fixture(['one', 'two', 'three']);
  assert.equal(await suite.main(['--scenarios', 'three,one', '--jobs', '1', '--output-dir', archive], f.operations), 0);
  assert.equal(f.maximum, 1);
  assert.deepEqual(f.summary.rows.map(row => row.name), ['three', 'one']);
  const bad = fixture(['one']);
  await assert.rejects(suite.main(['--scenarios', 'missing'], bad.operations), /Unknown scenario/);
  assert.deepEqual(bad.calls, []);
});

test('build failure starts no scenario and propagates a runner error', async () => {
  const f = fixture(['one'], {build: async () => {throw Error('actual build failed');}});
  await assert.rejects(suite.main(['--all', '--output-dir', archive], f.operations), /actual build failed/);
  assert.ok(!f.calls.some(call => call.startsWith('start:')));
  assert.ok(!f.summary);
});

test('scenario crashes and report defects all fail without weakening acceptance or dropping rows', async () => {
  const names = ['launch', 'missing', 'malformed', 'warnings', 'issues', 'persistent', 'exit', 'false', 'valid'];
  const f = fixture(names);
  const actual = f.operations.scenario;
  f.operations.scenario = async (...args) => {
    if (args[0] === 'launch') throw Error('child spawn failed');
    const run = await actual(...args), report = f.reports.get(run.reportPath);
    if (args[0] === 'missing') run.reportPath = null;
    if (args[0] === 'warnings') report.warnings = ['real warning'];
    if (args[0] === 'issues') report.issues = ['real issue'];
    if (args[0] === 'persistent') report.memoryOnlySaves = false;
    if (args[0] === 'exit') run.exitCode = 7;
    if (args[0] === 'false') report.passed = false;
    return run;
  };
  const read = f.operations.read;
  f.operations.read = path => path.includes('malformed') ? '{invalid' : read(path);
  assert.equal(await suite.main(['--all', '--jobs', '4', '--output-dir', archive], f.operations), 1);
  assert.deepEqual(f.summary.rows.map(row => row.name), names);
  assert.deepEqual([f.summary.count, f.summary.passed, f.summary.failed], [9, 1, 8]);
  assert.equal(f.calls.at(-1), 'cleanup');
});


// A helper kept beside the scenarios is not a scenario. The night check of 5 December ran home-fence-ring as one.
test('every discovered scenario exports run', async () => {
  const {readFile} = await import('node:fs/promises');
  for (const name of await suite.namedScenarios({includeManual: true})) {
    const source = await readFile(new URL('./scenarios/' + name + '.mjs', import.meta.url), 'utf8');
    assert.match(source, /export\s+(async\s+)?function\s+run\b|export\s+const\s+run\b|export\s*\{[^}]*\brun\b/, name + ' has no run(context)');
  }
});

test('default discovery retires consumed art but retains current Salt and explicit manual frames',async()=>{
  const ordinary=await suite.namedScenarios(),manual=await suite.namedScenarios({includeManual:true});
  assert.ok(ordinary.includes('salt-flats'),'reachable Salt gameplay stays in all');
  for(const consumed of ['vesper-art','convoy-tanker-art','first-person-polish'])assert.ok(!manual.includes(consumed),consumed+' consumed recipe is removed');
  assert.ok(!ordinary.includes('rustwall-frame'),'dedicated manual frame recipe is not all-browser work');
  assert.ok(manual.includes('rustwall-frame'),'manual recipe remains discoverable for explicit use');
  assert.ok(!ordinary.includes('yeti-fur-tint'),'one-shot fur comparison is not all-browser work');
  assert.ok(manual.includes('yeti-fur-tint'),'fur comparison remains discoverable for explicit use');
  assert.ok(!ordinary.includes('deep-art-final-sheet'),'Deep final-art photography is not all-browser work');
  assert.ok(manual.includes('deep-art-final-sheet'),'Deep final-art photography remains discoverable for explicit use');
  assert.ok(!ordinary.includes('heli-logbook-art'),'rank paint photography is manual-only');
  assert.ok(manual.includes('heli-logbook-art'),'rank paint photography remains explicitly discoverable');
  assert.deepEqual(ordinary,manual.filter(name=>!['rustwall-frame','yeti-fur-tint','deep-art-final-sheet','heli-logbook-art'].includes(name)),'no other current scenario is hidden');
});

test('all omits manual frame while explicit selection preserves its original quiet execution',async()=>{
  for(const explicit of [false,true]){
    const f=fixture(['salt-flats','rustwall-frame']);let discovery;
    f.operations.discover=async options=>{discovery=options;return options?.includeManual?['salt-flats','rustwall-frame']:['salt-flats'];};
    const args=explicit?['--scenarios','rustwall-frame','--jobs','4','--output-dir',archive]:['--all','--jobs','4','--output-dir',archive];
    assert.equal(await suite.main(args,f.operations),0);
    assert.deepEqual(discovery,{includeManual:explicit});
    assert.deepEqual(f.summary.rows.map(row=>row.name),[explicit?'rustwall-frame':'salt-flats']);
    assert.equal(f.maximum,1);assert.equal(f.calls.at(-1),'cleanup');
  }
});


test('all omits one-shot fur comparison while explicit selection executes it normally',async()=>{
  for(const explicit of [false,true]){
    const f=fixture(['salt-flats','yeti-fur-tint']);let discovery;
    f.operations.discover=async options=>{discovery=options;return options?.includeManual?['salt-flats','yeti-fur-tint']:['salt-flats'];};
    const args=explicit?['--scenarios','yeti-fur-tint','--jobs','4','--output-dir',archive]:['--all','--jobs','4','--output-dir',archive];
    assert.equal(await suite.main(args,f.operations),0);
    assert.deepEqual(discovery,{includeManual:explicit});
    assert.deepEqual(f.summary.rows.map(row=>row.name),[explicit?'yeti-fur-tint':'salt-flats']);
    assert.equal(f.summary.passed,1);assert.equal(f.calls.at(-1),'cleanup');
  }
});

test('wrapper-only audio recipe is visible but never executed or counted as a browser pass', async () => {
  assert.ok(!(await suite.namedScenarios()).includes('audio-crash-peak'), 'wrapper-only recipe is not a directly executable browser name');
  assert.ok(!(await suite.namedScenarios({includeManual:true})).includes('audio-crash-peak'));
  assert.equal(suite.WRAPPER_ONLY_SCENARIOS['audio-crash-peak'], 'tools/test-audio-crash-peak.mjs');
  for (const explicit of [false, true]) {
    const f = fixture(['audio-crash-peak']);
    const args = explicit ? ['--scenarios', 'audio-crash-peak'] : ['--all'];
    assert.equal(await suite.main([...args, '--output-dir', archive], f.operations), 0);
    assert.deepEqual(f.rows, [], 'the incompatible direct scenario is never launched');
    assert.ok(!f.calls.includes('build'), 'delegation alone needs no QA bundle');
    assert.ok(!f.calls.includes('cleanup'));
    assert.deepEqual([f.summary.count, f.summary.executed, f.summary.passed, f.summary.failed, f.summary.delegated], [0, 0, 0, 0, 1]);
    assert.deepEqual(f.summary.delegations[0], {name: 'audio-crash-peak', passed: null,
      status: 'run by its wrapper', wrapper: 'tools/test-audio-crash-peak.mjs',
      exitCode: null, evidenceDir: null, reportPath: null, screenshots: [], warnings: null, issues: null, error: null});
  }
});

test('wrapper delegation preserves actual warnings, failures and caller row order', async () => {
  const f = fixture(['one', 'audio-crash-peak', 'warnings', 'last']);
  const run = f.operations.scenario;
  f.operations.scenario = async (...args) => {
    const result = await run(...args);
    if (args[0] === 'warnings') f.reports.get(result.reportPath).warnings.push('real warning');
    return result;
  };
  assert.equal(await suite.main(['--all', '--jobs', '4', '--output-dir', archive], f.operations), 1);
  assert.deepEqual(f.summary.rows.map(row => row.name), ['one', 'warnings', 'last']);
  assert.deepEqual([f.summary.count, f.summary.executed, f.summary.passed, f.summary.failed, f.summary.delegated], [3, 3, 2, 1, 1]);
  assert.equal(f.summary.rows[1].passed, false, 'zero-warning acceptance is unchanged');
  assert.ok(!f.rows.includes('audio-crash-peak'));
  assert.equal(f.summary.delegations[0].name, 'audio-crash-peak');
  assert.equal(f.calls.filter(call => call === 'build').length, 1);
  assert.equal(f.calls.at(-1), 'cleanup');
});


test('named timing mode is explicit, headed and restricted to the existing frame recipes', async () => {
  const options = suite.parseSuiteArguments(['--scenarios', 'frame-pacing,tremblant-snow,tremblant-views', '--timing-only', '--headed', '--jobs', '1']);
  assert.equal(options.timingOnly, true); assert.equal(options.headed, true);
  for (const args of [['--all','--timing-only'],['--scenarios','menu','--timing-only'],
    ['--scenarios','tremblant-snow','--timing-only','--timing-only']]) assert.throws(() => suite.parseSuiteArguments(args));
  const f = fixture(['frame-pacing','tremblant-snow','tremblant-views']);
  const run = f.operations.scenario, modes = [];
  f.operations.scenario = async (...args) => { modes.push(args[3]); return run(...args); };
  assert.equal(await suite.main(['--scenarios','tremblant-snow,tremblant-views','--timing-only','--headed','--jobs','1','--output-dir',archive],f.operations),0);
  assert.equal(f.maximum,1); assert.equal(f.summary.timingMode,'timing-only');
  assert.ok(f.summary.rows.every(row=>row.timing==='timing-only'));
  assert.deepEqual(modes,[{timingOnly:true,headed:true},{timingOnly:true,headed:true}]);
});

test('QA-NIGHT-TIMING-ALONE: --all leaves the frame-stage scenarios out; --scenarios still runs them', async () => {
  assert.deepEqual([...suite.FRAME_STAGE_SCENARIOS].sort(), ['convoy-frames','deep-frames','fire-view']);
  for (const name of suite.FRAME_STAGE_SCENARIOS) assert.ok(suite.QUIET_SCENARIOS.includes(name), name + ' stays on the quiet list');
  const names = ['one', 'deep-frames', 'convoy-frames', 'fire-view', 'frame-pacing', 'two'];
  const all = fixture(names);
  assert.equal(await suite.main(['--all', '--jobs', '4', '--output-dir', archive], all.operations), 0);
  assert.deepEqual(all.summary.rows.map(row => row.name), ['one', 'frame-pacing', 'two']);
  assert.equal(all.summary.leftForSaturday, 0, 'the frame stage runs them; nothing is left over');
  assert.throws(() => suite.parseSuiteArguments(['--changed-since', 'HEAD']), /Unknown or repeated/, 'the changed-since choice is gone');
  const named = fixture(names);
  assert.equal(await suite.main(['--scenarios', 'fire-view,deep-frames,convoy-frames', '--jobs', '1', '--output-dir', archive], named.operations), 0);
  assert.deepEqual(named.summary.rows.map(row => row.name), ['fire-view', 'deep-frames', 'convoy-frames'], 'a run by name is unchanged');
  const timing = fixture(names), modes = [], run = timing.operations.scenario;
  timing.operations.scenario = async (...args) => { modes.push(args[3]); return run(...args); };
  assert.equal(await suite.main(['--scenarios', 'frame-pacing,deep-frames,convoy-frames,fire-view', '--timing-only', '--headed', '--jobs', '1', '--output-dir', archive], timing.operations), 0);
  assert.ok(modes.every(mode => mode.timingOnly && mode.headed), 'the frame stage runs them headed, one at a time');
  assert.equal(timing.maximum, 1);
});

test('ordinary Tremblant views run concurrently with explicit semantic mode and no timing-pass claim', async () => {
  assert.ok(!suite.QUIET_SCENARIOS.includes('tremblant-snow'));
  assert.ok(!suite.QUIET_SCENARIOS.includes('tremblant-views'));
  const f = fixture(['tremblant-snow','tremblant-views']); const run = f.operations.scenario;
  f.operations.scenario = async (...args) => { assert.deepEqual(args[3],{timingOnly:false,headed:false});return run(...args); };
  assert.equal(await suite.main(['--all','--jobs','4','--output-dir',archive],f.operations),0);
  assert.equal(f.maximum,2);assert.equal(f.summary.timingMode,undefined);
  assert.ok(f.summary.rows.every(row=>row.timing==='run in the frame step'));
});


test('named Snow timing rejects the legacy Woods course override without removing direct comparison mode', async () => {
  const keys=['DUEL_TREMBLANT_QA_MODE','TREMBLANT_SNOW_COURSE','TREMBLANT_SNOW_PACING'];
  const old=keys.map(key=>process.env[key]);
  try {
    Object.assign(process.env,{DUEL_TREMBLANT_QA_MODE:'timing',TREMBLANT_SNOW_COURSE:'tremblant-woods',TREMBLANT_SNOW_PACING:'1'});
    await assert.rejects(import('./scenarios/tremblant-snow.mjs?timing-course-guard'),/actual Tremblant Snow/);
    process.env.DUEL_TREMBLANT_QA_MODE='combined';
    assert.equal(typeof (await import('./scenarios/tremblant-snow.mjs?legacy-course-guard')).run,'function');
  } finally {keys.forEach((key,i)=>{if(old[i]===undefined)delete process.env[key];else process.env[key]=old[i];});}
});


test('saved progress scenarios always run and temporary player setup does not qualify', async () => {
  const names = ['career-writer-lock','harm-thrown-out','harm-mission-failed','preview-storage','lab-restore','town-migration',
    'custom-save','custom-backup','custom-archive','warlord-reward','warlord-pay','warlord-format',
    'grand-prix-pay','drive-lesson-run','earned-cars','town-opens','future-pay','future-reward','lab-view'];
  const selected = await suite.changedSelection(names, 'HEAD');
  assert.deepEqual(selected, names.slice(0, -1).map(name => ({name, reason:'guards saved progress or pay'})));
  assert.equal(suite.guardsSavedProgress('lab-view'), false);
  const discovered = await suite.namedScenarios();
  const rows = await suite.changedSelection(discovered, 'HEAD');
  assert.ok(rows.filter(row => row.reason === 'no area').length < 60);
});

test('warlord settlement and world job files select their scenario areas', () => {
  const warlord=suite.SCENARIO_AREAS.find(row=>row.prefixes.includes('warlord-'));
  assert.ok(warlord.paths.includes('src/arena/warlord-settlement.js'));
  const worldAreas=suite.SCENARIO_AREAS.filter(row=>row.prefixes.some(prefix=>['scablands-','rescue-'].includes(prefix)));
  assert.equal(worldAreas.length,2);
  for(const row of worldAreas) for(const file of ['src/arena/modes/world-job.js','src/arena/arena-event.js'])
    assert.ok(row.paths.includes(file));
  const riders=suite.SCENARIO_AREAS.find(row=>row.prefixes.includes('road-riders'));
  for (const file of ['src/arena/modes/road-riders.js','src/sim-contacts.js','src/combat-hud.js','src/sound-bank.js'])
    assert.ok(riders.paths.includes(file));
});

// ---- QA-NIGHT-TIME-LIMIT: a stop time for the night, and scenes carried over to run first ----
const STOP = '2026-12-08T09:15:00Z', STOP_MS = Date.parse(STOP);

test('QA-NIGHT-TIME-LIMIT: --stop-at and --first are checked before any work, and add no key when absent', () => {
  assert.deepEqual(suite.parseSuiteArguments(['--all', '--stop-at', STOP, '--first', 'lab-view,one']),
    {all: true, names: null, jobs: 4, outputDir: null, stopAt: STOP, first: ['lab-view', 'one']});
  assert.deepEqual(suite.parseSuiteArguments(['--all']), {all: true, names: null, jobs: 4, outputDir: null});
  for (const args of [['--all', '--stop-at'], ['--all', '--stop-at', 'tomorrow'], ['--all', '--stop-at', '2026-12-08'],
    ['--all', '--stop-at', STOP, '--stop-at', STOP], ['--all', '--first'], ['--all', '--first', 'one,one'],
    ['--all', '--first', '../x'], ['--all', '--first', 'one,'], ['--all', '--first', 'a', '--first', 'b']])
    assert.throws(() => suite.parseSuiteArguments(args), undefined, args.join(' '));
});

test('QA-NIGHT-TIME-LIMIT: no scene is launched at or after the stop time and the rest are listed as not run', async () => {
  const names = ['one', 'two', 'three', 'four', 'five'];
  let clock = STOP_MS - 60_000;
  const f = fixture(names), actual = f.operations.scenario, logged = [];
  f.operations.now = () => clock;
  f.operations.log = line => logged.push(line);
  // One at a time: the clock reaches the stop time while 'two' is running, so 'two' finishes and 'three' never starts.
  f.operations.scenario = async (...args) => { const run = await actual(...args); if (args[0] === 'two') clock = STOP_MS; return run; };
  assert.equal(await suite.main(['--all', '--jobs', '1', '--stop-at', STOP, '--output-dir', archive], f.operations), 0, 'not run is not a failure');
  assert.deepEqual(f.rows, ['one', 'two']);
  assert.deepEqual(f.summary.rows.map(row => row.name), ['one', 'two']);
  assert.deepEqual(f.summary.notRun, ['three', 'four', 'five']);
  assert.equal(f.summary.notRunReason, 'stop-at');
  assert.deepEqual([f.summary.count, f.summary.executed, f.summary.passed, f.summary.failed], [5, 2, 2, 0], 'not run counts as neither a pass nor a failure');
  assert.ok(logged.some(line => /3 not run for time.*three, four, five/.test(line)), 'the console line says how many were not run for time');
  assert.equal(f.calls.at(-1), 'cleanup');
});

test('QA-NIGHT-TIME-LIMIT: scenes already running when the stop time comes finish and keep their rows', async () => {
  const names = ['one', 'two', 'three', 'four', 'five', 'six'];
  let clock = STOP_MS - 1000;
  const f = fixture(names), actual = f.operations.scenario;
  f.operations.now = () => clock;
  // All four workers are busy when the first one finishes after the stop time.
  f.operations.scenario = async (...args) => { const run = await actual(...args); clock = STOP_MS + 5000; return run; };
  assert.equal(await suite.main(['--all', '--jobs', '4', '--stop-at', STOP, '--output-dir', archive], f.operations), 0);
  assert.equal(f.maximum, 4);
  assert.deepEqual(f.summary.rows.map(row => row.name), ['one', 'two', 'three', 'four']);
  assert.ok(f.summary.rows.every(row => row.passed === true && row.exitCode === 0));
  assert.deepEqual(f.summary.notRun, ['five', 'six']);
  assert.equal(f.summary.passed, 4);
});

test('QA-NIGHT-TIME-LIMIT: real-time scenes are also held back at the stop time, and a failure still fails the run', async () => {
  const names = ['one', 'two', 'lab-view', 'lab-walk'];
  let clock = STOP_MS - 1000;
  const f = fixture(names), actual = f.operations.scenario;
  f.operations.now = () => clock;
  f.operations.scenario = async (...args) => {
    const run = await actual(...args);
    if (args[0] === 'two') clock = STOP_MS;
    if (args[0] === 'one') run.exitCode = 1;
    return run;
  };
  assert.equal(await suite.main(['--all', '--jobs', '4', '--stop-at', STOP, '--output-dir', archive], f.operations), 1, 'a real failure still fails');
  assert.deepEqual(f.rows, ['one', 'two']);
  assert.deepEqual(f.summary.notRun, ['lab-view', 'lab-walk']);
  assert.deepEqual([f.summary.passed, f.summary.failed], [1, 1]);
});

test('QA-NIGHT-TIME-LIMIT: a stop time already past starts no scene and builds nothing', async () => {
  const f = fixture(['one', 'two']);
  f.operations.now = () => STOP_MS;
  assert.equal(await suite.main(['--all', '--stop-at', STOP, '--output-dir', archive], f.operations), 0);
  assert.deepEqual(f.summary.notRun, ['one', 'two']);
  assert.deepEqual([f.summary.count, f.summary.executed, f.summary.passed, f.summary.failed], [2, 0, 0, 0]);
  assert.ok(!f.calls.includes('build') && !f.calls.some(call => call.startsWith('start:')));
  const none = fixture(['one']);
  assert.equal(await suite.main(['--all', '--output-dir', archive], none.operations), 0);
  assert.deepEqual(none.summary.notRun, []);
  assert.equal(none.summary.notRunReason, null, 'a run with no stop time reports nothing as not run');
});

test('QA-NIGHT-TIME-LIMIT: --first runs scenes first, adds them to the pick once, and refuses unknown names', async () => {
  const names = ['one', 'two', 'three', 'deep-frames', 'four'];
  const all = fixture(names);
  assert.equal(await suite.main(['--all', '--jobs', '1', '--first', 'three,one', '--output-dir', archive], all.operations), 0);
  assert.deepEqual(all.summary.rows.map(row => row.name), ['three', 'one', 'two', 'four'], 'first in the given order, then the rest, no repeats');
  assert.deepEqual(all.rows, ['three', 'one', 'two', 'four']);
  const dropped = fixture(names);
  assert.equal(await suite.main(['--all', '--jobs', '1', '--first', 'deep-frames,four', '--output-dir', archive], dropped.operations), 0);
  assert.deepEqual(dropped.summary.rows.map(row => row.name), ['four', 'one', 'two', 'three'], 'a frame-stage name is dropped, as --all drops it');
  const named = fixture(names);
  assert.equal(await suite.main(['--scenarios', 'two,four', '--jobs', '1', '--first', 'one,four', '--output-dir', archive], named.operations), 0);
  assert.deepEqual(named.summary.rows.map(row => row.name), ['one', 'four', 'two']);
  for (const args of [['--all', '--first', 'missing'], ['--scenarios', 'one', '--first', 'one,missing']]) {
    const bad = fixture(names);
    await assert.rejects(suite.main(args, bad.operations), /Unknown scenario: missing/);
    assert.deepEqual(bad.calls, [], 'refused before any build');
  }
});

test('QA-NIGHT-TIME-LIMIT: a real-time scene named by --first runs alone before the pool, the others still run last', async () => {
  const names = ['one', 'lab-walk', 'two', 'lab-view', 'three'];
  const f = fixture(names);
  assert.equal(await suite.main(['--all', '--jobs', '4', '--first', 'lab-view', '--output-dir', archive], f.operations), 0);
  assert.deepEqual(f.rows, ['lab-view', 'one', 'two', 'three', 'lab-walk']);
  assert.deepEqual(f.summary.rows.map(row => row.name), ['lab-view', 'one', 'lab-walk', 'two', 'three']);
});

// ---- QA-NIGHT-TIME-LIMIT part 2: the night tests the impact of what was built ----
const SAVE_OR_MAIN = ['guards saved progress or pay', 'plays the main game'];

test('QA-NIGHT-IMPACT: every scenario has an area, and every area names files that exist', async () => {
  const names = await suite.namedScenarios({includeManual: true});
  const without = names.filter(name => !suite.SCENARIO_AREAS.some(area => area.prefixes.some(prefix => name.startsWith(prefix))));
  assert.deepEqual(without, [], 'a scenario with no area is never picked by a changed file, so each needs one in SCENARIO_AREAS');
  const missing = suite.SCENARIO_AREAS.flatMap(area => area.paths.filter(entry => !existsSync(join(suite.PROJECT_ROOT, entry))).map(entry => area.prefixes[0] + ' -> ' + entry));
  assert.deepEqual(missing, [], 'an area that names a file that does not exist can never pick its scenario');
});

test('QA-NIGHT-IMPACT: a shared file picks only the scenarios whose area names it, and feature-flags.js picks none', async () => {
  const names = (await suite.namedScenarios()).filter(name => !suite.FRAME_STAGE_SCENARIOS.includes(name));
  assert.ok(suite.SHARED_GAME_FILES.includes('src/feature-flags.js'));
  for (const area of suite.SCENARIO_AREAS) assert.ok(!area.paths.includes('src/feature-flags.js'), area.prefixes[0] + ' must not name the shared feature table');
  const flags = await suite.changedSelection(names, 'HEAD', {changedFiles: ['src/feature-flags.js']});
  assert.ok(flags.length > 0 && flags.every(row => SAVE_OR_MAIN.includes(row.reason)), 'only the guards and the main game run for a feature-switch change');
  // A shared game file used to pick every scenario. Now only the area that names it picks a scenario.
  for (const file of ['src/game.js', 'src/main.js', 'src/render3d.js', 'src/config.js']) {
    const rows = await suite.changedSelection(names, 'HEAD', {changedFiles: [file]});
    assert.ok(rows.length < names.length / 3, file + ' no longer picks every scenario: ' + rows.length + ' of ' + names.length);
    for (const row of rows) if (!SAVE_OR_MAIN.includes(row.reason))
      assert.ok(suite.SCENARIO_AREAS.some(area => area.prefixes.some(prefix => row.name.startsWith(prefix)) && area.paths.includes(file)), row.name + ' was picked by ' + file + ' without an area that names it');
  }
  const app = await suite.changedSelection(names, 'HEAD', {changedFiles: ['src/app.js']});
  assert.ok(app.some(row => row.reason === 'area changed') && app.length < names.length / 2, 'src/app.js picks the scenarios whose area names it, not all');
});

test('QA-NIGHT-IMPACT: a scenario with no area is not picked, and nothing changed still runs the guards and the main game', async () => {
  const rows = await suite.changedSelection(['zzz-no-such-area', 'zzz-another'], 'HEAD', {changedFiles: ['src/anything.js', 'src/world/open/open-land.js']});
  assert.deepEqual(rows, [], 'no area is no longer a reason to run');
  const names = (await suite.namedScenarios()).filter(name => !suite.FRAME_STAGE_SCENARIOS.includes(name));
  const quiet = await suite.changedSelection(names, 'HEAD', {changedFiles: ['docs/board/STATUS.md']});
  const expected = names.filter(name => suite.MAIN_GAME_SCENARIOS.includes(name) || (suite.guardsSavedProgress(name) && !suite.PICTURE_ONLY_SCENARIOS.includes(name)));
  assert.deepEqual(quiet.map(row => row.name), expected, 'a night with only a note changed runs the guards and the main game, nothing else');
  assert.equal(new Set(suite.MAIN_GAME_SCENARIOS).size, suite.MAIN_GAME_SCENARIOS.length);
  assert.ok(suite.MAIN_GAME_SCENARIOS.length >= 20 && suite.MAIN_GAME_SCENARIOS.length <= 30);
  for (const name of suite.MAIN_GAME_SCENARIOS) {
    assert.ok(names.includes(name), name + ' is a real scenario the browser stage runs');
    assert.ok(!suite.PICTURE_ONLY_SCENARIOS.includes(name), name + ' plays; it does not only take pictures');
  }
});

// Claude, at the merge (7 December 2026): the main game is what a player can reach, so no scenario on the list may need a
// switch that is off for players.
test('QA-NIGHT-IMPACT: every main-game scenario needs only switches that are on for players', async () => {
  const {FEATURE_STATES} = await import('../src/feature-flags.js');
  for (const name of suite.MAIN_GAME_SCENARIOS) {
    const text = await readFile(new URL('./scenarios/' + name + '.mjs', import.meta.url), 'utf8');
    for (const [, list] of text.matchAll(/flags=([a-z0-9,-]+)/g))
      for (const flag of list.split(',')) assert.equal(FEATURE_STATES[flag], 'on', name + ' needs the switch ' + flag + ', which is not on for players');
  }
});

test('QA-NIGHT-IMPACT: picture-only scenarios are left out of --all and run only for their own files', async () => {
  assert.equal(new Set(suite.PICTURE_ONLY_SCENARIOS).size, suite.PICTURE_ONLY_SCENARIOS.length);
  const all = (await suite.namedScenarios()).filter(name => !suite.FRAME_STAGE_SCENARIOS.includes(name));
  for (const name of suite.PICTURE_ONLY_SCENARIOS) assert.ok(all.includes(name), name + ' is a real scenario');
  const idle = await suite.changedSelection(all, 'HEAD', {changedFiles: ['docs/board/STATUS.md', 'src/screen-menu.css']});
  assert.deepEqual(idle.filter(row => suite.PICTURE_ONLY_SCENARIOS.includes(row.name)), [], 'no picture-only scenario runs for an unrelated change');
  const own = await suite.changedSelection(all, 'HEAD', {changedFiles: ['tools/scenarios/look-dace.mjs']});
  assert.deepEqual(own.filter(row => suite.PICTURE_ONLY_SCENARIOS.includes(row.name)), [{name: 'look-dace', reason: 'scenario or helper changed'}]);
  const area = await suite.changedSelection(all, 'HEAD', {changedFiles: ['src/world/open/looks/dace-look-kit.js']});
  assert.ok(area.some(row => row.name === 'look-dace' && row.reason === 'area changed'), 'a file in its own area picks it');
  assert.ok(!area.some(row => row.name === 'look-rats-nest'), 'and only its own area');
  // The runner: --all leaves them out, --scenarios still runs one, and --first never adds one to --all.
  const names = ['one', 'look-dace', 'two', 'grand-prix'];
  const every = fixture(names);
  assert.equal(await suite.main(['--all', '--jobs', '1', '--first', 'look-dace', '--output-dir', archive], every.operations), 0);
  assert.deepEqual(every.summary.rows.map(row => row.name), ['one', 'two', 'grand-prix'], 'a weekly full night runs every scenario except the picture-only ones');
  const named = fixture(names);
  assert.equal(await suite.main(['--scenarios', 'look-dace', '--jobs', '1', '--output-dir', archive], named.operations), 0);
  assert.deepEqual(named.summary.rows.map(row => row.name), ['look-dace'], 'naming one still runs it');
});

// BROWSER-HARNESS-START-HANG: a harness child that stalls before its scenario is stopped with one line naming the step it waited on.
test('a harness start that stalls is named and stopped', async () => {
  const {spawn} = await import('node:child_process');
  assert.match(suite.startStallLine('Harness stage: port\nHarness stage: preview (+1.2 s)\n', 180000), /within 180 s; the last step it announced was preview\./);
  assert.match(suite.startStallLine('', 5000), /announced was none \(it printed nothing\)/);
  assert.ok(suite.START_LIMIT_MS >= 60_000, 'the real limit is generous: a slow, busy start is not stopped');
  const run = (script, limitMs) => new Promise(done => {
    const child = spawn(process.execPath, ['-e', script], {stdio: ['ignore', 'pipe', 'pipe']});
    let output = ''; child.stdout.on('data', chunk => { output += chunk; });
    const lines = [], watch = suite.watchStart(() => output, limitMs, line => { lines.push(line); child.kill(); });
    child.once('close', () => { watch.stop(); done({lines, stalled: watch.stalled}); });
  });
  const hung = await run("console.log('Harness stage: port'); console.log('Harness stage: chrome'); setInterval(() => {}, 1000)", 600);
  assert.equal(hung.stalled, true); assert.equal(hung.lines.length, 1);
  assert.match(hung.lines[0], /the last step it announced was chrome\./);
  const fine = await run("console.log('Harness stage: scenario'); setTimeout(() => {}, 1500)", 600);
  assert.equal(fine.stalled, false); assert.equal(fine.lines.length, 0, 'a child that reached its scenario is left to run as long as the scene needs');
});

// BROWSER-HARNESS-START-HANG: a scene that reached its scenario and then prints nothing is stopped with one line naming what it waited on.
test('a harness scene that goes silent is named and stopped', async () => {
  const {spawn} = await import('node:child_process');
  assert.match(suite.silentStallLine('Harness wait: the town\nHarness wait: The Dig button\n', 300000), /for 300 s.*waited on was The Dig button\./);
  assert.match(suite.silentStallLine('only line\n', 5000), /none named \(its last line was: only line\)/);
  assert.ok(suite.SILENT_LIMIT_MS > 300_000, 'longer than the longest scene wait (300 s)');
  assert.ok(suite.SILENT_LIMIT_MS >= 120_000, 'the real limit is generous: a slow scene is not stopped');
  const run = (script, limitMs) => new Promise(done => {
    const child = spawn(process.execPath, ['-e', script], {stdio: ['ignore', 'pipe', 'pipe']});
    let output = '';
    const lines = [], watch = suite.watchSilence(() => output, limitMs, line => { lines.push(line); child.kill(); });
    child.stdout.on('data', chunk => { output += chunk; watch.touch(); });
    child.once('close', () => { watch.stop(); done({lines, stalled: watch.stalled}); });
  });
  const hung = await run("console.log('Harness stage: scenario'); console.log('Harness wait: the Dig button'); setInterval(() => {}, 1000)", 600);
  assert.equal(hung.stalled, true); assert.equal(hung.lines.length, 1);
  assert.match(hung.lines[0], /waited on was the Dig button\./);
  const talking = await run("console.log('Harness stage: scenario'); const t = setInterval(() => console.log('tick'), 200); setTimeout(() => clearInterval(t), 1500)", 600);
  assert.equal(talking.stalled, false, 'a scene that keeps printing is left alone');
  const early = await run("console.log('Harness stage: chrome'); setTimeout(() => {}, 1500)", 600);
  assert.equal(early.stalled, false, 'a start that has not reached its scenario is the start limit\'s to judge');
});

// BROWSER-HARNESS-START-HANG: the stall line is what the report shows when the stopped child wrote no report.
test('a stopped scene shows its stall line as the failure', async () => {
  const line = 'Harness scene silent: it printed nothing for 420 s after reaching its scenario; the last step it waited on was the Dig button.';
  const stopped = fixture(['look-dace'], {scenario: async () => ({exitCode: 1, output: 'Harness stage: scenario\n' + line + '\n', reportPath: undefined})});
  await suite.main(['--scenarios', 'look-dace', '--jobs', '1', '--output-dir', archive], stopped.operations);
  assert.equal(stopped.summary.rows[0].error, line);
});
