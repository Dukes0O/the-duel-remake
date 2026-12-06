import {prepareSitesWalking} from './world/sites-walking-loader.js';
import {prepareRatchetWalking} from './world/ratchet-walking-loader.js';
import {App} from './app.js';
import {kelpCoastProvider} from './deep/zones/kelp-coast.js';
import {mountScreenRouter} from './screen-router.js';
import {backupBeforeMigration, backupBeforeOriginBudget, captureCareer, createCompleteCareerExport, createIndexedDbBackupStore, requestPersistentStorage, retireSharedBest} from './career-backup.js';
import {grantCareer, grantNoticeText} from './career-grant-2026-11-16.js';
import {rebuildCareers, rebuildNoticeText} from './career-rebuild-2026-12-05.js';
import {prepareScablandsStory} from './world/scablands-story-loader.js';
import {prepareShipsSolids} from './world/ships-solids.js';
import {acquireCareerWriter, CAREER_WRITER_LOCK, prepareCareerBudget, createBudgetCareerExport, ORIGIN_POINTER_KEY} from './career-budget.js';
import {careerCopyAllowed, createCareerCopy, fetchLatestCopy, hasCareerData, sendCareerCopy, startCareerCopies} from './career-copy.js';
import {createShowBoard} from './show-board-client.js';
import {addStartNewCareer, copySentence, loadSavedCopy, LOST_CODE, showCopyCheckFailed, showCopyFound, startNewCareer} from './career-recovery.js';

