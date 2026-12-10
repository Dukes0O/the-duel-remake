import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {EventEmitter} from 'node:events';
import {join,relative,sep} from 'node:path';
import {CORE_SUITE,PROJECT_ROOT,CAMPAIGN_SUITE,CAMPAIGN_SHARDS,INSTRUCTOR_SUITE,INSTRUCTOR_SHARDS,LANE_GUARDS,NIGHT_ONLY_SUITES,SHARED_FILES,parseArguments,discoverSuites,selectSuites,selectPlan,localDependencies,suitesForChanges,wideSuitesForChanges,changedFiles,runSuitesConcurrent,main} from './run-tests.mjs';

let checks=0;const same=(actual,expected,label)=>{assert.deepEqual(actual,expected,label);checks++;},check=(value,label)=>{assert.ok(value,label);checks++;};
const inventory=discoverSuites(),testFiles=readdirSync(join(PROJECT_ROOT,'tools')).filter(name=>/^test-.+\.mjs$/.test(name));
same(inventory[0],CORE_SUITE,'the core suite runs first');
same(inventory.length,testFiles.length+1,'every tools/test-*.mjs file is a suite, and nothing else but core');
same(new Set(inventory).size,inventory.length,'the inventory holds no suite twice');
same(inventory.slice(1),testFiles.map(name=>'tools/'+name).sort(),'after core the suites run in name order');
check(inventory.every(suite=>suite===CORE_SUITE||/^tools\/test-.+\.mjs$/.test(suite)),'no other path joins the inventory');

const defaults={list:false,help:false,filters:[],jobs:1,keepGoing:false,tier:null,changed:false,since:null,json:false,also:[]};
same(parseArguments([]),defaults,'default runs all suites');
same(parseArguments(['--list','--filter','Reverse','--filter=HEIGHT']),{...defaults,list:true,filters:['reverse','height']},'listing and repeated case-insensitive filters compose');
same(parseArguments(['--filter','  core  ','-h']),{...defaults,help:true,filters:['core']},'filter whitespace is normalized and short help works');
same(parseArguments(['--tier','full','--jobs=8','--keep-going','--json']),{...defaults,tier:'full',jobs:8,keepGoing:true,json:true},'new full-run options compose');
same(parseArguments(['--tier=lane','--since=HEAD']),{...defaults,tier:'lane',since:'HEAD'},'since selects the supplied commit');
same(parseArguments(['--tier=lane','--changed','--jobs','2']),{...defaults,tier:'lane',changed:true,jobs:2},'lane change selection and separate jobs argument compose');
for(const retired of ['wide','merge']){
  assert.throws(()=>parseArguments(['--tier',retired]),/--tier requires lane, full or night/,'the '+retired+' choice is gone');checks++;
}
for(const args of [['--tier','night'],['--tier=full','--since=HEAD'],['--since=HEAD']]){
  assert.throws(()=>parseArguments(args),/requires/,'night needs a commit and only lane or night takes one');checks++;
}
for(const args of [['--filter'],['--filter='],['--filter',' '],['--filter','--list'],['--unknown'],['reverse'],['--jobs'],['--jobs=0'],['--jobs=33'],['--jobs=abc'],['--tier'],['--tier=wrong'],['--tier','full','--changed']]){
  assert.throws(()=>parseArguments(args),/requires|Unknown argument|cannot narrow/,'malformed CLI input is rejected');checks++;
}
const sample=[CORE_SUITE,'tools/test-jump-height-hud.mjs','tools/test-jump-height.mjs','tools/test-reverse-presentation.mjs',
  'tools/test-reverse.mjs','tools/test-speed-format.mjs'];
same(selectSuites(sample,['reverse']),['tools/test-reverse-presentation.mjs','tools/test-reverse.mjs'],'substring filtering preserves the relative order');
same(selectSuites(sample,['CORE','reverse']),[CORE_SUITE,'tools/test-reverse-presentation.mjs','tools/test-reverse.mjs'],'core remains first when selected with other suites');
same(selectSuites(sample,['jump-height','height']),['tools/test-jump-height-hud.mjs','tools/test-jump-height.mjs'],'overlapping filters never duplicate a suite');
same(selectSuites(sample,['no-such-suite']),[],'unmatched filters produce no accidental fallback to the full suite');
const copy=selectSuites(sample);check(copy!==sample,'an unfiltered plan is an independent array');

const entry=(name,file=true)=>({name,isFile:()=>file});
{
  const root=join(PROJECT_ROOT,'runner test project'),reads=[],files=[];
  const plan=discoverSuites({projectRoot:root,hasFile:path=>(files.push(path),true),readDirectory:(path,options)=>{
    reads.push([path,options]);return [entry('test-z-new.mjs'),entry('test-a-new.mjs'),entry('test-reverse.mjs'),entry('test-z-new.mjs'),entry('test-folder.mjs',false),entry('helper.mjs'),entry('test-wrong.js')];
  }});
  same(plan,[CORE_SUITE,'tools/test-a-new.mjs','tools/test-reverse.mjs','tools/test-z-new.mjs'],'core first, then each regular test file once in name order');
  same(reads,[[join(root,'tools'),{withFileTypes:true}]],'discovery stays in the project tools directory');
  same(files,[join(root,CORE_SUITE)],'only the core suite is required by name');
  assert.throws(()=>discoverSuites({hasFile:()=>false,readDirectory:()=>[]}),/Required test suites are missing: src\/test.js/,'a missing core suite fails instead of dropping coverage');checks++;
}

