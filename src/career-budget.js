import {CAREER_FORMAT,LEGACY_SHARED_BEST_KEY,TOWN_POINTER_KEY,captureCareer,careerStringify,openedTownRecords,parseCareerExport} from './career-backup.js';
import {ARCHIVE_POINTER_KEY,readCareerArchivePointer} from './career-archives.js';
import {loadLeaderboard} from './leaderboard.js';
import {loadGhosts} from './ghost.js';
import {announceCareerSave} from './career-save-signal.js';

export const ORIGIN_BUDGET_BYTES=4_000_000;
export const ORIGIN_POINTER_KEY='__the_duel_origin_pointer_v1';
export const ORIGIN_JOURNAL_KEY='__the_duel_origin_journal_v1';
const PRIMARY_ID='origin-primary-v1';
const GHOST_KEY='the-duel-ghosts-v1',BOARD_KEY='the-duel-leaderboard-v1';
const TELEMETRY_KEY='the-duel-lap-telemetry-v1';
const isRecordKey=key=>key===GHOST_KEY||key===TELEMETRY_KEY;
export const CAREER_WRITER_LOCK='the-duel-career-writer-v1';

function writerError(code,message){return Object.assign(new Error(message),{code});}
// Acquisition resolves separately: the callback promise keeps the browser lock
// for this document's lifetime without preventing startup from continuing.
export function acquireCareerWriter({locks=globalThis.navigator?.locks,name=CAREER_WRITER_LOCK,
  eventTarget=globalThis,reload=()=>globalThis.location?.reload()}={}){
  if(typeof locks?.request!=='function')return Promise.reject(writerError('CAREER_WRITER_UNAVAILABLE',
    'This browser cannot secure career storage. Enable browser storage access, then reload.'));
  return new Promise((resolve,reject)=>{
    let active=false,suspended=false,claimed=false;
    const assertActive=()=>{
      if(!active||suspended)throw writerError('CAREER_WRITER_INACTIVE',
        'This career writer is inactive. Reload before playing or saving.');
    };
    const lease=Object.freeze({assertActive,claim(){assertActive();
      if(claimed)throw writerError('CAREER_WRITER_CLAIMED','This career writer already owns a storage facade.');
      claimed=true;
    }});
    Promise.resolve().then(()=>locks.request(name,{mode:'exclusive',ifAvailable:true},lock=>{
      if(!lock)throw writerError('CAREER_WRITER_BUSY',
        'The Duel is already open in another tab. Close that tab, then reload here.');
      active=true;
      // These capture listeners are installed before App or router listeners.
      // Never release ownership while a cached document could resume.
      eventTarget?.addEventListener?.('pagehide',()=>{suspended=true;},{capture:true});
      eventTarget?.addEventListener?.('pageshow',event=>{
        if(!event.persisted)return;
        suspended=true;event.stopImmediatePropagation();reload();
      },{capture:true});
      resolve(lease);
      return new Promise(()=>{});
    })).then(()=>{active=false;},error=>{
      active=false;
      reject(error.code?.startsWith('CAREER_WRITER_')?error:writerError('CAREER_WRITER_UNAVAILABLE',
        'This browser cannot secure career storage. Enable browser storage access, then reload.'));
    });
  });
}
const isGameKey=key=>key.startsWith('the-duel-')||key.startsWith('duel_');
const has=(object,key)=>Object.prototype.hasOwnProperty.call(object,key);
// Town records hold BigInts, which plain JSON refuses.
const exact=value=>JSON.stringify(value,(_key,item)=>typeof item==='bigint'?{$townBigInt:String(item)}:item);
const same=(left,right)=>exact(left)===exact(right);

