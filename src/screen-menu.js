import {keyboardControlName} from './control-text.js';
import {cacheControlWords, helpBindingName, promptControlOptions} from './controls-help.js';
import {isSummitAttack} from './summit-attack.js';
import {offeredRaceLaps, supportsLapChoice, distanceFinishingPay} from './lap-choice.js';
import {shownCars, shownCarIds, isShownCar, medalProgressLabel} from './earned-cars-ui.js';
import {hiddenRoadHints} from './hidden-road-hints.js';
import {controlsHelpPanelMarkup, hudMarkup} from './screen-hud.js';
import {CARS, COURSE, CPU_DIFFICULTY, DIFFICULTY} from './config.js';
import {LIGHTING_MOODS} from './lighting-moods.js';
import {ROUTE_VARIANTS, getRouteVariantForSeed, supportsRouteVariants} from './route-variants.js';
import {BUILD_VERSION} from './build-version.js';
import {supportsCombat} from './combat.js';
import {CPU_REWARDS, UPGRADE_TYPES, CAR_PRICES, bestKey, eventKey, completionCarProgress, getUpgradeLevels, isCarUnlocked, upgradedCar} from './progression.js';
import {getLeaderboard} from './leaderboard.js';
import {getDriverState, getEquippedDriverId, applyDriverModifiers, DRIVERS} from './drivers.js';
import {driverSkillLabel} from './driver-ui.js';
import {syncRaceChoiceButtons, qualifyingChoiceMarkup, syncQualifyingChoice, syncCoachChoice} from './race-settings-ui.js';
import {courseHasWinterSurfaces} from './race-surfaces.js';
import {COURSE_PRICES, isCourseUnlocked} from './course-access.js';
import {speedKph, formatSpeed} from './speed-format.js';
import {frontDoorMarkup, chooseNextUp, nextUpMarkup} from './menu-front-door.js';
import {medalCarsToGrant} from './medals.js';
import {createStoryUi, storyOn, storyButtonMarkup, syncStoryButton} from './story/story-ui.js';
import './story/water-ui.js'; // WATER-SCREENS: the Water Road's card joins the Story button
import './story/ember-ui.js'; // WW-SCREENS: registers the Everburn card without affecting it while switched off
import {KOGANE_SKYLINE} from './story/story-save.js';
// MENU-NEXT-UP (behind the 'menu-next-up' switch): one Next up line under the masthead and NEW tags on buttons the menu
// already has. Both are worked out from the profile each time the menu is drawn; nothing here is saved.
// The line is hidden when Next up has only its plain "pick a course" sentence to offer.
export function menuNextUpInner(facts) {
  const next = chooseNextUp(facts);
  return next.kind === 'none' ? '' : nextUpMarkup(next);
}
const menuNextUpSection = facts => { const inner = menuNextUpInner(facts); return `<section id="menu-next-up" class="menu-next-up" aria-label="Next up"${inner ? '' : ' hidden'}>${inner}</section>`; };

// A car the player has earned (medals, or every other car fully upgraded) that is not in the garage yet.
function earnedCarWaiting(profile, earnedCars) {
  if (earnedCars === true && medalCarsToGrant(profile).length) return true;
  return Object.keys(CARS).some(id => CARS[id].unlockRequirement === 'max-all-other-cars' && !isCarUnlocked(profile, id) && completionCarProgress(profile, id).eligible);
}
// A course the player bought that has no finished race yet. The free starter course never counts.
function ownedCourseWithoutFinish(profile) {
  const history = Array.isArray(profile?.history) ? profile.history : [], bests = Object.keys(profile?.personalBests ?? {});
  return COURSE.some(course => !course.practice && COURSE_PRICES[course.id] > 0 && isCourseUnlocked(profile, course)
    && !history.some(row => row?.eventId === course.id && row.completed === true) && !bests.some(key => key.startsWith(`${course.id}|`)));
}
// facts are the front door's facts (src/menu-front-door.js frontDoorFacts): an open Lab lesson not yet passed, a story step waiting.
export function menuNewMarks({profile, facts = {}, earnedCars = false} = {}) {
  return {lab: !!facts.labLesson, story: !!facts.story, garage: earnedCarWaiting(profile, earnedCars), courses: ownedCourseWithoutFinish(profile)};
}
// LAB-OPEN-DOOR: the Lab has its own button on this menu, so its tag sits there, not on HELIPAD.
const NEW_MARK_BUTTONS = Object.freeze({lab: '#lab-visit', story: '#story-visit', garage: '#garage-open', courses: '.course-store-button'});
export function syncNewMarks(root, marks) {
  for (const [key, selector] of Object.entries(NEW_MARK_BUTTONS)) {
    const button = root.querySelector(selector);
    if (!button) continue;
    const tag = button.querySelector('.menu-new');
    if (marks[key] === true && !tag) button.insertAdjacentHTML('beforeend', '<i class="menu-new">NEW</i>');
    else if (marks[key] !== true && tag) tag.remove();
  }
}
// LAB-OPEN-DOOR: the LAB button is shown whenever the Lab is available, and hidden otherwise.
export function syncLabButton(button, available) {
  if (button) button.hidden = available !== true;
}
// frontDoor is null with the 'menu-front-door' switch off: the markup is then exactly today's.
const keyboardCarName = action => keyboardControlName('car', action).slice(0, action === 'pause' ? 3 : undefined).toUpperCase();
export const menuControlStrip = cacheControlWords(options => {
  const name = (...actions) => helpBindingName('car', actions, options);
  const keyboard = !options.device;
  const drive = keyboard ? 'ARROWS' : name('steerLeft', 'steerRight', 'throttle', 'brake');
  const shortcut = (label, words) => label ? `<span><kbd>${label}</kbd> ${words}</span>` : '';
  return (keyboard
    ? `<span title="Hold S / Down / LT at rest to reverse. W / Up / RT brakes reverse and returns to first gear."><kbd>${drive}</kbd> DRIVE / REVERSE</span>`
    : shortcut(drive, 'DRIVE / REVERSE')) +
    shortcut(keyboard ? keyboardCarName('boost') : name('boost'), 'BOOST') +
    shortcut(keyboard ? keyboardCarName('camera-cycle') : name('camera-cycle'), 'CHANGE CAMERA') +
    shortcut(keyboard ? 'Q / E' : name('shift-down', 'shift-up'), 'MANUAL SHIFT') +
    shortcut(keyboard ? keyboardCarName('pause') : name('pause'), 'PAUSE');
});