// Each suite is its own Node process, started without a shell, and only a clean exit is a pass.
const fakeChild=(code,signal=null,cause=null)=>{
  const handle=new EventEmitter();handle.stdout=new EventEmitter();handle.stderr=new EventEmitter();
  queueMicrotask(()=>cause?handle.emit('error',cause):handle.emit('close',code,signal));
  return handle;
};
const taskFor=suite=>({suite,label:suite,args:[]});
// LANE-TIER-DEEP: a change that names the Deep's source folder, even in a comment, runs every Deep suite; one that does not leaves them out.
{
  const sources=new Map(['tools/test-deep-look.mjs','tools/test-deep-sea.mjs','tools/test-other.mjs','src/note.js','src/plain.js','tools/test-deep-helper.js']
    .map(name=>[name,'export const x=1;']));
  const suites=['tools/test-deep-look.mjs','tools/test-deep-sea.mjs','tools/test-other.mjs'];
  const graph={projectRoot:'/virtual',hasFile:path=>sources.has(path.replaceAll('\\','/').replace(/^.*\/virtual\//,'')),
    readSource:path=>{const name=path.replaceAll('\\','/').replace(/^.*\/virtual\//,'');if(!sources.has(name))throw Error('missing '+name);return sources.get(name);}};
  const deepDir=['src','deep'].join('/');
  const pick=(path,text)=>suitesForChanges(suites,[path],{...graph,readText:()=>text});
  same(pick('src/note.js',`// the rocks moved: see ${deepDir}/deep-rocks.js`),suites.slice(0,2),'a comment naming the Deep folder runs every Deep suite and no others');
  same(pick('src/plain.js','export const nothing=1;'),[],'a change that does not name the Deep folder leaves the Deep suites out');
  same(pick(`${deepDir}/deep-rocks.js`,'export const x=1;').slice(0,2),suites.slice(0,2),'a change inside the Deep folder runs them too');
  same(pick('docs/changes/NOTE.md',`see ${deepDir}/deep-rocks.js`),[],'a note under docs does not count');
}
// LANE-TIER-LONG-SUITES: a suite past the lane limit is stopped by the runner and deferred, never a pass, even when the stop returns zero.
{
  const kills=[],silent=()=>{const handle=new EventEmitter();handle.stdout=new EventEmitter();handle.stderr=new EventEmitter();
    handle.kill=()=>{kills.push(1);queueMicrotask(()=>handle.emit('close',0,null));};return handle;};
  const tasks=[taskFor('tools/test-long.mjs'),{...taskFor('tools/test-named.mjs'),unlimited:true},taskFor('tools/test-quick.mjs')];
  const outcome=await runSuitesConcurrent(tasks,{jobs:3,limitMs:20,now:()=>0,
    spawnChild:(execPath,[file])=>file.endsWith('test-quick.mjs')?fakeChild(0):file.endsWith('test-named.mjs')?(()=>{const h=silent();setTimeout(()=>h.emit('close',0,null),120);return h;})():silent()});
  same(kills.length,1,'only the suite past the limit was stopped');
  same(outcome.deferredLong,['tools/test-long.mjs'],'the stopped suite is listed as deferred');
  same(outcome.failures,[],'a deferred suite is not a failure');
  same(outcome.passed,2,'a deferred suite is not counted as passed, a named one is never stopped');
  same(outcome.exitCode,0,'a deferral does not fail the run');
  check(outcome.results.find(row=>row.label==='tools/test-long.mjs').deferred===true,'the row says deferred');
  for(const suite of ['tools/test-night-1-easy.mjs','tools/test-radio-home.mjs','tools/test-night-2.mjs','tools/test-radio-holdout-home.mjs','tools/test-test-runner.mjs'])
    check(NIGHT_ONLY_SUITES.includes(suite),suite+' is left to the night by a lane pick');
}
{
  const calls=[],env={DUEL_SKIP_CAMPAIGNS:'1',RUNNER_TEST:'kept'},cwd=join(PROJECT_ROOT,'a project with spaces');let tick=0;
  const tasks=['src/test.js','tools/test-one.mjs','tools/test-two.mjs'].map(taskFor);
  const result=await runSuitesConcurrent(tasks,{cwd,execPath:'node executable with spaces',env,now:()=>{tick+=100;return tick;},
    spawnChild:(...args)=>{calls.push(args);return fakeChild(0);}});
  same([result.exitCode,result.passed,result.failed,result.total],[0,3,null,3],'successful suites return a clean aggregate result');
  same(calls.length,3,'each suite gets its own process');
  for(const [index,[executable,args,options]]of calls.entries()){
    same(executable,'node executable with spaces','runner uses the supplied Node executable directly');
    same(args,[join(cwd,tasks[index].suite)],'script path is one argv item, even when the directory contains spaces');
    same([options.cwd,options.stdio,options.shell,options.windowsHide],[cwd,['ignore','pipe','pipe'],false,true],'children run without a shell and their output is captured');
    check(options.env===env,'DUEL_SKIP_CAMPAIGNS and all other environment variables are passed through unchanged');
  }
  same(result.results.map(row=>row.durationMs),[100,100,100],'each suite reports its measured duration');same(result.durationMs,700,'the run reports total elapsed time');
}
for(const [start,code,label]of [
  [()=>fakeChild(7),7,'a nonzero exit status is preserved'],
  [()=>fakeChild(null,'SIGTERM'),1,'a signal is not a pass'],
  [()=>fakeChild(null,null,Error('could not launch')),1,'a launch error is not a pass'],
  [()=>{throw Error('spawn threw');},1,'a spawn that throws is not a pass'],
  [()=>fakeChild(null),1,'a missing status is not a pass'],
]){
  let launched=0;
  const result=await runSuitesConcurrent(['tools/test-one.mjs','tools/test-two.mjs'].map(taskFor),{now:()=>0,spawnChild:()=>{launched++;return start();}});
  same([result.exitCode,result.passed,result.failed,result.notRun,launched],[code,0,'tools/test-one.mjs',1,1],label);
}
{
  let launched=false;const result=await runSuitesConcurrent([],{spawnChild:()=>{launched=true;},now:()=>0});
  same(result.exitCode,2,'an empty run is a usage failure');check(!launched,'empty selection does not launch Node');
}

async function fakeMain(args){
  const messages=[],errors=[],runs=[];let discoveries=0;
  const code=await main(args,{discover:()=>{discoveries++;return [...sample];},run:(plan)=>{runs.push(plan);return{exitCode:7,passed:0,failures:['mock'],notRun:0,durationMs:0};},getChanges:()=>[],log:value=>messages.push(value),error:value=>errors.push(value)});
  return {code,messages,errors,runs,discoveries};
}
{
  const result=await fakeMain(['--list','--filter','reverse']);same(result.code,0,'list mode succeeds');same(result.messages,['tools/test-reverse-presentation.mjs','tools/test-reverse.mjs'],'list prints only selected paths in runnable order');same(result.runs,[],'list mode never executes tests');
  const help=await fakeMain(['--help']);same([help.code,help.discoveries,help.runs.length],[0,0,0],'help needs neither filesystem discovery nor child processes');check(help.messages[0].includes('--tier lane|full|night')&&!/\b(merge|wide)\b/.test(help.messages[0]),'help offers the three tiers and no retired one');
  const empty=await fakeMain(['--filter','missing']);same([empty.code,empty.runs.length],[2,0],'unmatched filter is visibly nonzero without executing the full chain');check(empty.errors[0].includes('No test suites match'),'unmatched filter explains the problem');
  const invalid=await fakeMain(['--oops']);same([invalid.code,invalid.discoveries,invalid.runs.length],[2,0,0],'bad arguments fail before discovery or process creation');
  const run=await fakeMain(['--filter','core']);same(run.code,7,'CLI returns the runner child failure');same(run.runs,[[{suite:CORE_SUITE,label:CORE_SUITE,args:[]}]],'focused core selection only runs core');
  check(run.errors.some(line=>line.includes('0 passed, 1 failed, 0 not run')),'the summary counts what failed and what was not run');
}

// Real inventory and CLI checks remain read-only and never recurse into the
// full suite. The new runner test must discover itself without a package edit.
const actual=inventory;check(actual.includes('tools/test-test-runner.mjs'),'future-style suite discovery includes this new test automatically');
const runner=join(PROJECT_ROOT,'tools','run-tests.mjs');
for(const filter of [null,'reverse','core','no-such-runner-suite']){
  const args=[runner,'--list',...(filter?['--filter',filter]:[])];
  const result=spawnSync(process.execPath,args,{cwd:PROJECT_ROOT,encoding:'utf8',shell:false,windowsHide:true});
  const selected=selectPlan(actual,{filters:filter?[filter]:[]}).map(task=>task.label);
  same(result.status,selected.length?0:2,'actual CLI list exit code matches its selection');
  if(selected.length){same(result.stdout.trim().split(/\r?\n/),selected,'actual CLI --list matches the discovered plan');same(result.stderr,'','successful list has no error noise');}
  else check(result.stderr.includes('No test suites match'),'actual unmatched CLI filter reports its failure');
}

// FAC-03: only proven native heavyweight suites leave daytime lane dispatch.
{
  const heavy=['tools/test-run-gas-medium.mjs','tools/test-arena-shove.mjs','tools/test-old-smoke.mjs','tools/test-field-battle.mjs',
    'tools/test-audio-crash-peak.mjs','tools/test-convoy-tanker-art.mjs','tools/test-rustwall-p2-relief.mjs',
    'tools/test-rustwall-p2.mjs','tools/test-rustwall-atlas-isolation.mjs',
    // QA-TEST-AUDIT: slow suites with no real catch in 30 days.
    'tools/test-campaigns.mjs','tools/test-expansion-driving.mjs','tools/test-opponents.mjs',
    'tools/test-crossbow-aim.mjs','tools/test-circuit-layouts.mjs','tools/test-course-eligibility.mjs',
    'tools/test-ufo-landing.mjs','tools/test-terrain.mjs','tools/test-grand-prix-existing.mjs',
    // LANE-TIER-LONG-SUITES: long drives a lane pick reached.
    'tools/test-night-1-easy.mjs','tools/test-radio-home.mjs','tools/test-night-2.mjs','tools/test-radio-holdout-home.mjs','tools/test-test-runner.mjs'];
  check(heavy.every(suite=>actual.includes(suite)),'every explicitly deferred heavy suite actually exists');
  const lane=selectPlan(actual,{tier:'lane',affected:actual});
  check(heavy.every(suite=>!lane.some(task=>task.suite===suite)),
    'a fully affected daytime lane defers only the proven browser and Blender suites');
  const day=selectPlan(actual,{changed:true,affected:actual});
  same(day,lane,'legacy changed-only dispatch follows the same daytime policy');
  for(const pure of ['tools/test-browser-harness.mjs','tools/test-combat-balance.mjs'])
    check(lane.some(task=>task.suite===pure),'bounded pure '+pure+' remains in the lane');
  check(LANE_GUARDS.every(suite=>lane.some(task=>task.suite===suite)),
    'night deferral cannot remove replay or world-signature guards');
  same(selectPlan(actual,{tier:'full'}),selectPlan(actual),
    'full/default plans remain byte-for-byte equal after daytime deferral');
  check(heavy.every(suite=>selectPlan(actual,{tier:'full'}).some(task=>task.suite===suite)),
    'the night full tier still runs every heavy suite');
  // QA-NIGHT-SIZED: the night keeps the long suites a lane leaves to it.
  const night=selectPlan(actual,{tier:'night',affected:heavy});
  check(heavy.every(suite=>night.some(task=>task.suite===suite)),'the night plan runs the long suites it picks');
  check(night.length<selectPlan(actual,{tier:'full'}).length,'the night plan is smaller than the full tier');
  check(selectPlan(actual,{tier:'night',affected:[INSTRUCTOR_SUITE]}).filter(task=>task.suite===INSTRUCTOR_SUITE).length===INSTRUCTOR_SHARDS,
    'the night plan shards the instructor suite like the full tier');
  same(new Set(lane.map(task=>task.suite)).size,actual.length-heavy.length,
    'fully affected lane loses exactly the listed full-tier-only suites');
}
// QA-NIGHT-TIME-LIMIT part 2 (Kyle, 7 December 2026: the night tests the impact of what was built, not everything). The usual night
// asks for the night tier: the lane's own pick of suites, the long suites that pick names, the smoke set and the replay guards.
same(parseArguments(['--tier','night','--since','abc123','--jobs','4']),{...defaults,tier:'night',since:'abc123',jobs:4},'the usual night tier compares with a commit');
for(const args of [['--tier','night'],['--tier=night','--changed']]){
  assert.throws(()=>parseArguments(args),/requires|cannot narrow/,'the night tier needs a commit');checks++;
}
{
  const heavy=['tools/test-run-gas-medium.mjs'];
  const night=selectPlan(actual,{tier:'night',affected:heavy});
  check(heavy.every(suite=>night.some(task=>task.suite===suite)),'the night plan runs the long suites that the pick names');
  check(LANE_GUARDS.every(suite=>night.some(task=>task.suite===suite)),'the night plan keeps the replay and world-signature guards');
  check(night.length<selectPlan(actual,{tier:'full'}).length/4,'the night plan is far smaller than the full tier: '+night.length);
  check(!night.some(task=>task.suite==='tools/test-full-check.mjs'),'and holds only what the pick named');
  const lane=selectPlan(actual,{tier:'lane',affected:actual}).map(task=>task.suite),nightAll=new Set(selectPlan(actual,{tier:'night',affected:actual}).map(task=>task.suite));
  check(lane.every(suite=>nightAll.has(suite)),'every suite a lane runs for the same pick is in the night plan');
  // The night tier picks like a lane: for a changed shared file it takes the suites that read it nearby, not every importer at any depth.
  const messages=[],picked=async(tier,paths)=>{messages.length=0;await main(['--tier',tier,'--since','HEAD','--list'],{getChanges:()=>paths,log:message=>messages.push(message),error:()=>{}});return [...messages];};
  const gas=await picked('night',['src/world/jobs/gas-run.js']);
  check(heavy.every(suite=>gas.includes(suite)),'the night tier lists the long drives that the gas run names');
  check(!gas.some(line=>line.startsWith('Left to the night')),'the night keeps the long suites; it does not leave them to itself');
  const lanePick=await picked('lane',['src/world/jobs/gas-run.js']);
  check(lanePick.filter(line=>line.startsWith('tools/')).every(line=>gas.includes(line)),'the night tier holds everything the lane runs for the same files');
  const flags=await picked('night',['src/feature-flags.js']);
  check(flags.includes('tools/test-feature-flags.mjs')&&flags.length<actual.length/4,'a change to the feature switches picks the suites that own it, not every suite: '+flags.length);
  const wideGame=selectPlan(actual,{tier:'night',affected:wideSuitesForChanges(actual,['src/game.js'])}),nightGame=await picked('night',['src/game.js']);
  check(nightGame.length<=wideGame.length,'a shared game file picks no more suites on the night tier than the wide pick holds');
}
// QA-NIGHT-CARRY-FAILURES: the night names the suites that failed the night before with --also, so that they run again.
same(parseArguments(['--tier','night','--since','abc123','--also','tools/test-a.mjs','--also=tools/test-b.mjs']).also,
  ['tools/test-a.mjs','tools/test-b.mjs'],'--also is repeated, in both spellings');
for(const args of [['--also','tools/test-a.mjs'],['--tier','full','--also','tools/test-a.mjs'],
  ['--tier','night','--since','abc','--also'],['--tier','night','--since','abc','--also','--list']]){
  assert.throws(()=>parseArguments(args),/requires/,'--also needs a suite and a lane or night pick');checks++;
}
{
  const named='tools/test-full-check.mjs',long='tools/test-run-gas-medium.mjs';
  const night=selectPlan(actual,{tier:'night',affected:[],also:[named]}).map(task=>task.suite);
  check(night.includes(named)&&LANE_GUARDS.every(suite=>night.includes(suite)),'--also adds a suite to the night pick and keeps the guards');
  same(night.filter(suite=>suite===named).length,1,'once');
  same(night,actual.filter(suite=>night.includes(suite)),'in its usual place');
  check(selectPlan(actual,{tier:'lane',affected:[],also:[long]}).some(task=>task.suite===long),'a long suite named with --also runs in a lane too');
  check(selectPlan(actual,{tier:'night',affected:[],filters:['core'],also:[named]}).some(task=>task.suite===named),'filters do not drop a named suite');
  const messages=[],errors=[];
  same(await main(['--tier','night','--since','HEAD','--also','tools/test-no-such-suite.mjs','--list'],
    {getChanges:()=>[],log:message=>messages.push(message),error:message=>errors.push(message)}),2,'a name no suite has stops the run');
  check(errors.some(line=>line.includes('--also names no suite: tools/test-no-such-suite.mjs')),'and says which name');
  messages.length=0;
  same(await main(['--tier','night','--since','HEAD','--also',named,'--list'],{getChanges:()=>[],log:message=>messages.push(message),error:()=>{}}),0);
  check(messages.includes(named),'the listed night plan holds the named suite');
}
// QA-CHECKS-BY-CARD: explanations identify a changed file and survive JSON output.
{
  const suite='tools/test-old-smoke.mjs',file='tools/fixtures/everburn-parts.mjs';
  const args=['--tier','lane','--list'];
  const dependencies={discover:()=>[CORE_SUITE,suite],getChanges:()=>[file],
    affected:(suites,paths)=>paths.includes(file)?suites.filter(name=>name===suite):[],
    log:()=>{},error:()=>{}};
  const messages=[];
  same(await main(args,{...dependencies,log:message=>messages.push(message)}),0,'deferred list succeeds');
  check(messages.includes(`Left to the night: ${suite} (picked by ${file})`),'plan names the file that picked a deferred suite');
  const json=[];
  await main([...args,'--json'],{...dependencies,log:message=>json.push(message)});
  same(JSON.parse(json[0]).leftToTheNight,[{suite,pickedBy:file}],'JSON plan includes deferred suite and reason');
  const run=[];
  await main(['--tier','lane','--json'],{...dependencies,log:message=>run.push(message),
    run:async()=>({exitCode:0,passed:1,failures:[],notRun:0,durationMs:0})});
  same(JSON.parse(run[0]).leftToTheNight,[{suite,pickedBy:file}],'JSON run includes deferred suite and reason');
}
// Missing presentation readers must not claim an unrelated asset selected a suite.
{
  const suite='tools/test-old-smoke.mjs',asset='public/assets/textures/pine-bough.png',file='tools/fixtures/everburn-parts.mjs';
  const messages=[];
  const plan=async paths=>{messages.length=0;return main(['--tier','lane','--list'],{
    discover:()=>[CORE_SUITE,suite],getChanges:()=>paths,log:message=>messages.push(message),error:()=>{}});};
  same(await plan([asset,file]),0,'mixed presentation plan succeeds');
  check(messages.includes(`Left to the night: ${suite} (picked by ${file})`),'real reader wins over missing presentation reader fallback');
  same(await plan([asset]),0,'presentation fallback plan succeeds');
  check(messages.includes(`Left to the night: ${suite} (picked by the change as a whole)`),'fallback alone names the change as a whole');
}
// The real dependency graph defers the gas run's long drive for the gas run's file. It was src/world/jobs/everburn.js until
// 18 November 2026, when the gas run's Medium check lost its case for the old job 4 and with it that import.
{
  const file='src/world/jobs/gas-run.js', deferred=['tools/test-run-gas-medium.mjs'];
  const impacted=suitesForChanges(actual,[file]);
  check(deferred.every(suite=>impacted.includes(suite)),'the gas run alone picks the long drive');
  check(deferred.every(suite=>!selectPlan(actual,{tier:'lane',affected:impacted}).some(task=>task.suite===suite)),
    'the gas run in a lane defers the long drive');
  const messages=[];
  same(await main(['--list','--tier','lane','--changed'],{getChanges:()=>[file],log:message=>messages.push(message)}),0,
    'Gas run lane plan succeeds');
  check(deferred.every(suite=>messages.includes(`Left to the night: ${suite} (picked by ${file})`)),
    'Gas run lane names the deferred drive and its cause');
}
// Instructor sampling uses the existing per-suite arguments, only in lane plans.
{
  const suite=INSTRUCTOR_SUITE;
  const task=args=>({suite,label:suite,args});
  for(const options of [{tier:'lane',affected:[suite]},{changed:true,affected:[suite]}])
    same(selectPlan([suite],options),[task(['--sample'])],
      'lane and changed-only plans sample instructor cars');
  // Shards together cover every car: each shard takes the runs whose index modulo the count is its own.
  const shards=Array.from({length:INSTRUCTOR_SHARDS},(_,index)=>({suite,
    label:suite+' ['+(index+1)+'/'+INSTRUCTOR_SHARDS+']',args:['--shard='+(index+1)+'/'+INSTRUCTOR_SHARDS]}));
  for(const options of [{},{tier:'full'},{filters:['lesson-instructor-any-car']}])
    same(selectPlan([suite],options),shards,
      'full, default and focused plans retain every instructor car across all shards');
}
// Titan delegates only a duplicate child that this final plan really owns.
{
  const titan='tools/test-titan-climb.mjs',replay='tools/test-replays.mjs',other='tools/test-speed-format.mjs';
  const task=(suite,args=[])=>({suite,label:suite,args});
  const expected=[task(titan,['--replays-in-plan']),task(replay),task(other)];
  for(const options of [{},{tier:'full'},{tier:'lane',affected:[titan,other]},
    {changed:true,affected:[titan,other]}])
    same(selectPlan([titan,replay,other],options),expected,
      'only Titan delegates when the same final default/full/lane plan runs the real replay guard');
  same(selectPlan([titan]),[task(titan)],'standalone Titan keeps its original nested replay');
  same(selectPlan([titan,replay,other],{filters:['titan-climb']}),[task(titan)],
    'filtering replay out restores the full standalone Titan contract');
  same(selectPlan([titan,replay,other],{tier:'lane',affected:[titan,other],filters:['titan-climb','speed-format']}),
    [task(titan),task(other)],'the delegation decision happens after lane and final filters');
  same(selectPlan([titan,replay],{filters:['replays']}),[task(replay)],
    'a replay-only filter runs the exact replay task without Titan or extra arguments');
  same(selectPlan([titan,replay],{filters:['titan','replays','titan','replay']}),expected.slice(0,2),
    'overlapping filters preserve one replay and one Titan argument');
  same(selectPlan(['tools/test-titan-climb-copy.mjs',replay]),
    [task('tools/test-titan-climb-copy.mjs'),task(replay)],'only the exact Titan suite receives delegation');
  same(selectPlan([titan,'tools/test-combat-replays.mjs']),
    [task(titan),task('tools/test-combat-replays.mjs')],'a different replay guard cannot replace the ordinary replay suite');
}

// New runner choices keep the complete inventory but set clear gate boundaries.
{
  const full=selectPlan(actual,{tier:'full'});
  same(full.filter(task=>task.suite===CAMPAIGN_SUITE).length,CAMPAIGN_SHARDS,'full tier assigns all campaign shards');
  same(full.filter(task=>task.suite===INSTRUCTOR_SUITE).length,INSTRUCTOR_SHARDS,'full tier assigns all instructor shards');
  same(full.length,actual.length-2+CAMPAIGN_SHARDS+INSTRUCTOR_SHARDS,
    'full tier preserves every suite and expands only campaigns and instructor cars');
  const lane=selectPlan(actual,{tier:'lane',affected:['tools/test-speed-format.mjs']});
  check(lane.some(task=>task.suite===CORE_SUITE)&&lane.some(task=>task.suite==='tools/test-speed-format.mjs'),'lane tier includes smoke and affected tests');
  check(LANE_GUARDS.every(guard=>lane.some(task=>task.suite===guard)),'every lane runs the replay and world-signature guards');
  check(!lane.some(task=>task.suite===CAMPAIGN_SUITE),'unchanged campaigns do not slow a lane gate');
  same(selectPlan(actual,{tier:'full',filters:['campaigns']}).map(task=>task.args[0]),
    Array.from({length:CAMPAIGN_SHARDS},(_,index)=>'--shard='+(index+1)+'/'+CAMPAIGN_SHARDS),
    'campaign shard arguments are complete and deterministic');
}
{
  const dependencies=localDependencies('tools/test-course-eligibility.mjs');
  check(dependencies.has('src/screen-menu.js'),'UI test maps to the production menu module it imports');
  check(suitesForChanges(actual,['src/screen-menu.js']).includes('tools/test-course-eligibility.mjs'),
    'changed selection follows local source references');
  check(suitesForChanges(actual,['tools/test-test-runner.mjs']).includes('tools/test-test-runner.mjs'),
    'changed test files select themselves');
  // FACTORY rule 11: an unmapped game file is named for the night run instead of selecting everything.
  const computedRead=suitesForChanges(actual,['tools/unmapped-source-reader.js','src/screen-menu.js']);
  check(computedRead.length<actual.length&&computedRead.includes('tools/test-course-eligibility.mjs'),
    'an unmapped source no longer widens a lane, and importers of the mapped source still run');
  // QA-TEST-AUDIT: shared files and hubs do not pull in every suite that builds a game.
  const shared=suitesForChanges(actual,['src/game.js']);
  check(shared.length<40&&!shared.includes('tools/test-race-field.mjs')&&!shared.unmapped.includes('src/game.js'),
    'a shared file selects only its owners and text readers; the smoke set and guards drive it');
  const sharedPlan=selectPlan(actual,{tier:'lane',affected:shared});
  check(LANE_GUARDS.every(guard=>sharedPlan.some(task=>task.suite===guard))&&sharedPlan.some(task=>task.suite===CORE_SUITE),
    'a shared-file lane still runs the replay guards and the core suite');
  // One walk of the inventory serves every shared-file check below.
  const sharedCache={dependencyCache:new Map(),graphCache:new Map()};
  check(Object.entries(SHARED_FILES).every(([path,owners])=>owners.every(owner=>suitesForChanges(actual,[path],sharedCache).includes(owner))),
    'a shared file selects the suites that own it');
  // QA-WIDE-FILES (Director's ruling, 19 November 2026): course tables and small helpers select
  // their owners, not the hundreds of suites that reach them through config.js or a combat helper.
  const narrowed=['src/circuits/index.js','src/freestyle-course.js','src/bowl/bowl-course.js','src/expansion-courses.js',
    'src/circuit-manifests.js','src/summit-attack.js','src/wasteland-access.js','src/wasteland-tuning.js','src/arsenal/targeting.js'];
  for(const path of narrowed){
    const picked=suitesForChanges(actual,[path],sharedCache);
    check(SHARED_FILES[path]?.length>=2&&SHARED_FILES[path].every(owner=>actual.includes(owner))&&picked.length<60,
      `${path} selects its existing owners and text readers, not every suite that reaches it`);
  }
  // The ruling leaves the save and money rules, the seeded generator, the road class and the firing rules as ordinary
  // files: a change to one still selects a suite that imports it without owning it.
  const ordinary={'src/progression.js':'tools/test-heli-save.mjs','src/rng.js':'tools/test-tunnels.mjs',
    'src/course.js':'tools/test-circuits.mjs','src/combat-weapons.js':'tools/test-raiders.mjs','src/drivers.js':'tools/test-career-budget.mjs'};
  for(const [path,importer] of Object.entries(ordinary))
    check(!Object.hasOwn(SHARED_FILES,path)&&suitesForChanges(actual,[path],sharedCache).includes(importer),
      `${path} stays an ordinary file whose importers run in a lane`);
  const lesson=suitesForChanges(actual,['src/lessons/drive-lessons.js']);
  check(lesson.includes('tools/test-drive-lessons.mjs')&&lesson.length<40,
    'a feature module selects its own suites, not every suite that reaches it through game.js');
  check(localDependencies('tools/test-qa-storage.mjs').has('tools/menu-check.js'),
    'the finite existing computed bootstrap reader is an explicit dependency');
  const pine=suitesForChanges(actual,['public/assets/textures/pine-bough.png']);
  check(pine.includes('tools/test-pine-material.mjs')&&pine.includes('tools/test-vegetation-cells.mjs'),
    'known pine bytes include their real direct and transitive rendering consumers');
  check(pine.length<actual.length&&!pine.includes(CAMPAIGN_SUITE)&&!pine.includes('tools/test-polyline-index.mjs'),
    'known texture changes do not select unrelated campaigns or pure spatial indexing solely for being public');
  const css=suitesForChanges(actual,['src/style.css']);
  check(css.includes('tools/test-driver-ui.mjs')&&css.includes('tools/test-build-update.mjs')&&
    css.includes('tools/test-course-access.mjs')&&css.includes('tools/test-jump-height-hud.mjs'),
    'known screen CSS retains every direct source-text CSS check');
  check(css.length<actual.length&&!css.includes(CAMPAIGN_SUITE),
    'known presentation CSS no longer triggers the blanket full fallback');
  const kits=suitesForChanges(actual,['public/assets/models/circuits/kits/pit-garage.glb']);
  check(['tools/test-p4-kits.mjs','tools/test-track-kits.mjs','tools/test-blender-output.mjs'].every(suite=>kits.includes(suite)),
    'computed runtime and manifest/directory kit readers remain in the affected set');
  check(kits.length<actual.length&&!kits.includes(CAMPAIGN_SUITE),
    'known kit GLB changes exclude unrelated campaigns');
  const manifest=suitesForChanges(actual,['public/assets/models/circuits/kits/manifest.json']);
  check(['tools/test-p4-kits.mjs','tools/test-circuit-harbour.mjs','tools/test-circuit-tremblant.mjs'].every(suite=>manifest.includes(suite)),
    'manifest changes retain all existing direct and computed manifest readers');
  same(suitesForChanges(actual,['src/style.css','public/assets/textures/pine-bough.png']),
    actual.filter(suite=>new Set([...css,...pine]).has(suite)),
    'mixed known changes select the ordered union without losing a consumer');
  for(const unknown of ['public/assets/textures/unmapped.png','src/new-presentation.css','public/assets/models/circuits/kits/unmapped.png']){
    const mixed=suitesForChanges(actual,['public/assets/textures/pine-bough.png',unknown]);
    check(mixed.length<actual.length&&pine.every(suite=>mixed.includes(suite)),
      'an unnamed asset or CSS path keeps the known consumers and does not select every suite: '+unknown);
  }
  const launcher=suitesForChanges(actual,['start-game.bat']);
  check(launcher.length>0||launcher.unmapped.includes('start-game.bat'),'a root file is selected by its readers or reported by name');
  const chain=suitesForChanges(actual,['tools/menu-check.html']);
  check(chain.includes('tools/test-audio-crash-peak.mjs'),'a path in the middle of a + chain is still read');
  check(suitesForChanges(actual,['public/assets/models/circuits/kits/nested/unknown.glb']).includes('tools/test-blender-output.mjs'),
    'a new file under a read directory selects the readers of that directory');
  for(const config of ['tools/run-tests.mjs','package-lock.json','pnpm-lock.yaml','vite.config.js','tools/vite-qa.config.js'])
    same(suitesForChanges(actual,[config]),actual,'runner/dependency/build config edits retain full selection: '+config);
  check(suitesForChanges(actual,['src/config.js']).length<actual.length,
    'src/config.js is game data and follows its importers, not the build-config rule');
  const audio=suitesForChanges(actual,['public/assets/audio/arsenal-wave1/new.ogg']);
  check(audio.includes('tools/test-arsenal-wave1-audio.mjs')&&!audio.includes('tools/test-polyline-index.mjs'),
    'a concatenated asset URL head selects its reader and leaves pure suites out');
  // Existing dependency-injection options model add/delete and incomplete reads without filesystem edits.
  const virtualRoot=join(PROJECT_ROOT,'runner dependency fixture'),
    virtualSuites=['tools/test-reader.mjs','tools/test-pine-material.mjs','tools/test-unrelated.mjs'];
  const virtualSources=new Map([
    ['tools/test-reader.mjs',"import '../src/vegetation.js';"],
    ['tools/test-pine-material.mjs',"new URL('../public/assets/textures/pine-bough.png',import.meta.url);"],
    ['tools/test-unrelated.mjs',''],['src/vegetation.js',"import './tree-leaf.js';"],['src/tree-leaf.js','']
  ]);
  const nameOf=path=>relative(virtualRoot,path).split(sep).join('/');
  const graphOptions={projectRoot:virtualRoot,hasFile:path=>virtualSources.has(nameOf(path)),
    readSource:path=>{const name=nameOf(path);if(!virtualSources.has(name))throw Error('missing '+name);return virtualSources.get(name);}};
  const knownPath='public/assets/textures/pine-bough.png',expected=virtualSuites.slice(0,2);
  virtualSources.set(knownPath,'binary bytes');
  same(suitesForChanges(virtualSuites,[knownPath],graphOptions),expected,'known added asset includes all proven consumers');
  virtualSources.delete(knownPath);
  same(suitesForChanges(virtualSuites,[knownPath],graphOptions),expected,'known deleted asset keeps literal and computed readers');
  same(suitesForChanges(virtualSuites,['src/tree-leaf.js'],graphOptions),[virtualSuites[0]],
    'source dependency selection follows the complete transitive chain');
  const possibleSuites=[...virtualSuites,'tools/test-computed.mjs','tools/test-filesystem.mjs'];
  virtualSources.set('tools/test-computed.mjs','const file=globalThis.modulePath; await import(file);');
  virtualSources.set('tools/test-filesystem.mjs',"import {readFile} from 'node:fs/promises'; const path=globalThis.assetPath; await readFile(path);");
  same(suitesForChanges(possibleSuites,[knownPath],graphOptions),[...expected,...possibleSuites.slice(3)],
    'audited assets include arbitrary computed-import and filesystem consumers without guessing targets');
  same(suitesForChanges(possibleSuites,['public/assets/unknown.bin'],graphOptions),possibleSuites.slice(3),
    'readers that name no bounded path still run for any game change; others wait for the night run');
  same(suitesForChanges(possibleSuites,['src/tree-leaf.js'],graphOptions),[virtualSuites[0],...possibleSuites.slice(3)],
    'mapped source includes static and every possible fs/computed consumer but omits unrelated pure suites');
  same(suitesForChanges(possibleSuites,['src/unmapped-source.js'],graphOptions),possibleSuites.slice(3),
    'unknown source selects only unbounded readers');
  same(suitesForChanges(virtualSuites,['src/unmapped-source.js'],graphOptions).unmapped,['src/unmapped-source.js'],
    'a game file no selected suite reaches is reported by name for the night run');
  same(suitesForChanges(virtualSuites,['index.html'],graphOptions).unmapped,['index.html'],'an unread root file is reported by name');
  // Named paths and distance from the suite (FACTORY rule 11).
  const pathSuites=['tools/test-head.mjs','tools/test-join.mjs','tools/test-declared.mjs','tools/test-runtime.mjs','tools/test-deep.mjs'];
  virtualSources.set('tools/test-head.mjs',"import {readFileSync} from 'node:fs'; readFileSync(new URL('../public/assets/audio/'+name,import.meta.url));");
  virtualSources.set('tools/test-join.mjs',"import {join} from 'node:path'; import {readdirSync} from 'node:fs'; readdirSync(join(root,'public','models'));");
  virtualSources.set('tools/test-declared.mjs',['// test-reads: docs/board/',"import {readFileSync} from 'node:fs'; readFileSync(globalThis.where);"].join('\n'));
  virtualSources.set('tools/test-runtime.mjs',"import '../src/bank.js';");
  virtualSources.set('src/bank.js',"export const url='assets/sfx/'+name;");
  virtualSources.set('tools/test-deep.mjs',"import '../src/a.js';");
  virtualSources.set('src/a.js',"import './b.js';");virtualSources.set('src/b.js',"import './c.js';");virtualSources.set('src/c.js','');
  same(suitesForChanges(pathSuites,['public/assets/audio/boom.ogg'],graphOptions),['tools/test-head.mjs'],'a URL head names a prefix');
  same(suitesForChanges(pathSuites,['public/models/car.glb'],graphOptions),['tools/test-join.mjs'],'join(root, literals) names a directory');
  same(suitesForChanges(pathSuites,['docs/board/board.yaml'],graphOptions),['tools/test-declared.mjs'],'a test-reads line declares a computed read');
  same(suitesForChanges(pathSuites,['public/assets/sfx/hit.ogg'],graphOptions),['tools/test-runtime.mjs'],'a runtime assets/ string maps into public/');
  same(suitesForChanges(pathSuites,['src/b.js'],graphOptions),['tools/test-deep.mjs'],'a file two steps away is in reach');
  same([...suitesForChanges(pathSuites,['src/c.js'],graphOptions)],[],'a file three steps away waits for the night run');
  same([...suitesForChanges(pathSuites,['src/b.js'],{...graphOptions,hubImports:1})],[],'a hub passes no change through it');
  same(suitesForChanges(pathSuites,['src/a.js'],{...graphOptions,hubImports:1}),['tools/test-deep.mjs'],'a hub that changes selects its importers');
  same(suitesForChanges(pathSuites,['src/c.js'],{...graphOptions,reach:3}),['tools/test-deep.mjs'],'reach is adjustable');
  // QA-NIGHT-SIZED: the partial night's wide pick has no reach or hub limit and never drops a lane pick.
  same(wideSuitesForChanges(pathSuites,['src/c.js'],graphOptions),['tools/test-deep.mjs'],'the wide pick reaches a file three steps away');
  same(suitesForChanges(pathSuites,['src/c.js'],graphOptions).length,0,'the lane pick still waits for the night for the same file');
  for(const files of [['src/a.js'],['src/b.js'],['src/c.js'],['public/assets/audio/boom.ogg'],['docs/board/board.yaml'],['src/bank.js','src/c.js'],['src/nobody-reads-this.js']]){
    const lane=suitesForChanges(pathSuites,files,graphOptions),wide=wideSuitesForChanges(pathSuites,files,graphOptions);
    check(lane.every(suite=>wide.includes(suite)),'the wide pick is a superset of the lane pick for '+files.join(', '));
  }
  same(wideSuitesForChanges(virtualSuites,['src/unmapped-source.js'],graphOptions).unmapped,['src/unmapped-source.js'],'the wide pick names a file no suite reaches');
  same(wideSuitesForChanges(possibleSuites,['public/assets/unknown.bin'],graphOptions),possibleSuites.slice(3),
    'the wide pick keeps the unbounded readers the lane pick runs');
  same(wideSuitesForChanges(virtualSuites,['package.json'],graphOptions),virtualSuites,'a runner or dependency change still selects every suite in the wide pick');
  same(wideSuitesForChanges(pathSuites,[],graphOptions),[],'no changed file picks nothing');
  {
    // A shared file counts as reached when a suite imports it, and a hub passes the change on through it.
    const shared=new Map([['tools/test-shared.mjs',"import '../src/game.js';"],['tools/test-hub.mjs',"import '../src/hub.js';"],
      ['src/game.js',''],['src/hub.js',"import './h1.js';import './h2.js';"],['src/h1.js',''],['src/h2.js','']]);
    const options={projectRoot:virtualRoot,hasFile:path=>shared.has(nameOf(path)),readSource:path=>shared.get(nameOf(path))};
    const names=['tools/test-shared.mjs','tools/test-hub.mjs'];
    same(suitesForChanges(names,['src/game.js'],options).length,0,'a lane never picks a suite for importing a shared file');
    same(wideSuitesForChanges(names,['src/game.js'],options),['tools/test-shared.mjs'],'the wide pick runs the importers of a shared file');
    same(suitesForChanges(names,['src/h1.js'],{...options,hubImports:2}).length,0,'a lane stops at a hub');
    same(wideSuitesForChanges(names,['src/h1.js'],options),['tools/test-hub.mjs'],'the wide pick follows a hub');
  }


  const brokenOptions={...graphOptions,readSource:path=>{if(nameOf(path)==='src/vegetation.js')throw Error('unreadable');return graphOptions.readSource(path);}};
  same(suitesForChanges(virtualSuites,[knownPath],brokenOptions),virtualSuites,'an incomplete audited reader graph falls back full');
  virtualSources.delete('src/vegetation.js');
  same(suitesForChanges(virtualSuites,[knownPath],graphOptions),virtualSuites,'missing audited reader/import coverage falls back full');
  same(suitesForChanges(actual,['docs/OPERATIONS.md']),['tools/test-build-status.mjs','tools/test-preview-launcher.mjs','tools/test-repo-hygiene-rules.mjs','tools/test-test-runner.mjs'],
    'documentation edits select only the suites that name that document');
  const unnamedDoc=suitesForChanges(actual,[['docs','NOWHERE.md'].join('/')]);
  check(unnamedDoc.length<=5&&!unnamedDoc.includes('tools/test-preview-launcher.mjs'),
    'an unnamed document selects only the few suites that read the whole docs folder');
  same(suitesForChanges(actual,['package.json']),actual,'dependency metadata changes conservatively select every suite');
  const calls=[];
  const git=(executable,args)=>{
    calls.push([executable,...args]);
    if(args[0]==='merge-base')return {status:0,stdout:'base123\n'};
    if(args[0]==='diff')return {status:0,stdout:'src/game.js\0tools/test-test-runner.mjs\0'};
    return {status:0,stdout:'tools/test-new.mjs\0src/game.js\0'};
  };
  same(changedFiles({git}),['src/game.js','tools/test-test-runner.mjs','tools/test-new.mjs'],
    'changed mode includes branch, working-tree and untracked paths without duplicates');
  check(calls[1].includes('base123')&&calls[1].includes('--no-renames'),'changed mode compares with integration merge base without rename detection');
  same(changedFiles({git,since:'HEAD'}),['src/game.js','tools/test-test-runner.mjs','tools/test-new.mjs'],'since includes tracked and untracked changes');
  check(calls[4].includes('--no-renames'),'since compares without rename detection');
  assert.throws(()=>changedFiles({since:'missing',git:()=>({status:1,stdout:''})}),/Cannot find commit: missing/);checks++;
  const failedCalls=[];
  assert.throws(()=>changedFiles({git:(executable,args)=>{
    failedCalls.push([executable,...args]);
    return {status:128,stderr:'fatal: no merge base'};
  }}),/cannot find merge base with integration\/wasteland: fatal: no merge base/,
  'a missing integration merge base fails clearly instead of comparing only with HEAD');checks++;
  same(failedCalls.length,1,'missing merge base never proceeds to a misleading HEAD diff');
}
{
  const tasks=['one','two','three'].map(name=>({suite:'tools/test-'+name+'.mjs',label:name,args:[]}));
  let active=0,peak=0,launched=0;
  const child=(executable,args,options)=>{
    check(options.shell===false&&options.stdio[1]==='pipe','parallel children use shell-free captured output');
    const index=launched++,handle=new EventEmitter();
    handle.stdout=new EventEmitter();handle.stderr=new EventEmitter();
    active++;peak=Math.max(active,peak);
    queueMicrotask(()=>{
      handle.stdout.emit('data',Buffer.from('output '+index+'\n'));
      active--;handle.emit('close',index===0?3:0,null);
    });
    return handle;
  };
  const first=await runSuitesConcurrent(tasks,{jobs:2,spawnChild:child,now:()=>0});
  same([launched,peak,first.exitCode,first.notRun],[2,2,3,1],
    'parallel fail-fast stops scheduling after a failure while in-flight work finishes');
  same(first.results[0].stdout,'output 0\n','parallel execution captures child output for JSON and review');
  active=0;peak=0;launched=0;
  const all=await runSuitesConcurrent(tasks,{jobs:2,keepGoing:true,spawnChild:child,now:()=>0});
  same([launched,peak,all.failures,all.notRun],[3,2,['one'],0],
    'keep-going runs every suite and retains a failure summary');
}
// The scheduled replay's real child result remains authoritative even when
// Titan's duplicate child is delegated. Reuse the existing captured fake child.
for(const replayFailure of [{code:7,signal:null},{code:null,signal:'SIGTERM'}]) {
  const titan='tools/test-titan-climb.mjs',replay='tools/test-replays.mjs',other='tools/test-speed-format.mjs';
  const plan=selectPlan([titan,replay,other]),calls=[];
  const child=(executable,args,options)=>{
    calls.push({executable,args,options});
    const handle=new EventEmitter();handle.stdout=new EventEmitter();handle.stderr=new EventEmitter();
    const isReplay=args[0]===join(PROJECT_ROOT,replay);
    queueMicrotask(()=>handle.emit('close',isReplay?replayFailure.code:0,isReplay?replayFailure.signal:null));
    return handle;
  };
  const result=await runSuitesConcurrent(plan,{jobs:1,keepGoing:true,spawnChild:child,now:()=>0});
  same(calls.map(row=>row.args),[[join(PROJECT_ROOT,titan),'--replays-in-plan'],[join(PROJECT_ROOT,replay)],[join(PROJECT_ROOT,other)]],
    'actual dispatch passes only Titan the explicit argument and launches the original replay command');
  same([result.exitCode,result.passed,result.failures,result.notRun],
    [replayFailure.code??1,2,[replay],0],'replay nonzero or signal cannot be hidden by passing delegated Titan');
  same(result.results[1].signal,replayFailure.signal,'the scheduled replay retains its actual termination cause');
}
{
  const titan='tools/test-titan-climb.mjs',replay='tools/test-replays.mjs',other='tools/test-speed-format.mjs';
  const plan=selectPlan([titan,other,replay]),calls=[];
  const child=(executable,args)=>{
    calls.push(args);const handle=new EventEmitter();
    queueMicrotask(()=>handle.emit('close',args[0]===join(PROJECT_ROOT,other)?4:0,null));
    return handle;
  };
  const result=await runSuitesConcurrent(plan,{jobs:1,spawnChild:child,now:()=>0});
  same(calls,[[join(PROJECT_ROOT,titan),'--replays-in-plan'],[join(PROJECT_ROOT,other)]],
    'fail-fast does not launch a later scheduled replay after another real failure');
  same([result.exitCode,result.passed,result.failures,result.notRun],[4,1,[other],1],
    'unrun delegated replay coverage stays explicitly incomplete in a failed aggregate');
  check(!result.results.some(row=>row.suite===replay),'unrun replay is never reported as a passed fingerprint assertion');
}

{
  const audio='tools/test-audio-crash-peak.mjs';
  const ordinary=side=>Array.from({length:8},(_,index)=>'tools/test-'+side+'-'+index+'.mjs');
  const before=ordinary('before'),after=ordinary('after'),suites=[...before,audio,...after];
  const tasks=suites.map(suite=>({suite,label:suite,args:[]})),active=new Set(),starts=[];
  const child=()=>{
    const suite=suites[starts.length],handle=new EventEmitter();
    active.add(suite);starts.push({suite,active:[...active]});
    setImmediate(()=>{active.delete(suite);handle.emit('close',0,null);});
    return handle;
  };
  const result=await runSuitesConcurrent(tasks,{jobs:8,keepGoing:true,spawnChild:child,now:()=>0});
  same({
    beforePeak:Math.max(...starts.filter(row=>before.includes(row.suite)).map(row=>row.active.length)),
    audioCompanions:starts.find(row=>row.suite===audio).active.filter(suite=>suite!==audio),
    laterOverlapsAudio:starts.some(row=>after.includes(row.suite)&&row.active.includes(audio)),
    afterPeak:Math.max(...starts.filter(row=>after.includes(row.suite)).map(row=>row.active.length))
  },{beforePeak:8,audioCompanions:[],laterOverlapsAudio:false,afterPeak:8},
    'native audio crash-peak capture drains preceding suites and blocks later suites while ordinary work keeps eight concurrent jobs');
  same([result.exitCode,result.passed,result.notRun,result.results.map(row=>row.suite)],
    [0,suites.length,0,suites],'exclusive capture preserves every suite result and the original plan order');
}
{
  const listed=spawnSync(process.execPath,[runner,'--tier','full','--list','--json'],
    {cwd:PROJECT_ROOT,encoding:'utf8',shell:false,windowsHide:true});
  same(listed.status,0,'JSON plan CLI succeeds');
  const plan=JSON.parse(listed.stdout);
  check(plan.kind==='plan'&&plan.suites.length===actual.length-2+CAMPAIGN_SHARDS+INSTRUCTOR_SHARDS&&
    [[CAMPAIGN_SUITE,CAMPAIGN_SHARDS],[INSTRUCTOR_SUITE,INSTRUCTOR_SHARDS]].every(([suite,count])=>
      Array.from({length:count},(_,index)=>suite+' ['+(index+1)+'/'+count+']').every(label=>plan.suites.includes(label))),
    'JSON plan lists the full suite set, both sharded suites included, without human log text');
  const focused=spawnSync(process.execPath,[runner,'--filter','speed-format','--json','--no-turn'],
    {cwd:PROJECT_ROOT,encoding:'utf8',shell:false,windowsHide:true});
  same(focused.status,0,'JSON focused execution succeeds');
  const result=JSON.parse(focused.stdout);
  check(result.kind==='result'&&result.results.length===1&&result.results[0].stdout.includes('Metric speed presentation'),
    'JSON execution keeps captured test evidence in one parseable object');
}console.log(`Test runner: ${checks} order, discovery, filtering, safe process, environment, fail-fast, duration and read-only CLI checks passed (${actual.length} suites discovered).`);