export function originStorageBytes(storage){
  let total=0;
  for(let index=0;index<storage.length;index++){
    const key=storage.key(index),value=storage.getItem(key);
    if(key!==null&&value!==null)total+=2*(key.length+value.length);
  }
  return total;
}
function projectedBytes(storage,key,value){
  const prior=storage.getItem(key);
  return originStorageBytes(storage)-2*(prior===null?0:key.length+prior.length)+2*(key.length+value.length);
}
function spaceError(physical,key,value,cause){
  const rows=[];
  for(let index=0;index<physical.length;index++){
    const name=physical.key(index);
    if(name!==key)rows.push([name,2*(name.length+(physical.getItem(name)?.length??0))]);
  }
  rows.push([key,2*(key.length+value.length)]);
  rows.sort((a,b)=>b[1]-a[1]);
  return new Error('The 4 MB origin storage budget is full; this change was not saved. Space used by '+
    rows.slice(0,4).map(([name,bytes])=>name+' ('+bytes+' bytes)').join(', ')+'.', {cause});
}
function validateSnapshot(record){
  if(record?.id!==PRIMARY_ID||record.version!==1||!Number.isSafeInteger(record.revision)||record.revision<0||
    !record.entries||typeof record.entries!=='object'||Array.isArray(record.entries)||
    Object.entries(record.entries).some(([key,value])=>!isGameKey(key)||typeof value!=='string')){
    throw new Error('The IndexedDB career snapshot is missing or invalid.');
  }
  return record;
}
function validateJournal(value){
  if(value?.version!==1||!Number.isSafeInteger(value.baseRevision)||value.baseRevision<0||!Array.isArray(value.operations)||
    value.operations.some(op=>!isGameKey(op?.key)||!Number.isSafeInteger(op.oldLength)||op.oldLength< -1||
      !Number.isSafeInteger(op.prefix)||op.prefix<0||!Number.isSafeInteger(op.suffix)||op.suffix<0||
      !Number.isSafeInteger(op.oldHash)||op.oldHash<0||typeof op.insert!=='string'||typeof op.remove!=='boolean')){
    throw new Error('The local career journal is invalid.');
  }
  return value;
}
function hash(value){
  let code=2166136261;
  for(let index=0;index<value.length;index++)code=Math.imul(code^value.charCodeAt(index),16777619);
  return code>>>0;
}
function patchFor(key,oldValue,newValue){
  if(newValue===null)return {key,oldLength:oldValue?.length??-1,oldHash:hash(oldValue??''),prefix:0,suffix:0,insert:'',remove:true};
  if(oldValue===null)return {key,oldLength:-1,oldHash:hash(''),prefix:0,suffix:0,insert:newValue,remove:false};
  let prefix=0,suffix=0;
  while(prefix<oldValue.length&&prefix<newValue.length&&oldValue[prefix]===newValue[prefix])prefix++;
  while(suffix<oldValue.length-prefix&&suffix<newValue.length-prefix&&
    oldValue[oldValue.length-1-suffix]===newValue[newValue.length-1-suffix])suffix++;
  return {key,oldLength:oldValue.length,oldHash:hash(oldValue),prefix,suffix,
    insert:newValue.slice(prefix,newValue.length-suffix),remove:false};
}
function applyOperation(entries,op){
  const oldValue=entries[op.key]??null;
  if((oldValue?.length??-1)!==op.oldLength||hash(oldValue??'')!==op.oldHash){
    throw new Error('The career journal does not match its IndexedDB snapshot.');
  }
  if(op.remove){delete entries[op.key];return;}
  if(op.prefix+op.suffix>(oldValue?.length??0))throw new Error('The career journal has an invalid edit.');
  entries[op.key]=(oldValue?.slice(0,op.prefix)??'')+op.insert+(op.suffix?oldValue.slice(-op.suffix):'');
}
function parseJournal(physical){
  const raw=physical.getItem(ORIGIN_JOURNAL_KEY);
  return raw===null?null:validateJournal(JSON.parse(raw));
}
function replay(snapshot,journal){
  if(!journal)return {...snapshot.entries};
  const consumed=snapshot.revision-journal.baseRevision;
  if(consumed<0||consumed>journal.operations.length)throw new Error('The career journal and IndexedDB revision disagree.');
  const entries={...snapshot.entries};
  for(const op of journal.operations.slice(consumed))applyOperation(entries,op);
  return entries;
}
function physicalGameKeys(physical){
  const keys=[];
  for(let index=0;index<physical.length;index++){
    const key=physical.key(index);
    if(isGameKey(key))keys.push(key);
  }
  return keys;
}
function uniqueRows(rows,identity){
  const seen=new Map();
  return rows.filter(row=>{
    const key=identity(row),old=seen.get(key);
    if(old&&JSON.stringify(old)!==JSON.stringify(row))throw new Error('Stored career archives have conflicting records.');
    if(old)return false;
    seen.set(key,row);return true;
  });
}
function combinedRows(current,archived,fromArchive,identity){
  const old=uniqueRows([...archived,...fromArchive],identity),oldKeys=new Set(old.map(identity));
  const active=uniqueRows(current,identity).filter(row=>!oldKeys.has(identity(row)));
  // Check duplicates across the current and archived lists for ambiguity.
  uniqueRows([...current,...old],identity);
  return {active,archived:old};
}
function mergeOldArchives(entries,record){
  const board=JSON.parse(entries[BOARD_KEY]??'{"version":1,"entries":[],"archivedEntries":[]}');
  const ghosts=JSON.parse(entries[GHOST_KEY]??'{"version":1,"records":[],"archivedRecords":[]}');
  if(board.version!==1||!Array.isArray(board.entries)||!Array.isArray(board.archivedEntries??[])||
    ghosts.version!==1||!Array.isArray(ghosts.records)||!Array.isArray(ghosts.archivedRecords??[])){
    throw new Error('Stored career records cannot be moved without loss.');
  }
  const boardRows=combinedRows(board.entries,board.archivedEntries??[],record.leaderboardRows,
    row=>JSON.stringify([row.playerId,row.eventKey,row.car,row.timeSec,row.driverSignature??'']));
  const ghostRows=combinedRows(ghosts.records,ghosts.archivedRecords??[],record.ghostRows,row=>row.key);
  const completeBoard=JSON.stringify({...board,entries:boardRows.active,archivedEntries:boardRows.archived});
  const completeGhosts=JSON.stringify({...ghosts,records:ghostRows.active,archivedRecords:ghostRows.archived});
  const probe={getItem:key=>key===BOARD_KEY?completeBoard:key===GHOST_KEY?completeGhosts:null};
  const loadedBoard=loadLeaderboard(probe),loadedGhosts=loadGhosts(probe);
  if(loadedBoard.entries.length+loadedBoard.archivedEntries.length!==boardRows.active.length+boardRows.archived.length||
    loadedGhosts.records.length+loadedGhosts.archivedRecords.length!==ghostRows.active.length+ghostRows.archived.length){
    throw new Error('Stored career archives cannot be loaded without loss.');
  }
  entries[BOARD_KEY]=completeBoard;
  entries[GHOST_KEY]=completeGhosts;
  delete entries[ARCHIVE_POINTER_KEY];
}
function createFacade(physical,store,snapshot,journal,onFailure,assertWriter){
  let base=snapshot,log=journal??{version:1,baseRevision:snapshot.revision,operations:[]};
  let entries=replay(snapshot,log),inflight=null,lastError=null,recordQueue=Promise.resolve(),importing=false;
  const report=error=>{lastError=error;onFailure?.(error);};
  const visibleKeys=()=>{
    const keys=new Set(Object.keys(entries));
    for(let index=0;index<physical.length;index++){
      const key=physical.key(index);
      if(key!==ORIGIN_POINTER_KEY&&key!==ORIGIN_JOURNAL_KEY&&!isGameKey(key))keys.add(key);
    }
    return [...keys];
  };
  async function flush(){
    assertWriter();
    if(inflight)return inflight;
    const consumed=base.revision-log.baseRevision;
    if(consumed===log.operations.length)return;
    const count=log.operations.length,newEntries={...base.entries};
    for(const op of log.operations.slice(consumed,count))applyOperation(newEntries,op);
    const next={id:PRIMARY_ID,version:1,revision:log.baseRevision+count,entries:newEntries};
    inflight=(async()=>{
      assertWriter();
      await store.save(next);
      assertWriter();
      const saved=validateSnapshot(await store.load(PRIMARY_ID));
      assertWriter();
      if(!same(saved,next))throw new Error('The IndexedDB career snapshot could not be verified.');
      base=next;
      const trimmed={version:1,baseRevision:next.revision,operations:log.operations.slice(count)};
      try{physical.setItem(ORIGIN_JOURNAL_KEY,JSON.stringify(trimmed));log=trimmed;}
      catch(error){report(new Error('Career journal cleanup failed; recovery data is retained. '+error.message));}
    })().finally(()=>{
      inflight=null;
      if(base.revision-log.baseRevision<log.operations.length)setTimeout(()=>{void flush().catch(report);},0);
    });
    return inflight;
  }
  async function drain(){
    do{await flush();}
    while(base.revision-log.baseRevision<log.operations.length);
  }
  function assertWritable(){
    assertWriter();
    if(importing){
      const error=new Error('Career import is in progress; this change was not saved. Try again when it finishes.');
      report(error);throw error;
    }
  }
  function write(key,value,remove=false){
    assertWritable();
    key=String(key);value=remove?null:String(value);
    if(!isGameKey(key)){
      try{
        if(value===null){physical.removeItem(key);return;}
        if(projectedBytes(physical,key,value)>=ORIGIN_BUDGET_BYTES)throw spaceError(physical,key,value);
        physical.setItem(key,value);return;
      }catch(error){const failure=spaceError(physical,key,value??'',error);report(failure);throw failure;}
    }
    const oldValue=entries[key]??null;
    if(oldValue===value)return;
    const operation=patchFor(key,oldValue,value);
    const next={version:1,baseRevision:log.baseRevision,operations:[...log.operations,operation]};
    const serialized=JSON.stringify(next);
    const fullBytes=projectedBytes(physical,ORIGIN_JOURNAL_KEY,serialized);
    if(fullBytes>=ORIGIN_BUDGET_BYTES){
      const error=spaceError(physical,ORIGIN_JOURNAL_KEY,serialized);report(error);throw error;
    }
    try{physical.setItem(ORIGIN_JOURNAL_KEY,serialized);}
    catch(error){const failure=spaceError(physical,ORIGIN_JOURNAL_KEY,serialized,error);report(failure);throw failure;}
    log=next;
    if(value===null)delete entries[key];else entries[key]=value;
    setTimeout(()=>{void flush().catch(report);},0);
    announceCareerSave();
  }
  function writeRecord(key,value){
    assertWritable();
    // A record never enters localStorage. Ordinary writes may continue while
    // this transaction runs: their patches concern other keys and stay logged.
    const operation=recordQueue.then(async()=>{
      assertWriter();
      await drain();
      assertWriter();
      if((entries[key]??null)===value)return;
      const next={...base,entries:{...base.entries}};
      if(value===null)delete next.entries[key];else next.entries[key]=value;
      inflight=(async()=>{
        await store.save(next);
        assertWriter();
        const saved=validateSnapshot(await store.load(PRIMARY_ID));
        assertWriter();
        if(!same(saved,next))throw new Error('The IndexedDB recording could not be verified.');
        base=next;
        if(value===null)delete entries[key];else entries[key]=value;
        announceCareerSave();
      })().finally(()=>{
        inflight=null;
        if(base.revision-log.baseRevision<log.operations.length)setTimeout(()=>{void flush().catch(report);},0);
      });
      await inflight;
    });
    recordQueue=operation.catch(()=>{});
    return operation.catch(error=>{report(new Error('Recording could not be saved in IndexedDB; existing recordings are retained. '+error.message));throw error;});
  }
  const facade={
    get length(){return visibleKeys().length;},
    key:index=>visibleKeys()[index]??null,
    getItem:key=>{key=String(key);return isGameKey(key)?entries[key]??null:physical.getItem(key);},
    setItem:(key,value)=>isRecordKey(String(key))?writeRecord(String(key),String(value)):write(key,value),
    removeItem:key=>isRecordKey(String(key))?writeRecord(String(key),null):write(key,null,true),
    clear(){throw new Error('Use career import to replace this save safely.');},
    async flush(){await recordQueue;await drain();},
    assertWriter,
    beginImport(){assertWritable();importing=true;},
    endImport(){importing=false;},
    get lastError(){return lastError;},
    get physical(){return physical;},
    get snapshotRevision(){return base.revision;},
    replaceSnapshot(next){assertWriter();base=next;log={version:1,baseRevision:next.revision,operations:[]};entries={...next.entries};lastError=null;},
  };
  return facade;
}

