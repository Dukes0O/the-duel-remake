// Full check: installed tools run serially on one detached source commit.
// Importing this module never starts jobs, installs a task, rewrites or pushes.
import { spawn, spawnSync } from 'node:child_process';
import {gate} from './laptop-turn.mjs';
import { appendFile, mkdir, mkdtemp, readFile, readdir, writeFile, rmdir, statfs } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { discoverSuites, localDependencies, readsPath, suitesForChanges, wideSuitesForChanges, SMOKE_SUITES, LANE_GUARDS } from './run-tests.mjs';
import { nightNotRun } from './build-status.mjs';
import { evidenceDate } from './evidence-date.mjs';
import { FRAME_STAGE_SCENARIOS, PICTURE_ONLY_SCENARIOS } from './run-browser-scenarios.mjs';


const ROOT=resolve(fileURLToPath(new URL('../',import.meta.url)));
const path=(...parts)=>join(...parts).replaceAll('\\','/');
// A night writes about 4 GB of pictures and a copy of the source. On 28 October 2026 a full C: ended with the browser
// clearing saved careers, so a night that would start with less room than this does not start.
export const NIGHT_FREE_BYTES=10*2**30;
// QA-NIGHT-TIME-LIMIT. Windows stops the night task six hours after it starts, and a stopped night writes no record
// (6 and 7 December 2026). The browser stage is therefore told to start no scene after this much time has passed since
// the night began. The longest single scene seen so far took about 16 minutes (machine-borer on 7 December, while merge
// checks shared the laptop). A scene already running at the stop time is allowed to finish, so the 45 minutes left over
// cover that scene with room to spare, and also the record, the morning note, the status page and the cleanup.
export const NIGHT_BUDGET_MS=(5*60+15)*60*1000;
// QA-NIGHT-LEAN (Kyle, 8 December 2026: five to seven hours of checks every day is too much). A usual night starts no browser
// scene after an hour and a half; what it could not start runs first the next night, and Saturday's full night runs everything.
export const USUAL_NIGHT_BUDGET_MS=90*60*1000;
const usage='Usage: node tools/full-check.mjs --idle-awake --no-push [--date YYYY-MM-DD] [--strict] [--full]';
const commitPattern=/^[a-f0-9]{40}$/;
// QA-NIGHT-SIZED, then QA-NIGHT-TIME-LIMIT part 2 (Kyle, 7 December 2026: the night tests the impact of what was built, not
// everything), then QA-NIGHT-LEAN (Kyle, 8 December 2026). The night is full only on Saturday, when asked for by hand (--full or
// --strict) or when no earlier night is on record. Every other night is the usual night. The builder already ran the suites and
// scenes that reach each change when its card merged, so on the usual night this tool runs only what a player meets every day
// (the smoke set, the guards, the scenes that guard saves and pay, the main game), the scenes whose own files changed, and what
// failed or was left for time the night before. The files changed since the newest night record decide only whether it runs.
// These paths are built with path() on purpose: a whole path written out as text is read by the lane picker as a file this
// tool reads, which would pick this tool's suite for every edit to a document.
const under=(folder,names)=>names.map(name=>path(folder,name));
const gameFile=file=>/^(?:src|public)\//.test(file)||/^index\.html$/.test(file)||/\.css$/.test(file);
// Combat balance runs on a partial night only when one of these changed.
const combatFile=file=>/^src\/(?:arsenal|arena)\//.test(file)||/^src\/combat-[^/]*\.js$/.test(file);
// Notes, the board, run logs and review sheets never reach a suite.
const noteFile=file=>/^docs\//.test(file)||/\.md$/i.test(file);
// The timed scene and its code: what the browser game loads, plus the frame scenarios themselves.
const FRAME_ENTRIES=Object.freeze([path('src','main.js'),path('tools','browser-harness.mjs'),
  ...under(path('tools','scenarios'),['frame-pacing.mjs','tremblant-snow.mjs','tremblant-views.mjs'])]);