const root = document.querySelector('#app');
// A QA entry may inject a tab-scoped store before this module loads. Production
// builds cannot select it and always use the durable IndexedDB implementation.
const qaBuild=typeof __DUEL_QA__!=='undefined'&&__DUEL_QA__===true;
const qaBackupStore=qaBuild?globalThis.__duelQaBackupStore:null;
const backupStore=qaBackupStore??createIndexedDbBackupStore();
// Ask the browser to keep the game's storage when the disk fills up. Start-up never waits for the answer.
void requestPersistentStorage();
let budgetStorage=null,grantNotice=null,rebuildNotice=null,writerLease=null;
// A browser's own errors carry a number in `code` (a full disk is 22, a timeout 23); only the writer lock's are text.
const isWriterError=error=>typeof error?.code==='string'&&error.code.startsWith('CAREER_WRITER_');
// SAVE-COPY-FILES: only the built game on localhost:5174 keeps a copy of the career in a file on this laptop.
const copyOn=careerCopyAllowed();
// Shows the copy found on this laptop. Nothing changes until its button is pressed; the page then reloads.
function offerCopy(latest){
  let sentence;
  try{sentence=copySentence(latest);}catch(error){console.error(error);return false;}
  showCopyFound(root,{sentence,onLoad:()=>loadSavedCopy({text:latest.text,store:backupStore,writer:writerLease,
    physical:budgetStorage?.physical??globalThis.localStorage,storage:budgetStorage?.storage})});
  return true;
}
async function downloadCareer(){
  if(!budgetStorage){
    const physical=globalThis.localStorage;
    if(physical?.getItem(ORIGIN_POINTER_KEY)||!Object.keys(captureCareer(physical)).length){
      throw new Error('The IndexedDB career snapshot is unavailable. Restore IndexedDB access and reload before exporting.');
    }
    let snapshot;
    try{snapshot=await backupStore.load('origin-primary-v1');}catch{}
    if(snapshot)throw new Error('The IndexedDB career snapshot needs recovery. Reload after restoring browser storage before exporting.');
  }
  const content=budgetStorage?createBudgetCareerExport(budgetStorage.storage):await createCompleteCareerExport(undefined,backupStore);
  const url=URL.createObjectURL(new Blob([content],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='the-duel-career-'+new Date().toISOString().slice(0,10)+'.json';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
await (async()=>{
  // Private QA careers are tab-scoped; production tabs share one durable career.
  const writerName=qaBackupStore?CAREER_WRITER_LOCK+'-qa-'+crypto.randomUUID():CAREER_WRITER_LOCK;
  const writer=await acquireCareerWriter({name:writerName});
  writerLease=writer;
  writer.assertActive();
  await backupBeforeMigration(undefined,backupStore);
  writer.assertActive();
  const physical=globalThis.localStorage;
  budgetStorage=await prepareCareerBudget({physical,store:backupStore,writer,
    backup:()=>backupBeforeOriginBudget(physical,backupStore),
    onFailure:error=>{
      let notice=document.querySelector('#career-save-error');
      if(!notice){notice=document.createElement('aside');notice.id='career-save-error';notice.setAttribute('role','alert');
        notice.style.cssText='position:fixed;z-index:9999;inset:auto 12px 12px;background:#5a1515;color:white;padding:14px 18px;border:2px solid #ffc6a1;font:15px/1.4 system-ui';
        document.body.append(notice);}
      notice.textContent='Career save failed. Stop playing and export your career before closing this tab. '+error.message;
    },installGlobal:true});
  await budgetStorage.flush();
  writer.assertActive();
  // No career at all: offer the laptop's copy before an empty career can be played, saved or copied over it.
  if(copyOn&&!hasCareerData(budgetStorage.storage)){
    const latest=await fetchLatestCopy();
    writer.assertActive();
    if(latest.status==='found'&&offerCopy(latest))await new Promise(()=>{});
    if(latest.status==='found'||latest.status==='error'){showCopyCheckFailed(root);await new Promise(()=>{});}
  }
  await backupBeforeMigration(budgetStorage.storage,backupStore);
  writer.assertActive();
  await retireSharedBest(budgetStorage.storage,backupStore);
  writer.assertActive();
  // One-time grant for Spikey Ferns (Kyle, 16 November 2026; CAREER-GRANT-REMOVE deletes this block). Test builds run it
  // only when the address asks for it. A failure leaves the career as it was and tries again next start.
  if(!qaBuild&&!import.meta.env?.DEV||new URLSearchParams(location.search).has('grant-career')){
    try{const result=await grantCareer({storage:budgetStorage.storage,backupStore});if(result.granted)grantNotice=grantNoticeText(result);}
    catch(error){if(isWriterError(error))throw error;console.warn('Career grant skipped: '+error.message);}
    writer.assertActive();
  }
  // One-time rebuild of the two careers the browser lost (SAVE-COPY-FILES; CAREER-REBUILD-REMOVE deletes this block).
  // Only the live game runs it, or a page whose address asks. A failure leaves the career as it was.
  if(copyOn||new URLSearchParams(location.search).has('rebuild-careers')){
    try{
      const result=await rebuildCareers({storage:budgetStorage.storage,backupStore});
      if(result.rebuilt)rebuildNotice=rebuildNoticeText(result);
      // The copy is sent in the background, so a slow server never delays the game.
      if(copyOn&&result.rebuilt)void createCareerCopy(budgetStorage.storage).then(text=>sendCareerCopy(text))
        .catch(error=>console.warn('The copy after the rebuild was not saved: '+error.message));
    }catch(error){if(isWriterError(error))throw error;console.warn('Career rebuild skipped: '+error.message);}
    writer.assertActive();
  }
})().catch(async error=>{
  const lost=copyOn&&error.code===LOST_CODE?await fetchLatestCopy():null;
  // Wait here for the button: the game does not start without a career.
  if(lost?.status==='found'&&offerCopy(lost))await new Promise(()=>{});
  if(isWriterError(error)){
    root.innerHTML='<section class="backup-blocked" role="alert"><p class="eyebrow">CAREER STORAGE</p><h1 id="writer-title"></h1><p id="writer-error"></p></section>';
    root.querySelector('#writer-title').textContent=error.code==='CAREER_WRITER_BUSY'?'THE DUEL IS ALREADY OPEN.':'RELOAD BEFORE PLAYING.';
    root.querySelector('#writer-error').textContent=error.message;
    // This tab has no verified current career. Do not attach an export handler.
    throw error;
  }
  const archiveProblem=/archive|snapshot|journal|origin pointer|budget/i.test(error.message);
  root.innerHTML=archiveProblem
    ?'<section class="backup-blocked" role="alert"><p class="eyebrow">CAREER STORAGE NEEDS RECOVERY</p><h1>KEEP THIS BROWSER DATA.</h1><p id="backup-error"></p><button type="button" id="backup-export">TRY COMPLETE EXPORT</button></section>'
    :'<section class="backup-blocked" role="alert"><p class="eyebrow">CAREER BACKUP REQUIRED</p><h1>YOUR CAREER IS SAFE.</h1><p id="backup-error"></p><button type="button" id="backup-export">EXPORT YOUR CURRENT SAVE</button></section>';
  root.querySelector('#backup-error').textContent=archiveProblem
    ?'The game could not verify the stored career. '+error.message+' Do not clear site data. Restore IndexedDB access and reload. A complete export can download only when every stored part is readable.'
    :'The game could not verify an automatic backup before updating this save. '+error.message+' Free browser storage or enable IndexedDB, then reload.';
  root.querySelector('#backup-export').addEventListener('click',event=>{
    void downloadCareer().catch(exportError=>event.target.insertAdjacentText('afterend',' Export failed: '+exportError.message));
  });
  if(lost?.status==='none')addStartNewCareer(root,{onStart:()=>startNewCareer({
    physical:globalThis.localStorage,store:backupStore,writer:writerLease})});
  throw error;
});
// Load the enabled story data before the synchronous game can start its first job.
await Promise.all([prepareShipsSolids(), prepareScablandsStory(), prepareRatchetWalking(), prepareSitesWalking()]);
// SHOW-LEADERBOARD: in the live game the Show Night board is a file on this laptop; elsewhere it lasts for the session.
export const app = new App({deepProviders:[kelpCoastProvider],showBoard:createShowBoard({live:copyOn})});
const screens = mountScreenRouter(app, downloadCareer, {budgetStorage, backupStore});
export const refreshRaceSetup = screens.refreshRaceSetup;
// A copy waits while the player is driving or flying and not paused.
if(copyOn)startCareerCopies({storage:budgetStorage.storage,busy:()=>{
  const state=app.duel.state;
  return !state.paused&&['countdown','racing','heli','exploring','crashed'].includes(state.status);
}});
if(grantNotice||rebuildNotice){
  const note=document.createElement('aside');
  note.id='career-granted';
  note.setAttribute('role','status');
  note.textContent=rebuildNotice??grantNotice;
  note.style.cssText='position:fixed;z-index:9999;inset:12px 12px auto;background:#17361d;color:white;padding:14px 18px;border:2px solid #9fd8a8;font:15px/1.4 system-ui;cursor:pointer';
  note.addEventListener('click',()=>note.remove());
  setTimeout(()=>note.remove(),12000);
  document.body.append(note);
}
