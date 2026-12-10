import { assertNightFrameContext, summarizeNightFrames, reuseNightFrames, runNightFrames, prepareNightPlayer } from './scenarios/frame-pacing.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseNightArguments, classifyNight, nightPlan, validateFramePacket, validateTremblantFramePacket, runChild, runNight, heavyProcesses, createCheckCopy, removeCheckCopy, chooseNightSize, nightSizeLine, realFrameScope, realReach, browserStageNames, NIGHT_FREE_BYTES, NIGHT_BUDGET_MS, USUAL_NIGHT_BUDGET_MS, timeLimitLines, nightFailures, carriedFailureLines } from './full-check.mjs';
import { FRAME_STAGE_SCENARIOS, parseSuiteArguments } from './run-browser-scenarios.mjs';
const FRAME_NAMES=['frame-pacing','tremblant-snow','tremblant-views',...FRAME_STAGE_SCENARIOS];
import { nightIsFullTierPass, latestNight } from './build-status.mjs';
import { fileURLToPath } from 'node:url';

const STARTED = '2026-10-12T20:00:00Z', STOP_AT = new Date(Date.parse(STARTED) + 5.25 * 3600 * 1000).toISOString();
// QA-NIGHT-LEAN: a usual night starts no browser scene after an hour and a half.
const USUAL_STOP_AT = new Date(Date.parse(STARTED) + 1.5 * 3600 * 1000).toISOString();
const date = '2026-10-12', head = 'a'.repeat(40), previous = 'b'.repeat(40), merge = 'c'.repeat(40);
const root = 'C:/qa/the-duel-remake';
const report = quality => ({quality, course:'harbour-lights', cars:8, night:true,
  appRunning:true,rearView:'ready',countdownBefore:0,countdownAfter:2,frames:120, p95:18.5, worldBuildMs:999, constructionMs:999, headed:true, visible:true, memoryOnlySaves:true});
const frames = () => ({schema:1, mode:'night-simple', reports:[report('High'),report('Performance')]});
const full = () => ({schema:1,kind:'result',tier:'full',jobs:4,exitCode:0,passed:2,
  failures:[],notRun:0,total:2,results:[{label:'a',passed:true,exitCode:0},{label:'b',passed:true,exitCode:0}]});
const browser = () => ({schema:1,count:1,passed:1,failed:0,rows:[{name:'smoke-extra',passed:true}]});
function fixture({fail, missing, busy=false, change=false, copyChange=false, lastGreen=true, fullFailures=[],reportMutation=false,reportPatch={},otherMutation=false,partialFull=false,framePatch={},frameText,frameSuiteFail=false,stageScenarioFail=null,timingPatch={},timingMissing=false,timingText,browserPatch={},changed=['src/game.js'],planOptions={},fullResults=null}={}) {
  const files = new Map(), committedFiles = new Map(), calls = [], logs = [], metadata = [], copies = [], messages = [];
  const copyRoot=root+'-copy/source',reportName='docs/board/checks/full-tier.json';
  const sourceReport='original copied report\n';
  files.set(copyRoot+'/'+reportName,sourceReport);
  files.set(root+'/docs/board/checks/standing-failures.json','[]\n');
  let active=0, maximum=0, heads=0, invocations=0;
  let plan = nightPlan({date,root});
  if(lastGreen)files.set(`${root}/docs/board/checks/night-2026-10-11.json`,
    JSON.stringify({schema:1,status:'passed',source:previous,date:'2026-10-11'}));
  const deps = {root, print:message=>messages.push(message), now:()=>new Date(STARTED),
    git:async (args,cwd=root)=>{
      if(cwd===copyRoot) {
        if(args[0]==='status')return [files.get(copyRoot+'/'+reportName)!==sourceReport?' M '+reportName:'',
          files.has(copyRoot+'/src/game.js')?' M src/game.js':''].filter(Boolean).join('\n');
        if(args[0]==='show'&&args[1]===head+':'+reportName)return sourceReport;
        if(args[0]==='branch')return '';
        return copyChange&&calls.length>0?'e'.repeat(40):head;
      }
      if(args[0]==='branch')return 'integration/wasteland';
      if(args[0]==='status') {
        if(args.includes('--')) {
          const name=args.at(-1),file=root+'/'+name;
          return files.get(file)===committedFiles.get(file)?'':(committedFiles.has(file)?' M ':'?? ')+name;
        }
        return '';
      }
      if(args[0]==='show') {const file=root+'/'+args[1].slice('HEAD:'.length);if(!committedFiles.has(file))throw Error('not in HEAD');return committedFiles.get(file);}
      if(args[0]==='rev-list')return merge+'\n';
      if(['add','commit','restore'].includes(args[0])) {
        metadata.push(args);
        if(args[0]==='commit')for(const name of args.slice(args.indexOf('--')+1))committedFiles.set(root+'/'+name,files.get(root+'/'+name));
        return '';
      }
      return change&&heads++>0?'d'.repeat(40):head;
    },
    freeBytes:async()=>64*2**30,
    createCopy:async source=>{copies.push(['create',source]);return {root:copyRoot,source};},
    removeCopy:async copy=>{
      if(files.get(copyRoot+'/'+reportName)!==sourceReport||files.has(copyRoot+'/src/game.js'))throw Error('Copy is changed; nonforced cleanup refused.');
      copies.push(['remove',copy.source]);
    },
    makeTemp:async prefix=>{const evidence=prefix+'fixture-'+(++invocations);plan=nightPlan({date,root:copyRoot,evidence:copyRoot+'/.evidence/'+date+'/FAC-03/'+evidence.split('/').at(-1),stopAt:planOptions.size==='partial'?USUAL_STOP_AT:STOP_AT,...planOptions});return evidence;},
    refreshStatus:async()=>{metadata.push(['build-status']);files.set(`${root}/docs/board/STATUS.md`,'mock refreshed status');},
    recycleText:async file=>{metadata.push(['recycle',file]);files.delete(file);},
    processes:async()=>busy?[{pid:99,command:'node tools/run-tests.mjs --tier lane'}]:[],
    scenarioNames:async()=>['smoke-extra'], scenarioSelection:async()=>[{name:'smoke-extra'}], listNightFiles:async()=>lastGreen?['night-2026-10-11.json']:[],
    // QA-NIGHT-SIZED: these older cases are full nights; the size is chosen from the changed files, and a shared game file makes it full.
    changedFiles:async()=>changed,
    readText:async path=>{if(!files.has(path))throw Error('ENOENT');return files.get(path);},
    writeText:async(path,text)=>files.set(path,text), mkdir:async()=>{},
    appendText:async(path,text)=>{logs.push([path,text]);files.set(path,(files.get(path)||'')+text);},
    spawnImpl:(exe,args,opts)=>{
      const stage=plan.find(row=>row.args.join('|')===args.join('|'));
      assert.ok(stage,'spawn receives the real installed command');
      assert.equal(opts.cwd,copyRoot,'every installed tool runs in the detached copy');
      assert.equal(opts.shell,false);assert.equal(opts.windowsHide,true);
      calls.push(stage.id);active++;maximum=Math.max(maximum,active);
      const child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();
      queueMicrotask(()=>{
        let text='';
        if(stage.id==='full') {
          const packet=full();
          if(stage.tier==='night')packet.tier='night';
          if(fullFailures.length)Object.assign(packet,{exitCode:1,passed:0,total:fullFailures.length,failures:fullFailures,
            results:fullFailures.map(label=>({label,passed:false,exitCode:1}))});
          // QA-NIGHT-CARRY-FAILURES: a suite run with some suites passing and some failing.
          if(fullResults)Object.assign(packet,{exitCode:fullResults.some(row=>!row.passed)?1:0,passed:fullResults.filter(row=>row.passed).length,
            total:fullResults.length,failures:fullResults.filter(row=>!row.passed).map(row=>row.label),
            results:fullResults.map(row=>({...row,exitCode:row.passed?0:1}))});
          if(partialFull)packet.notRun=1;
          if(reportMutation)files.set(copyRoot+'/'+reportName,JSON.stringify({schema:1,commit:head,
            time:'2026-10-12T20:00:00Z',tier:'full',passed:!fullFailures.length,dirty:false,
            startDirty:false,endDirty:false,endCommit:head,complete:true,total:packet.total,
            completed:packet.total,failures:packet.failures,...reportPatch})+'\n');
          if(otherMutation)files.set(copyRoot+'/src/game.js','unexpected game edit');
          text=JSON.stringify(packet)+'\n';
        }
        if(stage.id==='frames'&&missing!==stage.id){
          assert.match(messages.at(-1),/laptop panel off.*Second screen only/);
          const packet=frames();Object.assign(packet.reports[0],framePatch);
          files.set(stage.packet,frameText??JSON.stringify(packet));
          const measuredFailure=frameSuiteFail;
          const failedName=measuredFailure?FRAME_NAMES[0]:stageScenarioFail?.name;
          files.set(stage.suitePacket,JSON.stringify({schema:1,count:FRAME_NAMES.length,passed:FRAME_NAMES.length-(failedName?1:0),failed:failedName?1:0,timingMode:'timing-only',
            rows:FRAME_NAMES.map(name=>({name,passed:name!==failedName,...(name===failedName?{error:measuredFailure?'High: real eight-car night frames require delivered p95 <=18.5 ms, finite world build <1000 ms and finite full first-race load.':stageScenarioFail.error}:{})}))}));
          if(!timingMissing)for(const recipe of stage.timingPackets) {
            const labels=recipe.name==='tremblant-snow'?['8 cars on the grid']:['8 cars on the grid','8 cars on Timber Straight'];
            const reports=['High','Performance'].flatMap(quality=>labels.map(label=>({quality,label,course:recipe.name==='tremblant-snow'?'tremblant-snow':'tremblant-woods',cars:8,frames:120,
              p95:recipe.name==='tremblant-snow'?18.5:33.5,over33ms:12})));
            Object.assign(reports[0],timingPatch);
            files.set(recipe.packet,timingText??JSON.stringify({mode:'timing',reports,misses:0}));
          }
        }
        if(stage.id==='browser'&&missing!==stage.id)files.set(stage.packet,JSON.stringify({...browser(),...browserPatch}));
        if(stage.id==='combat')text=JSON.stringify({flags:[],policyRuns:51,baselineRaces:90,
          crossbowAim:{hitRate:.5},ownBombs:{maxSpeedLossPct:10}})+'\n';        child.stdout.end(text);child.stderr.end(fail===stage.id?'actual fixture error\n':'');
        active--;child.emit('close',fail===stage.id||stage.id==='full'&&(fullFailures.length||fullResults?.some(row=>!row.passed))?1:0,null);
      });
      return child;
    }};
  return {deps,files,committedFiles,calls,logs,metadata,copies,messages,maximum:()=>maximum};
}
// QA-NIGHT-TIME-LIMIT part 2: the night is the usual night (it tests what changed) unless it is full. The older cases below
// were written when a changed shared file made the night full; they now ask for the full night by hand, with --full, so that
// they keep testing every stage. `usual()` is the plain command, which is a usual night on a weekday.
const usual=()=>parseNightArguments(['--idle-awake','--no-push','--date',date]);
const opts=()=>({...usual(),full:true});