export function screenMarkup({choices, arrow, sound, escapeHTML, earnedCars = false, frontDoor = null, nextUp = null, controlsSetup = false, promptOptions = {}}) {
  const listed = shownCars(earnedCars);
  const fd = frontDoor !== null;
return `<div id="stage" class="in-menu"><div id="view3d" aria-label="Three-dimensional driving scene"></div><div class="film-grain"></div><div id="overlay">
  <header class="masthead">${fd?'':'<a class="wordmark" href="#" data-action="menu" aria-label="The Duel main menu"><span class="brand-slashes">///</span> THE DUEL <span class="edition">REDLINE</span></a>'}<div class="utility-controls"><span id="menu-location" class="location-label"><i></i> MOJAVE COUNTY, USA</span><button id="garage-open" class="garage-wallet" data-action="garage"><span>GARAGE</span><b id="menu-credits">0 CR</b></button><button id="armory-open" class="garage-wallet" data-action="armory">ARMORY</button><button id="sound-toggle" class="icon-button" data-action="sound" aria-label="Mute sound" title="${controlsSetup ? 'Sound' : 'Sound · M'}">${sound}<span id="sound-caption">SOUND ON</span></button><button id="camera-toggle" class="icon-button race-only" data-action="camera" aria-label="Change camera" title="${controlsSetup ? 'Change camera' : 'Cycle cameras · C front / B back / V right / X left / D reset'}" hidden><svg viewBox="0 0 24 24" fill="none"><path d="m8 6 2-3h4l2 3h5v14H3V6h5Z"/><circle cx="12" cy="12" r="4"/></svg></button><button id="pause-button" class="icon-button race-only" data-action="pause" aria-label="Pause race" title="${controlsSetup ? 'Pause race' : 'Pause · Esc'}" hidden><svg viewBox="0 0 24 24" fill="none"><path d="M8 5v14M16 5v14"/></svg></button></div></header>
  <main id="menu-screen" class="menu-screen${fd?' front-door-on':''}">
    <div class="menu-intro"><p class="eyebrow"><i></i> YOUR GARAGE. YOUR NAME. YOUR RACE.</p><h1>THE<span>DUEL</span><em>REDLINE</em></h1><p class="menu-description">Two laps. New horizons.<br>Build your way to the arena.</p></div>
    ${fd?frontDoorMarkup({facts:frontDoor.facts,arrow})+'<div id="race-options" class="front-door-options" hidden>':''}<section class="race-setup" aria-label="Race setup"><div class="player-controls"><label class="field-label" for="player-select">PLAYER</label><select id="player-select" aria-label="Choose local player"></select><button data-action="new-player" class="small-action">+ NEW</button><button data-action="leaderboard" class="small-action">SCORES ↗</button></div><div class="setup-line scene-line"><label class="field-label" for="scene-select">CIRCUIT</label><select id="scene-select" aria-label="Choose a scene">${COURSE.map((scene,index)=>scene.bowl?'':`<option value="${index}">${scene.name}</option>`).join('')}</select></div><div id="route-choice" class="setup-line route-choice"><span id="route-choice-label" class="field-label">ROUTE</span><div class="segmented" role="group" aria-label="Course route">${ROUTE_VARIANTS.map(route=>`<button class="choice" data-route-variant="${route.id}" aria-pressed="false">${route.label.toUpperCase()}</button>`).join('')}</div></div><div id="tyre-choice" class="setup-line tyre-choice" hidden><span class="field-label">TYRES</span><div class="segmented" role="group" aria-label="Tyres"><button class="choice on" data-tyre="summer" aria-pressed="true">SUMMER</button><button class="choice" data-tyre="winter" aria-pressed="false">WINTER</button></div></div><div class="setup-line"><span class="field-label">THE CHALLENGE</span><div class="segmented" role="group" aria-label="Race mode"><button class="choice on" data-mode="duel" aria-pressed="true">RIVAL DUEL</button><button class="choice" data-mode="wasteland" aria-pressed="false">MAD MAX DUEL</button><button class="choice" data-mode="timetrial" aria-pressed="false">TIME TRIAL</button><button class="choice" data-mode="grandprix" aria-pressed="false" hidden>GRAND PRIX</button></div></div><div class="setup-line"><span id="cpu-target-label" class="field-label">CPU RIVAL</span><div class="segmented" role="group" aria-label="CPU difficulty">${Object.entries(CPU_DIFFICULTY).map(([key,item])=>`<button class="choice ${choices.cpuDifficulty===key?'on':''}" data-cpu-difficulty="${key}" aria-pressed="${choices.cpuDifficulty===key}">${item.name.toUpperCase()}</button>`).join('')}</div></div><div class="setup-line"><span class="field-label">TRANSMISSION</span><div class="segmented" role="group" aria-label="Difficulty">${Object.entries(DIFFICULTY).map(([key,d]) => `<button class="choice ${choices.difficulty === key ? 'on' : ''}" data-difficulty="${key}" aria-pressed="${choices.difficulty === key}">${d.autoShift ? 'ARCADE / AUTO' : 'PRO / MANUAL'}</button>`).join('')}</div></div><div id="lap-choice" class="setup-line" hidden><span class="field-label">LAPS</span><div class="segmented" role="group" aria-label="Race laps"></div></div>${qualifyingChoiceMarkup()}<p class="entry-reward" id="entry-reward"></p><p id="event-brief" class="event-brief" hidden></p><label id="ghost-control" class="ghost-control" hidden><input id="ghost-toggle" type="checkbox"><span>BEST GHOST <b id="ghost-record-label"></b></span></label><p id="ghost-hint" class="ghost-hint" hidden>Finish a Time Trial personal best to record your ghost.</p><button id="start-engine" disabled class="start-button" data-action="start"><span>START ENGINE</span>${arrow}</button><button id="wasteland-visit" type="button" class="secondary-button wasteland-entry" data-action="wasteland-visit" hidden>WASTELAND <span>→</span></button><button id="driving-instructor" type="button" class="secondary-button" data-drive-open hidden>INSTRUCTOR <span>→</span></button><button id="lab-visit" type="button" class="secondary-button lab-entry" data-action="lab-open" hidden>LAB <span>→</span></button><button id="heli-visit" type="button" class="secondary-button heli-entry" data-action="heli-visit" hidden>HELIPAD <span>→</span></button><button id="show-night-visit" type="button" class="secondary-button show-night-entry" data-action="show-night-open" data-from="menu" hidden>SHOW NIGHT <span>→</span></button><p class="start-note">2 LAPS <span>·</span> ${listed.filter(([,car])=>car.price>0||car.unlockRequirement).length} EARNABLE CARS <span>·</span> LOCAL PLAYER PROGRESS</p></section>
    <section class="garage" aria-label="Choose your car"><div class="garage-heading"><span class="field-label">${fd?'YOUR CAR':'CHOOSE YOUR WEAPON'}</span><label class="graphics-control"><span>GRAPHICS</span><select id="graphics-quality" aria-label="Graphics quality"><option value="high">High</option><option value="performance">Performance</option></select></label><span id="garage-count">01 / ${String(listed.length).padStart(2,'0')}</span></div><label class="car-picker"><span class="visually-hidden">Choose your car</span><select id="car-select" aria-label="Choose your car">${listed.map(([key,c])=>`<option value="${key}">${c.name}</option>`).join('')}</select><span class="car-picker-arrow" aria-hidden="true">⌄</span></label><div class="car-specs"><div><b id="car-speed"></b><span>TOP SPEED / km/h</span></div><div><b id="car-gears"></b><span>GEARS</span></div><div><b id="car-character"></b><span>DRIVING CHARACTER</span></div></div><label class="lighting-control"><span>LIGHTING</span><select id="lighting-mood" aria-label="Outdoor lighting">${Object.entries(LIGHTING_MOODS).map(([id,mood])=>`<option value="${id}">${mood.label}</option>`).join('')}<option value="night" disabled hidden>Night event</option></select></label><div class="course-preview" aria-label="Selected course preview"><canvas id="menu-course-map" width="320" height="200" role="img" aria-label="Selected course outline"></canvas><div class="course-preview-details"><div class="course-preview-top"><span id="menu-route-label">ROUTE A</span><span id="scene-length"></span></div><b id="scene-name">${COURSE[0].name}</b><div id="menu-biome-legend" class="menu-biome-legend"></div><div class="course-preview-bottom"><span id="menu-shortcuts"></span><span id="menu-elevation" class="menu-elevation"><canvas id="menu-elevation-profile" width="180" height="28" aria-hidden="true"></canvas><span id="menu-relief"></span></span></div></div></div><button class="garage-tune" data-action="garage">TUNE YOUR CAR <span>→</span></button></section>${fd?'</div>':''}${nextUp&&!fd?menuNextUpSection(nextUp.facts):''}
    <aside id="build-update" class="build-update" aria-label="Game update" hidden><div><p id="build-update-message" role="status" aria-live="polite" aria-atomic="true"></p><span id="build-update-help">Reload at the menu. Your saved progress and settings stay here.</span></div><button type="button" data-action="reload-update" aria-describedby="build-update-help">RELOAD</button></aside>
    ${fd?'<footer class="menu-footer front-door-credits"><a class="build-label audio-credits" href="/assets/audio/credits.html" target="_blank" rel="noopener">ASSET CREDITS ↗</a></footer>':`<footer class="menu-footer"><span class="footer-label">BUILT FOR THE DRIVE</span><div class="controls-strip" id="menu-controls-strip">${menuControlStrip(promptOptions)}</div><div class="build-meta"><span id="build-version" class="build-version" title="Build ${escapeHTML(BUILD_VERSION.id)}">BUILD ${escapeHTML(BUILD_VERSION.label)}</span><a class="build-label audio-credits" href="/assets/audio/credits.html" target="_blank" rel="noopener">ASSET CREDITS ↗</a></div></footer>`}
  </main>
  ${hudMarkup({controlsSetup})}
  ${controlsSetup ? controlsHelpPanelMarkup() : ''}
  <div id="modal-layer" class="modal-layer" hidden></div><div id="renderer-error" class="renderer-error" role="alert" hidden><strong>The road couldn't load.</strong><span>Enable browser graphics acceleration, then try again.</span><button class="text-button" data-action="retry-renderer">RETRY GRAPHICS ↗</button></div><div id="renderer-loading" class="renderer-loading"><span></span> FINDING THE OPEN ROAD</div><button id="test-driver" class="test-driver" data-action="manual" hidden>TEST DRIVER ACTIVE · TAKE CONTROL</button>
</div></div>`;

}