export async function prepareCareerBudget({physical,store,backup,onFailure,installGlobal=false,writer}={}){
  if(installGlobal&&!writer)throw writerError('CAREER_WRITER_REQUIRED','An active career writer lease is required.');
  writer?.claim();
  const assertWriter=()=>writer?.assertActive();
  assertWriter();
  if(!physical||!store?.save||!store?.load)throw new Error('Career budget storage is unavailable.');
  let snapshot=await store.load(PRIMARY_ID);
  assertWriter();
  let journal=parseJournal(physical),backupRecord=null;
  const pointerRaw=physical.getItem(ORIGIN_POINTER_KEY);
  let pointer=null;
  if(pointerRaw){try{pointer=JSON.parse(pointerRaw);}catch{throw new Error('The career origin pointer is invalid.');}}
  if(snapshot){
    snapshot=validateSnapshot(snapshot);
    if(pointer?.backupId){
      if(snapshot.revision===pointer.to){physical.removeItem(ORIGIN_JOURNAL_KEY);journal=null;}
      else if(snapshot.revision!==pointer.from)throw new Error('The interrupted career import needs recovery.');
      physical.setItem(ORIGIN_POINTER_KEY,JSON.stringify({version:1,id:PRIMARY_ID}));
    }else if(!pointer){
      const raw=captureCareer(physical),archivePointer=readCareerArchivePointer(physical);
      if(archivePointer){
        const record=await store.load(archivePointer.id);
        assertWriter();
        if(record?.id!==archivePointer.id||!Array.isArray(record.leaderboardRows)||!Array.isArray(record.ghostRows)){
          throw new Error('The IndexedDB record archive cannot be read.');
        }
        mergeOldArchives(raw,record);
      }
      if(!same(raw,snapshot.entries))throw new Error('The IndexedDB career snapshot does not match the unmigrated local career.');
      physical.setItem(ORIGIN_POINTER_KEY,JSON.stringify({version:1,id:PRIMARY_ID}));
    }else if(pointer.version!==1||pointer.id!==PRIMARY_ID){
      throw new Error('The career origin pointer does not match its IndexedDB snapshot.');
    }
    replay(snapshot,journal);
  }else{
    // CAREER_COPY_LOST: Chrome no longer has the career, so start-up may offer the copy kept on this laptop.
    if(journal)throw writerError('CAREER_COPY_LOST','The career journal has no IndexedDB snapshot.');
    if(physical.getItem(ORIGIN_POINTER_KEY))throw writerError('CAREER_COPY_LOST','The IndexedDB career snapshot is missing. Keep site data for recovery.');
    const entries=captureCareer(physical),archivePointer=readCareerArchivePointer(physical);
    if(archivePointer){
      const record=await store.load(archivePointer.id);
      assertWriter();
      if(record?.id!==archivePointer.id||!Array.isArray(record.leaderboardRows)||!Array.isArray(record.ghostRows)){
        throw new Error('The IndexedDB record archive cannot be read.');
      }
      mergeOldArchives(entries,record);
    }
    if(Object.keys(entries).length){
      if(typeof backup!=='function')throw new Error('A verified backup is required before the career budget migration.');
      backupRecord=await backup();
      assertWriter();
      if(!backupRecord?.id)throw new Error('The career budget backup could not be verified.');
    }
    snapshot={id:PRIMARY_ID,version:1,revision:0,entries};
    assertWriter();
    await store.save(snapshot);
    assertWriter();
    const saved=validateSnapshot(await store.load(PRIMARY_ID));
    assertWriter();
    if(!same(saved,snapshot))throw new Error('The IndexedDB career snapshot could not be verified.');
    physical.setItem(ORIGIN_POINTER_KEY,JSON.stringify({version:1,id:PRIMARY_ID}));
  }
  // The durable snapshot is authoritative. A crash after its pointer was
  // written can leave old local keys; removing them is safe and repeatable.
  assertWriter();
  for(const key of physicalGameKeys(physical)){
    if(key!==ARCHIVE_POINTER_KEY&&!has(snapshot.entries,key)){
      throw new Error('A local career key was not copied into the IndexedDB snapshot: '+key);
    }
    physical.removeItem(key);
  }
  if(originStorageBytes(physical)>=ORIGIN_BUDGET_BYTES){
    throw spaceError(physical,ORIGIN_JOURNAL_KEY,physical.getItem(ORIGIN_JOURNAL_KEY)??'');
  }
  const storage=createFacade(physical,store,snapshot,journal,onFailure,assertWriter);
  if(installGlobal)Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
  return {storage,physical,backupId:backupRecord?.id??null,flush:()=>storage.flush()};
}