test('night command requires the operator context and keeps push disabled',()=>{
  assert.deepEqual(usual(),{idleAwake:true,noPush:true,date});
  for(const args of [[],['--idle-awake'],['--no-push'],['--idle-awake','--no-push','--push'],
    ['--idle-awake','--no-push','--date','2026-02-30'],['--idle-awake','--idle-awake','--no-push']])
    assert.throws(()=>parseNightArguments(args));
});
test('real plan runs every required stage serially with jobs at most four',()=>{
  const plan=nightPlan({root,date});
  assert.deepEqual(plan.map(row=>row.id),['full','frames','combat','browser']);
  assert.deepEqual(plan[0].args,['tools/run-tests.mjs','--tier','full','--jobs','4','--keep-going','--json']);
  assert.deepEqual(plan[2].args,['tools/combat-balance.mjs','--check']);
  assert.ok(plan[1].args.includes('--headed'));
  assert.equal(plan[1].env.DUEL_NIGHT_FRAMES,'1');
  assert.ok(plan.at(-1).args.includes('--all'));
  assert.equal(plan.some(row=>row.args.some(arg=>/push|compact-binaries/.test(arg))),false);
});
test('frame acceptance requires both real qualities and all original limits',()=>{
  assert.doesNotThrow(()=>validateFramePacket(frames()));
  for(const patch of [{p95:18.501},{worldBuildMs:1000},{frames:119},{cars:7},{headed:false},
    {visible:false},{appRunning:false},{rearView:'off'},{countdownAfter:0},{night:false},{memoryOnlySaves:false},{course:'azure'},
    {p95:NaN},{constructionMs:null},{constructionMs:undefined},{constructionMs:NaN},
    {constructionMs:Infinity},{constructionMs:-1},{constructionMs:'5000'},
    {worldBuildMs:null},{worldBuildMs:undefined},{worldBuildMs:NaN},{worldBuildMs:Infinity},
    {worldBuildMs:-1},{worldBuildMs:'999'}]){
    const packet=frames();Object.assign(packet.reports[0],patch);
    assert.throws(()=>validateFramePacket(packet));
  }
  assert.throws(()=>validateFramePacket({reports:[report('High')]}));
});
test('Kyle construction rule keeps the exact world limit and warns only above five seconds',()=>{
  for(const constructionMs of [0,1000,5000,5000.001,6500]){
    const packet=frames(),warnings=[];
    for(const row of packet.reports)Object.assign(row,{worldBuildMs:999.999,constructionMs});
    assert.equal(validateFramePacket(packet,{warn:message=>warnings.push(message)}),packet);
    assert.equal(warnings.length,constructionMs>5000?2:0);
    if(warnings.length){
      assert.match(warnings[0],/High: full first-race load .* exceeds 5000 ms.*warning only/);
      assert.match(warnings[1],/Performance: full first-race load .* exceeds 5000 ms.*warning only/);
    }
  }
  for(const quality of [0,1]){
    const packet=frames();packet.reports[quality].worldBuildMs=1000;
    assert.throws(()=>validateFramePacket(packet),/world build <1000/);
  }
});
test('full-check reports real construction metrics and warnings without failing a slow file load',async()=>{
  const f=fixture({framePatch:{worldBuildMs:610,constructionMs:5300}});
  const packet=await runNight(opts(),f.deps),stage=packet.stages.find(row=>row.id==='frames');
  assert.equal(packet.status,'passed',JSON.stringify(packet.failures));
  assert.equal(stage.passed,true);
  assert.deepEqual(stage.reports,[{quality:'High',p95:18.5,worldBuildMs:610,constructionMs:5300},
    {quality:'Performance',p95:18.5,worldBuildMs:999,constructionMs:999}]);
  assert.equal(stage.warnings.length,1);
  const morning=f.files.get(`${root}/docs/board/checks/night-${date}.md`);
  assert.match(morning,/High: p95 18.5 ms, world build 610 ms, full first-race load 5300 ms/);
  assert.match(morning,/WARNING High: full first-race load 5300 ms exceeds 5000 ms/);
  assert.match(f.messages[0],/laptop panel off.*Second screen only/);
  assert.ok(f.logs.some(([file,text])=>file.endsWith('/frames.log')&&/Second screen only/.test(text)));
});
test('simple frame scenario retains both actual loads and their warning-only verdict',async()=>{
  const packets=[];
  const packet=await runNightFrames({outputDir:root},{
    measure:async(_,quality)=>({...report(quality==='high'?'High':'Performance'),worldBuildMs:610,constructionMs:5300}),
    writeText:async(_,text)=>packets.push(JSON.parse(text))
  });
  assert.equal(packet.warnings.length,2);
  assert.deepEqual(packets[0],packet);
  assert.equal(packet.reports.length,2);
  assert.doesNotThrow(()=>validateFramePacket(packet));
});
test('failed frame verdicts retain actual metrics and slow-load warnings without passing',async()=>{
  for(const fail of [undefined,'frames']){
    const f=fixture({fail,framePatch:{p95:33.3,worldBuildMs:610,constructionMs:5300}});
    const packet=await runNight(opts(),f.deps),stage=packet.stages.find(row=>row.id==='frames');
    assert.equal(packet.status,'failed');assert.equal(stage.passed,false);
    assert.deepEqual(stage.reports,[{quality:'High',p95:33.3,worldBuildMs:610,constructionMs:5300},
      {quality:'Performance',p95:18.5,worldBuildMs:999,constructionMs:999}]);
    assert.equal(stage.warnings.length,1);
    assert.match(stage.reportError,/18.5/);
    assert.match(stage.error,fail?/actual fixture error/:/18.5/);
    assert.deepEqual(packet.failures.map(row=>row.name),['frames']);
    const morning=f.files.get(`${root}/docs/board/checks/night-${date}.md`);
    assert.match(morning,/FAIL frames:/);
    assert.match(morning,/High: p95 33.3 ms, world build 610 ms, full first-race load 5300 ms/);
    assert.match(morning,/WARNING High: full first-race load 5300 ms exceeds 5000 ms/);
  }
});
test('missing and malformed failed-frame packets preserve original child errors without invented metrics',async()=>{
  for(const settings of [{missing:'frames'},{frameText:'{'},{frameText:'null'},
    {framePatch:{p95:null,worldBuildMs:null,constructionMs:null}}]){
    const f=fixture({fail:'frames',...settings}),packet=await runNight(opts(),f.deps);
    const stage=packet.stages.find(row=>row.id==='frames');
    assert.equal(packet.status,'failed');assert.equal(stage.passed,false);
    assert.equal(stage.error,'actual fixture error');assert.equal(typeof stage.reportError,'string');
    assert.deepEqual(packet.failures.map(row=>row.name),['frames']);
    assert.equal((stage.reports||[]).some(row=>row.quality==='High'),false);
    assert.equal(stage.warnings.length,0);
  }
});
test('scenario preserves slow-load warnings even when High delivered frames fail',async()=>{
  const packets=[];
  await assert.rejects(()=>runNightFrames({outputDir:root},{
    measure:async(_,quality)=>({...report(quality==='high'?'High':'Performance'),
      p95:quality==='high'?33.3:16.8,worldBuildMs:610,constructionMs:5300}),
    writeText:async(_,text)=>packets.push(JSON.parse(text))
  }),/18.5/);
  assert.equal(packets.length,1);
  assert.equal(packets[0].reports[0].p95,33.3);
  assert.equal(packets[0].reports[1].p95,16.8);
  assert.equal(packets[0].warnings.length,2);
  assert.throws(()=>validateFramePacket(packets[0]),/18.5/);
});
test('controlled child process drains streams and retains real nonzero output',async()=>{
  const writes=[];
  const result=await runChild('node',['actual-tool'],{cwd:root,env:{KEPT:'yes'},logPath:'log',
    appendText:async(path,text)=>writes.push([path,text]),spawnImpl:(exe,args,options)=>{
      assert.equal(options.env.KEPT,'yes');
      const child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();
      queueMicrotask(()=>{child.stdout.end('actual output\n');child.stderr.end('actual error\n');child.emit('close',7,null);});
      return child;
    }});
  assert.equal(result.exitCode,7);assert.match(result.stdout,/actual output/);
  assert.match(result.stderr,/actual error/);assert.equal(writes.length,2);
});
test('controlled full night writes genuine stage packets and a short morning report',async()=>{
  const f=fixture(), packet=await runNight(opts(),f.deps);
  assert.equal(packet.status,'passed',JSON.stringify(packet.failures));assert.equal(f.maximum(),1);
  assert.deepEqual(f.calls,['full','frames','combat','browser']);
  assert.equal(packet.push.status,'disabled');assert.equal(packet.compaction.status,'disabled');
  assert.ok(f.files.has(`${root}/docs/board/checks/night-${date}.json`));
  assert.ok(f.files.get(`${root}/docs/board/checks/night-${date}.md`).trim().split('\n').length<20);
});
test('the actual full report mutation is retained as evidence and only its copied source bytes are restored',async()=>{
  const f=fixture({reportMutation:true}),packet=await runNight(opts(),f.deps);
  assert.equal(packet.status,'passed',JSON.stringify(packet.failures));
  assert.deepEqual(f.calls,['full','frames','combat','browser']);
  assert.equal(f.files.get(root+'-copy/source/docs/board/checks/full-tier.json'),'original copied report\n');
  const record=JSON.parse(f.files.get(packet.evidence+'/full-tier.json'));
  assert.equal(record.commit,head);assert.equal(record.endCommit,head);assert.equal(record.complete,true);
  assert.deepEqual(f.copies,[['create',head],['remove',head]]);
});
test('a complete failed full record may clean its own output without losing the actual suite failure',async()=>{
  const f=fixture({reportMutation:true,fullFailures:['tools/test-real-failure.mjs']}),packet=await runNight(opts(),f.deps);
  assert.equal(packet.status,'failed');assert.equal(packet.stages[0].passed,false);
  assert.deepEqual(packet.failures.map(row=>row.name),['full: tools/test-real-failure.mjs']);
  assert.equal(JSON.parse(f.files.get(packet.evidence+'/full-tier.json')).passed,false);
  assert.deepEqual(f.calls,['full','frames','combat','browser']);
  assert.equal(f.files.get(root+'-copy/source/docs/board/checks/full-tier.json'),'original copied report\n');
});
test('unrelated copied source changes and mismatched or incomplete full output are never restored',async()=>{
  for(const settings of [{otherMutation:true},{reportPatch:{commit:previous}},{reportPatch:{endCommit:previous}},
    {reportPatch:{dirty:true}},{reportPatch:{startDirty:true}},{reportPatch:{endDirty:true}},
    {reportPatch:{total:3}},{reportPatch:{completed:1}},{reportPatch:{failures:['invented']}},
    {reportPatch:{passed:false}},{reportPatch:{complete:false}},{reportPatch:{schema:2}},{partialFull:true}]){
    const f=fixture({reportMutation:true,...settings}),packet=await runNight(opts(),f.deps);
    assert.equal(packet.status,'failed',JSON.stringify(settings));
    assert.deepEqual(f.calls,['full'],'refused copied source cannot reach later tools');
    assert.notEqual(f.files.get(root+'-copy/source/docs/board/checks/full-tier.json'),'original copied report\n');
    if(settings.otherMutation)assert.equal(f.files.get(root+'-copy/source/src/game.js'),'unexpected game edit');
    assert.deepEqual(f.copies,[['create',head]],'changed copy is retained');
  }
});