export function createMenuScreen(ctx) {
  const {app, choices, profile, credits, escapeHTML, text, ui, root, coursePreview, time} = ctx;
  const refreshEntryReward=ctx.onEntryReward||updateEntryReward;
  // STORY-KOGANE-SCREENS: the Story button (and its red dot) and the Story card, only with the switch on. The button also
  // answers any [data-story-open] control, such as the front door's Next up card and the garage panel.
  let storyButton=null,storyUi=null;
  if(storyOn(app)&&root?.querySelector){
    const anchor=['#heli-visit','#driving-instructor','#start-engine'].map(id=>root.querySelector(id)).find(Boolean);
    anchor?.insertAdjacentHTML('afterend',storyButtonMarkup());
    storyButton=root.querySelector('#story-visit');
    if(storyButton)ui['story-visit']=storyButton;
    const press=id=>()=>root.querySelector(id)?.click();
    // "Race Daichi" changes the app's setup (road, mode, level): the menu shows it, and the first look at that road is not a change of road by the player.
    const showStoryRace=()=>{previousSetupCourse=COURSE[app.getRaceChoices().startStage]?.id;ctx.onRaceSetup?.();};
    storyUi=createStoryUi({host:root.querySelector('#stage')??root,app,onChange:()=>{syncStory();refreshNextUp();},onRaceSetup:showStoryRace,
      actions:{lesson:press('[data-drive-open]'),supplies:press('[data-action="heli-visit"]'),
        // The Water Road's chapters: a race fills the setup here; Scrapdome games and fights go to the yard; a road not owned opens Your Courses.
        ember:()=>press('[data-action="wasteland-visit"]')(),
        water:id=>{
          const step=app.storyProps?.('water')?.steps?.find(item=>item.id===id);
          if(step?.action?.type==='yard'){press('[data-action="wasteland-visit"]')();return;}
          const out=app.waterStep?.(id);
          if(out?.setup==='race')showStoryRace();
          else if(out?.courses)press('[data-action="courses"]')();
        }}});
    root.addEventListener('click',event=>{if(event.target.closest?.('[data-story-open]'))storyUi.open();});
  }
  function syncStory(){syncStoryButton(storyButton,storyOn(app)?storyUi?.view():null);}
  // MENU-NEXT-UP: ctx.nextUpFacts is given only with the switch on and the front door off. The line and the NEW tags are
  // redrawn only when they changed, so a focused button keeps its focus.
  function refreshNextUp(){
    if(!ctx.nextUpFacts||!ui['menu-next-up'])return;
    const facts=ctx.nextUpFacts(),inner=menuNextUpInner(facts),host=ui['menu-next-up'];
    if(host.innerHTML!==inner)host.innerHTML=inner;
    if(host.hidden!==(inner===''))host.hidden=inner==='';
    syncNewMarks(root,menuNewMarks({profile:profile(),facts,earnedCars:app._switches?.().enabled('earned-cars')===true}));
  }
  let previousSetupCourse;
function updateMenuCar() {
  const earnedOn = app._switches?.().enabled('earned-cars') === true;
  // LAB-FAN-VIEW: only this player's owned fan car enters the player list.
  const fanOn = app._switches?.().enabled('lab')===true && isCarUnlocked(profile(),'mcmurtry_speirling');
  const fanOption = [...ui['car-select'].options].find(option=>option.value==='mcmurtry_speirling');
  if(fanOn && !fanOption) {
    const option = root.ownerDocument.createElement('option'); option.value='mcmurtry_speirling'; option.textContent=CARS.mcmurtry_speirling.name; ui['car-select'].append(option);
  } else if(!fanOn) fanOption?.remove?.();
  const sirenaOn = app._switches?.().enabled('lab')===true && app._switches?.().enabled('the-deep')===true && isCarUnlocked(profile(),'falcone_sirena');
  const vascaOn = app._switches?.().enabled('deep-vasca')===true && isCarUnlocked(profile(),'falcone_vasca');
  const vascaOption = [...ui['car-select'].options].find(option=>option.value==='falcone_vasca');
  if(vascaOn && !vascaOption) { const option=root.ownerDocument.createElement('option'); option.value='falcone_vasca'; option.textContent=CARS.falcone_vasca.name; ui['car-select'].append(option); }
  else if(!vascaOn) vascaOption?.remove?.();
  const sirenaOption = [...ui['car-select'].options].find(option=>option.value==='falcone_sirena');
  if(sirenaOn && !sirenaOption) {
    const option = root.ownerDocument.createElement('option'); option.value='falcone_sirena'; option.textContent=CARS.falcone_sirena.name; ui['car-select'].append(option);
  } else if(!sirenaOn) sirenaOption?.remove?.();
  // STORY-KOGANE-SCREENS: the Nissan Skyline is a prize, not a shop car. It joins the picker only once the player owns it.
  const skylineOn = Object.hasOwn(CARS,KOGANE_SKYLINE) && isCarUnlocked(profile(),KOGANE_SKYLINE);
  const skylineOption = [...ui['car-select'].options].find(option=>option.value===KOGANE_SKYLINE);
  if(skylineOn && !skylineOption) {
    const option = root.ownerDocument.createElement('option'); option.value=KOGANE_SKYLINE; option.textContent=CARS[KOGANE_SKYLINE].name; ui['car-select'].append(option);
  } else if(!skylineOn) skylineOption?.remove?.();
  const workshopCars = Object.keys(CARS).filter(id => CARS[id].workshop);
  const ownedWorkshopCars = workshopCars.filter(id => app._switches?.().enabled('wasteland-cars') === true && isCarUnlocked(profile(), id));
  for (const id of workshopCars) {
    const option = [...ui['car-select'].options].find(item => item.value === id);
    if (ownedWorkshopCars.includes(id) && !option) {
      const item = root.ownerDocument.createElement('option'); item.value = id; item.textContent = CARS[id].name; ui['car-select'].append(item);
    } else if (!ownedWorkshopCars.includes(id)) option?.remove?.();
  }
  // A car hidden by the earned-cars switch is never the menu car or the rival's car.
  if (!isCarUnlocked(profile(), choices.car) || !(isShownCar(choices.car, earnedOn) || ownedWorkshopCars.includes(choices.car) || skylineOn && choices.car===KOGANE_SKYLINE || sirenaOn && choices.car==='falcone_sirena' || vascaOn && choices.car==='falcone_vasca' || fanOn && choices.car==='mcmurtry_speirling')) choices.car = 'falcone_f42';
  // The Skyline is the story's prize: a rival car in the player's own setup only once they own it (Daichi is set by the story itself, not here).
  const rivalSkyline = ui['rival-car'] && [...(ui['rival-car'].options ?? [])].find(option => option.value === KOGANE_SKYLINE);
  if (skylineOn && ui['rival-car']?.append && !rivalSkyline) {
    const option = root.ownerDocument.createElement('option'); option.value = KOGANE_SKYLINE; option.textContent = CARS[KOGANE_SKYLINE].name; ui['rival-car'].append(option);
  } else if (!skylineOn) rivalSkyline?.remove?.();
  if (choices.rival?.car && choices.rival.car !== 'match' && !(isShownCar(choices.rival.car, earnedOn) || skylineOn && choices.rival.car === KOGANE_SKYLINE)) choices.rival = {...choices.rival, car: 'match'};
  const car = applyDriverModifiers(upgradedCar(CARS[choices.car], getUpgradeLevels(profile(), choices.car)),getEquippedDriverId(profile()),choices.car);
  app.duel.state.car = choices.car; app.menuCar = choices.car;
  text('car-speed', speedKph(car.topSpeed)); text('car-gears', String(car.gears.length).padStart(2,'0'));
  text('car-character', car.grip >= .9 ? 'PLANTED' : 'UNTAMED');
  const carIds = [...shownCarIds(earnedOn), ...(skylineOn?[KOGANE_SKYLINE]:[]), ...(sirenaOn?['falcone_sirena']:[]), ...(vascaOn?['falcone_vasca']:[]), ...(fanOn?['mcmurtry_speirling']:[]), ...ownedWorkshopCars];
  text('garage-count', `${String(carIds.indexOf(choices.car)+1).padStart(2,'0')} / ${String(carIds.length).padStart(2,'0')}`);
  text('menu-credits', `${credits(profile().credits)} CR`);
  for(const option of ui['car-select'].options){const key=option.value,progress=completionCarProgress(profile(),key),locked=medalProgressLabel(profile(),key)??(progress.total?`MAX OTHER CARS ${progress.maxed}/${progress.total}`:`${credits(CAR_PRICES[key])} CR`);option.textContent=isCarUnlocked(profile(),key)?CARS[key].name:`${CARS[key].name} · LOCKED · ${locked}`;}
  ui['car-select'].value=choices.car;
  const drivers=getDriverState(profile());
  ui['driver-select'].innerHTML=Object.values(DRIVERS).map(driver=>`<option value="${driver.id}" ${drivers.unlocked.includes(driver.id)?'':'disabled'}>${escapeHTML(driver.name)}${drivers.unlocked.includes(driver.id)?'':driver.unlockCar?' · LOCKED · UNLOCK KOENIGSEGG':` · LOCKED · ${credits(driver.price)} CR`}</option>`).join('');
  ui['driver-select'].value=drivers.selected;text('driver-skill-note',driverSkillLabel(drivers.selected,choices.car));
  refreshEntryReward();
  ctx.onFrontDoor?.();
  refreshNextUp();
}
function updateEntryReward(){
  const tyreSlipRules=COURSE[choices.startStage]?.kind==='drift'&&choices.difficulty==='pro'&&app._switches?.().enabled('tyre-slip')===true;
  const engineCurve=COURSE[choices.startStage]?.arena!==true&&app._switches?.().enabled('engine-curve')===true;
  const driverId=getEquippedDriverId(profile()),base=CPU_REWARDS[choices.cpuDifficulty],best=profile().personalBests[bestKey({stageIndex:choices.startStage,seed:app.getMenuSeed(choices.startStage),laps:choices.laps??COURSE[choices.startStage]?.laps??2,...choices,driverId,...(tyreSlipRules?{tyreSlipRules:true}:{}),...(engineCurve?{engineCurve:true}:{})})];
  const scoreBest=COURSE[choices.startStage].kind==='drift'?getLeaderboard(app.leaderboard,{event:eventKey({stageIndex:choices.startStage,seed:app.getMenuSeed(),laps:2}),car:choices.car,playerId:app.player.id,driverId,tyreSlipRules})[0]?.driftScore:null;
  const finishingPay=distanceFinishingPay(base,COURSE[choices.startStage],choices.laps??COURSE[choices.startStage].laps,choices.mode,app._switches?.().enabled('lap-choice')===true);
  const manual=choices.difficulty==='pro',settings=`${choices.cpuDifficulty.toUpperCase()} / ${manual?'MANUAL':'AUTO'}`;
  text('entry-reward',`WIN ${credits(finishingPay*(manual?2:1))} CR · ${choices.mode==='duel'&&choices.cpuDifficulty==='easy'?'LOSS 0 CR':`LOSS \u2212${credits(base/2)} CR`}${manual?' · 2× POINTS & RACE CREDITS':''} · ${best?`CAR BEST ${time(best)} (${settings}) · BEAT IT +${credits(base*.2*(manual?2:1))} CR`:`${settings}: FIRST FINISH SETS YOUR CAR BEST`}${scoreBest!=null?` · SCORE BEST ${credits(scoreBest)}`:''}`);
  ui['entry-reward'].title='Car bests compare the same car, circuit, route, race mode, CPU level, transmission and active driver skills. Each improved stage best pays once. Clean wins and police escapes earn extra credits. Manual doubles race earnings. On Easy, a Duel loss does not cost credits. On Medium and Hard, the loss charge is half the base reward.';
  const stage=COURSE[choices.startStage],stunt=stage?.stuntTrial,drift=stage?.driftTrial,rush=stage?.checkpointRush;
  if(stage.practice)text('entry-reward','FREE PRACTICE · NO CREDITS, RECORDS OR FINISH LINE');
  const recommendation=stage.arena&&(CARS[choices.car]?.mass||1400)<3500?'Titan recommended: lighter cars cannot crush wrecks.':stage.requiredCar?`${CARS[stage.requiredCar].name} recommended. Any unlocked car can enter.`:'';
  const options = stage.practice ? promptControlOptions(app) : {};
  const boost = options.device ? helpBindingName('car', ['boost'], {...options, form:'prose'}) : keyboardCarName('boost');
  const objective=stage.practice?`Unlimited nitro everywhere: ${boost ? 'hold ' + boost : 'use boost'}, even off-road or in the air. Turn right from the starting area for the 4 km drag strip. Orange markings show the 600 m braking area. No timer or race rewards.`:rush?`Pass all ${rush.gatesPerLap*(stage.laps||2)} gates in order over 2 laps. Start with ${rush.initialTimeSec[choices.cpuDifficulty]} seconds; each gate adds ${rush.extensionSec[choices.cpuDifficulty]}. Missing a gate cannot set a record.`:drift?`Bank ${credits(drift.targets[choices.cpuDifficulty])} drift points in 2 laps / ${drift.timeLimitSec[choices.cpuDifficulty]} seconds. Slide above ${formatSpeed(45)}. Straighten to bank; impacts and dirt lose your live chain.`:stunt?`Land ${stunt.jumps} jumps, crush ${stunt.crushes} cars, and finish both laps within ${stunt.timeLimitSec[choices.cpuDifficulty]} seconds.`:stage.arena?'Finish both laps. Land jumps and crush wrecks for bonus points.':stage.kind==='chase'?`Finish both laps within ${stage.chaseTimeLimit[choices.cpuDifficulty]} seconds and evade pursuit.`:'';
  text('cpu-target-label',stage.kind==='chase'?'PURSUIT LEVEL':rush?'GATE TIMER':drift?'DRIFT TARGET':stunt||choices.mode==='timetrial'?'TIME TARGET':'CPU RIVAL');
  ui['event-brief'].hidden=!objective&&!recommendation;text('event-brief',[objective,recommendation].filter(Boolean).join(' '));
  const intelGhost=app._switches().enabled('grand-prix')===true;
  const ghostChoice=intelGhost?(app.getGhostChoice?.(choices)??'my-best'):(app.ghostEnabled?'my-best':'off');
  const personalGhost=app.getGhostRecord(choices),teamGhost=intelGhost?app.getTeamGhostRecord?.(choices):null;
  const record=ghostChoice==='team'?teamGhost:personalGhost;
  ui['ghost-control'].hidden=intelGhost?(choices.mode!=='timetrial'||(!personalGhost&&!teamGhost)):!record;
  ui['ghost-hint'].hidden=choices.mode!=='timetrial'||!!record;
  ui['ghost-toggle'].checked=ghostChoice!=='off';
  if(intelGhost)ui['ghost-toggle'].setAttribute('aria-label','Ghost: '+(ghostChoice==='team'?'Team':ghostChoice==='off'?'Off':'My best')+'. Change ghost source.');
  if(intelGhost)text('ghost-record-label',ghostChoice==='off'?'OFF':ghostChoice==='team'?'TEAM':'MY BEST · NO RECORDING YET');
  if(stage.practice){ui['ghost-control'].hidden=true;ui['ghost-hint'].hidden=true;}
  if(record){const build=Object.values(record.upgrades).reduce((sum,n)=>sum+n,0);text('ghost-record-label',!intelGhost?`${time(record.timeSec)} · RECORD BUILD ${build}/21`:ghostChoice==='off'?'OFF':ghostChoice==='team'?`TEAM · ${time(record.timeSec)}`:`MY BEST · ${time(record.timeSec)} · RECORD BUILD ${build}/21`);ui['ghost-control'].title=Object.entries(record.upgrades).map(([key,level])=>`${UPGRADE_TYPES[key]?.name||key}: ${level}`).join(' · ');}
  if(isSummitAttack(stage)){
    const targets=stage.attackTimes;
    text('entry-reward','SOLO TIME TRIAL · ONE RUN · NO PAY'+(targets?` · GOLD ${time(targets.gold)} · SILVER ${time(targets.silver)} · BRONZE ${time(targets.bronze)}`:''));
    ui['entry-reward'].title='Every legal finish records its time. Medals award no credits or bonuses. Your ghost uses the matching car and settings.';
    text('cpu-target-label','MEDAL TARGETS');
    ui['event-brief'].hidden=false;
    text('event-brief','One climb against the clock and your ghost. The avalanche follows the recorded start seed; the yeti may appear. No rivals, traffic or combat.');
  }
}
function updatePlayers(){
  ui['player-select'].innerHTML=app.players.players.map(player=>`<option value="${escapeHTML(player.id)}">${escapeHTML(player.name)}</option>`).join('');ui['player-select'].value=app.player.id;
}
function updateMenuScene() {
  const savedChoices=app.setRaceSettings(choices)||app.getRaceChoices();delete choices.rival;delete choices.tyre;delete choices.laps;Object.assign(choices,savedChoices);
  const stage = COURSE[choices.startStage] || COURSE[0];
  const attack=isSummitAttack(stage);
  if(attack)choices.mode='timetrial';
  if(stage.id!==previousSetupCourse&&stage.defaultMode==='grandprix'&&app.grandPrixAvailable?.(stage)){
    choices.mode='grandprix';app.setRaceSettings(choices);
  }
  previousSetupCourse=stage.id;
  ui['rival-customization'].hidden=!stage.hasRival||!!stage.practice||choices.mode==='timetrial';
  ui['rival-car'].value=choices.rival?.car||'match';ui['rival-driver'].value=choices.rival?.driverId||'club';
  const rivalCar=choices.rival?.car&&choices.rival.car!=='match'?choices.rival.car:choices.car;
  ui['rival-upgrades'].value=CARS[rivalCar].factoryMaxed?'3':String(choices.rival?.upgradeLevel||0);
  ui['rival-upgrades'].disabled=!!CARS[rivalCar].factoryMaxed;
  text('rival-skill-note',driverSkillLabel(choices.rival?.driverId||'club',rivalCar)+(CARS[rivalCar].factoryMaxed?' This car always comes maxed.':''));
  if(stage.practice||['chase','drift','checkpoint'].includes(stage.kind)||stage.stuntTrial)choices.mode='duel';
  // The Grand Prix choice appears only where the switch is on and the circuit has one.
  const grandPrix=app.grandPrixAvailable?.(stage)===true;
  for(const button of root.querySelectorAll('[data-mode="grandprix"]')){button.hidden=!grandPrix;button.textContent=stage.closed===false?'RACE':'GRAND PRIX';}
  if(choices.mode==='grandprix'&&!grandPrix)choices.mode='duel';
  for(const button of root.querySelectorAll('[data-mode]')){button.disabled=attack?button.dataset.mode!=='timetrial':(stage.practice||['chase','drift','checkpoint'].includes(stage.kind)||!!stage.stuntTrial)&&button.dataset.mode==='timetrial'||button.dataset.mode==='wasteland'&&!supportsCombat(stage);button.classList.toggle('on',button.dataset.mode===choices.mode);button.setAttribute('aria-pressed',String(button.dataset.mode===choices.mode));if(button.dataset.mode==='duel')button.textContent=stage.practice?'FREE PRACTICE':stage.checkpointRush?'CHECKPOINT RUSH':stage.driftTrial?'DRIFT TRIAL':stage.stuntTrial?'STUNT TRIAL':stage.kind==='chase'?'ESCAPE THE PURSUIT':'RIVAL DUEL';}
  for(const button of root.querySelectorAll('[data-cpu-difficulty]'))button.disabled=!!stage.practice||attack;
  // Tyres matter only on a circuit with snow or ice.
  ui['tyre-choice'].hidden=!courseHasWinterSurfaces(stage);
  syncRaceChoiceButtons(root,choices);
  syncQualifyingChoice(root,choices,stage);
  syncCoachChoice(root,app,choices,stage);
  const lapChoiceOn=app._switches?.().enabled('lap-choice')===true&&supportsLapChoice(stage,choices.mode);
  const raceLaps=lapChoiceOn?app.getLapChoice(choices.startStage,choices.mode):choices.mode==='grandprix'?stage.grandPrixLaps??3:stage.laps||2;
  if(lapChoiceOn)choices.laps=raceLaps;else delete choices.laps;
  const intro=root.querySelector('.menu-description');
  if(intro)intro.innerHTML=attack?'One run. Your time.<br>Climb to the summit.':lapChoiceOn?`${raceLaps} ${raceLaps===1?'lap':'laps'}. New horizons.<br>Build your way to the arena.`:'Two laps. New horizons.<br>Build your way to the arena.';
  const lapControl=ui['lap-choice'];
  if(lapControl){
    lapControl.hidden=!lapChoiceOn;
    const buttons=lapControl.querySelector?.('.segmented');
    if(buttons)buttons.innerHTML=lapChoiceOn?offeredRaceLaps(stage,choices.mode).map(laps=>`<button class="choice${laps===raceLaps?' on':''}" data-laps="${laps}" aria-pressed="${laps===raceLaps}">${laps}</button>`).join(''):'';
  }
  const fixedNight=stage.timeOfDay==='night'||stage.theme==='city';ui['lighting-mood'].disabled=fixedNight;ui['lighting-mood'].value=fixedNight?'night':app.lightingMood;
  app.menuStage = choices.startStage; ui['scene-select'].value = choices.startStage;ui['route-choice'].hidden=!supportsRouteVariants(stage);text('route-choice-label',app.getMenuRouteLabel()==='Custom route'?'CUSTOM ROUTE':'ROUTE');
  for(const button of root.querySelectorAll('[data-route-variant]')){const selected=getRouteVariantForSeed(app.getMenuSeed())?.id===button.dataset.routeVariant;button.classList.toggle('on',selected);button.setAttribute('aria-pressed',String(selected));}
  for(const option of ui['scene-select'].options){const item=COURSE[Number(option.value)],owned=isCourseUnlocked(profile(),item);option.disabled=!owned;option.textContent=owned?item.name:`${item.name} · LOCKED · ${credits(COURSE_PRICES[item.id])} CR`;}
  const preview=coursePreview.update(app.getMenuCourse(),app.getMenuRouteLabel(),app.getHiddenRoadDiscovery?.());
  text('scene-name',stage.name);text('scene-length',`${(lapChoiceOn?stage.lengthU*raceLaps/1000:preview.distanceKm).toFixed(1)} KM · ${lapChoiceOn?raceLaps:preview.laps} ${(lapChoiceOn?raceLaps:preview.laps)===1?'LAP':'LAPS'}`);text('menu-route-label',app.getMenuRouteLabel().toUpperCase());
  if(stage.practice)text('scene-length','UNTIMED PLAYGROUND');
  root.querySelector('.start-note').textContent=stage.practice?'FREE PRACTICE · NO RACE REWARDS':`${lapChoiceOn?raceLaps:2} ${(lapChoiceOn?raceLaps:2)===1?'LAP':'LAPS'} · ${shownCars(app._switches?.().enabled('earned-cars')===true).filter(([,car])=>car.price>0||car.unlockRequirement).length} EARNABLE CARS · LOCAL PLAYER PROGRESS`;
  ui['menu-biome-legend'].innerHTML=preview.biomes.map(biome=>`<span><i style="--biome-color:${biome.color}" aria-hidden="true"></i>${escapeHTML(biome.label)}</span>`).join('');
  text('menu-shortcuts',preview.map.gates.length?`${preview.map.gates.length} GATES PER LAP`:preview.map.branches.length?`${preview.map.branches.length} DASHED SHORTCUT${preview.map.branches.length===1?'':'S'}`:'CLOSED CIRCUIT');ui['menu-elevation'].hidden=!preview.showElevation;text('menu-relief',`${preview.reliefMeters} M HEIGHT RANGE`);
  if(stage.practice)text('menu-shortcuts','JUMPS · CRUSH LANES · 4 KM DRAG STRIP');
  if(preview.map.hiddenRoad)text('menu-shortcuts','DOTTED ROAD TO RUSTWALL');
  if(ui['wasteland-visit'])ui['wasteland-visit'].hidden=!hiddenRoadHints(app.getHiddenRoadDiscovery?.()).showMenu;
  // The helicopter (docs/HELICOPTER.md): only with its switch on.
  if(ui['heli-visit'])ui['heli-visit'].hidden=!app.heliAvailable?.();
  // BOWL-HOOKS: Show Night, the only way into the Bowl, with its switch on.
  if(ui['show-night-visit'])ui['show-night-visit'].hidden=!app.showNightAvailable?.();
  // LAB-OPEN-DOOR: the Lab has its own button, shown whenever the Lab is available (no helicopter needed).
  syncLabButton(ui['lab-visit'],app.labAvailable?.());
  syncStory();
  text('menu-location', {desert:'MOJAVE COUNTY, USA',alpine:'THE HIGH ALPINE PASS',coast:'PACIFIC COAST, USA',city:'HARBOR DISTRICT · AFTER DARK'}[stage.theme] || stage.name.toUpperCase());
  updateMenuCar();
  if(choices.mode==='grandprix'){
    const laps=raceLaps, lapLabel=stage.closed===false?'ONE RUN':laps===3?'THREE LAPS':`${laps} ${laps===1?'LAP':'LAPS'}`;
    const lapCountLabel=stage.closed===false?'ONE RUN':`${laps} ${laps===1?'LAP':'LAPS'}`, fieldSize=stage.fieldSize??8;
    text('cpu-target-label','THE FIELD');text('scene-length',`${(preview.distanceKm/preview.laps*laps).toFixed(1)} KM · ${lapCountLabel}`);
    const racers=(stage.fieldSize??8)===8?'SEVEN':String((stage.fieldSize??8)-1);
    const payEnabled=app._switches?.().enabled('grand-prix-career')===true;
    text('entry-reward',`GRAND PRIX · ${racers} COMPUTER RACERS · ${lapLabel} · ${payEnabled?'PAY BY POSITION · SEPARATE RECORDS':'NO PAY OR RECORDS YET'}`);
    if(payEnabled)ui['entry-reward'].title='Every completed finishing position earns credits. A completed Grand Prix has no loss charge. Pro doubles race earnings; existing win bonuses and lifetime milestones keep their rules.';
    ui['event-brief'].hidden=false;text('event-brief','A pure race on a closed road: no traffic, police or radar. Five red lights, then go. Follow the tow behind a car for extra speed.');
    ui['rival-customization'].hidden=true;
    root.querySelector('.start-note').textContent=`GRAND PRIX · ${fieldSize} CARS · ${lapCountLabel} · NO TRAFFIC OR POLICE`;
    if(stage.id==='summit-run'&&stage.closed===false){
      text('event-brief','Climb from the desert to the snowy summit. Choose winter tyres at the tree-line pit. The Gallery shelters you; the Open Road runs beneath the avalanche slope.');
      root.querySelector('.start-note').textContent=`SUMMIT RUN · ${fieldSize} CARS · ONE RUN · NO TRAFFIC OR POLICE`;
    }
  }
  if(attack){
    text('scene-length',`${(stage.lengthU/1000).toFixed(1)} KM · ONE RUN`);
    text('menu-shortcuts','ONE RUN TO THE SUMMIT');
    root.querySelector('.start-note').textContent='SUMMIT TIME ATTACK · SOLO · ONE RUN · NO PAY';
  }
}
  return {updateMenuCar, updateMenuScene, updatePlayers, refreshNextUp};
}

export function updateBuildNotice(ui, disposed, {available, version}) {
  if (disposed) return;
  ui['build-update'].hidden = !available;
  ui['build-update-message'].textContent = available ? `Update available · ${version.label}` : '';
}