export function createBudgetCareerExport(storage,now=()=>new Date()){
  const entries=captureCareer(storage),boardRaw=entries[BOARD_KEY],ghostRaw=entries[GHOST_KEY];
  let board=null,ghosts=null;
  try{board=boardRaw?JSON.parse(boardRaw):null;ghosts=ghostRaw?JSON.parse(ghostRaw):null;}
  catch{return JSON.stringify({format:CAREER_FORMAT,version:1,exportedAt:now().toISOString(),entries},null,2);}
  if((board&&!Array.isArray(board.archivedEntries??[]))||(ghosts&&!Array.isArray(ghosts.archivedRecords??[]))){
    return JSON.stringify({format:CAREER_FORMAT,version:1,exportedAt:now().toISOString(),entries},null,2);
  }
  const leaderboardRows=board?.archivedEntries??[],ghostRows=ghosts?.archivedRecords??[];
  if(!leaderboardRows.length&&!ghostRows.length){
    return JSON.stringify({format:CAREER_FORMAT,version:1,exportedAt:now().toISOString(),entries},null,2);
  }
  const id='archive-export-'+(globalThis.crypto?.randomUUID?.()??Date.now());
  entries[ARCHIVE_POINTER_KEY]=JSON.stringify({version:1,id});
  if(boardRaw)entries[BOARD_KEY]=JSON.stringify({...board,archivedEntries:[]});
  if(ghostRaw)entries[GHOST_KEY]=JSON.stringify({...ghosts,archivedRecords:[]});
  return JSON.stringify({format:CAREER_FORMAT,version:2,exportedAt:now().toISOString(),entries,
    archives:{id,version:1,leaderboardRows,ghostRows}},null,2);
}
function importedEntries(archive){
  const entries={...archive.entries};
  if(archive.version===2)mergeOldArchives(entries,archive.archives);
  delete entries[LEGACY_SHARED_BEST_KEY];
  return entries;
}
// The towns this page reads and writes: the browser's database in the game, memory only in a QA build. Loaded only
// when a career has towns, so that town code stays out of the first download.
export async function careerTownStore(){
  const {pageTownStore}=await import('./town/town-page-store.js');
  return pageTownStore();
}
// Every town this load could replace, for the backup: those the career names now, and any saved under one of the
// file's ids that the career no longer names.
async function heldTowns(storage,townStore,incoming){
  const {readTownPointer}=await import('./town/town-store.js');
  const named=readTownPointer(storage),others=incoming.map(record=>record.id).filter(id=>!named.includes(id));
  const saved=others.length?await townStore.towns(others):[];
  return (await openedTownRecords(townStore,[...named,...others.filter((_id,index)=>saved[index])])).filter(Boolean);
}
// The "before import" backups this page keeps: each load saves the career it replaces first. A row is one only when
// the career can be put back from it alone.
const importBackup=row=>!!row&&typeof row.id==='string'&&row.id.startsWith('career-')&&row.reason==='before-import'&&
  !!row.entries&&typeof row.entries==='object'&&!row.archives;