test('a real stage failure keeps later checks, names the first merge and fails the night',async()=>{
  const f=fixture({fail:'combat'}),packet=await runNight(opts(),f.deps);
  assert.equal(packet.status,'failed');assert.equal(f.calls.length,4);
  assert.equal(packet.failures[0].firstMerge,merge);
  assert.match(packet.stages.find(row=>row.id==='combat').error,/actual fixture error/);
});
test('missing packets, changed copied source and competing frame work never pass',async()=>{
  for(const settings of [{missing:'frames'},{missing:'browser'},{copyChange:true},{busy:true}]){
    const f=fixture(settings), packet=await runNight(opts(),f.deps);
    assert.notEqual(packet.status,'passed');
    if(settings.busy)assert.deepEqual(f.calls,['full','combat','browser']);
  }
});
test('no previous green night reports unknown attribution rather than inventing a merge',async()=>{
  const f=fixture({fail:'frames',lastGreen:false}),packet=await runNight(opts(),f.deps);
  assert.equal(packet.failures[0].firstMerge,null);
  assert.match(packet.failures[0].attribution,/no previous green night/i);
});
test('tool refuses the live folder before launching children',async()=>{
  const f=fixture();f.deps.root='C:/Users/kyleb/dev/the-duel-remake';
  await assert.rejects(()=>runNight(opts(),f.deps),/live folder/i);
  assert.equal(f.calls.length,0);
});
test('process selection refuses real heavy work and preserves unrelated idle services',()=>{
  const rows=[{pid:1,command:'node tools/full-check.mjs'},
    {pid:2,command:'node tools/run-tests.mjs --tier lane --jobs 4'},
    {pid:3,command:'blender.exe --background recipe.blend'},
    {pid:4,command:'node tools/run-browser-scenarios.mjs --all'},
    {pid:5,command:'node vite/bin/vite.js build'},
    {pid:6,command:'node vite/bin/vite.js preview --port 5311'}];
  assert.deepEqual(heavyProcesses(rows,1).map(row=>row.pid),[2,3,4,5]);
});
test('official frame mode refuses headless, undeclared awake or busy context',()=>{
  const env={DUEL_NIGHT_FRAMES:'1',DUEL_NIGHT_IDLE_AWAKE:'1'};
  assert.doesNotThrow(()=>assertNightFrameContext({headed:true,launchMode:'headed'},env,[]));
  assert.throws(()=>assertNightFrameContext({headed:false,launchMode:'headless'},env,[]));
  assert.throws(()=>assertNightFrameContext({headed:true,launchMode:'headed'},{},[]));
  assert.throws(()=>assertNightFrameContext({headed:true,launchMode:'headed'},env,[{pid:2,command:'node tools/run-tests.mjs'}]));
});
test('simple night metric uses all 120 delivered intervals without rounding a failure away',()=>{
  const values=Array(120).fill(16.7);values.fill(18.501,110);
  assert.equal(summarizeNightFrames(values).p95,18.501);
  for(const values of [[],Array(119).fill(16.7),[...Array(119).fill(16.7),0],
    [...Array(119).fill(16.7),NaN]])assert.throws(()=>summarizeNightFrames(values));
});
test('every failed full suite keeps attribution while the morning report stays under twenty lines',async()=>{
  const names=Array.from({length:30},(_,index)=>`tools/test-failure-${index}.mjs`);
  const f=fixture({fullFailures:names}),packet=await runNight(opts(),f.deps);
  assert.equal(packet.failures.length,30);
  assert.deepEqual(packet.failures.map(row=>row.name),names.map(name=>'full: '+name));
  assert.ok(packet.failures.every(row=>row.firstMerge===merge));
  assert.ok(f.files.get(`${root}/docs/board/checks/night-${date}.md`).trim().split('\n').length<20);
});
test('child UTF-8 decoding retains a multibyte JSON and stderr character split across chunks',async()=>{
  const writes=[], value=Buffer.from('{"name":"夜"}\n'), split=value.indexOf(Buffer.from('夜'))+1;
  const result=await runChild('node',['controlled'],{logPath:'log',appendText:async(_,text)=>writes.push(text),
    spawnImpl:()=>{
      const child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();
      queueMicrotask(()=>{
        child.stdout.write(value.subarray(0,split));child.stdout.end(value.subarray(split));
        const error=Buffer.from('é');child.stderr.write(error.subarray(0,1));child.stderr.end(error.subarray(1));
        child.emit('close',0,null);
      });return child;
    }});
  assert.equal(JSON.parse(result.stdout).name,'夜');assert.equal(result.stderr,'é');
  assert.equal(writes.join('').includes('�'),false);
});
test('append rejection is handled immediately and reported after child close and queued writes',()=>{
  const moduleUrl=new URL('./full-check.mjs',import.meta.url).href;
  const source=`import {runChild} from ${JSON.stringify(moduleUrl)};
    import {EventEmitter} from 'node:events';import {PassThrough} from 'node:stream';
    let closed=false,writes=0;
    const result=await runChild('node',['controlled'],{logPath:'log',
      appendText:async()=>{writes++;throw Error('disk rejected');},
      spawnImpl:()=>{const child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();
        queueMicrotask(()=>{child.stdout.write('first');setTimeout(()=>{
          child.stdout.end('last');child.stderr.end();closed=true;child.emit('close',0,null);},20);});return child;}});
    if(!closed||writes!==2||result.exitCode===0||!result.stderr.includes('disk rejected'))throw Error('child/write drain was lost');
    console.log('APPEND_FAILURE_DRAINED');`;
  const child=spawnSync(process.execPath,['--unhandled-rejections=strict','--input-type=module','-e',source],
    {encoding:'utf8',timeout:4000});
  assert.equal(child.error,undefined);assert.equal(child.status,0,child.stderr);
  assert.match(child.stdout,/APPEND_FAILURE_DRAINED/);
});
test('child error records failure but completion still waits for its close',async()=>{
  let closed=false;
  const result=await runChild('node',['controlled'],{appendText:async()=>{},spawnImpl:()=>{
    const child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();
    queueMicrotask(()=>{child.emit('error',Error('stdio failed'));setTimeout(()=>{
      child.stdout.end('late output');child.stderr.end();closed=true;child.emit('close',0,null);},20);});
    return child;
  }});
  assert.equal(closed,true,'error does not release a still-live child');
  assert.equal(result.exitCode,1);assert.match(result.stdout,/late output/);assert.match(result.stderr,/stdio failed/);
});
test('same-day valid stale evidence cannot stand in for a missing current packet',async()=>{
  const f=fixture({missing:'frames'}), old=nightPlan({root,date});
  f.files.set(old.find(row=>row.id==='frames').packet,JSON.stringify(frames()));
  const result=await runNight(opts(),f.deps);
  assert.equal(result.status,'failed');
  assert.equal(result.stages.find(row=>row.id==='frames').passed,false);
});
test('same-day previous green night remains the attribution source',async()=>{
  const f=fixture({fail:'frames',lastGreen:false});
  f.files.set(`${root}/docs/board/checks/night-${date}.json`,JSON.stringify({schema:1,status:'passed',source:previous,date}));
  f.deps.listNightFiles=async()=>[`night-${date}.json`];
  const result=await runNight(opts(),f.deps);
  assert.equal(result.lastGreen,previous);assert.equal(result.failures[0].firstMerge,merge);
});
test('actual wrong branch refuses jobs and leaves public metadata untouched',async()=>{
  const f=fixture(),original=f.deps.git;
  f.deps.git=async (args,cwd)=>!cwd&&args[0]==='branch'?'codex/fac-03':original(args,cwd);
  const result=await runNight(opts(),f.deps);
  assert.equal(result.status,'failed');assert.equal(f.calls.length,0);
  assert.equal(result.publication.status,'refused');
  assert.equal(f.files.has(`${root}/docs/board/checks/night-${date}.json`),false);
});
test('publication refreshes existing STATUS and commits only the three granted paths',async()=>{
  const f=fixture(),result=await runNight(opts(),f.deps);
  assert.equal(result.publication.status,'committed');
  const commits=f.metadata.filter(args=>args[0]==='commit');assert.equal(commits.length,1);
  const paths=commits[0].slice(commits[0].indexOf('--')+1);
  assert.deepEqual(paths,[`docs/board/checks/night-${date}.json`,`docs/board/checks/night-${date}.md`,'docs/board/STATUS.md']);
  assert.ok(commits[0].includes('--only'));assert.ok(f.metadata.some(args=>args[0]==='build-status'));
});
test('dirty source at publication keeps the failed report ignored and never writes public reports',async()=>{
  const f=fixture(),original=f.deps.git;
  f.deps.git=async (args,cwd)=>!cwd&&args[0]==='status'&&f.calls.length===4?'M  src/game.js':original(args,cwd);
  const result=await runNight(opts(),f.deps);
  assert.equal(result.status,'failed');assert.equal(result.publication.status,'refused');
  assert.equal(f.files.has(`${root}/docs/board/checks/night-${date}.json`),false);
  assert.ok(f.files.has(result.evidence+'/night-report.json'));
  assert.equal(f.metadata.some(args=>args[0]==='commit'),false);
});
test('branch changes during STATUS refresh restore only owned drafts and preserve other staged work',async()=>{
  const f=fixture(),status=`${root}/docs/board/STATUS.md`,other=`${root}/tools/other.mjs`,original=f.deps.git;
  f.files.set(status,'original status');f.files.set(other,'others staged source');
  let switched=false;
  f.deps.refreshStatus=async()=>{f.files.set(status,'our draft status');switched=true;};
  f.deps.git=async (args,cwd)=>!cwd&&args[0]==='branch'&&switched?'codex/other':original(args,cwd);
  const result=await runNight(opts(),f.deps);
  assert.equal(result.publication.status,'refused');assert.equal(result.status,'failed');
  assert.equal(f.files.get(status),'original status');assert.equal(f.files.get(other),'others staged source');
  assert.equal(f.files.has(`${root}/docs/board/checks/night-${date}.json`),false);
  assert.equal(f.metadata.some(args=>args[0]==='commit'),false);
});
test('two same-day invocations own distinct leaves and retain both ignored receipts',async()=>{
  const f=fixture(),first=await runNight(opts(),f.deps),second=await runNight(opts(),f.deps);
  assert.notEqual(first.evidence,second.evidence);
  assert.ok(f.files.has(first.evidence+'/night-report.json'));
  assert.ok(f.files.has(second.evidence+'/night-report.json'));
});
test('a failed same-day retry preserves the prior genuine green attribution for the next retry',async()=>{
  const f=fixture({fail:'frames',lastGreen:false});
  f.files.set(`${root}/docs/board/checks/night-${date}.json`,JSON.stringify({schema:1,status:'passed',source:previous,date}));
  f.deps.listNightFiles=async()=>[`night-${date}.json`];
  await runNight(opts(),f.deps);
  const next=await runNight(opts(),f.deps);
  assert.equal(next.lastGreen,previous);assert.equal(next.failures[0].firstMerge,merge);
});
test('a receipt read failure after successful commit never rolls back committed metadata',async()=>{
  const f=fixture(),original=f.deps.git;let committed=false;
  f.deps.git=async (args,cwd)=>{
    if(committed&&args[0]==='rev-parse')throw Error('receipt read failed');
    const result=await original(args,cwd);if(args[0]==='commit')committed=true;return result;
  };
  const result=await runNight(opts(),f.deps);
  assert.equal(result.publication.status,'committed');assert.match(result.publication.receiptError,/receipt read failed/);
  for(const name of result.publication.paths)assert.equal(f.files.get(root+'/'+name),f.committedFiles.get(root+'/'+name));
  assert.equal(f.metadata.some(args=>args[0]==='restore'||args[0]==='recycle'),false);
});
test('concurrent source commit keeps its new committed STATUS during publication rollback',async()=>{
  const f=fixture(),status=root+'/docs/board/STATUS.md',original=f.deps.git;let advanced=false;
  f.files.set(status,'old status');f.committedFiles.set(status,'old status');
  f.deps.refreshStatus=async()=>{
    f.committedFiles.set(status,'new committed status');f.files.set(status,'our newer draft status');advanced=true;
  };
  f.deps.git=async (args,cwd)=>{
    if(!cwd&&advanced&&args[0]==='branch')return 'codex/other';
    return !cwd&&advanced&&args[0]==='rev-parse'?'d'.repeat(40):original(args,cwd);
  };
  const result=await runNight(opts(),f.deps);
  assert.equal(result.publication.status,'refused');assert.equal(f.files.get(status),'new committed status');
});
test('Night browser frame row reuses the same leaf without measuring, and failed/missing originals fail',async()=>{
  const outputDir=root+'/.evidence/'+date+'/FAC-03/night-owned/browser/frame-pacing';
  const packetPath=root+'/.evidence/'+date+'/FAC-03/night-owned/frames/frame-pacing/frame-pacing.json';
  let measurements=0,writes=0;
  const context={outputDir,evaluate:()=>{measurements++;throw Error('must not measure');},
    command:()=>{measurements++;throw Error('must not render');},navigate:()=>{measurements++;throw Error('must not navigate');}};
  const original={scenario:'frame-pacing',passed:true,headed:true,memoryOnlySaves:true,issues:[],warnings:[]};
  const operations={packetPath,priorPassed:true,
    readText:async file=>JSON.stringify(file.endsWith('report.json')?original:frames()),
    writeText:async()=>{writes++;}};
  await reuseNightFrames(context,operations);
  assert.equal(measurements,0);assert.equal(writes,1);
  await assert.rejects(()=>reuseNightFrames(context,{...operations,priorPassed:false}),/failed/i);
  await assert.rejects(()=>reuseNightFrames(context,{...operations,readText:async()=>{throw Error('ENOENT');}}),/ENOENT/);
  await assert.rejects(()=>reuseNightFrames(context,{...operations,readText:async file=>{
    const value=file.endsWith('report.json')?{...original,passed:false}:frames();return JSON.stringify(value);
  }}),/failed/i);
  await assert.rejects(()=>reuseNightFrames(context,{...operations,readText:async file=>{
    const value=file.endsWith('report.json')?original:frames();if(value.reports)value.reports[0].p95=19;return JSON.stringify(value);
  }}),/18.5/);
  await assert.rejects(()=>reuseNightFrames(context,{...operations,packetPath:packetPath.replace('night-owned','night-old')}),/same|owned/i);
  assert.equal(measurements,0);assert.equal(writes,1,'only a valid original is copied');
});
test('each official quality is attempted once and a first native error stays failed',async()=>{
  const qualities=[],packets=[];
  await assert.rejects(()=>runNightFrames({outputDir:root+'/owned-night'}, {
    measure:async(_,quality)=>{
      qualities.push(quality);
      if(quality==='high')throw Error('High native scene initialization failed');
      return report('Performance');
    },
    writeText:async(_,text)=>packets.push(JSON.parse(text)),
  }),/High native scene initialization failed/);
  assert.deepEqual(qualities,['high','performance'],'no quality is skipped or retried');
  assert.equal(packets.length,1);assert.equal(packets[0].reports.length,2);
  assert.equal(packets[0].reports[0].passed,false);
  assert.match(packets[0].reports[0].error,/native scene initialization failed/);
  assert.equal(packets[0].reports[1].quality,'Performance');
  assert.throws(()=>validateFramePacket(packets[0]),'the partial real packet cannot pass');
});


test('moving integration keeps the original copied SHA and publishes on current integration',async()=>{
  const f=fixture({change:true}),result=await runNight(opts(),f.deps);
  assert.equal(result.status,'passed',JSON.stringify(result.failures));
  assert.equal(result.source,head);assert.equal(result.publication.commit,'d'.repeat(40));
  assert.deepEqual(f.copies,[['create',head],['remove',head]]);
  assert.equal(JSON.parse(f.files.get(root+'/docs/board/checks/night-'+date+'.json')).source,head);
});

test('three foreign job trees refuse nonframe stages; two permit them but never frames',async()=>{
  for(const count of [2,3]) {
    const f=fixture();f.deps.processes=async()=>Array.from({length:count},(_,index)=>({pid:90+index,command:'node tools/run-tests.mjs --tier lane'}));
    const result=await runNight(opts(),f.deps);
    assert.equal(result.status,'failed');
    assert.deepEqual(f.calls,count===2?['full','combat','browser']:[]);
    assert.equal(result.stages.find(row=>row.id==='frames').passed,false);
  }
});

test('foreign heavy work appearing only during frames discards the actual timing packet',async()=>{
  const f=fixture(),spawn=f.deps.spawnImpl;let during=false,observed=false;
  f.deps.framePollMs=1;
  f.deps.processes=async()=>{if(during){observed=true;return [{pid:91,command:'node vite/bin/vite.js build'}];}return [];};
  f.deps.spawnImpl=(exe,args,options)=>{
    if(!args.includes('--timing-only'))return spawn(exe,args,options);
    const child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();
    during=true;
    setTimeout(()=>{
      const leaf=[...f.files.keys()].find(name=>name.endsWith('/full.log')).split('/').at(-2);
      const stage=nightPlan({root:root+'-copy/source',date,evidence:root+'-copy/source/.evidence/'+date+'/FAC-03/'+leaf})[1];
      f.files.set(stage.packet,JSON.stringify(frames()));
      f.files.set(stage.suitePacket,JSON.stringify({schema:1,count:FRAME_NAMES.length,passed:FRAME_NAMES.length,failed:0,timingMode:'timing-only',
        rows:FRAME_NAMES.map(name=>({name,passed:true}))}));
      for(const recipe of stage.timingPackets) {
        const labels=recipe.name==='tremblant-snow'?['8 cars on the grid']:['8 cars on the grid','8 cars on Timber Straight'];
        const reports=['High','Performance'].flatMap(quality=>labels.map(label=>({quality,label,course:recipe.name==='tremblant-snow'?'tremblant-snow':'tremblant-woods',cars:8,frames:120,
          p95:recipe.name==='tremblant-snow'?18.5:33.5,over33ms:12})));
        f.files.set(recipe.packet,JSON.stringify({mode:'timing',reports,misses:0}));
      }
      during=false;child.stdout.end();child.stderr.end();child.emit('close',0,null);
    },25);
    return child;
  };
  const result=await runNight(opts(),f.deps);
  assert.equal(observed,true);assert.equal(result.stages.find(row=>row.id==='frames').passed,false);
  assert.match(result.stages.find(row=>row.id==='frames').error,/competing|heavy|timing/i);
});

