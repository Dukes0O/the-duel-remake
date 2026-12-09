import {cacheControlWords, promptControlOptions} from '../controls-help.js';
import * as THREE from 'three';
import {createTown, stepTown} from './index.js';
import {TOWN_DEEDS} from '../machines/work/content/deeds.js';
import {cellIsReserved, getTownChunk} from '../machines/work/town-world-data.js';
import {createTownStore, readTownPointer, saveTown, withTownSaveLock, expectTownRecord, backupTownFile, StaleTownSaveError, TownSavePruningError, STALE_TOWN_SAVE_NOTICE} from './town-store.js';
import {createTownScene} from './view/town-scene.js';
import {TOWN_ZOOM} from './view/town-camera.js';
import {renderTownScreen} from './ui/town-screen.js';
import {bindTownCanvas, bindTownInput, bindTownMenu, repaintTownControls, townPlacementBuilding, townPlanCells} from './ui/town-input.js';
import {townReportsPanelMarkup, townReportsPanelModel} from './ui/town-reports-panel.js';
import {townLedgerMarkup,townLedgerModel} from './ui/town-ledger.js';
import {townCardMarkup,townCardModel} from './ui/town-card.js';
import {bindTownWastelandMap,townWastelandMapMarkup,townWastelandMapModel} from './ui/town-wasteland-map.js';
import {createTownSession,townsAvailableToVisit} from './town-session.js';
// HELI-RUSTWALL: FLY from a finished Helipad (the town's side of Kestrel One over the wall).
import {townHelipad,scablandsVisitRefusal} from './town-heli.js';
import {townMissionCardMarkup,townMissionCardModel} from './ui/town-mission-card.js';
import {workshopMarkup} from './ui/town-workshop.js';
import './ui/town-screen.css';

const QA_TOWN_MEMORY={towns:new Map(),copies:new Map()};
// HELI-RUSTWALL: a helicopter visit saves into the same QA memory (src/town/town-page-store.js).
import {pageTownStore,readOwnedTownRecord,usePageTownMemory,waitForTownFlightSave} from './town-page-store.js';
usePageTownMemory(QA_TOWN_MEMORY);
const safeText=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const css=`.town-entry{position:fixed;inset:0;z-index:10001;background:#b4a286;color:#f7edd9;font:14px/1.4 system-ui,sans-serif}.town-entry>canvas{position:absolute;inset:0;z-index:0;width:100%;height:100%;pointer-events:auto}.town-entry-interface{position:absolute;inset:0;z-index:1;pointer-events:none}.town-entry-interface>*{pointer-events:auto}.town-entry .town-screen{height:100%;display:flex;flex-direction:column;background:transparent;pointer-events:none}.town-entry .town-screen button,.town-entry input{pointer-events:auto}.town-entry .town-topbar,.town-entry .town-next,.town-entry .town-toolbar{background:#15211dcc;color:#f7edd9;padding:8px}.town-entry .town-workspace{flex:1;display:grid;grid-template-columns:190px minmax(0,1fr) 170px;gap:8px;min-height:0}.town-entry .town-build-panel,.town-entry .town-reports{background:#15211dcc;color:#f7edd9;padding:8px;max-width:190px;overflow:auto;pointer-events:auto}.town-entry .town-map{position:relative;min-height:200px;pointer-events:none;background:transparent;border:0;overflow:visible}.town-entry .town-map-hint{pointer-events:none}.town-entry .town-command-message{pointer-events:none}.town-entry button,.town-entry input{font:inherit;padding:6px;color:#f7edd9;background:#344137;border:1px solid #aa986f}.town-entry .town-onboard{position:absolute;inset:20% 25%;height:max-content;z-index:2;box-shadow:0 4px 30px #000;background:#15211dee;padding:18px}.town-entry .town-onboard p{max-width:48ch}.town-entry .town-message{color:#ffd18c;min-height:1.5em}@media(max-width:700px){.town-entry .town-workspace{grid-template-columns:150px minmax(0,1fr)}.town-entry .town-reports{display:none}}`;

// TOWN-HAUL-JOB: the town is saved after a town job, in the same store the town screen uses (memory only in QA). The town
// screen waits for that save before it loads the town again, so it never opens the copy from before the drive.
// If that save fails, the town from the drive is kept here and the town screen opens it, not the older copy in the store,
// and saves it from there: a haul is never lost to a busy or full store.
let driveSave=Promise.resolve();
const savedTownRecords = new WeakMap();

export function loadTownForDriveRetry(townId, playerId, saveGuard) {
  return withTownSaveLock(async () => {
    const store = pageTownStore();
    const record = await readOwnedTownRecord(store, townId, playerId);
    if (!record) {
      throw new Error('Your saved town could not be opened for this run.');
    }
    if (saveGuard) {
      const {town} = saveGuard;
      const retry = store.townSaveRetry(playerId, town) ?? saveGuard;
      try { expectTownRecord(retry, record); }
      catch (error) {
        if (error instanceof StaleTownSaveError) error.takeNotice = store.discardStaleTownSave(playerId, town, retry);
        throw error;
      }
      return saveGuard;
    }
    // The run mutates its own copy. The saved row remains the guard on the eventual write.
    return {town:structuredClone(record.town), record};
  });
}

