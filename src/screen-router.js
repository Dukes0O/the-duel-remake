import {CONTROL_COURSES} from './control-courses.js';
import {controlCourseMenuScope, controlCourseModal, controlCourseScreen, runControlCourseAction}
  from './control-course-view.js';
import {useYardMissionBoard} from './story/mission-board-ui.js';
import './lessons/drive-lesson-ui.css';
import {createDeepUi} from './deep/deep-ui.js';
import {shownCars} from './earned-cars-ui.js';
import './deep/deep-ui.css';
// DEEP-SIRENA-VIEW: the dive's sonar ring, Ana's caption, the log card and the Coast Cup card.
import {createSirenaHud} from './deep/sirena-view.js';
import './deep/sirena-ui.css';
import {createHeliUi} from './heli/heli-ui.js';
import './heli/heli-ui.css';
import {createLabUi} from './lab/lab-view.js'; // LAB-VIEW
import './lab/lab-ui.css';
import './lab/tune-ui.css'; // LAB-TUNE-VIEW
import './lessons/lesson-board.css';
import {createWarlordCardArt} from './warlord-card-art.js';
import './screen-card-wall.css';
import {hiddenRoadHints,hiddenRoadMapKey} from './hidden-road-hints.js';
import {createRendererReadiness} from './screen-readiness.js';
import {screenMarkup, createMenuScreen, menuControlStrip, updateBuildNotice} from './screen-menu.js';
import {createPlayerScreen} from './screen-players.js';
import {createLeaderboardScreen} from './screen-leaderboard.js';
import {createGarageScreen, handleDriverAction, handleGarageUpgrade, handleTuneAction} from './screen-garage.js';
import {createArmoryScreen} from './screen-armory.js';
import {openRoamReturnScreen, runOpenRoamAction, yardHomeScreen} from './screen-yard-home.js';
import {createBowlScreens} from './bowl/bowl-screens.js'; // BOWL-HOOKS: Show Night
import {bindLedgerReplayKeys, handleLedgerMenuAction, ledgerPageMarkup, ledgerReplayMarkup, night2DawnMarkup, night2JournalMarkup, playLedgerPageTurn} from './story/ledger-ui.js';
import {chapterById, chapterForJob, chapterState} from './story/chapters.js';
import {OPEN_ROAM_ID} from './world/open/roam-job.js';
import {cacheControlWords, promptControlOptions} from './controls-help.js';
import {arenaYardPanel} from './screen-arena.js';
import {EMBER_JOBS} from './story/ember-save.js';
import {finishArenaEvent} from './arena/arena-event.js';
import {crewPanel} from './crew-ui.js';
import {CREW,crewMember} from './crew.js';
import {courseScreen as courseScreenMarkup, createCourseActions} from './screen-courses.js';
import {createTeamRoom} from './screen-team-room.js';
import {buildTrackDossier} from './track-analysis.js';
import {referenceLap} from './reference-laps.js';
import {Course} from './course.js';
import './screen-team-room.css';
import {createResultsScreen, screenAction} from './screen-results.js';
import {createHudScreen, presentJumpHeight, nitroHudLabel} from './screen-hud.js';
import {createCombatHud, combatHudEnabled} from './combat-hud.js';
import {createWorldHud} from './world/world-hud.js';
import './world/world-hud.css';
import './story/talk-view.css';
import './story/mission-board-read.css';
import {createHiddenRoadUi} from './hidden-road-ui.js';
import './hidden-road-ui.css';
import {WEAPONS, ufoDestination} from './combat.js';
import {WEAPON_IDS} from './weapon-upgrades.js';
import './screen-menu.css';
import {mountControllerSetup} from './input-setup-view.js';
import {createMenuNavigation, registerMenuScope} from './menu-navigation.js';
import './input-setup.css';
import './screen-front-door.css';
import './screen-players.css';
import './screen-leaderboard.css';
import './screen-garage.css';
import './screen-armory.css';
import './screen-yard-home.css';
import './screen-arena.css';
import './screen-territory.css';
import './crew-ui.css';
import './screen-courses.css';
import './screen-results.css';
import './screen-hud.css';
import './combat-hud.css';
import './style.css';
import {CARS, COURSE, CPU_DIFFICULTY} from './config.js';
import {frontDoorFacts, chooseNextUp, doorList, doorTile, nextUpMarkup, driveSummary, lastTimeLine} from './menu-front-door.js';
import {createProfile, isCarUnlocked} from './progression.js';
import {RouteMap} from './route-map.js';
import {CoursePreview} from './course-preview.js';
import {createCourseCardMaps} from './course-card-maps.js';
import {paintPresetFor} from './paint-presets.js';
import {getRouteVariantForSeed, supportsRouteVariants} from './route-variants.js';
import {createJumpHeightReadout} from './jump-height.js';
import {createBuildUpdateChecker} from './build-update.js';
import {DRIVERS, getEquippedDriverId} from './drivers.js';
import {driverMenuMarkup} from './driver-ui.js';
import {isCourseUnlocked,courseUnlockRequirement} from './course-access.js';
import {parseCareerExport} from './career-backup.js';
import {importBudgetCareer, latestImportBackup, restoreImportBackup} from './career-budget.js';

const modalControls = 'button, select, input, summary, a[href], .story-replay-comparison';
const modalRows = 'article, li, tr, label, [role="row"]';

function modalPanelIdentity(panel) {
  if (!panel) return null;
  return JSON.stringify([
    panel.tagName, panel.id, panel.classList[0], panel.getAttribute('aria-labelledby'),
    panel.getAttribute('aria-label'), panel.dataset.bowlResult, panel.dataset.turnGo,
  ]);
}

function modalElementLocator(layer, element) {
  if (element === layer) return next => next;
  const tag = element.localName;
  const attributes = element.id ? ['id'] : element.getAttributeNames()
    .filter(name => name === 'name' ||
      (name.startsWith('data-') && name !== 'data-modal-row-focus'));
  const key = attributes.map(name => `[${name}="${CSS.escape(element.getAttribute(name))}"]`).join('');
  const cssClass = element.classList[0];
  const selector = tag + (key || (cssClass ? `.${CSS.escape(cssClass)}` : ''));
  if (key && layer.querySelectorAll(selector).length === 1) return next => next.querySelector(selector);

  const rowTitle = element.matches(modalRows) && element.querySelector('h2, h3, h4')?.textContent;
  if (rowTitle) {
    const matchingRows = next => [...next.querySelectorAll(selector)]
      .filter(row => row.querySelector('h2, h3, h4')?.textContent === rowTitle);
    if (matchingRows(layer).length === 1) return next => matchingRows(next)[0];
  }

  const locateParent = modalElementLocator(layer, element.parentElement);
  const peers = parent => [...(parent?.children || [])].filter(child => child.matches(selector));
  const index = peers(element.parentElement).indexOf(element);
  return next => peers(locateParent(next))[index];
}

function captureModalView(layer) {
  const active = layer.contains(document.activeElement) ? document.activeElement : null;
  const row = active?.closest(modalRows + ', [data-modal-row-focus]');
  return {
    panel: modalPanelIdentity(layer.firstElementChild),
    sections: [...layer.querySelectorAll('details')].map(section => ({
      locate: modalElementLocator(layer, section), open: section.open,
    })),
    scrolls: [layer, ...layer.querySelectorAll('*')]
      .filter(element => element.scrollTop || element.scrollLeft)
      .map(element => ({
        locate: modalElementLocator(layer, element), top: element.scrollTop, left: element.scrollLeft,
      })),
    control: active?.matches(modalControls) ? modalElementLocator(layer, active) : null,
    row: row && layer.contains(row) ? modalElementLocator(layer, row) : null,
  };
}

function restoreModalView(layer, state) {
  for (const {locate, open} of state.sections) {
    const section = locate(layer);
    if (section) section.open = open;
  }

  const control = state.control?.(layer);
  const row = control?.closest(modalRows) || state.row?.(layer) || control?.parentElement;
  if (control && !control.matches(':disabled') && control.getClientRects().length) {
    control.focus({preventScroll: true});
  } else if (row?.getClientRects().length) {
    row.tabIndex = -1;
    row.setAttribute('data-modal-row-focus', '');
    row.focus({preventScroll: true});
  }
  for (const {locate, top, left} of state.scrolls) {
    locate(layer)?.scrollTo({top, left, behavior: 'instant'});
  }
  return layer.contains(document.activeElement);
}