test('process inspection counts foreign trees once and excludes the running check descendants',()=>{
  const rows=[{pid:1,parent:0,command:'node tools/full-check.mjs'},
    {pid:2,parent:1,command:'node tools/browser-harness.mjs'},
    {pid:3,parent:0,command:'node tools/run-tests.mjs --jobs 4'},
    {pid:4,parent:3,command:'blender.exe --background render.py'},
    {pid:5,parent:0,command:'node vite/bin/vite.js build'},
    {pid:6,parent:0,command:'node tools/race-field-balance.mjs --course red-mesa --jobs 4'},
    {pid:7,parent:6,command:'node tools/race-field-balance.mjs --worker'}];
  assert.deepEqual(heavyProcesses(rows,1).map(row=>row.pid),[3,5,6]);
  assert.deepEqual(heavyProcesses([rows[0],rows.at(-1)],1).map(row=>row.pid),[7],
    'a real same-file worker remains visible if its parent leaves the snapshot');
});

test('real temporary Git copy stays detached at starting source and safely unlinks its Junction',async()=>{
  const parent=await mkdtemp(join(tmpdir(),'duel-full-check-')),integration=join(parent,'integration');
  let copy;
  const git=args=>{const row=spawnSync('git',args,{cwd:integration,encoding:'utf8'});assert.equal(row.status,0,row.stderr);return row.stdout.trim();};
  try {
    await mkdir(integration);git(['init','-b','integration/wasteland']);git(['config','user.name','Full check fixture']);git(['config','user.email','fixture@example.invalid']);
    await writeFile(join(integration,'.gitignore'),'node_modules/\n.evidence/\n');
    await writeFile(join(integration,'source.txt'),'starting source');git(['add','.']);git(['commit','-m','starting']);
    const source=git(['rev-parse','HEAD']);await mkdir(join(integration,'node_modules'));
    await writeFile(join(integration,'node_modules','kept.txt'),'integration dependency');
    copy=await createCheckCopy(integration,source);
    assert.equal(git(['-C',copy.root,'branch','--show-current']),'');
    assert.equal(git(['-C',copy.root,'rev-parse','HEAD']),source);
    await writeFile(join(integration,'source.txt'),'later merge');git(['add','source.txt']);git(['commit','-m','later']);
    assert.equal(await readFile(join(copy.root,'source.txt'),'utf8'),'starting source');
    await assert.rejects(()=>removeCheckCopy({...copy}),/owned|receipt/i);
    assert.equal(Object.isFrozen(copy),true);
    const foreign=join(parent,'foreign-evidence');await mkdir(foreign);
    await writeFile(join(foreign,'kept.txt'),'foreign evidence');
    const evidenceLink=join(copy.root,'.evidence');
    const relink=target=>{
      const row=spawnSync('pwsh',['-NoProfile','-NonInteractive','-Command',
        "Remove-Item -LiteralPath $env:DUEL_TEST_LINK -ErrorAction Stop; New-Item -ItemType Junction -Path $env:DUEL_TEST_LINK -Target $env:DUEL_TEST_TARGET -ErrorAction Stop | Out-Null"],
        {encoding:'utf8',env:{...process.env,DUEL_TEST_LINK:evidenceLink,DUEL_TEST_TARGET:target}});
      assert.equal(row.status,0,row.stderr);
    };
    relink(foreign);await assert.rejects(()=>removeCheckCopy(copy),/target mismatch/i);
    assert.equal(existsSync(join(copy.root,'node_modules')),true,'verify all targets before unlinking either');
    assert.equal(await readFile(join(foreign,'kept.txt'),'utf8'),'foreign evidence');
    relink(join(integration,'.evidence'));
    await removeCheckCopy(copy);copy=null;
    assert.equal(await readFile(join(integration,'node_modules','kept.txt'),'utf8'),'integration dependency');
    assert.equal(git(['worktree','list','--porcelain']).includes('detached'),false);
  }finally {if(copy)await removeCheckCopy(copy);await rm(parent,{recursive:true,force:true});}
});

test('consecutive frame qualities buy courses for distinct memory-only native players', async()=>{
  const {App}=await import('../src/app.js');
  const {COURSE}=await import('../src/config.js');
  const {ALL_CIRCUITS}=await import('../src/circuits/index.js');
  const {isCourseUnlocked}=await import('../src/course-access.js');
  const names=['localStorage','__DUEL_QA__','cancelAnimationFrame'];
  const globals=new Map(names.map(name=>[name,Object.getOwnPropertyDescriptor(globalThis,name)]));
  const memory=new Map(),originalLength=COURSE.length;
  let app;
  try{
    globalThis.localStorage={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,String(value)),removeItem:key=>memory.delete(key)};
    globalThis.__DUEL_QA__=true;
    globalThis.cancelAnimationFrame=()=>{};
    if(!COURSE.some(row=>row.id==='harbour-lights'))COURSE.push(ALL_CIRCUITS.find(row=>row.id==='harbour-lights'));
    app=new App();
    prepareNightPlayer(app,'high');
    const highId=app.player.id,highProfile=JSON.stringify(app.profile);
    assert.equal(isCourseUnlocked(app.profile,'harbour-lights'),true);
    assert.equal(app.purchaseCourse('harbour-lights').ok,false,'native duplicate purchase remains refused');
    prepareNightPlayer(app,'performance');
    assert.notEqual(app.player.id,highId,'second quality uses its own temporary named player');
    assert.equal(isCourseUnlocked(app.profile,'harbour-lights'),true);
    assert.equal(JSON.stringify(app.players.players.find(row=>row.id===highId).profile),highProfile,'earlier funded QA profile remains exact');
    assert.equal(app.duel.state.status,'menu');
  }finally{
    try{app?.dispose();}finally{
      COURSE.splice(originalLength);
      for(const[name,descriptor]of globals)if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];
    }
  }
});

test('existing frame step owns all three timing recipes in one headed serial suite', () => {
  const plan = nightPlan({root,date}), stage = plan[1];
  assert.equal(plan.length,4,'no extra full-check stage');
  assert.deepEqual(stage.args.slice(0,4),['tools/run-browser-scenarios.mjs','--scenarios','frame-pacing,tremblant-snow,tremblant-views,deep-frames,convoy-frames,fire-view','--timing-only']);
  assert.deepEqual([...FRAME_STAGE_SCENARIOS].sort(),['convoy-frames','deep-frames','fire-view'],'one list of the three');
  assert.ok(stage.args.includes('--headed'));
  assert.equal(stage.args[stage.args.indexOf('--jobs')+1],'1');
  assert.equal(plan[3].env.DUEL_NIGHT_FRAME_PACKET,stage.packet,'ordinary frame reuse still reads the actual Harbour packet');
});

test('QA-NIGHT-TIMING-ALONE: the browser stage leaves the three frame-stage scenarios out and the frame stage names them', async () => {
  const left=browserStageNames(['deep-frames','convoy-frames','fire-view','frame-pacing','smoke-extra','other']);
  assert.deepEqual(left,['frame-pacing','smoke-extra','other'],'only the three leave the browser stage');
  const plan=nightPlan({root,date}), frameNames=plan.find(row=>row.id==='frames').args[2].split(',');
  for(const name of FRAME_STAGE_SCENARIOS) {
    assert.ok(frameNames.includes(name),name+' runs in the frame stage');
    assert.ok(!plan.find(row=>row.id==='browser').args.includes(name),name+' is not named in the browser stage');
  }
  const partial=nightPlan({root,date,size:'partial',frames:true,combat:false,scenarios:['smoke-extra'],previousSource:'a'.repeat(40)});
  assert.deepEqual(partial.map(row=>row.id),['full','frames','browser']);
  assert.equal(partial[1].args[2],frameNames.join(','));
});

test('a failing deep-frames result in the frame stage is classified like the frame-pacing result', async () => {
  const error='Deep frames require headed mode';
  const f=fixture({fail:'frames',stageScenarioFail:{name:'deep-frames',error}}), packet=await runNight(opts(),f.deps);
  const stage=packet.stages.find(row=>row.id==='frames');
  assert.equal(stage.passed,false);
  assert.deepEqual(stage.validatedFailures,['deep-frames']);
  assert.equal(packet.status,'failed','not listed, so it is news');
  assert.deepEqual(packet.failures.map(row=>row.name),['frames: deep-frames']);
  assert.equal(packet.stages.find(row=>row.id==='browser').passed,true,'the browser stage no longer sees it');
  const list=[{stage:'frames',name:'deep-frames',cause:error}];
  assert.equal(classifyNight([{name:'frames: deep-frames',error}],[{id:'frames',validatedFailures:['deep-frames']}],list).status,'standing');
  for(const stage of [undefined,{id:'frames'},{id:'frames',measuredFailure:true},{id:'frames',validatedFailures:[]}])
    assert.equal(classifyNight([{name:'frames: deep-frames',error}],stage?[stage]:[],list).status,'failed','an unmeasured failure is news');
  const changed=classifyNight([{name:'frames: deep-frames',error:'Frame check over 18.5 ms'}],[{id:'frames',validatedFailures:['deep-frames']}],list);
  assert.equal(changed.fresh[0].news,'a listed item failed in a new way');
  assert.deepEqual(classifyNight([],[{id:'frames',passed:false,passedNames:['frame-pacing','deep-frames']}],list).nowPassing,list);
  // A timeout is not a measurement, so it is never taken as a listed failure.
  const timeout=fixture({fail:'frames',stageScenarioFail:{name:'fire-view',error:'timed out after 600 s'}}), result=await runNight(opts(),timeout.deps);
  assert.deepEqual(result.stages.find(row=>row.id==='frames').validatedFailures,[]);
  assert.equal(result.status,'failed');
});

test('Tremblant timing acceptance rejects missing qualities, unrun timing and every original boundary failure', () => {
  assert.equal(typeof validateTremblantFramePacket,'function');
  for (const name of ['tremblant-snow','tremblant-views']) {
    const labels = name==='tremblant-snow'?['8 cars on the grid']:['8 cars on the grid','8 cars on Timber Straight'];
    const packet = {mode:'timing',reports:['High','Performance'].flatMap(quality=>labels.map(label=>({quality,label,course:name==='tremblant-snow'?'tremblant-snow':'tremblant-woods',cars:8,frames:120,p95:name==='tremblant-snow'?18.5:33.5,over33ms:12}))),misses:0};
    assert.doesNotThrow(()=>validateTremblantFramePacket(packet,name));
    for(const patch of [{quality:'high'},{quality:'Performance'},{quality:undefined},{frames:119},{cars:7},{course:name==='tremblant-snow'?'tremblant-woods':'tremblant-snow'},{p95:Infinity},{p95:NaN},{p95:null},{p95:'18.5'},{p95:0},{p95:name==='tremblant-snow'?18.501:33.501},...(name==='tremblant-views'?[{over33ms:13},{over33ms:null},{over33ms:-1},{over33ms:1.5}]:[])]) {
      const bad=structuredClone(packet);Object.assign(bad.reports[0],patch);assert.throws(()=>validateTremblantFramePacket(bad,name));
    }
    const missing=structuredClone(packet);missing.reports.pop();assert.throws(()=>validateTremblantFramePacket(missing,name));
    const broken=structuredClone(packet);broken.reports[0]=null;assert.throws(()=>validateTremblantFramePacket(broken,name));
    assert.throws(()=>validateTremblantFramePacket({...packet,mode:'views'},name));
    assert.throws(()=>validateTremblantFramePacket({...packet,misses:1},name));
    assert.throws(()=>validateTremblantFramePacket(null,name));
  }
});


test('full-check rejects broken or slow Tremblant reports even when every scenario claims success', async () => {
  for(const options of [{timingMissing:true},{timingText:'{broken'},{timingText:'null'},
    {timingPatch:{quality:undefined}},{timingPatch:{quality:'Performance'}},
    {timingPatch:{p95:18.501}},{timingPatch:{frames:119}},{timingPatch:{cars:7}}]) {
    const f=fixture(options),packet=await runNight(opts(),f.deps);
    assert.equal(packet.status,'failed');
    assert.equal(packet.stages.find(row=>row.id==='frames').passed,false);
    assert.equal(packet.stages.find(row=>row.id==='browser').passed,true,'ordinary semantic success does not waive timing');
  }
  const f=fixture(),packet=await runNight(opts(),f.deps),stage=packet.stages.find(row=>row.id==='frames');
  assert.equal(stage.tremblantReports.length,6,'all original measurement points retained');
  assert.deepEqual(stage.tremblantReports.map(row=>row.quality),['High','Performance','High','High','Performance','Performance']);
  assert.ok(stage.tremblantReports.every(row=>!('constructionMs' in row)&&!('headed' in row)),
    'Tremblant reports need only their own measurements, not Harbour-only load/context fields');
  assert.equal(stage.passed,true);assert.equal(packet.status,'passed');
});