const FRAME_FILES=Object.freeze(['index.html',path('tools','vite-qa.config.js')]);
// QA-NIGHT-TIMING-ALONE: the frame stage runs the three Tremblant/Harbour frame recipes and then the scenarios that
// time frames and so need the laptop alone (the one list is FRAME_STAGE_SCENARIOS in run-browser-scenarios.mjs).
const FRAME_STAGE_NAMES=Object.freeze(['frame-pacing','tremblant-snow','tremblant-views',...FRAME_STAGE_SCENARIOS]);
// The browser stage never runs those scenarios, so its expected names leave them out.
export const browserStageNames=names=>names.filter(name=>!FRAME_STAGE_SCENARIOS.includes(name));
// A failed row with a plain error message was measured; a timeout, crash or refusal was not.
const measuredScenarioFailure=item=>!item.passed&&typeof item.error==='string'&&item.error.trim()&&!/timed? ?out|timeout|crash|terminated|refused/i.test(item.error);
const RUN_LOG=path('docs','board','run-log.md');
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
// The night's evidence folder takes its date from the shared clock (evidence-date.mjs): the laptop's local date.
const localDate=evidenceDate;
export function parseNightArguments(args=[]) {
  const options={idleAwake:false,noPush:false,date:localDate()},seen=new Set();
  for(let index=0;index<args.length;index++) {
    const arg=args[index];if(seen.has(arg))throw Error(usage);seen.add(arg);
    if(arg==='--strict')options.strict=true;
    else if(arg==='--full')options.full=true;
    else if(arg==='--idle-awake')options.idleAwake=true;
    else if(arg==='--no-push')options.noPush=true;
    else if(arg==='--date') {
      const date=args[++index];
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||new Date(date+'T12:00:00Z').toISOString().slice(0,10)!==date)throw Error(usage);
      options.date=date;
    }else throw Error(usage);
  }
  if(!options.idleAwake||!options.noPush)throw Error(usage);
  return options;
}
// A full night runs every suite and every browser scenario except the picture-only ones. The usual night (size 'partial') runs
// the smoke set, the replay and world-signature guards and the suites named in `also`, the named browser scenarios, and the
// frame and combat stages only when `frames` or `combat` is true. `scenarios` is the exact list for the usual night.
// `stopAt` (an ISO time) is the time after which the browser stage starts no new scene. `first` lists the scenes the
// last night could not run for time or saw fail; a full night runs them first (a partial night has them in its `scenarios`
// list). `also` lists the suites the last night saw fail, which the usual night adds to its pick (a full night runs them all).
export function nightPlan({root=ROOT,date=localDate(),evidence=path(root,'.evidence',date,'FAC-03','night'),
  size='full',frames=true,combat=true,scenarios=null,stopAt=null,first=[],also=[]}={}) {
  const frameDir=path(evidence,'frames'),browserDir=path(evidence,'browser');
  const partial=size==='partial';
  const stages=[
    // QA-NIGHT-LEAN: the usual night asks the night tier for what changed since HEAD. The copy is a clean checkout of HEAD, so
    // nothing counts as changed, and the pick is the smoke set, the replay and world-signature guards and the `also` suites.
    partial?{id:'full',tier:'night',args:['tools/run-tests.mjs','--tier','night','--since','HEAD','--jobs','4','--keep-going',
      ...also.flatMap(suite=>['--also',suite]),'--json']}
      :{id:'full',tier:'full',args:['tools/run-tests.mjs','--tier','full','--jobs','4','--keep-going','--json']},
    {id:'frames',args:['tools/run-browser-scenarios.mjs','--scenarios',FRAME_STAGE_NAMES.join(','),
      '--timing-only','--headed','--jobs','1','--output-dir',frameDir],
      env:{DUEL_NIGHT_FRAMES:'1',DUEL_NIGHT_IDLE_AWAKE:'1'},packet:path(frameDir,'frame-pacing','frame-pacing.json'),
      suitePacket:path(frameDir,'summary.json'),timingPackets:[
        {name:'tremblant-snow',packet:path(frameDir,'tremblant-snow','tremblant-snow-frame-pacing.json')},
        {name:'tremblant-views',packet:path(frameDir,'tremblant-views','tremblant-frame-pacing.json')}]},
    {id:'combat',args:['tools/combat-balance.mjs','--check']},
    // The runner drains this pool, then runs REALTIME_SCENARIOS one at a time. QA-NIGHT-POOL (1 December 2026): three
    // browsers, not four, on trial; on 1 December eight scenarios failed at four and passed alone.
    // at its end. Their real sound/keyboard/frame assertions stay unchanged.
    {id:'browser',scenarios:partial?scenarios:null,first:partial?[]:first,
      args:['tools/run-browser-scenarios.mjs',...(partial?['--scenarios',(scenarios||[]).join(',')]:['--all']),
        ...(!partial&&first.length?['--first',first.join(',')]:[]),'--jobs','3','--output-dir',browserDir,...(stopAt?['--stop-at',stopAt]:[])],
      env:{DUEL_NIGHT_FRAME_REUSE:'1',DUEL_NIGHT_FRAME_PACKET:path(frameDir,'frame-pacing','frame-pacing.json')},
      packet:path(browserDir,'summary.json')}
  ].filter(row=>!partial||(row.id==='frames'?frames:row.id==='combat'?combat:row.id==='browser'?scenarios?.length>0:true));
  return stages.map(row=>({...row,log:path(evidence,row.id+'.log')}));
}
export function validateFramePacket(packet,{warn=()=>{}}={}) {
  if(packet?.schema!==1||packet.mode!=='night-simple'||packet.reports?.length!==2)
    throw Error('Missing complete simple night frame packet.');
  // Load warnings describe the measured packet even if a frame verdict fails.
  for(const [index,quality]of ['High','Performance'].entries()) {
    const row=packet.reports[index];
    if(row?.quality===quality&&Number.isFinite(row.constructionMs)&&row.constructionMs>5000)
      warn(`${quality}: full first-race load ${row.constructionMs} ms exceeds 5000 ms (warning only).`);
  }
  for(const [index,quality]of ['High','Performance'].entries()) {
    const row=packet.reports[index];
    if(row.quality!==quality||row.course!=='harbour-lights'||row.cars!==8||row.night!==true||
      row.frames!==120||row.headed!==true||row.visible!==true||row.memoryOnlySaves!==true||
      row.appRunning!==true||row.rearView!=='ready'||!Number.isFinite(row.countdownBefore)||
      !Number.isFinite(row.countdownAfter)||row.countdownAfter<=row.countdownBefore||
      !Number.isFinite(row.p95)||row.p95<=0||row.p95>18.5||
      !Number.isFinite(row.worldBuildMs)||row.worldBuildMs<0||row.worldBuildMs>=1000||
      !Number.isFinite(row.constructionMs)||row.constructionMs<0)
      throw Error(`${quality}: real eight-car night frames require delivered p95 <=18.5 ms, finite world build <1000 ms and finite full first-race load.`);
  }
  return packet;
}
export async function runChild(executable,args,{cwd,env=process.env,logPath,
  appendText=appendFile,spawnImpl=spawn}={}) {
  let stdout='',stderr='',writes=Promise.resolve(),child,childError=false;
  const logErrors=[];
  const record=(kind,text)=>{
    if(kind==='stdout')stdout+=text;else stderr+=text;
    // Attach rejection handling now, while the child is still alive. Keep
    // every later write queued, then report the error after close and drain.
    if(logPath)writes=writes.then(()=>appendText(logPath,kind==='stderr'?'[stderr] '+text:text))
      .catch(error=>{logErrors.push(error.message);});
  };
  let exitCode;
  try {
    child=spawnImpl(executable,args,{cwd,env,stdio:['ignore','pipe','pipe'],shell:false,windowsHide:true});
    child.stdout?.setEncoding('utf8');child.stderr?.setEncoding('utf8');
    child.stdout?.on('data',text=>record('stdout',text));
    child.stderr?.on('data',text=>record('stderr',text));
    exitCode=await new Promise(done=>{
      child.on('error',error=>{childError=true;record('stderr',error.message+'\n');});
      child.once('close',(code,signal)=>{
        if(signal)record('stderr',`Terminated by ${signal}\n`);
        done(childError?1:code??1);
      });
    });
  }catch(error){record('stderr',error.message+'\n');exitCode=1;}
  await writes;
  if(logErrors.length){exitCode=exitCode||1;stderr+='Log append failed: '+logErrors.join('; ')+'\n';}
  return {exitCode,stdout,stderr};
}
function gitCommand(args,root) {
  const child=spawnSync('git',args,{cwd:root,encoding:'utf8',shell:false,windowsHide:true});
  if(child.error||child.status!==0)throw Error(child.error?.message||child.stderr||'Git read failed.');
  return child.stdout;
}
// Count actual foreign job trees, not their Blender or harness descendants.
export function heavyProcesses(rows,self=process.pid) {
  const byPid=new Map(rows.map(row=>[row.pid,row]));
  const ancestors=pid=>{const found=new Set();while(byPid.has(pid)&&!found.has(pid)){found.add(pid);pid=byPid.get(pid).parent;}return found;};
  const own=ancestors(self);
  const heavy=rows.filter(row=>!own.has(row.pid)&&!ancestors(row.pid).has(self)&&
    /tools\/(?:full-check|run-tests|combat-balance|race-field-balance|browser-harness|run-browser-scenarios|[^\s"]*field-rate)\.mjs|vite[^\r\n]*\bbuild\b|blender/i
      .test(String(row.command||'').replaceAll('\\','/')));
  const ids=new Set(heavy.map(row=>row.pid));
  return heavy.filter(row=>![...ancestors(row.parent)].some(pid=>ids.has(pid)));
}
export function inspectNightProcesses() {
  if(process.platform!=='win32')throw Error('The installed full check requires Windows process inspection.');
  const script="Get-CimInstance Win32_Process | Where-Object { $_.Name -in @('node.exe','blender.exe') } | ForEach-Object { @{pid=$_.ProcessId;parent=$_.ParentProcessId;command=$_.CommandLine} } | ConvertTo-Json -Compress";
  const child=spawnSync('powershell.exe',['-NoProfile','-Command',script],
    {encoding:'utf8',shell:false,windowsHide:true});
  if(child.error||child.status!==0)throw Error('Cannot inspect competing work: '+(child.error?.message||child.stderr));
  const rows=child.stdout.trim()?JSON.parse(child.stdout):[];
  return heavyProcesses(Array.isArray(rows)?rows:[rows]);
}

const ownedCopies=new WeakSet();
function junctionCommand(link,target,operation='verify') {
  const inspect="if($PSVersionTable.PSVersion.Major -lt 7){throw 'Junction cleanup requires PowerShell 7'}; $item=Get-Item -LiteralPath $env:DUEL_CHECK_LINK -Force -ErrorAction Stop; if($item.LinkType -ne 'Junction'){throw 'Expected Junction'}; $actual=[IO.Path]::GetFullPath(@($item.Target)[0]).TrimEnd('\\'); $expected=[IO.Path]::GetFullPath($env:DUEL_CHECK_TARGET).TrimEnd('\\'); if($actual -ine $expected){throw 'Junction target mismatch'}; ";
  const script=(operation==='create'?"New-Item -ItemType Junction -Path $env:DUEL_CHECK_LINK -Target $env:DUEL_CHECK_TARGET -ErrorAction Stop | Out-Null; ":'')+inspect+
    (operation==='remove'?"Remove-Item -LiteralPath $env:DUEL_CHECK_LINK -ErrorAction Stop":'');
  const row=spawnSync('pwsh',['-NoProfile','-NonInteractive','-Command',script],
    {encoding:'utf8',shell:false,windowsHide:true,env:{...process.env,DUEL_CHECK_LINK:link,DUEL_CHECK_TARGET:target}});
  if(row.error||row.status!==0)throw Error(row.error?.message||row.stderr||'Junction operation failed.');
}
export async function createCheckCopy(integration,source) {
  if(!commitPattern.test(source))throw Error('Copy requires an exact source commit.');
  integration=path(resolve(integration));
  if(integration.toLowerCase()==='c:/users/kyleb/dev/the-duel-remake')throw Error('Refusing the live folder.');
  const container=path(await mkdtemp(path(dirname(integration),'full-check-')));
  const copy=Object.freeze({integration,source,container,root:path(container,'source')});
  try {
    gitCommand(['worktree','add','--detach',copy.root,source],integration);
    for(const name of ['node_modules','.evidence']) {
      await mkdir(path(integration,name),{recursive:true});
      junctionCommand(path(copy.root,name),path(integration,name),'create');
    }
    ownedCopies.add(copy);return copy;
  }catch(error) {
    // Preserve a partially prepared checkout. Never guess which path is safe
    // to delete when setup failed; the actual retained path makes it reviewable.
    throw Error('Copy setup failed; retained '+container+': '+error.message);
  }
}
export async function removeCheckCopy(copy) {
  if(!ownedCopies.has(copy)||path(copy.root)!==path(copy.container,'source')||
    path(dirname(copy.container))!==path(dirname(copy.integration)))throw Error('Missing owned copy receipt.');
  if(gitCommand(['rev-parse','HEAD'],copy.root).trim()!==copy.source||
    gitCommand(['branch','--show-current'],copy.root).trim()||gitCommand(['status','--porcelain'],copy.root).trim())
    throw Error('Copy is changed; nonforced cleanup refused.');
  if(gitCommand(['rev-parse','--path-format=absolute','--git-common-dir'],copy.root).trim()!==
    gitCommand(['rev-parse','--path-format=absolute','--git-common-dir'],copy.integration).trim())
    throw Error('Copy no longer belongs to integration.');
  // Verify both exact resolved link/target pairs before unlinking either.
  for(const name of ['node_modules','.evidence']) {
    const link=path(resolve(copy.root,name)),target=path(resolve(copy.integration,name));
    junctionCommand(link,target);
  }
  for(const name of ['node_modules','.evidence'])junctionCommand(path(copy.root,name),path(copy.integration,name),'remove');
  gitCommand(['worktree','remove',copy.root],copy.integration);
  await rmdir(copy.container);ownedCopies.delete(copy);
}
const json=text=>JSON.parse(text);
function fullPacket(text) {
  const rows=text.trim().split(/\r?\n/).filter(Boolean);
  return json(rows.at(-1)||'null');
}
const fullReportName='docs/board/checks/full-tier.json';
async function consumeFullReport(dependencies,copy,source,original,result,evidence) {
  const status=await dependencies.git(['status','--porcelain'],copy.root);
  if(!status.trim())return null;
  const entries=status.split(/\r?\n/).filter(Boolean);
  if((await dependencies.git(['rev-parse','HEAD'],copy.root)).trim()!==source ||
    entries.length!==1 || entries[0]!==' M '+fullReportName)
    throw Error('Copied source changed outside the full runner report; consumption refused.');
  const target=path(copy.root,fullReportName),text=await dependencies.readText(target);
  const record=json(text),actual=fullPacket(result.stdout);
  const rows=actual?.results;
  if(actual?.schema!==1 || actual.kind!=='result' || actual.tier!=='full' || actual.jobs!==4 ||
    !Number.isSafeInteger(actual.total) || actual.total<1 || actual.notRun!==0 ||
    !Array.isArray(rows) || rows.length!==actual.total ||
    rows.some(row=>typeof row.label!=='string' || !row.label || typeof row.passed!=='boolean' ||
      !Number.isSafeInteger(row.exitCode) || row.exitCode<0 || row.passed!==(row.exitCode===0)) ||
    new Set(rows.map(row=>row.label)).size!==rows.length ||
    actual.passed!==rows.filter(row=>row.passed).length ||
    !Array.isArray(actual.failures) ||
    JSON.stringify(actual.failures)!==JSON.stringify(rows.filter(row=>!row.passed).map(row=>row.label)) ||
    actual.exitCode!==result.exitCode || actual.exitCode!==(rows.find(row=>!row.passed)?.exitCode??0))
    throw Error('Full runner stdout is incomplete or inconsistent; report consumption refused.');
  if(record?.schema!==1 || record.tier!=='full' || record.commit!==source || record.endCommit!==source ||
    record.dirty!==false || record.startDirty!==false || record.endDirty!==false || record.complete!==true ||
    typeof record.time!=='string' || !Number.isFinite(Date.parse(record.time)) ||
    Date.parse(record.time)>dependencies.now().getTime() || record.total!==actual.total ||
    record.completed!==actual.total || record.passed!==(actual.exitCode===0) ||
    JSON.stringify(record.failures)!==JSON.stringify(actual.failures) || typeof original!=='string')
    throw Error('Full runner report does not match exact clean source and complete stdout; consumption refused.');
  const retained=path(evidence,'full-tier.json');
  await dependencies.writeText(retained,text);
  // Recheck immediately before replacing only this verified generated file.
  if(await dependencies.readText(target)!==text ||
    await dependencies.git(['status','--porcelain'],copy.root)!==status ||
    (await dependencies.git(['rev-parse','HEAD'],copy.root)).trim()!==source)
    throw Error('Copied source changed while retaining the full report; consumption refused.');
  await dependencies.writeText(target,original);
  return retained;
}
function validateFull(packet,tier='full') {
  if(packet?.schema!==1||packet.kind!=='result'||packet.tier!==tier||packet.jobs!==4||
    !Number.isInteger(packet.total)||packet.total<1||packet.passed!==packet.total||
    packet.failures?.length!==0||packet.notRun!==0||packet.results?.length!==packet.total||
    packet.results.some(row=>row.passed!==true))throw Error('Full tier has failures, unrun suites or an incomplete actual packet.');
}
// Scenes the runner did not start for time are neither passed nor failed. Every other named scene must have passed.
function validateBrowser(packet,names) {
  const notRun=packet?.notRun??[],ran=names.filter(name=>!notRun.includes(name));
  if(packet?.schema!==1||!Array.isArray(notRun)||new Set(notRun).size!==notRun.length||notRun.some(name=>!names.includes(name))||
    (notRun.length>0&&packet.notRunReason!=='stop-at')||packet.count!==names.length||packet.passed!==ran.length||
    packet.failed!==0||packet.rows?.length!==ran.length||packet.rows.some(row=>row.passed!==true)||
    packet.rows.map(row=>row.name).join('|')!==ran.join('|'))throw Error('Browser acceptance has failures or missing named scenarios.');
}
// The names the browser stage was asked to run, in the order the runner lists them: the carried-over scenes first, then
// the rest of the pick (a partial night already holds the carried-over scenes in its own list). --all leaves the
// picture-only scenes out, as the runner does.
async function expectedBrowserNames(stage,copyRoot,dependencies) {
  const allNames=await dependencies.scenarioNames(copyRoot);
  const every=stage.args.includes('--all');
  const picked=stage.scenarios ?? allNames.filter(name=>!(every&&PICTURE_ONLY_SCENARIOS.includes(name)));
  const first=(stage.first??[]).filter(name=>!(every&&PICTURE_ONLY_SCENARIOS.includes(name)));
  return [...first,...picked.filter(name=>!first.includes(name))];
}
export function validateTremblantFramePacket(packet,name) {
  if(!['tremblant-snow','tremblant-views'].includes(name))throw Error('Unknown Tremblant frame recipe.');
  const labels=name==='tremblant-snow'?['8 cars on the grid']:['8 cars on the grid','8 cars on Timber Straight'];
  // Both recipes spread the performance-review measurement over their setup fields.
  // That measurement names the actual preset High/Performance, not the select's value.
  const expected=['High','Performance'].flatMap(quality=>labels.map(label=>({quality,label})));
  if(packet?.mode!=='timing'||packet.misses!==0||packet.reports?.length!==expected.length)
    throw Error(name+': missing completed timing-only packet.');
  for(const [index,at]of expected.entries()) {
    const row=packet.reports[index];
    if(row?.quality!==at.quality||row.label!==at.label||row.course!==(name==='tremblant-snow'?'tremblant-snow':'tremblant-woods')||
      row.cars!==8||row.frames!==120||
      !Number.isFinite(row.p95)||row.p95<=0||row.p95>(name==='tremblant-snow'?18.5:33.5)||
      (name==='tremblant-views'&&(!Number.isInteger(row.over33ms)||row.over33ms<0||row.over33ms>12)))
      throw Error(name+': timing requires both qualities, eight cars,120frames and the unchanged frame limits.');
  }
  return packet;
}
function validateCombat(packet) {
  // The installed --check owns every original band and gameplay assertion.
  // Require its actual current-rules aggregate, not an empty success packet.
  if(!Array.isArray(packet?.flags)||packet.flags.length!==0||
    !Number.isInteger(packet.policyRuns)||packet.policyRuns<1||
    !Number.isInteger(packet.baselineRaces)||packet.baselineRaces<1||
    !Number.isFinite(packet.crossbowAim?.hitRate)||!Number.isFinite(packet.ownBombs?.maxSpeedLossPct))
    throw Error('Missing actual current-rules combat balance aggregate.');
}

// Every recorded night up to `date`, newest first. A record with no size was written before nights
// had sizes and counts as a full night.
async function nightHistory(date,dependencies) {
  const names=(await dependencies.listNightFiles()).filter(name=>/^night-\d{4}-\d{2}-\d{2}\.json$/.test(name)&&name.slice(6,16)<=date).sort().reverse();
  const rows=[];
  for(const name of names) try {
    const row=json(await dependencies.readText(path(dependencies.root,'docs/board/checks',name)));
    if(row.schema===1&&commitPattern.test(row.source))rows.push({...row,date:row.date||name.slice(6,16)});
  } catch {}
  return rows;
}
// QA-NIGHT-CARRY-FAILURES. The browser scenes and the suites a night record says failed, from its list of failures and from
// each stage's own list of names, standing failures included. A suite run in shards counts once, as its suite.
const suiteOf=label=>String(label).replace(/ \[\d+\/\d+\]$/,'');
export function nightFailures(row) {
  const scenes=new Set(),suites=new Set();
  const names=[...(Array.isArray(row?.failures)?row.failures:[]).map(item=>item?.name),
    ...(Array.isArray(row?.stages)?row.stages:[]).flatMap(stage=>Array.isArray(stage?.failureNames)?stage.failureNames:[])];
  for(const name of names) {
    const match=/^(full|browser): (.+)$/.exec(typeof name==='string'?name:'');
    if(match?.[1]==='browser')scenes.add(match[2]);
    else if(match)suites.add(suiteOf(match[2]));
  }
  return {scenes:[...scenes],suites:[...suites]};
}
// QA-NIGHT-TIME-LIMIT. The browser scenes that the newest earlier night record says were not run for time (any status of
// that night), so that this night runs them first, and (QA-NIGHT-CARRY-FAILURES) the scenes and suites it saw fail, so that
// this night runs them again. A record that cannot be read leaves nothing to carry over.
async function carriedOver(date,dependencies) {
  const names=(await dependencies.listNightFiles()).filter(name=>/^night-\d{4}-\d{2}-\d{2}\.json$/.test(name)&&name.slice(6,16)<date).sort().reverse();
  for(const name of names) try {
    const row=json(await dependencies.readText(path(dependencies.root,'docs/board/checks',name)));
    if(row.schema!==1)continue;
    const failed=nightFailures(row);
    return {date:row.date||name.slice(6,16),names:nightNotRun(row).filter(item=>typeof item==='string'),
      failedScenes:failed.scenes,failedSuites:failed.suites};
  } catch {}
  return {date:null,names:[],failedScenes:[],failedSuites:[]};
}
// Which of the carried names passed and which failed again, from the stage's own rows. A name with no row was not run.
const carriedResults=(names,rows)=>{
  const ran=new Map();
  for(const row of rows)if(names.includes(row.name))ran.set(row.name,(ran.get(row.name)??true)&&row.passed);
  return {passed:names.filter(name=>ran.get(name)===true),failed:names.filter(name=>ran.get(name)===false)};
};
const framesPassCommit=row=>row.stages?.some(stage=>stage.id==='frames'&&stage.passed===true)?row.source:
  commitPattern.test(row.framesFrom||'')?row.framesFrom:null;

const shortCommit=commit=>String(commit).slice(0,9);
const plural=(count,word)=>count+' '+word+(count===1?'':'s');
const joinWords=items=>items.length<2?items.join(''):items.slice(0,-1).join(', ')+' and '+items.at(-1);
const areaOf=file=>{
  const parts=file.split('/');
  if(parts.length===1)return 'the project root';
  return parts[0]==='src'&&parts.length>2?parts[0]+'/'+parts[1]+'/':parts[0]+'/';
};
export function describeAreas(files) {
  const areas=[...new Set(files.map(areaOf))].sort();
  return areas.length<=4?'all under '+joinWords(areas):'across '+areas.length+' areas';
}
// The first ten names and a count of the rest, for the morning note.
const nameSome=names=>names.length<=10?joinWords(names):names.slice(0,10).join(', ')+' and '+(names.length-10)+' more';
// QA-NIGHT-TIME-LIMIT: what the morning note says about browser scenes that were not run for time, and about the scenes
// an earlier night left over that this night ran first. Empty when neither applies.
export function timeLimitLines(packet) {
  const notRun=nightNotRun(packet);
  return [
    ...(packet.carriedOver?.names?.length?[`The night of ${packet.carriedOver.from} could not start ${plural(packet.carriedOver.names.length,'browser scene')} for lack of time, so this night ran ${packet.carriedOver.names.length===1?'it':'them'} first: ${nameSome(packet.carriedOver.names)}.`]:[]),
    ...(notRun.length?[`The night reached its time limit before ${plural(notRun.length,'browser scene')} could start: ${nameSome(notRun)}. `+
      `Those scenes are neither passed nor failed, they run first on the next night, and a night with scenes not run is not a full-tier pass for a release.`]:[])];
}
// QA-NIGHT-CARRY-FAILURES: what the morning note says about the scenes and suites an earlier night saw fail, which this
// night ran again. Empty when there were none.
export function carriedFailureLines(packet) {
  const carried=packet.carriedOver,scenes=carried?.failedScenes??[],suites=carried?.failedSuites??[];
  if(!scenes.length&&!suites.length)return [];
  const outcome=id=>packet.stages?.find(row=>row.id===id)?.carried??{passed:[],failed:[]};
  const passed=[...outcome('browser').passed,...outcome('full').passed],failed=[...outcome('browser').failed,...outcome('full').failed];
  const items=[...scenes,...suites],left=items.filter(name=>!passed.includes(name)&&!failed.includes(name));
  const what=joinWords([...(scenes.length?[plural(scenes.length,'failed browser scene')]:[]),...(suites.length?[plural(suites.length,'failed suite')]:[])]);
  const parts=[...(passed.length?['passed again: '+nameSome(passed)]:[]),...(failed.length?['failed again: '+nameSome(failed)]:[]),
    ...(left.length?['not run: '+nameSome(left)]:[])];
  const said=parts.join('; ');
  return [`The night of ${carried.from} had ${what}, so this night ran ${items.length===1?'it':'them'} again. `+
    said[0].toUpperCase()+said.slice(1)+'.'];
}
// The reach of a set of changed files: the suites the usual night picks for them (the same pick as a lane, with the long
// suites kept; the night tier of run-tests.mjs makes the same pick), and the changed files that no suite reaches at any depth.
export function realReach(root,files) {
  const suites=discoverSuites({projectRoot:root});
  const picked=suitesForChanges(suites,files,{projectRoot:root});
  const deep=wideSuitesForChanges(suites,files,{projectRoot:root});
  return {suites:[...picked],unreached:[...(deep.unmapped??[])],total:suites.length};
}
// The changed files that belong to the timed scene or its code (rule 19: a frame pass counts while the
// scene and its code are unchanged): what the browser game loads, and the frame scenarios themselves.
export function realFrameScope(root,files) {
  const inScope=new Set(FRAME_FILES),dependencyCache=new Map();
  let assets=new Map();
  for(const entry of FRAME_ENTRIES) {
    const found=localDependencies(entry,{projectRoot:root,dependencyCache});
    found.forEach(file=>inScope.add(file));
    // Only the game's own reads count as scene files: the harness and scenarios also read tools and notes.
    if(entry===FRAME_ENTRIES[0])assets=found.reads;
  }
  // The build also pulls in every course file and the reference laps by pattern (import.meta.glob),
  // which the import walk does not see.
  const byPattern=file=>/^src\/circuits\/[^/]+\.js$/.test(file)||/^src\/generated\/reference-laps\/[^/]+\.json$/.test(file);
  return files.filter(file=>inScope.has(file)||byPattern(file)||(/^public\//.test(file)&&readsPath(assets,file)));
}
// The size of the night, chosen from the files changed since the base: the newest night record, whatever its result
// (QA-NIGHT-TIME-LIMIT part 2). `changed` is the files changed between the base's commit and this one, and `reach(files)` says
// which suites reach them. The night is full on Saturday, when forced and when there is no base. Otherwise it is empty when
// only notes, board files or files no suite reads changed, and the usual night when anything else changed.
// Returns the size and the reason in plain words.
export function chooseNightSize({date,force=false,base=null,changed=[],reach=()=>({suites:[],unreached:[],total:0})}={}) {
  const full=reason=>({size:'full',reason});
  if(force)return full('a full check was asked for by hand, for a release');
  if(!base)return full('no earlier night is on record to compare with');
  const saturday=new Date(Date.parse(date+'T12:00:00Z')).getUTCDay()===6;
  if(saturday)return full('it is Saturday night, the weekly full night');
  const code=changed.filter(file=>!noteFile(file));
  // Looking up which suites reach the files takes a while, so it waits until the answer is needed.
  let reached;
  const lookup=()=>reached??=code.length?reach(code):{suites:[],unreached:[],total:0};
  // A file the game loads (source, styles, page, assets) is seen by the browser scenarios and the frame check even when
  // no Node suite reaches it, so it never makes a night empty. Only tool files no suite reads can.
  const unread=code.every(file=>!gameFile(file)&&lookup().unreached.includes(file));
  if(unread) {
    return {size:'none',reason:changed.length?
      'only notes, board files or files that no suite reads changed since '+shortCommit(base.source)+' ('+plural(changed.length,'file')+')':
      'nothing to check since '+shortCommit(base.source)};
  }
  const {suites,total}=lookup();
  return {size:'partial',reason:plural(changed.length,'file')+' changed, '+describeAreas(changed),suites,total};
}
export function nightSizeLine(size) {
  if(size.size==='none')return 'No night check: '+size.reason+'.';
  if(size.size==='full')return 'Full night: '+size.reason+'. Every suite, the frame check, combat balance and every browser scenario except the picture-only ones are checked.';
  return 'Partial night: '+size.reason+'; '+size.suites.picked+' of '+size.suites.total+' suites, '+
    size.scenarios.picked+' of '+size.scenarios.total+' browser scenarios, frames '+size.frames.note+', combat balance '+size.combat.note+'.';
}
// Choose the size and, for a partial night, what it runs. Any failure to read the history falls back to a full night.
async function decideNight({options,source,history,base,dependencies}) {
  const force=options.full===true||options.strict===true;
  const saturday=new Date(Date.parse(options.date+'T12:00:00Z')).getUTCDay()===6;
  const changed=base&&!force&&!saturday?await dependencies.changedFiles(base.source,source):[];
  const choice=chooseNightSize({date:options.date,force,base,changed,reach:files=>dependencies.reach(files)});
  const size={size:choice.size,reason:choice.reason,base:base?.source??null,changedFiles:changed.length};
  if(choice.size==='partial') {
    // QA-NIGHT-LEAN: the smoke set and the guards; the suites that failed the night before join them in runNight.
    const picked=new Set([...SMOKE_SUITES,...LANE_GUARDS]);
    size.suites={picked:picked.size,total:choice.total};
    const framesBase=history.map(framesPassCommit).find(Boolean)??null;
    const sceneChanges=framesBase?await dependencies.frameScope(await dependencies.changedFiles(framesBase,source)):[];
    // The frame stage also holds deep-frames, convoy-frames and fire-view, which the browser stage no longer runs: a
    // partial night runs it when one of them is picked by its own area or its own files (not merely for having no area).
    const stageScenarios=framesBase?(await dependencies.scenarioSelection(dependencies.root,[...FRAME_STAGE_SCENARIOS],base.source))
      .filter(row=>FRAME_STAGE_SCENARIOS.includes(row.name)&&['area changed','scenario or helper changed'].includes(row.reason)):[];
    // QA-NIGHT-LEAN: with no frame pass on record there is nothing to compare a change with, so this tool runs the frame check
    // only on Saturday's full night, not every night (with the laptop to itself) until one passes.
    const framesRun=Boolean(framesBase)&&(sceneChanges.length>0||stageScenarios.length>0);
    size.frames={run:framesRun,reusedFrom:framesRun?null:framesBase,
      note:framesRun?'run ('+(sceneChanges.length?'the timed scene or its code changed':'the area of '+joinWords(stageScenarios.map(row=>row.name))+' changed')+')':
        framesBase?'reused from '+shortCommit(framesBase):'left for Saturday (no frame pass is on record)'};
    const combatRun=changed.some(combatFile);
    size.combat={run:combatRun,note:combatRun?'run':'not needed'};
    const names=await dependencies.scenarioNames(dependencies.root);
    // QA-NIGHT-LEAN: a scene picked only because a file somewhere in its wide area changed runs only on Saturday. The builder
    // ran the scenes that name the change when its card merged.
    const chosen=(await dependencies.scenarioSelection(dependencies.root,names,base.source))
      .filter(row=>row.reason!=='area changed').map(row=>row.name)
      // Reusing the frame pass leaves no frame packet for this night's frame-pacing scenario to copy.
      .filter(name=>framesRun||name!=='frame-pacing');
    size.scenarios={picked:chosen.length,total:names.length,names:chosen};
  }
  size.line=nightSizeLine(size);
  return size;
}
async function previousGreen(date,dependencies) {
  const names=(await dependencies.listNightFiles()).filter(name=>/^night-\d{4}-\d{2}-\d{2}\.json$/.test(name)&&
    name.slice(6,16)<=date).sort().reverse();
  for(const name of names) {
    try {
      const row=json(await dependencies.readText(path(dependencies.root,'docs/board/checks',name)));
      if(row.schema===1&&['passed','standing'].includes(row.status)&&commitPattern.test(row.source))return row;
      if(row.schema===1&&['passed','standing'].includes(row.lastGreenNight?.status)&&commitPattern.test(row.lastGreenNight.source))return row.lastGreenNight;
    }catch{}
  }
  return null;
}
// Only a completed, individually passing check clears a standing entry.
export function classifyNight(failures, stages, standing, strict=false) {
  const normalize=message=>String(message??'').trim().replace(/\d+(?:\.\d+)?/g,'#');
  const fresh=[],known=[];
  if(!stages.length) failures=[...failures,{name:'night',error:'no stage ran'}];
  for(const failure of failures) {
    const match=/^(full|browser|frames): (.+)$/.exec(failure.name);
    const stageId=match?.[1]??failure.name, name=match?.[2]??failure.name;
    const listed=standing.find(item=>item.stage===stageId&&item.name===name);
    const stage=stages.find(item=>item.id===stageId);
    const valid=stageId==='frames'?(name==='frames'?stage?.measuredFailure===true:stage?.validatedFailures?.includes(name)===true):
      stageId==='browser'?stage?.validatedFailures?.includes(name)===true:false;
    if(listed&&valid&&normalize(failure.error)===normalize(listed.cause))known.push(failure);
    else {
      if(listed&&valid&&normalize(failure.error)!==normalize(listed.cause))
        fresh.push({...failure,news:'a listed item failed in a new way',listedCause:listed.cause});
      else fresh.push(failure);
    }
  }
  const nowPassing=standing.filter(item=>{
    const stage=stages.find(row=>row.id===item.stage);
    if(!stage)return false;
    if(item.name===item.stage)return stage.passed===true;
    return stage.passedNames?.includes(item.name)===true;
  });
  return {status:failures.length?(strict||fresh.length?'failed':'standing'):'passed',
    failures:[...fresh,...known],fresh,nowPassing,remaining:standing.filter(item=>!nowPassing.includes(item))};
}
function refreshNightStatus(root) {
  const child=spawnSync(process.execPath,['tools/build-status.mjs'],{cwd:root,encoding:'utf8',shell:false,windowsHide:true});
  if(child.error||child.status!==0)throw Error('STATUS refresh failed: '+(child.error?.message||child.stderr));
}
function recycleNightDraft(file,root) {
  const relative=file.slice(path(root).length+1);
  if(!/^docs\/board\/(?:STATUS\.md|checks\/night-\d{4}-\d{2}-\d{2}\.(?:json|md))$/.test(relative))
    throw Error('Refusing to recycle an unrelated file.');
  const literal=file.replaceAll("'","''");
  const script="Add-Type -AssemblyName Microsoft.VisualBasic; [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile('"+
    literal+"',[Microsoft.VisualBasic.FileIO.UIOption]::OnlyErrorDialogs,[Microsoft.VisualBasic.FileIO.RecycleOption]::SendToRecycleBin)";
  const child=spawnSync('powershell.exe',['-NoProfile','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],
    {encoding:'utf8',shell:false,windowsHide:true});
  if(child.error||child.status!==0)throw Error('Draft recycle failed: '+(child.error?.message||child.stderr));
}
async function assertNightSource(dependencies,source,allowed=[]) {
  if((await dependencies.git(['branch','--show-current'])).trim()!=='integration/wasteland')
    throw Error('Actual night runs and publication require integration/wasteland.');
  if(source&&(await dependencies.git(['rev-parse','HEAD'])).trim()!==source)throw Error('Starting source commit changed.');
  const status=await dependencies.git(['status','--porcelain']);
  const unexpected=status.split(/\r?\n/).filter(Boolean).filter(line=>!allowed.includes(line.slice(3)));
  if(unexpected.length)throw Error('Source tree is dirty: '+unexpected.join('; '));
}
async function maybeRead(dependencies,file) {
  try{return await dependencies.readText(file);}
  catch(error){if(error.code==='ENOENT'||error.message==='ENOENT')return null;throw error;}
}
async function publishNightReports(packet,morning,dependencies) {
  const {root}=dependencies;
  const names=[`docs/board/checks/night-${packet.date}.json`,`docs/board/checks/night-${packet.date}.md`,'docs/board/STATUS.md'];
  if(dependencies.standingUpdate)names.push('docs/board/checks/standing-failures.json');
  const original=new Map(),drafts=new Map();let staged=false;
  try {
    await assertNightSource(dependencies,null);
    for(const name of names)original.set(path(root,name),await maybeRead(dependencies,path(root,name)));
    await dependencies.mkdir(path(root,'docs/board/checks'));
    // Public bytes describe the tested source. The actual commit receipt is
    // recorded in the ignored final packet, avoiding a self-referential hash.
    packet.publication={status:'prepared',paths:names};
    for(const [name,text]of [[names[0],JSON.stringify(packet,null,2)+'\n'],[names[1],morning]]) {
      const file=path(root,name);drafts.set(file,text);await dependencies.writeText(file,text);
    }
    if(dependencies.standingUpdate) {
      const file=path(root,names[3]);
      if(original.get(file)!==dependencies.standingUpdate.original)throw Error('Standing list changed during the run.');
      const text=JSON.stringify(dependencies.standingUpdate.remaining,null,2)+'\n';
      drafts.set(file,text);await dependencies.writeText(file,text);
    }
    try{await dependencies.refreshStatus();}
    finally{drafts.set(path(root,names[2]),await maybeRead(dependencies,path(root,names[2])));}
    await assertNightSource(dependencies,null,names);
    await dependencies.git(['add','--',...names]);staged=true;
    await assertNightSource(dependencies,null,names);
    await dependencies.git(['commit','--only','-m',`Record night ${packet.date} checks and refresh status`,'--',...names]);
    packet.publication={status:'committed',paths:names,commit:null};
    // A successful commit is irreversible here. Receipt errors must not send
    // already committed public metadata through draft cleanup.
    try{packet.publication.commit=(await dependencies.git(['rev-parse','HEAD'])).trim();}
    catch(error){packet.publication.receiptError=error.message;}
  }catch(error) {
    const cleanup=[];
    if(staged)try{await dependencies.git(['restore','--staged','--',...names]);}catch(failed){cleanup.push(failed.message);}
    let cleanupHead=null;
    try{cleanupHead=(await dependencies.git(['rev-parse','HEAD'])).trim();}catch{}
    for(const [file,expected]of drafts) {
      try {
        if(await maybeRead(dependencies,file)!==expected)continue; // Preserve somebody else's later edit.
        const name=file.slice(path(root).length+1);
        const state=await dependencies.git(['status','--porcelain','--',name]);
        if(!state.trim())continue; // The current HEAD already owns these bytes.
        let before=original.get(file);
        if(cleanupHead!==packet.source) {
          try{before=await dependencies.git(['show','HEAD:'+name]);}
          catch(error){
            if(state.trim().startsWith('?? '))before=null;
            else {cleanup.push('Could not read current committed '+name+': '+error.message);continue;}
          }
        }
        if(before===null){if(expected!==null)await dependencies.recycleText(file);}
        else if(before!==undefined)await dependencies.writeText(file,before);
      }catch(failed){cleanup.push(failed.message);}
    }
    packet.status='failed';
    packet.publication={status:'refused',reason:error.message,...(cleanup.length?{cleanupErrors:cleanup}:{})};
    packet.failures.push({name:'publication',error:error.message,firstMerge:null,attribution:'Publication context, not a game failure.'});
  }
}
export async function runNight(options,overrides={}) {
  const root=overrides.root||ROOT;
  if(root.replaceAll('\\','/').replace(/\/$/,'').toLowerCase()==='c:/users/kyleb/dev/the-duel-remake')
    throw Error('Refusing the live folder.');
  if(options?.idleAwake!==true||options.noPush!==true)throw Error(usage);
  const dependencies={root,print:message=>console.log(message),now:()=>new Date(),git:(args,cwd=root)=>gitCommand(args,cwd),processes:inspectNightProcesses,
    createCopy:source=>createCheckCopy(root,source),removeCopy:removeCheckCopy,framePollMs:1000,
    scenarioNames:async copyRoot=>browserStageNames(await (await import(pathToFileURL(path(copyRoot,'tools/run-browser-scenarios.mjs')).href)).namedScenarios()),
    scenarioSelection:async (copyRoot,names,commit)=>(await import(pathToFileURL(path(copyRoot,'tools/run-browser-scenarios.mjs')).href)).changedSelection(names,commit,{root:copyRoot}),readText:file=>readFile(file,'utf8'),writeText:writeFile,appendText:appendFile,
    mkdir:dir=>mkdir(dir,{recursive:true}),makeTemp:mkdtemp,
    refreshStatus:()=>refreshNightStatus(root),recycleText:file=>recycleNightDraft(file,root),
    listNightFiles:()=>readdir(path(root,'docs/board/checks')).catch(error=>{if(error.code==='ENOENT')return[];throw error;}),
    changedFiles:async (from,to)=>String(await dependencies.git(['diff','--name-only','--no-renames','-z',from,to,'--'])).split('\0').filter(Boolean),
    reach:files=>realReach(root,files),frameScope:files=>realFrameScope(root,files),
    suiteNames:async copyRoot=>discoverSuites({projectRoot:copyRoot}),
    freeBytes:async()=>{const disk=await statfs(root);return Number(disk.bavail)*Number(disk.bsize);},
    ...overrides};
  const source=(await dependencies.git(['rev-parse','HEAD'])).trim();
  if(!commitPattern.test(source))throw Error('Missing actual source commit.');
  const history=await nightHistory(options.date,dependencies);
  // The base is the newest night record of any result: the usual night tests what changed since it. The last green night
  // stays in the record and the note, to say where a new failure first appeared.
  const base=history[0]??null;
  const previous=await previousGreen(options.date,dependencies);
  // The size of the night comes first (rule 13). If it cannot be worked out, the full night runs.
  let sizing;
  try {
    await assertNightSource(dependencies,null);
    sizing=await decideNight({options,source,history,base,dependencies});
  }catch(error) {
    sizing={size:'full',reason:'the size could not be chosen ('+error.message+'), so everything runs',base:base?.source??null};
    sizing.line=nightSizeLine(sizing);
  }
  if(sizing.size==='none') {
    const day=Number(options.date.slice(8,10))+' '+MONTHS[Number(options.date.slice(5,7))-1];
    const line=`- ${day}, night: no night check: nothing to check since ${shortCommit(base.source)}`+
      (sizing.changedFiles?` (${plural(sizing.changedFiles,'file')} changed; only notes, board files or files no suite reads).`:'.');
    // The integration folder stays clean: the line waits in the ignored evidence folder, and Claude folds it into the
    // run log with the next real commit (AGENTS rule 5). A dirty run log would block the day's fast-forwards.
    const note=path(root,'.evidence',options.date,'FAC-03','night','no-check.txt');
    await dependencies.mkdir(path(root,'.evidence',options.date,'FAC-03','night'));
    await dependencies.writeText(note,line+'\n');
    return {schema:1,size:'none',sizeLine:sizing.line,date:options.date,source,status:'none',
      runLogLine:line,note,stages:[],failures:[]};
  }
  const free=await dependencies.freeBytes();
  if(Number.isFinite(free)&&free<NIGHT_FREE_BYTES) {
    const line=`Night ${options.date}: NOT RUN. The disk has ${(free/2**30).toFixed(1)} GB free and a night needs ${NIGHT_FREE_BYTES/2**30} GB. `+
      `Nothing was checked at ${shortCommit(source)}.`;
    // The note is a few hundred bytes in the ignored evidence folder; the night itself writes nothing.
    try {
      await dependencies.mkdir(path(root,'.evidence',options.date,'FAC-03','night'));
      await dependencies.writeText(path(root,'.evidence',options.date,'FAC-03','night','not-run.txt'),line+'\n');
    }catch{}
    throw Error(line);
  }
  const {size:_size,line:_line,reason:_reason,scenarios:chosenScenarios,...sizeDetail}=sizing;
  if(chosenScenarios)sizeDetail.scenarios={picked:chosenScenarios.picked,total:chosenScenarios.total};
  const packet={schema:1,size:sizing.size,sizeLine:sizing.line,date:options.date,source,started:dependencies.now().toISOString(),status:'failed',
    sizeDetail,
    context:{operatorDeclaredIdleAwake:true,operatorDeclaredNoOtherGpuWorkload:true,
      displayPowerMeasured:false,processIsolationObserved:false},stages:[],failures:[],
    compaction:{status:'disabled',reason:'Separate Kyle authorization required; no history rewrite this run.'},
    push:{status:'disabled',reason:'--no-push; no push authorized this run.'}};
  if(sizing.size==='partial'&&sizing.frames.reusedFrom)packet.framesFrom=sizing.frames.reusedFrom;
  packet.lastGreen=previous?.source||null;
  packet.lastGreenNight=previous?{schema:1,status:previous.status,source:previous.source,date:previous.date,...(previous.size?{size:previous.size}:{})}:null;
  let firstMerge=null,attribution='Unknown: no previous green night.';
  if(previous) {
    try {
      firstMerge=(await dependencies.git(['rev-list','--first-parent','--reverse','--merges',previous.source+'..'+source])).trim().split(/\r?\n/)[0]||null;
      attribution=firstMerge?'First merge after the last green night.':'No merge after the last green night.';
    }catch(error){attribution='Unknown: '+error.message;}
  }
  const failure=(name,error)=>packet.failures.push({name,error,firstMerge,attribution});
  const evidenceParent=path(root,'.evidence',options.date,'FAC-03');
  await dependencies.mkdir(evidenceParent);
  packet.evidence=path(await dependencies.makeTemp(path(evidenceParent,'night-')));
  let copy;
  try {
    await assertNightSource(dependencies,null);
    copy=await dependencies.createCopy(source);
    const copyEvidence=path(copy.root,'.evidence',options.date,'FAC-03',packet.evidence.split('/').at(-1));
    const partial=sizing.size==='partial';
    // Scenes skipped for time on the last recorded night run first tonight. A scene that no longer exists is dropped.
    const carried=await carriedOver(options.date,dependencies);
    const known=await dependencies.scenarioNames(copy.root);
    // A full night runs --all, which leaves the picture-only scenes out, so it does not carry one over either.
    const carriedNames=carried.names.filter(name=>known.includes(name)&&!(!partial&&PICTURE_ONLY_SCENARIOS.includes(name)));
    // QA-NIGHT-CARRY-FAILURES: the browser scenes and suites that failed on that night run again tonight, after the scenes
    // left for time, so that a failure can pass again (and leave the standing list) without waiting for a change to its files
    // or for Saturday. Frame-pacing only runs on a night that runs the frame check; a removed scene or suite is dropped.
    const framesTonight=!partial||sizing.frames.run;
    const failedScenes=carried.failedScenes.filter(name=>known.includes(name)&&!carriedNames.includes(name)&&
      !(!partial&&PICTURE_ONLY_SCENARIOS.includes(name))&&(framesTonight||name!=='frame-pacing'));
    const suites=carried.failedSuites.length?await dependencies.suiteNames(copy.root):[];
    const failedSuites=carried.failedSuites.filter(suite=>suites.includes(suite));
    const firstNames=[...carriedNames,...failedScenes];
    const stopAt=new Date(Date.parse(packet.started)+(partial?USUAL_NIGHT_BUDGET_MS:NIGHT_BUDGET_MS)).toISOString();
    packet.stopAt=stopAt;
    if(firstNames.length||failedSuites.length)packet.carriedOver={from:carried.date,names:carriedNames,
      ...(failedScenes.length?{failedScenes}:{}),...(failedSuites.length?{failedSuites}:{})};
    const plan=nightPlan({root:copy.root,date:options.date,evidence:copyEvidence,stopAt,
      ...(partial?{size:'partial',frames:sizing.frames.run,combat:sizing.combat.run,also:failedSuites,
        scenarios:[...firstNames,...sizing.scenarios.names.filter(name=>!firstNames.includes(name))]}:{first:firstNames})});
    const assertCopy=async()=>{
      if((await dependencies.git(['rev-parse','HEAD'],copy.root)).trim()!==source||
        (await dependencies.git(['status','--porcelain'],copy.root)).trim())throw Error('Copied source changed.');
    };
    for(const stage of plan) {
      const log=path(packet.evidence,stage.id+'.log');
      const row={id:stage.id,args:stage.args,log,started:dependencies.now().toISOString(),passed:false};
      if(stage.first?.length)row.first=stage.first;
      packet.stages.push(row);
      try {
        await assertCopy();
        const busy=await dependencies.processes();
        if(stage.id==='frames'?busy.length>0:busy.length>=3)throw Error(stage.id==='frames'?'Competing heavy work: frame timing refused.':'Three heavy jobs already running; stage refused.');
        if(stage.id==='frames')packet.context.processIsolationObserved=true;
        await dependencies.writeText(log,'');
        if(stage.id==='frames') {
          const reminder='Frame check: keep the laptop panel off; use Win+P "Second screen only". No other GPU workload.';
          dependencies.print(reminder);
          await dependencies.appendText(log,reminder+'\n');
        }
        const stageEnv={...stage.env};
        if(stage.id==='browser')stageEnv.DUEL_NIGHT_FRAME_PASSED=packet.stages.find(row=>row.id==='frames')?.passed===true?'1':'0';
        let timer,observations=Promise.resolve(),timingError=null;
        if(stage.id==='frames')timer=setInterval(()=>{
          observations=observations.then(async()=>{
            if((await dependencies.processes()).length)timingError='Competing heavy work appeared during frame timing; packet discarded.';
          }).catch(error=>{timingError='Frame process inspection failed: '+error.message;});
        },dependencies.framePollMs);
        const originalFullReport=stage.id==='full'?await dependencies.readText(path(copy.root,fullReportName)):null;
        let result;
        try {result=await runChild(process.execPath,stage.args,{cwd:copy.root,env:{...process.env,DUEL_NIGHT_FRAMES:'0',DUEL_NIGHT_IDLE_AWAKE:'0',DUEL_NIGHT_FRAME_REUSE:'0',DUEL_NIGHT_FRAME_PACKET:'',DUEL_NIGHT_FRAME_PASSED:'0',...stageEnv},
          logPath:log,spawnImpl:dependencies.spawnImpl||spawn,appendText:dependencies.appendText});
        }finally{clearInterval(timer);await observations;}
        row.exitCode=result.exitCode;
        if(stage.id==='frames'&&(await dependencies.processes()).length)timingError='Competing heavy work remains after frame timing; packet discarded.';
        if(timingError)throw Error(timingError);
        if(stage.id==='full') {
          try {
            const actual=fullPacket(result.stdout);
            row.counts={passed:actual.passed,failed:actual.failures?.length,unrun:actual.notRun,total:actual.total};
            row.failureNames=(actual.failures||[]).map(name=>'full: '+name);
            if(packet.carriedOver?.failedSuites)row.carried=carriedResults(packet.carriedOver.failedSuites,
              (Array.isArray(actual.results)?actual.results:[]).map(item=>({name:suiteOf(item?.label),passed:item?.passed===true})));
          }catch{}
        }else if(stage.id==='browser') {
          try {
            const actual=json(await dependencies.readText(stage.packet));
            row.counts={passed:actual.passed,failed:actual.failed,total:actual.count,leftForSaturday:actual.leftForSaturday};
            row.failureNames=(actual.rows||[]).filter(item=>item.passed!==true).map(item=>'browser: '+item.name);
            if(packet.carriedOver?.failedScenes)row.carried=carriedResults(packet.carriedOver.failedScenes,
              (Array.isArray(actual.rows)?actual.rows:[]).map(item=>({name:item?.name,passed:item?.passed===true})));
            // Scenes the runner did not start for time are kept in the record: neither passed nor failed.
            if(Array.isArray(actual.notRun)&&actual.notRun.length){row.notRun=actual.notRun;row.notRunReason=actual.notRunReason;}

          }catch{}
        }
        let browserResult;
        if(stage.id==='browser') {
          const actual=json(await dependencies.readText(stage.packet));
          const selected=await expectedBrowserNames(stage,copy.root,dependencies);
          const notRun=actual?.notRun??[],ran=selected.filter(name=>!notRun.includes(name));
          if(actual?.schema!==1 || !Array.isArray(actual.rows) || !Array.isArray(notRun) || new Set(notRun).size!==notRun.length ||
            notRun.some(name=>!selected.includes(name)) || (notRun.length>0&&actual.notRunReason!=='stop-at') ||
            actual.count!==selected.length ||
            actual.rows.length!==ran.length || actual.rows.some((item,index)=>item.name!==ran[index] || typeof item.passed!=='boolean') ||
            new Set(selected).size!==selected.length || actual.passed!==actual.rows.filter(item=>item.passed).length ||
            actual.failed!==actual.rows.filter(item=>!item.passed).length ||
            result.exitCode!==(actual.failed?1:0))throw Error('Browser packet or child exit is incomplete or inconsistent.');
          browserResult=actual;
        }
        let frameError;
        if(stage.id==='frames') {
          row.warnings=[];
          try {
            const frames=json(await dependencies.readText(stage.packet));
            if(frames?.schema===1&&frames.mode==='night-simple'&&frames.reports?.length===2)
              row.reports=frames.reports.flatMap((report,index)=>
                report?.quality===['High','Performance'][index]&&
                Number.isFinite(report.p95)&&report.p95>0&&
                Number.isFinite(report.worldBuildMs)&&report.worldBuildMs>=0&&
                Number.isFinite(report.constructionMs)&&report.constructionMs>=0
                  ?[{quality:report.quality,p95:report.p95,worldBuildMs:report.worldBuildMs,constructionMs:report.constructionMs}]:[]);
            try { validateFramePacket(frames,{warn:message=>row.warnings.push(message)}); }
            catch(error) {
              const adjusted=structuredClone(frames);
              let over=false;
              for(const report of adjusted?.reports??[]) {
                if(Number.isFinite(report.p95)&&report.p95>18.5){report.p95=18.5;over=true;}
                if(Number.isFinite(report.worldBuildMs)&&report.worldBuildMs>=1000){report.worldBuildMs=999;over=true;}
              }
              if(over) {
                try {
                  validateFramePacket(adjusted);
                  const suite=json(await dependencies.readText(stage.suitePacket));
                  const names=FRAME_STAGE_NAMES;
                  if(suite?.schema===1&&suite.timingMode==='timing-only'&&suite.count===names.length&&suite.rows?.length===names.length&&
                    suite.rows.every((item,index)=>item.name===names[index]&&typeof item.passed==='boolean')&&
                    suite.passed===suite.rows.filter(item=>item.passed).length&&suite.failed===suite.rows.filter(item=>!item.passed).length&&
                    suite.rows[0].passed===false&&suite.rows[0].error===error.message&&suite.rows.slice(1).every(item=>item.passed)&&result.exitCode===1)
                    row.measuredFailure=true;
                }catch{}
              }
              throw error;
            }
            const timing=json(await dependencies.readText(stage.suitePacket));
            if(timing.timingMode!=='timing-only')throw Error('Frame suite did not run timing-only mode.');
            // The three frame recipes must pass. A frame-stage scenario that failed with a measured message is
            // classified like the frame-pacing result: its own entry, listed or news, and the stage fails.
            const rows=timing.rows;
            if(timing.schema!==1||timing.count!==FRAME_STAGE_NAMES.length||rows?.length!==timing.count||
              rows.map(item=>item.name).join('|')!==FRAME_STAGE_NAMES.join('|')||rows.some(item=>typeof item.passed!=='boolean')||
              timing.passed!==rows.filter(item=>item.passed).length||timing.failed!==rows.filter(item=>!item.passed).length||
              rows.some(item=>!item.passed&&!FRAME_STAGE_SCENARIOS.includes(item.name)))
              throw Error('Browser acceptance has failures or missing named scenarios.');
            row.passedNames=rows.filter(item=>item.passed).map(item=>item.name);
            const failedHere=rows.filter(item=>!item.passed);
            if(failedHere.length) {
              if(result.exitCode!==1)throw Error('Frame suite exit does not match its failed scenarios.');
              row.stageFailures=failedHere.map(item=>({name:item.name,error:item.error}));
              row.validatedFailures=failedHere.filter(measuredScenarioFailure).map(item=>item.name);
            }
            row.tremblantReports=[];
            for(const recipe of stage.timingPackets) {
              const actual=validateTremblantFramePacket(json(await dependencies.readText(recipe.packet)),recipe.name);
              row.tremblantReports.push(...actual.reports.map(report=>({scenario:recipe.name,...report})));
            }
          }catch(error){frameError=error;row.reportError=error.message;}
        }
        if(stage.id==='full')row.generatedReport=await consumeFullReport(dependencies,copy,source,originalFullReport,result,packet.evidence);
        if(stage.id==='full'&&result.exitCode!==0) {
          const actual=fullPacket(result.stdout);
          if(actual?.schema===1&&actual.kind==='result'&&actual.tier===(stage.tier||'full')&&actual.jobs===4&&
            actual.exitCode===result.exitCode&&actual.notRun===0&&Array.isArray(actual.results)&&
            actual.results.length===actual.total&&actual.passed===actual.results.filter(item=>item.passed).length&&
            JSON.stringify(actual.failures)===JSON.stringify(actual.results.filter(item=>!item.passed).map(item=>item.label))&&
            actual.failures.length&&actual.results.every(item=>typeof item.label==='string'&&typeof item.passed==='boolean'&&
              Number.isSafeInteger(item.exitCode)&&item.passed===(item.exitCode===0))) {
            await assertCopy();
            row.error='Full tier suites failed.';
            for(const name of actual.failures)failure('full: '+name,row.error);
            row.finished=dependencies.now().toISOString();
            continue;
          }
        }
        if(result.exitCode!==0&&!(stage.id==='browser'&&browserResult.failed)&&!(stage.id==='frames'&&row.stageFailures?.length&&!frameError))throw Error(row.measuredFailure?frameError.message:result.stderr.trim()||`Installed tool exited ${result.exitCode}. See ${stage.log}`);
        if(stage.id==='full')validateFull(fullPacket(result.stdout),stage.tier||'full');
        else if(stage.id==='frames') {if(frameError)throw frameError;}
        else if(stage.id==='browser') {
          const actual=json(await dependencies.readText(stage.packet));
          const selected=await expectedBrowserNames(stage,copy.root,dependencies);
          if(!actual.failed)validateBrowser(actual,selected);
        }
        else validateCombat(json(result.stdout));
        await assertCopy();
        if(browserResult) {
          row.passedNames=browserResult.rows.filter(item=>item.passed).map(item=>item.name);
          row.validatedFailures=browserResult.rows.filter(measuredScenarioFailure).map(item=>item.name);
          for(const item of browserResult.rows.filter(item=>!item.passed))failure('browser: '+item.name,item.error);
          if(browserResult.failed)row.error='Browser scenarios failed.';
        }
        if(stage.id==='frames'&&row.stageFailures?.length) {
          for(const item of row.stageFailures)failure('frames: '+item.name,item.error);
          row.error='Frame scenarios failed.';
        }
        row.passed=!browserResult?.failed&&!row.stageFailures?.length;
      }catch(error){row.error=error.message;failure(stage.id,error.message);}
      row.finished=dependencies.now().toISOString();
    }
  }catch(error){failure('context',error.message);}
  finally {if(copy)try{await dependencies.removeCopy(copy);}catch(error){failure('copy-cleanup',error.message);}}
  packet.finished=dependencies.now().toISOString();
  let standing=[],standingText=null;
  if(!options.strict) {
    try {
      standingText=await dependencies.readText(path(root,'docs/board/checks/standing-failures.json'));
      standing=json(standingText);
      if(!Array.isArray(standing)||standing.some(item=>!item.stage||!item.name||!item.since||!item.card||!item.cause))throw Error('Invalid standing list.');
    } catch(error) {failure('standing-list',error.message);standing=[];}
  }
  const result=classifyNight(packet.failures,packet.stages,standing,!!options.strict);
  packet.status=result.status;packet.failures=result.failures;packet.nowPassing=result.nowPassing;
  if(result.nowPassing.length)dependencies.standingUpdate={original:standingText,remaining:result.remaining};

  const morning=[sizing.line,`Full check ${options.date}: ${packet.status.toUpperCase()} (${source}).`,
    ...(sizing.size==='partial'?['A partial night tests what changed since the last night; it is not a full-tier pass for a release, only a full night counts.']:[]),
    ...(result.fresh.length?[`New failures: ${result.fresh.map(row=>row.name).join(', ')}. First merge: ${firstMerge||attribution}`]:[]),
    ...result.fresh.filter(row=>row.news).map(row=>`${row.name}: ${row.news}. Listed: ${row.listedCause} Actual: ${row.error}`),
    ...packet.nowPassing.map(row=>`Now passing: ${row.stage}: ${row.name}.`),
    ...packet.stages.map(row=>`${row.passed?'PASS':'FAIL'} ${row.id}: ${row.log}`),
    ...timeLimitLines(packet),
    ...carriedFailureLines(packet),
    ...packet.stages.filter(row=>row.id==='frames').flatMap(row=>[
      ...(row.reports||[]).map(report=>`${report.quality}: p95 ${report.p95} ms, world build ${report.worldBuildMs} ms, full first-race load ${report.constructionMs} ms.`),
      ...(row.tremblantReports||[]).map(report=>`${report.scenario} ${report.quality} ${report.label}: p95 ${report.p95} ms, ${report.over33ms} slow frames.`),
      ...(row.warnings||[]).map(message=>'WARNING '+message)]),
    'First merge after last green: '+(firstMerge||attribution),
    'Compaction and push disabled; separate Kyle authorization is pending.',
    `Details: docs/board/checks/night-${options.date}.json`];
  await publishNightReports(packet,morning.join('\n')+'\n',dependencies);
  morning[1]=`Night ${options.date}: ${packet.status.toUpperCase()} (${source}).`;
  await dependencies.writeText(path(packet.evidence,'night-report.json'),JSON.stringify(packet,null,2)+'\n');
  await dependencies.writeText(path(packet.evidence,'morning.md'),morning.join('\n')+'\n'+(packet.publication.status==='refused'?'Publication refused: '+packet.publication.reason+'\n':''));
  return packet;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  // LAPTOP-TURNS: the night check takes its own window in the schedule (a turn that never waits, is never stopped, and still counts);
  // the suites it starts pass without a second turn.
  const held=await gate('night-check',process.argv.slice(2),{exempt:true,minutes:240,browser:true});
  runNight(parseNightArguments(held.args)).then(packet=>{
    if(packet.size==='none'){console.log(`Night ${packet.date}: ${packet.sizeLine} For the run log: ${packet.runLogLine}`);return;}
    console.log(`Full check ${packet.date}: ${packet.status}; docs/board/checks/night-${packet.date}.json`);
    process.exitCode=packet.status==='failed'?1:0;
  }).catch(error=>{console.error(error.message);process.exitCode=2;}).finally(()=>held.done());
}