export function mountScreenRouter(app, downloadCareer, {budgetStorage, backupStore}) {
  const root = document.querySelector('#app');
const jumpHeightReadout = createJumpHeightReadout();
const arrow = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7"/></svg>';
const sound = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5ZM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg>';
const choices = app.getRaceChoices();
let uiDisposed=false,lastScreen, garageOpen = false, armoryOpen = false, garageCar = choices.car, armoryCar = choices.car, garageMessage = '', playersOpen=false,playerMessage='',backupMessage='',importBackup=null,leaderboardOpen=false;
let journalOpen=false,coursesOpen=false,courseMessage='',yardPanel='home',arenaOpponents=3,arenaMode='last-car-rolling',arenaVenue='scrapdome';
let cardArt=null;
let lastModalScope, promptRevision = 0;
const readPromptRevision = cacheControlWords(() => ++promptRevision);
let heliBoardOpen = false;
const domEvents=new AbortController();
const boardFilter={stage:choices.startStage,car:'',driverId:getEquippedDriverId(app.profile)};
const profile = () => app.profile || createProfile();
const credits = value => Math.floor(value || 0).toLocaleString();
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

// MENU-FRONT-DOOR: the main menu as a front door, only with its switch on.
const frontDoorOn=app._switches?.().enabled('menu-front-door')===true;
const currentDoorFacts=()=>frontDoorFacts({profile:profile(),flags:app._switches?.(),
  wastelandOpen:hiddenRoadHints(app.getHiddenRoadDiscovery?.()).showMenu===true,heliOn:app.heliAvailable?.()===true,
  labOn:app.labAvailable?.()===true,lessonsOn:app.drivingLessonsAvailable?.()===true,story:app._switches?.().enabled('kogane-invitation')===true?app.storyProps?.():null,...app.menuNextUpExtras?.()});
// MENU-NEXT-UP: the old menu's Next up line and NEW tags, only with their switch on and the front door off.
const nextUpOn=app._switches?.().enabled('menu-next-up')===true&&!frontDoorOn;
root.innerHTML = screenMarkup({choices, arrow, sound, escapeHTML,
  controlsSetup: app._switches?.().enabled('controls-setup') === true, earnedCars: app._switches?.().enabled('earned-cars') === true, frontDoor: frontDoorOn?{facts:currentDoorFacts()}:null, nextUp: nextUpOn?{facts:currentDoorFacts()}:null});
const controlCoursesOn = app._switches?.().enabled('controls-setup') &&
  app._switches?.().enabled('control-courses');
const controllerSetup = app._switches?.().enabled('controls-setup') ? mountControllerSetup(root, {
  // BOWL-TOW: the tow hook is a job only while insane mode's switch is on.
  without: app._switches().enabled('bowl-insane') ? [] : ['car.tow-hook'],
  ...(controlCoursesOn ? {
    controlCourses: CONTROL_COURSES,
    startCourse: (id, pad) => app.startControlCourse(id, pad),
    coursesAvailable: () => app.duel.state.status === 'menu' && !app.labOpen,
  } : {}),
}) : null;
const coursePrompt = controlCoursesOn ? root.ownerDocument.createElement('aside') : null;
const coursePromptText = coursePrompt?.appendChild(root.ownerDocument.createElement('p'));
if (coursePrompt) {
  coursePrompt.className = 'control-course-prompt';
  coursePromptText.setAttribute('role', 'status');
  coursePrompt.hidden = true;
  coursePrompt.insertAdjacentHTML('beforeend',
    '<button type="button" class="secondary-button" data-action="control-course-skip" hidden>Continue</button>');
  root.querySelector('#overlay').append(coursePrompt);
}
const courseContinue = coursePrompt?.querySelector('button');
let practiceScreen = null;
app.controllerSetup = controllerSetup;
if (app._switches().enabled('heli-real-mode')) root.insertAdjacentHTML('beforeend', `
  <dialog id="heli-flight-mode" class="heli-flight-mode" aria-labelledby="heli-flight-mode-title">
    <h2 id="heli-flight-mode-title">Choose how to fly</h2>
    <p>Assisted keeps the helicopter level and holds its height when you release the controls.</p>
    <p>Real leaves both to you and pays more for dispatch jobs.</p>
    <div class="result-actions">
      <button type="button" class="secondary-button" data-action="heli-launch-assisted" autofocus>Fly Assisted</button>
      <button type="button" class="secondary-button" data-action="heli-launch-real">Fly Real</button>
      <button type="button" class="secondary-button" data-action="heli-flight-back">Back</button>
    </div>
  </dialog>`);
// Listen before the story dialogue's window handler can consume a held key.
const menuNavigation = controllerSetup ? createMenuNavigation(root, activeMenu, {
  signal: domEvents.signal, onKey: () => app.audio.unlock(),
}) : null;
app.menuNavigation = menuNavigation;
// The shared navigator owns the guard against held activation when its switch is on.
if (!menuNavigation)
  bindLedgerReplayKeys(window, () => root.querySelector('#modal-layer > .story-replay'), domEvents.signal);
const hiddenRoadUi=createHiddenRoadUi({host:root.querySelector('#stage'),
  onChoose:choice=>app.chooseHiddenRoad(choice),onMenu:()=>app.requestNavigation('menu')});
const deepUi=createDeepUi({host:root.querySelector('#stage'),onChoose:choice=>app.chooseDeep(choice)});
const sirenaHud=createSirenaHud({host:root.querySelector('#stage'),app}); // DEEP-SIRENA-VIEW
const worldHud=createWorldHud({host:root.querySelector('#stage'),app});
const heliUi=createHeliUi({host:root.querySelector('#stage'),app,onMenu:()=>refreshRaceSetup(),navigation:!!menuNavigation});
const labUi=createLabUi({host:root.querySelector('#stage'),app}); // LAB-VIEW: the Lab screen
// Presentation-only QA switch, absent from normal production builds.
const hiddenRoadUiQa=typeof __DUEL_QA__!=='undefined'&&__DUEL_QA__?{skipUpdate:false}:null;
if(hiddenRoadUiQa)window.__hiddenRoadUiQa=hiddenRoadUiQa;
let lastHiddenRoadView=null;

root.querySelector('.garage-tune').insertAdjacentHTML('beforebegin',driverMenuMarkup());
root.querySelector('.garage-tune').innerHTML='TUNE CAR & DRIVER <span>→</span>';
root.querySelector('.scene-line').insertAdjacentHTML('beforeend','<button type="button" class="course-store-button" data-action="courses" aria-label="Unlock or select courses">COURSES ↗</button>');
const weaponHud=document.createElement('section');weaponHud.className='weapon-hud';weaponHud.hidden=true;weaponHud.setAttribute('aria-label','Combat weapons');
const gamepadWeaponDirections={ufo:'↑',bomb:'→',crossbow:'↓',star:'←'};
const gamepadWeaponNames={ufo:'Up',bomb:'Right',crossbow:'Down',star:'Left'};
weaponHud.innerHTML=WEAPON_IDS.map(id=>[id,WEAPONS[id]]).map(([id,w])=>`<button type="button" data-weapon="${id}" title="${w.name} · Key ${w.key} · Gamepad D-pad ${gamepadWeaponNames[id]}" aria-label="${w.name}, keyboard ${w.key}, gamepad D-pad ${gamepadWeaponNames[id]}">${w.key} ${gamepadWeaponDirections[id]} · ${w.name}</button>`).join('')+'<span class="weapon-status"></span>';
root.querySelector('#overlay').append(weaponHud);const weaponStatus=weaponHud.querySelector('.weapon-status');
const weaponButtons=[...weaponHud.querySelectorAll('[data-weapon]')];
weaponHud.addEventListener('click',e=>{const button=e.target.closest('[data-weapon]');if(button)app.duel.fireWeapon(button.dataset.weapon);});
const combatHelp=document.createElement('p');combatHelp.className='combat-help';
const legacyCombatHelp='MAD MAX DUEL: 1 / D-pad ↑ short UFO jump (charges at first checkpoint each lap) · 2 / → eight-way bombs · 3 / ↓ crossbow · 4 / ← invincible star (5s). Glowing road power-ups instantly recharge a weapon. The rival fights back. Wrecks recover; finish first.';
const upgradedCombatHelp='MAD MAX DUEL: 1 / D-pad ↑ short UFO jump (once per lap) · 2 / → eight-way bombs · 3 / ↓ crossbow · 4 / ← invincible star (5s). Colored weapon crates recharge a used weapon; green crosses repair 25 armor. The rivals fight back. Wrecks recover; finish first.';
combatHelp.textContent=legacyCombatHelp;root.querySelector('.race-setup').append(combatHelp);
root.querySelector('#cpu-target-label').parentElement.insertAdjacentHTML('afterend',`<details id="rival-customization" class="rival-customization"><summary>CUSTOMIZE YOUR RIVAL</summary><div class="setup-line"><label class="field-label" for="rival-car">CAR</label><select id="rival-car"><option value="match">Match my car (default)</option>${shownCars(app._switches?.().enabled('earned-cars')===true).map(([key,car])=>`<option value="${key}">${car.name}</option>`).join('')}</select></div><div class="setup-line"><label class="field-label" for="rival-driver">DRIVER</label><select id="rival-driver">${Object.values(DRIVERS).map(driver=>`<option value="${driver.id}">${driver.name}</option>`).join('')}</select></div><div class="setup-line"><label class="field-label" for="rival-upgrades">UPGRADES</label><select id="rival-upgrades">${['Stock','Level 1','Level 2','Max / Level 3'].map((label,i)=>`<option value="${i}">${label}</option>`).join('')}</select></div><p id="rival-skill-note" class="event-brief"></p><p class="event-brief">CPU difficulty still controls driving skill. Rival choices do not unlock cars or drivers for you. Custom rival bests are tracked separately.</p></details>`);
root.querySelector('.boost-readout .field-label').id='nitro-label';
const ui = Object.fromEntries([...root.querySelectorAll('[id]')].map(el => [el.id, el]));
if (menuNavigation) registerMenuScope(ui['modal-layer'], {handle: handleLedgerMenuAction});
function refreshFrontDoor(){
  if(!frontDoorOn||uiDisposed)return;
  const facts=currentDoorFacts(),stage=COURSE[choices.startStage]||COURSE[0];
  ui['fd-course'].textContent=stage.name;
  ui['fd-summary'].textContent=driveSummary({carName:CARS[choices.car]?.name,mode:choices.mode,level:CPU_DIFFICULTY[choices.cpuDifficulty]?.name});
  const last=lastTimeLine(profile(),choices.startStage);
  ui['fd-last'].textContent=last;ui['fd-last'].hidden=last==='';
  const next=nextUpMarkup(chooseNextUp(facts)),doors=doorList(facts).map(doorTile).join('');
  if(ui['fd-nextup'].innerHTML!==next)ui['fd-nextup'].innerHTML=next;
  if(ui['fd-doors'].innerHTML!==doors)ui['fd-doors'].innerHTML=doors;
}
if(frontDoorOn){
  ui['fd-start-slot'].append(ui['start-engine']);
  ui['fd-options-toggle'].addEventListener('click',()=>{const open=ui['race-options'].hidden;ui['race-options'].hidden=!open;ui['fd-options-toggle'].setAttribute('aria-expanded',String(open));},{signal:domEvents.signal});
}
const buildUpdates=createBuildUpdateChecker({
  getStatus:()=>uiDisposed?null:app.duel.state.status,
  signal:domEvents.signal,
  onChange:change=>updateBuildNotice(ui,uiDisposed,change),
});
const routeMap=new RouteMap(ui['route-map'],{getDiscovery:()=>app.getHiddenRoadDiscovery?.()});
let menuDiscoveryKey=null;
const coursePreview=new CoursePreview(ui['menu-course-map'],ui['menu-elevation-profile']);
const courseCardMaps=createCourseCardMaps({getSeed:index=>app.getMenuSeed(index)});
if(import.meta.hot)import.meta.hot.dispose(()=>{uiDisposed=true;domEvents.abort();teamRoom.dispose();cardArt?.dispose();hiddenRoadUi.dispose();deepUi.dispose();sirenaHud.dispose();worldHud.dispose();heliUi.dispose();labUi.dispose();combatHud.dispose();app.dispose();readiness.dispose();routeMap.dispose();coursePreview.dispose();courseCardMaps.dispose();});
const text = (id,v) => { if (ui[id].textContent !== String(v)) ui[id].textContent = v; };
const clamp = v => Math.max(0,Math.min(1,Number(v)||0));
const time = seconds => { const t = Math.floor(Math.max(0, Number(seconds)||0)*100); return `${String(Math.floor(t/6000)).padStart(2,'0')}:${String(Math.floor(t/100)%60).padStart(2,'0')}.${String(t%100).padStart(2,'0')}`; };

const menuScreen = createMenuScreen({app, choices, profile, credits, escapeHTML, text, ui, root, coursePreview, time, onFrontDoor:refreshFrontDoor, nextUpFacts:nextUpOn?currentDoorFacts:null, onRaceSetup:()=>refreshRaceSetup()});
const {updateMenuCar, updateMenuScene, updatePlayers, refreshNextUp} = menuScreen;
let labWasOpen=false;
const playerScreen = createPlayerScreen({app, profile, escapeHTML, credits, getPlayerMessage:()=>playerMessage, getBackupMessage:()=>backupMessage, getImportBackup:()=>importBackup,navigation:!!menuNavigation});
const leaderboardScreen = createLeaderboardScreen({app, boardFilter, escapeHTML, credits, time});
const garageScreen = createGarageScreen({app, profile, credits, escapeHTML, getGarageCar:()=>garageCar, getGarageMessage:()=>garageMessage, arrow, action:(label,verb,primary)=>screenAction(label,verb,primary,arrow), clamp});
const armoryScreen = createArmoryScreen({profile, credits, escapeHTML,
  featureFlags:app.duel.featureFlags,
  getGarageMessage:()=>garageMessage, getArmoryCar:()=>armoryCar,
  kitsEnabled:()=>app.wastelandUnlocked(),
  arsenalEnabled:()=>app._switches().enabled('arsenal')===true,
  arsenalWave3Enabled:()=>app._switches().enabled('arsenal-wave3')===true,
  townGear:()=>app._townGearOptions?.()??{}, // WEAPON-WATER-CANNON: the water cannon waits for the town's Fire Station
  loadoutsEnabled:()=>app.wastelandUnlocked(),
  crewEnabled:()=>app.wastelandUnlocked(),
  crewGearEnabled:()=>app._switches().enabled('crew-gear')===true,
  action:(label,verb,primary)=>screenAction(label,verb,primary,arrow)});
const modalScreen = createResultsScreen({app, profile, credits, escapeHTML, time, arrow,
  heliMenuActions: menuNavigation ? () => ({board: !!heliUi.dispatchBoard(), map: app.heliMapAvailable()}) : null,
});
const updateHud = createHudScreen({app, ui, text, time, clamp, credits, routeMap});
const readiness = createRendererReadiness({app, ui, choices, profile, isDisposed:()=>uiDisposed});
const bowlScreens = createBowlScreens({app, ui, escapeHTML,
  projectPlayer: point => readiness.handle?.projectBowlTruck?.(point) ?? null});
const combatHud = createCombatHud({root, app,
  projectFootAim:()=>readiness.handle?.projectFootAim?.() || null,
  projectOpponents:()=>readiness.handle?.projectOpponents?.() || []});
const {ensureRenderer, syncRendererReadiness} = readiness;
const courseScreen = (playerProfile, selectedStage, message) => courseScreenMarkup(playerProfile,
  selectedStage, message, {teamRoomEnabled: app._switches().enabled('grand-prix'),
    grandPrixCareerEnabled: app._switches().enabled('grand-prix-career'),
    grandPrixAvailable: course => app.grandPrixAvailable(course), selectedMode: choices.mode,
    leaderboard: app.leaderboard, playerId: app.player.id,
    lapChoiceFor: app._switches().enabled('lap-choice') ? (course,mode)=>app.getLapChoice(COURSE.indexOf(course),mode) : undefined,
    forestFire: app.forestFireEnabled?.() === true});
let teamRoomPlayerId = null;
const teamRoom = createTeamRoom({host: root,
  getDossier(eventId) {
    if (!app._switches().enabled('grand-prix') || !['menu', 'stage_result', 'complete'].includes(app.duel.state.status)) return null;
    const definition = COURSE.find(course => course.id === eventId);
    if (!definition || definition.closed === false || courseUnlockRequirement(definition)?.kind === 'owned-course' || !isCourseUnlocked(profile(), definition)) return null;
    const selectedRoute = app.duel.state.status === 'menu' ? app.menuRouteId
      : getRouteVariantForSeed(app.duel.state.seed)?.id ?? app.menuRouteId;
    const route = supportsRouteVariants(definition) ? selectedRoute : 'fixed';
    const reference = referenceLap(eventId, route);
    const course = new Course(definition, reference?.seed ?? 1989);
    teamRoomPlayerId = app.player.id;
    return {...buildTrackDossier(course, {route, reference}), course,
      intelLevel: app.getIntelLevel(eventId), canBuyIntel: app.duel.state.status === 'menu',
      telemetry: app.getLapTelemetry?.({eventId, route, courseFingerprint: reference.courseFingerprint})};
  },
  async capture(dossier, flag, {signal}) {
    await ensureRenderer();
    if (signal.aborted) throw Error('Track view changed.');
    if (!readiness.handle) throw Error('3D graphics are not ready.');
    return readiness.handle.captureTrackSnapshot({course: dossier.course, flag});
  },
  clearCapture: () => readiness.handle?.clearTrackSnapshot(),
  buyIntel: (eventId,level) => app.player.id === teamRoomPlayerId ? app.buyIntel(eventId,level) :
    {ok:false,reason:'Reopen the Team Room for the current player.'},
});
const courseActions = createCourseActions({app, choices,
  careerEnabled: () => app._switches().enabled('grand-prix-career'),
  grandPrixAvailable: course => app.grandPrixAvailable(course), setMessage:value=>courseMessage=value, setOpen:value=>coursesOpen=value, updateMenuScene, invalidate:()=>lastScreen=null, renderState:()=>renderState(app.duel.state)});

function refreshRaceSetup(){
  delete choices.rival;Object.assign(choices,app.getRaceChoices());garageCar=choices.car;updatePlayers();updateMenuScene();lastScreen=null;renderState(app.duel.state);
}
ui['ghost-toggle'].addEventListener('change',event=>{
  if(app._switches().enabled('grand-prix'))app.cycleGhostChoice(choices);else app.setGhostEnabled(event.target.checked);
  if(app.duel.state.status==='menu')updateMenuCar();
});
for(const id of ['rival-car','rival-driver','rival-upgrades'])ui[id].addEventListener('change',()=>{
  choices.rival={car:ui['rival-car'].value,driverId:ui['rival-driver'].value,upgradeLevel:Number(ui['rival-upgrades'].value)};
  updateMenuScene();
},{signal:domEvents.signal});
ui['lighting-mood'].addEventListener('change',event=>{app.setLightingMood(event.target.value);ui['lighting-mood'].value=app.lightingMood;});
ui['graphics-quality'].value=app.ambientOcclusionEnabled?'high':'performance';
ui['graphics-quality'].addEventListener('change',event=>app.setGraphicsQuality(event.target.value));
ui['car-select'].addEventListener('change',event=>{const car=event.target.value;if(!isCarUnlocked(profile(),car)){ui['car-select'].value=choices.car;openGarage(car);return;}choices.car=car;updateMenuScene();});
ui['scene-select'].addEventListener('change', e => { choices.startStage = Math.max(0, Math.min(COURSE.length-1, Number(e.target.value) || 0)); updateMenuScene(); });
ui['player-select'].addEventListener('change',e=>{app.selectPlayer(e.target.value);refreshRaceSetup();});
ui['driver-select'].addEventListener('change',event=>{if(app.duel.state.status!=='menu')return;app.selectDriver(event.target.value);updateMenuCar();},{signal:domEvents.signal});
function openGarage(car = choices.car) {
  if (app.duel.state.status !== 'menu') return;
  garageCar = car; garageMessage = ''; garageOpen = true; armoryOpen=false; coursesOpen=playersOpen=leaderboardOpen=false; app.menuCar = car; lastScreen = null; renderState(app.duel.state);
}
function launchHeli(mode) {
  if (app.duel.state.status !== 'menu' || !app.heliAvailable?.()) return;
  armoryOpen = coursesOpen = garageOpen = playersOpen = leaderboardOpen = false;
  app.visitHeli({mode});
  lastScreen = null;
}
function closeGarage() { garageOpen = false; lastScreen = null; updateMenuCar(); renderState(app.duel.state); ui['garage-open'].focus({preventScroll:true}); }
function refreshGarage(message) {
  garageMessage = message || ''; lastScreen = null; updateMenuCar(); app.menuCar = garageCar; renderState(app.duel.state);
}
function refreshArmory(message) {
  garageMessage = message || ''; lastScreen = null; renderState(app.duel.state);
}
function openYardPanel(panel){
  if(!app.isYardHomeActive())return false;
  yardPanel=panel;garageMessage='';lastScreen=null;renderState(app.duel.state);return true;
}
function handleOpenRoamAction(options) {
  const message = runOpenRoamAction(app, options);
  if (message === null) return;
  garageMessage = message;
  lastScreen = null;
  renderState(app.duel.state);
}
root.addEventListener('click',e => {
  const button = e.target.closest('button,[data-action]'); if (!button) return;
  if (button.dataset.teamRoom) {e.preventDefault();teamRoom.open(button.dataset.teamRoom, button);return;}
  if(courseActions.handle(button))return;
  if(button.dataset.warlord){if(app.startWarlordFight(button.dataset.warlord)){yardPanel='home';lastScreen=null;}return;}
  // WATER-HOOKS: a Water Road chapter's button. A Scrapdome job opens the yard's panel with its mode and venue filled.
  if(button.dataset.waterStep){
    const out=app.waterStep?.(button.dataset.waterStep);
    if(out?.setup==='arena'){arenaMode=out.mode;arenaVenue=out.venueId;yardPanel='scrapdome';}
    else if(out?.courses){yardPanel='home';coursesOpen=true;garageOpen=playersOpen=leaderboardOpen=false;courseMessage='Unlock the course here, then select it.';}
    else if(out)yardPanel='home';
    // A race job filled the app's setup: the menu's own choices follow it, so START races that road.
    if(out?.setup==='race'){refreshRaceSetup();return;}
    lastScreen=null;renderState(app.duel.state);return;
  }
  if(button.dataset.emberRun){const ok=app.gasRun?.(button.dataset.emberRun);if(ok){lastScreen=null;renderState(app.duel.state);}return;}
  if(button.dataset.emberStep){const ok=app.everburnStep?.(button.dataset.emberStep);if(ok){lastScreen=null;renderState(app.duel.state);}return;}
  if(button.dataset.emberSideJob){const ok=app.everburnSideJob?.(button.dataset.emberSideJob);if(ok){lastScreen=null;renderState(app.duel.state);}return;}
  if(button.dataset.action==='ember-next-job'){
    const job=app.duel.state.arena?.worldJob?.definition,index=job?.number;
    const id=EMBER_JOBS[index];
    if(id&&app.everburnStep?.(id)){lastScreen=null;renderState(app.duel.state);}return;
  }
  if (button.dataset.arenaVenue) {
    if (!(arenaMode === 'ambush-alley' && button.dataset.arenaVenue === 'pit' &&
      app.ambushAlleyAvailable?.()) && !app.arenaVenueAvailable(button.dataset.arenaVenue)) return;
    arenaVenue = button.dataset.arenaVenue; lastScreen = null;
    app.waterArenaChoice?.({venueId: arenaVenue});
    renderState(app.duel.state);
    root.querySelector(`[data-arena-venue="${arenaVenue}"]`)?.focus({preventScroll:true});
    return;
  }
  if(button.dataset.arenaMode){
    arenaMode=button.dataset.arenaMode;
    if(arenaMode==='convoy-raid')arenaVenue='salt-flats';
    else if(arenaMode==='ambush-alley'&&arenaVenue!=='salt-flats')arenaVenue='pit';
    else if(arenaMode!=='ambush-alley'&&arenaVenue==='pit')arenaVenue='scrapdome';
    app.waterArenaChoice?.({mode:arenaMode,venueId:arenaVenue});
    lastScreen=null;renderState(app.duel.state);return;
  }
  if(button.dataset.arenaOpponents){arenaOpponents=Math.max(1,Math.min(3,Number(button.dataset.arenaOpponents)||3));lastScreen=null;renderState(app.duel.state);root.querySelector(`[data-arena-opponents="${arenaOpponents}"]`)?.focus({preventScroll:true});return;}
  if(button.dataset.routeVariant){if(app.setRouteVariant(button.dataset.routeVariant))updateMenuScene();return;}
  if(button.dataset.challenge!=null){const stageIndex=Number(button.dataset.challenge);if(!isCourseUnlocked(profile(),stageIndex)){garageOpen=false;coursesOpen=true;courseMessage='Unlock the recommended course here, then select it.';lastScreen=null;renderState(app.duel.state);return;}choices.startStage=stageIndex;updateMenuScene();closeGarage();return;}
  if (button.dataset.garageCar) { garageCar = button.dataset.garageCar; app.menuCar = garageCar; garageMessage = ''; lastScreen = null; renderState(app.duel.state); return; }
  if(button.dataset.roofLook){const selected=app.selectRoofLook(garageCar,button.dataset.roofLook==='none'?null:button.dataset.roofLook);refreshGarage(selected.ok?'Roof look selected.':selected.reason);return;}
  if(button.dataset.paint){const options={muddyHollowEnabled:true,yetiEnabled:app._switches().enabled('yeti'),labEnabled:app._switches().enabled('lab'),deepEnabled:app._switches().enabled('the-deep'),wastelandPaintsEnabled:app._switches().enabled('wasteland-paints')},preset=paintPresetFor(profile(),garageCar,button.dataset.paint,options);if(!preset)return;const result=app.purchasePaint(garageCar,button.dataset.paint);refreshGarage(result.ok?`${preset.name} applied to ${CARS[garageCar].name}.${result.purchased?` Purchased for ${credits(result.cost)} ${preset.currency==='scrap'?'scrap':'credits'}.`:''}`:result.reason);return;}
  if(handleDriverAction(button,{app,refreshGarage,root,garageCar,credits}))return;
  if(handleGarageUpgrade(button,{app,garageCar,refreshGarage,profile,credits}))return;
  if(handleTuneAction(button,{app,garageCar,refreshGarage,root}))return; // LAB-TUNE-VIEW
  if (button.dataset.car && !isCarUnlocked(profile(), button.dataset.car)) { openGarage(button.dataset.car); return; }
  if(button.dataset.laps){const laps=Number(button.dataset.laps);app.setLapChoice(laps);updateMenuScene();root.querySelector(`[data-laps="${laps}"]`)?.focus({preventScroll:true});return;}
  for (const key of ['car','difficulty','mode','cpuDifficulty','tyre']) if (button.dataset[key]) { choices[key] = button.dataset[key];updateMenuScene();return; }
  if(button.dataset.arsenalPurchase){const result=app.purchaseArsenalWeapon(button.dataset.arsenalPurchase);refreshGarage(result.ok?'Weapon purchased.':result.reason);return;}
  if(button.dataset.weaponUpgrade){const result=app.purchaseWeapon(button.dataset.weaponUpgrade);refreshGarage(result.ok?'Weapon upgraded.':result.reason);return;}
  if(button.dataset.crewSelect){
    const result=app.selectCrewMember(button.dataset.crewSelect);
    const message=result.ok?`${crewMember(result.id).name} selected for on-foot play.`:result.reason;
    if(armoryOpen)refreshArmory(message);else refreshGarage(message);
    return;
  }
  if(button.dataset.kitAction && app.wastelandUnlocked()){
    const id=button.dataset.kitTier||null;
    const result=button.dataset.kitAction==='buy'?app.purchaseArmorKit(armoryCar,id):
      app.equipArmorKit(armoryCar,button.dataset.kitAction==='unequip'?null:id);
    refreshArmory(result.ok?(result.cost?'Armor kit purchased and equipped.':id?'Armor kit equipped.':'Armor kit removed.'):result.reason);
    return;
  }
  if(button.closest('form')&&button.type==='submit')return;
  e.preventDefault();
  if (button.hasAttribute('data-weapon-fit')) {
    const result = app.equipCarWeapon(Number(button.dataset.weaponFitSlot || 0), button.dataset.weaponFit);
    garageMessage = result.ok ? 'Car weapon fitted.' : result.reason;
    lastScreen = null; renderState(app.duel.state); return;
  }
  // STORY-NIGHT-2-FLOW: the journal from the pause card, and Continue at dawn.
  if (button.dataset.action === 'story-journal' || button.dataset.action === 'story-journal-close') {
    const opening = button.dataset.action === 'story-journal';
    const job = app.duel.state.arena?.worldJob, chapter = chapterForJob(job);
    journalOpen = opening && !!app.duel.state.paused && chapter?.pauseJournal === true && !!chapterState(job, chapter);
    if (journalOpen) playLedgerPageTurn(app.audio);
    lastScreen = null;
    renderState(app.duel.state);
    if (!journalOpen) ui['modal-layer'].querySelector('[data-action="story-journal"]')?.focus({preventScroll: true});
    return;
  }
  if (button.dataset.action === 'night-2-continue') {
    if (app.night2Continue?.()) lastScreen = null;
    renderState(app.duel.state);
    return;
  }
  if (button.dataset.action?.startsWith('night-2-replay-')) {
    app.chooseNight2Replay(button.dataset.action.slice('night-2-replay-'.length));
    lastScreen = null;
    renderState(app.duel.state);
    return;
  }
  if (bowlScreens.handle(button)) { lastScreen = null; renderState(app.duel.state); return; }
  if (chapterById(button.dataset.action)) {
    if (app.startChapter(button.dataset.action)) { lastScreen = null; renderState(app.duel.state); }
    return;
  }
  switch (button.dataset.action) {
    case 'control-course-yard-open':
    case 'control-course-yard-close':
    case 'control-course-skip': runControlCourseAction(app, button.dataset.action); break;
    case 'control-course-setup':
      runControlCourseAction(app, button.dataset.action, {
        renderMenu: renderState, showCourses: result => controllerSetup?.showCourses(result),
      });
      return;
    case 'yard-career': openYardPanel('career'); return;
    case 'yard-territory': openYardPanel('territory'); return;
    case 'yard-armory': openYardPanel('armory'); return;
    case 'yard-crew': openYardPanel('crew'); return;
    case 'yard-scrapdome': if(app.arenaAvailable?.())openYardPanel('scrapdome'); return;
    case 'yard-the-dig': {
      if(!app.isYardHomeActive()||app._switches().enabled('the-dig')!==true)return;
      void import('./machines/dig-game.js').then(({startTheDig})=>startTheDig({app,onExit:()=>{lastScreen=null;renderState(app.duel.state);}}))
        .then(game=>{if(game)window.__theDig=game;})
        .catch(error=>{garageMessage='The machine yard could not open. Return to the yard and try again.';lastScreen=null;renderState(app.duel.state);console.warn('THE DIG failed to open:',error?.message||error);});
      return;
    }
    // FAR-REGION: the dev drive to the Far Side.
    case 'yard-far-side':
      if(!app.isYardHomeActive?.()||app._switches().enabled('far-side-open')!==true)return;
      if(app.startFarSideVisit?.()){yardPanel='home';lastScreen=null;}
      return;
    case 'yard-the-town': {
      if(!app.isYardHomeActive?.()||app._switches().enabled('wasteland-town')!==true)return;
      const onOpenError=error=>{garageMessage=error?.message||'The town could not open. Return to the yard and try again.';lastScreen=null;renderState(app.duel.state);};
      void import('./town/town-entry.js').then(({startTown})=>startTown({app,onOpenError,onExit:()=>{lastScreen=null;renderState(app.duel.state);}}))
        .catch(onOpenError);
      return;
    }
    case 'arena-start':
      if (arenaMode === 'fuel-run' && !app.fuelRunAvailable?.()) arenaMode = 'last-car-rolling';
      if (arenaMode === 'bounty-hunt' && !app.bountyHuntAvailable?.()) arenaMode = 'last-car-rolling';
      if (arenaMode === 'convoy-raid' && (!app.convoyRaidAvailable?.() || arenaVenue !== 'salt-flats')) arenaMode = 'last-car-rolling';
      if (arenaMode === 'ambush-alley' && !app.ambushAlleyAvailable?.()) {
        arenaMode = 'last-car-rolling';
        if (arenaVenue === 'pit') arenaVenue = 'scrapdome';
      }
      if (app.startArenaEvent({venueId: arenaVenue, mode: arenaMode, opponents: arenaOpponents})) {
        yardPanel = 'home'; lastScreen = null;
      }
      return;
    case 'warlord-retry-save': app.retryArenaSettlement();lastScreen=null;renderState(app.duel.state);return;
    case 'arena-rematch': if(app.restart())lastScreen=null; return;
    // TRY AGAIN on the results screen and START AGAIN on the pause screen: the app leaves the job if it is still in play, then starts it again.
    case 'world-job-retry': app.worldJobAgain?.();lastScreen=null;renderState(app.duel.state);return;
    case 'warlord-begin': if(app.beginWarlordFight())lastScreen=null; return;
    case 'arena-yard': if(app.leaveTownDrive?.()){lastScreen=null;renderState(app.duel.state);return;}
      if(app.duel.state.arena?.mode==='world-job'&&app.duel.state.status!=='arena_result'){
      const roam = app.duel.state.arena.worldJob?.definition?.id === OPEN_ROAM_ID;
      if (app.leaveWorldJob?.() && roam) app.returnToYard();
      lastScreen=null;renderState(app.duel.state);return;
    } if(app.returnToYard())lastScreen=null; return;
    // Opening a presentation screen must not mark story notes read or save a profile.
    case 'yard-ledger':
      if (app.wastelandUnlocked() && app._switches().enabled('story-choices') && openYardPanel('ledger')) {
        playLedgerPageTurn(app.audio);
      }
      return;
    case 'mission-board-clear':
      if (useYardMissionBoard(app, 'clear')) { lastScreen = null; renderState(app.duel.state); }
      return;
    case 'mission-board-take':
    case 'mission-board-return':
      garageMessage = useYardMissionBoard(app, button.dataset.action === 'mission-board-take' ? 'take' : 'return', button.dataset.note)
        ? app.missionBoardReply : 'The note could not be kept. Your pocket holds three notes. Put one back, or try saving again.';
      lastScreen = null; renderState(app.duel.state);
      return;
    case 'open-roam-return-saved':
    case 'open-roam-return-tin-town':
    case 'open-roam-return-cancel':
      return handleOpenRoamAction({choice: button.dataset.action.slice('open-roam-return-'.length)});
    case 'story-open-roam': return handleOpenRoamAction({});
    case 'story-open-flatbed': return handleOpenRoamAction({vehicle: 'flatbed'});
    case 'story-open-timber': return handleOpenRoamAction({vehicle: 'timber'});
    case 'story-open-drill': return handleOpenRoamAction({vehicle: 'drill'});
    case 'story-open-digger': return handleOpenRoamAction({vehicle: 'excavator'});
    case 'yard-cards': if(app.wastelandUnlocked() && (app._switches().enabled('warlord-cards') || app._switches().enabled('story-choices'))){useYardMissionBoard(app);openYardPanel('cards');root.querySelector('.water-road-wall [data-water-step]')?.scrollIntoView({block:'nearest'});} return;
    case 'yard-home': openYardPanel('home'); return;
    case 'yard-menu': if(app.isYardHomeActive()){yardPanel='home';app.requestNavigation('menu');lastScreen=null;renderState(app.duel.state);} return;
    case 'wasteland-visit': if(app.duel.state.status!=='menu'||!hiddenRoadHints(app.getHiddenRoadDiscovery?.()).showMenu)return;armoryOpen=coursesOpen=garageOpen=playersOpen=leaderboardOpen=false;app.visitWasteland();lastScreen=null;break;
    case 'heli-visit':
      if (app.duel.state.status !== 'menu' || !app.heliAvailable?.()) return;
      if (ui['heli-flight-mode']) {
        ui['heli-flight-mode'].showModal();
        menuNavigation?.sync();
        return;
      }
      launchHeli('assisted');
      break;
    case 'heli-launch-assisted':
    case 'heli-launch-real':
      if (!ui['heli-flight-mode']?.open) return;
      ui['heli-flight-mode'].close();
      launchHeli(button.dataset.action === 'heli-launch-real' ? 'real' : 'assisted');
      break;
    case 'heli-flight-back':
      closeHeliFlightMode();
      return;
    case 'heli-dispatch-board':
      if (app.duel.state.paused && heliUi.dispatchBoard()) {
        heliBoardOpen = true;
        renderState(app.duel.state);
      }
      return;
    case 'heli-pilot-map':
      if (app.duel.state.paused) app.setHeliMap(true);
      return;
    case 'start': armoryOpen = coursesOpen = garageOpen = playersOpen = leaderboardOpen = false; app.startCampaign(choices); break;
    case 'courses':if(app.duel.state.status!=='menu')return;coursesOpen=true;garageOpen=playersOpen=leaderboardOpen=false;courseMessage='';lastScreen=null;break;
    case 'courses-close':coursesOpen=false;lastScreen=null;break;
    case 'unlock-next':app.returnToMenu();Object.assign(choices,app.getRaceChoices());updateMenuScene();coursesOpen=true;garageOpen=playersOpen=leaderboardOpen=false;courseMessage='Unlock the next course, then select it.';lastScreen=null;break;
    case 'new-player':playersOpen=true;coursesOpen=leaderboardOpen=garageOpen=false;playerMessage=backupMessage='';lastScreen=null;renderState(app.duel.state);root.querySelector('#new-player-name')?.focus();void refreshImportBackup();return;
    case 'player-name-preset':
      if (playersOpen && menuNavigation) root.querySelector('#new-player-name').value = button.dataset.namePreset;
      return;
    case 'player-close':playersOpen=false;lastScreen=null;break;
    case 'career-export':
      if(app.duel.state.status!=='menu'||!playersOpen)return;
      void downloadCareer().then(warning=>{backupMessage=warning||'Career file downloaded. Keep it somewhere safe.';lastScreen=null;renderState(app.duel.state);})
        .catch(error=>{backupMessage='Export failed: '+error.message;lastScreen=null;renderState(app.duel.state);});return;
    case 'career-import':
      if(app.duel.state.status!=='menu'||!playersOpen)return;
      root.querySelector('#career-import-file')?.click();return;
    case 'career-restore':{
      if(app.duel.state.status!=='menu'||!playersOpen||!importBackup)return;
      const saved=importBackup;
      if(!window.confirm('Put back the career saved on '+backupDate(saved.createdAt)+', just before the last import? The career you have now is saved first, so this can be undone.'))return;
      void restoreImportBackup(saved.id,{storage:budgetStorage.storage,store:backupStore}).then(()=>window.location.reload())
        .catch(error=>{backupMessage='Restore failed: '+error.message;lastScreen=null;renderState(app.duel.state);});return;
    }
    case 'leaderboard':leaderboardOpen=true;coursesOpen=playersOpen=garageOpen=false;boardFilter.stage=choices.startStage;boardFilter.laps=choices.laps;boardFilter.driverId=getEquippedDriverId(profile());lastScreen=null;break;
    case 'leaderboard-close':leaderboardOpen=false;lastScreen=null;break;
    case 'armory': if(app.duel.state.status!=='menu')return;armoryOpen=true;armoryCar=choices.car;garageOpen=coursesOpen=playersOpen=leaderboardOpen=false;garageMessage='';lastScreen=null;break;
    case 'armory-close':if(app.isYardHomeActive())yardPanel='home';else armoryOpen=false;lastScreen=null;break;
    case 'garage': openGarage(); return;
    case 'garage-close': closeGarage(); return;
    case 'medal-sheet': root.querySelector('.garage-panel .medal-panel')?.scrollIntoView({block:'center',behavior:'smooth'}); return;
    case 'lab-open': if(app.duel.state.status!=='menu'||app.labAvailable?.()!==true)return;garageOpen=false;lastScreen=null;app.openLab();renderState(app.duel.state);return; // LAB-VIEW
    case 'unlock-car': { const result = app.unlockCar(garageCar); if(result.ok) {choices.car = garageCar;updateMenuScene();}refreshGarage(result.ok ? `${CARS[garageCar].name} is yours. Ready for every course.` : result.reason); return; }
    case 'arena':choices.startStage=COURSE.findIndex(scene=>scene.arena);choices.car='titan_monster';updateMenuScene();closeGarage();return;
    case 'garage-select': choices.car = garageCar;updateMenuScene();closeGarage(); return;
    case 'sound': app.audio.unlock(); app.audio.toggleMute(); break;
    case 'camera': if(app.duel.state.onFoot)app.cycleFootCamera();else app.cycleCamera(); break;
    case 'pause': app.togglePause(); break;
    case 'resume': app.resume(); break;
    case 'restart': app.requestNavigation('restart'); break;
    case 'menu': armoryOpen = coursesOpen = garageOpen = playersOpen = leaderboardOpen = false; app.requestNavigation('menu');if(app.duel.state.status==='menu'){Object.assign(choices,app.getRaceChoices());updateMenuScene();}break;
    case 'next': app.nextStage(); break;
    case 'ticket': app.duel.ackTicket(); break;
    case 'reload-update': buildUpdates.requestReload(); return;
    case 'retry-renderer': if(readiness.handle&&ui.view3d.dataset.vehicleAsset==='error')readiness.handle.retryVehicle();else ensureRenderer(); break;
    case 'manual': app.autopilot = false; break;
    default: return;
  }
  renderState(app.duel.state);
},{signal:domEvents.signal});
root.addEventListener('submit',event=>{
  if(event.target.id!=='new-player-form')return;event.preventDefault();const input=root.querySelector('#new-player-name'),result=app.addPlayer(input.value);
  if(result.ok){playersOpen=false;Object.assign(choices,app.getRaceChoices());garageCar=choices.car;updatePlayers();updateMenuScene();}else playerMessage=result.reason;
  lastScreen=null;renderState(app.duel.state);if(!result.ok)root.querySelector('#new-player-name')?.focus();
},{signal:domEvents.signal});
root.addEventListener('change',event=>{
  const activeArmory=armoryOpen||(yardPanel==='armory'&&app.isYardHomeActive());
  if(event.target.matches('[data-loadout-slot]')){
    if(!activeArmory)return;
    const slot=Number(event.target.dataset.loadoutSlot);
    const result=app.equipCarWeapon(slot,event.target.value);
    garageMessage=result.ok?'Car weapon slots saved.':result.reason;
    lastScreen=null;renderState(app.duel.state);
    root.querySelector(`[data-loadout-slot="${slot}"]`)?.focus({preventScroll:true});
    return;
  }
  if(event.target.matches('[data-kit-car]')){
    if(!activeArmory||!app.wastelandUnlocked())return;
    armoryCar=event.target.value;garageMessage='';lastScreen=null;renderState(app.duel.state);return;
  }
  if(event.target.id==='career-import-file'){
    const file=event.target.files?.[0];if(!file||app.duel.state.status!=='menu'||!playersOpen)return;
    void (async()=>{
      try{
        const content=await file.text(),archive=parseCareerExport(content,{allowUnheldTowns:true});
        const count=archive.entries['the-duel-players-v2']?JSON.parse(archive.entries['the-duel-players-v2']).players.length:1;
        if(!window.confirm(archive.townRecords?.length?'Replace every local player, record, setting and town with the '+count+' player career in '+file.name+'? The current save will be backed up first.':'Replace every local player, record and setting with the '+count+' player career in '+file.name+'? The file holds no town, so the town you have now stays as it is. The current save will be backed up first.'))return;
        await importBudgetCareer(content,{storage:budgetStorage.storage,store:backupStore});
        window.location.reload();
      }catch(error){backupMessage='Import failed: '+error.message;lastScreen=null;renderState(app.duel.state);root.querySelector('[data-action="career-import"]')?.focus();}
    })();
    return;
  }
  const key=event.target.dataset.boardFilter;if(!key)return;boardFilter[key]=key==='stage'?Number(event.target.value):event.target.value;lastScreen=null;renderState(app.duel.state);
},{signal:domEvents.signal});
// The date a backup was saved, in the player's own words, for the Players menu.
function backupDate(iso){
  const when=new Date(iso);
  return Number.isNaN(when.getTime())?'an earlier day':when.toLocaleString(undefined,{dateStyle:'long',timeStyle:'short'});
}
// Finds the "before import" backup the Players menu offers, each time that menu opens.
async function refreshImportBackup(){
  const found=await latestImportBackup(backupStore,budgetStorage.storage).catch(()=>null);
  if(found?.id===importBackup?.id&&found?.createdAt===importBackup?.createdAt)return;
  importBackup=found?{...found}:null;
  if(playersOpen&&app.duel.state.status==='menu'){lastScreen=null;renderState(app.duel.state);}
}
function renderState(s) {
  buildUpdates.syncState();
  const menuStrip = ui['menu-controls-strip'];
  if (s.status === 'menu' && menuStrip) {
    const markup = menuControlStrip(promptControlOptions(app));
    if (menuStrip.innerHTML !== markup) menuStrip.innerHTML = markup;
  }
  if(app._openTownScrapdomePanel&&app.isYardHomeActive?.()){
    yardPanel='scrapdome';app._openTownScrapdomePanel=false;lastScreen=null;
  }
  if (teamRoom.isOpen && (app.player.id !== teamRoomPlayerId ||
      !['menu', 'stage_result', 'complete'].includes(s.status) || !app._switches().enabled('grand-prix'))) teamRoom.close();
  const practice = app.controlCourse;
  if (coursePrompt) {
    practiceScreen = controlCourseScreen(app);
    coursePrompt.hidden = !practice || app.controlsHelpOpen;
    const message = practiceScreen?.text ?? '';
    if (coursePromptText.textContent !== message) coursePromptText.textContent = message;
    courseContinue.hidden = !practiceScreen?.skip || practiceScreen.showModal;
    ui.stage.classList.toggle('in-control-course', !!practice);
    ui.stage.classList.toggle('in-flight-practice', !!practice?.flight);
    ui.stage.classList.toggle('in-foot-practice', practice?.controlCourseId === 'foot');
  }
  const yardActive=app.isYardHomeActive?.()===true;
  // MENU-NEXT-UP: closing the Lab can change what is next, and it does not change the screen key below.
  if(nextUpOn&&s.status==='menu'&&labWasOpen!==(app.labOpen===true)){labWasOpen=app.labOpen===true;refreshNextUp();}
  if(!yardActive)yardPanel='home';
  const discovery=app.getHiddenRoadDiscovery?.(),discoveryKey=hiddenRoadMapKey(discovery)+':'+(discovery?.pacificFinishes||0);
  if(s.status==='menu'&&discoveryKey!==menuDiscoveryKey){menuDiscoveryKey=discoveryKey;updateMenuScene();lastScreen=null;}
  const helpText=app.wastelandUnlocked()?upgradedCombatHelp:legacyCombatHelp;
  if(combatHelp.textContent!==helpText)combatHelp.textContent=helpText;
  const combat=s.combat,upgradedCombat=combatHudEnabled(app.duel,s),hideWeaponHud=!!practice||yardActive||!combat||s.status==='menu'||upgradedCombat;
  if(weaponHud.hidden!==hideWeaponHud)weaponHud.hidden=hideWeaponHud;
  if(combat&&!upgradedCombat){
    const ufo=combat.cooldowns.ufo<=0&&s.status==='racing'?ufoDestination(app.duel):null;
    const ufoAction=ufo?.kind==='jump'?`JUMP +${Math.round(ufo.gainMeters)}m → ${Math.round(ufo.toS)}m`:ufo?.reason==='lap-used'?'USED THIS LAP':ufo?.reason==='charging'?'CHARGES AT GATE 1':ufo?.reason==='checkpoint'?'GATE AHEAD':ufo?'NO SAFE LANDING':'';
    for(const button of weaponButtons){
      const key=button.dataset.weapon,left=combat.cooldowns[key],blocked=key==='ufo'&&ufo?.kind==='blocked',disabled=s.status!=='racing'||s.paused||left>0||blocked;
      const label=key==='ufo'&&ufo?`${WEAPONS[key].key} ${gamepadWeaponDirections[key]} · ${ufoAction}`:`${WEAPONS[key].key} ${gamepadWeaponDirections[key]} · ${WEAPONS[key].name} L${combat.levels[key]} · ${left>0?Math.ceil(left)+'s':'READY'}`;
      const spokenLabel=`${WEAPONS[key].name}, level ${combat.levels[key]}, keyboard ${WEAPONS[key].key}, gamepad D-pad ${gamepadWeaponNames[key]}, ${ufo&&key==='ufo'?ufo.kind==='blocked'?ufoAction.toLowerCase():`jumps ${Math.round(ufo.gainMeters)} metres forward to route metre ${Math.round(ufo.toS)}; one use per lap`:left>0?Math.ceil(left)+' seconds to recharge':'ready'}`;
      if(button.disabled!==disabled)button.disabled=disabled;
      if(button.textContent!==label)button.textContent=label;
      if(button.getAttribute('aria-label')!==spokenLabel)button.setAttribute('aria-label',spokenLabel);
    }
    const status=(combat.shield>0?`INVINCIBLE · ${combat.shield.toFixed(1)}s`:`ARMORED DUEL · ${combat.hits} HITS`)+(ufo?` · UFO ${ufoAction}`:' · CPU WEAPONS ACTIVE');
    if(weaponStatus.textContent!==status)weaponStatus.textContent=status;
  }
  root.querySelector('#stage').classList.toggle('combat-mode',choices.mode==='wasteland'||s.mode==='wasteland'&&s.status!=='menu');
  text('nitro-label',s.practice?'NITRO ∞':nitroHudLabel(s));
  syncRendererReadiness(s);
  ui.overlay.dataset.credits = String(profile().credits);ui.overlay.dataset.ghostStatus=app.ghostStatus;ui.overlay.dataset.ghostRecords=String(app.ghosts.records.length);ui.overlay.dataset.routeVariant=getRouteVariantForSeed(s.status==='menu'?app.getMenuSeed():s.seed)?.id||'custom';
  ui.overlay.dataset.playerId=app.player.id;ui.overlay.dataset.playerName=app.player.name;ui.overlay.dataset.cpuDifficulty=s.cpuDifficulty||choices.cpuDifficulty;ui.overlay.dataset.lap=String(s.currentLap||s.lap||1);
  text('menu-credits', `${credits(profile().credits)} CR`);
  ui.overlay.dataset.status=s.status; ui.overlay.dataset.paused=String(!!s.paused); ui.overlay.dataset.audioState=app.audio?.context?.state||'locked'; ui.overlay.dataset.muted=String(!!app.audio?.muted);
  ui.overlay.dataset.audioSamples=app.audio.sampleStatus;ui.overlay.dataset.majorCrashes=String(s.majorCrashes);ui.overlay.dataset.catastrophic=String(s.catastrophic);
  if (arenaMode === 'fuel-run' && !app.fuelRunAvailable?.()) arenaMode = 'last-car-rolling';
  if (arenaMode === 'bounty-hunt' && !app.bountyHuntAvailable?.()) arenaMode = 'last-car-rolling';
  if (arenaMode === 'convoy-raid' && (!app.convoyRaidAvailable?.() || arenaVenue !== 'salt-flats')) arenaMode = 'last-car-rolling';
  if (!(arenaMode === 'ambush-alley' && arenaVenue === 'pit' &&
    app.ambushAlleyAvailable?.()) && !app.arenaVenueAvailable(arenaVenue)) arenaVenue = 'scrapdome';
  const showImpact = s.status === 'gameover' && s.impactTimer > 0;
  const openRoamReturn = app.openRoamReturnPrompt();
  if (s.status !== 'heli' || !s.paused) heliBoardOpen = false;
  const heliPanelOpen = !!menuNavigation && s.status === 'heli' && s.paused && !app.controlsHelpOpen &&
    (app.heliMapOpen || (heliBoardOpen && !!heliUi.dispatchBoard()));
  const failedMission = s.arena?.result?.reason === 'people-harm-failed';
  const bindingPanel = (yardActive && ['scrapdome', 'cards'].includes(yardPanel)) ||
    (s.paused && s.status === 'heli') || s.status === 'arena_result' && !failedMission;
  const promptOptions = bindingPanel && app._switches?.().enabled('controls-setup')
    ? promptControlOptions(app) : {};
  const promptKey = readPromptRevision(promptOptions);
  const townJobResult = s.status==='arena_result' ? s.arena?.worldJob : null;
  const harmRetryKey = s.arena?.result?.harmRestartIssue === true;
  const townResultKey = townJobResult?.definition?.kind==='town-job'
    ? `${townJobResult.townSaveStale ? 'stale' : townJobResult.townSaveMessage ?? ''}:${townJobResult.townRetryMessage ?? ''}`
    : '';
  const screen=`${practice?.controlCourseId ?? ''}:${practice?.stepId ?? ''}:${practice?.yardOpen ?? ''}:${practiceScreen?.preferred ?? ''}:${openRoamReturn?.id ?? ''}:${app.ghostSaveStatus}:${app.ghostSaved}:${app.grandPrixGhostSaveStatus}:${s.status}:${!!s.paused}:${showImpact}:${app.player.id}:${garageOpen}:${armoryOpen}:${playersOpen}:${leaderboardOpen}:${coursesOpen}:${yardActive}:${yardPanel}:${arenaOpponents}:${arenaMode}:${arenaVenue}:${yardActive?profile().wasteland?.scrap:''}:${garageOpen ? garageCar + ':' + profile().credits : ''}:${bowlScreens.key(s)}:${heliPanelOpen}:${promptKey}:${townResultKey}:${harmRetryKey}`;
  if (screen!==lastScreen) {
    const modalLayer = ui['modal-layer'];
    // Invalidating the markup does not mean that the player opened a different panel.
    const modalScope = `${app.player.id}:${s.status}:${!!s.paused}:${yardActive ? yardPanel : ''}:${practiceScreen?.preferred ?? ''}:${practiceScreen?.yardOpen ?? ''}`;
    const previous = modalScope === lastModalScope && !modalLayer.hidden ? captureModalView(modalLayer) : null;
    lastModalScope = modalScope;
    lastScreen=screen; const menu=s.status==='menu'; ui.stage.classList.toggle('in-menu',menu); ui.stage.classList.toggle('in-race',!menu);ui.stage.classList.toggle('yard-home-active',yardActive); ui['menu-screen'].hidden=!menu; if(menu&&nextUpOn)refreshNextUp(); ui['race-hud'].hidden=menu||yardActive; ui['menu-location'].hidden=!menu; root.querySelectorAll('.race-only').forEach(el=>{el.hidden=menu||yardActive;});
    ui['garage-open'].hidden = !menu;root.querySelector('#armory-open').hidden=!menu;
    cardArt?.dispose();cardArt=null;
    const night2Result = s.arena?.result;
    const storyJob = s.arena?.worldJob, chapter = chapterForJob(storyJob);
    const telling = chapterState(storyJob, chapter);
    if (!s.paused || !telling) journalOpen = false;
    // STORY-NIGHT-2-FLOW: no page stops play at the end of the night. The replay choice still needs the player's decision;
    // otherwise the dawn stays in view with one line of what people remember and a Continue. The journal opens from the pause card.
    const dawn = !night2Result?.night2Replay && !!night2Result?.night2Page;
    const night2Modal = night2Result?.night2Replay ? ledgerReplayMarkup(night2Result.night2Replay, escapeHTML)
      : dawn ? night2DawnMarkup({remembered: night2Result.night2Remembered, issue: night2Result.night2SaveIssue, retry: night2Result.retryNightSave, night: chapter?.night, ...(chapter?.resultCards?.showDawnPage ? {page: night2Result.night2Page} : {})}, escapeHTML)
      : journalOpen ? night2JournalMarkup(app.chapterPage(storyJob, {inNight: true}), escapeHTML) : null;
    ui.stage.classList.toggle('story-dawn-active', dawn);
    const modal=practice ? controlCourseModal(practiceScreen) : heliPanelOpen ? '' : openRoamReturn ? openRoamReturnScreen(openRoamReturn, escapeHTML) : bowlScreens.modal(s,{yardActive})??(yardActive?yardHomeScreen({profile:profile(),playerName:app.player.name,escapeHTML,panel:yardPanel,promptOptions,featureFlags:app.duel.featureFlags,water:app.storyProps?.('water'),ember:app.storyProps?.('ember'),armoryMarkup:yardPanel==='armory'?armoryScreen.yardContent():'',message:garageMessage,warlordsAvailable:app.warlordsAvailable?.()===true,arenaMarkup:app.arenaAvailable?.()?arenaYardPanel({venueId:arenaVenue,mode:arenaMode,opponents:arenaOpponents,difficulty:app.cpuDifficulty,profile:profile(),featureFlags:app.duel.featureFlags,promptOptions}):''}):menu&&armoryOpen?armoryScreen():menu&&coursesOpen?courseScreen(profile(),choices.startStage,courseMessage):menu&&playersOpen?playerScreen():menu&&leaderboardOpen?leaderboardScreen():menu && garageOpen ? garageScreen() : menu||showImpact?'':night2Modal ?? modalScreen(s));
    modalLayer.innerHTML = modal;
    if (menuNavigation && journalOpen)
      modalLayer.querySelector('.story-journal .yard-home-content')?.setAttribute('tabindex', '0');
    if (s.paused && !practice) controllerSetup?.attachPause(modalLayer.querySelector('.result-actions'));
    modalLayer.hidden = !modal;
    ui.stage.classList.toggle('has-modal', !!modal);
    ui['countdown'].hidden = s.status !== 'countdown' || !!s.paused;
    courseCardMaps.attach(ui['modal-layer']);
    const cardPictures=[...ui['modal-layer'].querySelectorAll('[data-card-view]')];
    if(cardPictures.length){
      cardArt=createWarlordCardArt({quality:app.ambientOcclusionEnabled ? 'high' : 'performance'});
      const owner=cardArt;
      for(const image of cardPictures)owner.render(JSON.parse(image.dataset.cardView)).then(data=>{
        if(owner!==cardArt || !image.isConnected || !data)return;
        image.src=data;image.dataset.cardArt='ready';image.nextElementSibling.hidden=true;
      }).catch(error=>{
        if(owner!==cardArt || !image.isConnected)return;
        image.dataset.cardArt='error';image.nextElementSibling.textContent='Picture unavailable. Reopen the wall to retry.';
        console.error(error);
      });
    }
    if(menu&&garageOpen&&app.wastelandUnlocked())
      ui['modal-layer'].querySelector('.driver-panel')?.insertAdjacentHTML(
        'afterend',crewPanel(profile(),escapeHTML,{gearEnabled:app._switches().enabled('crew-gear')===true,warlordCardsEnabled:app._switches().enabled('warlord-cards')===true && app._switches().enabled('crew-gear')===true}));
    const challengeLabel=app.duel.stageDef?.kind==='chase'?'PURSUIT':s.objective||s.mode==='timetrial'?'TARGET':'CPU',routeLabel=supportsRouteVariants(app.duel.stageDef)?` · ${(getRouteVariantForSeed(s.seed)?.label||'Custom route').toUpperCase()}`:'';text('stage-label',`${app.player.name.toUpperCase()} · ${(s.cpuDifficulty||choices.cpuDifficulty).toUpperCase()} ${challengeLabel}${routeLabel}`); text('stage-name',app.duel.stageDef?.name||'The open road'); text('stage-objective',s.opponents?.length>1?(s.objective?.kind==='checkpointRush'?'PASS THE LIT CHECKPOINTS':s.objective?.kind==='driftTrial'?'BANK THE DRIFT TARGET':s.objective?.kind==='stuntTrial'?'COMPLETE THE STUNT TARGETS':app.duel.stageDef?.kind==='chase'?'ESCAPE THE PURSUIT':`BEAT ${s.opponents.length} OPPONENTS OVER ${s.lapsTotal} LAPS`):s.rival?`BEAT YOUR RIVAL OVER ${s.lapsTotal} LAPS`:'CHASE YOUR CAR PERSONAL BEST');
    ui['pause-button'].setAttribute('aria-label',s.paused?'Resume race':'Pause race');
    const samePanel = previous && previous.panel === modalPanelIdentity(modalLayer.firstElementChild);
    if (!samePanel) modalLayer.scrollTo({top: 0, left: 0, behavior: 'instant'});
    const restored = modal && samePanel && restoreModalView(modalLayer, previous);
    if (modal && !restored) {
      const selectedYardAction = `yard-${yardPanel === 'home' ? 'career' : yardPanel}`;
      const yardDefault = yardActive ? modalLayer.querySelector(`[data-action="${selectedYardAction}"]`) : null;
      const primary = menuNavigation && ((practiceScreen?.preferred &&
        modalLayer.querySelector(`[data-action="${practiceScreen.preferred}"]`)) ||
        modalLayer.querySelector('[data-action="resume"]') ||
        modalLayer.querySelector('.result-actions .start-button:not(:disabled)') ||
        modalLayer.querySelector('[data-garage-car][aria-pressed="true"]'));
      (yardDefault || primary || modalLayer.querySelector('button:not(:disabled)'))?.focus({preventScroll: true});
    }
  }
  const muted=!!app.audio?.muted; ui['sound-toggle'].classList.toggle('muted',muted); ui['sound-toggle'].setAttribute('aria-label',muted?'Enable sound':'Mute sound'); text('sound-caption',muted?'SOUND OFF':'SOUND ON'); ui['test-driver'].hidden=!app.autopilot;
  presentJumpHeight(jumpHeightReadout,s,app,ui,text);
  if(s.status!=='menu') updateHud(s);
  else if (app._switches?.().enabled('controls-setup')) ui['controls-help'].hidden = true;
  bowlScreens.hud(s);
  combatHud.update(s);
  worldHud.update(s,app.duel,profile());
  const journeyView=hiddenRoadUiQa?.skipUpdate?lastHiddenRoadView:hiddenRoadUi.update(s,app.duel.course,yardActive);
  lastHiddenRoadView=journeyView;
  const deepView=deepUi.update(app.duel);sirenaHud.update(); // DEEP-SIRENA-VIEW
  ui.stage.classList.toggle('heli-active',!!heliUi.update());
  ui.stage.classList.toggle('lab-active',!!labUi.update()); // LAB-VIEW
  ui.stage.classList.toggle('deep-active',!!deepView);
  ui.stage.style.setProperty('--deep-hud-opacity',String(deepView?.hudOpacity??1));
  ui.stage.classList.toggle('hidden-road-active',!!journeyView?.active);
  const hudOpacity=String(journeyView?.hudOpacity??1);
  if(ui.stage.style.getPropertyValue('--hidden-road-hud-opacity')!==hudOpacity)
    ui.stage.style.setProperty('--hidden-road-hud-opacity',hudOpacity);
  menuNavigation?.sync();
}

function backFromModal() {
  const state = app.duel.state;
  const layer = ui['modal-layer'];
  // From the journal, return to the pause card and its journal button.
  if (journalOpen) {
    journalOpen = false;
    lastScreen = null;
    renderState(state);
    layer.querySelector('[data-action="story-journal"]')?.focus({preventScroll: true});
  } else if (app.chooseOpenRoamReturn('cancel') || app.chooseNight2Replay('cancel')) {
    lastScreen = null;
    renderState(state);
  } else if (app.isYardHomeActive?.()) {
    if (yardPanel !== 'home') yardPanel = 'home';
    else app.requestNavigation('menu');
    lastScreen = null;
    renderState(app.duel.state);
  } else if (armoryOpen || coursesOpen || garageOpen || playersOpen || leaderboardOpen) {
    armoryOpen = coursesOpen = garageOpen = playersOpen = leaderboardOpen = false;
    lastScreen = null;
    updateMenuCar();
    renderState(state);
  } else {
    // Only a card that can go back into the game is left by Back. A results screen keeps its choices, because Back
    // there would throw away a campaign or leave an arena (MENU-DIRECTIONS-PROOF decides each such screen).
    const back = layer.querySelector('[data-action="resume"]');
    if (!layer.hidden) back?.click();
    if (!back && !state.paused) return false;
  }
  return true;
}

function closeHeliFlightMode() {
  ui['heli-flight-mode']?.close();
  menuNavigation?.sync();
}

function activeMenu() {
  if (controllerSetup?.open) return null;
  // The Dig lies over the yard and reads its own keys. The yard's menu underneath takes none of them.
  if (app.inputContext === 'machine') return null;
  const town = app.townMenuScope?.();
  if (town) return town;
  if (practiceScreen?.showModal) return controlCourseMenuScope(practiceScreen, ui['modal-layer'], {
    back: backFromModal, closeYard: () => runControlCourseAction(app, 'control-course-yard-close'),
  });
  if (practiceScreen?.skip && !courseContinue?.hidden && !coursePrompt?.hidden)
    return controlCourseMenuScope(practiceScreen, coursePrompt, {back: () => app.togglePause()});
  if (app.driveLessonBoardOpen || app.duel.drivingLesson) return app._driveLessonUi?.menuScope() ?? null;
  const flightMode = ui['heli-flight-mode'];
  if (flightMode?.open) return {root: flightMode, back: closeHeliFlightMode};
  // In flight the map is a chart to glance at and the directions still fly the helicopter. The highlight takes them
  // only on the map opened from the pause card.
  const pilotMap = app.heliMapOpen && app.duel.state.paused && root.querySelector('.pilot-map:not([hidden])');
  if (pilotMap) return {
    root: pilotMap, preferred: '[data-pilot-place][aria-pressed="true"], [data-pilot-place][aria-current="location"]',
    back: () => app.setHeliMap(false),
  };
  const dispatchBoard = heliBoardOpen && heliUi.dispatchBoard();
  if (dispatchBoard) return {
    root: dispatchBoard, preferred: '.heli-board-jobs button:not(:disabled)',
    back: () => { heliBoardOpen = false; renderState(app.duel.state); },
  };
  if (teamRoom.isOpen) return {root: root.querySelector('.team-room-layer')};
  const story = root.querySelector('.story-layer');
  if (story) return {root: story};
  // DAY-3-SCREENS: a map beside a talk's choices leaves the menu to the talk.
  const map = app.worldMapOpen && !app.worldMapBeside && root.querySelector('.world-hud-map:not([hidden])');
  if (map) return {root: map};
  const name = root.querySelector('.world-hud-name:not([hidden])');
  if (name?.checkVisibility()) return {root: name};
  if (!ui['modal-layer'].hidden) return {root: ui['modal-layer'], key: lastScreen, back: backFromModal};
  const deep = root.querySelector('.deep-choice:not([hidden])');
  if (deep) return {root: deep, back: () => app.togglePause()};
  const hiddenRoad = lastHiddenRoadView?.active && root.querySelector('[data-hidden-road-dialog]:not([hidden])');
  if (hiddenRoad) return {root: hiddenRoad, back: () => app.togglePause()};
  if (ui.stage.classList.contains('in-story-talk')) {
    const talk = root.querySelector('.story-talk:not([hidden])');
    if (talk) return {root: talk, key: talk.dataset.turn, back: () => app.togglePause()};
  }
  if (app.duel.state.status === 'menu' && !app.labOpen) return {
    root: ui.overlay, preferred: '#start-engine', waitForPreferred: true,
  };
  return null;
}

document.addEventListener('keydown',e=>{
  if (menuNavigation) return;
  // STORY-NIGHT-2-FLOW: Esc in the journal goes back to the pause card, not on into the game.
  if (e.code === 'Escape' && !e.defaultPrevented && journalOpen) {
    e.preventDefault();
    journalOpen = false;
    lastScreen = null;
    renderState(app.duel.state);
    ui['modal-layer'].querySelector('[data-action="story-journal"]')?.focus({preventScroll: true});
    return;
  }
  if (e.code === 'Escape' && !e.defaultPrevented && app.chooseOpenRoamReturn('cancel')) {
    e.preventDefault();
    lastScreen = null;
    renderState(app.duel.state);
    return;
  }
  if (e.code === 'Escape' && !e.defaultPrevented && app.chooseNight2Replay('cancel')) {
    e.preventDefault();
    lastScreen = null;
    renderState(app.duel.state);
    return;
  }
  if (e.target?.matches?.('.story-replay-comparison') &&
      ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'Space'].includes(e.code)) {
    // Let the focused comparison scroll without the global driving bindings.
    e.stopPropagation();
    return;
  }
  if(e.code==='Escape'&&app.isYardHomeActive?.()){e.preventDefault();if(yardPanel!=='home')yardPanel='home';else app.requestNavigation('menu');lastScreen=null;renderState(app.duel.state);return;}if(e.code==='Escape'&&(armoryOpen||coursesOpen||garageOpen||playersOpen||leaderboardOpen)){e.preventDefault();armoryOpen=coursesOpen=garageOpen=playersOpen=leaderboardOpen=false;lastScreen=null;updateMenuCar();renderState(app.duel.state);return;}
  if (e.code !== 'Tab' || ui['modal-layer'].hidden) return;
  const controls = [...ui['modal-layer'].querySelectorAll('button:not(:disabled),select,input,summary,.story-replay-comparison')];
  const first = controls[0], last = controls.at(-1);
  if (!first) return;
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
},{signal:domEvents.signal});
app.onFrame=renderState;updatePlayers();updateMenuCar();updateMenuScene();renderState(app.duel.state);ensureRenderer();app.start();
  return {refreshRaceSetup};
}