test('standing results, new failures, passed entries and strict release',()=>{
  const list=[{stage:'frames',name:'frames',since:'2026-11-05',card:'QA',cause:'slow'},
    {stage:'browser',name:'old',since:'2026-11-05',card:'QA',cause:'error'},
    {stage:'browser',name:'unrun',since:'2026-11-05',card:'QA',cause:'error'}];
  const failures=[{name:'frames',error:'slow'},{name:'browser: new',error:'new'}];
  const stages=[{id:'frames',passed:false,measuredFailure:true},{id:'browser',passed:false,passedNames:['old']}];
  const result=classifyNight(failures,stages,list);
  assert.equal(result.status,'failed');assert.deepEqual(result.failures.map(row=>row.name),['browser: new','frames']);
  assert.deepEqual(result.nowPassing,[list[1]]);assert.deepEqual(result.remaining,[list[0],list[2]]);
  assert.equal(classifyNight([failures[0]],stages,list).status,'standing');
  assert.equal(classifyNight([failures[0]],stages,list,true).status,'failed');
  assert.equal(classifyNight([],[],list).status,'failed');
  assert.equal(classifyNight([],[],list).failures[0].error,'no stage ran');
  assert.equal(parseNightArguments(['--idle-awake','--no-push','--strict']).strict,true);
});


test('standing causes match normalized messages only for completed failures',()=>{
  const list=[{stage:'browser',name:'old',cause:'value # exceeded #'}];
  const good={id:'browser',validatedFailures:['old']};
  const failure={name:'browser: old',error:'  value 4.2 exceeded 10  '};
  assert.equal(classifyNight([failure],[good],list).status,'standing');
  const changed=classifyNight([{...failure,error:'different 4'}],[good],list);
  assert.equal(changed.status,'failed');
  assert.equal(changed.fresh[0].news,'a listed item failed in a new way');
  assert.equal(changed.fresh[0].listedCause,list[0].cause);
  for(const stage of [undefined,{id:'browser'},{id:'browser',validatedFailures:[]}])
    assert.equal(classifyNight([failure],stage?[stage]:[],list).status,'failed');
  const frame=[{stage:'frames',name:'frames',cause:'slow #'}];
  for(const stage of [undefined,{id:'frames'},{id:'frames',measuredFailure:false}])
    assert.equal(classifyNight([{name:'frames',error:'slow 3'}],stage?[stage]:[],frame).status,'failed');
  assert.equal(classifyNight([{name:'frames',error:'slow 3'}],[{id:'frames',measuredFailure:true}],frame).status,'standing');
});

test('standing failures are published and passing entries are removed only after a completed check',async()=>{
  const f=fixture({fail:'frames',framePatch:{p95:19},frameSuiteFail:true}),file=root+'/docs/board/checks/standing-failures.json';
  const cause='High: real eight-car night frames require delivered p# <=# ms, finite world build <# ms and finite full first-race load.';
  const list=[{stage:'frames',name:'frames',since:date,card:'QA',cause},
    {stage:'browser',name:'smoke-extra',since:date,card:'QA',cause:'old'}];
  f.files.set(file,JSON.stringify(list));
  const result=await runNight(opts(),f.deps);
  assert.equal(result.status,'standing');assert.deepEqual(result.nowPassing,[list[1]]);
  assert.deepEqual(JSON.parse(f.files.get(file)),[list[0]]);
  assert.equal(result.publication.status,'committed');
  const strict=fixture({fail:'frames'});strict.files.set(file,JSON.stringify(list));
  const release=await runNight({...opts(),strict:true},strict.deps);
  assert.equal(release.status,'failed');assert.equal(strict.files.get(file),JSON.stringify(list));
});


test('browser failure messages are matched only after packet and exit validation',async()=>{
  const file=root+'/docs/board/checks/standing-failures.json';
  const list=[{stage:'browser',name:'smoke-extra',since:date,card:'QA',cause:'broken #'}];
  const row=error=>({browserPatch:{passed:0,failed:1,rows:[{name:'smoke-extra',passed:false,error}]},fail:'browser'});
  for(const [error,status] of [['broken 42','standing'],['broken elsewhere','failed'],['timeout 42','failed']]) {
    const f=fixture(row(error));f.files.set(file,JSON.stringify(list));
    const result=await runNight(opts(),f.deps);
    assert.equal(result.status,status);
    if(error==='broken elsewhere')assert.equal(result.failures[0].news,'a listed item failed in a new way');
  }
});

test('an invalid, partial, unselected or crashed browser result clears no standing entry',async()=>{
  const file=root+'/docs/board/checks/standing-failures.json';
  const list=[{stage:'browser',name:'smoke-extra',since:date,card:'QA',cause:'old'}];
  for(const settings of [{missing:'browser'},{fail:'browser'},
    {browserPatch:{count:2}},{browserPatch:{rows:[{name:'other',passed:true}]}}]) {
    const f=fixture(settings);f.files.set(file,JSON.stringify(list));
    const result=await runNight(opts(),f.deps);
    assert.deepEqual(result.nowPassing,[]);
    assert.equal(f.files.get(file),JSON.stringify(list));
  }
});


test('a copied source change after browser packet validation fails the stage and keeps its standing entries',async()=>{
  const file=root+'/docs/board/checks/standing-failures.json';
  const list=[{stage:'browser',name:'smoke-extra',since:date,card:'QA',cause:'broken #'},
    {stage:'browser',name:'other',since:date,card:'QA',cause:'old'}];
  const f=fixture({fail:'browser',browserPatch:{count:2,passed:1,failed:1,rows:[
    {name:'smoke-extra',passed:false,error:'broken 42'},{name:'other',passed:true}]}});
  f.deps.scenarioNames=async()=>['smoke-extra','other'];
  f.deps.scenarioSelection=async()=>[{name:'smoke-extra'},{name:'other'}];
  const git=f.deps.git;let browserChecks=0;
  f.deps.git=async(args,cwd)=>{
    if(cwd===root+'-copy/source'&&args[0]==='rev-parse'&&f.calls.includes('browser')&&++browserChecks===1)
      return 'e'.repeat(40);
    return git(args,cwd);
  };
  f.files.set(file,JSON.stringify(list));
  const result=await runNight(opts(),f.deps);
  assert.equal(result.status,'failed');
  assert.ok(result.failures.some(row=>row.name==='browser'&&row.error==='Copied source changed.'));
  assert.deepEqual(result.nowPassing,[]);
  assert.equal(f.files.get(file),JSON.stringify(list));
});

// QA-NIGHT-TIME-LIMIT part 2. Old rule: a weekday full night ran --changed-since and Saturday or --strict ran --all. New rule: a full night
// is only ever Saturday, --full, --strict or a night with no earlier record, and it always runs --all; every other night is the usual
// night, which names its scenarios.
test('a full night runs every browser scenario with --all, whatever the day, and never --changed-since',()=>{
  const args = date => nightPlan({date,previousSource:previous})[3].args;
  for(const day of ['2026-11-16','2026-11-14'])assert.equal(args(day)[1], '--all');
  assert.equal(nightPlan({date:'2026-11-16'})[3].args[1], '--all');
  for(const day of ['2026-11-16','2026-11-14'])assert.ok(!args(day).includes('--changed-since'));
  assert.deepEqual(nightPlan({date:'2026-11-16',previousSource:previous,size:'partial',scenarios:['a','b']})[0].args.slice(0,6),
    ['tools/run-tests.mjs','--tier','night','--since','HEAD','--jobs'],
    'the usual night asks the night tier for what changed since the clean copy\'s own commit: the smoke set and the guards');
});

// ---- QA-NIGHT-SIZED: the night's size comes from the files changed since the last night that passed ----
const last={source:previous,status:'passed',date:'2026-10-11'};
const reachStub=files=>({suites:['tools/test-a.mjs'],unreached:files.filter(file=>file.endsWith('.py')),total:100});
const choose=(changed,extra={})=>chooseNightSize({date,base:last,changed,reach:reachStub,...extra});

test('night size: nothing to check, or only notes and files no suite reads, is no night at all',()=>{
  const nothing=choose([]);
  assert.equal(nothing.size,'none');assert.match(nothing.reason,/^nothing to check since bbbbbbbbb$/);
  const notes=choose(['docs/board/STATUS.md','docs/changes/X.md','docs/board/looks/rustwall/sheet.jpg','README.md','tools/scratch.py']);
  assert.equal(notes.size,'none');assert.match(notes.reason,/only notes, board files or files that no suite reads changed since bbbbbbbbb \(5 files\)/);
  assert.match(nightSizeLine(notes),/^No night check: /);
});
// Old rule: a change to a shared game file, the save's shape or the physics made the night full. New rule: it makes the usual night, like
// any other change; the suites and scenarios it picks are the ones that reach the file.
test('night size: a shared game file, the save shape or the physics no longer makes the night full',()=>{
  for(const file of ['src/game.js','src/main.js','src/render3d.js','src/app.js','src/config.js','src/feature-flags.js',
    'src/progression.js','src/career-backup.js','src/town/town-state.js','src/sim-driving.js','src/offroad-physics.js','src/story/ledger-save.js']) {
    const size=choose(['docs/x.md',file,'tools/a.mjs']);
    assert.equal(size.size,'partial',file+' is an ordinary change for the usual night');
    assert.deepEqual(size.suites,['tools/test-a.mjs']);
  }
  assert.equal(choose(['src/game.js','src/app.js','src/main.js','src/config.js']).reason,'4 files changed, all under src/');
});
test('night size: any other change is a partial night that says where the files are',()=>{
  const size=choose(['src/lab/lab-tune.js','src/lab/lab-save-view.js','tools/test-lab.mjs','docs/changes/X.md']);
  assert.equal(size.size,'partial');assert.equal(size.reason,'4 files changed, all under docs/, src/lab/ and tools/');
  assert.deepEqual(size.suites,['tools/test-a.mjs']);
  assert.equal(choose(['src/lab/lab-tune.js']).reason,'1 file changed, all under src/lab/');
  assert.equal(choose(['a/x.js','b/x.js','c/x.js','d/x.js','e/x.js']).reason,'5 files changed, across 5 areas');
});
// Old rule: also full when the last full night was more than seven days old, and when only a stale full pass was on record. New rule: those
// are gone. Saturday, --full (or --strict) and no earlier record are the only reasons for a full night.
test('night size: Saturday, no earlier night and --full make it full, and nothing else does',()=>{
  const saturday=choose(['src/lab/lab-tune.js'],{date:'2026-10-17'});
  assert.equal(saturday.size,'full');assert.match(saturday.reason,/Saturday/);
  assert.equal(choose(['src/lab/lab-tune.js'],{date:'2026-10-16'}).size,'partial','Friday is an ordinary night');
  assert.equal(choose(['src/lab/lab-tune.js'],{date:'2026-10-18'}).size,'partial','Sunday is an ordinary night');
  assert.equal(choose(['src/lab/lab-tune.js'],{base:{...last,date:'2026-09-01'}}).size,'partial','an old base is not a reason: the base is the newest record, however old');
  assert.match(choose(['src/lab/lab-tune.js'],{base:null}).reason,/no earlier night is on record/);
  const forced=choose([],{force:true});
  assert.equal(forced.size,'full');assert.match(forced.reason,/asked for by hand, for a release/);
  assert.equal(parseNightArguments(['--idle-awake','--no-push','--full']).full,true);
  assert.throws(()=>parseNightArguments(['--idle-awake','--no-push','--full','--full']));
});
test('night size: a file the game loads never makes a night empty, even when no Node suite reaches it',()=>{
  const reach=files=>({suites:[],unreached:files,total:100});
  for(const file of ['src/world/look.css','public/assets/x.jpg','index.html','src/data/table.json'])
    assert.notEqual(chooseNightSize({date,base:last,changed:[file],reach}).size,'none',file);
  assert.equal(chooseNightSize({date,base:last,changed:['tools/blender/recipe.py'],reach}).size,'none',
    'a tool file no suite reads still needs no night');
});
test('night size: on a Saturday the night is full even with nothing to check, and on a weekday notes alone are no night',()=>{
  const docsOnly=['docs/board/STATUS.md'];
  assert.equal(choose(docsOnly,{date:'2026-10-17'}).size,'full','Saturday is the weekly full night');
  assert.equal(choose(docsOnly,{date:'2026-10-17',base:{...last,size:'partial'}}).size,'full');
  assert.equal(choose(docsOnly).size,'none');
});

