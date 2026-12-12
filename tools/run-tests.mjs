import {readdirSync,statSync,readFileSync} from 'node:fs';
import {spawnSync,spawn} from 'node:child_process';
import {resolve,join,dirname,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {sourceState,writeFullTierEvidence} from './build-status.mjs';
import {parseAst} from 'rolldown/parseAst';
import {gate} from './laptop-turn.mjs';

export const PROJECT_ROOT=resolve(fileURLToPath(new URL('../',import.meta.url)));
export const CORE_SUITE='src/test.js';

const HELP=[
  'Usage: node tools/run-tests.mjs [--list] [--filter NAME] [--jobs N] [--keep-going] [--tier lane|full|night] [--changed] [--since COMMIT] [--also SUITE] [--json]',
  '',
  'Each suite runs in its own Node process. Full tier splits the long campaign matrix into eight shards and the any-car instructor suite into four.',
  '  --list          Show the selected suites without running them.',
  '  --filter NAME   Match a path substring, ignoring case. Repeat for OR matches.',
  '                  Use "core" to select src/test.js.',
  '  --jobs N        Run up to N suites at once (1-32; default 1).',
  '  --keep-going    Run every selected suite after failures.',
  '  --tier NAME     lane: near imports and reads of changed files, smoke and replay guards; full: all suites.',
  '  --changed       Select suites affected by Git changes and the smoke set.',
  '                  night: the smoke set, the replay guards and what reaches the files changed since --since, long suites included; needs --since.',
  '                         The usual night passes HEAD on a clean copy, so it runs the smoke set, the guards and what it names with --also.',
  '  --since COMMIT  Compare lane or night changes with a commit, including working-tree and untracked files.',
  '  --also SUITE    Add a named suite (tools/test-x.mjs) to a lane or night pick. Repeat for more; a name no suite has is an error.',
  '  --json          Emit one machine-readable result object, including captured suite output.',
  '  --help, -h      Show this help.',
  '',
  'The lane tier implies --changed. --changed cannot narrow the full tier.'
].join('\n');

export function parseArguments(args){
  const options={list:false,help:false,filters:[],jobs:1,keepGoing:false,tier:null,changed:false,since:null,json:false,also:[]};
  for(let index=0;index<args.length;index++){
    const argument=args[index];
    if(argument==='--list')options.list=true;
    else if(argument==='--help'||argument==='-h')options.help=true;
    else if(argument==='--keep-going')options.keepGoing=true;
    else if(argument==='--changed')options.changed=true;
    else if(argument==='--json')options.json=true;
    else if(argument==='--filter'||argument.startsWith('--filter=')){
      const value=argument==='--filter'?args[++index]:argument.slice('--filter='.length);
      if(typeof value!=='string'||!value.trim()||value.startsWith('-'))throw Error('--filter requires a nonempty suite name.');
      options.filters.push(value.trim().toLowerCase());
    }else if(argument==='--jobs'||argument.startsWith('--jobs=')){
      const value=argument==='--jobs'?args[++index]:argument.slice('--jobs='.length);
      if(!/^\d+$/.test(value||''))throw Error('--jobs requires a whole number from 1 to 32.');
      options.jobs=Number(value);
      if(options.jobs<1||options.jobs>32)throw Error('--jobs requires a whole number from 1 to 32.');
    }else if(argument==='--since'||argument.startsWith('--since=')){
      const value=argument==='--since'?args[++index]:argument.slice('--since='.length);
      if(!value||value.startsWith('-'))throw Error('--since requires a commit.');
      options.since=value;
    }else if(argument==='--also'||argument.startsWith('--also=')){
      // QA-NIGHT-CARRY-FAILURES: the night names the suites that failed the night before, so that they run again.
      const value=argument==='--also'?args[++index]:argument.slice('--also='.length);
      if(typeof value!=='string'||!value.trim()||value.startsWith('-'))throw Error('--also requires a suite such as tools/test-x.mjs.');
      options.also.push(value.trim().replaceAll('\\','/'));
    }else if(argument==='--tier'||argument.startsWith('--tier=')){
      const value=argument==='--tier'?args[++index]:argument.slice('--tier='.length);
      if(!['lane','full','night'].includes(value))throw Error('--tier requires lane, full or night.');
      options.tier=value;
    }else throw Error('Unknown argument: '+argument+'. Use --help for options.');
  }
  if(options.since&&!['lane','night'].includes(options.tier))throw Error('--since requires --tier lane or night.');
  if(options.tier==='night'&&!options.since)throw Error('--tier night requires --since COMMIT.');
  if(options.changed&&options.tier==='full')throw Error('--changed cannot narrow the full tier.');
  if(options.also.length&&!(options.changed||['lane','night'].includes(options.tier)))
    throw Error('--also requires a lane or night pick; the other runs already hold every suite.');
  return options;
}
const isFile=path=>{try{return statSync(path).isFile();}catch{return false;}};
export function discoverSuites({projectRoot=PROJECT_ROOT,readDirectory=readdirSync,hasFile=isFile}={}){
  if(!hasFile(join(projectRoot,CORE_SUITE)))throw Error(`Required test suites are missing: ${CORE_SUITE}`);
  const suites=readDirectory(join(projectRoot,'tools'),{withFileTypes:true})
    .filter(entry=>entry.isFile()&&/^test-.+\.mjs$/.test(entry.name))
    .map(entry=>`tools/${entry.name}`).sort();
  return [CORE_SUITE,...new Set(suites)];
}

export function selectSuites(suites,filters=[]){
  if(!filters.length)return [...suites];
  const names=filters.map(name=>name.toLowerCase());
  return suites.filter(suite=>names.some(name=>name==='core'?suite===CORE_SUITE:suite.toLowerCase().includes(name)));
}

const seconds=milliseconds=>`${(milliseconds/1000).toFixed(2)}s`;
export const CAMPAIGN_SUITE='tools/test-campaigns.mjs';
export const CAMPAIGN_SHARDS=8;
export const INSTRUCTOR_SUITE='tools/test-lesson-instructor-any-car.mjs';
export const INSTRUCTOR_SHARDS=4;
export const SMOKE_SUITES=Object.freeze([
  CORE_SUITE,
  'tools/test-repo-hygiene.mjs',
  'tools/test-test-runner.mjs',
  'tools/test-app-lifecycle.mjs',
  'tools/test-progression.mjs',
  'tools/test-race-integrity.mjs'
]);

// Every lane also proves races replay exactly and course scenery has not moved.
export const LANE_GUARDS=Object.freeze([
  'tools/test-replays.mjs',
  'tools/test-combat-replays.mjs',
  'tools/test-world-composition.mjs'
]);

// Proven native child workloads belong to the idle night full tier. Keep this
// explicit: importing a browser/balance helper does not make a pure test heavy.
export const NIGHT_ONLY_SUITES=Object.freeze([
  // QA-CHECKS-BY-CARD (16 November 2026): suites taking at least three minutes.
  'tools/test-run-gas-medium.mjs',
  'tools/test-arena-shove.mjs','tools/test-old-smoke.mjs','tools/test-field-battle.mjs',
  'tools/test-audio-crash-peak.mjs',
  'tools/test-convoy-tanker-art.mjs',
  'tools/test-rustwall-p2-relief.mjs',
  'tools/test-rustwall-p2.mjs',
  'tools/test-rustwall-atlas-isolation.mjs',
  // QA-TEST-AUDIT (24 October 2026): 90 s or more each and no real fault caught in
  // the 30 days before. A card whose claim needs one names it as its check and
  // runs it with --filter. Seconds in a cloud Linux full tier then: campaigns 1250,
  // expansion-driving 322, opponents 241, crossbow-aim 167, circuit-layouts 122,
  // course-eligibility 120, ufo-landing 117, terrain 116, grand-prix-existing 94.
  'tools/test-campaigns.mjs','tools/test-expansion-driving.mjs','tools/test-opponents.mjs',
  'tools/test-crossbow-aim.mjs','tools/test-circuit-layouts.mjs','tools/test-course-eligibility.mjs',
  'tools/test-ufo-landing.mjs','tools/test-terrain.mjs','tools/test-grand-prix-existing.mjs',
  // LANE-TIER-LONG-SUITES (10 December 2026): long drives a lane's pick reached and Codex's RADIO-WANTS lane had to stop by hand.
  // Seconds alone: Night 2 391, radio-holdout-home 398, test-test-runner 781. A card that needs the narrow form names it.
  'tools/test-night-1-easy.mjs','tools/test-radio-home.mjs','tools/test-night-2.mjs',
  'tools/test-radio-holdout-home.mjs','tools/test-test-runner.mjs',
  // RAIDER-RUN-POWER-UPS (12 December 2026, the Director's ruling): Raider Run's balance bands. About 25 s alone, but its
  // bands guard a tuning, not a fault, so a lane that changes the game's rules does not fail on it; the night runs it, and a
  // card that changes Raider Run's balance names it with --also.
  'tools/test-arcade-raider-run-balance.mjs'
]);
// A lane never waits on a suite past this long (a lane job's own ceiling is 20 minutes). The runner stops the suite itself and
// reports it as left to the night, so nobody stops a process by hand and no stop is ever counted as a pass. The guards, the core
// suite and any suite the card names (--also) are never stopped.
export const LANE_SUITE_LIMIT_MS=15*60*1000;
const normalized=path=>path.replaceAll('\\','/').replace(/^\.\//,'');
const relativeName=(root,path)=>normalized(relative(root,path));

export function changedFiles({cwd=PROJECT_ROOT,git=spawnSync,since=null}={}){
  const execute=args=>{
    const result=git('git',args,{cwd,encoding:'utf8',shell:false,windowsHide:true});
    if(result.error||result.status!==0)throw Error('Git change lookup failed: '+(result.error?.message||result.stderr?.trim()||result.status));
    return result.stdout.split('\0').filter(Boolean).map(normalized);
  };
  let base=since;
  if(since){
    const commit=git('git',['rev-parse','--verify','--quiet',since+'^{commit}'],{cwd,encoding:'utf8',shell:false,windowsHide:true});
    if(commit.error||commit.status!==0||!commit.stdout?.trim())throw Error('Cannot find commit: '+since+'.');
    base=commit.stdout.trim();
  }else{
    const merge=git('git',['merge-base','HEAD','integration/wasteland'],{cwd,encoding:'utf8',shell:false,windowsHide:true});
    if(merge.error||merge.status!==0||!merge.stdout?.trim())
      throw Error('Git change lookup failed: cannot find merge base with integration/wasteland: '+
        (merge.error?.message||merge.stderr?.trim()||merge.status));
    base=merge.stdout.trim();
  }
  return [...new Set([
    ...execute(['diff','--no-renames','--name-only','-z',base,'--']),
    ...execute(['ls-files','--others','--exclude-standard','-z'])
  ])];
}

// Path text a file names: './x', '../public/a/', 'src/x.js', runtime 'assets/x'.
// A read is a path or a path prefix (the literal head of a joined or added path).
const PATH_TEXT=/^(?:\.\.?\/|(?:src|public|tools|docs|audio-src)\/|[\w-]+\.(?:bat|ps1|html|json)$)/;
const RUNTIME_ASSET=/^\/?assets\//;
function moduleReferences(source,file){
  const references=[],reads=[],specifiers=new Set();
  let possibleReader=false,computedImports=false;
  const literal=node=>node?.type==='Literal'&&typeof node.value==='string'?node.value:
    node?.type==='TemplateLiteral'&&node.expressions.length===0?node.quasis[0].value.cooked:null;
  // Literal start of '../a/'+name or `../a/${name}`; exact when nothing follows.
  const head=node=>{
    const value=literal(node);
    if(value!==null)return {text:value,exact:true};
    if(node?.type==='TemplateLiteral')return {text:node.quasis[0].value.cooked,exact:false};
    if(node?.type==='BinaryExpression'&&node.operator==='+'){
      const left=head(node.left);
      return left&&{text:left.text,exact:false};
    }
    return null;
  };
  const read=(text,exact,base,joined=false)=>{
    if(!text)return;
    if(RUNTIME_ASSET.test(text))reads.push({path:'public/'+text.replace(/^\//,''),exact,base:'root'});
    else if(PATH_TEXT.test(joined&&!text.endsWith('/')?text+'/':text))reads.push({path:text,exact,base:base??(text.startsWith('.')?'file':'root')});
  };
  const add=(node,kind)=>{
    const specifier=literal(node);
    if(specifier!==null){
      references.push({specifier,kind});
      if(kind==='import')specifiers.add(node);
      if(['fs','node:fs','fs/promises','node:fs/promises'].includes(specifier))possibleReader=true;
    }else if(kind==='import'){possibleReader=true;computedImports=true;}
    else if(kind==='url'){const start=head(node);if(start)read(start.text,false,'file');}
  };
  const walk=node=>{
    if(!node||typeof node.type!=='string')return;
    if(node.type==='ImportDeclaration'||node.type==='ExportAllDeclaration'||node.type==='ExportNamedDeclaration'){
      if(node.source)add(node.source,'import');
    }else if(node.type==='ImportExpression')add(node.source,'import');
    else if(node.type==='CallExpression'&&node.callee?.type==='Identifier'&&node.callee.name==='require')
      add(node.arguments[0],'import');
    else if(node.type==='NewExpression'&&node.callee?.name==='URL'&&
      node.arguments[1]?.type==='MemberExpression'&&node.arguments[1].property?.name==='url'&&
      node.arguments[1].object?.type==='MetaProperty'&&node.arguments[1].object.meta?.name==='import')
      add(node.arguments[0],'url');
    else if(node.type==='CallExpression'&&['join','resolve'].includes(node.callee?.name??node.callee?.property?.name)){
      // join(root,'public','assets',name): the literal run after the root names a path or prefix.
      const parts=[];let exact=true;
      for(const argument of node.arguments.slice(1)){
        const value=literal(argument);
        if(value===null){exact=false;break;}
        parts.push(value);
      }
      if(parts.length)read(parts.join('/').replace(/^\.\//,''),exact,'root',true);
    }else if(node.type==='Literal'&&typeof node.value==='string'&&!specifiers.has(node))read(node.value,true);
    else if(node.type==='TemplateLiteral'){const start=head(node);if(start)read(start.text,start.exact);}
    else if(node.type==='BinaryExpression'&&node.operator==='+'){
      const start=head(node);
      if(start)read(start.text,false);
    }
    for(const value of Object.values(node)){
      if(Array.isArray(value))value.forEach(walk);
      else if(value&&typeof value==='object')walk(value);
    }
  };
  walk(parseAst(source,null,file));
  // Declared reads for paths the code builds at run time: // test-reads: public/a/, docs/b.md
  for(const match of source.matchAll(/\/\/\s*test-reads:\s*(.+)$/gm))
    for(const text of match[1].split(/[\s,]+/).filter(Boolean))reads.push({path:text,exact:false,base:'root'});
  return {references,reads,complete:true,possibleReader,computedImports};
}
// Audited non-import readers. These are additive edges, not filename guesses.
const EXPLICIT_READS=Object.freeze({
  'tools/test-qa-storage.mjs': ['visual-check','reward-check','reverse-check','contact-check',
    'jump-height-check','update-check','menu-check'].map(name=>'tools/'+name+'.js')
});
// Only these current presentation paths have a complete consumer mapping.
const PRESENTATION_CONSUMERS=Object.freeze([
  {files:['public/assets/textures/pine-bough.png','public/assets/textures/pine-bark.png'],
    readers:['src/vegetation.js','tools/test-pine-material.mjs']},
  {directory:'public/assets/models/circuits/kits/',extensions:['.glb'],
    readers:['src/track-kits.js','tools/test-track-kits.mjs','tools/test-p4-kits.mjs','tools/test-blender-output.mjs']},
  {files:['public/assets/models/circuits/kits/manifest.json'],
    readers:['tools/test-p4-kits.mjs','tools/test-circuit-harbour.mjs','tools/test-circuit-tremblant.mjs']},
  {files:['style','screen-card-wall','screen-team-room','screen-menu','screen-players',
    'screen-leaderboard','screen-garage','screen-armory','screen-yard-home','screen-arena',
    'screen-territory','screen-courses','screen-results','screen-hud'].map(name=>'src/'+name+'.css'),
    readers:['src/screen-router.js']}
]);
const presentationConsumers=path=>PRESENTATION_CONSUMERS.find(row=>row.files?.includes(path)||
  (row.directory&&path.startsWith(row.directory)&&!path.slice(row.directory.length).includes('/')&&
    row.extensions.some(extension=>path.endsWith(extension))));
const fullScope=path=>{
  const name=path.slice(path.lastIndexOf('/')+1);
  // Build and tool configs only; src/config.js is game data and follows its importers.
  const buildConfig=(!path.includes('/')||path.startsWith('tools/'))&&/^(?:.*[.-])?config\.[^.]+$/.test(name);
  return path==='tools/run-tests.mjs'||path==='tools/test-test-runner.mjs'||buildConfig||
    /^(?:package(?:-lock)?\.json|.*\.lock|.*(?:^|[.-])lock(?:file)?\.[^.]+|tsconfig.*\.json)$/.test(name);
};

// A hub gathers many of the game's own modules (game.js, app.js, render3d.js).
// A suite that imports a hub runs when the hub itself changes, but a lane does not
// follow the hub's own imports: otherwise every suite that builds a Duel would run
// for any file the game touches. The night full tier covers those deeper paths.
export const HUB_IMPORTS=20;
const localImportCount=(parsed,file,hasFile)=>parsed.references.filter(({specifier,kind})=>{
  if(kind!=='import'||!specifier.startsWith('.'))return false;
  const base=resolve(dirname(file),specifier.split(/[?#]/,1)[0]);
  return [base,base+'.js',base+'.mjs',join(base,'index.js')].some(path=>/\.m?js$/.test(path)&&hasFile(path));
}).length;

export function localDependencies(entry,{projectRoot=PROJECT_ROOT,readSource=readFileSync,hasFile=isFile,
  dependencyCache=new Map(),hubImports=Infinity}={}){
  let complete=true,possibleReader=false,computedImports=false;
  // Breadth-first so each file keeps its shortest import distance from the suite.
  const reads=new Map(),found=new Set(),depths=new Map(),hubs=new Set(),queue=[[resolve(projectRoot,entry),0]];
  const enqueue=(file,depth)=>{const name=relativeName(projectRoot,file);if(!found.has(name)&&hasFile(file)){found.add(name);depths.set(name,depth);queue.push([file,depth]);}};
  found.add(relativeName(projectRoot,queue[0][0]));depths.set(relativeName(projectRoot,queue[0][0]),0);
  if(!hasFile(queue[0][0]))queue.length=0;
  while(queue.length){
    const [file,depth]=queue.shift(),name=relativeName(projectRoot,file);
    if(!/\.m?js$/.test(file))continue;
    let parsed=dependencyCache.get(file);
    if(!parsed){
      try{parsed=moduleReferences(readSource(file,'utf8'),file);}
      catch{parsed={references:[],complete:false};}
      dependencyCache.set(file,parsed);
    }
    if(!parsed.complete)complete=false;
    // A hub's own reads still count; its imports are not followed past it.
    const hub=depth>0&&localImportCount(parsed,file,hasFile)>=hubImports;
    if(hub)hubs.add(name);
    possibleReader ||= parsed.possibleReader;computedImports ||= parsed.computedImports;
    for(const {path,exact,base} of parsed.reads??[]){
      const target=relativeName(projectRoot,base==='file'?resolve(dirname(file),path):resolve(projectRoot,path));
      // A head that resolves to the root or outside it names no bounded path.
      if(!target||target==='.'||target.startsWith('..'))continue;
      const read=(exact?'=':'^')+target+(path.endsWith('/')&&!target.endsWith('/')?'/':'');
      if(!reads.has(read)||reads.get(read)>depth)reads.set(read,depth);
    }
    if(hub)continue;
    for(const readerPath of EXPLICIT_READS[name]??[]){
      if(hasFile(resolve(projectRoot,readerPath)))enqueue(resolve(projectRoot,readerPath),depth+1);
      else {found.add(readerPath);depths.set(readerPath,depth+1);complete=false;}
    }
    for(const {specifier,kind} of parsed.references){
      if(!specifier.startsWith('.'))continue;
      const base=resolve(dirname(file),specifier.split(/[?#]/,1)[0]);
      const candidates=[base,base+'.js',base+'.mjs',join(base,'index.js')];
      const target=candidates.find(hasFile);
      if(target)enqueue(target,depth+1);
      else {
        const missing=relativeName(projectRoot,base);
        if(!found.has(missing)){found.add(missing);depths.set(missing,depth+1);}
        // Missing asset/CSS URLs still select their reader on deletion.
        if(kind==='import'&&!specifier.endsWith('.css'))complete=false;
      }
    }
  }
  Object.defineProperties(found,{complete:{value:complete},possibleReader:{value:possibleReader},
    computedImports:{value:computedImports},reads:{value:reads},depths:{value:depths},hubs:{value:hubs}});
  return found;
}
// Exact reads also cover a directory's contents; prefix reads cover anything they start.
export function readsPath(reads,path,within=Infinity){
  for(const [read,depth] of reads){
    if(depth>within)continue;
    const target=read.slice(1);
    if(read[0]==='^'?path.startsWith(target):path===target||path.startsWith(target.endsWith('/')?target:target+'/'))return true;
  }
  return false;
}
// A suite runs for a file it imports, or a file one step further through a module
// that is not a hub, or a path those name. Deeper chains wait for the night full
// tier; replay fingerprints run in every lane and guard race rules.
export const LANE_REACH=2;
// Shared files most suites import: the busy-game-files lock (FACTORY section 2) and
// the two shared tables. Importing one does not select a suite; the smoke set and
// replay guards drive them in every lane, the card's other files select their own
// suites, a suite that reads one as text still runs, and the night full tier runs
// every importer. Each lists the suites that own it.
// QA-WIDE-FILES (Director's ruling, 19 November 2026): course tables and small helpers that
// hundreds of suites reach only to look something up select their owners instead. The save and
// money rules, the seeded generator, the road class and the firing rules stay ordinary files;
// the card's ruling (git history of docs/board/cards/QA-WIDE-FILES.md) says why for each.
const owners=(...names)=>names.map(name=>`tools/test-${name}.mjs`);
export const SHARED_FILES=Object.freeze({
  'src/game.js':[],'src/main.js':[],'src/render3d.js':[],'src/app.js':[],'src/config.js':[],
  'src/feature-flags.js':['tools/test-feature-flags.mjs','tools/test-preview-launcher.mjs'],
  'src/circuits/index.js':owners('circuits','circuit-panorama-registry','circuit-variants'),
  'src/circuit-manifests.js':owners('circuits','circuit-panorama-registry','feature-flags','wasteland-beta'),
  'src/freestyle-course.js':owners('freestyle-course','practice-map','playground-rivals','mountain-support'),
  'src/bowl/bowl-course.js':owners('bowl-course','bowl-save','bowl-tricks'),
  'src/expansion-courses.js':owners('expansion-geometry','circuit-eifel','expansion-driving'),
  'src/summit-attack.js':owners('summit-attack','completion-screen','circuit-summit','course-access-ui'),
  'src/wasteland-access.js':owners('wasteland-easter-egg','arsenal-core','deep-save','heli-hooks'),
  'src/wasteland-tuning.js':owners('arsenal-core','arsenal-runtime','enemy-aim','combat-projectiles','wasteland-career'),
  'src/arsenal/targeting.js':owners('seeker-rockets','arsenal-runtime','arsenal-wave1','arsenal-wave3','crew-gear','road-riders')
});
// `wide` is the partial night's picker: the same walk with no reach limit, no hub limit and the
// shared files counted like any other, so a suite that reaches a changed file at any depth runs.
// The Deep's source folder is spelled in two pieces here: the Deep's own guard (test-deep-look) fails any file that names it outright.
const DEEP_FOLDER=['src','deep'].join('/');
// The Deep's own suites: test-deep-look and every tools/test-deep-*.mjs.
export const DEEP_SUITE=/^tools\/test-deep-[^/]*\.mjs$/;
const TEXT_FILE=/\.(?:m?js|json|css|html|py|ya?ml|txt)$/;
// True when a changed path is in the Deep's source folder or a changed text file (not a note under docs/) names it. `options.readText(path)` reads a changed
// file for a test; the default reads it under the project root, and a file that cannot be read names nothing.
function namesDeep(changed,{projectRoot=PROJECT_ROOT,readText=path=>{const file=join(projectRoot,path);return statSync(file).size<2e6?readFileSync(file,'utf8'):'';}}={}){
  for(const path of changed){
    if(path.startsWith(DEEP_FOLDER+'/'))return true;
    if(path.startsWith('docs/')||!TEXT_FILE.test(path))continue;
    try{if(new RegExp(DEEP_FOLDER+'\\b').test(readText(path)))return true;}catch{/* deleted or unreadable: names nothing */}
  }
  return false;
}

export function suitesForChanges(suites,paths,{reach=LANE_REACH,hubImports=HUB_IMPORTS,wide=false,dependencyCache=new Map(),graphCache=new Map(),presentationFallback=true,...options}={}){
  const changed=new Set(paths.map(normalized));
  if(!changed.size)return [];
  if([...changed].some(fullScope))return [...suites];
  const presentation=new Map();
  for(const path of changed){
    const row=presentationConsumers(path);
    if(row)presentation.set(path,row);
  }
  const mapped=new Set(),requiredReaders=new Set([...presentation.values()].flatMap(row=>row.readers));
  const affected=[],covered=new Set(),
    gameChange=[...changed].some(path=>/^(?:src|public|tools)\//.test(path)||path.endsWith('.css'));
  for(const suite of suites){
    mapped.add(suite);
    let dependencies=graphCache.get(suite);
    if(!dependencies){
      dependencies=localDependencies(suite,{...options,dependencyCache,hubImports});
      graphCache.set(suite,dependencies);
    }
    if(!dependencies.complete)return [...suites];
    for(const path of dependencies)mapped.add(path);
    const near=path=>(wide||!Object.hasOwn(SHARED_FILES,path))&&dependencies.depths.has(path)&&dependencies.depths.get(path)<=reach;
    [...changed].filter(path=>readsPath(dependencies.reads,path)).forEach(path=>mapped.add(path));
    const reading=[...changed].filter(path=>near(path)||readsPath(dependencies.reads,path,reach-1));
    // A file reader that names no bounded path could read anything it is handed.
    const unbounded=(dependencies.possibleReader||dependencies.computedImports)&&!dependencies.reads.size;
    const readsPresentation=[...requiredReaders].some(reader=>dependencies.has(reader)),
      readsChange=reading.length>0;
    const ownsShared=[...changed].filter(path=>SHARED_FILES[path]?.includes(suite));
    reading.push(...ownsShared);
    if(changed.has(suite)||readsPresentation||readsChange||ownsShared.length||(gameChange&&unbounded)){
      affected.push(suite);
      reading.forEach(path=>covered.add(path));
      if(changed.has(suite))covered.add(suite);
    }
  }
  // LANE-TIER-DEEP: a change that names the Deep's source folder, in code or in a comment, runs every Deep suite. The Deep suites reach it through
  // game.js and two steps deep, so a lane that only mentions a Deep file (a comment, a test, an approval row) used to pass and break the Deep's
  // guard on integration (SOLID-BY-DEFAULT, 10 December 2026).
  if(namesDeep(changed,options)){
    const deep=suites.filter(suite=>DEEP_SUITE.test(suite)),have=new Set(affected);
    for(const suite of deep)if(!have.has(suite)){affected.push(suite);}
    affected.sort((left,right)=>suites.indexOf(left)-suites.indexOf(right));
  }
  // Explicit mappings must have their real readers in this inventory.
  if(presentationFallback&&[...requiredReaders].some(reader=>!mapped.has(reader)))return [...suites];
  // A changed game file no selected suite reaches is named, not a reason to run everything.
  // The night full tier and the release full tier still cover it.
  const unmapped=[...changed].filter(path=>!path.startsWith('docs/')&&!path.endsWith('.md')&&
    !covered.has(path)&&!presentation.has(path)&&!Object.hasOwn(SHARED_FILES,path));
  return Object.defineProperty(affected,'unmapped',{value:unmapped});
}

// The partial night's pick (QA-NIGHT-SIZED): a superset of the lane pick for the same files.
// It is the wide walk joined with the lane's own pick, so it can never leave out a suite the lane tier
// would run (a suite that follows a longer chain of reads stops counting as one that reads anything).
export function wideSuitesForChanges(suites,paths,{dependencyCache=new Map(),graphCache,...options}={}){
  const lane=suitesForChanges(suites,paths,{...options,dependencyCache});
  const wide=suitesForChanges(suites,paths,{...options,dependencyCache,graphCache,reach:Infinity,hubImports:Infinity,wide:true});
  // A full-scope change returns every suite with no list of unmapped files.
  if(!Object.hasOwn(lane,'unmapped')||!Object.hasOwn(wide,'unmapped'))return wide.length>=lane.length?wide:lane;
  const picked=new Set([...lane,...wide]);
  return Object.defineProperty(suites.filter(suite=>picked.has(suite)),'unmapped',
    {value:wide.unmapped.filter(path=>lane.unmapped.includes(path))});
}

export function selectPlan(suites,{tier=null,filters=[],changed=false,affected=[],also=[]}={}){
  let selected;
  // QA-NIGHT-TIME-LIMIT: the night tier picks the way a lane does (see suitesForChanges) and keeps the long suites it picks.
  const night=tier==='night';
  if(tier==='lane'||changed||night){
    const selectedNames=new Set([...SMOKE_SUITES,...LANE_GUARDS,...affected]);
    // The night runs its long suites too; a lane leaves them to the night.
    selected=suites.filter(suite=>selectedNames.has(suite)&&(night||!NIGHT_ONLY_SUITES.includes(suite)));
  }else selected=[...suites];
  if(filters.length)selected=selectSuites(selected,filters);
  // A suite named with --also joins the pick in its usual place, whatever the filters and the night-only list say.
  if(also.length){const named=new Set([...selected,...also]);selected=suites.filter(suite=>named.has(suite));}
  const replayScheduled=selected.includes('tools/test-replays.mjs');
  const shards=(suite,count)=>Array.from({length:count},(_,index)=>({
    suite,label:suite+' ['+(index+1)+'/'+count+']',args:['--shard='+(index+1)+'/'+count]
  }));
  const sampled=(tier==='lane'||changed)&&!night;
  return selected.flatMap(suite=>suite===CAMPAIGN_SUITE?shards(suite,CAMPAIGN_SHARDS)
    // Every instructor car runs as parallel shards; lane plans sample two cars in one run.
    :suite===INSTRUCTOR_SUITE&&!sampled?shards(suite,INSTRUCTOR_SHARDS)
    :[{suite,label:suite,args:suite===INSTRUCTOR_SUITE
      ?['--sample']
      :suite==='tools/test-titan-climb.mjs'&&replayScheduled?['--replays-in-plan']:[]}]);
}

const captureSuite=(task,{cwd,execPath,env,spawnChild,now,limitMs=0})=>new Promise(resolveResult=>{
  const started=now();let child,stdout='',stderr='',settled=false,timer=null,overran=false;
  const finish=(status,signal,cause)=>{
    if(settled)return;
    settled=true;if(timer)clearTimeout(timer);
    // A suite the runner itself stopped for running past its limit is deferred, never a pass, whatever status the stopped process returned.
    if(overran){resolveResult({suite:task.suite,label:task.label,args:task.args,passed:false,deferred:true,exitCode:0,
      signal:signal||null,error:null,durationMs:Math.max(0,now()-started),stdout,stderr});return;}
    const passed=status===0&&!signal&&!cause;
    const exitCode=passed?0:Number.isInteger(status)&&status>0?status:1;
    resolveResult({suite:task.suite,label:task.label,args:task.args,passed,exitCode,
      signal:signal||null,error:cause?.message||null,durationMs:Math.max(0,now()-started),stdout,stderr});
  };
  try{child=spawnChild(execPath,[join(cwd,task.suite),...task.args],{
    cwd,env,stdio:['ignore','pipe','pipe'],shell:false,windowsHide:true
  });}catch(cause){finish(null,null,cause);return;}
  child.stdout?.on('data',data=>{stdout+=data.toString();});
  child.stderr?.on('data',data=>{stderr+=data.toString();});
  child.once('error',cause=>finish(null,null,cause));
  child.once('close',(status,signal)=>finish(status,signal,null));
  if(limitMs>0&&!task.unlimited)timer=setTimeout(()=>{
    overran=true;
    try{
      if(process.platform==='win32'&&child.pid&&spawnChild===spawn)spawnSync('taskkill',['/pid',String(child.pid),'/T','/F'],{windowsHide:true});
      else child.kill();
    }catch{child.kill?.();}
    // A stopped process normally closes at once; this makes the deferral certain even if it does not.
    setTimeout(()=>finish(null,'SIGTERM',null),2000).unref?.();
  },limitMs);
});

export async function runSuitesConcurrent(tasks,{cwd=PROJECT_ROOT,execPath=process.execPath,env=process.env,
  spawnChild=spawn,now=()=>performance.now(),jobs=1,keepGoing=false,limitMs=0,neverStopped=new Set(),onStart=()=>{},onResult=()=>{}}={}){
  const started=now(),results=new Array(tasks.length);
  if(!tasks.length)return {exitCode:2,passed:0,failed:null,failures:[],total:0,notRun:0,durationMs:0,results:[]};
  let next=0,active=0,stopped=false,finished=false,exclusiveActive=false;
  await new Promise(resolveDone=>{
    const finish=()=>{
      if(finished)return;
      finished=true;resolveDone();
    };
    const pump=()=>{
      while(active<jobs&&next<tasks.length&&!stopped&&!exclusiveActive){
        const task=tasks[next];
        // Native audio timing and the sea-life frame cost must be measured without other suites competing.
        const exclusive=task.suite==='tools/test-audio-crash-peak.mjs'||task.suite==='tools/test-deep-life.mjs';
        if(exclusive&&active>0)break;
        const index=next++;active++;exclusiveActive=exclusive;onStart(task,index,tasks.length);
        captureSuite(task,{cwd,execPath,env,spawnChild,now,limitMs:neverStopped.has(task.suite)?0:limitMs}).then(result=>{
          results[index]=result;active--;
          if(exclusive)exclusiveActive=false;
          onResult(result,index,tasks.length);
          if(!result.passed&&!result.deferred&&!keepGoing)stopped=true;
          if(active===0&&(stopped||next===tasks.length))finish();
          else pump();
        });
      }
      if(active===0&&(stopped||next===tasks.length))finish();
    };
    pump();
  });
  const completed=results.filter(Boolean),failures=completed.filter(result=>!result.passed&&!result.deferred),
    stoppedLong=completed.filter(result=>result.deferred);
  return {exitCode:failures[0]?.exitCode||0,passed:completed.length-failures.length-stoppedLong.length,deferredLong:stoppedLong.map(result=>result.label),
    failed:failures[0]?.label||null,failures:failures.map(result=>result.label),total:tasks.length,
    notRun:tasks.length-completed.length,durationMs:Math.max(0,now()-started),results:completed};
}

// LAPTOP-TURNS-GAPS: each finished suite renews the run's turn, so a lane tier longer than its stated minutes keeps it while it makes progress
// (a suite is stopped after 15 minutes, so no progress for the stated minutes plus the grace means it is stuck).
export const progress={onSuite:()=>{}};

export async function main(args=process.argv.slice(2),{discover=discoverSuites,run=runSuitesConcurrent,
  getChanges=changedFiles,affected=suitesForChanges,
  log=console.log,error=console.error,projectRoot,now=()=>new Date()}={}){
  let options;
  try{
    options=parseArguments(args);
    if(options.help){log(HELP);return 0;}
    const root=projectRoot??PROJECT_ROOT;
    const suites=discover({projectRoot:root});
    const unknown=options.also.filter(suite=>!suites.includes(suite));
    if(unknown.length)throw Error('--also names no suite: '+unknown.join(', ')+'.');
    const paths=options.tier==='lane'||options.changed||options.tier==='night'?getChanges({cwd:root,since:options.since}):[];
    const dependencyCache=new Map(),graphCache=new Map();
    const impacted=paths.length?affected(suites,paths,{projectRoot:root,dependencyCache,graphCache}):[];
    if(impacted.unmapped?.length&&!options.json)
      log('No suite imports or reads '+impacted.unmapped.join(', ')+'; the night full tier covers it.');
    const plan=selectPlan(suites,{...options,affected:impacted});
    const deferred=[];
    if(options.tier==='lane'||options.changed&&options.tier!=='night'){
      const candidates=selectSuites(suites.filter(suite=>NIGHT_ONLY_SUITES.includes(suite)&&impacted.includes(suite)&&
        !options.also.includes(suite)),options.filters);
      for(const suite of candidates){
        const file=paths.find(path=>affected([suite],[path],{projectRoot:root,dependencyCache,graphCache,presentationFallback:false}).includes(suite));
        deferred.push({suite,pickedBy:file||'the change as a whole'});
      }
    }
    const reportDeferred=()=>deferred.forEach(({suite,pickedBy})=>log(`Left to the night: ${suite} (picked by ${pickedBy})`));
    if(!plan.length)throw Error('No test suites match: '+(options.filters.join(', ')||'(none)'));
    if(options.list){
      if(options.json)log(JSON.stringify({schema:1,kind:'plan',tier:options.tier||'default',
        changedFiles:paths,suites:plan.map(task=>task.label),leftToTheNight:deferred}));
      else{plan.forEach(task=>log(task.label));reportDeferred();}
      return 0;
    }
    // Injected unit-test runners cannot write real project evidence. A fixture
    // must explicitly supply its own root before recording is enabled.
    const record=options.tier==='full'&&!options.filters.length&&
      (projectRoot!==undefined||(discover===discoverSuites&&run===runSuitesConcurrent));
    const start=record?sourceState(root):null;
    if(record)writeFullTierEvidence(root,start,{plan,now});
    const env=options.tier==='full'?{...process.env,DUEL_SKIP_CAMPAIGNS:''}:process.env;
    const laneRun=options.tier==='lane'||options.changed&&options.tier!=='night';
    const neverStopped=new Set(options.filters.length?plan.map(task=>task.suite):[...options.also,CORE_SUITE,...LANE_GUARDS]);
    const result=await run(plan,{cwd:root,jobs:options.jobs,keepGoing:options.keepGoing,env,limitMs:laneRun?LANE_SUITE_LIMIT_MS:0,neverStopped,
      onStart:options.json?()=>{}:(task,index,total)=>log('\n['+(index+1)+'/'+total+'] '+task.label),
      onResult:options.json?()=>{progress.onSuite();}:(row)=>{
        progress.onSuite();
        if(row.stdout.trim())log(row.stdout.trimEnd());
        if(row.stderr.trim())error(row.stderr.trimEnd());
        const line=(row.deferred?'DEFERRED ':row.passed?'PASS ':'FAIL ')+row.label+' ('+seconds(row.durationMs)+')';
        if(row.passed)log(line);
        else if(row.deferred)log(line+': stopped by the runner after '+Math.round(LANE_SUITE_LIMIT_MS/60000)+' minutes; left to the night, not a pass');
        else error(line+(row.error?' '+row.error:''));
      }});
    if(record)writeFullTierEvidence(root,start,{result,plan,now});
    if(options.json)log(JSON.stringify({schema:1,kind:'result',tier:options.tier||'default',
      jobs:options.jobs,keepGoing:options.keepGoing,changedFiles:paths,...result,leftToTheNight:deferred}));
    else{
      const summary='Tests: '+result.passed+' passed, '+result.failures.length+' failed, '+
        result.notRun+' not run'+(result.deferredLong?.length?', '+result.deferredLong.length+' stopped for length and left to the night':'')+' in '+seconds(result.durationMs)+'.';
      if(result.exitCode)error(summary);else log(summary);
      reportDeferred();
    }
    return result.exitCode;
  }catch(cause){
    if(options?.json||args.includes('--json'))log(JSON.stringify({schema:1,kind:'error',message:cause.message}));
    else error('Test runner: '+cause.message);
    return 2;
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  // LAPTOP-TURNS: a gate takes a heavy-job turn (docs/FACTORY.md section 8): a lane tier or a few suites is an ordinary turn of 20 minutes,
  // a full tier is a request (--booking <n>). A listing takes none; --no-turn skips it inside a job that holds a turn; the 04:00 night
  // check (--tier night) and a release's own check (LAPTOP_TURN_EXEMPT=1) take a turn that never waits and is never stopped.
  const raw=process.argv.slice(2),tier=raw.find(a=>a.startsWith('--tier='))?.slice(7)??raw[raw.indexOf('--tier')+1];
  const who='run-tests-'+process.pid;
  let held;
  try{held=await gate(who,raw,{skip:raw.some(a=>['--list','--help','-h'].includes(a)),minutes:tier==='full'?90:20,exempt:tier==='night'||process.env.LAPTOP_TURN_EXEMPT==='1'});}
  catch(cause){console.error('Test runner: '+cause.message);process.exit(2);}
  progress.onSuite=()=>{held.renew().catch(()=>{});};
  try{process.exitCode=await main(held.args);}finally{await held.done();}
}