// The newest one, for the Players menu, or null when there is none or the database cannot be read. A backup that holds
// exactly the career the player has now is skipped: that is what a load or restore that failed and was rolled back
// leaves, and putting it back would change nothing while hiding the one before it.
export async function latestImportBackup(store,storage){
  if(typeof store?.findBackup!=='function')return null;
  let newest=null;
  const now=storage?captureCareer(storage):null;
  const holdsNow=row=>!!now&&Object.keys(now).length===Object.keys(row.entries).length&&
    Object.keys(now).every(key=>row.entries[key]===now[key]);
  try{
    await store.findBackup(row=>{
      if(importBackup(row)&&!holdsNow(row)&&(!newest||String(row.createdAt)>String(newest.createdAt)))newest=row;
      return false;
    });
  }catch{return null;}
  return newest?{id:newest.id,createdAt:newest.createdAt}:null;
}
// Puts a "before import" backup back as the career. The career it replaces is saved first as another backup, so this
// can be undone the same way.
export async function restoreImportBackup(id,{storage,store,townStore}={}){
  const row=await store?.load?.(id);
  if(!importBackup(row))throw new Error('That backup was not found.');
  const entries={...row.entries};
  let ids=[];
  try{ids=JSON.parse(entries[TOWN_POINTER_KEY]??'null')?.ids??[];}catch{ids=[];}
  delete entries[TOWN_POINTER_KEY];
  const townRecords=(row.townRecords??[]).filter(record=>ids.includes(record.id));
  // A town the backup could not hold stays as the game has it now, and so does a town that load left alone: it may
  // have been played on since.
  const whole=!row.townsKept&&ids.length>0&&townRecords.length===ids.length;
  return importBudgetCareer(careerStringify({format:CAREER_FORMAT,version:1,exportedAt:row.createdAt,entries,
    ...(whole?{townRecords}:{})}),{storage,store,townStore});
}
export async function importBudgetCareer(text,{storage,store,townStore}={}){
  if(!storage?.physical||!store?.save||!store?.load)throw new Error('Career budget import is unavailable.');
  storage.assertWriter();
  const archive=parseCareerExport(text,{allowUnheldTowns:true}),entries=importedEntries(archive),towns=archive.townRecords??[];
  if(!towns.length&&storage.getItem(TOWN_POINTER_KEY)===null)return replaceCareer(entries,towns,{storage,store});
  const {withTownSaveLock}=await import('./town/town-store.js');
  townStore??=await careerTownStore();
  // A town save waits until the career and its towns are both in.
  return withTownSaveLock(()=>replaceCareer(entries,towns,{storage,store,townStore}));
}
async function replaceCareer(imported,towns,{storage,store,townStore}){
  const assertWriter=()=>storage.assertWriter();
  const physical=storage.physical;
  storage.beginImport();
  try{
  await storage.flush();
  assertWriter();
  const prior=validateSnapshot(await store.load(PRIMARY_ID));
  assertWriter();
  // A file with no town leaves the towns the career names now as they are.
  if(!towns.length){const named=storage.getItem(TOWN_POINTER_KEY);if(named!==null)imported={...imported,[TOWN_POINTER_KEY]:named};}
  const held=townStore?await heldTowns(storage,townStore,towns):[];
  assertWriter();
  const recovery={id:'career-'+Date.now()+'-'+(globalThis.crypto?.randomUUID?.()??Math.random()),
    reason:'before-import',createdAt:new Date().toISOString(),entries:captureCareer(storage),archives:null,
    ...(held.length?{townRecords:held}:{}),...(towns.length?{}:{townsKept:true})};
  await store.save(recovery);
  assertWriter();
  const verifiedRecovery=await store.load(recovery.id);
  assertWriter();
  if(!same(verifiedRecovery,recovery))throw new Error('The pre-import career backup could not be verified.');
  // The town store keeps what it replaces until the career names this load, by its restoreId.
  let entries=imported,restoreId;
  if(towns.length){
    restoreId=globalThis.crypto?.randomUUID?.()??'restore-'+Date.now()+'-'+Math.random().toString(36).slice(2);
    entries={...imported,[TOWN_POINTER_KEY]:JSON.stringify({version:1,ids:towns.map(record=>record.id),restoreId})};
  }
  const next={id:PRIMARY_ID,version:1,revision:prior.revision+1,entries};
  const marker={version:1,from:prior.revision,to:next.revision,backupId:recovery.id};
  try{
    if(towns.length){
      await townStore.install(towns,{retainRecovery:true,restoreId});
      const written=await townStore.towns(towns.map(record=>record.id));
      if(written.some((record,index)=>!same(record,towns[index])))throw new Error('The loaded towns could not be verified.');
    }
    assertWriter();
    physical.setItem(ORIGIN_POINTER_KEY,JSON.stringify(marker));
    await store.save(next);
    assertWriter();
    const saved=validateSnapshot(await store.load(PRIMARY_ID));
    assertWriter();
    if(!same(saved,next))throw new Error('The imported IndexedDB career could not be verified.');
    physical.removeItem(ORIGIN_JOURNAL_KEY);
    physical.setItem(ORIGIN_POINTER_KEY,JSON.stringify({version:1,id:PRIMARY_ID}));
    storage.replaceSnapshot(next);
    announceCareerSave();
  }catch(error){
    try{
      assertWriter();
      const current=await store.load(PRIMARY_ID);
      assertWriter();
      if(!same(current,prior))await store.save(prior);
      assertWriter();
      const restored=await store.load(PRIMARY_ID);
      assertWriter();
      if(!same(restored,prior))throw new Error('Rollback snapshot verification failed.');
      physical.setItem(ORIGIN_POINTER_KEY,JSON.stringify({version:1,id:PRIMARY_ID}));
    }catch(rollbackError){
      throw new Error('Import failed and rollback failed. Recovery backup '+recovery.id+' remains available. '+rollbackError.message,{cause:error});
    }
    // The career does not name this load, so each town goes back to what it was; failing that, at its next opening.
    for(const record of towns){try{await townStore.load(record.id);}catch{}}
    throw new Error('Import failed; the previous career was restored. '+error.message,{cause:error});
  }
  for(const record of towns){try{await townStore.finishInstallRecovery(record.id);}catch{/* The next opening keeps it. */}}
  return {backupId:recovery.id,playerCount:entries['the-duel-players-v2']?JSON.parse(entries['the-duel-players-v2']).players.length:1};
  }finally{storage.endImport();}
}