test('night report: the first line gives the size and reason, a partial night runs only what changed and frames are reused',async()=>{
  const lastRow={schema:1,status:'passed',source:previous,date:'2026-10-11',size:'full',stages:[{id:'frames',passed:true}]};
  const options={changed:['src/lab/lab-tune.js'],planOptions:{size:'partial',frames:false,combat:false,scenarios:['smoke-extra']}};
  const f=fixture(options);
  f.files.set(`${root}/docs/board/checks/night-2026-10-11.json`,JSON.stringify(lastRow));
  f.deps.reach=reachStub;f.deps.frameScope=()=>[];
  const packet=await runNight(usual(),f.deps);
  assert.equal(packet.status,'passed',JSON.stringify(packet.failures));
  assert.equal(packet.size,'partial');
  assert.deepEqual(f.calls,['full','browser'],'no frame or combat stage when neither changed');
  const stage=packet.stages.find(row=>row.id==='full');
  assert.deepEqual(stage.args,['tools/run-tests.mjs','--tier','night','--since','HEAD','--jobs','4','--keep-going','--json']);
  assert.equal(packet.framesFrom,previous);
  const morning=f.files.get(`${root}/docs/board/checks/night-${date}.md`),json=f.files.get(`${root}/docs/board/checks/night-${date}.json`);
  assert.match(morning.split('\n')[0],/^Partial night: 1 file changed, all under src\/lab\/; \d+ of 100 suites, 1 of 1 browser scenarios, frames reused from bbbbbbbbb, combat balance not needed\.$/);
  assert.equal(morning.split('\n')[0],packet.sizeLine);
  assert.match(json,/^\{\n  "schema": 1,\n  "size": "partial",\n  "sizeLine": "Partial night: /,'the record begins with the size and its reason');
  assert.match(morning,/not a full-tier pass for a release/);
  assert.equal(f.files.get(root+'-copy/source/docs/board/checks/full-tier.json'),'original copied report\n','a partial night leaves the full-tier report alone');
  assert.ok(morning.trim().split('\n').length<20);
});
test('night report: a partial night runs frames when the timed scene changed and combat balance when a combat file changed',async()=>{
  const f=fixture({changed:['src/arsenal/crossbow.js'],planOptions:{size:'partial',frames:true,combat:true,scenarios:['smoke-extra']}});
  f.files.set(`${root}/docs/board/checks/night-2026-10-11.json`,JSON.stringify({schema:1,status:'passed',source:previous,date:'2026-10-11',size:'full',stages:[{id:'frames',passed:true}]}));
  f.deps.reach=reachStub;f.deps.frameScope=files=>files;
  const packet=await runNight(usual(),f.deps);
  assert.equal(packet.size,'partial');assert.equal(packet.status,'passed',JSON.stringify(packet.failures));
  assert.deepEqual(f.calls,['full','frames','combat','browser']);
  assert.match(packet.sizeLine,/frames run \(the timed scene or its code changed\), combat balance run\.$/);
  assert.equal(packet.framesFrom,undefined);
  // QA-NIGHT-LEAN. Old rule: with no frame pass on record, frames ran every usual night. New rule: they wait for Saturday.
  const first=fixture({changed:['src/arsenal/crossbow.js'],planOptions:{size:'partial',frames:false,combat:true,scenarios:['smoke-extra']}});
  first.deps.reach=reachStub;first.deps.frameScope=files=>files;
  const firstPacket=await runNight(usual(),first.deps);
  assert.equal(firstPacket.status,'passed',JSON.stringify(firstPacket.failures));
  assert.deepEqual(first.calls,['full','combat','browser']);
  assert.match(firstPacket.sizeLine,/frames left for Saturday \(no frame pass is on record\), combat balance run\.$/);
  assert.equal(firstPacket.framesFrom,undefined);
});
test('night report: a partial night runs frames when the area of a frame-stage scenario changed, and not for a scenario with no area',async()=>{
  const row={schema:1,status:'passed',source:previous,date:'2026-10-11',size:'full',stages:[{id:'frames',passed:true}]};
  const night=async(picked,planOptions)=>{
    const f=fixture({changed:['src/lab/lab-tune.js'],planOptions});
    f.files.set(`${root}/docs/board/checks/night-2026-10-11.json`,JSON.stringify(row));
    f.deps.reach=reachStub;f.deps.frameScope=()=>[];f.deps.scenarioSelection=async(_root,names)=>names.includes('deep-frames')?picked:[{name:'smoke-extra'}];
    return {packet:await runNight(usual(),f.deps),f};
  };
  const area=await night([{name:'deep-frames',reason:'area changed'}],{size:'partial',frames:true,combat:false,scenarios:['smoke-extra']});
  assert.deepEqual(area.f.calls,['full','frames','browser']);
  assert.match(area.packet.sizeLine,/frames run \(the area of deep-frames changed\)/);
  const noArea=await night([{name:'convoy-frames',reason:'no area'},{name:'fire-view',reason:'guards saved progress or pay'}],{size:'partial',frames:false,combat:false,scenarios:['smoke-extra']});
  assert.deepEqual(noArea.f.calls,['full','browser'],'a scenario with no area does not force the frame stage every night');
  assert.match(noArea.packet.sizeLine,/frames reused from/);
});
test('night report: a full night begins with its reason, and --full runs everything even when only notes changed',async()=>{
  const f=fixture(),packet=await runNight(opts(),f.deps);
  assert.equal(packet.size,'full');assert.match(f.files.get(`${root}/docs/board/checks/night-${date}.md`).split('\n')[0],/^Full night: a full check was asked for by hand, for a release\. Every suite, the frame check, combat balance and every browser scenario except the picture-only ones are checked\./);
  assert.deepEqual(f.calls,['full','frames','combat','browser']);
  assert.deepEqual(browserRow(packet).args.slice(0,2),['tools/run-browser-scenarios.mjs','--all']);
  const notesOnly=fixture({changed:['docs/board/STATUS.md']});
  const forced=await runNight({...opts(),full:true},notesOnly.deps);
  assert.equal(forced.size,'full');assert.match(forced.sizeLine,/asked for by hand, for a release/);
  assert.deepEqual(notesOnly.calls,['full','frames','combat','browser']);
});
test('night report: a night with nothing to check starts no job and records nothing that could pass a later commit',async()=>{
  const f=fixture({changed:['docs/board/STATUS.md','docs/board/looks/rustwall/sheet.jpg']});
  f.deps.reach=()=>{throw Error('notes need no suite lookup');};
  const result=await runNight(usual(),f.deps);
  assert.equal(result.size,'none');assert.equal(result.status,'none');
  assert.equal(f.calls.length,0);assert.deepEqual(f.copies,[]);
  assert.equal(f.files.has(`${root}/docs/board/checks/night-${date}.json`),false);
  assert.equal(f.metadata.some(args=>args[0]==='commit'),false,'no commit for a run-log line (rule 5)');
  assert.equal(f.files.has(root+'/docs/board/run-log.md'),false,'the integration folder stays clean: no run-log edit');
  const note=f.files.get(`${root}/.evidence/${date}/FAC-03/night/no-check.txt`);
  assert.match(note,/^- 12 October, night: no night check: nothing to check since bbbbbbbbb \(2 files changed; only notes, board files or files no suite reads\)\.\n$/);
  assert.equal(result.runLogLine+'\n',note);
});
test('night frames are rerun only for files of the timed scene or its code',()=>{
  const real=fileURLToPath(new URL('../',import.meta.url));
  const scene=['src/sim-driving.js','src/screen-menu.js','src/circuits/harbour-lights.js','tools/scenarios/frame-pacing.mjs'];
  const other=['docs/board/STATUS.md','tools/blender/hull_model.py','tools/test-full-check.mjs','package.json'];
  assert.deepEqual(realFrameScope(real,[...other,...scene]),scene);
});
test('a partial night pass is never a full-tier pass for a release',async()=>{
  const full={schema:1,date,source:head,status:'passed',size:'full'};
  assert.equal(nightIsFullTierPass(full),true);
  // Old rule: a night with known standing failures still counted. New rule: only a night whose checks all passed is cured.
  assert.equal(nightIsFullTierPass({...full,status:'standing'}),false);
  assert.equal(nightIsFullTierPass({...full,size:'partial'}),false);
  assert.equal(nightIsFullTierPass({...full,status:'failed'}),false);
  const {size:_ignored,...legacy}=full;
  assert.equal(nightIsFullTierPass(legacy),true,'a record from before nights had sizes was a full night');
  // The status page and the release question read the recorded size.
  const folder=await mkdtemp(join(tmpdir(),'duel-night-size-'));
  try {
    await mkdir(join(folder,'docs/board/checks'),{recursive:true});
    await writeFile(join(folder,'docs/board/checks',`night-${date}.json`),JSON.stringify({...full,size:'partial'}));
    const night=latestNight(folder,'2026-10-13T00:00:00Z');
    assert.equal(night.size,'partial');assert.equal(night.fullTierPass,false);assert.equal(night.result,'passed');
    await writeFile(join(folder,'docs/board/checks',`night-${date}.json`),JSON.stringify(full));
    assert.equal(latestNight(folder,'2026-10-13T00:00:00Z').fullTierPass,true);
    // How many nights ago it ran counts local days, as the night's own date does (QA-EVIDENCE-DATE-BOUNDARY).
    assert.equal(latestNight(folder,new Date(2026,9,13,23,59)).nights,Math.round((Date.UTC(2026,9,13)-Date.parse(date+'T00:00:00Z'))/86400000));
    assert.equal(latestNight(folder,new Date(2026,9,14,0,1)).nights,Math.round((Date.UTC(2026,9,14)-Date.parse(date+'T00:00:00Z'))/86400000));
  }finally {await rm(folder,{recursive:true,force:true});}
  // And a real partial night writes a record that says so.
  const f=fixture({changed:['src/lab/lab-tune.js'],planOptions:{size:'partial',frames:true,combat:false,scenarios:['smoke-extra']}});
  f.deps.reach=reachStub;f.deps.frameScope=files=>files;
  const packet=await runNight(usual(),f.deps);
  const record=JSON.parse(f.files.get(`${root}/docs/board/checks/night-${date}.json`));
  assert.equal(record.size,'partial');assert.equal(record.status,'passed');assert.equal(nightIsFullTierPass(record),false);
  assert.equal(packet.size,'partial');
});

test('a night that would start with too little room on the disk does not start, and says so',async()=>{
  const f=fixture(),written=[];
  const deps={...f.deps,freeBytes:async()=>NIGHT_FREE_BYTES-1,writeText:async(file,body)=>{written.push([file,body]);}};
  await assert.rejects(runNight(opts(),deps),/NOT RUN\. The disk has 10\.0 GB free and a night needs 10 GB/);
  assert.equal(f.copies.length,0);assert.equal(f.calls.length,0);
  assert.equal(written.length,1);
  assert.ok(written[0][0].endsWith('FAC-03/night/not-run.txt'));
  // Exactly enough room starts the night, and a disk that cannot be measured does not stop it.
  for(const free of [NIGHT_FREE_BYTES,NaN]) {
    const g=fixture(),packet=await runNight(opts(),{...g.deps,freeBytes:async()=>free});
    assert.equal(g.copies.filter(row=>row[0]==='create').length,1);
    assert.ok(packet.stages.length>0);
  }
});

// ---- QA-NIGHT-TIME-LIMIT: the night stops starting browser scenes in time to write its record ----
const carryRecord=(notRun,extra={})=>JSON.stringify({schema:1,status:'passed',source:previous,date:'2026-10-11',size:'full',
  stages:[{id:'browser',passed:true,...(notRun.length?{notRun,notRunReason:'stop-at'}:{})}],...extra});
const morningOf=f=>f.files.get(`${root}/docs/board/checks/night-${date}.md`);
const browserRow=packet=>packet.stages.find(row=>row.id==='browser');

test('QA-NIGHT-TIME-LIMIT: the time budget leaves room under the six hours Windows allows, and the plan carries it',()=>{
  assert.equal(NIGHT_BUDGET_MS,(5*60+15)*60*1000,'five hours and fifteen minutes');
  assert.ok(6*3600*1000-NIGHT_BUDGET_MS>=40*60*1000,'at least 40 minutes remain for a scene already running (the longest seen took 16) and for the record');
  const stopAt='2026-11-17T09:15:00.000Z';
  const stage=(extra={})=>nightPlan({date:'2026-11-16',root,previousSource:previous,stopAt,...extra}).at(-1);
  assert.deepEqual(stage().args.slice(-2),['--stop-at',stopAt]);
  assert.deepEqual(stage().args.slice(0,2),['tools/run-browser-scenarios.mjs','--all']);
  assert.deepEqual(stage({first:['lab-view','story-kogane']}).args.slice(1,4),['--all','--first','lab-view,story-kogane']);
  assert.deepEqual(stage({first:['lab-view']}).first,['lab-view']);
  for(const args of [stage().args,stage({first:['lab-view']}).args])
    assert.doesNotThrow(()=>parseSuiteArguments(args.slice(1)),'the runner accepts the arguments the night builds');
  const plain=nightPlan({date:'2026-11-16',root,previousSource:previous}).at(-1).args;
  assert.ok(!plain.includes('--stop-at')&&!plain.includes('--first'),'no stop time and nothing carried: the arguments are unchanged');
  // A partial night holds the carried scenes in its own list, so it never gets --first; it does get the stop time.
  const partial=nightPlan({date:'2026-11-16',root,size:'partial',frames:false,combat:false,scenarios:['lab-view','one'],stopAt,first:['lab-view']}).at(-1);
  assert.ok(!partial.args.includes('--first'));assert.deepEqual(partial.args.slice(1,3),['--scenarios','lab-view,one']);
  assert.deepEqual(partial.args.slice(-2),['--stop-at',stopAt]);
  for(const row of nightPlan({date:'2026-11-16',root,previousSource:previous,stopAt}).slice(0,3))
    assert.ok(!row.args.includes('--stop-at'),row.id+' stage is not given a stop time');
});
test('QA-NIGHT-TIME-LIMIT: the night gives the browser stage a stop time five hours fifteen after it started, and records it',async()=>{
  const f=fixture(),packet=await runNight(opts(),f.deps);
  const row=browserRow(packet);
  assert.deepEqual(row.args.slice(-2),['--stop-at',STOP_AT]);
  assert.equal(packet.stopAt,STOP_AT);
  assert.equal(Date.parse(packet.stopAt)-Date.parse(packet.started),(5*60+15)*60*1000);
  assert.equal(row.notRun,undefined,'a night that ran everything records nothing as not run');
  assert.ok(!morningOf(f).includes('time limit'));
});
// QA-NIGHT-LEAN (Kyle, 8 December 2026: five to seven hours of checks every day is too much).
test('QA-NIGHT-LEAN: a usual night stops starting scenes an hour and a half after it began',async()=>{
  assert.equal(USUAL_NIGHT_BUDGET_MS,90*60*1000,'an hour and a half');
  const f=fixture({changed:['src/lab/lab-tune.js'],planOptions:{size:'partial',frames:false,combat:false,scenarios:['smoke-extra']}});
  f.deps.reach=reachStub;f.deps.frameScope=()=>[];
  const packet=await runNight(usual(),f.deps);
  assert.equal(packet.size,'partial');assert.equal(packet.status,'passed',JSON.stringify(packet.failures));
  assert.equal(Date.parse(packet.stopAt)-Date.parse(packet.started),90*60*1000);
  assert.deepEqual(browserRow(packet).args.slice(-2),['--stop-at',USUAL_STOP_AT]);
});
test('QA-NIGHT-LEAN: a usual night runs the smoke set and the guards, not the suites that reach the change',async()=>{
  // This suite does not import run-tests.mjs itself: doing so would bring that tool's own reads within the lane picker's reach.
  const night=async count=>{
    const f=fixture({changed:['src/lab/lab-tune.js'],planOptions:{size:'partial',frames:false,combat:false,scenarios:['smoke-extra']}});
    f.deps.reach=()=>({suites:Array.from({length:count},(_,n)=>'tools/test-reach-'+n+'.mjs'),unreached:[],total:100});f.deps.frameScope=()=>[];
    const packet=await runNight(usual(),f.deps);
    assert.equal(packet.status,'passed',JSON.stringify(packet.failures));
    assert.ok(!packet.stages.find(row=>row.id==='full').args.some(arg=>arg.includes('test-reach-')),'no suite is named for reaching the change');
    return packet.sizeDetail.suites.picked;
  };
  const few=await night(1),many=await night(40);
  assert.equal(many,few,'the count does not grow with the suites that reach the change');
  assert.ok(few>0&&few<20,'the smoke set and the guards alone: '+few);
});
test('QA-NIGHT-LEAN: a scene picked only because its wide area changed waits for Saturday',async()=>{
  const f=fixture({changed:['src/lab/lab-tune.js'],planOptions:{size:'partial',frames:false,combat:false,scenarios:['saves','own-file','main']}});
  f.deps.reach=reachStub;f.deps.frameScope=()=>[];
  f.deps.scenarioNames=async()=>['saves','area-only','own-file','main'];
  f.deps.scenarioSelection=async()=>[{name:'saves',reason:'guards saved progress or pay'},{name:'area-only',reason:'area changed'},
    {name:'own-file',reason:'scenario or helper changed'},{name:'main',reason:'plays the main game'}];
  const packet=await runNight(usual(),f.deps);
  assert.deepEqual(browserRow(packet).args.slice(1,3),['--scenarios','saves,own-file,main']);
  assert.match(packet.sizeLine,/; \d+ of 100 suites, 3 of 4 browser scenarios, /);
});
test('QA-NIGHT-TIME-LIMIT: scenes the newest earlier record left not run go first tonight, and the note says so',async()=>{
  const f=fixture({planOptions:{first:['lab-view']},browserPatch:{count:2,passed:2,rows:[{name:'lab-view',passed:true},{name:'smoke-extra',passed:true}]}});
  f.files.set(`${root}/docs/board/checks/night-2026-10-11.json`,carryRecord(['lab-view']));
  f.deps.scenarioNames=async()=>['smoke-extra','lab-view'];
  const packet=await runNight(opts(),f.deps);
  assert.equal(packet.status,'passed',JSON.stringify(packet.failures));
  const row=browserRow(packet);
  assert.deepEqual(row.args.slice(1,4),['--all','--first','lab-view']);
  assert.deepEqual(row.first,['lab-view']);
  assert.deepEqual(packet.carriedOver,{from:'2026-10-11',names:['lab-view']});
  assert.match(morningOf(f),/The night of 2026-10-11 could not start 1 browser scene for lack of time, so this night ran it first: lab-view\./);
  // The same night with the order wrong (the carried scene last) is refused.
  const wrong=fixture({planOptions:{first:['lab-view']},browserPatch:{count:2,passed:2,rows:[{name:'smoke-extra',passed:true},{name:'lab-view',passed:true}]}});
  wrong.files.set(`${root}/docs/board/checks/night-2026-10-11.json`,carryRecord(['lab-view']));
  wrong.deps.scenarioNames=async()=>['smoke-extra','lab-view'];
  const refused=await runNight(opts(),wrong.deps);
  assert.equal(refused.status,'failed');assert.ok(refused.failures.some(item=>item.name==='browser'));
});
test('QA-NIGHT-TIME-LIMIT: only the newest earlier record is read; scenes that no longer exist and tonight\'s own record are ignored',async()=>{
  const names=async()=>['smoke-extra','lab-view'];
  // An older record with scenes left over does not count when the newest earlier record has none.
  const older=fixture();older.deps.scenarioNames=names;
  older.deps.listNightFiles=async()=>['night-2026-10-09.json','night-2026-10-11.json',`night-${date}.json`];
  older.files.set(`${root}/docs/board/checks/night-2026-10-09.json`,carryRecord(['lab-view'],{date:'2026-10-09'}));
  older.files.set(`${root}/docs/board/checks/night-2026-10-11.json`,carryRecord([]));
  older.files.set(`${root}/docs/board/checks/night-${date}.json`,carryRecord(['lab-view'],{date}));
  const packet=await runNight(opts(),older.deps);
  assert.equal(packet.carriedOver,undefined);assert.ok(!browserRow(packet).args.includes('--first'));
  // A scene that has been removed since is dropped, so the runner is not handed an unknown name.
  const gone=fixture({planOptions:{first:['lab-view']},browserPatch:{count:2,passed:2,rows:[{name:'lab-view',passed:true},{name:'smoke-extra',passed:true}]}});
  gone.files.set(`${root}/docs/board/checks/night-2026-10-11.json`,carryRecord(['lab-view','removed-long-ago']));
  gone.deps.scenarioNames=names;
  const kept=await runNight(opts(),gone.deps);
  assert.deepEqual(kept.carriedOver.names,['lab-view']);assert.equal(kept.status,'passed',JSON.stringify(kept.failures));
  // A record that cannot be read leaves nothing to carry, and the night still runs.
  const broken=fixture({lastGreen:false});broken.files.set(`${root}/docs/board/checks/night-2026-10-11.json`,'{not json');
  broken.deps.listNightFiles=async()=>['night-2026-10-11.json'];
  assert.equal((await runNight(opts(),broken.deps)).carriedOver,undefined);
});
test('QA-NIGHT-TIME-LIMIT: a partial night adds the carried scenes to its scenario list, ahead of its own',async()=>{
  const f=fixture({changed:['src/lab/lab-tune.js'],planOptions:{size:'partial',frames:false,combat:false,scenarios:['lab-view','smoke-extra']},
    browserPatch:{count:2,passed:2,rows:[{name:'lab-view',passed:true},{name:'smoke-extra',passed:true}]}});
  // The newest night left a scene unrun; the usual night compares with it (the base is the newest record) and runs that scene first.
  f.files.set(`${root}/docs/board/checks/night-2026-10-11.json`,carryRecord(['lab-view'],{stages:[{id:'browser',passed:true,notRun:['lab-view'],notRunReason:'stop-at'},{id:'frames',passed:true}]}));
  f.files.set(`${root}/docs/board/checks/night-2026-10-10.json`,JSON.stringify({schema:1,status:'passed',source:merge,date:'2026-10-10',size:'full'}));
  f.deps.listNightFiles=async()=>['night-2026-10-10.json','night-2026-10-11.json'];
  f.deps.reach=reachStub;f.deps.frameScope=()=>[];f.deps.scenarioNames=async()=>['smoke-extra','lab-view'];
  const packet=await runNight(usual(),f.deps);
  assert.equal(packet.size,'partial');assert.equal(packet.status,'passed',JSON.stringify(packet.failures));
  assert.deepEqual(browserRow(packet).args.slice(1,3),['--scenarios','lab-view,smoke-extra']);
  assert.ok(!browserRow(packet).args.includes('--first'));
  // QA-NIGHT-LEAN. Old rule: a usual night had the full night's five hours and a quarter. New rule: an hour and a half.
  assert.deepEqual(browserRow(packet).args.slice(-2),['--stop-at',USUAL_STOP_AT]);
});
test('QA-NIGHT-TIME-LIMIT: scenes not run for time are kept in the record, are neither a pass nor a failure, and are named in the note',async()=>{
  const f=fixture({browserPatch:{count:2,passed:1,failed:0,rows:[{name:'smoke-extra',passed:true}],notRun:['other'],notRunReason:'stop-at'}});
  f.deps.scenarioNames=async()=>['smoke-extra','other'];f.deps.scenarioSelection=async()=>[{name:'smoke-extra'},{name:'other'}];
  const packet=await runNight(opts(),f.deps);
  assert.equal(packet.status,'passed',JSON.stringify(packet.failures));
  assert.deepEqual(packet.failures,[],'not run is not a failure');
  const row=browserRow(packet);
  assert.equal(row.passed,true);assert.deepEqual(row.passedNames,['smoke-extra'],'not run is not a pass');
  assert.deepEqual(row.notRun,['other']);assert.equal(row.notRunReason,'stop-at');
  const record=JSON.parse(f.files.get(`${root}/docs/board/checks/night-${date}.json`));
  assert.deepEqual(record.stages.find(item=>item.id==='browser').notRun,['other']);
  assert.match(morningOf(f),/The night reached its time limit before 1 browser scene could start: other\. Those scenes are neither passed nor failed, they run first on the next night, and a night with scenes not run is not a full-tier pass for a release\./);
  assert.ok(morningOf(f).trim().split('\n').length<20);
  // A full night that passed, but left scenes unrun, is not a full-tier pass for a release; the same night with none unrun is.
  assert.equal(nightIsFullTierPass(record),false);
  assert.equal(nightIsFullTierPass({...record,stages:record.stages.map(item=>item.id==='browser'?{...item,notRun:[]}:item)}),true);
  assert.equal(nightIsFullTierPass({...record,stages:[]}),true);
  // The next night reads that record: the unrun scene goes first.
  const next=fixture({planOptions:{first:['other']},browserPatch:{count:2,passed:2,rows:[{name:'other',passed:true},{name:'smoke-extra',passed:true}]}});
  next.files.set(`${root}/docs/board/checks/night-2026-10-11.json`,JSON.stringify({...record,source:previous,date:'2026-10-11'}));
  next.deps.scenarioNames=async()=>['smoke-extra','other'];next.deps.scenarioSelection=async()=>[{name:'smoke-extra'}];
  const second=await runNight(opts(),next.deps);
  assert.equal(second.status,'passed',JSON.stringify(second.failures));
  assert.deepEqual(second.carriedOver.names,['other']);
});
test('QA-NIGHT-TIME-LIMIT: a browser summary that disagrees with its own not-run list fails the stage',async()=>{
  const bad=[
    ['a reason is missing',{notRun:['other']}],
    ['an unknown scene is listed',{notRun:['ghost'],notRunReason:'stop-at',count:2,passed:2,rows:[{name:'smoke-extra',passed:true},{name:'other',passed:true}]}],
    ['a scene is both run and not run',{notRun:['other'],notRunReason:'stop-at',count:2,passed:2,rows:[{name:'smoke-extra',passed:true},{name:'other',passed:true}]}],
    ['a scene is missing without being listed',{count:2,passed:1,rows:[{name:'smoke-extra',passed:true}]}],
    ['a scene is listed twice',{notRun:['other','other'],notRunReason:'stop-at',count:2,passed:1,rows:[{name:'smoke-extra',passed:true}]}]];
  for(const [why,patch] of bad) {
    const f=fixture({browserPatch:{count:2,passed:1,rows:[{name:'smoke-extra',passed:true}],...patch}});
    f.deps.scenarioNames=async()=>['smoke-extra','other'];f.deps.scenarioSelection=async()=>[{name:'smoke-extra'},{name:'other'}];
    const packet=await runNight(opts(),f.deps);
    assert.equal(packet.status,'failed',why);assert.ok(packet.failures.some(item=>item.name==='browser'),why);
  }
});
test('QA-NIGHT-TIME-LIMIT: the note names the first ten scenes not run and counts the rest',()=>{
  const names=Array.from({length:13},(_,index)=>'scene-'+String.fromCharCode(97+index));
  const lines=timeLimitLines({stopAt:STOP_AT,stages:[{id:'browser',notRun:names}],carriedOver:{from:'2026-10-11',names:['lab-view','lab-walk']}});
  assert.equal(lines.length,2);
  assert.match(lines[0],/^The night of 2026-10-11 could not start 2 browser scenes for lack of time, so this night ran them first: lab-view and lab-walk\.$/);
  assert.match(lines[1],/^The night reached its time limit before 13 browser scenes could start: scene-a, scene-b, scene-c, scene-d, scene-e, scene-f, scene-g, scene-h, scene-i, scene-j and 3 more\. /);
  assert.deepEqual(timeLimitLines({stages:[{id:'browser'}]}),[]);
});
test('QA-NIGHT-TIME-LIMIT: the status page does not call a night with scenes not run a full-tier pass',async()=>{
  const folder=await mkdtemp(join(tmpdir(),'duel-night-notrun-'));
  try {
    await mkdir(join(folder,'docs/board/checks'),{recursive:true});
    const record={schema:1,date,source:head,status:'passed',size:'full',stages:[{id:'browser',passed:true,notRun:['a','b'],notRunReason:'stop-at'}]};
    await writeFile(join(folder,'docs/board/checks',`night-${date}.json`),JSON.stringify(record));
    const night=latestNight(folder,'2026-10-13T00:00:00Z');
    assert.equal(night.fullTierPass,false);assert.equal(night.notRun,2);assert.equal(night.result,'passed');
    await writeFile(join(folder,'docs/board/checks',`night-${date}.json`),JSON.stringify({...record,stages:[{id:'browser',passed:true}]}));
    const clean=latestNight(folder,'2026-10-13T00:00:00Z');
    assert.equal(clean.fullTierPass,true);assert.equal(clean.notRun,undefined);
  }finally {await rm(folder,{recursive:true,force:true});}
});

// ---- QA-NIGHT-CARRY-FAILURES: a night's failed browser scenes and suites run again the next night ----
// The newest earlier record: a failed scene, a failed shard, a failed suite that has since been removed, frame-pacing
// (which runs only with the frame check) and a scene left for time. Its frame check passed, so a usual night reuses it.
const failedRecord=(extra={})=>JSON.stringify({schema:1,status:'failed',source:previous,date:'2026-10-11',size:'partial',
  failures:[{name:'full: tools/test-a.mjs [2/4]',error:'one'},{name:'full: tools/test-gone.mjs',error:'two'},{name:'frames',error:'three'},
    {name:'browser: lab-view',error:'four'},{name:'browser: frame-pacing',error:'five'}],
  stages:[{id:'full',passed:false,failureNames:['full: tools/test-a.mjs [2/4]','full: tools/test-gone.mjs']},{id:'frames',passed:true},
    {id:'browser',passed:false,failureNames:['browser: lab-view','browser: frame-pacing'],notRun:['other'],notRunReason:'stop-at'}],...extra});
const carryNight=(options)=>{
  const f=fixture(options);
  f.files.set(`${root}/docs/board/checks/night-2026-10-11.json`,failedRecord());
  f.deps.reach=reachStub;f.deps.frameScope=()=>[];
  f.deps.scenarioNames=async()=>['smoke-extra','lab-view','other','frame-pacing'];
  f.deps.suiteNames=async()=>['tools/test-a.mjs','tools/test-b.mjs'];
  return f;
};
const fullRow=packet=>packet.stages.find(row=>row.id==='full');
const usualCarry={size:'partial',frames:false,combat:false,scenarios:['other','lab-view','smoke-extra'],also:['tools/test-a.mjs']};

test('QA-NIGHT-CARRY-FAILURES: a record\'s failed scenes and suites come from its failures and its stages, a shard counting as its suite',()=>{
  assert.deepEqual(nightFailures(JSON.parse(failedRecord())),
    {scenes:['lab-view','frame-pacing'],suites:['tools/test-a.mjs','tools/test-gone.mjs']});
  assert.deepEqual(nightFailures({stages:[{id:'browser',failureNames:['browser: other']}]}),{scenes:['other'],suites:[]},
    'a stage\'s own names count when the failure list holds only the stage');
  assert.deepEqual(nightFailures({failures:[{name:'frames: deep-frames'},{name:'context'},null,{name:7}]}),{scenes:[],suites:[]},
    'frame-stage failures and failures of the night itself are not carried');
  assert.deepEqual(nightFailures({}),{scenes:[],suites:[]});
  assert.deepEqual(carriedFailureLines({carriedOver:{from:'2026-10-11',names:['other']}}),[],'scenes left for time alone add no line');
});
test('QA-NIGHT-CARRY-FAILURES: the usual night runs the failed scenes after the scenes left for time, and adds the failed suites to its pick',async()=>{
  const f=carryNight({changed:['src/lab/lab-tune.js'],planOptions:usualCarry,
    fullResults:[{label:'tools/test-a.mjs',passed:true},{label:'tools/test-b.mjs',passed:true}],
    browserPatch:{count:3,passed:3,rows:[{name:'other',passed:true},{name:'lab-view',passed:true},{name:'smoke-extra',passed:true}]}});
  const packet=await runNight(usual(),f.deps);
  assert.equal(packet.size,'partial');assert.equal(packet.status,'passed',JSON.stringify(packet.failures));
  assert.deepEqual(browserRow(packet).args.slice(1,3),['--scenarios','other,lab-view,smoke-extra'],
    'frame-pacing waits for a night that runs the frame check');
  const suiteArgs=fullRow(packet).args;
  assert.deepEqual(suiteArgs.slice(0,5),['tools/run-tests.mjs','--tier','night','--since','HEAD']);
  assert.deepEqual(suiteArgs.filter((arg,n)=>suiteArgs[n-1]==='--also'),['tools/test-a.mjs'],'the removed suite is dropped before the runner is asked');
  assert.deepEqual(packet.carriedOver,{from:'2026-10-11',names:['other'],failedScenes:['lab-view'],failedSuites:['tools/test-a.mjs']});
  assert.deepEqual(browserRow(packet).carried,{passed:['lab-view'],failed:[]});
  assert.deepEqual(fullRow(packet).carried,{passed:['tools/test-a.mjs'],failed:[]});
  assert.match(morningOf(f),/The night of 2026-10-11 could not start 1 browser scene for lack of time, so this night ran it first: other\./);
  assert.match(morningOf(f),/The night of 2026-10-11 had 1 failed browser scene and 1 failed suite, so this night ran them again\. Passed again: lab-view and tools\/test-a\.mjs\./);
  const record=JSON.parse(f.files.get(`${root}/docs/board/checks/night-${date}.json`));
  assert.deepEqual(record.carriedOver.failedSuites,['tools/test-a.mjs']);
  assert.deepEqual(nightFailures(record),{scenes:[],suites:[]},'a night where they passed carries nothing to the next');
});
test('QA-NIGHT-CARRY-FAILURES: the note says which failed again and which were not run, and what failed again is carried on',async()=>{
  const f=carryNight({changed:['src/lab/lab-tune.js'],planOptions:usualCarry,
    fullResults:[{label:'tools/test-a.mjs [1/4]',passed:true},{label:'tools/test-a.mjs [2/4]',passed:false},{label:'tools/test-b.mjs',passed:true}],
    browserPatch:{count:3,passed:2,rows:[{name:'other',passed:true},{name:'smoke-extra',passed:true}],notRun:['lab-view'],notRunReason:'stop-at'}});
  const packet=await runNight(usual(),f.deps);
  assert.equal(packet.status,'failed');
  assert.deepEqual(fullRow(packet).carried,{passed:[],failed:['tools/test-a.mjs']},'one failed shard fails the suite');
  assert.match(morningOf(f),/so this night ran them again\. Failed again: tools\/test-a\.mjs; not run: lab-view\./);
  const record=JSON.parse(f.files.get(`${root}/docs/board/checks/night-${date}.json`));
  assert.deepEqual(nightFailures(record).suites,['tools/test-a.mjs']);
  assert.deepEqual(record.stages.find(item=>item.id==='browser').notRun,['lab-view'],'the scene not run is carried as one left for time');
});
test('QA-NIGHT-CARRY-FAILURES: a full night runs the failed scenes first and reports the failed suites, which it runs anyway',async()=>{
  const f=carryNight({planOptions:{first:['other','lab-view','frame-pacing']},
    fullResults:[{label:'tools/test-a.mjs',passed:true},{label:'tools/test-b.mjs',passed:true}],
    browserPatch:{count:4,passed:4,rows:['other','lab-view','frame-pacing','smoke-extra'].map(name=>({name,passed:true}))}});
  f.deps.scenarioSelection=async()=>[{name:'smoke-extra'}];
  const packet=await runNight(opts(),f.deps);
  assert.equal(packet.size,'full');assert.equal(packet.status,'passed',JSON.stringify(packet.failures));
  assert.deepEqual(browserRow(packet).args.slice(1,4),['--all','--first','other,lab-view,frame-pacing']);
  assert.ok(!fullRow(packet).args.includes('--also'),'the full tier already runs every suite');
  assert.deepEqual(packet.carriedOver.failedSuites,['tools/test-a.mjs']);
  assert.match(morningOf(f),/had 2 failed browser scenes and 1 failed suite, so this night ran them again\. Passed again: lab-view, frame-pacing and tools\/test-a\.mjs\./);
});

// ---- QA-NIGHT-TIME-LIMIT part 2: the night tests the impact of what was built, not everything ----
test('QA-NIGHT-IMPACT: the usual night compares with the newest night record, whatever its result, and keeps the last green night for blame',async()=>{
  const f=fixture({changed:['src/lab/lab-tune.js'],planOptions:{size:'partial',frames:false,combat:false,scenarios:['smoke-extra']}});
  f.files.set(`${root}/docs/board/checks/night-2026-10-11.json`,JSON.stringify({schema:1,status:'failed',source:previous,date:'2026-10-11',size:'partial',stages:[{id:'frames',passed:true}]}));
  f.files.set(`${root}/docs/board/checks/night-2026-10-10.json`,JSON.stringify({schema:1,status:'passed',source:merge,date:'2026-10-10',size:'full'}));
  f.deps.listNightFiles=async()=>['night-2026-10-10.json','night-2026-10-11.json'];
  f.deps.reach=reachStub;f.deps.frameScope=()=>[];
  const compared=[],original=f.deps.changedFiles;
  f.deps.changedFiles=async(from,to)=>{compared.push(from);return original(from,to);};
  const packet=await runNight(usual(),f.deps);
  assert.equal(packet.status,'passed',JSON.stringify(packet.failures));
  assert.equal(compared[0],previous,'the files changed since the newest record, which failed');
  assert.equal(packet.sizeDetail.base,previous,'the record says which night it compared with');
  assert.equal(packet.lastGreen,merge,'the last green night is still named, for the first-merge note');
  assert.deepEqual(packet.stages.find(row=>row.id==='full').args.slice(0,5),['tools/run-tests.mjs','--tier','night','--since','HEAD']);
  // With no record at all the night is full, and it compares with nothing.
  const first=fixture({lastGreen:false});
  const firstNight=await runNight(usual(),first.deps);
  assert.equal(firstNight.size,'full');assert.match(firstNight.sizeLine,/no earlier night is on record/);
  assert.equal(firstNight.sizeDetail.base,null);
});
test('QA-NIGHT-IMPACT: a full night leaves the picture-only scenes out of its scenario list and does not carry one over',async()=>{
  const names=['smoke-extra','look-dace','art-source-rustwall'];
  const f=fixture();f.deps.scenarioNames=async()=>names;
  f.files.set(`${root}/docs/board/checks/night-2026-10-11.json`,carryRecord(['look-dace']));
  const packet=await runNight(opts(),f.deps);
  assert.equal(packet.status,'passed',JSON.stringify(packet.failures));
  assert.equal(packet.carriedOver,undefined,'a picture-only scene is not carried into a full night, which leaves it out');
  assert.ok(!browserRow(packet).args.includes('--first'));
  assert.deepEqual(browserRow(packet).args.slice(1,2),['--all']);
  // The usual night does carry it: it ran under its own list.
  const usualNight=fixture({changed:['src/lab/lab-tune.js'],planOptions:{size:'partial',frames:false,combat:false,scenarios:['look-dace','smoke-extra']},
    browserPatch:{count:2,passed:2,rows:[{name:'look-dace',passed:true},{name:'smoke-extra',passed:true}]}});
  usualNight.files.set(`${root}/docs/board/checks/night-2026-10-11.json`,carryRecord(['look-dace'],{stages:[{id:'browser',passed:true,notRun:['look-dace'],notRunReason:'stop-at'},{id:'frames',passed:true}]}));
  usualNight.deps.reach=reachStub;usualNight.deps.frameScope=()=>[];usualNight.deps.scenarioNames=async()=>names;
  const second=await runNight(usual(),usualNight.deps);
  assert.equal(second.status,'passed',JSON.stringify(second.failures));
  assert.deepEqual(second.carriedOver.names,['look-dace']);
});
test('QA-NIGHT-IMPACT: the usual night picks suites the way a lane does, so a changed shared file does not ask for every suite',()=>{
  const real=fileURLToPath(new URL('../',import.meta.url));
  // One lookup over the real suites: a feature-switch change and a shared game file change, with a note that reaches nothing.
  const reach=realReach(real,['src/feature-flags.js','src/game.js','docs/board/STATUS.md']);
  assert.ok(reach.suites.includes('tools/test-feature-flags.mjs'),'a feature-switch change picks the suites that own it');
  assert.ok(reach.suites.length<reach.total/4,'and not every suite: '+reach.suites.length+' of '+reach.total);
});