export function saveTownFromDrive(town,reason='mission',{playerId,saveGuard}={}){
  const store=pageTownStore();
  const saving=driveSave.catch(()=>{}).then(async()=>{
    if(!playerId||!Array.isArray(town?.mayors)||!town.mayors.includes(playerId)){
      throw new Error('Only a mayor can save this town job.');
    }
    const pending=store.townSaveRetry(playerId,town);
    const retry=pending??saveGuard;
    try {
      await saveTown(town,{store,reason,retry,keepOnFailure:pending?undefined:{playerId,reason:'after a drive'}});
      return true;
    } catch(error) {
      if(error instanceof StaleTownSaveError) error.takeNotice=store.discardStaleTownSave(playerId,town,retry);
      throw error;
    }
  });
  driveSave=saving;
  return saving;
}

export async function startTown(options = {}) {
  await Promise.all([driveSave.catch(()=>{}),waitForTownFlightSave()]);
  let cleanup;
  try {
    return await openTown(options, dispose => { cleanup = dispose; });
  } catch (error) {
    cleanup?.(false);
    if (!options.onOpenError) throw error;
    options.onOpenError(error);
  }
}

async function openTown({app,onExit=()=>{},onOpenError,townId=null,returnTownSnapshot=null,returnTownMessage='',returnTownPending=null,visiting=false,ownerName="",visitSaveWarning=''}, registerCleanup) {
  const playerId=app?.player?.id;
  if(!playerId) throw new Error('Choose a player before opening a town.');
  const visitHome=visiting && returnTownSnapshot?.id!==townId && returnTownSnapshot?.mayors?.includes(playerId)
    ? returnTownSnapshot : null;
  const host=document.createElement('div');host.className='town-entry';host.innerHTML=`<style>${css}</style><div class="town-entry-interface"></div>`;
  let ui=host.querySelector('.town-entry-interface');const qa=typeof __DUEL_QA__!=='undefined'&&__DUEL_QA__===true,store=createTownStore({memoryOnly:qa,memory:qa?QA_TOWN_MEMORY:undefined});let town=null,sceneView=null,renderer=null,input=null,canvas=null,markerLayer=null,markerNodes=new Map(),flight=null,selectedReportId=null,raf=0,closed=false,speed=1,selectedBuildTab='roads',accumulator=0,last=performance.now(),saveDay=null,message='',saveBusy=false,leavePromise=null,mapOverlay=null,mapDispose=null,mapOpen=false,ledgerOpen=false,mapShortfall=0,missionCard='auto',resize=()=>{};
  let canvasInput, personCard, finishOnboarding, townMenu, outingPromise, visitStarting=false;
  const keyEvents = new AbortController();
  const dispose=(notify=true)=>{if(closed)return;closed=true;cancelAnimationFrame(raf);keyEvents.abort();input?.dispose();canvasInput?.dispose();mapDispose?.();window.removeEventListener('resize',resize);finishOnboarding?.();host.remove();townMenu?.dispose();sceneView?.dispose();renderer?.dispose();renderer?.forceContextLoss?.();if(notify)onExit();};
  registerCleanup(dispose);
  document.body.append(host);
  const reopenTown = options => startTown({app, onExit, onOpenError, ...options});
  const reportReopenError = error => (onOpenError ?? onExit)(error);
  const reopenOwnerAfterConflict = home => {
    store.discardStaleTownSave(playerId,home,activePending?.town===home?activePending:undefined);
    dispose(false);
    return reopenTown({}).catch(reportReopenError);
  };

  let activePending = !visiting && (returnTownPending ?? (!townId ? store.pendingTownSave(playerId) : null));
  // The immediate return still opens from memory if storage is down. It does not
  // retry until the player saves or opens the town again.
  if(activePending && (activePending.stale || (!returnTownPending && !await store.canRetryTownSave(activePending)))){
    store.discardStaleTownSave(playerId,activePending.town,activePending);
    activePending=null;
    townId=null;
    returnTownSnapshot=null;
  }
  let keptReturn;
  const saveHomeTown = async (home, reason) => {
    const retry=activePending?.town===home ? activePending :
      visiting && savedTownRecords.has(home) ? {record:savedTownRecords.get(home)} : undefined;
    const keepOnFailure=visiting ? {playerId,reason:'leaving visit',onKeep:pending=>{keptReturn=pending;}} : undefined;
    let record;
    try {
      record=await saveTown(home,{store,reason,retry,keepOnFailure});
    } catch(error) {
      if(error instanceof TownSavePruningError)record=error.record;
      throw error;
    } finally {
      if(record){
        savedTownRecords.set(home,record);
        if(activePending?.town===home)activePending=null;
      }
    }
  };
  // WEAPON-WATER-CANNON: the Armory's town gear follows what this town has finished.
  const save=async reason=>{
    if(visiting||visitStarting||saveBusy)return false;
    saveBusy=true;
    try {
      await saveHomeTown(town,reason);
      app?.noteOwnTown?.(town);
      message='';
      return true;
    } catch(error) {
      if(error instanceof StaleTownSaveError) await reopenOwnerAfterConflict(town);
      else {message=error?.message||'The town could not be saved.';paint();}
      if(error instanceof TownSavePruningError){app?.noteOwnTown?.(town);return true;}
      return false;
    } finally { saveBusy=false; }
  };
  // Scrap moved between two saves: say so if either did not take, and try the town again if a save was under way.
  const saveWalletChange=async()=>{
    const walletSaved=app?._saveProfile?.()!==false;
    for(let tries=0;saveBusy&&tries<20;tries++)await new Promise(done=>setTimeout(done,50));
    const townSaved=await save('wallet change');
    if(!walletSaved||!townSaved){message='The scrap moved, but it could not be saved yet. Stay in the town and it will try again when you next save.';paint();repaintWastelandMap();}
  };
  const leave=async(reason='return')=>{
    if(visitStarting)return;
    if(leavePromise)return leavePromise;
    leavePromise=(async()=>{
      if(visiting){await session[reason]();return;}
      if(outingPromise)await outingPromise;
      if(closed)return;
      if(await save('leaving'))dispose();else leavePromise=null;
    })().catch(error=>{
      leavePromise=null;
      dispose(false);
      reportReopenError(error);
    });
    return leavePromise;
  };

  let workshopOpen = false;
  const paintWorkshop = () => {
    if (app?._switches?.().enabled('wasteland-cars') !== true) return;
    ui.querySelector('.town-toolbar')?.insertAdjacentHTML('beforeend', '<button type="button" data-workshop-open>Open the Workshop plans.</button>');
    if (workshopOpen) ui.insertAdjacentHTML('beforeend', workshopMarkup(town, app?.profile, {enabled: true, readOnly: visiting}));
  };
  const promptRevision = cacheControlWords(() => ({}));
  const missionOptions = () => app?.duel?.featureFlags?.enabled?.('controls-setup') ? promptControlOptions(app) : {};
  let paintedPrompts;
  const paint=()=>{
    if(closed||!town)return;
    const controlOptions = missionOptions();
    paintedPrompts = promptRevision(controlOptions);
    repaintTownControls(ui, () => {
      renderTownScreen(ui,town,{speed,next:message||'Nothing needs your attention. Make a plan.',tab:selectedBuildTab,visiting,
        owner:ownerName,canFly:!!townHelipad(town)&&app?.heliAvailable?.()===true,canRotate:!!input?.getPlacement().buildingId});
      const reports=ui.querySelector('.town-reports');
      if(reports){
        reports.innerHTML=townReportsPanelMarkup(townReportsPanelModel(town));
        if(visiting)for(const article of reports.querySelectorAll('.town-report')){
          article.querySelector('ul')?.remove();
          article.insertAdjacentHTML('beforeend','<p>This report is read-only while you are visiting.</p>');
        }
        const selected=[...reports.querySelectorAll('.town-report')].find(article=>article.dataset.townReport===selectedReportId);
        selected?.classList.add('is-selected');
      }
      const mission=townMissionCardModel(town,{readOnly:visiting,controlOptions});
      if(mission&&reports&&missionCard!=='open')
        reports.insertAdjacentHTML('afterbegin',`<button type="button" data-town-mission-open>JOB: ${safeText(mission.title.toUpperCase())}</button>`);
      if(mission&&(missionCard==='open'||missionCard==='auto'&&!visiting&&mission.jobId!=='town-salvage-run'))
        ui.insertAdjacentHTML('beforeend',townMissionCardMarkup(mission));
      if(ledgerOpen)ui.insertAdjacentHTML('beforeend',townLedgerMarkup(townLedgerModel(town,{profile:app?.profile,canTrade:!visiting,shortfall:mapShortfall})));
      paintWorkshop();
    });
    townMenu.sync();
  };
  const repaintWastelandMap=()=>{if(!mapOverlay||!town)return;mapOverlay.innerHTML=townWastelandMapMarkup(townWastelandMapModel(town,{profile:app?.profile,canTrade:!visiting,message,shortfall:mapShortfall}));};
  const closeWastelandMap=()=>{if(!mapOpen)return;mapOpen=false;mapDispose?.();mapDispose=null;mapOverlay?.remove();mapOverlay=null;townMenu.sync();};
  const openWastelandMap=()=>{if(mapOpen||closed)return;mapOpen=true;mapOverlay=document.createElement('div');host.append(mapOverlay);repaintWastelandMap();mapDispose=bindTownWastelandMap(mapOverlay,{onClose:closeWastelandMap,onCommand:cmd=>{command(cmd);repaintWastelandMap();}});mapOverlay.addEventListener('wheel',event=>{if(event.deltaY<0){event.preventDefault();closeWastelandMap();sceneView.move({zoom:-.025,delta:1/60});}},{passive:false});if(qa)host.__townMapOpen=true;townMenu.sync();};
  const startFlight=marker=>{if(!marker)return;const state=sceneView.camera.userData.townView,destination=marker.target||marker,zoom=Math.max(.16,Math.min(state.zoom,.24));flight={elapsed:0,from:{x:state.target.x,z:state.target.z,zoom:state.zoom},to:{x:destination.x,z:destination.z,zoom}};};
  const openReport=id=>{selectedReportId=String(id);const article=[...ui.querySelectorAll('.town-report')].find(row=>row.dataset.townReport===selectedReportId);if(!article)return;ui.querySelectorAll('.town-report.is-selected').forEach(row=>row.classList.remove('is-selected'));article.classList.add('is-selected');article.scrollIntoView({block:'nearest',behavior:'smooth'});};
  const activeTownPanel = () => ui.querySelector('.town-workshop,.town-ledger,.town-mission-card');
  townMenu = bindTownMenu(host, app, () => {
    if (closed) return null;
    const visits = host.querySelector('.town-visit-picker');
    if (visits) return {root: visits, back: () => visits.querySelector('[data-cancel-visit]').click()};
    if (mapOpen) return {root: mapOverlay, back: closeWastelandMap};
    if (personCard) return {root: personCard, back: closePerson};
    const panel = activeTownPanel();
    if (panel) return {root: panel, back: () =>
      panel.querySelector('[data-workshop-close],[data-town-ledger-close],[data-town-mission-later]')?.click()};
    if (!canvas) return {root: host, preferred: 'button[type="submit"]', back: () => dispose()};
    return {root: host, preferred: visiting ? 'canvas' : '[data-town-build]:not(:disabled)', back: () => {
      if (canvasInput.back()) return;
      const {buildingId, homeTool} = input.getPlacement();
      if (buildingId || homeTool) input.cancel();
      else void leave('escape');
    }};
  }, (action, active) => {
    if (!canvas) return false;
    if (active === canvas) return canvasInput?.action(action);
    if (action === 'menu-confirm' && active?.matches('[data-town-build],[data-town-home-tool]')) {
      if (active.disabled) return true;
      active.click();
      canvas.focus({preventScroll: true});
      canvasInput.refresh();
      return true;
    }
    if (active?.matches('input[type="number"]') && ['menu-up', 'menu-down'].includes(action)) {
      if (action === 'menu-up') active.stepUp();
      else active.stepDown();
      return true;
    }
    return false;
  });
  document.addEventListener('keydown', event => {
    if (closed || !canvas || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const editing = event.target?.matches?.('input,textarea,select,[contenteditable="true"]');
    if (editing && !(mapOpen && event.code === 'KeyM')) return;
    if (event.code === 'KeyM') {
      event.preventDefault();
      if (mapOpen) closeWastelandMap();
      else if (!activeTownPanel()) openWastelandMap();
    } else if (event.code === 'KeyR' && !ui.contains(event.target) && input.rotate()) {
      event.preventDefault();
    }
  }, {signal: keyEvents.signal});

  const discover = !townId && !activePending;
  const pointers=discover ? readTownPointer() : [];
  const records=discover ? await store.towns(pointers) : [];
  const owned=records.find(record=>record&& !/^town-\d+$/.test(record.id)&&record.town?.mayors?.includes(playerId));
  const isUnclaimed = record => record&&(/^town-\d+$/.test(record.id)||!record.town?.mayors?.length);
  const unclaimed=records.filter(isUnclaimed);
  const ownerFor=id=>app?.players?.players?.find(player=>player.id===id)?.name||id||'Unknown owner';
  const startNew=name=>{let seed=(Number(app.getMenuSeed?.())||1989)>>>0||1;let hash=2166136261;for(const char of playerId)hash=Math.imul(hash^char.charCodeAt(0),16777619);seed=(seed^hash)>>>0||1;town=createTown(seed,name,[{id:playerId}]);town.id=`town-${playerId}-${seed}`;town.mayors=[playerId];};
  async function showVisits() {
    if(visiting||visitStarting)return;
    const rows=await store.towns(readTownPointer());
    if(closed||host.querySelector('.town-visit-picker'))return;
    const others=townsAvailableToVisit(rows,{currentTownId:town?.id,ownedTownId:owned?.id,unclaimedIds:rows.filter(isUnclaimed).map(record=>record.id)});
    const picker=document.createElement('section');
    picker.className='town-onboard town-visit-picker';
    picker.innerHTML=`<h2>Visit another town</h2>${others.length?others.map(row=>{
      const other=row.town||{},mayor=other.mayors?.[0],owner=ownerFor(mayor),date=other.calendar||{};
      return `<button type="button" data-visit-town="${safeText(row.id)}">${safeText(other.name||'Damaged town save')}, ${safeText(owner)}, Year ${safeText(date.year??1)}, ${other.people?.length??0} people</button>`;
    }).join(''):'<p>There are no other towns on this laptop yet.</p>'}<button type="button" data-cancel-visit>RETURN</button>`;
    host.append(picker);
    picker.querySelector('[data-cancel-visit]').onclick=()=>{
      if(visitStarting)return;
      picker.remove();
      townMenu.sync();
    };
    for(const button of picker.querySelectorAll('[data-visit-town]')) button.onclick=async()=>{
      if(closed||visitStarting||leavePromise||outingPromise)return;
      const record=rows.find(row=>row.id===button.dataset.visitTown);
      const home=town;
      let warning='';
      if(home){
        visitStarting=true;
        for(const control of picker.querySelectorAll('button')) control.disabled=true;
        try {
          await saveHomeTown(home, 'before visit');
        } catch(error) {
          if(error instanceof TownSavePruningError)warning=error.message;
          else {
            visitStarting=false;
            picker.remove();
            if(error instanceof StaleTownSaveError){await reopenOwnerAfterConflict(home);return;}
            message=error?.message||'Your town could not be saved.';
            paint();
            return;
          }
        }
      }
      if(closed)return;
      dispose(false);
      void reopenTown({townId:record.id,returnTownSnapshot:home,visiting:true,
        ownerName:ownerFor(record.town?.mayors?.[0]),visitSaveWarning:warning});
    };
    townMenu.sync();
  }
  if(townId && returnTownSnapshot && !visiting){
    town=returnTownSnapshot;
    message=returnTownMessage;
  }
  else if(activePending){
    town=activePending.town;
    message=activePending.reason==='after a drive'
      ? 'The town could not be saved after your drive. It is saving again now.'
      : 'The town could not be saved after your visit. It is saving again now.';
  }
  else if(townId || owned){
    townId ||= owned.id;
    const loaded=await store.load(townId,{readOnly:visiting}).catch(error=>{
      if(!visitHome) throw error;
      return {message:error?.message};
    });
    if(!loaded.town){
      const refusal=loaded.message||'The town could not open. Return to the yard and try again.';
      if(!visitHome) throw new Error(refusal);
      // The owner snapshot was saved before this visit was attempted.
      dispose(false);
      return reopenTown({townId:visitHome.id,returnTownSnapshot:visitHome,
        returnTownMessage:[visitSaveWarning,refusal].filter(Boolean).join(' ')});
    }
    town=loaded.town;message=[visitSaveWarning,loaded.message].filter(Boolean).join(' ');
  }
  else{
  host.innerHTML=`<style>${css}</style><section class="town-onboard"><p>Driver, people keep turning up at the gate.</p><p>I keep a gate. I do not keep a town. There is flat ground all round the Dome. You build it.</p><p>Hollis</p>${unclaimed.map(record=>`<p>${safeText(record.town?.name||'An old town')} has no mayor.</p><button type="button" data-takeover="${safeText(record.id)}">Take over this town</button>`).join('')}<form><label for="town-name">Name your town</label><br><input id="town-name" name="name" value="Tin Flat" maxlength="48" required><button type="submit">START THE TOWN</button></form>${pointers.length?'<button type="button" data-onboard-visits>VISIT</button>':''}</section>`;
    let tookOver=false,takingOver=false;
    await new Promise((resolve,reject)=>{
      finishOnboarding=resolve;
      host.querySelector('[data-onboard-visits]')?.addEventListener('click',()=>void showVisits().catch(reject));
      host.querySelectorAll('[data-takeover]').forEach(button=>button.addEventListener('click',async()=>{
        if(takingOver||closed)return;
        takingOver=true;
        const loaded=await store.load(button.dataset.takeover).catch(error=>({message: error?.message}));
        if(closed)return;
        if(!loaded.town){
          button.insertAdjacentText('beforebegin', loaded.message || 'This town could not be loaded.');
          takingOver=false;
          return;
        }
        try {
          town=loaded.town;town.mayors=[playerId];
          await saveTown(town,{store,reason:'owner assigned'});
        } catch(error) {
          if(!(error instanceof TownSavePruningError)){reject(error);return;}
          message=error.message;
        }
        tookOver=true;
        resolve();
      }));
      host.querySelector('form').addEventListener('submit',event=>{
        event.preventDefault();
        if(takingOver||closed)return;
        try {
          startNew(host.querySelector('[name=name]').value);
          resolve();
        } catch(error) { reject(error); }
      });
      townMenu.sync();
    });
    finishOnboarding=null;
    if(closed)return;
    host.innerHTML=`<style>${css}</style><div class="town-entry-interface"></div>`;ui=host.querySelector('.town-entry-interface');
    if(!tookOver)try{await saveTown(town,{store,reason:'first visit'});}catch(error){message=error?.message||'The town could not be saved.';}
  }
  host.__town=town;
  canvas=document.createElement('canvas');canvas.setAttribute('aria-label','The town map');canvas.tabIndex=0;host.append(canvas);
  renderer=new THREE.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(host.clientWidth,host.clientHeight,false);renderer.shadowMap.enabled=true;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
  sceneView=createTownScene({town,width:host.clientWidth,height:host.clientHeight});const view=sceneView.camera.userData.townView;view.zoom=62/(TOWN_ZOOM.scablands-TOWN_ZOOM.street);view.target.set(0,view.target.y,0);sceneView.step(0);
  if(qa)host.__townCameraState=()=>({target:{x:view.target.x,z:view.target.z},zoom:view.zoom,heading:view.heading});
  markerLayer=document.createElement('div');markerLayer.className='town-map-markers';markerLayer.setAttribute('aria-label','Scablands map markers');host.append(markerLayer);
  let markerRecords=sceneView.mapMarkers(),lastMarkerTick=String(town.tick),lastCameraKey='',markerRefreshes=0;
  const renderMarkers=refresh=>{
    if(refresh){markerRecords=sceneView.mapMarkers();const ids=new Set(markerRecords.map(row=>row.id));for(const [id,node] of markerNodes)if(!ids.has(id)){node.remove();markerNodes.delete(id);}for(const marker of markerRecords){let node=markerNodes.get(marker.id);if(!node){node=document.createElement('button');node.type='button';node.className='town-map-pin';node.dataset.markerId=marker.id;node.dataset.markerKind=marker.kind;node.setAttribute('aria-label',`${marker.kind}: ${marker.label}. Click to fly there.`);node.textContent=marker.label;markerLayer.append(node);markerNodes.set(marker.id,node);}}}
    const placement=input?.getPlacement();
    markerLayer.inert=!!(placement?.buildingId||placement?.homeTool);
    markerLayer.classList.toggle('is-placing',markerLayer.inert);
    ui.querySelector('.town-map-hint')?.toggleAttribute('hidden',sceneView.camera.userData.townView.zoom>=.52);
    const mapRect=ui.querySelector('.town-map')?.getBoundingClientRect(),hostRect=host.getBoundingClientRect();if(!mapRect)return;
    const positions=sceneView.layoutMarkers({markers:markerRecords,width:host.clientWidth,height:host.clientHeight,zoom:sceneView.camera.userData.townView.zoom,
      clip:{left:mapRect.left-hostRect.left,right:mapRect.right-hostRect.left,top:mapRect.top-hostRect.top,bottom:mapRect.bottom-hostRect.top}}),byId=new Map(positions.map(row=>[row.id,row]));
    for(const [id,node] of markerNodes){const place=byId.get(id);node.hidden=!place?.visible;if(place?.visible){node.style.transform=`translate3d(${place.x}px,${place.y}px,0) translate(-50%,-50%)`;node.style.opacity=String(place.opacity);}}
    markerRefreshes++;if(qa)host.__townMarkerRefreshes=markerRefreshes;
  };
  const markerClick=event=>{const button=event.target.closest?.('[data-marker-id]');if(!button||markerLayer.classList.contains('is-placing'))return;const marker=markerRecords.find(row=>row.id===button.dataset.markerId);if(!marker)return;startFlight(marker);if(marker.kind==='report')openReport(marker.id.slice(7));};
  markerLayer.addEventListener('click',markerClick);
  const zoomBy=direction=>{
    flight=null;
    if(mapOpen&&direction<0){closeWastelandMap();sceneView.move({zoom:-.025,delta:1/60});return;}
    if(direction>0&&view.zoom>=.975){sceneView.move({zoom:.025,delta:1/60});openWastelandMap();return;}
    const placement=input?.getPlacement();
    const range=TOWN_ZOOM.scablands-TOWN_ZOOM.street;
    const distance=TOWN_ZOOM.street+view.zoom*range;
    // Keep close zoom adjustments small enough to work on individual cells.
    const fineZoom=(placement?.buildingId||placement?.homeTool)&&distance<220;
    const zoom=fineZoom ? distance*(1.25**direction-1)/range : direction*.025;
    sceneView.move({zoom,delta:1/60});
  };
  const zoomTown=event=>{event.preventDefault();zoomBy(Math.sign(event.deltaY));};
  markerLayer.addEventListener('wheel',zoomTown,{passive:false});
  markerLayer.addEventListener('pointermove',()=>{flight=null;});host.addEventListener('pointermove',()=>{flight=null;},true);
  const leaveForOuting=start=>{
    if(leavePromise||outingPromise||closed)return;
    outingPromise=(async()=>{
      if(!await save('leaving')||closed)return;
      const departureRecord=savedTownRecords.get(town);
      const onRefused=refusal=>{message=refusal;paint();};
      if(await start({departureRecord,onRefused}))dispose();
    })().finally(()=>{outingPromise=null;});
  };
  ui.addEventListener('click',event=>{const tillIn=event.target.closest?.('[data-town-till-in]'),tillOut=event.target.closest?.('[data-town-till-out]');if(tillIn||tillOut){if(!visiting)command({type:tillIn?'tillIn':'tillOut',amount:Number((tillIn||tillOut).dataset[tillIn?'townTillIn':'townTillOut'])});return;}if(event.target.closest?.('[data-town-ledger-close]')){ledgerOpen=false;paint();return;}const missionGo=event.target.closest?.('[data-town-mission-go]');if(missionGo){if(!visiting)leaveForOuting(options=>app?.startTownJob?.(town,missionGo.dataset.townMissionGo,options));return;}if(event.target.closest?.('[data-town-mission-later]')){missionCard='hidden';paint();return;}if(event.target.closest?.('[data-town-mission-open]')){missionCard='open';paint();return;}const answer=event.target.closest?.('[data-town-report-answer]');if(answer){if(visiting){event.preventDefault();return;}command({type:'answerReport',reportId:answer.dataset.townReportId,answerId:answer.dataset.townReportAnswer});return;}const focus=event.target.closest?.('[data-town-focus-report]');if(focus){const marker=markerRecords.find(row=>row.id===`report:${focus.dataset.townFocusReport}`);if(marker)startFlight(marker);}});
  const session=createTownSession({
    town,homeTown:visitHome,store,visiting,
    clock:{step:target=>stepTown(target),command:(target,cmd)=>stepTown(target,cmd,{profile:app?.profile,flags:app?._switches?.()})},
    save:saveHomeTown,
    onReturn:({town:home,saveError})=>{
      if(!home){dispose();return;}
      if(saveError instanceof StaleTownSaveError)return reopenOwnerAfterConflict(home);
      dispose(false);
      return reopenTown({townId:home.id,returnTownSnapshot:home,returnTownPending:keptReturn,
        returnTownMessage:saveError ? saveError.message||'Your town could not be saved.' : ''});
    },
  });
  const command=cmd=>{if(visiting){message=session.command(cmd).message;paint();return [{ok:false,message}];}if(visitStarting)return [];if(cmd.type==='setSpeed'){speed=cmd.speed;paint();return [];}const answers=session.command(cmd),answer=answers[0];message=answer?.ok?(cmd.type==='placeBuilding'&&cmd.buildingId?.startsWith('road-')?'Road laid.':answer.message):answer?.message||'';if(cmd.type==='buyDeed'){const deed=TOWN_DEEDS.find(row=>row.id===cmd.deedId);mapShortfall=!answer?.ok&&message==='The town till does not have enough scrap.'?Math.max(0,deed?.purchasePrice-Number(town.till||0n)):0;}if(cmd.type==='tillIn'||cmd.type==='tillOut'){if(answer?.ok){mapShortfall=0;void saveWalletChange();}}sceneView.update();paint();renderMarkers(true);return answers;};
  ui.addEventListener('click', event => {
    if (event.target.closest?.('[data-workshop-open]')) { workshopOpen = true; paint(); return; }
    if (event.target.closest?.('[data-workshop-close]')) { workshopOpen = false; paint(); return; }
    if (visiting || app?._switches?.().enabled('wasteland-cars') !== true) return;
    const build = event.target.closest?.('[data-workshop-build]');
    if (build) {
      const [answer] = command({type: 'buildWorkshopCar', carId: build.dataset.workshopBuild});
      if (answer?.ok) {
        app?.playDriveLessonCue?.(answer.cue);
        void save('Workshop order');
      }
    }
    const collect = event.target.closest?.('[data-workshop-collect]');
    if (collect) void (async () => {
      if (!await save('Workshop completion')) return;
      const answer = await app?.collectTownCar?.(town, collect.dataset.workshopCollect);
      message = answer?.message ?? 'The car could not be collected yet.';
      paint();
    })();
  });
  if(qa){host.__townCommand=command;host.__townStoredRecord=async()=>JSON.stringify((await store.towns([town.id]))[0],(_key,value)=>typeof value==='bigint'?String(value):value);if(visiting)globalThis.__townVisitStoredRecord=host.__townStoredRecord;}
  input=bindTownInput(ui,{command,onPlacementChange:value=>{
    markerLayer.inert=value;
    markerLayer.classList.toggle('is-placing',value);
    canvasInput.reset();
    const rotate=ui.querySelector('[data-town-action="rotate-plan"]');
    if(rotate)rotate.disabled=!input.getPlacement().buildingId;
  },viewAction:action=>{
    if(action.type==='map')openWastelandMap();
    if(action.type==='zoom-in')zoomBy(-1);
    if(action.type==='zoom-out')zoomBy(1);
    if(action.type==='rotate-plan')input.rotate();
    if(action.type==='rotatePlacement')canvasInput.refresh();
if(action.type==='yard')void leave();if(action.type==='drive'&&!visiting)void(async()=>{if(!await save('leaving'))return;dispose();await app?.startTownDrive?.(town);})();if(action.type==='fly'&&!visiting){const refusal=scablandsVisitRefusal(town,{lessonsDone:app?.profile?.heli?.lessons});if(refusal){message=refusal;paint();}else leaveForOuting(options=>app?.startTownHeli?.(town,options));}if(action.type==='ledger'){ledgerOpen=true;paint();}if(action.type==='showBuildTab'){selectedBuildTab=action.tab;paint();}if(action.type==='visit')void showVisits().catch(error=>{message=error?.message||'The town list could not open.';paint();});if(action.type==='backup'&&!visiting)void(async()=>{if(!await save('backup'))return;try{const result=await backupTownFile(town.id,{store});message=typeof result==='string'?result:'The town backup was downloaded.';}catch(error){message=error?.message||'The town backup could not be made.';}paint();})();}});
  host.__townPickGround=(x,y)=>sceneView.pickGround(x,y,canvas.getBoundingClientRect());
  const placementValid=(row,x,z)=>{
    if(cellIsReserved('scablands',x,z,row.width,row.depth))return false;
    for(let dx=0;dx<row.width;dx++)for(let dz=0;dz<row.depth;dz++){
      const found=getTownChunk(town.regions?.scablands||{chunks:{}},x+dx,z+dz);
      if(found?.cell.buildingId||found?.cell.roadId)return false;
    }
    return true;
  };
  // TOWN-VIEW-LIFE: a click on a walker finds that person: their card opens and a ring follows them.
  function closePerson(){personCard?.remove();personCard=null;sceneView.selectPerson(null);townMenu.sync();}
  const showPerson=(id,at=null)=>{const card=townCardModel(town,{kind:'person',id});if(!card){closePerson();return;}personCard?.remove();personCard=document.createElement('div');personCard.className='town-person-card';
    personCard.style.cssText='position:absolute;right:186px;top:118px;width:270px;max-height:60%;overflow:auto;z-index:2;background:#15211dee;color:#f7edd9;padding:12px;box-shadow:0 4px 20px #000';
    personCard.innerHTML=`${townCardMarkup(card)}<button type="button" data-town-person-close>CLOSE</button>`;personCard.querySelector('[data-town-person-close]').onclick=closePerson;host.append(personCard);
  // The card opens beside the person clicked, on whichever side has room, so it never hides that person.
  if(at){const box=host.getBoundingClientRect(),x=at.x-box.left,y=at.y-box.top,width=personCard.offsetWidth,height=personCard.offsetHeight,gap=48;
    const left=x+gap+width<=box.width-8?x+gap:Math.max(8,x-gap-width),top=Math.min(Math.max(8,y-height/2),Math.max(8,box.height-height-8));
    personCard.style.right='auto';personCard.style.left=`${left}px`;personCard.style.top=`${top}px`;}
  sceneView.selectPerson(id);townMenu.sync();};
  const cursor=document.createElement('div');
  cursor.className='town-map-cursor';
  cursor.setAttribute('aria-hidden','true');
  cursor.style.display='none';
  host.append(cursor);
  let previewKey;
  canvasInput=bindTownCanvas(canvas,{
    tools:input,command,pick:host.__townPickGround,cursor,
    projectCell:cell=>sceneView.projectGroundCell(cell,canvas.getBoundingClientRect()),
    panCell:(dx,dz)=>{flight=null;sceneView.panGroundCell(dx,dz);},
    bounds:()=>ui.querySelector('.town-map')?.getBoundingClientRect(),
    preview:(point,start)=>{
      const placement=input.getPlacement(),building=townPlacementBuilding(placement);
      if(!point||(!building&&!placement.homeTool)){sceneView.clearPlacement();previewKey=null;return;}
      if(start||placement.homeTool){
        const anchor=start??point;
        const key=[placement.buildingId,placement.homeTool,anchor.x,anchor.z,point.x,point.z].join(':');
        if(key===previewKey)return;
        previewKey=key;
        const cells=townPlanCells(placement,anchor,point);
        sceneView.setPlacementCells(cells,building?(x,z)=>placementValid(building,x,z):undefined);
      }else{
        const valid=placementValid(building,point.x,point.z),{width,depth}=building;
        const key=[point.x,point.z,width,depth,valid].join(':');
        if(key===previewKey)return;
        previewKey=key;
        sceneView.setPlacement(point.x,point.z,{valid,width,depth});
      }
    },
    pan:motion=>{flight=null;sceneView.move(motion);},
    inspect:(x,y,stepped)=>{
      const marker=stepped&&document.elementFromPoint(x,y)?.closest('[data-marker-id]');
      if(marker&&markerLayer.contains(marker)){marker.click();return;}
      const hit=sceneView.pickPerson(x,y,canvas.getBoundingClientRect());
      if(hit)showPerson(hit.personId,{x,y});
      else if(personCard)closePerson();
    },
  });
  if(qa){host.__townPickPerson=(x,y)=>sceneView.pickPerson(x,y,canvas.getBoundingClientRect());host.__townLife=()=>sceneView.state;}
  canvas.addEventListener('wheel',zoomTown,{passive:false});
  saveDay=String(BigInt(town.tick)/24n);
  const frame=now=>{
    if(closed)return;
    const dt=Math.min(.1,(now-last)/1000);last=now;
    if(!visitStarting)accumulator+=visiting?0:dt*speed*24/45;
    let changed=false;
    while(accumulator>=1){session.frame(1);accumulator-=1;changed=true;}
    if(flight){
      flight.elapsed+=dt;
      const t=Math.min(1,flight.elapsed),eased=t*t*(3-2*t);
      view.target.x=flight.from.x+(flight.to.x-flight.from.x)*eased;
      view.target.z=flight.from.z+(flight.to.z-flight.from.z)*eased;
      view.zoom=flight.from.zoom+(flight.to.zoom-flight.from.zoom)*eased;
      if(t>=1)flight=null;
    }
    sceneView.step(dt);
    const camera=sceneView.camera;
    const cameraKey=[view.target.x,view.target.y,view.target.z,view.zoom,view.heading,camera.position.x,camera.position.y,camera.position.z]
      .map(value=>Math.round(value*100)/100).join(':');
    const tick=String(town.tick);
    if ((changed && !visiting) || (paintedPrompts !== promptRevision(missionOptions()) && ui.querySelector('.town-mission-card'))) paint();
    if(changed&&!visiting){
      if(tick!==lastMarkerTick){lastMarkerTick=tick;renderMarkers(true);}
      const day=String(town.tick/24n);
      if(day!==saveDay){saveDay=day;void save('game day');}
    }
    if(cameraKey!==lastCameraKey){lastCameraKey=cameraKey;renderMarkers(false);canvasInput.refresh();}
    renderer.render(sceneView.scene,camera);
    raf=requestAnimationFrame(frame);
  };
  resize=()=>{renderer.setSize(host.clientWidth,host.clientHeight,false);sceneView.resize(host.clientWidth,host.clientHeight);renderMarkers(false);canvasInput.refresh();};window.addEventListener('resize',resize);
  const showStaleNotice=!visiting&&store.hasStaleTownNotice(playerId);
  // Claude at the merge: the notice joins a load or recovery message instead of hiding it, and is said once.
  if(showStaleNotice&&!message.includes(STALE_TOWN_SAVE_NOTICE))message=[message,STALE_TOWN_SAVE_NOTICE].filter(Boolean).join(' ');
  paint();renderMarkers(true);raf=requestAnimationFrame(frame);
  if(!visiting)app?.noteOwnTown?.(town); // WEAPON-WATER-CANNON: and on opening the town
  if(showStaleNotice)store.clearStaleTownNotice(playerId);
  if(activePending&&!returnTownPending)queueMicrotask(()=>void save(activePending.reason));
  return{stop:leave,get town(){return town;},host};
}
