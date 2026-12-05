import {borrowedMachine, homeMachineLabels, machineHomeActions, readMachineInput} from './machines/input.js';
import {observeFlightPracticeEvents, prepareFlightPracticeStep, stepFlightPractice} from './control-course-flight.js';
import {onFootHint} from './onfoot-hints.js';
import {CONTROL_COURSES, ControlCourse} from './control-courses.js';
import {cacheControlWords, helpBindingName, promptControlOptions} from './controls-help.js';
import {night1Job, night1Page} from './world/jobs/night-1.js';
import {settleNight1, keepNight1Replay} from './story/night-1-save.js';
import {landedArrival} from './heli/heli-ui.js';
import {createDriveLessonController} from './lessons/drive-lesson-controller.js';
import {createRadioChain} from './lessons/radio-voice.js';
import {mountDriveLessonUi, driveLessonBoardModel} from './lessons/drive-lesson-ui.js';
import {racingLineFor,buildSpeedProfile} from './race-lines.js';
import {unstuckInput} from './demo-unstuck.js';
import {intelLevel,recordIntelLap,purchaseIntel} from './intel-levels.js';
import {CUPS, normalizeCups, cupStandings, beginCup, recordCupRace, abandonCup} from './grand-prix-cups.js';
import {settleCup} from './progression.js';
import {isSummitAttack} from './summit-attack.js';
import {velocity as audioActorVelocity} from './combat-weapons.js';
import {hash32,validYetiSeed,isYetiGrandPrixInput} from './yeti.js';
import {chosenRaceLaps, supportsLapChoice, raceDistance} from './lap-choice.js';
import {labOf} from './lab/lab-save.js'; // LAB-TUNE
import {seedStockLaps, settleTunedLap, ruleSetOf} from './lab/lab-tune.js'; // LAB-TUNE
import {usableTune} from './lab/tune-view.js'; // LAB-TUNE-VIEW
import {deepDiscoverySnapshot,rememberDeep,rememberChart,normalizeDeep} from './deep/deep-discovery.js'; // DEEP-EXPLORER: chart save hook
// DEEP-SIRENA-VIEW: the story's finds, logs and pearls are paid and saved here.
import {raiseFind, raiseJoke, JOKE_FIND} from './deep/deep-sirena.js';
import {recordLogged,recordPearl,phoneLineFor,DEEP_CREATURES} from './deep/deep-log.js';
import {createDeepAudio} from './deep/deep-audio.js';
import {createHeliSession, courseSite} from './heli/heli-session.js';
import {skiKeys, skiPadInput, SKI_CAMERA_VIEWS, skiDeepSnow} from './ski/ski-view.js'; // SKI-VIEW: the ski keys and cameras
import {createLabLap} from './lab/lab-lap.js'; // LAB-VIEW
import {passLesson as labPassLesson} from './lab/lab-save.js'; // LAB-VIEW
import {carbonPlatesOwned} from './lab/lab-shop.js'; // CARBON-PLATES-WIRE
import * as wildlifeRules from './wildlife.js';
import {APPROVED_MODEL_IDS as wildlifeApproved} from './wildlife-models.js';
import {fireOnNewDay, fireWorld} from './heli/heli-fire-run.js';
import {notePlayDay, buyBack as buyBackSave, fireOf, heliOf} from './heli/heli-save.js';
// STORY-KOGANE-HOOKS: the Kogane Invitation (docs/story/kogane-invitation.md), behind the kogane-invitation switch.
import {koganeStep, storyOf, readKoganeLetter, markKoganeLesson, markKoganeAna, KOGANE_SKYLINE} from './story/story-save.js';
import {koganeDuelStart, levelStart, KOGANE_DUEL_MARK, KOGANE_DUEL_COURSE} from './story/kogane-duel.js';
import {createStoryRadio} from './story/story-radio.js';
import {STORY_LEAD_LINE} from './story/story-ui.js';
import {normalizeRival} from './rival-settings.js';
import {mountStoryCaption} from './story/story-caption-view.js';
// WATER-HOOKS: the Water Road (docs/story/wasteland-water-road.md), behind the water-road switch.
import {createWaterRoad} from './story/water-road.js';
import {courseClosed, closureCard, burnStage, burnSmoke, scarLooks, CLOSURE, daysSinceBurn} from './course-closures.js';
import {groundFromCourse} from './heli/heli-ground.js';
import {createHeliAudio} from './heli/heli-audio.js';
import {carAt} from './heli/heli-save.js';
// H2 Fire: the crackle (more burning and nearer, within 400 m), the scoop
// and the pour, each 0 to 1, from the helicopter's view.
function fireSounds(view) {
  const fire = view.fire, here = fire && fire.courseId === view.courseId && fire.target;
  const crackle = here ? Math.min(1, .25 + fire.cells / 40) * Math.max(0, 1 - fire.target.distance / 400) : 0;
  return {crackle, scoop: (view.bucket?.filling ?? 0) / 100, pour: view.bucket?.pouring ? 1 : 0, retardant: view.bucket?.contents === 'retardant'};
}
// H2 Fire: today's date as the play day note reads it.
const todayString = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
import {isAirOnlyCar,HOME_COURSE,HELI_DESTINATIONS,recoveryJobOf,recoveryTitle} from './heli/heli-jobs.js';
// MAP-VIEW: the pilot's map.
import {SECRET_IDS} from './heli/map-secrets.js';
import {CIRCUIT_MANIFESTS} from './circuit-manifests.js';
import {markDeepHintsShown, purchaseDeepKit as buyDeepKit} from './deep/deep-hints.js';
import {purchaseWeaponUpgrade,purchaseArsenalWeapon as buyArsenalWeapon,getProfileWeapons,WEAPON_IDS} from './weapon-upgrades.js';
import {getCarLoadout,equipCarWeapon as equipCarWeaponSlot} from './car-loadout.js';
import {selectedCrewId,selectCrew as chooseCrew} from './crew.js';
import {purchaseArmorKit, equipArmorKit, getEquippedArmorKit, getEquippedRoofLook, getRoadRoofLook, equipRoadRoof} from './armor-kits.js';
import {CAMERA_MODES,normalizeCameraMode} from './camera-views.js';
// app.js — owns the Duel instance, the rAF/step loop, keyboard input, the
// scripted autopilot, dev hooks, and window.__game. Rendering (render3d.js) and
// DOM HUD (main.js) are views that read state and call these verbs.

import {hiddenRoadDiscoverySnapshot} from './hidden-road-discovery.js';
import {featureFlags} from './feature-flags.js';
import {arenaVenueAvailable, raceFeatureFlags, wastelandRulesActive, wastelandUnlocked} from './wasteland-access.js';
import {ARENA_VENUES} from './arena/venues.js';
import {ARENA_FIELD, finishArenaEvent} from './arena/arena-event.js';
import {activeTalkStep, walkDuringTalk} from './world/jobs/steps/talk.js';
import {cleanupWorldJobLoan, drivingFireTruck, ringJobVehicleBell, setJobVehicleSpray, retryWorldNight1, recoverNight1Bridge, worldJobPosition} from './arena/modes/world-job.js';
import {jobForRun} from './world/jobs/job-vehicle.js'; // SHIPS-DECKS: the job-level vehicle field
import {EMBER_JOBS, markEmberJob, markEmberRead, applyArrivedRun, applyBattleEnding, emberBattleOpen, emberFurnaceDead, emberFeud, emberFeudWord, emberOf, emberRuns} from './story/ember-save.js';
import {EVERBURN_JOBS, EVERBURN_SIDE_JOBS, sideJobKey, sideJobOf} from './world/jobs/everburn.js';
import {GAS_RUN_ROADS, fieldBattleJob, fieldBattlePay, gasRunJob, gasRunPay, isGasRun} from './world/jobs/gas-run.js';
import {NIGHT_2_ID, night2Banked, night2Job, night2Page, night2Remembered} from './world/jobs/night-2.js';
import {arriveHiddenRoadVisitAtOnce} from './hidden-road-journey.js';
import {keepNight2Replay, settleNight2} from './story/night-2-save.js';
import {OPEN_ROAM_ID, openRoamJob} from './world/open/roam-job.js';
import {NIGHT_2_SITES} from './world/jobs/night-2-sites.js';
import {canSaveOpenArrival, savedRoamPoint, savePointAt} from './world/open/save-point-places.js';
import {savedOpenRecord, settleOpenHearth, settleOpenSavePoint, settleOpenWorld} from './world/open/open-save.js';
import {worldForProfile} from './world/open/open-world.js';
import {outingAvailable, reserveOuting} from './world/open/day-rule.js';
import {GAS_ROUTINE, learnerOf} from './world/open/content/routines.js';
import {arriveHandRun, routineFor, takeHandRun} from './world/open/routine-run-rule.js';
import {playJournalNote, playLedgerChoice, playLedgerPageTurn} from './story/ledger-ui.js';
import {savedLedger} from './story/ledger-save.js';
import {emberStoryProps} from './story/ember-road.js';
import {settleArenaResult} from './arena/arena-settlement.js';
import {settleWarlordResult} from './arena/warlord-settlement.js';
import {startWarlordEvent, beginWarlordEvent} from './arena/warlord-event.js';
import {BUILT_WARLORD_IDS, warlordUnlockSatisfied} from './warlords.js';
import {warlordEnabled} from './warlords/index.js';
import { Duel } from './game.js';
import { Course } from './course.js';
import { seedFromUrl } from './rng.js';
import { DRIVE, COURSE, CARS, DEFAULT_CPU_DIFFICULTY, steeringYawAuthority, steerForYaw, TYRE_SLIP, tyreSlipSteering, launchScale } from './config.js';
import { EngineAudio } from './audio.js';
import {
  matchesSaveOwner, readPlayerRegistry, retryProfileSource, saveSessionProfile,
  validPlayerRegistry, verifiedSaveOwner, writeOwnedProfile,
} from './profile-store.js';
import { loadPlayers, savePlayers, activePlayer, createPlayer, selectPlayer, replacePlayerProfile, settleRace, settlePoliceFine, purchaseUpgrade, unlockCar, getUpgradeLevels, isCarUnlocked, CPU_REWARDS } from './progression.js';
import {loadLeaderboard,saveLeaderboard,recordFinish,mergeLeaderboards} from './leaderboard.js';
import {LapTelemetryRecorder,LapTelemetryStore,telemetryRoute} from './lap-telemetry.js';
import {courseFingerprint} from './track-analysis.js';
import {referenceLap} from './reference-laps.js';
import {loadGhosts,saveGhosts,findGhost,ghostKey,mergeGhostStores,storeGhost,GhostRecorder,GrandPrixLapRecorder,sampleGhost,createTeamGhost,sampleTeamGhost,readGhostEnabled,saveGhostEnabled} from './ghost.js';
import {getPaintAppearance,purchasePaint as buyPaint,applyPaint as equipPaint} from './paint-presets.js';
import {DEFAULT_ROUTE_VARIANT,isRouteVariant,getRouteVariant,getRouteVariantForSeed,supportsRouteVariants} from './route-variants.js';
import {normalizeLightingMood} from './lighting-moods.js';
import {DEFAULT_RACE_SETTINGS,normalizeRaceSettings,raceSettingsChoices,raceSettingsStage} from './race-settings.js';
import {grandPrixCourse} from './race-field.js';
import {pitTransitTarget} from './pit-lane.js';
import {createKeyboardSteering,createKeyboardThrottle} from './keyboard-steering.js';
import {readCarDrive} from './car-drive-input.js';
import {connectedControllers, controllerActionAmount, controllerSlot, CONTROLLER_HELP, sameControl} from './input-setup.js';
import {INPUT_CONTEXTS,MENU_NAVIGATION,keyboardAction,actionAmount,keyboardSteeringDirection,gamepadEdgeActions,carGamepadDrive,calibratedCarDrive,calibratedLiftBinding,suggestedBinding,backPauseBinding,
  configuredAmount,configuredBinding,configuredEdges,configuredFlightInput,configuredFootInput,controlsHelpButton,inputActions,
  footGamepadInput,footControlInput,footPointerAction,accumulateFootPointerLook,preventCarKeyDefault,heliControls} from './input-contexts.js';
import {getEquippedDriverId,isDriverUnlocked,normalizeDriverId,purchaseDriver as buyDriver,selectDriver as equipDriver} from './drivers.js';
import {isCourseUnlocked,purchaseCourse as buyCourse} from './course-access.js';
import {createBowlController} from './bowl/bowl-controller.js';
import {rexInTheYard} from './bowl/bowl-rex.js'; // BOWL-REX-FIGHT: the beaten Scrapasaurus in the yard
import {genuineSecretFind, startArenaTrickShow} from './bowl/bowl-tricks.js';
import {courseHasWinterSurfaces} from './race-surfaces.js';
import {hostile} from './combat-teams.js';
import {FightStop, carFightEnabled, fightImpact} from './fight-stop.js';
import {collectMuddyHollowHubcap, discoverMuddyHollow,
  muddyHollowSnapshot} from './wasteland-progress.js';

const warlordHold = (profile, id) => {
  const hold = profile?.wasteland?.territories?.[id]?.hold;
  return Number.isSafeInteger(hold) ? Math.max(0, Math.min(100, hold)) : 0;
};

const SIMULATION_STEP = 1 / 120;
const footMouseActive = state => state.onFoot && !state.paused && ['racing', 'countdown', 'exploring'].includes(state.status);
const footMouseLocked = () => !!globalThis.document?.pointerLockElement?.closest?.('#view3d canvas');
export const ROUTE_PREFERENCE_KEY='duel_route_variant';
function readRoutePreference(){try{const value=globalThis.localStorage?.getItem(ROUTE_PREFERENCE_KEY);return isRouteVariant(value)?value:DEFAULT_ROUTE_VARIANT;}catch{return DEFAULT_ROUTE_VARIANT;}}

const MENU_DIRECTIONS = new Set(['menu-up', 'menu-down', 'menu-left', 'menu-right']);
const MENU_REPEAT_DELAY_MS = 400;
const MENU_REPEAT_INTERVAL_MS = 120;

export class App {
  constructor({deepProviders=[]}={}) {
    const url = (typeof window !== 'undefined') ? new URLSearchParams(window.location.search) : new URLSearchParams('');
    const urlSeed=url.has('seed')?seedFromUrl():null,urlRoute=getRouteVariantForSeed(urlSeed);
    this.menuRouteId=urlRoute?.id||readRoutePreference();this._customMenuSeed=urlSeed!=null&&!urlRoute?urlSeed:null;
    this.seed = this._customMenuSeed??getRouteVariant(this.menuRouteId).seed;
    this.autopilot = url.get('autopilot') === '1';
    // Races and race sound see the Wasteland switch only for a player who found
    // the gate; menus ask wastelandUnlocked() about the current player instead.
    const raceFlags = raceFeatureFlags(featureFlags, () => this.duel?.state);
    this.duel = new Duel({
      featureFlags: raceFlags,
      deepProviders,
      seed: this.seed,
      difficulty: url.get('diff') || undefined,
      car: url.get('car') || undefined,
    });
    this.keys = {};
    this._footPointer={lookX:0,lookY:0,fire:false,aim:false};
    this._footPointerReleasedAt=-Infinity;
    this._keyboardSteering=createKeyboardSteering();
    this._arenaKeyboardSteering=createKeyboardSteering({arena:true});
    this._keyboardThrottle=createKeyboardThrottle();
    this._keyboardArena=null;
    this.players=loadPlayers();this.player=activePlayer(this.players);this.profile=this.player.profile;
    this._fireCourses=new Map();
    this._legacyRaceDefaults={...DEFAULT_RACE_SETTINGS,routeVariant:readRoutePreference(),lightingMood:readLightingMood(),ghostEnabled:readGhostEnabled()};
    // Capture old browser preferences once for every existing legacy player.
    // Later global compatibility writes cannot change another player's setup.
    if(this.players.players.some(player=>!player.profile.raceSettings)) {
      this.players={...this.players,players:this.players.players.map(player=>player.profile.raceSettings?player:{...player,profile:{...player.profile,raceSettings:normalizeRaceSettings(this._legacyRaceDefaults,player.profile)}})};
      this.player=activePlayer(this.players);this.profile=this.player.profile;this.profileSaved=savePlayers(this.players);
    }
    this._rememberWarlordOwner();
    this._noteFirePlayDay();
    this._lapChoices = new Map();
    this.leaderboard=loadLeaderboard();this.cpuDifficulty=DEFAULT_CPU_DIFFICULTY;
    this.lapTelemetry=new LapTelemetryStore();this.lapTelemetryRecorder=null;this.ghosts=loadGhosts();this.ghostEnabled=readGhostEnabled();this.ghostPose=null;this.ghostRecord=null;this.ghostRecorder=null;this.ghostStatus='none';this._ghostPoseBuffer={};
    this.ambientOcclusionEnabled=readGraphicsQuality()!=='performance';
    this.lightingMood=readLightingMood();
    this.menuStage = 0;
    const preferenceOverrides={};if(urlRoute)preferenceOverrides.routeVariant=urlRoute.id;if(url.has('car'))preferenceOverrides.car=url.get('car');if(url.has('diff'))preferenceOverrides.difficulty=url.get('diff');
    this._restoreRaceSettings({overrides:preferenceOverrides,customSeed:this._customMenuSeed});
    this._menuCourses=new Map();
    this._racePaint=null;this._racePaintCar=null;
    this.driftNotice=null;
    this.checkpointNotice=null;
    this.runId = null;
    this._markedRaceKey=null;this.interruptedRaceCharge=0;
    this._recoverInterruptedRace();
    this.cameraMode = 'chase';
    this.audio = new EngineAudio({flags: raceFlags});
    const app = this;
    this._bowl = createBowlController({
      get duel() { return app.duel; },
      get player() { return app.player; },
      get players() { return app.players; },
      get profile() { return app.profile; },
      set profile(profile) { app.profile = profile; },
      get audio() { return app.audio; },
      get runId() { return app.runId; },
      get cpuDifficulty() { return app.cpuDifficulty; },
      get difficulty() { return app._raceSettings.difficulty; },
      _switches: () => this._switches(),
      returnToMenu: () => this.returnToMenu(),
      _saveProfile: progress => progress ? this._saveBowlProgress(progress) : this._saveProfile(),
      readDurablePlayers: readPlayerRegistry,
      _refreshPlayer: () => this._refreshPlayer(),
      _refreshPlayers: () => this._refreshPlayers(),
      selectPlayer: id => this.selectPlayer(id),
      visitWasteland: options => this.visitWasteland(options),
      wastelandUnlocked: () => this.wastelandUnlocked(),
      isYardHomeActive: () => this.isYardHomeActive(),
      _resetKeyboardInput: () => { this.keys = {}; this._resetKeyboardInput(); },
      _showNightCue: id => this._showNightCue(id),
      _prepareBowlRace: car => this._prepareBowlRace(car),
    });
    this._driveLesson = createDriveLessonController({
      get duel() { return app.duel; },
      get player() { return app.player; },
      get profile() { return app.profile; },
      set profile(profile) { app.profile = profile; },
      get audio() { return app.audio; },
      get runPlayerId() { return app._runPlayerId; },
      _switches: () => this._switches(),
      _refreshPlayer: () => this._refreshPlayer(),
      _saveProfile: () => this._saveProfile(),
      returnToMenu: () => this.returnToMenu(),
      getRaceChoices: () => this.getRaceChoices(),
      courseRefused: (car, courseId, stage) => this._airOnlyRefused(car, courseId) || this._fireClosedRefused(stage),
      prepareRace: ownerId => this._prepareDriveLessonRace(ownerId),
      // Unlike the Bowl host's member of this name, a lesson also empties the step accumulator, as it always did.
      _resetKeyboardInput: () => { this.keys = {}; this._resetKeyboardInput(); this._stepAccumulator = 0; },
      setRacePaint: car => this._setDriveLessonPaint(car),
      clearGhostPose: () => { this.ghostPose = null; },
      lessonStarted: (lessonId, courseId) => this._storyLessonStarted(lessonId, courseId),
      profileForLessonPass: (result, completion) => this._storyLessonPass?.(result, completion),
      lessonPassSaved: () => this._storyLessonSaid(),
      lessonEnded: () => {
        if (this.storyCaption?.id?.startsWith('story.kogane.brian.')) this._storyRadio?.leave();
      },
    });
    this.deepAudio = createDeepAudio({audio:this.audio});
    // The helicopter (docs/HELICOPTER.md): its own session and sound, used
    // only while a helicopter visit runs. The session's radio events are the
    // one source of instructor lines.
    this.heliSession = null; this.heliLog = []; this.heliCamera = 0; this.heliMapOpen = false; // MAP-VIEW: whether the pilot's map is open
    this._homeMachineLabels = cacheControlWords(options => homeMachineLabels(
      name => helpBindingName('machine', [name], options), !!options.device));
    this.skiCamera = 0; this.skiHelp = false; // SKI-VIEW: the ski camera (C) and the ski help (H)
    this.heliAudio = createHeliAudio({audio: this.audio, autoRadio: false,
      enabled: () => this._switches().enabled('helicopter') === true});
    this.fightStop = new FightStop();
    this.duel.onChange((state, event) => {
      // Direct rule and replay drivers own their own time. Only the app's frame loop holds.
      if (this._frameStepping) {
        let hit = event.fightImpact;
        if (event.combatWreck && event.victim === 'rival' && !['ram', 'ram-dv'].includes(event.source) &&
            carFightEnabled(this.duel) && hostile(this.duel, state, state.opponents[event.opponentIndex]))
          hit = fightImpact({type: 'enemyWreck', position: event.hitPosition});
        if (hit) this.fightStop.request(state, hit);
      }
      if (this.controlCourse || event.controlCourseEnded) {
        this.audio.event(event, state, this.duel.course);
        if (event.controlCourseStep && this.audio.context?.state === 'running' && !this.audio.muted)
          this.audio._playCue('story.journal.note');
        return;
      }
      this._syncHiddenRoadDiscovery();
      if (event.combatExplosion && this.fightStop.active(state) && this.fightStop.holdingWreck) {
        this.fightStop.explosions.push(event);
      } else this.audio.event(event,state,this.duel.course);
      if(this.duel.drivingLesson){this._driveLessonEvent(state,event);return;}
      this.deepAudio.event(event,state);
      if(event.deepPhase&&state.deepJourney?.controlsLocked)this._clearHiddenRoadInput();
      if(event.deepCommitted)this._settleDeepDeparture(event.deepCommitted,state);
      if(event.deepCharted)this._settleDeepChart(event,state); // DEEP-EXPLORER
      if(event.deepRaised||event.deepLogged||event.deepPearl||event.deepPlace?.title)this._settleDeepStory(event,state); // DEEP-SIRENA-VIEW, DEEP-GO-LIVE
      if(event.deepReturn)this.returnToMenu();
      if (event.hiddenRoadPhase) this._discoverHiddenRoadGate(event.hiddenRoadPhase, state);
      if (event.hiddenRoadCommitted) this._settleHiddenRoadDeparture(event.hiddenRoadCommitted, state);
      if (event.muddyHollowDeparted)
        this._settleMuddyHollowDeparture(event.muddyHollowDeparted, state);
      if (event.muddyHollowHubcap)
        this._settleMuddyHollowHubcap(event.muddyHollowHubcap, state);
      if (event.hiddenRoadPhase && (state.hiddenRoadJourney?.controlsLocked ||
          state.hiddenRoadJourney?.phase === 'turned-back')) this._clearHiddenRoadInput();
      if(event.driftBanked||event.driftChainLost)this.driftNotice={type:event.driftBanked?'banked':'lost',...(event.driftBanked||event.driftChainLost),expiresAt:state.stageTimeSec+2};
      if(event.checkpointRushEvent)this.checkpointNotice={...event.checkpointRushEvent,expiresAt:state.stageTimeSec+2.5};
      if(event.ticket)this._settlePoliceTicket(event.ticket,state);
      if (event.talkOpened) this._clearHiddenRoadInput();
      if (event.talkRadio) this._storyRadioNow().click();
      if(event.arenaResult)this._settleArenaResult(event.arenaResult,state);
      if(event.arenaResult)this._waterArenaSettled(state); // WATER-HOOKS: Vesper speaks after the Baron falls
      if(this.cameraMode==='hood'&&state.arena?.worldJob?.vehicle)this.cameraMode='chase';
      if(event.gameover&&['town-drive','town-job'].includes(state.arena?.worldJob?.definition?.kind))cleanupWorldJobLoan(this.duel);
      if(event.arenaResult&&state.arena?.worldJob?.definition?.kind==='town-job')void this._townJob?.settle(state.arena.worldJob); // TOWN-HAUL-JOB
      if(event.townGate&&state.arena?.mode==='world-job'){
        // The event fires inside duel.step(), which still needs the arena: leave once the step has finished.
        queueMicrotask(()=>{if(this.duel.state.arena?.mode==='world-job'&&this.returnToYard())this._openTownScrapdomePanel=true;});
      }
      if(event.hiddenRoadArrived)this._waterYardArrived(); // WATER-HOOKS: Hollis's end lines, once
      // WATER-SCREENS: a story job's radio line plays at GO (a race) or as the fight begins (an arena game), once loaded.
      if((event.go||event.arenaPhase?.phase==='fight')&&this._waterStartLine){const line=this._waterStartLine;this._waterStartLine=null;this._storySay(line);}
      if (event.stageResult) {
        this._settleResult(event.stageResult,state);
      }
      else if(event.gameover&&!state.bowlNight)this._settleResult(state.results||{},state);
      // BOWL-HOOKS: Show Night pays its purse once, and each new event has its sound.
      if(event.bowlNightResult)this._settleShowNight(event.bowlNightResult,state);
      const bowlCue = event.bowlCaption?.cue ?? event.bowlScore?.cue;
      if (bowlCue) this._showNightCue(bowlCue);
      if (event.bowlSchool) {
        if (event.bowlSchool.type === 'tick') this._bowl.recordSchoolTick(state, event.bowlSchool);
        this._showNightCue(event.bowlSchool.cue);
      }
      const secret = event.bowlSecretFound;
      if (secret && state === this.duel.state && state.playerId === this.player?.id && genuineSecretFind(this.duel, secret)) {
        this._bowl.recordSecret(state, secret.kind);
        this._showNightCue('bowl.secret.cheer');
      }
      for (const message of [secret, event.bowlSecretStart, event.bowlSecretArmed, event.bowlTrickLate, event.bowlSecretHint])
        if (message?.cue) this._showNightCue(message.cue);
      if(event.bowlTrick)for(const cue of event.bowlTrick.cues)this._showNightCue(cue);
      if(event.bowlEventResult)this._showNightCue(event.cue);
      if (event.bowlRaceCue) {
        let cue = event.bowlRaceCue;
        if (event.bowlRaceWinner === 'rival') cue = 'bowl.event.lost';
        if (cue === 'bowl.rival.jump' && this._switches().enabled('helicopter') !== true) cue = 'bowl.rival.jump.fallback';
        this._showNightCue(cue);
      }
      if(event.bowlEventResult&&state.bowlNight?.turn)this._recordTurnGo(event.bowlEventResult,state); // BOWL-TURNS
      if(event.bowlWeaponCue)this._showNightCue(event.bowlWeaponCue);
      if(event.bowlOutsideCue)this._showNightCue(event.bowlOutsideCue);
      if(event.bowlWall?.cue)this._showNightCue(event.bowlWall.cue);
      if(event.bowlRex?.cue)this._showNightCue(event.bowlRex.cue); // BOWL-REX-FIGHT: each thing the Scrapasaurus does has its sound
      if(event.stageLoaded!=null){
        startArenaTrickShow(this.duel, this.duel.course.def.tricks && !this.duel.course.def.bowl &&
      this.duel.featureFlags.enabled('arena-tricks') ? this._bowl.foundTricksForDriver() : []);
        this._resetKeyboardInput();this._stageStartCrashes=state.majorCrashes;this._markedRaceKey=null;this.driftNotice=null;this.checkpointNotice=null;if(!state.bowlNight){this._startGhostStage(state);this._startLapTelemetry(state);}}
      if(event.go){this._markActiveRace(state);this.ghostRecorder?.observe(state);this.grandPrixLapRecorder?.observe(state);this.lapTelemetryRecorder?.observe(state);}
      if(event.qualifyingFlyingStart)this.lapTelemetryRecorder?.armQualifying(state);
      // The native final qualifying finish must be captured before stage reload.
      if(event.qualifyingLap)this._updateLapTelemetry(state);
      if(event.lapCompleted&&!state.bowlNight)this._recordIntelLap(event,state);
      if(event.lapCompleted && state.mode==='grandprix' && this._switches().enabled('grand-prix-career')===true){
        const lap=this.grandPrixLapRecorder?.complete(state,event,this.player);
        if(lap){
          const current=this.ghostSaved===false?this.ghosts:mergeGhostStores(this.ghosts,loadGhosts());
          const session=this.grandPrixGhostCandidate;
          const candidate=session?.key===lap.key&&session.timeSec<lap.timeSec?session:lap;
          const saved=storeGhost(current,candidate);this.ghosts=saved.store;
          if(saved.saved){
            this.grandPrixGhostSaveStatus='pending';this.grandPrixGhostCandidate=candidate;
            this._saveGhostStore(saved=>{
              this.grandPrixGhostSaveStatus=saved?'saved':'session';
              this.grandPrixGhostCandidate=saved?null:candidate;
            });
          }else if(saved.reason==='capacity'){
            this.grandPrixGhostCandidate=candidate;
            this.grandPrixGhostSaveStatus='capacity';
          }
        }
      }
      if(event.boundaryReset||event.recovered||event.checkpointReset){this.ghostRecorder?.discontinuity();this.grandPrixLapRecorder?.discontinuity();this.lapTelemetryRecorder?.discontinuity();}
      if (event.fighterExited || event.fighterEntered || event.arenaResult) {
        this._footPointer = {lookX:0, lookY:0, fire:false, aim:false};
        if ((event.fighterEntered || event.arenaResult) && footMouseLocked()) document.exitPointerLock();
      }
      if(event.fighterExited||event.fighterEntered){
        this.inputContext=null;
        this.keys={};
        this._resetKeyboardInput();
        this.duel.setInput({throttle:0,brake:0,steer:0,boost:false,interact:false});
      }
    });
    this._gamepadButtons = [];
    this._menuButtons = new Map();
    this._controllerButtons = new Map();
    this._sliderReadings = new Map();
    this._pausedStarts = new Set();
    this.inputContext = null;
    this._stepAccumulator = 0;
    this.raf = 0;
    this.lastT = null;
    this.running = false;
    // LAB-VIEW: the Lab screen's open flag, and the G-force lap that reads the race (its pass is saved through labCommit).
    this._labOpen = false;
    this.labLap = createLabLap({onPass: () => this.labCommit((profile, flags) => labPassLesson(profile, 'gforce', {flags}), {anytime: true})});
    this._scriptedCrashDone = false;
    this._syncHiddenRoadDiscovery();
    this._bindKeys();
    this._exposeGlobals();
  }

  // ---- loop ------------------------------------------------------------
  start() {
    if (this.running) return;
    this.running = true;
    // STORY-KOGANE-HOOKS: the story's caption line (browser only), and Ana's message if the game opens on the menu after the win.
    if ((this._storyOn() || this._waterRoad().on()) && typeof document !== 'undefined') this._storyCaptionView ??= mountStoryCaption(this);
    if (this.duel.state.status === 'menu') this.storyMenuOpened();
    const loop = (t) => {
      if (!this.running) return;
      if (this.lastT == null) this.lastT = t;
      let dt = (t - this.lastT) / 1000;
      this.lastT = t;
      dt = Math.min(0.1, Math.max(0, dt)); // bounded catch-up after a slow frame
      if (this.controllerSetup) {
        const state = this.duel.state;
        this._controllerFrame = connectedControllers();
        const wasOpen = this.controllerSetup.open;
        this.controllerSetup.update(this._controllerFrame, state.status === 'menu' || !this.controlCourse && state.paused && !this.controlsHelpOpen, t);
        this._controllerSetupCaptured = wasOpen || this.controllerSetup.open;
        this._readMenuNavigation(this._controllerFrame, t);
      }
      const diagnostics=this.frameDiagnostics;
      if(diagnostics?.active){
        const started=diagnostics.now();
        this._simulate(dt);const simulated=diagnostics.now();
        this._updateAudio();const sounded=diagnostics.now();
        this.onFrame?.(this.duel.state,dt);const presented=diagnostics.now();
        diagnostics.recordAppFrame(t,simulated-started,sounded-simulated,presented-sounded);
      }else{
        this._simulate(dt);
        this._updateAudio();
        this.onFrame?.(this.duel.state, dt);
      }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { this.running = false; this.lastT = null; cancelAnimationFrame(this.raf); }
  // The renderer owns this gate. Headless callers need no visual gate, and
  // loading never changes the user's pause or replays elapsed loading time.
  claimVisualReadiness(owner){
    if(owner==null)return false;
    this._visualReadiness={owner,ready:false,state:null,course:null};this._stepAccumulator=0;this._resetKeyboardInput();return true;
  }
  holdVisualReadiness(owner){
    if(this._visualReadiness?.owner!==owner)return false;
    this._visualReadiness.ready=false;this._stepAccumulator=0;this._resetKeyboardInput();return true;
  }
  presentVisualFrame(owner,state,course){
    const gate=this._visualReadiness;
    if(gate?.owner!==owner||state!==this.duel.state||course!==this.duel.course)return false;
    gate.ready=true;gate.state=state;gate.course=course;
    this._stepAccumulator=0;this.lastT=null;return true;
  }
  releaseVisualReadiness(owner){
    if(this._visualReadiness?.owner!==owner)return false;
    this._visualReadiness=null;this._stepAccumulator=0;this.lastT=null;return true;
  }
  get visualReady(){
    const gate=this._visualReadiness;
    return !gate||gate.ready&&gate.state===this.duel.state&&gate.course===this.duel.course;
  }
  dispose(){
    if (this.controlCourse) this.endControlCourse();
    this._clearDriveLesson();this._driveLessonUi?.dispose();this._cancelStoryThanks();this._storyRadio?.dispose();this._storyRadioChain?.dispose?.();this._storyCaptionView?.dispose();
    this._leaveHeli();this.deepAudio.dispose();this.heliAudio.dispose();
    this.duel.clearDeep();
    this.duel.state.hiddenRoadJourney = null;
    this.stop();this._inputEvents?.abort();this.keys={};this._resetKeyboardInput();this.onFrame=null;
    this.controllerSetup?.dispose();this.controllerSetup=null;
    this.frameDiagnostics?.stop();this.frameDiagnostics=null;
    this._visualReadiness=null;
    this._menuCourses.clear();this.ghostRecorder=this.ghostRecord=this.ghostPose=null;this.lapTelemetryRecorder=null;
    this.audio.setPaused(true);this.audio.context?.close?.()?.catch?.(()=>{});
    if(typeof window!=='undefined'&&window.__game?.duel===this.duel)delete window.__game;
  }
  _vehicleAudioSnapshot(state, course, listener) {
    if (!this._switches().enabled('rival-voices') || !course || !listener) return null;
    this._vehicleAudioIdentities ??= new WeakMap();
    const nearest = (actors, limit) => {
      if (!Array.isArray(actors)) return [];
      let indices = this._vehicleAudioIdentities.get(actors);
      if (!indices) {
        indices = new WeakMap();
        actors.forEach((actor, index) => indices.set(actor, index));
        this._vehicleAudioIdentities.set(actors, indices);
      }
      const rows = [];
      actors.forEach((actor, index) => {
        if (!indices.has(actor)) indices.set(actor, index);
        if (actor.alive === false || actor.wrecked || actor.crushed || actor.finished) return;
        const at = course.groundAt(actor.s, actor.lateral);
        const movement = audioActorVelocity(actor, at);
        const position = {x: at.x, y: at.y + 1.3 + (actor.airHeight || 0), z: at.z,
          vx: movement.x, vy: actor._verticalSpeed || 0, vz: movement.z};
        const distance = Math.hypot(position.x - listener.x, position.y - listener.y, position.z - listener.z);
        if (!Number.isFinite(distance) || distance > 250) return;
        rows.push({id: String(actor.id ?? indices.get(actor)), actor, group: actors,
          car: actor.car, revs: actor.revs, speedMph: actor.speedMph, position, distance});
      });
      return rows.sort((a, b) => a.distance - b.distance || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).slice(0, limit);
    };
    return {stage: course, rivals: nearest(state.opponents, 3), traffic: nearest(state.traffic, 4)};
  }

  _updateAudio() {
    const state = this.duel.state;
    const course = this.duel.course;
    const tunnel = course?.tunnelAt?.(state.s);
    const phase = course?.phase?.(state.s) ?? state.s;
    const inside = tunnel && Math.abs(state.lateral) <= tunnel.width &&
      (state.airHeight || 0) < tunnel.height;
    const tunnelMix = inside ? Math.max(0, Math.min(1,
      (phase - tunnel.start) / 12, (tunnel.end - phase) / 12)) : 0;
    const point = state.onFoot && state.fighter
      ? state.fighter : course?.groundAt?.(state.s, state.lateral);
    const heading = (point?.heading ?? point?.yaw ?? 0) + (state.onFoot ? 0 :
      (state.headingError || 0) + (state.slipAngle || 0) + (state.crashSpin || 0));
    const speed = state.onFoot ? (state.fighter?.speed || 0)
      : (state.speedMph || 0) * DRIVE.mphToWorld;
    const listener = point && {
      x: point.x,
      y: (point.y || 0) + 1.3 + (state.onFoot ? 0 : (state.airHeight || 0)),
      z: point.z,
      heading,
      vx: Math.sin(heading) * speed,
      vy: 0,
      vz: Math.cos(heading) * speed,
    };
    if (this.heliSession) {
      const view = this.heliSession.view();
      if (view.readout) this.heliAudio.update(view.readout, {ski: view.ski, deepSnow: skiDeepSnow(view.ski?.run)});
      if (this._fireOn()) this.heliAudio.fireBeds(fireSounds(view));
    }
    const deepEnvironment=this.duel.deepEnvironment();
    this.deepAudio.update(state,deepEnvironment);
    this.audio.update(state, {
      ...deepEnvironment,
      course,
      listener,
      ...(this._switches().enabled('rival-voices') ? {vehicles: this._vehicleAudioSnapshot(state, course, listener)} : {}),
      tunnel: tunnelMix,
      looseSurface: !!course?.def.offroad || !!course?.def.arena,
      biome: course?.themeAt(state.s),
      night: course?.def.timeOfDay === 'night',
      cameraMode: this.cameraMode,
    });
  }

  _simulate(seconds) {
    if (this.inputContext === 'machine') return; // The Dig runs its own fixed steps over the yard.
    if (this.controlCourse) {
      if (!this.visualReady) { this._stepAccumulator = 0; return; }
      this._stepAccumulator += seconds;
      while (this._stepAccumulator + 1e-10 >= SIMULATION_STEP && this.controlCourse) {
        const course = this.controlCourse;
        if (course.flight) {
          const {pad, liftPosition, flight} = this._readGamepad(SIMULATION_STEP);
          if (!course.state.paused && !course.complete)
            this._heliEvents(stepFlightPractice(course, heliControls(this.keys, pad, liftPosition, flight)));
        } else {
          this._applyInput(SIMULATION_STEP);
          course.step(SIMULATION_STEP);
        }
        this._stepAccumulator = Math.max(0, this._stepAccumulator - SIMULATION_STEP);
      }
      return;
    }
    if(this.duel.drivingLesson&&this.driveLessonBriefing)return;
    if(typeof document!=='undefined'){
      const host=document.querySelector('#stage');
      if(host&&!this._driveLessonUi)this._driveLessonUi=mountDriveLessonUi(this,host);
      this._driveLessonUi?.update();
    }
    this._syncHiddenRoadDiscovery();
    if(!this.visualReady){this._stepAccumulator=0;this._resetKeyboardInput();return;}
    seconds = this.fightStop?.consume(this.duel.state, seconds, hit => {
      this.audio.fightBoof(hit.gain);
      for (const event of this.fightStop.explosions.splice(0)) this.audio.event(event, this.duel.state, this.duel.course);
    }) ?? seconds;
    if (seconds <= 1e-10) return;
    this._townJobFrame(seconds);
    this._stepAccumulator += seconds;
    while (this._stepAccumulator + 1e-10 >= SIMULATION_STEP) {
      if(!this.visualReady){this._stepAccumulator=0;this._resetKeyboardInput();break;}
      if(this.heliSession&&this.duel.state.status==='heli'){
        // The pad is read even while paused, so its Start button can resume.
        const {pad, liftPosition, flight, ski} = this._readGamepad(SIMULATION_STEP);
        // SKI-VIEW: on skis the same keys are the ski keys; keys still held when the pilot climbs back in wait to be let go
        // (W would lift the collective).
        const skiing=this.heliSession?.phase==='skiing';
        if(skiing)this._skiKeysHeld=true;else if(this._skiKeysHeld&&!Object.values(this.keys).some(Boolean))this._skiKeysHeld=false;
        if(this.heliSession&&!this.duel.state.paused)this._heliEvents(this.heliSession.step(skiing?skiKeys(this.keys,pad,ski):this._skiKeysHeld?{}:heliControls(this.keys,pad,liftPosition,flight)));
        this._stepAccumulator = Math.max(0, this._stepAccumulator - SIMULATION_STEP);continue;
      }
      if(this.duel.state.status==='racing'&&!this.duel.state.paused)this._markActiveRace(this.duel.state);
      if (!activeTalkStep(this.duel.state) || walkDuringTalk(this.duel.state)) this._applyInput(SIMULATION_STEP);
      this._frameStepping = true;
      try { this.duel.step(SIMULATION_STEP); }
      finally { this._frameStepping = false; }
      this._checkOpenSavePoint(this.duel.state);
      if(!this.duel.state.bowlNight)this.labLap.step(this.duel.state,this.duel.course); // LAB-VIEW: reads the race, never writes it; a Show Night is not a Lab lap (BOWL-HOOKS)
      this._updateGhost(this.duel.state);this._updateLapTelemetry(this.duel.state);
      this._driveLessonUi?.update();
      this._stepAccumulator = Math.max(0, this._stepAccumulator - SIMULATION_STEP);
      if (this.fightStop?.active(this.duel.state)) { this._stepAccumulator = 0; break; }
    }
  }

  get driveLessonCourse() { return this._driveLesson.driveLessonCourse; }
  set driveLessonCourse(value) { this._driveLesson.driveLessonCourse = value; }
  get driveLessonCourses() { return this._driveLesson.driveLessonCourses; }
  set driveLessonCourses(value) { this._driveLesson.driveLessonCourses = value; }
  get driveLessonMarkers() { return this._driveLesson.driveLessonMarkers; }
  set driveLessonMarkers(value) { this._driveLesson.driveLessonMarkers = value; }
  get driveLessonMessage() { return this._driveLesson.driveLessonMessage; }
  set driveLessonMessage(value) { this._driveLesson.driveLessonMessage = value; }
  get driveLessonBriefing() { return this._driveLesson.driveLessonBriefing; }
  set driveLessonBriefing(value) { this._driveLesson.driveLessonBriefing = value; }
  get driveLessonBoardOpen() { return this._driveLesson.driveLessonBoardOpen; }
  set driveLessonBoardOpen(value) { this._driveLesson.driveLessonBoardOpen = value; }
  get driveLessonRadioText() { return this._driveLesson.driveLessonRadioText; }
  set driveLessonRadioText(value) { this._driveLesson.driveLessonRadioText = value; }
  get _driveLessonUi() { return this._driveLesson._driveLessonUi; }
  set _driveLessonUi(value) { this._driveLesson._driveLessonUi = value; }
  get _driveLessonPreparing() { return this._driveLesson._driveLessonPreparing; }
  set _driveLessonPreparing(value) { this._driveLesson._driveLessonPreparing = value; }

  drivingLessonsAvailable(...args) { return this._driveLesson.drivingLessonsAvailable(...args); }
  driveLessonProps(...args) { return this._driveLesson.driveLessonProps(...args); }
  driveLessonBoardProps(...args) { return this._driveLesson.driveLessonBoardProps(...args); }
  openDrivingLessons(...args) { return this._driveLesson.openDrivingLessons(...args); }
  startLesson(...args) { return this._driveLesson.startLesson(...args); }
  nextLessonAttempt(...args) { return this._driveLesson.nextLessonAttempt(...args); }
  chooseLessonStep(...args) { return this._driveLesson.chooseLessonStep(...args); }
  lessonEscape(...args) { return this._driveLesson.lessonEscape(...args); }
  handleLessonAction(action) { return this._driveLesson.handleLessonAction(action); }
  leaveLesson(...args) { return this._driveLesson.leaveLesson(...args); }
  retryLessonSave(...args) { return this._driveLesson.retryLessonSave(...args); }
  playDriveLessonCue(...args) { return this._driveLesson.playDriveLessonCue(...args); }
  getDriveLessonGhost(...args) { return this._driveLesson.getDriveLessonGhost(...args); }
  _driveLessonEvent(...args) { return this._driveLesson._driveLessonEvent(...args); }
  _clearDriveLesson(...args) { return this._driveLesson._clearDriveLesson(...args); }
  _sayDriveLesson(...args) { return this._driveLesson._sayDriveLesson(...args); }

  _prepareDriveLessonRace(ownerId) {
    this._runPlayerId = ownerId; this.runId = null; this._cupRace = null;
    this.ghostRecorder = this.ghostRecord = this.ghostPose = this.grandPrixLapRecorder = this.lapTelemetryRecorder = null;
    this.ghostStatus = 'none'; this.autopilot = false;
    this.keys = {}; this._resetKeyboardInput(); this._stepAccumulator = 0;
  }
  _setDriveLessonPaint(car) {
    this._racePaint = getPaintAppearance(this.profile, car, {muddyHollowEnabled: true,
      yetiEnabled: this._switches().enabled('yeti'), labEnabled: this._switches().enabled('lab'),
      deepEnabled: this._switches().enabled('the-deep'), wastelandTownEnabled: this._switches().enabled('wasteland-town')});
    this._racePaintCar = car;
  }

  // ---- The Kogane Invitation (STORY-KOGANE-HOOKS; docs/story/kogane-invitation.md) --------------------------------
  // Everything here waits for the kogane-invitation switch and its partners. With it off nothing below changes anything.
  _storyOn(){return this._switches().enabled('kogane-invitation')===true;}
  // The story shows only when the switch and the features it uses are on, the player owns Kogane Pass, and the save is not from a newer game.
  _storyAvailable(){
    const flags=this._switches();
    return !!this.player&&this._storyOn()&&['kogane-pass','nissan-skyline','helicopter','pilot-map','driving-lessons'].every(name=>flags.enabled(name)===true)&&
      isCourseUnlocked(this.profile,'kogane-pass')&&koganeStep(this.profile)!==null;
  }
  koganeStepNow(){return this._storyAvailable()?koganeStep(this.profile):null;}
  // The road the Night Duel runs on: the Night version, or the day road while the Night version is not built.
  _storyCourseId(){return COURSE.some(course=>course.id===KOGANE_DUEL_COURSE)?KOGANE_DUEL_COURSE:'kogane-pass';}
  // The plain object the Story card and the other screens draw from (docs/story/kogane-invitation.md 12.1).
  storyProps(key='kogane'){
    if(key==='water')return this._waterRoad().props(this.isYardHomeActive()?'yard':'menu');
    if(key==='ember'){
      // RUN-GAS: the gas run's entry needs its own switch as well as the Everburn's, and the sixth job won.
      const runs=this._switches().enabled('scablands-runs')===true;
      return emberStoryProps(this.profile,{available:this._switches().enabled('story-everburn')===true&&this.wastelandUnlocked(),runs,
        runPay:runs?{...Object.fromEntries(GAS_RUN_ROADS.map(road=>[road,gasRunPay(road,this.cpuDifficulty)])),battle:fieldBattlePay(this.cpuDifficulty)}:{}});
    }
    const none={available:false,step:null,read:false,steps:[],fireClosed:null,skylineOwned:false,lead:''};
    if(!this._storyAvailable())return none;
    const profile=this.profile,step=koganeStep(profile),k=storyOf(profile).kogane,won=typeof k.duel==='string';
    const carryDone=heliOf(profile).lessons.carry===true;
    const state=(done,open)=>done?'done':open?'open':'locked';
    const steps=[
      {id:'lesson',state:state(k.lesson===true,true),note:'',button:''},
      {id:'supplies',state:state(k.supplies===true,k.lesson===true),button:'',
        note:k.lesson===true&&k.supplies!==true&&!carryDone?"Finish Brian's flying lessons at the helipad first, then take the job.":''},
      {id:'duel',state:state(won,k.supplies===true),note:'',button:''},
      {id:'ana',state:state(k.ana===true,won),note:'',button:''},
    ];
    const fireOn=this._fireOn(),closed=fireOn&&courseClosed(profile,'kogane-pass',undefined,{enabled:true});
    return {available:true,step,read:k.read===true,steps,
      fireClosed:closed?{days:Math.max(1,CLOSURE.closedDays-daysSinceBurn(profile,'kogane-pass'))}:null,
      skylineOwned:isCarUnlocked(profile,KOGANE_SKYLINE),lead:k.ana===true?STORY_LEAD_LINE:''};
  }
  // Opening the Story card reads the letter. Only the red dot goes away.
  openStory(key='kogane'){
    if(key==='water')return this._waterRoad().open();
    if(key==='ember'){if(this._switches().enabled('story-everburn')!==true)return false;const marked=markEmberRead(this.profile);if(marked.ok&&marked.changed){this.profile=marked.profile;this._saveProfile();}return marked.ok;}
    if(this.duel.state.status!=='menu'||!this._storyAvailable())return false;
    this._refreshPlayer();
    const read=readKoganeLetter(this.profile);
    if(!read.ok)return false;
    if(read.changed){this.profile=read.profile;this._saveProfile();}
    return true;
  }
  // "Race Daichi": fills the setup (the Night road, Rival Duel, the level already chosen) and marks it as the story's race.
  // The player still presses START. Changing the road, the mode or the rival before then cancels the mark.
  startStoryDuel(){
    if(this.duel.state.status!=='menu'||!this._storyAvailable())return false;
    this._refreshPlayer();
    if(!['duel','ana','done'].includes(koganeStep(this.profile)))return false;
    const courseId=this._storyCourseId(),stage=COURSE.find(course=>course.id===courseId);
    if(!stage||!isCourseUnlocked(this.profile,stage)||this._fireClosedRefused(stage))return false;
    this._storyPending=null;
    this.setRaceSettings({eventId:courseId,mode:'duel'});
    this._storyPending={courseId};
    return true;
  }
  // Whether a start is the story's race: asked for by the Story card (pending) or by a restart of it (`story` in the options).
  _storyRunFor(stage,options){
    if(!this._storyAvailable())return null;
    const explicit=options.story===KOGANE_DUEL_MARK;
    if(!explicit&&!(this._storyPending&&options.story===undefined&&this._storyPending.courseId===stage.id))return null;
    if(stage.id!==this._storyCourseId()||(options.mode??this._raceSettings.mode)!=='duel')return null;
    if(!['duel','ana','done'].includes(koganeStep(this.profile)))return null;
    const level=['easy','medium','hard'].includes(options.cpuDifficulty)?options.cpuDifficulty:this.cpuDifficulty;
    return koganeDuelStart(level)?{level}:null;
  }
  // The story's words: a caption through the radio (the click and hiss of the lessons' radio), no voice file.
  _storyRadioNow(){
    return this._storyRadio??=createStoryRadio({
      getChain:()=>{
        if(!this.audio.context)return null;
        try{
          this.audio._syncMixer?.();
          const target=this.audio.mixer?.output('interface.bonus')||this.audio.buses?.voice||this.audio.master;
          return this._storyRadioChain??=createRadioChain(this.audio.context,target);
        }catch{return null;}
      },
      show:(id,text,readMs,controlText)=>{this.storyCaption={id,text,readMs,...(controlText && {controlText})};this.duel.emit({storyCaption:id});},
      hide:id=>{if(this.storyCaption?.id===id){this.storyCaption=null;this.duel.emit({storyCaption:null});}},
      isMuted:()=>this._storyQuiet===true||!this.audio.context||this.audio.muted===true||this.audio.paused===true,
      schedule:(callback,ms)=>this._storyTimer(callback,ms),cancel:handle=>this._storyUntimer(handle)});
  }
  _storyTimer(callback,ms){return setTimeout(callback,ms);}
  _storyUntimer(handle){clearTimeout(handle);}
  // `quiet`: words only, so a caption does not talk over a recorded line.
  _storySay(id,{quiet=false}={}){
    if(!this._storyOn()&&!this._waterRoad().on())return false;
    this._storyQuiet=quiet;
    try{return this._storyRadioNow().say(id);}finally{this._storyQuiet=false;}
  }
  // The finished-step chime (interface.bonus), once per step.
  _storyBonus(){if(this.audio.context&&!this.audio.muted)this.audio._playCue?.('interface.bonus');}
  // The Kogane opening caption is quiet so Brian's recorded lesson intro can play.
  _storyLessonStarted(lessonId, courseId) {
    if (this._storyOn() && lessonId === 'corner' && courseId === 'kogane-pass' &&
        ['invite', 'lesson'].includes(this.koganeStepNow())) this._storySay('story.kogane.brian.intro', {quiet: true});
  }
  // Either scored pass on the Kogane row marks the story step in the same profile change.
  _storyLessonPass(result, completion) {
    if (!this._storyAvailable() || completion.id !== 'corner' || completion.courseId !== 'kogane-pass' ||
        (completion.stage !== 'your-turn' && completion.stage !== 'beat')) return null;
    const marked=markKoganeLesson(result.profile);
    return marked.ok&&marked.changed?{profile:marked.profile}:null;
  }
  // The chime and Brian's caption once the story pass is saved.
  _storyLessonSaid(){
    this._storyBonus();
    this._storySay('story.kogane.brian.pass');
  }
  // The next time the main menu opens after the win, Ana calls (once; her mark rises as she starts).
  storyMenuOpened(){
    if(!this._storyAvailable()||koganeStep(this.profile)!=='ana')return false;
    const marked=markKoganeAna(this.profile);
    if(!marked.ok||!marked.changed)return false;
    this.profile=marked.profile;this._saveProfile();
    this._storyBonus();
    this._storyQuiet=false;
    return this._storyRadioNow().sayAna();
  }
  // The story's captions stop when the player leaves for a race, a flight or a lesson.
  _storyLeave(){this._cancelStoryThanks();this._storyRadio?.leave();this.storyCaption=null;}
  // Daichi's thanks waits 3.2 s after the crate is down; leaving the flight (or the game) before then drops it.
  _cancelStoryThanks(){if(this._storyThanks!=null){this._storyUntimer(this._storyThanks);this._storyThanks=null;}}

  // ---- The Water Road (WATER-HOOKS; docs/story/wasteland-water-road.md) ------------------------------------------------
  // Everything here waits for the water-road switch and its partners (src/story/water-road.js). With it off nothing changes.
  _waterRoad(){return this._water??=createWaterRoad(this);}
  // A chapter's button on the Story card or the Story Wall: fills the setup, opens the Scrapdome panel or starts the fight.
  waterStep(id){return this._waterRoad().step(id);}
  everburnStep(id){
    if(this._switches().enabled('story-everburn')!==true||!this.wastelandUnlocked())return false;
    const props=emberStoryProps(this.profile,{available:true});
    if(id==='read'){const marked=markEmberRead(this.profile);if(!marked.ok)return false;this.profile=marked.profile;this._saveProfile();return true;}
    const index=EMBER_JOBS.indexOf(id),open=props.steps.find(step=>step.id===id);
    if(index<0||open?.state!=='open'||props.read!==true)return false;
    return this.startArenaEvent({venueId:'scablands',mode:'world-job',job:EVERBURN_JOBS[index]});
  }
  // The Tin Town notice board (the Story Wall's "Take job"): a side job starts exactly as a story job does, in the same world-job mode.
  // It is on the board once the second story job is won, and it stays on the board: nothing about it is written to the save except the
  // scrap the settlement pays for any finished world job.
  _sideJobOpen(job){
    const props=emberStoryProps(this.profile,{available:true});
    return props.read===true&&props.sideJobs.some(item=>`everburn-${item.id}`===job?.id);
  }
  everburnSideJob(key){
    if(this._switches().enabled('story-everburn')!==true||!this.wastelandUnlocked())return false;
    const job=sideJobOf(key);
    if(!job||!this._sideJobOpen(job))return false;
    return this.startArenaEvent({venueId:'scablands',mode:'world-job',job});
  }
  // Leaving a world job that is still in play, from the pause screen's BACK TO THE YARD: the game's own resume clears the pause, then the job
  // ends as left (nothing is paid) and its results screen, with TRY AGAIN and BACK TO THE YARD, shows at once.
  // One press of BACK TO THE YARD ends a town drive and reaches the yard (a town drive has no result page worth reading).
  leaveTownDrive(){
    const state=this.duel.state;
    if(state.arena?.worldJob?.definition?.kind!=='town-drive'||state.status==='arena_result'||!this.leaveWorldJob())return false;
    return this.returnToYard();
  }
  leaveWorldJob(){
    const state=this.duel.state;
    if(state.arena?.mode!=='world-job'||state.status==='arena_result')return false;
    this.resume();
    finishArenaEvent(this.duel,'job-quit','raiders');
    return true;
  }
  startNight1() {
    if (!this.isYardHomeActive() || this._switches().enabled('story-choices') !== true) return false;
    this._refreshPlayer();
    return this._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0,
      job: night1Job(this.seed, {dotFriend: ['Friendly', 'Sworn'].includes(savedLedger(this.profile)?.words.dot)})});
  }
  startNight2() {
    if (!this.isYardHomeActive() || this._switches().enabled('story-choices') !== true) return false;
    this._refreshPlayer();
    return this._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0,
      job: night2Job(this.seed, {washFight: this._switches().enabled('road-riders'), saved: savedLedger(this.profile)})});
  }

  // OPEN-SHARED: out in the open with no mission (docs/story/open-scablands.md, section 14).
  startOpenRoam(vehicle) {
    if (!this.isYardHomeActive() || this._switches().enabled('story-choices') !== true) return false;
    const flags = this._switches();
    if (flags.enabled('save-points') !== true) return this._startOpenRoam(vehicle);
    const savedProfile = this._savedOpenRoamProfile();
    if (!savedProfile || !this._canTakeOpenVehicle(vehicle, savedOpenRecord(savedProfile)?.home)) return false;
    const point = savedRoamPoint(savedOpenRecord(savedProfile), flags);
    if (!point) return this._startOpenRoam(vehicle, {savedProfile});
    this._openRoamReturn = {ownerId: this.player.id, yard: this.duel.state.hiddenRoadJourney, vehicle, point};
    return true;
  }
  openRoamReturnPrompt() {
    const pending = this._openRoamReturn;
    return pending?.ownerId === this.player.id && pending.yard === this.duel.state.hiddenRoadJourney &&
      this.isYardHomeActive() && this._switches().enabled('save-points') === true ? pending.point : null;
  }
  chooseOpenRoamReturn(choice) {
    if (!this.openRoamReturnPrompt() || !['saved', 'tin-town', 'cancel'].includes(choice)) return false;
    const {vehicle, point} = this._openRoamReturn;
    this._openRoamReturn = null;
    if (choice === 'cancel') return true;
    const savedProfile = this._savedOpenRoamProfile();
    if (!savedProfile) return false;
    const arrival = savedRoamPoint(savedOpenRecord(savedProfile), this._switches());
    if (arrival?.id !== point.id) return false;
    const started = this._startOpenRoam(vehicle, {savedProfile, arrival: choice === 'saved' ? arrival : null});
    if (started) playLedgerChoice(this.audio);
    return started;
  }
  _savedOpenRoamProfile() {
    const {status, registry} = readPlayerRegistry();
    // Player 1 can still have a career in the old, single-player key.
    const players = status === 'absent' ? loadPlayers() : registry;
    if (players?.activePlayerId !== this.player.id) return null;
    const owner = activePlayer(players);
    return wastelandUnlocked(owner.profile) ? owner.profile : null;
  }
  restartOpenRoamFromSave() {
    const state = this.duel.state, arena = state.arena;
    if (!this.runId || arena?.mode !== 'world-job' || arena.result?.openExit ||
        this._runPlayerId !== this.player.id || state.playerId !== this._runPlayerId ||
        this._switches().enabled('story-choices') !== true) return false;
    const savedProfile = this._savedOpenRoamProfile();
    if (!savedProfile) return false;
    const open = savedOpenRecord(savedProfile);
    const definition = arena.worldJob.definition;
    const roam = definition.id === OPEN_ROAM_ID ? definition : null;
    const vehicle = roam?.open.world.timberOuting ? 'timber' : roam?.vehicle;
    return this._startOpenRoam(this._canTakeOpenVehicle(vehicle, open?.home) ? vehicle : undefined,
      {savedProfile, arrival: savedRoamPoint(open, this._switches()), replaceOpenRun: true});
  }
  _canTakeOpenVehicle(vehicle, home) {
    if (vehicle === undefined) return true;
    if (this._switches().enabled('home-ground') !== true || !home) return false;
    if (vehicle === 'flatbed') return true;
    if (vehicle === 'timber' || vehicle === 'drill') return !!home.builds?.some(row => row.kind === 'coop' && row.stage === 4);
    return vehicle === 'excavator' && !!(home.builds?.some(row => row.kind === 'tank' && row.stage === 4) ||
      home.piles?.some(pile => pile.building.kind === 'tank'));
  }
  _startOpenRoam(vehicle, {savedProfile, arrival, replaceOpenRun = false} = {}) {
    this._refreshPlayer();
    const profile = savedProfile ?? this.profile;
    // HOME-GROUND-9: use the existing flatbed outing, with a request for its home part.
    const timberOuting = vehicle === 'timber';
    if (!this._canTakeOpenVehicle(vehicle, savedOpenRecord(profile)?.home)) return false;
    if (timberOuting) vehicle = 'flatbed';
    const routineRoads = night2Banked(savedLedger(profile)) && this.gasRunAvailable(profile) ?
      (emberBattleOpen(profile) ? ['long'] : GAS_RUN_ROADS) : [];
    // HOME-GROUND-2: the one reading of the laptop's clock for the player's ground, as the outing opens.
    const homeClock = this._switches().enabled('home-ground') === true ? Date.now() / 1000 : undefined;
    const job = openRoamJob(profile, this.seed, {
      playerName: this.player.name, legacyHandRuns: emberRuns(profile), routineRoads, homeClock, vehicle, arrival,
      ...(timberOuting ? {timberOuting: true} : {}),
    });
    if (!this._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job, replaceOpenRun})) return false;
    const worldJob = this.duel.state.arena.worldJob;
    if (savedProfile) worldJob.savedOpenAtStart = {ledger: savedLedger(profile), open: savedOpenRecord(profile)};
    if (arrival) worldJob.savePointVisit = {id: arrival.id, retryAt: 0, saved: true};
    return true;
  }
  // A gas run starts again on its road, a notice-board job by its board name, a story job by its number.
  worldJobAgain(){
    const arena = this.duel.state.arena;
    if (arena?.worldJob?.night1) return this.restart();
    if (arena?.worldJob?.definition.id === OPEN_ROAM_ID && !arena.result?.openExit &&
        this._switches().enabled('save-points') === true) return this.restartOpenRoamFromSave();
    this.leaveWorldJob();
    const state = this.duel.state, job = state.arena?.worldJob, result = state.arena?.result;
    const definition = job?.definition;
    if(!definition)return false;
    if (job.night2) return this._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0,
      job: night2Job(definition.seed, {saved: definition.openingLedger ?? null,
        washFight: definition.steps.some(step => step.id === 'wash-fight')})});
    if (definition.id === OPEN_ROAM_ID) {
      if (result?.openSaveIssue && !this._settleArenaResult({result}, state)) return false;
      if (result?.openExit?.to === 'gas-run') return this.gasRun(result.openExit.road);
      return this._startOpenRoam();
    }
    const toHearth = definition.routineRun && result?.winnerId === 'player';
    if ((job.gasSettlementPending || (toHearth && result.routineSaveIssue)) &&
        !this._settleArenaResult({result}, state)) return false;
    if (toHearth) return this._startOpenRoam();
    if(definition.run===true)return this.gasRun(definition.road);
    if(definition.kind==='town-job')return this._townJob?this.startTownJob(this._townJob.town,definition.id,{previousJob:job}):false; // TOWN-HAUL-JOB
    const side=sideJobKey(definition);
    if(side)return this.everburnSideJob(side);
    if(definition.steps?.some(step=>step.kind==='rider-fight') && !EVERBURN_JOBS.some(job=>job.id===definition.id))
      return this._startArenaFight({venueId:'scablands',mode:'world-job',opponents:0,job:definition});
    const id=EMBER_JOBS[definition.number-1];
    return id?this.everburnStep(id):false;
  }
  // RUN-GAS: the gas run needs both switches (the run's own and the Everburn's) and the sixth Everburn job won.
  gasRunAvailable(profile = this.profile){
    return this._switches().enabled('scablands-runs')===true&&this._switches().enabled('story-everburn')===true&&wastelandUnlocked(profile)&&
      EMBER_JOBS.every(id=>(emberOf(profile).jobs??[]).includes(id));
  }
  // A road button on the Story Wall's gas run: Big Bess drives from the well to Tin Town by that road ('long' or 'boneyard').
  gasRun(road){
    if(!this.gasRunAvailable()||!GAS_RUN_ROADS.includes(road))return false;
    // FIELD-BATTLE-ASH: at War party, while the furnace is alive, the Boneyard road is the battle (four shares), not an ordinary run.
    // Once the furnace is dead a Boneyard run is the ordinary run again, with the wreck on the road.
    const tracksRoutine = this._switches().enabled('story-choices') === true;
    if (tracksRoutine) {
      this._refreshPlayer();
      if (!this.gasRunAvailable()) return false;
    }
    const runs=emberRuns(this.profile),difficulty=this.cpuDifficulty;
    const battle = road === 'boneyard' && emberBattleOpen(this.profile);
    let routineRun = null, atStart = null, savedAtStart = null;
    if (tracksRoutine && !battle && night2Banked(savedLedger(this.profile))) {
      atStart = {...worldForProfile(this.profile, this.seed), legacyHandRuns: runs};
      const record = routineFor(atStart), night = atStart.ledger.night;
      if (record.deliveredNight === night || (!outingAvailable(atStart) && record.handNight !== night)) return false;
      const passenger = record.lessonPending ? learnerOf(GAS_ROUTINE, record.learner) : null;
      routineRun = {night, passenger: passenger ? {id: passenger.id, name: passenger.name} : null};
      savedAtStart = {ledger: savedLedger(this.profile), open: savedOpenRecord(this.profile)};
    }
    const job = battle ? fieldBattleJob({runs,difficulty}) :
      gasRunJob({road,feud:emberFeud(this.profile),runs,difficulty,furnaceDead:emberFurnaceDead(this.profile),routineRun});
    const started = this.startArenaEvent({venueId:'scablands',mode:'world-job',job});
    if (started && savedAtStart) {
      const keep = this.duel.state.arena.worldJob;
      keep.savedRoutineAtStart = savedAtStart;
      // A trip takes the outing when Bess leaves, even if the game closes
      // before an arrival. Retry a refused reservation with the delivery.
      const registry = loadPlayers(), owner = activePlayer(registry);
      if (owner.id !== this._runPlayerId || this.profileSaved === false) return started;
      const reserved = settleOpenWorld(owner.profile, reserveOuting(takeHandRun(atStart)), {atStart, savedAtStart});
      if (reserved.ok && reserved.changed) {
        const candidate = replacePlayerProfile(registry, owner.id, reserved.profile);
        if (savePlayers(candidate)) {
          this._adoptWarlordRegistry(candidate, true);
          keep.savedRoutineAtStart = {ledger: savedLedger(this.profile), open: savedOpenRecord(this.profile)};
        }
      }
    }
    return started;
  }
  // Another mode or venue picked in the yard's Scrapdome panel cancels a story game.
  waterArenaChoice(choice){this._water?.arenaChoice(choice);}
  // The water works' stage in the yard: chapters done, 0 to 8, or null while the story is not shown. Read only.
  waterYardStage(){
    return this._waterRoad().stage();
  }
  // BOWL-REX-FIGHT: the Scrapasaurus lies in the yard's car park once night five is won. Read only.
  bowlRexInYard(){return this._switches().enabled('titan-bowl')===true&&rexInTheYard(this.profile);}
  _waterArenaSettled(state){
    const arena=state?.arena,result=arena?.result;
    // WATER-SCREENS: the results say which chapter is done; Vesper speaks after the Baron. Only the warlord's first defeat
    // (the settlement's own firstWin, which reads every saved form of a defeat); a rematch says neither.
    if(arena?.mode!=='warlord'||result?.winnerId!=='player'||result.settlementSaved!==true||result.firstWin!==true||
      result.waterChapter||!this._waterRoad().available())return;
    result.waterChapter=arena.warlordId;
    if(arena.warlordId==='blackiron')this._storySay('story.water.vesper.8');
    // WARLORD-NINE: a warlord with its own lines after the first defeat (Magnus, then Hollis).
    else{this._storyQuiet=false;this._storyRadioNow().saySequence('water',`won-${arena.warlordId}`);}
  }
  _waterYardArrived(){
    if(!this._waterRoad().yardArrived())return false;
    this._storyQuiet=false;
    return this._storyRadioNow().saySequence('water','end');
  }

  startCampaign(options = {}) {
    if(this.duel.drivingLesson)this._clearDriveLesson();
    this._refreshPlayer();
    const stageIndex=Math.max(0,Math.min(COURSE.length-1,Math.floor(options.startStage??this.menuStage))),stage=COURSE[stageIndex];
    if(stage.bowl){this.courseAccessMessage='The Bowl is open only on Show Night, so press SHOW NIGHT to go there.';return false;} // BOWL-HOOKS: its ramps are for trucks
    if(!isCourseUnlocked(this.profile,stage)){this.courseAccessMessage='Unlock this course with credits before starting.';return false;}
    this.courseAccessMessage='';
    this.helpVisible=false;
    this._settleAbandoned();
    const selectedCar=options.car||this.duel.state.car;
    if(CARS[selectedCar]?.workshop&&!this._switches().enabled('wasteland-cars'))return false;
    // The Workshop's machines work in the Wasteland; they do not race the courses (Kyle, 27 November 2026).
    if(CARS[selectedCar]?.workshop){this.courseAccessMessage=`The ${CARS[selectedCar].name} is a Wasteland work machine, so choose a car from the garage to race.`;return false;}
    const car=isCarUnlocked(this.profile,selectedCar)?selectedCar:'falcone_f42';
    if(this._airOnlyRefused(car,stage.id))return false;
    if(this._fireClosedRefused(stage))return false;
    this.duel.clearDeep(); // DEEP-EXPLORER: flush the old owner's chart before replacing runId/snapshot
    const driverId=isDriverUnlocked(this.profile,options.driverId)?normalizeDriverId(options.driverId):getEquippedDriverId(this.profile);
    const explicitSeed=Number.isSafeInteger(options.seed)?options.seed>>>0:null;
    // Keep legacy headless callers that set duel.seed before their first start.
    const legacySeed=this.duel.state.status==='menu'&&this.duel.seed!==this.seed?this.duel.seed>>>0:null;
    const selectedSeed=isRouteVariant(options.routeVariant)?getRouteVariant(options.routeVariant).seed:explicitSeed??legacySeed??this.getMenuSeed(stageIndex);
    this.seed=supportsRouteVariants(stage)?selectedSeed:1989;
    this._racePaint=getPaintAppearance(this.profile,car,{muddyHollowEnabled:true,yetiEnabled:this._switches().enabled('yeti'),labEnabled:this._switches().enabled('lab'),deepEnabled:this._switches().enabled('the-deep'),wastelandTownEnabled:this._switches().enabled('wasteland-town')});this._racePaintCar=car;this._raceRoof=getRoadRoofLook(this.profile,car,{yetiEnabled:this._switches().enabled('yeti')});
    this.runId=globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this._settledMuddyHollowDeparture = null;
    this._stageStartCrashes=0;
    this._campaignStart=stageIndex;this._runPlayerId=this.player.id;
    // STORY-KOGANE-HOOKS: the Night Duel. The story's settings replace the options (Daichi, one rival, the level); any other start drops the mark.
    const storyRun=this._storyRunFor(stage,options);
    if(storyRun)options={...options,...koganeDuelStart(storyRun.level)};
    else if(options.story!==undefined)options={...options,story:undefined};
    this._storyPending=null;this._storyLeave();
    this.cpuDifficulty=['easy','medium','hard'].includes(options.cpuDifficulty)?options.cpuDifficulty:this.cpuDifficulty;
    const mode=isSummitAttack(stage)?'timetrial':stage.practice||['chase','drift','checkpoint'].includes(stage.kind)||stage.stuntTrial?'duel':options.mode??this._raceSettings.mode;
    const yetiSeed=(stage.id==='summit-run'||isSummitAttack(stage))&&this._switches().enabled('summit-run')&&this._switches().enabled('yeti')
      ?hash32(this.seed,this.runId):undefined;
    const difficulty=options.difficulty??this.duel.state.difficulty;
    const laps=isSummitAttack(stage)?1:this.getLapChoice(stageIndex,mode,options.laps);
    if(this._switches().enabled('lap-choice')&&supportsLapChoice(stage,mode))
      this._lapChoices.set(this._lapChoiceKey(stageIndex,mode),laps);
    let rival=isSummitAttack(stage)?null:Object.hasOwn(options,'rival')?options.rival:this._raceSettings.rival;
    if(CARS[rival?.car]?.workshop)rival=null;
    const cupState=normalizeCups(this.profile.cups),cupRun=cupState.version===1?cupState.active:null;
    const cupRound=this.cupsAvailable()&&cupRun?.ownerId===this.player.id&&mode==='grandprix'&&
      CUPS.find(cup=>cup.id===cupRun.cupId)?.events[cupRun.results.length]===stage.id&&
      cupRun.car===car&&cupRun.cpuDifficulty===this.cpuDifficulty&&cupRun.difficulty===difficulty&&
      options.qualifying!==true&&(options.fieldSize==null||options.fieldSize===7);
    if(cupRound)options={...options,fieldSeed:cupRun.fieldSeed,fieldSize:7};
    // A new field seed for every Grand Prix, so the same circuit does not always play out the same way.
    if(mode==='grandprix'&&options.fieldSeed==null)options={...options,fieldSeed:Math.floor(Math.random()*4294967296)>>>0};
    // Winter tyres count only where there is snow or ice to use them on.
    const tyre=options.tyre==='winter'&&courseHasWinterSurfaces(stage)?'winter':'summer';
    // Daichi is the story's rival, never the player's own saved setup.
    this._rememberRaceSettings({eventId:stage.id,mode,difficulty,car,rival:storyRun?this._raceSettings.rival:rival,tyre,cpuDifficulty:this.cpuDifficulty,routeVariant:supportsRouteVariants(stage)?getRouteVariantForSeed(this.seed)?.id??this.menuRouteId:this.menuRouteId});
    this.menuStage=stageIndex;this.menuCar=car;
    this.audio.unlock();
    this.audio.setPaused(false);
    this.keys = {};
    this._resetKeyboardInput();
    this._stepAccumulator = 0;
    this._scriptedCrashDone = false;
    const waterLine = this._waterRoad().raceStarted({stage, mode, runId: this.runId, rematch: options.waterRematch === true});
    const waterRoad = this._waterRoad().run?.mark ?? null;
    this.duel.startCampaign({...options,waterRoad,...(isSummitAttack(stage)?{opponentCount:0,qualifying:false}:{}),laps,tyre,yetiSeed,weaponLevels:getProfileWeapons(this.profile).levels,
      arsenalRank:this.profile.wasteland?.rank||1,
      weaponLoadout:this.wastelandUnlocked()?getCarLoadout(this.profile,this._arsenalOptions()):undefined,
      combatArmorKit:this.wastelandUnlocked() ? this._combatArmorKit(car) : null,
      combatCarbonPlates:this.wastelandUnlocked() && carbonPlatesOwned(this.profile,this._switches()),
      combatRoofLook:this.wastelandUnlocked() ? getEquippedRoofLook(this.profile, car) : null,
      crewId:this.wastelandUnlocked()?selectedCrewId(this.profile,{warlordCardsEnabled:this._switches().enabled('warlord-cards') && this._switches().enabled('crew-gear')}):undefined,
      discoveredGate:this.getHiddenRoadDiscovery().discoveredGate,
      muddyHollowHubcaps:this.profile.wasteland?.muddyHollow?.hubcaps,
      deepKit:this.getDeepDiscovery().kit===true,deepFound:Object.freeze([...(this.getDeepDiscovery().found||[])]),deepSave:this.profile.deep??null,
      tune:this._labTuneOf(car), // LAB-TUNE
      rival,seed:this.seed,mode,difficulty,car,driverId,startStage:this._campaignStart,upgrades:getUpgradeLevels(this.profile,car),cpuDifficulty:this.cpuDifficulty,playerId:this.player.id});
    this._cupRace=cupRound&&this.duel.state.mode==='grandprix'&&this.duel.state.field?.size===8
      ?{seriesId:cupRun.id,ownerId:this.player.id,runId:this.runId,state:this.duel.state}:null;
    this._storyRace=storyRun?{runId:this.runId,level:storyRun.level}:null;
    if(storyRun){levelStart(this.duel);this._storySay('story.kogane.daichi.grid');}
    // WATER-HOOKS: a Water Road race, asked for by the Story card (or a restart of one), and its radio line.
    // The line waits for GO: while the road loads the player cannot see it yet.
    this._waterStartLine=waterLine;
    return true;
  }
  nextStage(){
    const state=this.duel.state;if(state.status!=='stage_result')return false;
    const next=!COURSE[state.stageIndex]?.kind?COURSE[state.stageIndex+1]:null;
    this._refreshPlayer();
    if(next&&!next.kind&&!isCourseUnlocked(this.profile,next)){this.courseAccessMessage=`Unlock ${next.name} from the menu to continue. Completed race credits are safe.`;return false;}
    this.courseAccessMessage='';
    if(next)this.duel._requestedLaps=this.getLapChoice(state.stageIndex+1,state.mode);
    this.duel.nextStage();return true;
  }
  _lapChoiceKey(stageIndex,mode){return `${this.player.id}|${COURSE[stageIndex]?.id}|${mode}`;}
  getLapChoice(stageIndex=this.menuStage,mode=this._raceSettings.mode,requested){
    return chosenRaceLaps(COURSE[stageIndex],mode,requested??this._lapChoices?.get(this._lapChoiceKey(stageIndex,mode)),this._switches().enabled('lap-choice'));
  }
  setLapChoice(laps){
    const {startStage,mode}=raceSettingsChoices(this._raceSettings);
    if(this.duel.state.status!=='menu'||!this._switches().enabled('lap-choice')||!supportsLapChoice(COURSE[startStage],mode))return false;
    this._lapChoices.set(this._lapChoiceKey(startStage,mode),this.getLapChoice(startStage,mode,laps));
    return this.getRaceChoices();
  }
  getRaceChoices(){
    const choices=raceSettingsChoices(this._raceSettings);
    if(this._switches().enabled('lap-choice')&&supportsLapChoice(COURSE[choices.startStage],choices.mode))
      choices.laps=this.getLapChoice(choices.startStage,choices.mode);
    return choices;
  }
  _restoreRaceSettings({defaultsOnly=false,overrides={},customSeed=null}={}){
    const saved=defaultsOnly?DEFAULT_RACE_SETTINGS:this.profile.raceSettings||this._legacyRaceDefaults;
    this._applyRaceSettings(normalizeRaceSettings({...saved,...overrides},this.profile),customSeed);
  }
  _applyRaceSettings(settings,customSeed=this._customMenuSeed){
    if(CARS[settings.car]?.workshop&&!this._switches().enabled('wasteland-cars'))settings={...settings,car:'falcone_f42'};
    if(CARS[settings.rival?.car]?.workshop)settings={...settings,rival:null};
    this._footCameraMode=settings.footCamera;
    this._raceSettings=settings;this.menuStage=raceSettingsStage(settings);this.menuCar=settings.car;this.menuRouteId=settings.routeVariant;this._customMenuSeed=customSeed;
    this.cpuDifficulty=settings.cpuDifficulty;this.ghostEnabled=settings.ghostEnabled;this.lightingMood=settings.lightingMood;
    this.seed=this.getMenuSeed();this.duel.seed=this.seed;this.duel.carKey=settings.car;this.duel.difficultyKey=settings.difficulty;
    Object.assign(this.duel.state,{seed:this.seed,car:settings.car,driverId:getEquippedDriverId(this.profile),difficulty:settings.difficulty,cpuDifficulty:settings.cpuDifficulty,mode:settings.mode});
  }
  _rememberRaceSettings(patch={}){
    const settings=normalizeRaceSettings({...this._raceSettings,routeVariant:this.menuRouteId,lightingMood:this.lightingMood,ghostEnabled:this.ghostEnabled,...patch},this.profile);
    this._raceSettings=settings;
    if(JSON.stringify(this.profile.raceSettings)!==JSON.stringify(settings)){this.profile={...this.profile,raceSettings:settings};this._saveProfile();}
    return settings;
  }
  setRaceSettings(patch={}){
    if(this.duel.state.status!=='menu'||!patch||typeof patch!=='object')return false;
    this._refreshPlayer();const values={...patch};if(Object.hasOwn(values,'startStage'))values.eventId=COURSE[values.startStage]?.id||COURSE[0].id;
    // The story's race is cancelled when the road, the mode or the rival changes, so it cannot be won by accident.
    if(this._storyPending){
      const now=this._raceSettings,rivalOf=value=>JSON.stringify(normalizeRival(value));
      if((Object.hasOwn(values,'eventId')&&values.eventId!==now.eventId)||(Object.hasOwn(values,'mode')&&values.mode!==now.mode)||
        (Object.hasOwn(values,'rival')&&rivalOf(values.rival)!==rivalOf(now.rival)))this._storyPending=null;
    }
    this._water?.settingsChanged(values,this._raceSettings); // WATER-HOOKS: another road or mode cancels a story race
    const settings=this._rememberRaceSettings(values);
    const customSeed=Object.hasOwn(values,'routeVariant')?null:this._customMenuSeed;
    this._applyRaceSettings(settings,customSeed);this.duel.emit({raceSettingsChanged:true});return this.getRaceChoices();
  }
  restart() {
    if (this.controlCourse) {
      // A mouse click on Restart clears the prompt's device; the course still knows the set it was started on.
      const id = this.controlCourse.controlCourseId, device = this.activePromptDevice ?? this.controlCourse.practiceDevice;
      this.endControlCourse();
      return this.startControlCourse(id, device);
    }
    if (this.duel.state.arena?.worldJob?.night1 && retryWorldNight1(this.duel)) {
      this.keys = {}; this._resetKeyboardInput(); this._stepAccumulator = 0;
      this.duel.setInput({throttle: 0, brake: 0, steer: 0, boost: false, interact: false});
      this.resume();
      return true;
    }
    if(this.duel.drivingLesson)return this.nextLessonAttempt();
    if(this.duel.state.bowlNight)return this.duel.retryBowlEvent(); // BOWL-HOOKS: the same event again
    // A helicopter visit has no run to restart; the pause menu leaves it.
    if (this.duel.state.status === 'heli') return false;
    if (this.duel.state.arena?.mode === 'warlord')
      return this.startWarlordFight(this.duel.state.arena.warlordId, {waterRoad: this.duel.waterRoadJob});
    if (this.duel.state.arena?.worldJob?.definition.id === OPEN_ROAM_ID &&
        this._switches().enabled('save-points') === true) return this.worldJobAgain();
    if (this.duel.state.arena) return this.startArenaEvent({
      mode: this.duel.state.arena.mode, venueId: this.duel.state.arena.venueId,
    });
    if (this.duel.state.hiddenRoadVisit) {
      this.returnToMenu();
      return this.visitWasteland();
    }
    const { mode, car, difficulty,cpuDifficulty,driverId } = this.duel.state;
    // A restart of the story's race keeps the mark (and so Daichi at the level raced); it starts level again.
    const story=this._storyRace?.runId===this.runId&&this.runId?KOGANE_DUEL_MARK:undefined;
    this.startCampaign({ mode, car, difficulty,cpuDifficulty,driverId,laps:this._lapChoices?.get(this._lapChoiceKey(this._campaignStart||0,mode)),rival:this.duel.state.rivalSettings,...(story?{story}:{}),waterRematch:this._water?.run?.kind==='race'&&this._water.run.runId===this.runId,
      opponentCount:this.duel.state.opponentCount,fieldSize:this.duel.state.opponentCount,seed:this.duel.state.seed,startStage:this._campaignStart||0 });
  }
  getMenuSeed(stageIndex=this.menuStage){return supportsRouteVariants(COURSE[stageIndex])?(this._customMenuSeed??getRouteVariant(this.menuRouteId).seed):1989;}
  // Menu views share these immutable-by-convention previews; racing always builds its own Course.
  getMenuCourse(stageIndex=this.menuStage){
    const index=Number.isInteger(stageIndex)&&COURSE[stageIndex]?stageIndex:0,seed=this.getMenuSeed(index),hiddenRoad=this._switches().enabled('hidden-road')&&!!this.player&&this.getHiddenRoadDiscovery().discoveredGate,key=`${index}:${seed}${hiddenRoad ? ':hidden-road' : ''}`;
    let course=this._menuCourses.get(key);
    if(course)this._menuCourses.delete(key);else course=new Course(COURSE[index],seed,{hiddenRoad});
    this._menuCourses.set(key,course);
    if(this._menuCourses.size>12)this._menuCourses.delete(this._menuCourses.keys().next().value);
    return course;
  }
  getMenuRouteLabel(stageIndex=this.menuStage){return supportsRouteVariants(COURSE[stageIndex])?(this._customMenuSeed!=null?'Custom route':getRouteVariant(this.menuRouteId).label):'Fixed route';}
  setRouteVariant(id){
    if(this.duel.state.status!=='menu'||!isRouteVariant(id))return false;
    this.setRaceSettings({routeVariant:id});
    try{globalThis.localStorage?.setItem(ROUTE_PREFERENCE_KEY,id);}catch{}
    this.duel.emit({routeChanged:true});return true;
  }
  getGhostRecord(options={}){
    const stageIndex=options.startStage??options.stageIndex??this.menuStage;
    if(COURSE[stageIndex]?.practice)return null;
    return findGhost(this.ghosts,this.player.id,{seed:this.getMenuSeed(stageIndex),car:this.duel.state.car,driverId:getEquippedDriverId(this.profile),difficulty:this.duel.state.difficulty,cpuDifficulty:this.cpuDifficulty,...options,stageIndex,laps:COURSE[stageIndex]?.laps||2});
  }
  getGrandPrixGhostRecord(options={}){
    if(!this._switches().enabled('grand-prix-career'))return null;
    const stageIndex=options.startStage??options.stageIndex??this.menuStage;
    const context={seed:this.getMenuSeed(stageIndex),car:this.duel.state.car,
      driverId:getEquippedDriverId(this.profile),difficulty:this.duel.state.difficulty,
      cpuDifficulty:this.cpuDifficulty,...options,stageIndex,laps:1,mode:'grandprix'};
    const saved=findGhost(this.ghosts,this.player.id,context),candidate=this.grandPrixGhostCandidate;
    const session=candidate?.key===ghostKey(this.player.id,context)?candidate:null;
    return session&&(!saved||session.timeSec<saved.timeSec)?session:saved;
  }
  getPaintPreset(car,{menu=false}={}){
    if(menu||this.duel.state.status==='menu')return getPaintAppearance(this.profile,car,
      {muddyHollowEnabled:true,yetiEnabled:this._switches().enabled('yeti'),labEnabled:this._switches().enabled('lab'),deepEnabled:this._switches().enabled('the-deep'),wastelandTownEnabled:this._switches().enabled('wasteland-town')});
    return car===this._racePaintCar?this._racePaint:null;
  }
  getRoofLook(car,{menu=false}={}){
    if(!this._switches().enabled('yeti'))return null;
    return menu||this.duel.state.status==='menu'?getRoadRoofLook(this.profile,car,{yetiEnabled:true}):
      car===this._racePaintCar?this._raceRoof:null;
  }
  selectRoofLook(car,id){
    if(this.duel.state.status!=='menu')return {ok:false,reason:'Return to the garage before changing roof looks.'};
    this._refreshPlayer();const selected=equipRoadRoof(this.profile,car,id,{yetiEnabled:this._switches().enabled('yeti')});
    if(selected.ok&&selected.profile!==this.profile){this.profile=selected.profile;this._saveProfile();this.duel.emit({garage:true});}
    return selected;
  }
  purchasePaint(car,id){return this._paintOperation(car,id,true);}
  applyPaint(car,id){return this._paintOperation(car,id,false);}
  _paintOperation(car,id,buy){
    if(this.duel.state.status!=='menu')return {ok:false,reason:'Return to the garage before changing paint.',cost:0};
    this._refreshPlayer();const result=(buy?buyPaint:equipPaint)(this.profile,car,id,
      {muddyHollowEnabled:true,yetiEnabled:this._switches().enabled('yeti'),labEnabled:this._switches().enabled('lab'),deepEnabled:this._switches().enabled('the-deep'),wastelandTownEnabled:this._switches().enabled('wasteland-town')});
    if(result.ok&&result.changed){this.profile=result.profile;this._saveProfile();this.duel.emit({garage:true,paintChanged:true});
      if(result.purchased&&car==='falcone_sirena'&&id==='restored-1966'){this._labRestoreBody=true;this.openLab();}
    }return result;
  }
  getTeamGhostRecord(options = {}) {
    if (this._switches().enabled('grand-prix') !== true) return null;
    const state = this.duel.state, stageIndex = options.startStage ?? options.stageIndex ?? this.menuStage;
    const stage = COURSE[stageIndex], mode = options.mode ?? state.mode;
    if (!stage || stage.practice || stage.closed === false || mode !== 'timetrial' || this.getIntelLevel(stage.id) < 4) return null;
    const active = state.status !== 'menu' && state.stageIndex === stageIndex;
    const seed = options.seed ?? (active ? state.seed : this.getMenuSeed(stageIndex));
    const route = telemetryRoute(stage.id, seed), reference = referenceLap(stage.id, route);
    if (!reference?.poseSamples) return null;
    const course = active ? this.duel.course : this.getMenuCourse(stageIndex);
    const laps = options.laps ?? (active ? state.lapsTotal : this.getLapChoice(stageIndex, 'timetrial'));
    const cached = this._teamGhostView;
    if (cached?.course === course && cached.reference === reference && cached.laps === laps) return cached.record;
    const record = createTeamGhost(reference, {eventId:stage.id,route,length:course.length,
      courseFingerprint:courseFingerprint(course,{route}),laps});
    this._teamGhostView = {course,reference,laps,record};return record;
  }
  getGhostChoices(options = {}) {
    return this.getTeamGhostRecord(options) ? ['off','my-best','team'] : ['off','my-best'];
  }
  getGhostChoice(options = {}) {
    if (this._switches().enabled('grand-prix') !== true) return this.ghostEnabled ? 'my-best' : 'off';
    const choice = this.profile.intel?.version === 1 ? this.profile.intel.ghostChoice : null;
    return choice === 'off' ? 'off' : choice === 'team' && this.getTeamGhostRecord(options) ? 'team' :
      choice === 'my-best' || choice === 'team' ? 'my-best' : this._raceSettings.ghostEnabled === false ? 'off' : 'my-best';
  }
  setGhostChoice(choice, options = {}) {
    if (this.duel.state.status !== 'menu' || this._switches().enabled('grand-prix') !== true)
      return {ok:false,reason:'Return to the menu before choosing a ghost.'};
    this._refreshPlayer();
    if (this.profile.intel?.version > 1 || !this.getGhostChoices(options).includes(choice))
      return {ok:false,reason:'This ghost is unavailable.'};
    const intel = this.profile.intel ?? {version:1,events:{}};
    this.profile = {...this.profile,intel:{...intel,ghostChoice:choice}};
    this.ghostEnabled = choice !== 'off';
    this._rememberRaceSettings({ghostEnabled:this.ghostEnabled});
    const saved = this._saveProfile();
    this.duel.emit({ghostChanged:true});return {ok:true,choice,saved};
  }
  cycleGhostChoice(options = {}) {
    const choices = this.getGhostChoices(options), current = this.getGhostChoice(options);
    return this.setGhostChoice(choices[(choices.indexOf(current)+1)%choices.length],options);
  }
  setGhostEnabled(enabled) {
    this._refreshPlayer();this.ghostEnabled = !!enabled;
    if (this._switches().enabled('grand-prix') === true && this.profile.intel?.version === 1 && Object.hasOwn(this.profile.intel,'ghostChoice')) {
      const intel = this.profile.intel ?? {version:1,events:{}};
      this.profile = {...this.profile,intel:{...intel,ghostChoice:enabled?'my-best':'off'}};
      this._saveProfile();
    }
    this._rememberRaceSettings({ghostEnabled:this.ghostEnabled});saveGhostEnabled(this.ghostEnabled);
    this._updateGhost(this.duel.state);this.duel.emit({ghostChanged:true});return this.ghostEnabled;
  }
  getLapTelemetry({eventId=COURSE[this.menuStage]?.id,route,courseFingerprint:fingerprint}={}){
    if(!this._switches().enabled('grand-prix'))return {lap:null,status:'off',message:''};
    const stageIndex=COURSE.findIndex(stage=>stage.id===eventId);
    const active=this.duel.state.status!=='menu'&&this.duel.state.stageIndex===stageIndex;
    const selectedRoute=route??telemetryRoute(eventId,active?this.duel.state.seed:this.getMenuSeed(stageIndex));
    if(stageIndex<0||!selectedRoute||!this.player)return {lap:null,status:'unavailable',message:'Lap comparison is unavailable for this route.'};
    if(!fingerprint){
      const course=this.duel.state.status!=='menu'&&this.duel.state.stageIndex===stageIndex?this.duel.course:this.getMenuCourse(stageIndex);
      fingerprint=courseFingerprint(course,{route:selectedRoute});
    }
    return this.lapTelemetry.best({playerId:this.player.id,eventId,route:selectedRoute,courseFingerprint:fingerprint});
  }
  _startLapTelemetry(state){
    if(this.duel.drivingLesson)return;
    this.lapTelemetryRecorder=null;
    if(!this._switches().enabled('grand-prix')||!this.runId||!this.player||
      this._runPlayerId!==this.player.id||state.playerId!==this.player.id||COURSE[state.stageIndex]?.practice||
      this.duel.course?.closed===false)return;
    this.lapTelemetryRecorder=new LapTelemetryRecorder({course:this.duel.course,playerId:this.player.id,
      playerName:this.player.name,seed:state.seed,stageIndex:state.stageIndex,car:state.car,driverId:state.driverId,
      mode:state.mode,difficulty:state.difficulty,cpuDifficulty:state.cpuDifficulty,
      upgrades:{...state.upgrades},tyre:state.tyre});
  }
  _updateLapTelemetry(state){
    if(this.duel.drivingLesson)return;
    if(!this._switches().enabled('grand-prix')){this.lapTelemetryRecorder=null;return;}
    const record=this.lapTelemetryRecorder?.observe(state);
    if(record)this.lapTelemetry.record(record);
    if(['stage_result','gameover','complete','menu'].includes(state.status))this.lapTelemetryRecorder=null;
  }
  _startGhostStage(state){
    if(this.duel.drivingLesson)return;
    this.ghostPose=null;this.ghostRecord=null;this.ghostRecorder=null;this.ghostStatus='none';
    this.grandPrixLapRecorder=null;
    if(this._switches().enabled('grand-prix-career')===true&&state.mode==='grandprix'&&state.qualifying?.phase!=='driving'&&this._runPlayerId===this.player.id&&state.playerId===this.player.id){
      this.grandPrixGhostCandidate=null;this.grandPrixGhostSaveStatus='none';
      this.grandPrixLapRecorder=new GrandPrixLapRecorder({playerId:this.player.id,seed:state.seed,
        stageIndex:state.stageIndex,car:state.car,driverId:state.driverId,difficulty:state.difficulty,
        cpuDifficulty:state.cpuDifficulty,upgrades:{...state.upgrades}},this.duel.course.length);
    }
    if(COURSE[state.stageIndex]?.practice||state.mode!=='timetrial'||!this.runId||this._runPlayerId!==this.player.id||state.playerId!==this.player.id)return;
    if(this.ghostSaved!==false)this.ghosts=mergeGhostStores(this.ghosts,loadGhosts());
    const context={playerId:this.player.id,seed:state.seed,stageIndex:state.stageIndex,laps:state.lapsTotal,car:state.car,mode:state.mode,difficulty:state.difficulty,cpuDifficulty:state.cpuDifficulty,upgrades:{...state.upgrades}};
    context.driverId=state.driverId;
    const choice=this.getGhostChoice(context);
    if(this._switches().enabled('grand-prix')===true)this.ghostEnabled=choice!=='off';
    this.ghostRecord=choice==='team'?this.getTeamGhostRecord(context):this.getGhostRecord(context);
    if(this.ghostRecord&&!this.ghostRecord.teamReference){this.ghostRecord.lastUsedAt=Date.now();this._saveGhostStore();}
    this.ghostRecorder=new GhostRecorder(context);this._updateGhost(state);
  }
  _updateGhost(state){
    if(this.duel.drivingLesson)return;
    this.ghostPose=null;
    this.grandPrixLapRecorder?.observe(state);
    if(COURSE[state.stageIndex]?.practice||state.mode!=='timetrial'||state.playerId!==this.player.id||!['countdown','racing','ticket'].includes(state.status)){this.ghostStatus='none';return;}
    this.ghostRecorder?.observe(state);
    this.ghostStatus=this.ghostRecord?(this.ghostEnabled?'playing':'off'):'recording';
    if(this.ghostRecord&&this.ghostEnabled){this.ghostPose=(this.ghostRecord.teamReference?sampleTeamGhost:sampleGhost)(this.ghostRecord,state.stageTimeSec+(state.racePenaltySec||0),this._ghostPoseBuffer);if(!this.ghostPose)this.ghostStatus='finished';}
  }
  _saveGhostStore(onSaved){
    const attempt=(this._ghostSaveAttempt??0)+1;this._ghostSaveAttempt=attempt;
    const result=saveGhosts(this.ghosts);
    const complete=saved=>{
      if(this._ghostSaveAttempt!==attempt)return;
      this.ghostSaved=saved;this.ghostSaveStatus=saved?'saved':'failed';onSaved?.(saved);
    };
    this.ghostSaved=false;this.ghostSaveStatus='pending';
    if(result?.then)result.then(complete);else complete(result);
  }
  _finishGhost(payload,state,awarded,result){
    // The wallet's comparable car best is authoritative, including valid losses.
    const record=this.ghostRecorder?.finish(payload,state,this.player);
    if(awarded.awarded&&record&&Number.isFinite(awarded.best)&&record.timeSec<=awarded.best+.005){
      const current=this.ghostSaved===false?this.ghosts:mergeGhostStores(this.ghosts,loadGhosts()),saved=storeGhost(current,record);this.ghosts=saved.store;
      if(saved.saved){this._saveGhostStore();result.ghostRecorded=true;}
    }
    this.ghostRecorder=null;this.ghostPose=null;this.ghostStatus='none';
  }
  _saveProfile() {
    const {players, saved, clearGasOwner} = saveSessionProfile({
      players: this.players, ownerId: this.player.id, profile: this.profile,
      retrying: this.profileSaved === false, gasOwner: this._gasSaveOwner,
    });
    if (!players) return false;
    if (clearGasOwner) this._gasSaveOwner = null;
    this.players = players;
    this.player = activePlayer(players);
    this.profile = this.player.profile;
    this.profileSaved = saved;
    if (saved) this._rememberWarlordOwner();
    this._syncHiddenRoadDiscovery();
    return saved;
  }
  _rememberWarlordOwner() {
    if (this.profileSaved === false) return;
    const verified = verifiedSaveOwner(this.player.id, this.profile);
    if (verified) this._warlordVerifiedOwner = verified;
  }
  _refreshPlayer(){
    if(this.profileSaved===false)return;
    const fresh=loadPlayers().players.find(player=>player.id===this.player.id);if(!fresh)return;
    this.players=replacePlayerProfile(this.players,this.player.id,fresh.profile);this.player=activePlayer(this.players);this.profile=this.player.profile;
  }
  _refreshPlayers(){
    if(this.profileSaved===false)return;
    const fresh=loadPlayers(),players=new Map(this.players.players.map(player=>[player.id,player]));
    for(const player of fresh.players)players.set(player.id,player);
    this.players={...this.players,players:[...players.values()]};this.player=activePlayer(this.players);this.profile=this.player.profile;
  }
  _recoverInterruptedRace(){
    if(!this.profile.activeRace)return;
    const interrupted=settleRace(this.profile,{...this.profile.activeRace,won:false,completed:false,abandoned:true});
    this.profile={...interrupted.profile,activeRace:null};this.interruptedRaceCharge=interrupted.charge||0;this._saveProfile();
  }
  _settlePoliceTicket(ticket,state){
    if(this.duel.drivingLesson)return;
    if(!this.runId||this._runPlayerId!==this.player.id||state.playerId!==this._runPlayerId||state!==this.duel.state||ticket!==state.police.ticket)return;
    this._refreshPlayer();
    const settled=settlePoliceFine(this.profile,{runId:this.runId,stageIndex:state.stageIndex,ticketIndex:ticket.ticketIndex});
    if(settled.accrued){
      this.profile=settled.profile;this._saveProfile();
      ticket.creditCharge=0;ticket.pendingFine=settled.pendingFine;ticket.pendingFineTotal=settled.pendingFineTotal;ticket.creditBalance=this.profile.credits;
      state.police.pendingFines=settled.pendingFineTotal;
    }
  }
  purchaseDriver(id){return this._driverOperation(id,true);}
  getIntelLevel(eventId) {
    return this._switches().enabled('grand-prix')===true
      ?intelLevel(this.profile,eventId,{owned:isCourseUnlocked(this.profile,eventId)}):0;
  }
  buyIntel(eventId,level) {
    if(this.duel.state.status!=='menu'||this._switches().enabled('grand-prix')!==true)
      return {ok:false,cost:0,reason:'Return to the menu before buying track intel.'};
    this._refreshPlayer();
    const stage=COURSE.find(course=>course.id===eventId);
    const result=purchaseIntel(this.profile,eventId,level,
      {owned:!!stage&&!stage.practice&&!stage.arena&&stage.closed!==false&&isCourseUnlocked(this.profile,stage)});
    if(result.changed){this.profile=result.profile;result.saved=this._saveProfile();this.duel.emit({intelPurchased:eventId,level});}
    return result;
  }
  _recordIntelLap(event,state) {
    if(this.duel.drivingLesson)return;
    const lap=event?.lapCompleted, stage=COURSE[state?.stageIndex];
    if(this._switches().enabled('grand-prix')!==true||state!==this.duel.state||state.status!=='racing'||
      !this.runId||!this.player||this._runPlayerId!==this.player.id||state.playerId!==this.player.id||
      !stage||stage.practice||stage.arena||this.duel.course.closed===false||
      !Number.isSafeInteger(lap)||lap<1||lap!==state.completedLaps||event.assisted!==false||
      state.assistedLaps?.[lap-1]!==false||!Number.isFinite(event.lapTimeSec)||event.lapTimeSec<=0||
      state.lapTimes?.[lap-1]!==event.lapTimeSec)return false;
    this._refreshPlayer();
    if(this._runPlayerId!==this.player.id||state.playerId!==this.player.id)return false;
    const runId=event.qualifyingLap?this.runId+':qualifying':this.runId;
    const next=recordIntelLap(this.profile,stage.id,{runId,lap,valid:true},
      {owned:isCourseUnlocked(this.profile,stage)});
    if(next===this.profile)return false;
    this.profile=next;this._saveProfile();return true;
  }
  // LAB-TUNE: the Lab's saved tune for a car, only with the Lab and tuning switches on (never on a lesson run: the game ignores it there).
  _labTuneOf(car){return this._switches().enabled('lab')===true&&this._switches().enabled('lab-tuning')===true?usableTune(this.profile,car):undefined;} // LAB-TUNE-VIEW: only settings the Lab has opened
  // LAB-TUNE: a finished Time Trial keeps its best lap as the stock lap, or pays the tuned-lap bonus once for the course
  // (docs/LAB.md 5.3). Runs before the run is written to the records, so stock laps are seeded from the records before it.
  _settleTunedLap(result,state){
    const flags=this._switches();
    if(state.mode!=='timetrial'||result.completed!==true||this.duel.drivingLesson||flags.enabled('lab')!==true||flags.enabled('lab-tuning')!==true)return;
    // Only a stock run reads the records (they hold stock laps alone: a tuned run is not written to them), and an assisted lap counts for nothing.
    const seeded=state.tune?this.profile:seedStockLaps(this.profile,mergeLeaderboards(this.leaderboard,loadLeaderboard()).entries,this.player.id,{flags});
    const laps=(state.lapTimes||[]).filter((seconds,index)=>state.assistedLaps?.[index]!==true);
    const settled=settleTunedLap(seeded,{carId:state.car,courseId:COURSE[state.stageIndex].id,lapTimes:laps,tune:state.tune,rules:ruleSetOf(state)},{flags});
    if(settled.profile!==this.profile){this.profile=settled.profile;this._saveProfile();}
    if(settled.tuned)result.tunedLap=settled.tuned;
  }
  purchaseCourse(id){
    if(this.duel.state.status!=='menu')return {ok:false,reason:'Return to the menu before unlocking courses.',cost:0};
    this._refreshPlayer();const result=buyCourse(this.profile,id);
    if(result.ok){this.profile=result.profile;this._saveProfile();this.duel.emit({courseUnlocked:id});}return result;
  }
  selectCourse(id){
    if(this.duel.state.status!=='menu')return false;
    this._refreshPlayer();if(!isCourseUnlocked(this.profile,id))return false;
    return this.setRaceSettings({eventId:id});
  }
  selectDriver(id){return this._driverOperation(id,false);}
  _driverOperation(id,buy){
    if(this.duel.state.status!=='menu')return {ok:false,reason:'Return to the menu before changing drivers.',cost:0};
    this._refreshPlayer();const result=(buy?buyDriver:equipDriver)(this.profile,id);
    if(result.ok&&result.profile!==this.profile){this.profile=result.profile;this._saveProfile();this.duel.state.driverId=getEquippedDriverId(this.profile);this.duel.emit({garage:true,driverChanged:true});}
    return result;
  }
  // A Grand Prix is offered while its switch is on, on the circuits that have one.
  grandPrixAvailable(stage=COURSE[this.menuStage]){
    return this._switches().enabled('grand-prix')===true&&grandPrixCourse(stage);
  }
  cupsAvailable(){
    return this._switches().enabled('grand-prix')===true&&this._switches().enabled('grand-prix-career')===true;
  }
  startCup(cupId){
    if(this.duel.state.status!=='menu'||!this.cupsAvailable())return {ok:false,reason:'Return to the menu to start a cup.'};
    this._refreshPlayer();
    const id=globalThis.crypto?.randomUUID?.()||
      'cup-'+Date.now()+'-'+Math.random().toString(36).slice(2);
    const selected=this.getRaceChoices();
    if(!isCarUnlocked(this.profile,selected.car))return {ok:false,reason:'Choose an owned car.'};
    const firstCourse=COURSE.find(row=>row.id===CUPS.find(cup=>cup.id===cupId)?.events[0]);
    if(firstCourse&&this._airOnlyRefused(selected.car,firstCourse.id))return {ok:false,reason:this.courseAccessMessage};
    const created=beginCup(this.profile.cups,{id,ownerId:this.player.id,cupId,cpuDifficulty:selected.cpuDifficulty,
      difficulty:selected.difficulty,car:selected.car,fieldSeed:Math.floor(Math.random()*4294967296)>>>0},
      {courses:COURSE,owns:course=>isCourseUnlocked(this.profile,course)&&!courseClosed(this.profile,course.id,undefined,{enabled:this._fireOn()}),enabled:true});
    if(!created.ok)return created;
    this.profile={...this.profile,cups:created.cups};this._saveProfile();
    return this.prepareCupRace();
  }
  prepareCupRace(){
    if(this.duel.state.status!=='menu'||!this.cupsAvailable())return {ok:false,reason:'Return to the menu to continue your cup.'};
    this._refreshPlayer();const cups=normalizeCups(this.profile.cups),active=cups.version===1?cups.active:null;
    if(!active||active.ownerId!==this.player.id)return {ok:false,reason:'No cup is in progress for this player.'};
    const id=CUPS.find(cup=>cup.id===active.cupId)?.events[active.results.length];
    const course=COURSE.find(row=>row.id===id);
    if(!course||!isCourseUnlocked(this.profile,course)||this._airOnlyRefused(active.car,id)||this._fireClosedRefused(course))
      return {ok:false,reason:'The next cup course is not available for this car.'};
    if(!this.setRaceSettings({eventId:id,mode:'grandprix',car:active.car,cpuDifficulty:active.cpuDifficulty,difficulty:active.difficulty}))
      return {ok:false,reason:'The cup race could not be selected.'};
    return {ok:true,reason:'Cup race selected. Start when you are ready.'};
  }
  abandonCup(){
    if(this.duel.state.status!=='menu'||!this.cupsAvailable())return {ok:false,reason:'Return to the menu to abandon your cup.'};
    this._refreshPlayer();const cups=abandonCup(this.profile.cups,this.player.id);
    if(cups===this.profile.cups)return {ok:false,reason:'No cup is in progress.'};
    this.profile={...this.profile,cups};this._cupRace=null;this._saveProfile();
    return {ok:true,reason:'Cup abandoned. Completed race earnings are safe; no cup bonus was paid.'};
  }
  _recordCupResult(result,state){
    const race=this._cupRace;
    if(!this.cupsAvailable()||!race||race.state!==state||state!==this.duel.state||result!==state.results||
      race.runId!==this.runId||race.ownerId!==this.player.id||state.playerId!==this.player.id||state.qualifying)return;
    const recorded=recordCupRace(this.profile.cups,{...race,eventId:COURSE[state.stageIndex]?.id,stageIndex:state.stageIndex,
      car:state.car,cpuDifficulty:state.cpuDifficulty,fieldSeed:state.fieldSeed,mode:state.mode,
      completed:result.completed===true,qualifying:false,field:result.field});
    if(!recorded.recorded)return;
    this.profile={...this.profile,cups:recorded.cups};
    const active=recorded.cups.active,definition=CUPS.find(cup=>cup.id===active.cupId);
    result.cupSummary={id:active.cupId,rounds:active.results.length,total:definition.events.length,
      finished:false,standings:cupStandings(active.results),bonus:0,trophy:null};
    if(recorded.finished){
      const settled=settleCup(this.profile,{seriesId:race.seriesId,ownerId:race.ownerId,activePlayerId:this.player.id});
      this.profile=settled.profile;result.cupBonus=settled.reward;result.cupStandings=settled.standings;
      result.cupTrophy=settled.trophy;
      Object.assign(result.cupSummary,{finished:settled.settled,bonus:settled.reward,trophy:settled.trophy});
    }
    this._saveProfile();
  }
  _settleResult(result,state){
    if(this.duel.drivingLesson)return;
    // Scrapdome events settle through their own result, never as races.
    if(state.arena)return;
    const yetiFinish=state===this.duel.state && result===state.results && !state.qualifying &&
      result.yetiEnabled===true && result.yetiSeen===true && state.yeti?.seen===true &&
      (this.duel.course?.def.id==='summit-run'||isSummitAttack(this.duel.course?.def)) && this._switches().enabled('yeti') && this._switches().enabled('summit-run');
    const gpWithoutPay=state.mode==='grandprix'&&(!this._switches().enabled('grand-prix-career')||state.qualifying?.phase==='driving');
    const achievementFinish=state===this.duel.state&&result===state.results&&state.qualifying?.phase!=='driving'&&
      state.car==='falcone_sirena'&&this._switches().enabled('the-deep')&&this._switches().enabled('lab');
    if(gpWithoutPay&&!yetiFinish&&!achievementFinish){
      if(isYetiGrandPrixInput(this.profile.activeRace)&&state===this.duel.state&&(result===state.results||result.abandoned===true)&&
        this._runPlayerId===this.player.id&&state.playerId===this._runPlayerId){
        this._refreshPlayer();const pending=this.profile.activeRace;
        if(isYetiGrandPrixInput(pending)&&pending.key===`${this.runId}:${state.stageIndex}`&&
          this.duel.course?.def.id==='summit-run'&&pending.yetiSeed===state.yetiSeed){
          this.profile={...this.profile,activeRace:null};this._saveProfile();
        }
      }
      result.creditReward=0;result.creditBalance=this.profile.credits;return;
    }
    if(state.hiddenRoadVisit)return;
    if(COURSE[state.stageIndex]?.practice||!isCourseUnlocked(this.profile,state.stageIndex))return;
    if(this._runPlayerId!==this.player.id||state.playerId!==this._runPlayerId)return;
    this._refreshPlayer();
    // STORY-KOGANE-HOOKS: the story's race carries its mark (and Daichi, in `rival`) into the settlement and onto the results card.
    const storyRace=this._storyRace?.runId===this.runId&&!!this.runId&&state===this.duel.state&&state.mode==='duel'&&
      state.rivalSettings?.car===KOGANE_SKYLINE&&this._storyOn();
    const storyBefore=storyRace?koganeStep(this.profile):null;
    const payload={...result,runId:this.runId,stageIndex:state.stageIndex,won:result.won===true,completed:result.completed===true,
      timeSec:result.timeSec??result.stageTimeSec,laps:result.laps??state.completedLaps,seed:state.seed,car:state.car,driverId:state.driverId,mode:state.mode,difficulty:state.difficulty,cpuDifficulty:state.cpuDifficulty||this.cpuDifficulty,
      upgrades:{...state.upgrades},...(state.mode==='grandprix'?{rival:null,rivalSettings:null}:{rival:state.rivalSettings}),weaponLevels:state.weaponLevels,policeEscapes:result.policeEscapes??state.policeEscapes,
      grandPrixCareerEnabled:state.mode==='grandprix'&&this._switches().enabled('grand-prix-career')===true,
      combatRewardsEnabled:state.mode==='wasteland'&&wastelandRulesActive(state),
      muddyHollowEnabled:state.wastelandGateDiscovered===true,
      deepEnabled:this._switches().enabled('the-deep')===true,
      labEnabled:this._switches().enabled('lab')===true,
      raceFinish:this._racePaintCar===state.car?this._racePaint?.id:null,
      earnedCarsEnabled:this._switches().enabled('earned-cars')===true,
      ...(state.tyreSlipRules===true&&state.difficulty==='pro'&&COURSE[state.stageIndex]?.kind==='drift'?{tyreSlipRules:true}:{}),
      ...(state.engineCurve===true?{engineCurve:true}:{}),
      intelEnabled:this._switches().enabled('grand-prix')===true,
      ...(storyRace?{story:KOGANE_DUEL_MARK}:{}),
      clean:result.completed===true&&!result.missedStation&&(result.stageCrashes??state.stageCrashes??0)===0&&(result.majorCrashesBeforeRepair??state.majorCrashes)===this._stageStartCrashes};
    if(this._switches().enabled('lap-choice')&&supportsLapChoice(COURSE[state.stageIndex],state.mode)){
      payload.lapChoiceEnabled=true;
      if(result.completed===true)Object.assign(result,{lapChoiceEnabled:true,
        raceDistance:raceDistance(COURSE[state.stageIndex],payload.laps,state.mode)});
    }
    if(yetiFinish)Object.assign(payload,{ownerPlayerId:this._runPlayerId,playerId:state.playerId,
      yetiEnabled:true,yetiSeen:true});
    if(storyRace)result.story=KOGANE_DUEL_MARK;
    const awarded=settleRace(this.profile,payload);
    if(awarded.achievementsAwarded&&!awarded.awarded){this.profile=awarded.profile;this._saveProfile();}
    if(awarded.yetiAwarded){
      if(!awarded.awarded){this.profile=awarded.profile;this._saveProfile();}
      result.yetiSightings=awarded.yetiSightings;
    }
    if(gpWithoutPay){
      if(awarded.profile!==this.profile&&this.profile.activeRace&&awarded.profile.activeRace===null){this.profile=awarded.profile;this._saveProfile();}
      result.creditReward=0;result.creditBalance=this.profile.credits;return;
    }
    if(awarded.awarded){
      // WATER-HOOKS: a won story race adds its mark in the same save; a loss, a quit or any other race adds nothing.
      const water=this._water?.settle(awarded.profile,{runId:this.runId,stageId:COURSE[state.stageIndex]?.id,won:payload.won===true&&payload.completed===true&&state.mode==='wasteland'});
      this.profile=water?.profile??awarded.profile;this._saveProfile();
      if(water)result.waterJob=water.mark;
      this._settleTunedLap(result,state); // LAB-TUNE
      this._recordCupResult(result,state);
      if(state.mode==='grandprix')result.creditPositionReward=Math.min(Math.max(0,awarded.reward),Math.max(0,awarded.breakdown.base));
      // LAB-TUNE: the records hold stock runs; a tuned run is not written to them (it would replace a stock record and be read back as a stock lap).
      const recorded=state.tune?{board:this.leaderboard,recorded:false}:recordFinish(mergeLeaderboards(this.leaderboard,loadLeaderboard()),payload,this.player);this.leaderboard=recorded.board;
      if(recorded.recorded)this.leaderboardSaved=saveLeaderboard(this.leaderboard);
      if(recorded.scoreBest!=null){result.driftScoreBest=recorded.scoreBest;result.driftScoreImproved=recorded.scoreImproved;}
      Object.assign(result,{creditReward:awarded.reward,creditCharge:awarded.charge,policeFineCharge:awarded.policeFineCharge||0,creditBreakdown:awarded.breakdown,personalBest:awarded.personalBest,personalBestStatus:awarded.personalBestStatus,previousBest:awarded.previousBest,best:awarded.best,winStreak:awarded.winStreak,milestoneAwards:awarded.milestones});
      // The Coast Cup finished in the Sirena (docs/THE_DEEP.md 6.2): the view and sound read the event.
      if(awarded.coastCup){result.coastCup=awarded.coastCup.paid;for(const event of awarded.coastCup.events)this.duel.emit(event);}
      // Earned cars (docs/EARNED_CARS.md): the new medal and any car it earned, with one bonus cue.
      if(awarded.medal||awarded.earnedCars?.length){
        Object.assign(result,{medal:awarded.medal,earnedCars:awarded.earnedCars||[]});
        this.audio.event({medalEarned:true},state,this.duel.course);
      }
      // The Night Duel (STORY-KOGANE-HOOKS): the Skyline won, or the kind line if it was owned. One chime, only when the step was just finished.
      if(storyRace&&awarded.storyDuel){
        Object.assign(result,{storyDuel:awarded.storyDuel,...(awarded.storyCar?{storyCar:awarded.storyCar}:{storyOwned:true})});
        if(storyBefore==='duel')this._storyBonus();
      }
      if (Number.isSafeInteger(awarded.notorietyEarned)) {
        result.notorietyEarned = awarded.notorietyEarned;
        result.notorietyRank = awarded.notorietyRank;
      }
      if (Number.isSafeInteger(awarded.scrapEarned)) {
        result.scrapEarned = awarded.scrapEarned;
        result.scrapBalance = this.profile.wasteland.scrap;
      }
    }else if(result.creditReward==null)result.creditReward=0;
    if(state.mode==='grandprix')this.grandPrixLapRecorder=null;
    this._finishGhost(payload,state,awarded,result);
    result.creditBalance=this.profile.credits;
  }
  _checkOpenSavePoint(state) {
    const job = state.arena?.worldJob;
    if (job?.definition.open?.dayClock !== true || state.status !== 'racing' || state.paused) return;
    const flags = this._switches();
    if (flags.enabled('save-points') !== true) return;
    const player = state.onFoot ? state.fighter : worldJobPosition(this.duel, state);
    const hearth = NIGHT_2_SITES.hearthFront.position;
    if (player && !job.savePointAwayFromHearth && Math.hypot(player.x - hearth.x, player.z - hearth.z) > 250)
      job.savePointAwayFromHearth = true;
    const point = player && savePointAt(job, player, job.savePointVisit?.id, flags);
    if (!point) {
      job.savePointVisit = null;
      return;
    }
    if (job.savePointVisit?.id !== point.id) job.savePointVisit = {id: point.id, retryAt: 0, saved: false};
    const visit = job.savePointVisit;
    if (visit.saved || (point.returnOnly && !job.savePointAwayFromHearth) ||
        state.stageTimeSec < visit.retryAt || !canSaveOpenArrival(state, job)) return;

    // A rejected write can retry here while the player is still at the stop.
    visit.retryAt = state.stageTimeSec + 1;
    if (this._writeOpenSavePoint(state, job, point.id, flags)) {
      visit.saved = true;
      this.duel._storyCallout('Saved at ' + point.name, 2.5, true);
      playJournalNote(this.audio);
    } else if (!visit.refused) {
      visit.refused = true;
      const previous = savedRoamPoint(job.savedOpenAtStart?.open, flags);
      this.duel._storyCallout(previous ? `The game could not save here. Your last save is still at ${previous.name}.` :
        'The game could not save here.', 4, true, true);
    }
  }
  _writeOpenSavePoint(state, job, pointId, flags) {
    const ownerId = this._runPlayerId;
    if (!ownerId || ownerId !== this.player.id || ownerId !== state.playerId) return false;
    const {registry} = readPlayerRegistry();
    if (registry?.activePlayerId !== ownerId) return false;
    const owner = activePlayer(registry);
    const verified = this._gasSaveOwner?.ownerId === ownerId ? this._gasSaveOwner : this._warlordVerifiedOwner;
    if (!wastelandUnlocked(owner.profile) || this.profileSaved === false && !matchesSaveOwner(owner, verified)) return false;

    const source = this.profileSaved === false ? this.profile : owner.profile;
    const {world, daySeconds} = job.open;
    const open = {...world.open, car: {...world.open.car, armour: state.armor}};
    const kept = settleOpenSavePoint(source, {...world, open}, {pointId, daySeconds,
      atStart: job.definition.open.world, savedAtStart: job.savedOpenAtStart, flags});
    if (!kept.ok) return false;
    const write = writeOwnedProfile(registry, ownerId, kept.profile);
    if (!write.saved) return false;

    job.definition.open.world = kept.atStart;
    job.savedOpenAtStart = kept.savedAtStart;
    this._adoptWarlordRegistry(write.players, true);
    return true;
  }
  _settleArenaResult(event,state){
    if (state?.arena?.mode === 'warlord') return this._settleWarlordResult(event, state);
    if (['fuel-run', 'bounty-hunt', 'convoy-raid', 'ambush-alley'].includes(state?.arena?.mode)) return this._settleFuelResult(event, state);
    const result=state?.arena?.result,currentHold=Number.isSafeInteger(this.profile?.wasteland?.territories?.kettle?.hold)?this.profile.wasteland.territories.kettle.hold:0;
    if(result&&result.scrapEarned==null){Object.assign(result,{scrapEarned:0,holdAdded:0,hold:currentHold,settlementSaved:false});}
    if(!result||event?.result!==result||state!==this.duel.state||
      !this.runId||
      this._runPlayerId!==this.player.id||state.playerId!==this._runPlayerId)return false;
    const job = state.arena.worldJob;
    const runDefinition = state.arena.mode === 'world-job' ? job?.definition : null;
    const gasRun = isGasRun(runDefinition);
    const keepGasResult = gasRun && runDefinition.battle !== true && this._switches().enabled('story-choices') === true;
    // A failed read can make loadPlayers return a default Player 1. Use the
    // owned in-session profile until the gas run can verify a durable owner.
    if (!keepGasResult) this._refreshPlayer();
    if(this._runPlayerId!==this.player.id||state.playerId!==this.player.id)return false;
    const chapter = job?.night1 ?? job?.night2;
    if (chapter) {
      if (!chapter.completed || result.winnerId !== 'player' || result.night2Page || result.night2Replay) return false;
      const previous = this.profile;
      const updated = job.night1 ? settleNight1(previous, chapter) : settleNight2(previous, chapter);
      if (updated.replay) {
        result.night2Replay = updated.replay;
        playLedgerPageTurn(this.audio);
        return false;
      }
      if (updated.changed) {
        this.profile = updated.profile;
        result.settlementSaved = this._saveShopProfile(previous);
      }
      result.night2Page = chapter.page;
      // STORY-NIGHT-2-FLOW: the night ends in the world with one line of what people remember, not the journal page.
      result.night2Remembered = chapter.remembered ?? night2Remembered(chapter.ledger);
      result.night2SaveIssue = updated.reason || (updated.changed && !result.settlementSaved ? 'Tonight’s ledger could not be saved.' : '');
      playJournalNote(this.audio);
      return result.settlementSaved;
    }
    if (job?.open) {
      if (this._switches().enabled('story-choices') !== true || result.settlementSaved) return false;
      const roam = job.definition.steps.length === 1 && job.definition.steps[0].kind === 'roam';
      const completed = result.winnerId === 'player' && ['complete', 'job-complete'].includes(result.reason) && job.job.done;
      const keepOnQuit = roam && result.reason === 'job-quit' && this._switches().enabled('save-points') !== true;
      if (!completed && !keepOnQuit) return false;

      // Read the active registry again on every attempt. A save denied by
      // storage must not make a later attempt overwrite a different player.
      const registry = loadPlayers(), owner = activePlayer(registry);
      if (owner.id !== this._runPlayerId || !wastelandUnlocked(owner.profile)) {
        result.openSaveIssue = 'The active player changed before the open land was saved.';
        return false;
      }
      const verified = this._warlordVerifiedOwner;
      if (this.profileSaved === false &&
          !matchesSaveOwner(owner, verified)) {
        result.openSaveIssue = 'Your saved progress has changed. The open land is still in this run.';
        return false;
      }
      const previous = this.profileSaved === false ? this.profile : owner.profile;
      const world = job.open.world;
      const open = {...world.open, car: {...world.open.car, armour: state.armor}};
      if (roam && job.open.daySeconds > 0) open.day = {night: world.ledger.night, seconds: job.open.daySeconds};
      const options = {atStart: job.definition.open.world, savedAtStart: job.savedOpenAtStart};
      const exit = completed && roam ? job.roamExit : null;
      if (exit) result.openExit = exit;
      const updated = exit?.to === 'hearth-bank' ? settleOpenHearth(previous, {...world, open},
        {...options, night: exit.night, storyChoices: true, holds: job.open.holds,
          view: {sitePositions: job.openSitePositions?.withSpots}}) :
        settleOpenWorld(previous, {...world, open}, options);
      const candidate = updated.changed ? replacePlayerProfile(registry, owner.id, updated.profile) : null;
      result.settlementSaved = updated.ok && (!candidate || savePlayers(candidate));
      result.openSaveIssue = updated.reason || (result.settlementSaved ? '' : 'Your open land could not be saved. Try again.');
      if (result.settlementSaved) {
        if (candidate) this._adoptWarlordRegistry(candidate, true);
        result.scrapBalance = updated.profile.wasteland.scrap;
        result.scrapEarned = Math.max(0, result.scrapBalance - previous.wasteland.scrap);
      }
      return result.settlementSaved;
    }
    if (keepGasResult && result.settlementSaved) return false;
    const trip = keepGasResult ? runDefinition.routineRun : null;
    const gasRegistry = keepGasResult ? readPlayerRegistry().registry : null;
    const owner = gasRegistry && activePlayer(gasRegistry);
    const verified = this.profileSaved === false && this._gasSaveOwner?.ownerId === this._runPlayerId
      ? this._gasSaveOwner : this._warlordVerifiedOwner;
    if (owner && (owner.id !== this._runPlayerId ||
        (this.profileSaved === false && !matchesSaveOwner(owner, verified)))) {
      result.routineSaveIssue = job.gasSettlementPending
        ? 'Your saved progress changed. Your earnings are kept for this session.'
        : 'Your saved progress changed during the run. Return to the yard.';
      return false;
    }
    const previous = owner && this.profileSaved !== false ? owner.profile : this.profile;
    const saveGasResult = keepGasResult && (profile => {
      const candidate = replacePlayerProfile(gasRegistry ?? this.players, this._runPlayerId, profile);
      const saved = !!gasRegistry && savePlayers(candidate);
      const ownerSnapshot = owner && this.profileSaved !== false ? JSON.stringify(owner.profile) :
        (verified?.ownerId === this._runPlayerId ? verified.snapshot : null);
      this._gasSaveOwner = saved ? null : {ownerId: this._runPlayerId, snapshot: ownerSnapshot};
      if (!saved && owner && this.profileSaved !== false) this._warlordVerifiedOwner = this._gasSaveOwner;
      // Carry the complete earned result into the yard even if storage
      // refuses it. A retry writes the same result without awarding again.
      this._adoptWarlordRegistry(candidate, saved);
      job.gasSettlementPending = !saved;
      const pendingMessage = trip ? 'Your earnings are kept for this session. Try saving again.' :
        'Your earnings are kept for this session. Choose Drive Another Run to try saving again.';
      result.routineSaveIssue = saved ? '' : pendingMessage;
      result.settlementSaved = saved;
      return saved;
    });
    if (keepGasResult && job.gasSettlementPending) return saveGasResult(previous);
    const settled=settleArenaResult(previous,{runId:this.runId,
      ownerPlayerId:this._runPlayerId,activePlayerId:this.player.id,
      cpuDifficulty:state.cpuDifficulty||this.cpuDifficulty,arena:state.arena});
    if(!settled.awarded){
      result.hold=settled.hold;
      return false;
    }
    const water=this._water?.settle(settled.profile,{runId:this.runId,won:result.winnerId==='player'}); // WATER-HOOKS
    let awardedProfile=water?.profile??settled.profile;
    if(water)result.waterJob=water.mark;
    if (gasRun && result.winnerId === 'player') {
      // RUN-GAS: an arrived run moves the feud one step and counts one run. A run that is left or not finished writes nothing.
      // FIELD-BATTLE-ASH: the battle on the Boneyard road writes by how it ended: 'won' (the furnace is dead) or 'arrived' (Big
      // Bess is home with the furnace still rolling).
      const battle=runDefinition.battle===true,ending=state.arena.worldJob?.battleEnding;
      const arrived=this.gasRunAvailable(previous)?(battle?applyBattleEnding(awardedProfile,ending,
        {countRun: this._switches().enabled('story-choices') !== true}):applyArrivedRun(awardedProfile,runDefinition.road)):null;
      if (trip) {
        const world = {...worldForProfile(previous, this.seed), legacyHandRuns: emberRuns(previous)};
        const measured = job.routineGasArrival;
        const delivery = arrived?.ok && typeof measured?.clean === 'boolean' && world.ledger.night === trip.night &&
          arriveHandRun(world, {...measured, passenger: trip.passenger?.id});
        const kept = delivery && delivery.world !== world && settleOpenWorld(arrived.profile, reserveOuting(delivery.world), {
          atStart: world, savedAtStart: job.savedRoutineAtStart,
        });
        if (kept?.ok) {
          arrived.profile = kept.profile;
          result.routineGas = {gas: delivery.gas, embers: delivery.embers};
        } else {
          console.warn('The gas run finished without a usable gas delivery. Keeping the earned run result.',
            {road: runDefinition.road, reason: kept?.reason || 'The measurement is missing, invalid or for another night.'});
        }
      }
      if(arrived?.ok){awardedProfile=arrived.profile;result.won=true;
        result.gasRun={road:runDefinition.road,feud:arrived.feudAfter,word:emberFeudWord(arrived.feudAfter),runs:arrived.runs,reachedWarParty:arrived.reachedWarParty===true,
          ...(battle?{battle:ending}:{})};}
    }
    else if(state.arena.mode==='world-job'&&result.winnerId==='player'&&state.arena.worldJob?.definition?.storyId==='everburn'){
      const id=EMBER_JOBS[state.arena.worldJob.definition.number-1],marked=markEmberJob(awardedProfile,id);
      if(marked.ok){awardedProfile=marked.profile;result.emberJob=id;result.won=true;}
    }
    if (!keepGasResult) {
      this.profile=awardedProfile;
      if(!this._saveShopProfile(previous))return false;
    }
    const saved = keepGasResult ? saveGasResult(awardedProfile) : true;
    Object.assign(result,{scrapEarned:settled.scrapEarned,
      scrapBalance:this.profile.wasteland.scrap,holdAdded:settled.holdAdded,
      hold:settled.hold,settlementSaved:saved});
    return saved;
  }
  chooseNight2Replay(action) {
    const state = this.duel.state, result = state.arena?.result;
    const replay = result?.night2Replay, chapter = state.arena?.worldJob?.night1 ?? state.arena?.worldJob?.night2;
    if (state.status !== 'arena_result' || !replay || !chapter?.completed ||
        !this.runId || this._runPlayerId !== this.player.id || state.playerId !== this._runPlayerId) return false;
    if (action === 'review' && !replay.confirming) {
      playLedgerChoice(this.audio);
      replay.confirming = true;
      replay.issue = '';
      return true;
    }
    if (action === 'cancel' && replay.confirming) {
      replay.confirming = false;
      replay.issue = '';
      return true;
    }
    if (action === 'keep' && !replay.confirming) {
      playLedgerChoice(this.audio);
      this._refreshPlayer();
      result.night2Page = state.arena?.worldJob?.night1 ? night1Page(savedLedger(this.profile)) : night2Page(savedLedger(this.profile));
    } else if (action === 'replace' && replay.confirming) {
      const durable = readPlayerRegistry();
      const registry = durable.registry;
      const owner = registry?.players.find(player => player.id === this._runPlayerId);
      if (durable.status !== 'ready' || !owner || registry.activePlayerId !== owner.id) {
        replay.issue = 'Your saved telling could not be opened. Try again.';
        return false;
      }
      let profile = owner.profile;
      if (this.profileSaved === false) {
        // Keep live earnings from a failed save only when the stored owner is
        // still the last verified copy, just as in Warlord settlement.
        const verified = this._warlordVerifiedOwner;
        if (!matchesSaveOwner(owner, verified)) {
          replay.issue = 'Your progress could not be saved with this telling. Try again.';
          return false;
        }
        profile = this.profile;
        const live = {...registry, players: registry.players.map(player =>
          player.id === owner.id ? {...player, profile} : player)};
        if (!validPlayerRegistry(live)) {
          replay.issue = 'Your progress could not be saved with this telling. Try again.';
          return false;
        }
      }
      const updated = state.arena.worldJob.night1 ? keepNight1Replay(profile, chapter, replay.expected) : keepNight2Replay(profile, chapter, replay.expected);
      if (!updated.ok) {
        replay.issue = updated.reason;
        return false;
      }
      const candidate = replacePlayerProfile(registry, owner.id, updated.profile);
      if (!savePlayers(candidate)) {
        replay.issue = 'The saved telling is still in place. Try again.';
        return false;
      }
      this._adoptWarlordRegistry(candidate, true);
      result.night2Page = state.arena?.worldJob?.night1 ? night1Page(savedLedger(this.profile)) : night2Page(savedLedger(this.profile));
      result.settlementSaved = true;
    } else return false;
    if (result.night2Page) result.night2Page.saltScrap = 0;
    // The telling that stands is the one remembered.
    result.night2Remembered = night2Remembered(savedLedger(this.profile), chapter.opening.night);
    playJournalNote(this.audio);
    delete result.night2Replay;
    return true;
  }
  // STORY-NIGHT-2-FLOW: Continue at dawn. Until the next chapter exists the night returns to the yard, without the
  // Wasteland arrival (it plays once in a career). The replay choice comes first when there is one.
  night2Continue() {
    const state = this.duel.state, result = state.arena?.result;
    if (state.status !== 'arena_result' || !(state.arena?.worldJob?.night1 ?? state.arena?.worldJob?.night2)?.completed || !result?.night2Page || result.night2Replay)
      return false;
    return this.returnToYard();
  }
  _settleFuelResult(event, state) {
    const result = state?.arena?.result;
    if (result && result.scrapEarned == null) Object.assign(result, {
      scrapEarned: 0, holdAdded: 0, settlementSaved: false, settlementRetryable: false,
      hold: warlordHold(this.profile, state.arena.mode === 'convoy-raid' ? 'tollkeeper' : 'kettle'),
    });
    if (!result || event?.result !== result || state !== this.duel.state ||
        !this.runId || result.settlementSaved ||
        this._runPlayerId !== this.player.id || state.playerId !== this._runPlayerId) return false;
    const durable = readPlayerRegistry();
    if (!result.settlementRetryable) {
      const verified = this._warlordVerifiedOwner?.ownerId === this.player.id
        ? this._warlordVerifiedOwner : null;
      this._fuelSettlementRetry = {state, result, runId: this.runId, ownerId: this.player.id,
        unsaved: this.profileSaved === false,
        registryWasAbsent: durable.status === 'absent' && !verified && this.profileSaved === false,
        ownerSnapshot: verified?.snapshot ?? null};
      result.settlementRetryable = true;
    }
    return this._writeFuelResult(state, result, durable);
  }
  _writeFuelResult(state, result, durable) {
    const pending = this._fuelSettlementRetry;
    if (!pending || pending.state !== state || pending.result !== result ||
        pending.runId !== this.runId || pending.ownerId !== this.player.id) return false;
    const source = retryProfileSource(durable, this.players, this.profile, pending);
    if (!source) return false;
    const {profile} = source;
    const registry = replacePlayerProfile(source.registry, pending.ownerId, profile);
    if (!validPlayerRegistry(registry)) return false;
    const settled = settleArenaResult(profile, {runId: pending.runId,
      ownerPlayerId: pending.ownerId, activePlayerId: this.player.id,
      arena: state.arena, cpuDifficulty: state.cpuDifficulty || this.cpuDifficulty});
    if (!settled.awarded) {
      if (settled.key && profile.wasteland?.settledResults?.includes(settled.key)) {
        this._adoptWarlordRegistry(registry, true);
        Object.assign(result, {scrapEarned: 0, holdAdded: 0, settlementSaved: true,
          settlementRetryable: false, scrapBalance: this.profile.wasteland.scrap,
          hold: warlordHold(this.profile, state.arena.mode === 'convoy-raid' ? 'tollkeeper' : 'kettle')});
        this._fuelSettlementRetry = null;
      }
      return false;
    }
    // WATER-HOOKS: a won story game adds its mark to the same write.
    const water = this._water?.settle(settled.profile, {runId: pending.runId, won: result.winnerId === 'player'});
    const write = writeOwnedProfile(registry, pending.ownerId, water?.profile ?? settled.profile);
    this._adoptWarlordRegistry(write.players, write.saved);
    if (!write.saved) {
      result.hold = warlordHold(this.profile, state.arena.mode === 'convoy-raid' ? 'tollkeeper' : 'kettle');
      return false;
    }
    Object.assign(result, {scrapEarned: settled.scrapEarned,
      scrapBalance: this.profile.wasteland.scrap, holdAdded: settled.holdAdded,
      hold: settled.hold, settlementSaved: true, settlementRetryable: false});
    if (water) result.waterJob = water.mark;
    this._fuelSettlementRetry = null;
    return true;
  }
  _settleWarlordResult(event, state) {
    const result = state?.arena?.result;
    if (result && result.scrapEarned == null) {
      Object.assign(result, {scrapEarned: 0, settlementSaved: false,
        settlementRetryable: false, kitEarned: null, territoryClaimed: false,
        hold: warlordHold(this.profile, state.arena.warlordId)});
    }
    if (!result || event?.result !== result || state !== this.duel.state ||
        !this.runId || !this.warlordsAvailable() ||
        this._runPlayerId !== this.player.id || state.playerId !== this._runPlayerId)
      return false;
    if (result.settlementSaved) return false;
    if (result.settlementRetryable) return this._retryWarlordResult(state, result);
    const durable = readPlayerRegistry();
    const verified = this._warlordVerifiedOwner?.ownerId === this.player.id
      ? this._warlordVerifiedOwner : null;
    this._warlordSettlementRetry = {state, result, runId: this.runId, ownerId: this.player.id,
      unsaved: this.profileSaved === false,
      registryWasAbsent: durable.status === 'absent' && !verified && this.profileSaved === false,
      ownerSnapshot: verified?.snapshot ?? null};
    // Initial settlement and retry obey the same durable-owner rules. A failed
    // earlier shop write must never authorize replacing newer owner progress.
    result.settlementRetryable = true;
    return this._writeWarlordResult(state, result, durable);
  }
  _retryWarlordResult(state, result) {
    return this._writeWarlordResult(state, result, readPlayerRegistry());
  }
  _writeWarlordResult(state, result, durable) {
    const pending = this._warlordSettlementRetry;
    if (!pending || pending.state !== state || pending.result !== result ||
        pending.runId !== this.runId || pending.ownerId !== this.player.id) return false;
    const source = retryProfileSource(durable, this.players, this.profile, pending);
    if (!source) return false;
    const {profile} = source;
    // Warlord recovery validates the raw session profile before normalization.
    const local = {...source.registry, players: source.registry.players.map(player =>
      player.id === pending.ownerId ? {...player, profile} : player)};
    if (!validPlayerRegistry(local)) return false;
    const registry = durable.status === 'ready'
      ? replacePlayerProfile(source.registry, pending.ownerId, profile) : local;
    const settled = settleWarlordResult(profile, {runId: pending.runId,
      ownerPlayerId: pending.ownerId, activePlayerId: this.player.id,
      arena: state.arena, car: state.car, cpuDifficulty: state.cpuDifficulty,
      warlordCardsEnabled: this._switches().enabled('warlord-cards') === true});
    if (!settled.awarded) {
      if (settled.key && profile.wasteland?.settledResults?.includes(settled.key)) {
        this._adoptWarlordRegistry(registry, true);
        Object.assign(result, {scrapEarned: 0, settlementSaved: true,
          settlementRetryable: false, hold: warlordHold(this.profile, state.arena.warlordId)});
        this._warlordSettlementRetry = null;
      }
      return false;
    }
    const write = writeOwnedProfile(registry, pending.ownerId, settled.profile);
    this._adoptWarlordRegistry(write.players, write.saved);
    if (!write.saved) {
      result.hold = warlordHold(this.profile, state.arena.warlordId);
      return false;
    }
    this._presentWarlordSettlement(state, result, settled);
    return true;
  }
  _adoptWarlordRegistry(registry, saved) {
    this.players = registry; this.player = activePlayer(registry);
    this.profile = this.player.profile; this.profileSaved = saved;
    // A save that went through also wrote any gas run's held earnings, so the retry's old snapshot no longer applies
    // (OPEN-APPRENTICE-RUN-3 review: a stale snapshot refused every later retry in the session).
    if (saved) { this._rememberWarlordOwner(); this._gasSaveOwner = null; }
    this._syncHiddenRoadDiscovery();
  }
  _presentWarlordSettlement(state, result, settled) {
    Object.assign(result, {scrapEarned: settled.scrapEarned,
      scrapBalance: this.profile.wasteland.scrap,
      hold: warlordHold(this.profile, state.arena.warlordId),
      settlementSaved: true, settlementRetryable: false,
      firstWin: settled.firstWin, rewardReason: settled.rewardReason, kitEarned: settled.kitEarned,
      weaponEarned: settled.weaponEarned ?? null, crewEarned: settled.crewEarned ?? null,
      gearEarned: settled.gearEarned ?? null,
      titleEarned: settled.titleEarned ?? null,
      territoryClaimed: settled.territoryClaimed});
    this._warlordSettlementRetry = null;
  }
  retryArenaSettlement() {
    const state = this.duel.state, result = state.arena?.result;
    if (state.status !== 'arena_result' || !result?.settlementRetryable) return false;
    const saved = this._settleArenaResult({result}, state);
    if (saved) this._waterArenaSettled(state); // WATER-SCREENS: a save that succeeds on RETRY still shows the chapter
    this.duel.emit({arenaSettlementRetried: true});
    return saved;
  }
  _settleAbandoned(){
    const state=this.duel.state;
    if(this.runId&&!state.bowlNight&&(['racing','ticket','countdown'].includes(state.status)||state.status==='exploring'&&state.deepJourney&&!state.deepJourney.committed)&&(state.stageTimeSec>0||this.profile.activeRace?.key===`${this.runId}:${state.stageIndex}`))this._settleResult({won:false,completed:false,abandoned:true},state);
  }
  _settleDeepDeparture(event,state) {
    const journey=state?.deepJourney,runtime=this.duel.deepRuntime;
    if(!this.runId||state!==this.duel.state||state.status!=='exploring'||!journey?.committed||
      !runtime||event?.journeyId!==journey.id||event.zoneId!==runtime.zone.id||
      state.playerId!==this._runPlayerId||this._runPlayerId!==this.player.id||
      this._settledDeepJourney===journey||!this._switches().enabled('the-deep'))return false;
    this._settleResult({won:false,completed:false,abandoned:true},state);
    this._settledDeepJourney=journey;
    this._refreshPlayer();
    const discovered=rememberDeep(this.profile,'found',runtime.zone.id,{enabled:true});
    if(discovered!==this.profile){this.profile=discovered;this._saveProfile();}
    this.ghostRecorder=this.grandPrixLapRecorder=this.lapTelemetryRecorder=null;
    this.ghostPose=null;this.driftNotice=this.checkpointNotice=null;
    return true;
  }
  // DEEP-SIRENA-VIEW: pay and save a raised find, a logged creature or a pearl, once, for the
  // player who dived (the same checks as the dive's own settlement), then Ana's log lines.
  _settleDeepStory(event,state) {
    const journey=state?.deepJourney;
    if(!this.runId||state!==this.duel.state||!journey?.committed||state.playerId!==this._runPlayerId||this._runPlayerId!==this.player?.id||
      !this._switches().enabled('the-deep'))return false;
    this._refreshPlayer();
    if(event.deepPlace?.title){
      const place=this.duel.deepRuntime?.zone.places.find(row=>row.id===event.deepPlace.place?.id);
      if(state.status!=='exploring'||journey.phase!=='underwater'||!place)return false;
      const profile=rememberDeep(this.profile,'places',place.id,{enabled:true});
      if(profile!==this.profile){this.profile=profile;this._saveProfile();}
      return true;
    }
    const on={enabled:true},result=event.deepRaised?.find===JOKE_FIND
      ?raiseJoke(this.profile,{enabled:this._switches().enabled('deep-vasca')===true})
      :event.deepRaised?raiseFind(this.profile,event.deepRaised.find,on):
      event.deepLogged?recordLogged(this.profile,event.deepLogged.creature,on):recordPearl(this.profile,event.deepPearl.pearl,on);
    if(result.profile!==this.profile){this.profile=result.profile;this._saveProfile();}
    if(!event.deepRaised)for(const line of phoneLineFor(event,result))this.duel.emit({deepPhone:{line}});
    return result.ok;
  }
  // DEEP-EXPLORER: chart packets belong only to the named player who dived.
  _settleDeepChart(event,state) {
    const packet=event.deepCharted, journey=state?.deepJourney;
    if(!this.runId||state!==this.duel.state||!journey?.committed||
      state.playerId!==this._runPlayerId||this._runPlayerId!==this.player?.id||
      !this._switches().enabled('the-deep')||packet?.zoneId!==journey.zoneId)return false;
    this._refreshPlayer();
    const profile=rememberChart(this.profile,packet.zoneId,packet.bits,{enabled:true});
    if(profile!==this.profile){this.profile=profile;this._saveProfile();}
    return true;
  }
  chooseDeep(choice) {
    const state=this.duel.state;
    if(!this.runId||state.playerId!==this._runPlayerId||this._runPlayerId!==this.player.id||
      !this.duel.chooseDeep(choice))return false;
    this._clearHiddenRoadInput();return true;
  }
  _settleHiddenRoadDeparture(event, state) {
    const journey = state?.hiddenRoadJourney;
    if (!this.runId || state !== this.duel.state || state.status !== 'exploring' ||
        !journey?.departed || !journey.committed || event?.journeyId !== journey.id ||
        state.playerId !== this._runPlayerId || this._runPlayerId !== this.player.id ||
        this._settledHiddenRoadJourney === journey) return false;
    this._settleResult({won: false, completed: false, abandoned: true}, state);
    this._settledHiddenRoadJourney = journey;
    this.driftNotice = this.checkpointNotice = null;
    return true;
  }
  _settleMuddyHollowDeparture(event, state) {
    const departure = state?.muddyHollowDeparture;
    if (!this.runId || state !== this.duel.state || state.status !== 'exploring' ||
        !departure?.departed || event?.departureId !== departure.id ||
        state.playerId !== this._runPlayerId || this._runPlayerId !== this.player.id ||
        this._settledMuddyHollowDeparture === departure) return false;
    // Crossing the ridge only pauses the race (GATE-REJOIN); it records the
    // discovery and settles nothing.
    const discovered = discoverMuddyHollow(this.profile);
    if (discovered !== this.profile) { this.profile = discovered; this._saveProfile(); }
    this._settledMuddyHollowDeparture = departure;
    this.driftNotice = this.checkpointNotice = null;
    return true;
  }
  _settleMuddyHollowHubcap(event, state) {
    const departure = state?.muddyHollowDeparture;
    const progress = state?.muddyHollowHubcaps;
    if (!this.runId || state !== this.duel.state || state.status !== 'exploring' ||
        !departure?.departed || event?.departureId !== departure.id ||
        !progress?.found?.includes(event?.id) ||
        !this.duel.course?.muddyHollow?.collectibles?.some(item => item.id === event.id) ||
        state.playerId !== this._runPlayerId || this._runPlayerId !== this.player.id)
      return false;
    this._refreshPlayer();
    const result = collectMuddyHollowHubcap(this.profile, event.id);
    if (!result.collected) return false;
    this.profile = result.profile;
    this._saveProfile();
    return true;
  }
  getMuddyHollowProgress() {
    return muddyHollowSnapshot(this.profile, this.player?.id, true);
  }
  getDeepDiscovery() {
    return deepDiscoverySnapshot(this.profile, this.player?.id,
      !!this.player && this._switches().enabled('the-deep') === true);
  }
  showDeepGarageHints() {
    if (!this.player || this.duel.state.status !== 'menu' || !this._switches().enabled('the-deep')) return;
    this._refreshPlayer();
    const updated = markDeepHintsShown(this.profile, {enabled: true});
    if (updated !== this.profile) { this.profile = updated; this._saveProfile(); }
  }
  purchaseDeepKit() {
    if (!this.player || this.duel.state.status !== 'menu')
      return {ok: false, reason: 'Return to the garage before buying a dive kit.', cost: 0};
    this._refreshPlayer();
    const previous = this.profile;
    const result = buyDeepKit(previous, {enabled: this._switches().enabled('the-deep') === true});
    if (result.ok) {
      this.profile = result.profile;
      if (!this._saveShopProfile(previous)) return {ok: false, reason: 'Could not save this dive kit purchase. Your credits were kept.', cost: 0};
      this.duel.emit({garage: true});
    }
    return result;
  }
  getHiddenRoadDiscovery() {
    const old = this._hiddenRoadDiscovery, value = this.profile?.wasteland;
    const enabled = this._switches().enabled('hidden-road');
    const discovered = value?.version === 1 && value.discoveredGate === true;
    const count = value?.version === 1 && Number.isSafeInteger(value.pacificFinishes)
      ? Math.max(0, Math.min(10, value.pacificFinishes)) : 0;
    if (!old || old.playerId !== this.player.id || old.enabled !== enabled ||
        old.discoveredGate !== discovered || old.pacificFinishes !== count)
      this._hiddenRoadDiscovery = hiddenRoadDiscoverySnapshot(this.profile, this.player.id, enabled);
    return this._hiddenRoadDiscovery;
  }
  _syncHiddenRoadDiscovery() {
    this.duel.state.hiddenRoadDiscovery = this.getHiddenRoadDiscovery();
  }
  _discoverHiddenRoadGate(event, state) {
    const j = state?.hiddenRoadJourney;
    if (state !== this.duel.state || state.status !== 'exploring' || state.hiddenRoadVisit ||
        !this.runId || state.playerId !== this._runPlayerId || this._runPlayerId !== this.player.id ||
        !j?.departed || j.phase !== 'choice' || !j.choiceReady ||
        event?.phase !== 'choice' || event.journeyId !== j.id ||
        !this._switches().enabled('hidden-road') || this.profile.wasteland?.version !== 1 ||
        this.profile.wasteland.discoveredGate === true) return false;
    this._refreshPlayer();
    if (this.profile.wasteland?.version !== 1 || this.profile.wasteland.discoveredGate === true) return false;
    this.profile = {...this.profile, wasteland: {...this.profile.wasteland, discoveredGate: true}};
    this._saveProfile();
    return true;
  }
  // Scrapdome events (docs/SCRAPDOME.md 6): offered in the yard to a player who
  // found the gate. Never from the menu.
  arenaAvailable() {
    return this.wastelandUnlocked();
  }
  arenaVenueAvailable(venueId) {
    return arenaVenueAvailable(this._switches(), this.profile, venueId);
  }
  warlordsAvailable() {
    return this.arenaAvailable();
  }
  startWarlordFight(warlordId, {waterRoad = null} = {}) {
    this._refreshPlayer();
    const state = this.duel.state;
    const ownRematch = state.arena?.mode === 'warlord' &&
      state.arena.warlordId === warlordId && this._runPlayerId === this.player.id &&
      state.playerId === this.player.id;
    if (!this.warlordsAvailable() || !BUILT_WARLORD_IDS.includes(warlordId) ||
        !warlordEnabled(this.duel, warlordId) ||
        !warlordUnlockSatisfied(this.profile, warlordId) ||
        !(this.isYardHomeActive() || ownRematch)) return false;
    return this._startArenaFight({warlordId, opponents: 1, waterRoad});
  }
  beginWarlordFight() {
    if (this._runPlayerId !== this.player.id ||
        this.duel.state.playerId !== this.player.id || !this.warlordsAvailable()) return false;
    this._clearHiddenRoadInput();
    return beginWarlordEvent(this.duel);
  }
  fuelRunAvailable() {
    return this.arenaAvailable() && this._switches().enabled('fuel-run') === true &&
      this.profile.wasteland?.rank >= 6;
  }
  bountyHuntAvailable() {
    return this.arenaAvailable() && this._switches().enabled('bounty-hunt') === true &&
      this.profile.wasteland?.rank >= 9;
  }
  convoyRaidAvailable() {
    return this.arenaAvailable() && this._switches().enabled('convoy-raid') === true &&
      this.arenaVenueAvailable('salt-flats') && warlordHold(this.profile, 'tollkeeper') > 0;
  }
  ambushAlleyAvailable() {
    return this.arenaAvailable() && this._switches().enabled('ambush-alley') === true &&
      this.profile.wasteland?.rank >= 12;
  }
  startArenaEvent({venueId = 'scrapdome', mode = 'last-car-rolling', opponents = this._arenaOpponents ?? 3, job = null} = {}) {
    if (!Object.hasOwn(ARENA_VENUES, venueId) || !['last-car-rolling', 'fuel-run', 'bounty-hunt', 'convoy-raid', 'ambush-alley', 'world-job'].includes(mode)) return false;
    // A gas run is the one job here that is not one of the six: it is allowed only when gasRunAvailable() says so.
    // A notice-board job is the other job allowed here (the very definition the board hands over): only once the board is open and the note is read.
    if(mode==='world-job'&&(this._switches().enabled('story-everburn')!==true||venueId!=='scablands'||(isGasRun(job)?!this.gasRunAvailable():
      EVERBURN_SIDE_JOBS.includes(job)?!this._sideJobOpen(job):
      !EVERBURN_JOBS.includes(job)||emberStoryProps(this.profile,{available:true}).steps.find(step=>step.id===EMBER_JOBS[job.number-1])?.state!=='open')))return false;
    return this._startArenaFight({venueId, mode, opponents, job});
  }
  async startTownDrive(town) {
    if(this._switches().enabled('wasteland-town')!==true||!town||!this.isYardHomeActive())return false;
    const [{createTownWorld},{setScablandsTownLayout,clearScablandsTownLayout}]=await Promise.all([
      import('./town/town-world.js'),import('./world/scablands-ground.js')]);
    const layout=createTownWorld(town);
    setScablandsTownLayout(layout);
    const job={id:'town-drive',kind:'town-drive',seed:town.seed??0,steps:[],layout};
    if(this._startArenaFight({venueId:'scablands',mode:'world-job',opponents:0,job}))return true;
    clearScablandsTownLayout();
    return false;
  }

  // The town must already be saved by the Workshop screen. A failed profile
  // write leaves its completed car available to collect again.
  async collectTownCar(town, carId) {
    const playerId = this.player?.id;
    const {collectWorkshopCar} = await import('./town/town-workshop.js');
    if (this.player?.id !== playerId) return {ok: false, message: 'Choose your own town again.'};
    this._refreshPlayer();
    const previous = this.profile;
    const result = collectWorkshopCar(previous, town, carId, {playerId,
      enabled: this._switches().enabled('wasteland-cars') && this._switches().enabled('wasteland-town')});
    if (!result.ok || !result.changed) return result;
    this.profile = result.profile;
    if (!this._saveShopProfile(previous)) return {ok: false, message: 'The car could not be saved yet. It is still ready at the Workshop.'};
    this.duel.emit({garage: true});
    this._storyBonus();
    return result;
  }
  // HELI-RUSTWALL: FLY from the town's finished Helipad. The Scablands is loaded as the town's drive loads it (so it is drawn
  // with the town on it), then the helicopter visit runs there with the land handed to the session as plain inputs. What the
  // visit does goes back to the town as commands, and the town is saved when the visit ends.
  async startTownHeli(town, {departureRecord,onRefused} = {}) {
    if(this._switches().enabled('wasteland-town')!==true||!this.heliAvailable()||!town||!this.isYardHomeActive())return false;
    const playerId=this.player.id;
    const [{createTownWorld},{setScablandsTownLayout,clearScablandsTownLayout},townHeli,{dispatchTownCommand},
      {loadTownForFlight,saveTownAfterFlight}]=await Promise.all([
      import('./town/town-world.js'),import('./world/scablands-ground.js'),import('./town/town-heli.js'),import('./town/town-commands.js'),import('./town/town-page-store.js')]);
    let record;
    try { ({town,record}=await loadTownForFlight(town,playerId,departureRecord)); }
    catch(error){
      if(this.player.id===playerId&&this.isYardHomeActive())onRefused?.(error?.message||'Your saved town could not be opened for this flight.');
      return false;
    }
    if(this.player.id!==playerId||!this.isYardHomeActive())return false;
    const refusal=townHeli.scablandsVisitRefusal(town,{lessonsDone:heliOf(this.profile).lessons});
    if(refusal){onRefused?.(refusal);return false;}
    const layout=createTownWorld(town);
    setScablandsTownLayout(layout);
    const job={id:'town-drive',kind:'town-drive',seed:town.seed??0,steps:[],layout};
    if(!this._startArenaFight({venueId:'scablands',mode:'world-job',opponents:0,job})){clearScablandsTownLayout();return false;}
    this._townHeli={town,commands:events=>{for(const command of townHeli.townCommandsForHeliEvents(events))dispatchTownCommand(town,command);},
      save:()=>saveTownAfterFlight(town,{playerId,record}),clear:clearScablandsTownLayout};
    const st=this.duel.state;
    st.status='menu';
    if(this.visitHeli({scablands:townHeli.scablandsHeliInputs(town)}))return true;
    this._townHeli=null;this.returnToMenu();clearScablandsTownLayout();
    return false;
  }
  // TOWN-HAUL-JOB: a town job (src/world/jobs/town-jobs.js) from the town's mission card. The town keeps ticking while it is
  // driven, one tick every 10 real seconds outside race state, and serious news comes on the radio at most once a minute. Its
  // one mission result is settled once per run id, and the town is saved, when the job ends.
  async startTownJob(town, jobId, {previousJob, departureRecord, onRefused} = {}) {
    const arena=this.duel.state.arena;
    const refuse=message=>{
      if(previousJob)previousJob.townRetryMessage=message;
      else onRefused?.(message);
      return false;
    };
    if(this._switches().enabled('wasteland-town')!==true||!town)return refuse('This town job is unavailable.');
    if(!this.isYardHomeActive()&&!arena)return refuse('Return to the yard before starting a town job.');
    const previousRun=this._townJob, playerId=this.player.id;
    const stillCurrent=()=>this.player.id===playerId && this.duel.state.arena===arena &&
      (previousJob ? previousRun && this._townJob===previousRun && arena?.worldJob===previousJob : arena || this.isYardHomeActive());
    const [{townJobDefinition,createTownJobRun,townJobStaleMessage},{setScablandsTownLayout,clearScablandsTownLayout},
      {loadTownForDriveRetry,saveTownFromDrive},{StaleTownSaveError}]=await Promise.all([
      import('./world/jobs/town-jobs.js'),import('./world/scablands-ground.js'),import('./town/town-entry.js'),import('./town/town-store.js')]);
    if(!stillCurrent())return false;
    let saveGuard=departureRecord ? {town,record:departureRecord} : undefined;
    if(previousJob){
      const save=await (previousRun.settlement??previousRun.settle(previousJob));
      if(!stillCurrent())return false;
      // A temporary write failure still has unsaved work and the guard for that snapshot.
      saveGuard=save.saved || save.stale || previousJob.townSaveStale ? undefined : previousRun.saveGuard;
    }
    if(previousJob||!saveGuard){
      try { saveGuard=await loadTownForDriveRetry(town.id,playerId,saveGuard); }
      catch(error){
        if(!stillCurrent())return false;
        const refusal='Your saved town could not be opened for this run.';
        if(previousJob&&error instanceof StaleTownSaveError){
          previousJob.townSaveStale=true;
          previousJob.townSaveMessage=()=>townJobStaleMessage(error);
          delete previousJob.townRetryMessage;
          return false;
        }
        return refuse(previousJob ? error?.message || refusal : refusal);
      }
      if(!stillCurrent())return false;
      town=saveGuard.town;
    }
    // TOWN-FIRE-JOB: the ash line after the first fire depends on the Everburn: started (Hollis's note read or a job done), and
    // whether Old Smoke is beaten. Read here from the profile; the job never writes it.
    const ember=emberOf(this.profile);
    const job=townJobDefinition(town,jobId,{seed:(town.seed^((this._arenaSerial||0)+1)*7919)>>>0,
      ember:{started:ember.read===true||(ember.jobs?.length??0)>0,smokeBeaten:emberFurnaceDead(this.profile)}});
    if(!job)return refuse('This job is no longer open in your saved town.');
    setScablandsTownLayout(job.layout);
    if(!this._startArenaFight({venueId:'scablands',mode:'world-job',opponents:0,job})){
      clearScablandsTownLayout();
      return refuse('This town job could not start.');
    }
    const holdFires=job.townJob==='fire'?job.steps[0].buildings.map(building=>building.id):[];
    this._townJob=createTownJobRun({town,runId:this.runId,holdFires,saveGuard,
      save:(target,reason)=>saveTownFromDrive(target,reason,{playerId,saveGuard})});
    return true;
  }
  _townJobFrame(seconds){
    const state=this.duel.state,run=this._townJob;
    if(!run||state.arena?.worldJob?.definition?.kind!=='town-job'||state.status!=='racing'||state.paused||state.arena.result)return;
    const radio=run.frame(seconds);
    if(radio)this._storyRadioNow().sayTownLine(radio.lineId,{radioReport:radio.report});
  }
  _startArenaFight({opponents, warlordId = null, venueId = 'scrapdome', mode = 'last-car-rolling', job = null, waterRoad = null,
    replaceOpenRun = false}) {
    const state = this.duel.state;
    // Admission reads the current durable owner before creating any run state.
    // The existing failed-save guard keeps unsaved session progress intact.
    this._refreshPlayer();
    const available = mode==='world-job' ? this.wastelandUnlocked()&&!!job&&
      (job.id === 'story-night-1' || job.id === NIGHT_2_ID || job.id === OPEN_ROAM_ID || job.open ? this._switches().enabled('story-choices') === true :
        ['town-drive','town-job'].includes(job.kind)?this._switches().enabled('wasteland-town')===true:this._switches().enabled('story-everburn')===true) : warlordId ? this.warlordsAvailable() :
      mode === 'fuel-run' ? this.fuelRunAvailable() : mode === 'bounty-hunt' ? this.bountyHuntAvailable() :
        mode === 'convoy-raid' ? this.convoyRaidAvailable() :
        mode === 'ambush-alley' ? this.ambushAlleyAvailable() : this.arenaAvailable();
    const ambush = mode === 'ambush-alley';
    const venueAvailable = mode==='world-job' ? venueId==='scablands' : ambush ? venueId === 'pit' ||
      venueId === 'salt-flats' && this.arenaVenueAvailable(venueId) : this.arenaVenueAvailable(venueId);
    if (!available || !venueAvailable || mode === 'convoy-raid' && venueId !== 'salt-flats' ||
        !(this.isYardHomeActive() || state.arena)) return false;
    const count = ambush||mode==='world-job' ? 0 : mode === 'convoy-raid' ? 3 : Math.max(1, Math.min(3, Math.floor(Number(opponents)) || 3));
    // SHIPS-DECKS: a job's `vehicle` may pick one of the player's cars or lend one for this run; a loan writes nothing to the save.
    const run = mode==='world-job'&&this._switches().enabled('wasteland-town') ? jobForRun(job,{chosenCar:this.menuCar,owns:id=>isCarUnlocked(this.profile,id)}) : null;
    if (run?.refused) return false;
    if (run) job = run.job;
    const car = run?.car ?? (isCarUnlocked(this.profile, this.menuCar) ? this.menuCar : 'falcone_f42');
    if(CARS[car]?.workshop&&!this._switches().enabled('wasteland-cars'))return false;
    // The Workshop's machines go out only on Wasteland outings and jobs, never into an arena event (Kyle, 27 November 2026).
    if(CARS[car]?.workshop&&mode!=='world-job')return false;
    if (this._airOnlyRefused(car, venueId)) return false;
    if (replaceOpenRun && state.status !== 'arena_result') {
      this.resume();
      cleanupWorldJobLoan(this.duel);
    }
    const level = {easy: 0, medium: 1, hard: 2}[this.cpuDifficulty] ?? 1;
    const field = ARENA_FIELD.filter(key => key !== car).slice(0, count).map((key, index) => ({car: key, upgradeLevel: level,
      ...(mode === 'fuel-run' ? {brain: ['collector', 'rammer', 'hunter'][index]} : {})}));
    if (warlordId || ['fuel-run', 'bounty-hunt', 'convoy-raid', 'ambush-alley'].includes(mode)) this._rememberWarlordOwner();
    this._warlordSettlementRetry = null;
    this._fuelSettlementRetry = null;
    this.runId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this._runPlayerId = this.player.id; this._markedRaceKey = null; this._arenaOpponents = count;
    this._arenaSerial = (this._arenaSerial || 0) + 1;
    this.ghostRecorder = this.ghostRecord = this.ghostPose = this.grandPrixLapRecorder = null; this.lapTelemetryRecorder=null;this.ghostStatus = 'none';
    this.driftNotice = this.checkpointNotice = null;
    this._clearHiddenRoadInput(); this._stepAccumulator = 0;
    this._racePaint = getPaintAppearance(this.profile, car,
      {muddyHollowEnabled:true,yetiEnabled:this._switches().enabled('yeti'),labEnabled:this._switches().enabled('lab'),deepEnabled:this._switches().enabled('the-deep'),wastelandTownEnabled:this._switches().enabled('wasteland-town')}); this._racePaintCar = car;this._raceRoof=getRoadRoofLook(this.profile,car,{yetiEnabled:this._switches().enabled('yeti')});
    this.audio.unlock(); this.audio.setPaused(false);
    const options = {mode, venueId, car, driverId: getEquippedDriverId(this.profile),
      upgrades: getUpgradeLevels(this.profile, car), difficulty: this._raceSettings.difficulty,
      cpuDifficulty: this.cpuDifficulty, seed: (1989 + this._arenaSerial * 7919) >>> 0,
      playerId: this.player.id, opponents: field, weaponLevels: getProfileWeapons(this.profile).levels,
      arsenalRank:this.profile.wasteland?.rank||1,
      weaponLoadout: getCarLoadout(this.profile,this._arsenalOptions()), combatArmorKit: this._combatArmorKit(car),
      combatCarbonPlates: carbonPlatesOwned(this.profile, this._switches()),
      combatRoofLook: getEquippedRoofLook(this.profile, car),
      crewId: selectedCrewId(this.profile,{warlordCardsEnabled:this._switches().enabled('warlord-cards') && this._switches().enabled('crew-gear')}), ...(mode==='world-job'?{job}:{})};
    // WATER-HOOKS: a Water Road game, asked for by the Story card (or a rematch of one), and its radio line.
    const waterLine = this._waterRoad().arenaStarted({mode, venueId, warlordId, runId: this.runId, rematch: !!state.arena});
    // Vesper speaks after the Baron's first defeat only, never after a rematch.
    options.waterRoad = this._waterRoad().available() ? (warlordId ? waterRoad : this._waterRoad().run?.mark) : null;
    const started = warlordId ? startWarlordEvent(this.duel, {...options, warlordId}) :
      this.duel.startArenaEvent(options);
    if (started && mode === 'world-job' && job.open) {
      const state = this.duel.state;
      state.arena.worldJob.savedOpenAtStart = {
        ledger: savedLedger(this.profile), open: savedOpenRecord(this.profile),
      };
      const armour = job.open.world.open.car.armour;
      if (Number.isFinite(armour)) state.armor = Math.min(state.maxArmor, armour);
    }
    this._waterStartLine = started ? waterLine : null; // said when the fight begins (see the listener)
    return started;
  }
  // ---- the helicopter --------------------------------------------------
  // Special cars travel only by air while the helicopter is on: they drive
  // only on the course where they were last set down (Tremblant Woods until
  // flown), so never into the Wasteland or an arena either.
  _airOnlyRefused(car, courseId) {
    if (this._switches().enabled('helicopter') !== true || !isAirOnlyCar(car) || carAt(this.profile, car) === courseId) return false;
    this.courseAccessMessage = `The ${CARS[car].name} travels only by air. Fly it here from the helipad first.`;
    return true;
  }
  // Leave a helicopter visit: keep the session's own changes (its heli
  // field and the credits it spent or earned) on top of the current profile.
  _leaveHeli() {
    const session = this.heliSession;
    if (!session) return;
    this._cancelStoryThanks();
    this.heliSession = null; this.heliMapOpen = false; // MAP-VIEW
    const left = session.leave();
    // HELI-RUSTWALL: the visit's last word to the town (the fire still burning, the map seen), then the town is saved.
    const town = this._townHeli;
    if (town) { this._townHeli = null; town.commands(session.takeEvents()); town.clear(); void town.save().catch(error => console.error('The town could not be saved after the flight:', error)); }
    const spent = left.credits - (this._heliCreditsAtStart ?? left.credits);
    this.profile = {...this.profile, credits: Math.max(0, this.profile.credits + spent), ...(left.heli ? {heli: left.heli} : {}), ...(left.lab ? {lab: left.lab} : {}), ...(left.story ? {story: left.story} : {})};
    this._saveProfile();
    this.heliAudio.stop();
  }
  // ---- H2 Fire (docs/HELI_FIRE.md) ----------------------------------------
  // Forest fires need both switches; off, nothing below changes anything.
  _fireOn() {
    return this._switches().enabled('helicopter') === true && this._switches().enabled('forest-fire') === true;
  }
  // Where an animal of the wildlife count may stand on a course: off the road,
  // out of lakes and walls, anywhere in the square (not only near the road).
  _surveyStand(courseId, world) {
    this._standCheckers ??= new Map();
    if (!this._standCheckers.has(courseId)) this._standCheckers.set(courseId, wildlifeRules.createPlacementChecker(world.course));
    const checker = this._standCheckers.get(courseId);
    return (x, z) => !!checker.inspect(x, z, {maxEdge: Infinity, open: true}); // open ground, so the count's animals can be seen from the air
  }
  // A course model at the helicopter's seed, built once, for fire grids; it
  // never touches the course being raced or flown.
  _fireCourse(courseId) {
    if (!this._fireCourses.has(courseId)) {
      const course = new Course(COURSE.find(stage => stage.id === courseId), 1989);
      this._fireCourses.set(courseId, {course, ground: groundFromCourse(course)});
    }
    return this._fireCourses.get(courseId);
  }
  // The play day counts when a player who flies becomes active on a date, so
  // closures count days the player only races; a fire burning takes its
  // three day steps. A player who has never flown gains nothing.
  _noteFirePlayDay(date = todayString()) {
    if (!this._fireOn() || !this.player || !this.profile?.heli) return false;
    const noted = notePlayDay(this.profile, date, {enabled: true});
    if (!noted.ok || !noted.newDay) return false;
    let profile = noted.profile;
    const burning = fireOf(profile);
    if (burning) {
      const loaded = this._fireCourse(burning.courseId);
      profile = fireOnNewDay(profile, {enabled: true, world: fireWorld(loaded, courseSite(loaded.course, loaded.ground, burning.courseId))}).profile;
    }
    this.profile = profile;
    this._saveProfile();
    return true;
  }
  _fireClosedRefused(stage) {
    if (!this._fireOn() || !courseClosed(this.profile, stage.id, undefined, {enabled: true})) return false;
    this.courseAccessMessage = closureCard(this.profile, stage.id, undefined, {enabled: true, name: stage.name}).refusal;
    return true;
  }
  // Buy back a course closed after a forest fire, from the course menu.
  buyBackCourse(courseId) {
    if (this.duel.state.status !== 'menu') return {ok: false, reason: 'Return to the menu first.'};
    if (!this._fireOn()) return {ok: false, reason: 'Forest fires are not available yet.'};
    this._refreshPlayer();
    const result = buyBackSave(this.profile, courseId, {enabled: true});
    if (result.ok) { this.profile = result.profile; this._saveProfile(); this.duel.emit({courses: true}); }
    return result;
  }
  forestFireEnabled() { return this._fireOn(); }
  // What the renderer draws burnt on a course (FIRE-VIEW): its stage, smoke,
  // scars, and the cells the fire being fought has burnt. Null when normal.
  fireLookFor(courseId) {
    if (!this._fireOn() || !this.profile?.heli) return null;
    const heli = this.heliSession?.profile?.heli ?? this.profile.heli;
    // Worked out again only when the helicopter save or the course changes.
    if (this._fireLook?.heli === heli && this._fireLook.courseId === courseId) return this._fireLook.look;
    const profile = {...this.profile, heli}, on = {enabled: true};
    const fire = fireOf(profile), burning = fire?.courseId === courseId, live = burning ? fire.burnt : [];
    const stage = burnStage(profile, courseId, undefined, on), scars = scarLooks(profile, courseId, undefined, on);
    // A fire burning here has a look from the start, so the burnt trunks'
    // colour is ready before the first cell goes out.
    const look = !stage && !scars.length && !burning ? null
      : Object.freeze({stage, smoke: burnSmoke(profile, courseId, undefined, on), scars, live: Object.freeze([...live])});
    this._fireLook = {heli, courseId, look};
    return look;
  }
  heliAvailable() {
    return !!this.player && this._switches().enabled('helicopter') === true;
  }
  // From the main menu to the helipad: where the helicopter last stood, else Tremblant Woods (HELI-JOB-CLARITY).
  visitHeli({mode = 'assisted', scablands = null} = {}) {
    if (this.duel.state.status !== 'menu' || !this.heliAvailable()) return false;
    this._refreshPlayer();
    this._storyPending = null; this._storyLeave();
    const car = this.menuCar, driverId = getEquippedDriverId(this.profile);
    this.runId = this._runPlayerId = this._markedRaceKey = null;
    this.ghostRecorder = this.ghostRecord = this.ghostPose = this.grandPrixLapRecorder = null; this.lapTelemetryRecorder = null; this.ghostStatus = 'none';
    this._stepAccumulator = 0; this.heliLog = []; this.heliCamera = 0; this.skiCamera = 0; this.skiHelp = false; this._heliCar = car;
    this.audio.unlock(); this.audio.setPaused(false);
    const loadCourse = courseId => {
      if (!this.duel.startHeliVisit({courseId, playerId: this.player.id, car, driverId,
        upgrades: getUpgradeLevels(this.profile, car), seed: 1989,
        difficulty: this._raceSettings.difficulty})) throw new Error(`Cannot fly to ${courseId}`);
      return {course: this.duel.course, ground: groundFromCourse(this.duel.course)};
    };
    const today = new Date(), pad = n => String(n).padStart(2, '0');
    this._heliCreditsAtStart = this.profile.credits;
    const fireOn = this._fireOn();
    if (fireOn) this.heliAudio.preloadFire?.();
    this.heliSession = createHeliSession({profile: this.profile, enabled: true, loadCourse, carId: car, mode, difficulty: this._raceSettings.difficulty,
      fireEnabled: fireOn, rescueEnabled: fireOn && this._switches().enabled('rescue') === true, summitRunEnabled: fireOn && this._switches().enabled('rescue') === true && this._switches().enabled('summit-run') === true,
      koganePassEnabled: this._switches().enabled('kogane-pass') === true,
      koganeStoryEnabled: this._storyAvailable(), // STORY-KOGANE-HOOKS: the story's dispatch job
      drivingLessonAt: this.drivingLessonsAvailable() ? (courseId, carId) => this._heliLessonAt(courseId, carId) : null,
      // MAP-VIEW: the pilot's map switch and the secret courses whose own switches are on.
      pilotMapEnabled: this._switches().enabled('pilot-map') === true, secretCourses: this._secretCoursesOn(),
      labEnabled: this._switches().enabled('lab') === true, // LAB-VIEW
      logbookEnabled: this._switches().enabled('heli-logbook') === true,
      skinsEnabled: this._switches().enabled('heli-skins') === true, wildlifeEnabled: this._switches().enabled('wildlife') === true,
      // SKI-VIEW: heli-skiing needs Summit Run (the session checks that too).
      heliSkiingEnabled: this._switches().enabled('heli-skiing') === true,
      scablands, // HELI-RUSTWALL: the Scablands' land when flown from the town's Helipad (startTownHeli), else null
      wildlife: wildlifeRules, wildlifeApproved, surveyStand: (courseId, world) => this._surveyStand(courseId, world), playerName: this.player.name, loadFireCourse: courseId => this._fireCourse(courseId),
      today: `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`,
      persist: profile => {
        // Credits the session charged since its last save move the app's
        // credits by the same amount; its heli field is its own.
        const spent = profile.credits - (this._heliCreditsAtStart ?? profile.credits);
        this._heliCreditsAtStart = profile.credits;
        // The delivery marks the story in the same change as its pay, so the story field comes back with the helicopter's.
        this.profile = {...this.profile, credits: Math.max(0, this.profile.credits + spent), ...(profile.heli ? {heli: profile.heli} : {}), ...(profile.lab ? {lab: profile.lab} : {}), ...(profile.story ? {story: profile.story} : {})};
        this._saveProfile();
      }});
    // HELI-RUSTWALL: in the Scablands the game is already on the land (startTownHeli); it shows the helicopter now.
    if (scablands) { this.duel.state.status = 'heli'; this.duel.state.heliVisit = {courseId: 'scablands'}; }
    this.setInputContext(null);
    this._heliEvents(this.heliSession.start());
    return true;
  }
  _heliEvents(events) {
    const practice = this.controlCourse?.flight;
    if (practice) {
      observeFlightPracticeEvents(this.controlCourse, events);
      events = events.filter(event => event.type !== 'radio' || event.line === 'heli.radio.fuel.out');
    }
    for (const event of events) {
      if (event.type === 'cue') { if (event.pitch > 0) this.heliAudio.play(event.id, {rate: event.pitch / 1000}); else this.heliAudio.play(event.id); }
      else if (event.type === 'fireHiss') this.heliAudio.play('heli.fire.hiss', {scale: Math.min(1, .3 + event.litres / 150)});
      else if (event.type === 'radio') { if (!practice) this.heliAudio.say(event.line); }
      else this.heliAudio.event(event);
      if (event.type === 'crashed' && !practice) this.heliAudio.say('heli.radio.crash');
      // STORY-KOGANE-HOOKS: Roger's offer as words when the job is taken (Brian's recorded line plays); the chime and Daichi's thanks
      // when the crate is down (after Brian's recorded "Delivered" line).
      if (event.type === 'jobTaken' && event.job?.story === 'kogane') this._storySay('story.kogane.roger.offer', {quiet: true});
      if (event.type === 'jobDone' && event.job?.story === 'kogane') {
        this._storyBonus();
        this._cancelStoryThanks();
        this._storyThanks = this._storyTimer(() => { this._storyThanks = null; this._storySay('story.kogane.daichi.thanks'); }, 3200);
      }
    }
    this._townHeli?.commands(events);
    if (events.length) this.heliLog = [...this.heliLog, ...events].slice(-40);
    if (events.length) this.duel.emit({heli: true});
  }
  heliView() {
    const session = this.heliSession, view = session?.view() ?? null;
    // The hook's ground ring is drawn from the view; it joins it here (drawing only).
    const hookGuide = view && session.hookGuide?.();
    return hookGuide ? Object.freeze({...view, hookGuide}) : view;
  }
  // HELI-LANDED: both exits keep the fuel. Shut down opens the race setup for the course the helicopter is
  // standing on (returnToMenu picks it); Race here starts the race on that course (HELI-PAY-CONTINUE).
  heliLanded(action) {
    const arrival = landedArrival(this.heliView(), this.profile);
    if (!arrival || !['race', 'shutdown'].includes(action)) return false;
    if (action === 'race') {
      if (arrival.waiting || !COURSE.some(course => course.id === arrival.courseId) || !isCourseUnlocked(this.profile, arrival.courseId)) return false;
      // A refusal (an air-only car elsewhere, a closed course) falls through to the race setup, which says why.
      if (this.raceHere({courseId: arrival.courseId, carId: arrival.carId})) return true;
    }
    if (this.heliSession) this.returnToMenu();
    return true;
  }
  // Where the helicopter stands when a visit ends: the race setup should open on that course with the car
  // parked there, so a flight to another course continues there instead of showing the last circuit raced.
  // Nothing is chosen at the home pad (the visit began there) or off a race course.
  _heliLandingChoice() {
    const view = this.heliView();
    if (!view || view.phase !== 'flying' || !view.heli?.onGround || view.courseId === HOME_COURSE) return null;
    const stage = COURSE.find(course => course.id === view.courseId);
    if (!stage || !isCourseUnlocked(this.profile, stage.id)) return null;
    const carId = landedArrival(view, this.profile)?.carId;
    return {eventId: stage.id, ...(carId && isCarUnlocked(this.profile, carId) ? {car: carId} : {})};
  }
  heliBuyFuel(kg = Infinity) {
    const result = this.heliSession?.buyFuel(kg) ?? {ok: false};
    this._heliEvents(this.heliSession?.takeEvents() ?? []);
    return result;
  }
  heliSetDestination(courseId) {
    return this.heliSession?.setDestination(courseId) ?? false;
  }
  // MAP-VIEW: the pilot's map screen (docs/PILOT_MAP.md section 3). The map only draws; the one thing it
  // does is set the destination through the session, as the dispatch board does. It never pauses or moves the helicopter.
  heliMapAvailable() {
    return !this.controlCourse?.flight && !!this.heliSession && this._switches().enabled('pilot-map') === true;
  }
  setHeliMap(open) {
    const next = open === true && this.heliMapAvailable();
    if (next === this.heliMapOpen) return next;
    this.heliMapOpen = next;
    this.heliAudio.play(next ? 'map.open' : 'map.close');
    this.duel.emit({heli: true});
    return next;
  }
  heliMapPick(courseId) {
    const set = this.heliSetDestination(courseId);
    if (set) { this.heliAudio.play('map.pin'); this.duel.emit({heli: true}); }
    return set;
  }
  // The ground's height on the course last loaded (the renderer paints signs and corner names on it); read only.
  heliGroundHeight(x, z) {
    const course = this.duel.course;
    if (this._mapGroundCourse !== course) { this._mapGround = groundFromCourse(course); this._mapGroundCourse = course; }
    return this._mapGround.height(x, z);
  }
  // The Lab's moving-map upgrade (docs/LAB.md 4.2) adds the grid and bearings.
  heliMovingMap() {
    return labOf(this.profile).owned?.['moving-map'] === true;
  }
  // The five secret variants whose own switches are on (their signs are drawn only then).
  _secretCoursesOn() {
    return SECRET_IDS.filter(id => { const flag = CIRCUIT_MANIFESTS.find(manifest => manifest.id === id)?.flag; return flag && this._switches().enabled(flag) === true; });
  }
  // Race here: leave the helicopter and start the normal race on this course
  // with this car. Flying never changes how the race runs.
  raceHere({courseId, carId}) {
    const stageIndex = COURSE.findIndex(stage => stage.id === courseId);
    if (!this.heliSession || stageIndex < 0 || !isCourseUnlocked(this.profile, COURSE[stageIndex])) return false;
    if (this._airOnlyRefused(carId && isCarUnlocked(this.profile, carId) ? carId : this.menuCar, courseId)) return false;
    if (this._fireClosedRefused(COURSE[stageIndex])) return false;
    this.returnToMenu();
    this.menuStage = stageIndex;
    if (carId && isCarUnlocked(this.profile, carId)) this.menuCar = carId;
    return this.startCampaign({startStage: stageIndex, car: this.menuCar});
  }
  // ---- driving lessons from the helipad (docs/DRIVING_LESSONS.md 12.6) ---------------
  // The next driving lesson on a course for a car that is open and not yet done,
  // or null: the same rows and rules the menu's board uses, for that course and car.
  _heliLessonAt(courseId, carId) {
    if (!this.drivingLessonsAvailable() || !this.player?.id) return null;
    const model = driveLessonBoardModel({...this.driveLessonProps(), courseId, carId});
    if (model.selected?.id !== courseId || !model.start || this._airOnlyBlocked(carId, courseId) ||
        courseClosed(this.profile, courseId, undefined, {enabled: this._fireOn()})) return null;
    const next = model.rows.find(row => row.open && !row.done);
    return next ? {id: next.id, name: next.name} : null;
  }
  // The air-only rule without its side effect (no message): an air-only car drives only where it was set down.
  _airOnlyBlocked(car, courseId) {
    return this._switches().enabled('helicopter') === true && isAirOnlyCar(car) && carAt(this.profile, car) !== courseId;
  }
  // The pad's Driving rows: the menu's own rows for the home course and the car at the pad. An air-only car
  // away from the pad takes no lesson here and the row says where it is. Null when driving lessons are off.
  heliDrivingBoard() {
    if (!this.heliSession || !this.drivingLessonsAvailable() || !this.player?.id) return null;
    const model = driveLessonBoardModel({...this.driveLessonProps(), courseId: HOME_COURSE, carId: this._heliCar});
    const carId = model.car?.id;
    if (carId && this._airOnlyBlocked(carId, HOME_COURSE)) {
      const where = carAt(this.profile, carId), name = HELI_DESTINATIONS[where]?.name ?? COURSE.find(course => course.id === where)?.name ?? where;
      return {rows: model.rows.map(row => ({...row, open: false, done: false})), notes: [`Your ${CARS[carId].name} is at ${name}.`], request: null};
    }
    return {rows: model.rows, notes: model.reason ? [model.reason] : [], request: model.start};
  }
  // Start a driving lesson from the pad: the helicopter visit ends and the menu's startLesson runs.
  heliStartDriving(lessonId) {
    const board = this.heliDrivingBoard(), row = board?.rows.find(item => item.id === lessonId);
    if (!board) return {ok: false, reason: 'Driving lessons are not available.'};
    if (!row || !(row.open || row.done) || !board.request) return {ok: false, reason: board.notes[0] ?? 'That driving lesson is not open yet.'};
    return this._driveFromHeli({...board.request, lessonId});
  }
  // Lesson here: the lesson offered beside Race here, on the course the car was set down on.
  lessonHere({courseId, carId, lessonId}) {
    if (!this.heliSession || !this.drivingLessonsAvailable() || this._airOnlyBlocked(carId, courseId)) return false;
    const model = driveLessonBoardModel({...this.driveLessonProps(), courseId, carId});
    if (model.selected?.id !== courseId || !model.start) return false;
    return this._driveFromHeli({...model.start, lessonId}).ok;
  }
  _driveFromHeli(request) {
    const stageIndex = COURSE.findIndex(stage => stage.id === request.courseId);
    if (stageIndex < 0 || this._airOnlyRefused(request.carId, request.courseId) || this._fireClosedRefused(COURSE[stageIndex])) return {ok: false, reason: this.courseAccessMessage || 'That course is not available.'};
    this.returnToMenu();
    this.menuStage = stageIndex; this.menuCar = request.carId; this.driveLessonCourse = request.courseId;
    if (!this.openDrivingLessons()) return {ok: false, reason: 'Driving lessons are not available.'};
    // The menu's own start call names the car `car`; its board's request names it `carId`.
    this._heliLessonPromise = this.startLesson({...request, car: request.carId});
    return {ok: true};
  }
  returnToYard() {
    if (!this.duel.state.arena) return false;
    // STORY-NIGHT-2-FLOW: from a story night the way back to the yard skips the Wasteland arrival.
    const world = this.duel.state.arena.worldJob;
    const storyNight = !!(world?.night1 || world?.night2) && this._switches().enabled('story-choices') === true;
    this.returnToMenu();
    return this.visitWasteland({arrived: storyNight});
  }
  visitWasteland({arrived = false} = {}) {
    if (this.duel.state.status !== 'menu') return false;
    this._refreshPlayer();
    const discovery = this.getHiddenRoadDiscovery();
    if (!discovery.enabled || !discovery.discoveredGate) return false;
    if (this._airOnlyRefused(this.menuCar, 'pacific-canyon')) return false;
    const car = this.menuCar, driverId = getEquippedDriverId(this.profile);
    this.runId = this._runPlayerId = this._markedRaceKey = null;
    this._settledHiddenRoadJourney = null;
    this._settledMuddyHollowDeparture = null;
    this.ghostRecorder = this.ghostRecord = this.ghostPose = this.grandPrixLapRecorder = null; this.lapTelemetryRecorder=null;this.ghostStatus = 'none';
    this.driftNotice = this.checkpointNotice = null;
    this._clearHiddenRoadInput(); this._stepAccumulator = 0;
    this._racePaint = getPaintAppearance(this.profile, car,
      {muddyHollowEnabled:true,yetiEnabled:this._switches().enabled('yeti'),labEnabled:this._switches().enabled('lab'),deepEnabled:this._switches().enabled('the-deep'),wastelandTownEnabled:this._switches().enabled('wasteland-town')}); this._racePaintCar = car;this._raceRoof=getRoadRoofLook(this.profile,car,{yetiEnabled:this._switches().enabled('yeti')});
    this.audio.unlock(); this.audio.setPaused(false);
    const started = this.duel.startHiddenRoadVisit({playerId: this.player.id, car, driverId,
      upgrades: getUpgradeLevels(this.profile, car), seed: this.getMenuSeed(0),
      difficulty: this._raceSettings.difficulty});
    if (started && (arrived === true || this._switches().enabled('story-choices') === true && discovery.discoveredGate))
      arriveHiddenRoadVisitAtOnce(this.duel);
    return started;
  }
  showNightAvailable(...args) { return this._bowl.showNightAvailable(...args); }
  showNightChoices(...args) { return this._bowl.showNightChoices(...args); }
  clearShowNightMessage(...args) { return this._bowl.clearShowNightMessage(...args); }
  skipBowlSchoolOffer(...args) { return this._bowl.skipBowlSchoolOffer(...args); }
  startBowlSchool(...args) { return this._bowl.startBowlSchool(...args); }
  showNightRun(...args) { return this._bowl.showNightRun(...args); }
  startShowNight(...args) { return this._bowl.startShowNight(...args); }
  continueShowNight(...args) { return this._bowl.continueShowNight(...args); }
  leaveShowNight(...args) { return this._bowl.leaveShowNight(...args); }
  _settleShowNight(...args) { return this._bowl._settleShowNight(...args); }
  _showNightCue(...args) { return this._bowl._showNightCue(...args); }
  turnShowChoices(...args) { return this._bowl.turnShowChoices(...args); }
  turnShowView(...args) { return this._bowl.turnShowView(...args); }
  startTurnShow(...args) { return this._bowl.startTurnShow(...args); }
  beginTurn(...args) { return this._bowl.beginTurn(...args); }
  _recordTurnGo(...args) { return this._bowl._recordTurnGo(...args); }
  passTurnKeyboard(...args) { return this._bowl.passTurnKeyboard(...args); }
  leaveTurnShow(...args) { return this._bowl.leaveTurnShow(...args); }
  _endTurnShow(...args) { return this._bowl._endTurnShow(...args); }
  _turnHandoffKey(...args) { return this._bowl?._turnHandoffKey(...args) ?? false; }
  _saveBowlProgress({registry, changed, mergeUnsaved}) {
    if (changed && !savePlayers(registry)) return false;
    if (this.profileSaved === false) {
      // Keep unrelated unsaved edits in the session.
      this.profile = mergeUnsaved(this.profile);
    } else {
      this.players = registry;
      this.player = activePlayer(registry);
      this.profile = this.player.profile;
      this._rememberWarlordOwner();
    }
    return true;
  }
  _prepareBowlRace(car) {
    this.helpVisible = false;
    this.runId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this._runPlayerId = this.player.id;
    this._markedRaceKey = null;
    this.ghostRecorder = this.ghostRecord = this.ghostPose = this.grandPrixLapRecorder = null;
    this.lapTelemetryRecorder = null;
    this.ghostStatus = 'none';
    this._racePaint = getPaintAppearance(this.profile, car, {
      muddyHollowEnabled: true, yetiEnabled: this._switches().enabled('yeti'),
      labEnabled: this._switches().enabled('lab'), deepEnabled: this._switches().enabled('the-deep'),
      wastelandTownEnabled: this._switches().enabled('wasteland-town'),
    });
    this._racePaintCar = car;
    this._raceRoof = getRoadRoofLook(this.profile, car, {yetiEnabled: this._switches().enabled('yeti')});
    this.audio.unlock();
    this.audio.setPaused(false);
    this.keys = {};
    this._resetKeyboardInput();
    this._stepAccumulator = 0;
  }
  _clearHiddenRoadInput() {
    this.keys = {};
    this._resetKeyboardInput();
    this._footPointer.lookX = this._footPointer.lookY = 0;
    this._footPointer.fire = this._footPointer.aim = false;
    this.duel.setInput({throttle: 0, brake: 0, steer: 0, boost: false,
      shiftUp: false, shiftDown: false, interact: false});
  }
  chooseHiddenRoad(choice) {
    const state = this.duel.state;
    if (!this.runId || state.playerId !== this._runPlayerId ||
        this._runPlayerId !== this.player.id || !this.duel.chooseHiddenRoad(choice)) return false;
    this._clearHiddenRoadInput();
    return true;
  }
  _markActiveRace(state){
    if(this.duel.drivingLesson)return;
    const yetiInput=(COURSE[state.stageIndex]?.id==='summit-run'||isSummitAttack(COURSE[state.stageIndex]))&&validYetiSeed(state.yetiSeed)&&
      this._switches().enabled('summit-run')&&this._switches().enabled('yeti');
    if(state.arena||state.bowlNight||state.mode==='grandprix'&&!yetiInput)return;
    if(COURSE[state.stageIndex]?.practice||!isCourseUnlocked(this.profile,state.stageIndex))return;
    const key=`${this.runId}:${state.stageIndex}`;
    if(!this.runId||this._markedRaceKey===key||this.profile.settledResults.includes(key))return;
    const pending=this.profile.activeRace?.key===key?this.profile.activeRace:{pendingPoliceFineCount:0,pendingPoliceFines:0};
    this._markedRaceKey=key;this.profile={...this.profile,activeRace:{...pending,key,runId:this.runId,stageIndex:state.stageIndex,stageId:COURSE[state.stageIndex]?.id,car:state.car,driverId:state.driverId,cpuDifficulty:state.cpuDifficulty||this.cpuDifficulty,
      ...(yetiInput?{yetiSeed:state.yetiSeed,...(state.mode==='grandprix'?{mode:'grandprix'}:{})}:{})}};this._saveProfile();
  }
  requestNavigation(action){
    if(!['restart','menu'].includes(action))return false;
    // One action is enough. The normal navigation paths settle unfinished
    // earnings once, preserve the saved bank, and clear held driving inputs.
    if(action==='restart')this.restart();else this.returnToMenu();return true;
  }
  addPlayer(name){
    if(this.duel.state.status!=='menu')return {ok:false,reason:'Return to the menu to change players.'};
    this._refreshPlayers();
    const result=createPlayer(this.players,name);if(!result.ok)return result;
    this.players=result.registry;this.player=activePlayer(this.players);this.profile=this.player.profile;this._restoreRaceSettings({defaultsOnly:true});this._rememberRaceSettings();this.profileSaved=savePlayers(this.players);this.duel.emit({playerChanged:true});return {...result,registry:this.players,player:this.player};
  }
  selectPlayer(id){
    if(this.duel.state.status!=='menu')return false;
    this._storyPending=null;this._water?.clear(); // the story's race belongs to the player who asked for it
    this._refreshPlayers();if(!this.players.players.some(p=>p.id===id))return false;
    this.players=selectPlayer(this.players,id);this.player=activePlayer(this.players);this.profile=this.player.profile;this._restoreRaceSettings();this._rememberRaceSettings();this._recoverInterruptedRace();this._noteFirePlayDay();this.profileSaved=savePlayers(this.players);this.duel.emit({playerChanged:true});return true;
  }
  isYardHomeActive(){
    const state=this.duel.state, journey=state.hiddenRoadJourney;
    if(state.status!=='exploring'||journey?.phase!=='arrived'||!journey.departed||
      state.playerId!==this.player.id||!this._switches().enabled('hidden-road')||
      !this.wastelandUnlocked()||
      this.profile.wasteland?.discoveredGate!==true)return false;
    const visit=state.hiddenRoadVisit;
    return !visit||(visit.playerId===this.player.id&&visit.journeyId===journey.id);
  }
  wastelandUnlocked(){
    return wastelandUnlocked(this.profile);
  }
  // The released switch states, before the race view narrows the Wasteland rules.
  _switches(){
    return this.duel.featureFlags?.base||this.duel.featureFlags;
  }
  _wastelandShopAccess(){
    return this.duel.state.status==='menu'||this.isYardHomeActive();
  }
  _saveShopProfile(previous){
    if(this._saveProfile())return true;
    this.profile=previous;
    this.players=replacePlayerProfile(this.players,this.player.id,previous);
    this.player=activePlayer(this.players);
    this._syncHiddenRoadDiscovery();
    return false;
  }
  _arsenalOptions(){
    return {wastelandEnabled:this.wastelandUnlocked(),
      arsenalEnabled:this._switches().enabled('arsenal')===true,
      arsenalWave3Enabled:this._switches().enabled('arsenal-wave3')===true,...this._townGearOptions()};
  }
  // WEAPON-WATER-CANNON: town gear in the Armory needs the player's own town to have finished its building (the water cannon,
  // a Fire Station). The town lives in its own store, so the first ask reads it once (memory only in QA) and the town screen
  // tells the app again each time it loads or saves the town (noteOwnTown). Held in memory only; nothing is saved.
  _townGearOptions(){
    const waterCannonEnabled=this._switches().enabled('water-cannon')===true,playerId=this.player?.id;
    const known=this._townGear?.playerId===playerId?this._townGear:null;
    if(waterCannonEnabled&&!known&&playerId)this._readTownGear(playerId);
    return {waterCannonEnabled,townBuildings:known?.buildings??[]};
  }
  noteOwnTown(town){
    if(!this.player?.id||!town?.mayors?.includes(this.player.id))return;
    void import('./town/town-gear.js').then(({finishedTownBuildings})=>{
      const buildings=finishedTownBuildings(town),before=this._townGear?.playerId===this.player?.id?this._townGear.buildings:[];
      this._townGear={playerId:this.player.id,buildings};
      if(buildings.join()!==before.join())this.duel.emit({garage:true});
    });
  }
  _readTownGear(playerId){
    if(this._townGearReading===playerId)return;
    this._townGearReading=playerId;
    const qa=typeof __DUEL_QA__!=='undefined'&&__DUEL_QA__===true;
    void import('./town/town-gear.js').then(({readOwnTownBuildings})=>readOwnTownBuildings({playerId,memoryOnly:qa})).then(buildings=>{
      this._townGearReading=null;
      if(this.player?.id!==playerId||this._townGear?.playerId===playerId)return;
      this._townGear={playerId,buildings};
      if(buildings.length)this.duel.emit({garage:true});
    });
  }
  purchaseArsenalWeapon(id){
    if(!this._wastelandShopAccess())return {ok:false,reason:'Return to the Armory to buy weapons.'};
    this._refreshPlayer();
    if(!this._wastelandShopAccess())return {ok:false,reason:'This yard visit no longer belongs to this player.'};
    const previous=this.profile,result=buyArsenalWeapon(this.profile,id,this._arsenalOptions());
    if(result.ok&&result.changed){
      this.profile=result.profile;
      if(!this._saveShopProfile(previous))return {ok:false,reason:'Could not save this purchase.'};
      this.duel.emit({garage:true});
    }
    return result;
  }
  purchaseWeapon(id){
    if(!this._wastelandShopAccess())return {ok:false,reason:'Return to the Armory to upgrade weapons.'};
    this._refreshPlayer();if(!this._wastelandShopAccess())return {ok:false,reason:'This yard visit no longer belongs to this player.'};
    const previous=this.profile,result=purchaseWeaponUpgrade(this.profile,id,
      this._arsenalOptions());
    if(result.ok){this.profile=result.profile;if(!this._saveShopProfile(previous))return {ok:false,reason:'Could not save this purchase.'};this.duel.emit({garage:true});}return result;
  }
  equipCarWeapon(slot,id){
    if(!this._wastelandShopAccess()||!this.wastelandUnlocked())
      return {ok:false,reason:'Return to the Wasteland Armory to change weapons.'};
    this._refreshPlayer();if(!this._wastelandShopAccess())return {ok:false,reason:'This yard visit no longer belongs to this player.'};
    const previous=this.profile,result=equipCarWeaponSlot(this.profile,slot,id,this._arsenalOptions());
    if(result.ok&&result.changed){this.profile=result.profile;if(!this._saveShopProfile(previous))return {ok:false,reason:'Could not save this loadout.'};this.duel.emit({garage:true,loadoutChanged:true});}
    return result;
  }
  selectCrewMember(id){
    if(!this._wastelandShopAccess()||!this.wastelandUnlocked())
      return {ok:false,reason:'Return to the Wasteland Armory to choose crew.'};
    this._refreshPlayer();if(!this._wastelandShopAccess())return {ok:false,reason:'This yard visit no longer belongs to this player.'};
    const previous=this.profile,result=chooseCrew(this.profile,id,{warlordCardsEnabled:this._switches().enabled('warlord-cards') && this._switches().enabled('crew-gear')});
    if(result.ok&&result.changed){this.profile=result.profile;if(!this._saveShopProfile(previous))return {ok:false,reason:'Could not save this crew choice.'};
      this.duel.emit({garage:true,crewChanged:true});}
    return result;
  }
  purchaseArmorKit(car,id){
    if(!this._wastelandShopAccess()||!this.wastelandUnlocked())
      return {ok:false,reason:'Return to the Armory with Wasteland enabled.'};
    this._refreshPlayer();if(!this._wastelandShopAccess())return {ok:false,reason:'This yard visit no longer belongs to this player.'};
    const previous=this.profile,result=purchaseArmorKit(this.profile,car,id);
    if(result.ok){this.profile=result.profile;if(!this._saveShopProfile(previous))return {ok:false,reason:'Could not save this purchase.'};this.duel.emit({garage:true});}
    return result;
  }
  _combatArmorKit(car) {
    const kit = getEquippedArmorKit(this.profile, car);
    return kit;
  }
  equipArmorKit(car,id=null){
    if(!this._wastelandShopAccess()||!this.wastelandUnlocked())
      return {ok:false,reason:'Return to the Armory with Wasteland enabled.'};
    this._refreshPlayer();if(!this._wastelandShopAccess())return {ok:false,reason:'This yard visit no longer belongs to this player.'};
    const previous=this.profile,result=equipArmorKit(this.profile,car,id);
    if(result.ok){this.profile=result.profile;if(!this._saveShopProfile(previous))return {ok:false,reason:'Could not save this kit choice.'};this.duel.emit({garage:true});}
    return result;
  }
  purchaseUpgrade(car,type){
    if(this.duel.state.status!=='menu')return {ok:false,reason:'Return to the garage before upgrading.'};
    this._refreshPlayer();
    const result=purchaseUpgrade(this.profile,car,type);
    if(result.ok){this.profile=result.profile;this._saveProfile();this.duel.emit({garage:true});}return result;
  }
  // ---- LAB-VIEW (docs/LAB.md): whether the Lab is open and the one place the Lab's own save calls land. The screen is
  // src/lab/lab-view.js; the rules are src/lab/lab-save.js and lab-shop.js. Nothing here touches a race or a flight.
  // Open means open on the menu: starting a race or a flight closes it, and it never reopens by itself.
  get labOpen(){if(this._labOpen===true&&this.duel.state.status!=='menu')this._labOpen=false;return this._labOpen===true;}
  set labOpen(value){this._labOpen=value===true;}
  // MENU-FRONT-DOOR: two facts the menu's Next up line needs from the helicopter and the sea log. Reads only.
  menuNextUpExtras(){
    const flags=this._switches(),heliOn=this.heliAvailable?.()===true;
    const wreck=heliOn?recoveryJobOf(this.profile,{enabled:flags.enabled('rescue')===true}):null;
    const logged=normalizeDeep(this.profile?.deep).logged??[];
    // The sea log is suggested only after a first creature is logged, so the hidden world stays hidden.
    const creature=heliOn&&flags.enabled('the-deep')===true&&logged.length?Object.values(DEEP_CREATURES).find(item=>!logged.includes(item.id)):null;
    return {heliJob:wreck?{name:recoveryTitle(wreck)}:null,seaCreature:creature?{id:creature.id,name:creature.name}:null};
  }
  labAvailable(){return !!this.player&&this._switches().enabled('lab')===true;}
  openLab(){
    if(this.duel.state.status!=='menu'||!this.labAvailable()||this.labOpen===true)return false;
    this.labOpen=true;this.audio.unlock();this.duel.emit({lab:true});return true;
  }
  closeLab(){
    if(this.labOpen!==true)return false;
    this.labOpen=false;this.duel.emit({lab:true});return true;
  }
  // The helipad's Lab door: the visit ends, as Race here does, and the Lab opens.
  labFromHeli(){
    if(!this.heliSession||!this.labAvailable())return false;
    this.returnToMenu();return this.openLab();
  }
  // make(profile, switches) -> {ok, reason, profile}; saved when it worked. Menu only, except a G-force lap passed in a race.
  labCommit(make,{anytime=false}={}){
    if(!this.labAvailable()||(!anytime&&this.duel.state.status!=='menu'))return {ok:false,reason:'The Lab is not available now.',profile:this.profile};
    this._refreshPlayer();
    const result=make(this.profile,this._switches());
    if(result?.ok&&result.profile&&result.profile!==this.profile){this.profile=result.profile;this._saveProfile();this.duel.emit({garage:true});}
    return result;
  }
  unlockCar(car){
    if(this.duel.state.status!=='menu')return {ok:false,reason:'Return to the garage before unlocking cars.'};
    this._refreshPlayer();
    const result=unlockCar(this.profile,car);
    if(result.ok){this.profile=result.profile;this._saveProfile();this.duel.emit({garage:true});}return result;
  }
  startControlCourse(id, device = null) {
    const flags = this._switches();
    if (!flags.enabled('control-courses') || !flags.enabled('controls-setup') ||
        !Object.hasOwn(CONTROL_COURSES, id) || this.duel.state.status !== 'menu' || this.labOpen) return false;
    const practice = new ControlCourse(id, flags);
    if (id === 'heli') {
      if (!practice.startHeliVisit({courseId: HOME_COURSE, seed: 1989})) return false;
      const world = {course: practice.course, ground: groundFromCourse(practice.course)};
      practice.flight = createHeliSession({enabled: true, controlPractice: true, mode: 'assisted',
        profile: {credits: 0}, loadCourse: () => world});
      prepareFlightPracticeStep(practice);
    }
    // Keep the renderer and HUD subscriptions while the normal Duel remains
    // parked at the menu with all its race and profile state intact.
    practice.listeners = this.duel.listeners;
    practice.practiceDevice = device;
    this._beforeControlCourse = {duel: this.duel, camera: this.cameraMode};
    this.controlCourse = this.duel = practice;
    if (practice.flight) {
      this._beforeControlCourse.flight = {camera: this.heliCamera, log: this.heliLog, map: this.heliMapOpen};
      this.heliSession = practice.flight;
      this.heliCamera = 0;
      this.heliLog = [];
      this.heliMapOpen = false;
    }
    this.cameraMode = 'chase';
    this.activePromptDevice = device;
    this.helpVisible = false;
    this.keys = {};
    this._resetKeyboardInput();
    this._stepAccumulator = 0;
    this.audio.unlock();
    this.audio.setPaused(false);
    practice.emit(practice.state.arena ? {arenaLoaded: practice.state.arena.venueId} :
      {stageLoaded: practice.state.stageIndex});
    return true;
  }

  endControlCourse() {
    const previous = this._beforeControlCourse;
    if (!previous) return false;
    if (previous.flight) {
      this.heliAudio.stop();
      this.heliSession = null;
      this.heliCamera = previous.flight.camera;
      this.heliLog = previous.flight.log;
      this.heliMapOpen = previous.flight.map;
    }
    this.duel = previous.duel;
    this.cameraMode = previous.camera;
    this.controlCourse = this._beforeControlCourse = null;
    this.helpVisible = false;
    this.activePromptDevice = null;
    this.keys = {};
    this._resetKeyboardInput();
    Object.assign(this._footPointer, {lookX: 0, lookY: 0, fire: false, aim: false, capture: null});
    if (footMouseLocked()) document.exitPointerLock();
    this._stepAccumulator = 0;
    this.audio.setPaused(false);
    // Reset presentation against the restored Duel without running career settlement.
    this.duel.emit({menu: true, controlCourseEnded: true});
    return true;
  }

  closeControlCourseYard() {
    if (!this.controlCourse?.closeYard()) return false;
    this.togglePause();
    return true;
  }

  get controlsHelpOpen() {
    return this.helpVisible === true && this._switches()?.enabled?.('controls-setup') === true;
  }
  scrollControlsHelp(direction) {
    globalThis.document?.getElementById('controls-help')?.scrollBy(0, direction * 48);
  }
  // The card uses the set that requested it.
  toggleHelp(device = null) {
    const {status, paused} = this.duel.state;
    const preview = this._switches()?.enabled?.('controls-setup') === true;
    if (preview && !inputActions(this.activeInputContext(), true)?.help) return;
    if (this.controlsHelpOpen) { this.togglePause(); return; }
    if (!['racing', 'countdown', 'exploring'].includes(status) && !(preview && status === 'heli')) return;
    if (preview && paused) return;
    this.controlsHelpDevice = device;
    this.helpVisible = this.helpVisible !== true;
    if (preview) {
      const panel = globalThis.document?.getElementById('controls-help');
      if (panel) panel.scrollTop = 0;
      this.togglePause();
      if (this.controlsHelpOpen) this.controlCourse?.visitOverlay('help', true);
    }
  }
  togglePause() {
    if (this.controlCourse?.yardOpen) return this.closeControlCourseYard();
    const st = this.duel.state;
    if (!['racing', 'countdown', 'exploring', 'heli'].includes(st.status)) return;
    const wasHelpOpen = this.controlsHelpOpen;
    if (st.paused && wasHelpOpen) this.helpVisible = false;
    st.paused = !st.paused;
    if (wasHelpOpen && !st.paused) this.controlCourse?.visitOverlay('help', false);
    if (!wasHelpOpen) this.controlCourse?.visitOverlay('pause', st.paused);
    this._footPointer.lookX = this._footPointer.lookY = 0;
    this._footPointer.fire = this._footPointer.aim = false;
    if (st.paused) {
      this._footPointer.capture = null;
      if (footMouseLocked()) document.exitPointerLock();
    }
    this.keys = {};
    this._resetKeyboardInput();
    this.duel.setInput({ throttle: 0, brake: 0, steer: 0, boost: false, shiftUp: false, shiftDown: false });
    st.boosting = false;
    this.audio.setPaused(st.paused);
    if (!st.paused) this.audio.unlock();
    this.duel.emit({ paused: st.paused });
  }
  setGraphicsQuality(quality){
    this.ambientOcclusionEnabled=quality!=='performance';
    const selected=this.ambientOcclusionEnabled?'high':'performance';
    try{globalThis.localStorage?.setItem('duel_graphics_quality',selected);}catch{}
    this.duel.emit({graphicsQuality:selected});return selected;
  }
  setLightingMood(mood){
    this._refreshPlayer();this.lightingMood=normalizeLightingMood(mood);this._rememberRaceSettings({lightingMood:this.lightingMood});
    try{globalThis.localStorage?.setItem('duel_lighting_mood',this.lightingMood);}catch{}
    this.duel.emit({lightingMood:this.lightingMood});return this.lightingMood;
  }
  resume() { if (this.duel.state.paused) this.togglePause(); }
  returnToMenu() {
    if (this.controlCourse) return this.endControlCourse();
    if(this.duel.drivingLesson||this.driveLessonBoardOpen)this._clearDriveLesson();
    this.helpVisible = false;
    this.activePromptDevice = null;
    this._settleAbandoned();
    this._footPointer.lookX = this._footPointer.lookY = 0;
    this._footPointer.fire = this._footPointer.aim = false;
    this._footPointer.capture = null;
    if (footMouseLocked()) document.exitPointerLock();
    this.keys = {};
    this._resetKeyboardInput();
    const st = this.duel.state;
    this._bowl.flushSchoolOnMenuReturn(st);
    if(st.arena?.worldJob?.definition?.kind==='town-job')void this._townJob?.settle(st.arena.worldJob); // TOWN-HAUL-JOB: every way out saves the town
    cleanupWorldJobLoan(this.duel);
    this.duel.clearDeep();this.deepAudio.stop();
    const heliLanding = this._heliLandingChoice();
    const townFlight = !!this._townHeli; // HELI-RUSTWALL: a flight from the town's Helipad ends in the yard, as a town drive does
    this._leaveHeli();
    if (st.heliVisit) st.heliVisit = null;
    st.paused = false; st.status = 'menu'; st.boosting = false;
    const wasVisit = !!st.hiddenRoadVisit || !!st.bowlNight; // a Show Night ran on its own seed, car and mode
    st.hiddenRoadJourney = null; st.hiddenRoadVisit = null;
    st.muddyHollowDeparture = null; st.arena = null;
    delete st.bowlNight; // Leaving the night hands the show truck back.
    this._bowl.clearRun();
    if (wasVisit) this._applyRaceSettings(this._raceSettings);
    st.driverId=getEquippedDriverId(this.profile);
    this.ghostRecorder=null;this.ghostRecord=null;this.ghostPose=null;this.grandPrixLapRecorder=null;this.lapTelemetryRecorder=null;this.ghostStatus='none';
    this._racePaint=null;this._racePaintCar=null;
    this.driftNotice=null;
    this.checkpointNotice=null;
    this.duel.setInput({ throttle: 0, brake: 0, steer: 0, boost: false, shiftUp: false, shiftDown: false });
    this.audio.setPaused(false);
    if (heliLanding) this.setRaceSettings(heliLanding);
    this._storyRace = null; this._storyPending = null; this._water?.clear(); this._waterStartLine = null; // the story's race ends with the race (quitting grants nothing)
    this.duel.emit({ menu: true });
    this.storyMenuOpened(); // Ana's message, the next time the menu opens after the win
    this._bowl.finishMenuReturn();
    if (townFlight) this.visitWasteland();
  }
  get footCameraMode() {
    return wastelandRulesActive(this.duel.state) && this._footCameraMode === 'overhead'
      ? 'overhead' : 'first-person';
  }
  setFootCamera(mode) {
    if (this.controlCourse) return this.footCameraMode;
    if (!['first-person', 'overhead'].includes(mode) ||
        !wastelandRulesActive(this.duel.state)) return this.footCameraMode;
    this._refreshPlayer();
    if (this.profile.wasteland?.version !== 1) return this.footCameraMode;
    if (mode === this._footCameraMode) return this.footCameraMode;
    this._footCameraMode = mode;
    this._rememberRaceSettings({footCamera: mode});
    this.duel.emit({footCamera: mode});
    return this.footCameraMode;
  }
  cycleFootCamera() {
    return this.setFootCamera(this.footCameraMode === 'first-person' ? 'overhead' : 'first-person');
  }
  // The hood camera sits a truck's cab over the town's near-black road as a flat slab; a work truck has no hood camera.
  _inWorkTruck(){return !!this.duel.state.arena?.worldJob?.vehicle;}
  setCamera(mode) {
    this.cameraMode=normalizeCameraMode(this.cameraMode);
    if(['front','right','left'].includes(mode))mode='chase';
    if(mode==='hood'&&this._inWorkTruck())mode='chase';
    if(!CAMERA_MODES.includes(mode))return this.cameraMode;
    const changed = this.cameraMode !== mode;
    this.cameraMode=mode;
    if (changed && !this.duel.state.paused) this.controlCourse?.advanceStep('camera');
    this.duel.emit({ camera: this.cameraMode });
    return this.cameraMode;
  }
  cycleCamera() {
    if(!CAMERA_MODES.includes(this.cameraMode))return this.setCamera('chase');
    const at=CAMERA_MODES.indexOf(this.cameraMode);let next=CAMERA_MODES[(at+1)%CAMERA_MODES.length];
    if(next==='hood'&&this._inWorkTruck())next=CAMERA_MODES[(at+2)%CAMERA_MODES.length];
    return this.setCamera(next);
  }

  // Headless fixed-step advance (tests / scripted runs without rAF).
  advance(seconds, dt = 1 / 60) {
    if (!Number.isFinite(seconds) || seconds <= 0 || !Number.isFinite(dt) || dt <= 0) return;
    let t = 0;
    while (t < seconds - 1e-10) {
      const slice = Math.min(dt, seconds - t);
      this._simulate(slice); t += slice;
      if (this.duel.state.status === 'gameover' || this.duel.state.status === 'complete') break;
    }
  }

  // ---- input -----------------------------------------------------------
  activeInputContext() {
    return this.inputContext ?? (this.duel.state.status === 'menu' ? 'menu' :
      this.duel.state.status === 'heli' && this.heliSession ? 'heli' :
      this.duel.state.onFoot ? 'foot' : borrowedMachine(this.duel.state, this._switches()) ? 'machine' :
      drivingFireTruck(this.duel.state) ? 'firetruck' : 'car'); // TOWN-FIRE-JOB: H sprays
  }
  setInputContext(context = null) {
    if (context !== null && !INPUT_CONTEXTS[context]) throw new Error(`Unknown input context: ${context}`);
    this.inputContext = context;
    this.keys = {};
    this._resetKeyboardInput();
    this.duel.setInput({ throttle: 0, brake: 0, steer: 0, boost: false,
      shiftUp: false, shiftDown: false, interact: false });
  }
  _inputAction(action) {
    if (action === 'home-machine-pause') {
      if (!borrowedMachine(this.duel.state, this._switches())) return;
      action = 'pause';
    }
    if (!action) return;
    if (this.controlsHelpOpen && action !== 'help' && action !== 'pause') return;
    if (action === 'deep-ping' && recoverNight1Bridge(this.duel)) return;
    // MAP-VIEW: Esc closes the pilot's map before it pauses.
    if (action === 'pause' && this.heliMapOpen && !this.controlsHelpOpen) this.setHeliMap(false);
    else if (action === 'pause') this.togglePause();
    else if (action === 'help') this.toggleHelp();
    else if (action === 'foot-camera-cycle') this.cycleFootCamera();
    else if (action === 'camera-cycle') this.cycleCamera();
    else if (action.startsWith('camera:')) this.setCamera(action.slice(7));
    else if (action.startsWith('weapon:')) {
      const baseId=action.slice(7),slot=WEAPON_IDS.indexOf(baseId);
      this.duel.fireWeapon(slot>=0&&this.duel.state.weaponLoadout?
        this.duel.state.weaponLoadout[slot]:baseId);
    }
    else if (action.startsWith('gear:')) this.duel.selectFootGear(Number(action.slice(5)));
    else if (action.startsWith('belt:')) this.duel.footBeltAction(action.slice(5));
    else if (action === 'shift-up') this.duel.setInput({ shiftUp: true });
    else if (action === 'shift-down') this.duel.setInput({ shiftDown: true });
    // SKI-VIEW: on skis C changes the ski camera and H shows the ski keys (the hook means nothing there).
    else if (this.heliSession?.phase === 'skiing' &&
      (action === 'heli-camera' || action === 'heli-hook' && !this._switches().enabled('controls-setup'))) {
      if (this.duel.state.paused) return;
      if (action === 'heli-camera') this.skiCamera = (this.skiCamera + 1) % SKI_CAMERA_VIEWS.length; else this.skiHelp = !this.skiHelp;
      this.duel.emit({heli: true});
    }
    else if (action === 'heli-hook') this._heliPress(session => session.hookKey());
    else if (action === 'heli-autopilot') this._heliPress(session => session.pressAutopilot());
    else if (action === 'heli-cruise') this._heliPress(session => session.acceptCruise());
    else if (action === 'heli-radio') this._heliPress(session => session.pressRadio());
    else if (action === 'heli-map') { if (this.heliSession && !this.duel.state.paused) this.setHeliMap(!this.heliMapOpen); } // MAP-VIEW
    else if (action === 'heli-camera') {
      this.heliCamera = (this.heliCamera + 1) % (this.heliSession?.cameraCount ?? 4);
      if (!this.duel.state.paused) this.controlCourse?.advanceStep('heli-view');
      this.duel.emit({heli: true});
    }
    else if (action === 'deep-surface') this.duel.deepSurface(); // DEEP-EXPLORER
    else if (action === 'deep-ping') this.duel.deepPing(); // DEEP-SIRENA-VIEW: R under water
    else if (action === 'home-machine-mode' || action === 'machine-mode-toggle') {
      const state = this.duel.state, job = state.arena?.worldJob?.job;
      if (borrowedMachine(state, this._switches()) && job?.steps?.[job.stepIndex]?.kind !== 'talk')
        ringJobVehicleBell(this.duel);
    }
    else if (action === 'town-bell') ringJobVehicleBell(this.duel); // TOWN-VEHICLES: B in the fire truck
    else if (action === 'mute') { this.audio.toggleMute(); if (this.audio.muted) this._storyRadio?.mute(); this.duel.emit({ mute: this.audio.muted }); }
    else if (action === 'restart' && this.duel.state.status !== 'menu') this.requestNavigation('restart');
  }
  // SKI-VIEW: the ski box, the run menu and the run's buttons ask here; the session decides and its events play out.
  heliSki(action, ...args) {
    const session = this.heliSession, call = {drop: 'takeSkiDrop', group: 'takeSkiGroup', handBack: 'dropSkiFlight', stepOut: 'skiStepOut',
      restart: 'restartSkiRun', leave: 'leaveSkiRun'}[action];
    if (!session || !call || typeof session[call] !== 'function' || this.duel.state.paused) return {ok: false};
    const result = session[call](...args);
    if (action === 'stepOut' && result?.ok) {
      this.skiCamera = 0;
      this.skiHelp = false;
      this._releasedSkiInput = null;
    }
    this._heliEvents(session.takeEvents());
    return result;
  }
  _heliPress(press) {
    if (!this.heliSession || this.duel.state.paused) return;
    press(this.heliSession);
    this._heliEvents(this.heliSession.takeEvents());
  }
  _resetReleasedCarInput() {
    if (!keyboardSteeringDirection(this.keys)) {
      this._keyboardSteering.reset();
      this._arenaKeyboardSteering.reset();
    }
    if (!actionAmount('car', 'throttle', {keys: this.keys})) this._keyboardThrottle.reset();
  }
  _resetKeyboardInput() {
    this._keyboardSteering.reset();
    this._arenaKeyboardSteering.reset();
    this._keyboardThrottle.reset();
    this._keyboardArena=null;
  }
  _applyInput(dt) {
    const st = this.duel.state;
    const pad = this._readGamepad(dt);
    const context = this.activeInputContext();
    if (st.paused) {this._resetKeyboardInput();return;}
    if (st.status === 'exploring' && (st.hiddenRoadJourney?.controlsLocked||st.deepJourney?.controlsLocked)) {
      this.duel.setInput({throttle: 0, brake: 0, steer: 0, boost: false,
        shiftUp: false, shiftDown: false, interact: false});
      this._resetKeyboardInput();
      return;
    }
    if (context === 'foot') {
      this._resetKeyboardInput();
      const foot=footControlInput(this.keys,pad,this._footPointer);
      this.duel.setInput({throttle:0,brake:0,steer:0,boost:false,
        interact:foot.interact});
      this.duel.setFighterInput(foot);
      this._footPointer.lookX=this._footPointer.lookY=0;
      return;
    }
    if (context === 'machine') {
      this._resetKeyboardInput();
      const world = st.arena?.worldJob;
      if (world?.job?.steps?.[world.job.stepIndex]?.kind === 'talk') {
        world.homeMachineInput = null;
        this.duel.setInput({throttle: 0, brake: 0, steer: 0, boost: false, interact: false});
        return;
      }
      const pads = this._controllerSetupCaptured || this.controllerSetup?.open || this._menuInputCaptured ? [] :
        (this._controllerFrame ?? connectedControllers());
      const input = readMachineInput(this.keys, pads.map(pad => ({pad, bindings: this.controllerSetup?.bindingsFor?.(pad.id)})));
      if (input.device && !Object.values(input.keyboard).some(Boolean)) this.activePromptDevice = input.device;
      if (world) {
        const options = promptControlOptions(this);
        const labels = this._homeMachineLabels(options);
        world.homeMachineInput = {...machineHomeActions(input), labels};
      }
      this.duel.setInput({throttle: 0, brake: 0, steer: 0, boost: false, interact: world?.homeMachineInput?.interact});
      return;
    }
    if (context !== 'car' && context !== 'firetruck') {this._resetKeyboardInput();return;}
    if (this.autopilot && !this.controlCourse) {this._resetKeyboardInput();this._driveAutopilot(dt);return;}
    const k = this.keys;
    const arena=this.duel.course?.def.venue===true&&this.duel.course?.def.arena===true;
    if(this._keyboardArena!==arena){this._resetKeyboardInput();this._keyboardArena=arena;}
    this.duel.setInput(readCarDrive(this.duel, k, pad, context, dt, {
      arena,
      steering: arena ? this._arenaKeyboardSteering : this._keyboardSteering,
      throttle: this._keyboardThrottle,
    }));
    if (context === 'firetruck') {
      const spray = actionAmount(context, 'spray', {keys: k}) > 0;
      setJobVehicleSpray(this.duel, spray || !!pad.spray);
    }
  }

  _readGamepad(dt = 1 / 120) {
    const neutral = { throttle: 0, brake: 0, steer: 0, boost: false };
    if (this._switches().enabled('controls-setup') || this.activeInputContext() === 'machine') return this._readControllerInputs(dt, neutral);
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return neutral;
    let pad;
    try { pad = Array.from(navigator.getGamepads()).find(p => p?.connected); }
    catch (_) { return neutral; } // Some embedded browsers disable gamepad permission.
    if (!pad) { this._gamepadButtons = []; this._releasedSkiInput = null; return neutral; }
    const pressed = pad.buttons.map(b => b.pressed);
    if (pressed.some(Boolean)) this.audio.unlock();
    const actions = gamepadEdgeActions(this.activeInputContext(), pressed, this._gamepadButtons);
    if (this.heliSession?.phase === 'skiing' && pad.mapping === 'standard') {
      const ski = skiPadInput(pad);
      const previous = this._releasedSkiInput;
      const used = Object.entries(ski).some(([key, value]) => value && Math.abs(value - (previous?.[key] ?? 0)) >= .04);
      if (!this.duel.state.paused && (used || actions.some(action => action === 'heli-camera' || action === 'heli-hook')))
        this.activePromptDevice = pad;
      this._releasedSkiInput = ski;
    } else this._releasedSkiInput = null;
    for (const action of actions) this._inputAction(action);
    this._gamepadButtons = pressed;
    const context = this.activeInputContext();
    if (context === 'heli') return {...neutral, pad};
    if (context === 'foot') return footGamepadInput(pad, pressed, dt);
    return carGamepadDrive(pad, pressed, context === 'firetruck' ? 'firetruck' : 'car');
  }

  _readMenuNavigation(pads, now) {
    if (!this.menuNavigation) return;
    // A machine reads its own buttons. The one that closes it is still held on the next frame, and the menu
    // underneath must not take it as a new press.
    if (this.inputContext === 'machine') { this._menuAfterMachine = true; return; }
    this.menuNavigation.sync();
    const previous = this._menuButtons;
    this._menuButtons = new Map();
    const helpOpen = this.controlsHelpOpen;
    const menuActive = helpOpen || this.menuNavigation.active;
    const canNavigate = menuActive && !this._controllerSetupCaptured;
    let heldMenuInput = false;
    const actions = new Set();
    const context = this.heliSession?.phase === 'skiing' ? 'ski' : this.activeInputContext();
    for (const pad of pads) {
      if (!helpOpen && !this.controllerSetup.isConfigured(pad.id)) continue;
      const stored = this.controllerSetup.bindingsFor(pad.id) ?? {};
      const mappings = Object.entries(MENU_NAVIGATION).map(([name, {gamepad}]) => {
        const fallback = {kind: 'button', index: gamepad.button};
        const used = Object.entries(stored).some(([id, binding]) =>
          (id.startsWith('menu.') || id === CONTROLLER_HELP) && sameControl(binding, fallback));
        const fallbackBinding = pad.mapping === 'standard' && !used ? fallback : null;
        return [name, stored['menu.' + name] ?? suggestedBinding('menu', name, pad, stored) ?? fallbackBinding];
      });
      const back = backPauseBinding(context, pad, stored);
      if (back) mappings.push(['pause', back]);
      const slot = controllerSlot(pad);
      const last = previous.get(slot);
      const pressed = new Map();
      this._menuButtons.set(slot, pressed);
      for (const [action, binding] of mappings) {
        if (controllerActionAmount(pad, binding) < .5) continue;
        if (Object.hasOwn(MENU_NAVIGATION, action)) heldMenuInput = true;
        const down = last?.has(action);
        let next = last?.get(action) ?? null;
        if (!canNavigate || !MENU_DIRECTIONS.has(action)) next = null;
        else if (!down) next = now + MENU_REPEAT_DELAY_MS;
        else if (next !== null && now >= next) {
          actions.add(action);
          // Keep the cadence on a slow frame without sending a burst of presses.
          next += (Math.floor((now - next) / MENU_REPEAT_INTERVAL_MS) + 1) * MENU_REPEAT_INTERVAL_MS;
        }
        if (!down) {
          actions.add(action);
          if (canNavigate && !helpOpen) this.activePromptDevice = pad;
        }
        pressed.set(action, next);
      }
    }
    if (this._menuAfterMachine) { actions.clear(); this._menuAfterMachine = false; }
    // A button still held when a panel closes cannot become a driving control.
    this._menuInputCaptured = menuActive || (this._menuInputCaptured && heldMenuInput);
    if (this._controllerSetupCaptured) return;
    if (helpOpen) {
      if (actions.has('menu-back')) this.toggleHelp();
      else if (actions.has('menu-up')) this.scrollControlsHelp(-1);
      else if (actions.has('menu-down')) this.scrollControlsHelp(1);
    } else if (menuActive) {
      const activates = actions.has('menu-confirm') || actions.has('menu-back');
      const frame = Object.keys(MENU_NAVIGATION).filter(action =>
        actions.has(action) && (!activates || !MENU_DIRECTIONS.has(action)));
      if (frame.length) {
        this.audio.unlock();
        this.menuNavigation.handleControllerFrame(frame);
      }
    } else if (actions.has('menu-back') && this.duel.drivingLesson) {
      this._menuInputCaptured = true;
      this.audio.unlock();
      this.handleLessonAction('menu-back');
    } else if (actions.has('pause')) {
      this.audio.unlock();
      this._inputAction('pause');
    }
  }

  _readControllerInputs(dt, neutral) {
    const pads = this._controllerFrame ?? connectedControllers();
    const current = new Map();
    const starts = new Set();
    const edgeActions = new Set();
    let helpDevice = null;
    const helpOpen = this.controlsHelpOpen;
    const context = this.heliSession?.phase === 'skiing' ? 'ski' : this.activeInputContext();
    const paused = this.duel.state.paused;
    const menu = this.duel.state.status === 'menu';
    const menuFocus = this._menuInputCaptured || this.menuNavigation?.active;
    const drive = {...neutral, interact: false};
    const foot = {};
    const flight = {};
    const ski = skiPadInput(null);
    const stronger = (old, value) => Math.abs(value) > Math.abs(old ?? 0) ? value : old;
    let liftPosition;
    const sliderReadings = new Map();
    for (const pad of pads) {
      const slot = controllerSlot(pad);
      const previous = this._controllerButtons.get(slot);
      const bindings = this.controllerSetup?.bindingsFor?.(pad.id);
      // Native Gamepad objects may be updated in place by the browser.
      const snapshot = {
        id: pad.id, mapping: pad.mapping, axes: [...pad.axes],
        buttons: pad.buttons.map(({pressed, value}) => ({pressed, value})),
      };
      const axisStart = previous?.promptAxes ?? [];
      const moved = snapshot.axes.some((axis, index) => Math.abs(axis - (axisStart[index] ?? 0)) >= .04);
      // Keep the prior reference across slow stick movement and idle noise.
      snapshot.promptAxes = moved || !previous ? snapshot.axes : axisStart;
      current.set(slot, snapshot);
      const setupActive = this._controllerSetupCaptured || this.controllerSetup?.open;
      const blocked = setupActive || ((menu || paused) && this.controllerSetup && !this.controllerSetup.isConfigured(pad.id));
      if (blocked) continue;

      const slider = context === 'heli' && calibratedLiftBinding(pad, bindings);
      if (slider) {
        const raw = pad.axes?.[slider.index];
        let reading = this._sliderReadings.get(slot);
        if (Number.isFinite(raw) && Math.abs(raw) <= 1) {
          const position = controllerActionAmount(pad, slider, 0);
          let lastPromptPosition = reading?.lastPromptPosition ?? position;
          if (!paused && !menuFocus && Math.abs(position - lastPromptPosition) >= .04) {
            this.activePromptDevice = pad;
            lastPromptPosition = position;
          }
          reading = {position, lastPromptPosition, age: 0};
        } else if (reading) {
          reading.age += dt;
        }
        if (reading && reading.age + 1e-9 < .25) {
          sliderReadings.set(slot, reading);
          liftPosition ??= reading.position;
        }
      }

      const helpButton = controlsHelpButton(pad, bindings);
      if ((helpOpen || !paused && !menuFocus) && helpButton !== null) {
        const pressed = frame => {
          const button = frame?.buttons?.[helpButton];
          return button?.pressed || button?.value >= .5;
        };
        if (pressed(snapshot) && !pressed(previous)) helpDevice ??= pad;
      }

      if (helpOpen) continue;
      const amount = name => configuredAmount(context, name, pad, bindings);
      for (const action of configuredEdges(context, pad, previous, bindings)) {
        if (action === 'help') continue; // The dedicated control owns help in every activity.
        if (menuFocus && !(paused && action === 'pause') && !(menu && ['mute', 'camera-cycle'].includes(action))) continue;
        // In the pause card, wait for release so the setup hold can win.
        if (paused && action === 'pause') starts.add(slot);
        else {
          edgeActions.add(action);
          if (!paused && !menuFocus) this.activePromptDevice = pad;
        }
      }
      if (paused && this._pausedStarts.has(slot)) {
        if (amount('pause') >= .5) starts.add(slot);
        else edgeActions.add('pause');
      }
      if (menuFocus) continue;
      const pressed = snapshot.buttons.some((button, index) =>
        (button.pressed || button.value >= .2) && !(previous?.buttons[index]?.pressed || previous?.buttons[index]?.value >= .2));
      const used = input => !paused && (moved || pressed) && Object.values(input).some(Boolean);

      if (context === 'car' || context === 'firetruck') {
        const input = calibratedCarDrive(pad, bindings, context, {
          throttle: amount('throttle'), brake: amount('brake'),
          steer: amount('steerRight') - amount('steerLeft'),
        });
        if (configuredBinding(context, 'steerRight', bindings) || configuredBinding(context, 'steerLeft', bindings)) {
          const right = configuredBinding(context, 'steerRight', bindings) ? amount('steerRight') : Math.max(0, input.steer);
          const left = configuredBinding(context, 'steerLeft', bindings) ? amount('steerLeft') : Math.max(0, -input.steer);
          input.steer = right - left;
        }
        drive.throttle = Math.max(drive.throttle, input.throttle);
        drive.brake = Math.max(drive.brake, input.brake);
        drive.steer = stronger(drive.steer, input.steer);
        const boost = amount('boost') >= .5;
        const interact = amount('interact') >= .5;
        const spray = context === 'firetruck' && amount('spray') >= .5;
        if (used(input) || !paused && pressed && (boost || interact || spray)) this.activePromptDevice = pad;
        drive.boost ||= boost;
        drive.interact ||= interact;
        drive.spray ||= spray;
      } else if (context === 'foot') {
        const input = configuredFootInput(pad, bindings, dt);
        if (used(input)) this.activePromptDevice = pad;
        for (const [name, value] of Object.entries(input)) {
          foot[name] = typeof value === 'boolean' ? Boolean(foot[name] || value) : stronger(foot[name] ?? 0, value);
        }
      } else if (context === 'heli') {
        const input = configuredFlightInput(pad, bindings, Boolean(slider));
        if (used(input)) this.activePromptDevice = pad;
        for (const [name, value] of Object.entries(input)) {
          flight[name] = typeof value === 'boolean' ? Boolean(flight[name] || value) : stronger(flight[name] ?? 0, value);
        }
      } else if (context === 'ski') {
        const input = skiPadInput(pad, bindings, true);
        if (used(input)) this.activePromptDevice = pad;
        ski.turn = stronger(ski.turn, input.turn);
        ski.flip = stronger(ski.flip, input.flip);
        ski.brake ||= input.brake;
        ski.tuck ||= input.tuck;
        ski.pop ||= input.pop;
      }
    }
    this._sliderReadings = sliderReadings;
    this._controllerButtons = current;
    this._pausedStarts = starts;
    if ([...current.values()].some(pad => pad.buttons.some(button => button.pressed))) this.audio.unlock();
    for (const action of edgeActions) this._inputAction(action);
    if (helpDevice) this.toggleHelp(helpDevice);
    const nextContext = this.activeInputContext();
    if (nextContext === 'heli') return {...neutral, ski, liftPosition, flight};
    if (nextContext === 'foot') return foot;
    return drive;
  }

  // Scripted full-stage driver: floors it, follows the racing line, dodges
  // traffic by lane, performs one deterministic shoulder excursion, then
  // drives clean to the results screen.
  _driveAutopilot(dt) {
    const d = this.duel, st = d.state;
    if (st.status === 'ticket') { d.ackTicket(); return; }
    if (st.status === 'countdown') return;
    if (st.status !== 'racing') return;
    if (st.impactTimer > 0) {
      this._scriptedCrashDone = true;
      d.setInput({ throttle: 0, brake: 0, steer: 0, boost: false });
      return;
    }
    if (!d.diff.autoShift) {
      d.setInput({ shiftUp: st.revs > .95, shiftDown: st.revs < .48 && st.gear > 0 });
    }

    // Boxed in off the road: back out and go round the wall (null unless stuck for a few seconds).
    const rescue = unstuckInput(this, d);
    if (rescue) { d.setInput({ ...rescue, boost: false }); return; }

    if (st.tyreSlipRules === true && d.course.def.kind === 'drift' && !st.airborne && st.speedMph >= 0) {
      this._driveSlipDrift();
      return;
    }

    // Visit the shoulder once to exercise reduced grip and recovery steering.
    if (!this._scriptedCrashDone && !st.objective && st.s > 250) {
      let swerve = 1;
      if (st.tyreSlipRules && !st.airborne && st.speedMph >= 0) {
        const traction = d._drivingSurface(st.s,st.lateral).traction;
        swerve = steerForYaw(-steeringYawAuthority(st.speedMph,d.car.grip,traction,d.car),
          {speedMph:st.speedMph,grip:d.car.grip,traction,car:d.car,brake:0,tyreSlip:true});
      }
      d.setInput({ throttle: 1, brake: 0, steer: swerve }); // swerve off the road
      if (st.offRoad && Math.abs(st.lateral) > (d.course.roadHalfWidthAt?.(st.s)??DRIVE.roadHalfWidth) + 2) this._scriptedCrashDone = true;
      else return;
    }

    // Demo-only heading controller. It drives through the same steering and
    // traction model as the player; manual input never receives this help.
    const frame = d.course.at(st.s);
    const halfWidth=d.course.roadHalfWidthAt?.(st.s)??DRIVE.roadHalfWidth;
    const cruisingLane=-Math.min(DRIVE.laneOffset,halfWidth*.48);
    const metresPerSec = st.speedMph * DRIVE.mphToWorld;
    const transit = pitTransitTarget(d.course, st, st.s + Math.max(12, metresPerSec * .45));
    let targetLat = transit?.lateral ?? cruisingLane;
    if(!transit && st.objective?.kind==='stuntTrial'){
      const targets=d.course.features.crushables.filter(prop=>!st.crushedProps.includes(prop.id)).map(prop=>({prop,gap:d.relativeS(prop.s,st.s)-st.s})).filter(item=>item.gap>=-10&&item.gap<=105).sort((a,b)=>a.gap-b.gap);
      if(targets.length)targetLat=targets[0].prop.off;
    }
    // Start the pass with enough time to steer, and clear the car's rear
    // before returning. The center offers a safe gap to two-way traffic.
    const opponents=st.opponents|| (st.rival?[st.rival]:[]);
    const obstacles=opponents.length?[...st.traffic,...opponents.map(opponent=>({...opponent,alive:true,dir:1}))]:st.traffic;
    for (const c of transit ? [] : obstacles) {
      if (!c.alive) continue;
      const ahead = (d.relativeS?d.relativeS(c.s,st.s):c.s)-st.s;
      const closingSpeed = Math.max(0, st.speedMph - c.dir * c.speedMph) * DRIVE.mphToWorld;
      if (ahead > -28 && ahead < 35 + closingSpeed * 1.15 && Math.abs(c.lateral - cruisingLane) < 2.7) {
        targetLat = Math.min(halfWidth-1.8, Math.max(0, c.lateral + 3.2)); break;
      }
    }
    const headingTarget = Math.atan((targetLat - st.lateral) * 2.5 / Math.max(15, metresPerSec));
    const look = d.course.at(st.s + metresPerSec * .18);
    const desiredYaw = look.curvature * metresPerSec + (headingTarget - st.headingError) * 6;
    const drivingSurface=d._drivingSurface(st.s,st.lateral),traction=drivingSurface.traction;
    const bend = Math.max(Math.abs(frame.curvature), Math.abs(d.course.at(st.s + 100).curvature), Math.abs(d.course.at(st.s + 220).curvature));
    // Winter corners use the same actual traction as steering. Other surfaces
    // retain the old plan, including winter tyres on dry asphalt.
    const cornerGrip = ['snow', 'deep-snow', 'ice'].includes(drivingSurface.gripKind) ? traction : 1;
    const cornerFactor = .85;
    const cornerSpeed = Math.min(d.car.topSpeed * .94, cornerFactor * Math.sqrt(DRIVE.maxLateralAccel * d.car.grip * cornerGrip / Math.max(.0001, bend)) / DRIVE.mphToWorld);
    const targetSpeed = Math.min(drivingSurface.speedLimit,transit?.speedMph ?? cornerSpeed);
    const throttle = st.speedMph < targetSpeed ? 1 : 0;
    const brake = st.speedMph > targetSpeed + 4 ? Math.min(1, (st.speedMph - targetSpeed) / 20) : 0;
    let steer = steerForYaw(desiredYaw,{speedMph:st.speedMph,grip:d.car.grip,traction,car:d.car,brake,
      tyreSlip:st.tyreSlipRules === true && !st.airborne && st.speedMph >= 0});
    d.setInput({ throttle, brake, steer, boost: false });
  }

  _driveSlipDrift() {
    const d=this.duel, st=d.state, course=d.course;
    let route=this._driftLine;
    if (!route || route.course!==course || route.car!==d.car) {
      const line=racingLineFor(course);
      // The profile assumes the launch the car really has here (the quick one under the sliding-tyre rules).
      this._driftLine=route={course,car:d.car,line,profile:buildSpeedProfile(line,d.car,{accelFactor:launchScale(course,false,true)/DRIVE.accelScale})};
    }
    const v=st.speedMph*DRIVE.mphToWorld;
    const targetLat=route.line.offsetAt(st.s+Math.max(12,v*.45));
    const error=targetLat-st.lateral;
    const heading=Math.atan(error*2.5/Math.max(15,v));
    const look=course.at(st.s+v*.18);
    const desiredYaw=look.curvature*v+(heading-st.headingError)*6;
    const surface=d._drivingSurface(st.s,st.lateral);
    const targetSpeed=Math.min(surface.speedLimit,d.car.topSpeed*.97,
      route.profile.at(st.s)*TYRE_SLIP.driftLineSkill*Math.sqrt(surface.traction||1));
    const brake=st.speedMph>targetSpeed+3?Math.min(1,(st.speedMph-targetSpeed)/14):0;
    let throttle=st.speedMph<targetSpeed?1:0;
    let steer=steerForYaw(desiredYaw,{speedMph:st.speedMph,grip:d.car.grip,
      traction:surface.traction,car:d.car,brake,tyreSlip:true});
    if (st.speedMph>=TYRE_SLIP.driftMinMph) {
      if (Math.abs(error)<=TYRE_SLIP.driftRecoveryMeters && Math.abs(look.curvature)>.0001) {
        const {peakYaw,steerGain}=tyreSlipSteering({speedMph:st.speedMph,grip:d.car.grip,
          traction:surface.traction,car:d.car,brake});
        const ask=Math.abs(steer)*steerGain/Math.max(.000001,peakYaw);
        if (ask<TYRE_SLIP.driftAskLow || ask>TYRE_SLIP.driftAsk) {
          steer=-Math.sign(look.curvature)*Math.min(1,TYRE_SLIP.driftAsk*peakYaw/Math.max(.05,steerGain));
        }
      }
      if (st.tyreSlip>TYRE_SLIP.driftLiftSlip) throttle=0;
    }
    d.setInput({throttle,brake,steer,boost:false});
  }

  get footEntryHint() {
    const state = this.duel.state;
    if (!state.onFoot || state.paused || state.arena?.mode === 'world-job' ||
        !this._switches()?.enabled?.('controls-setup')) return null;
    return onFootHint(this.duel, helpBindingName('foot', ['enter-car'], promptControlOptions(this)), false, true);
  }

  get footMouseHint() {
    if (!footMouseActive(this.duel.state)) return '';
    const namedPrompts = this._switches()?.enabled?.('controls-setup');
    if (namedPrompts && promptControlOptions(this).device) return '';
    if (this._footPointer.capture === 'held') return namedPrompts ? '' : 'Esc frees the mouse';
    if (this._footPointer.capture === 'refused') return 'Mouse capture unavailable. Move over the picture to look.';
    return 'Click the picture to capture the mouse.';
  }

  _bindKeys() {
    if (typeof window === 'undefined') return;
    this._inputEvents=new AbortController();const signal=this._inputEvents.signal;
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof Element && e.target.closest('input, select, textarea, summary, [contenteditable="true"]')) return;
      const preview = this._switches()?.enabled?.('controls-setup') === true;
      const context = this.heliSession?.phase === 'skiing' ? 'ski' : this.activeInputContext();
      const action = keyboardAction(context, e.code, false, preview);
      if (this.controlsHelpOpen) {
        if (!e.repeat && (e.code === 'Escape' || action === 'help')) this.toggleHelp();
        if (e.code === 'ArrowUp' || e.code === 'ArrowDown') this.scrollControlsHelp(e.code === 'ArrowUp' ? -1 : 1);
        e.preventDefault();
        return;
      }
      if(e.code==='Escape' && this.duel.state.onFoot){
        if(footMouseLocked()){document.exitPointerLock();e.preventDefault();return;}
        if(globalThis.document?.pointerLockElement)return;
        if(performance.now()-this._footPointerReleasedAt<250){e.preventDefault();return;}
      }
      if ((preview || context === 'ski' || context === 'machine') && !e.repeat && action !== 'help' &&
          (action || Object.values(inputActions(context, preview) ?? {}).some(binding => binding.keyboard.includes(e.code)))) {
        this.activePromptDevice = null;
      }
      if(e.defaultPrevented)return;
      if(this._turnHandoffKey(e))return; // BOWL-TURNS: the next driver's key press, never a held driving key
      if (this.duel.drivingLesson && !e.repeat) {
        const action = keyboardAction('lesson', e.code);
        const onButton = e.target instanceof Element && e.target.closest('button');
        if (action !== 'menu-confirm' || !onButton) {
          if (this.handleLessonAction(action)) { e.preventDefault(); return; }
          if (action === 'menu-confirm') return;
        }
      }
      this.audio.unlock();
      if (preview && action === 'help') {
        if (!e.repeat) this.toggleHelp();
        e.preventDefault();
        return;
      }
      if (!e.repeat) this._inputAction(action);
      this.keys[e.code] = true;
      this._resetReleasedCarInput();
      if (context === 'machine' && action) e.preventDefault();
      if (preventCarKeyDefault(e.code, e.target instanceof Element && !!e.target.closest('button'))) e.preventDefault();
    },{signal});
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      this._resetReleasedCarInput();
    }, {signal});
    window.addEventListener('pointerdown', event => {
      const courseContinue = this.controlCourse && event.target?.closest?.('[data-action="control-course-skip"]');
      if (!this.controlsHelpOpen && !courseContinue) this.activePromptDevice = null;
      this.audio.unlock();
    }, { passive: true,signal });
    // Mouse events report each button in a chord; pointerdown only reports
    // the first button, losing left-click while right-click is already held.
    window.addEventListener('mousedown', e => {
      if (!footMouseActive(this.duel.state) || !(e.target instanceof Element)) return;
      const action = footPointerAction(e.button);
      if (!action) return;
      const canvas = e.target.closest('#view3d canvas');
      if (!canvas) return;
      e.preventDefault();
      const pointer = this._footPointer;
      if (!document.pointerLockElement && pointer.capture !== 'refused') {
        if (pointer.capture === 'requesting') return;
        pointer.capture = 'requesting';
        const refused = () => { if (pointer.capture === 'requesting') pointer.capture = 'refused'; };
        try {
          if (canvas.requestPointerLock) canvas.requestPointerLock()?.catch?.(refused);
          else refused();
        } catch { refused(); }
        return;
      }
      pointer[action] = true;
    }, {signal});
    window.addEventListener('mouseup', e => {
      const action = footPointerAction(e.button);
      if (action) this._footPointer[action] = false;
    }, {signal});
    window.addEventListener('mousemove', e => {
      if (!footMouseActive(this.duel.state)) return;
      // Canvas movement remains usable before the first click and when the
      // browser refuses pointer lock. Menus and the rest of the page stay inert.
      const picture = document.pointerLockElement ?? e.target;
      if (!(picture instanceof Element && picture.closest('#view3d canvas'))) return;
      if (e.movementX || e.movementY) this.activePromptDevice = null;
      accumulateFootPointerLook(this._footPointer, e);
    }, {signal});
    window.addEventListener('contextmenu',e=>{
      if(this.duel.state.onFoot && e.target instanceof Element &&
          e.target.closest('#view3d canvas'))e.preventDefault();
    },{signal});
    // Headless tests provide a window without a document; pointer lock needs both.
    if(typeof document!=='undefined')document.addEventListener('pointerlockchange',()=>{
      const pointer = this._footPointer;
      if (footMouseLocked()) {
        // A capture is the player's whenever the fighter is walking, even if its request's state was lost on the way.
        if (footMouseActive(this.duel.state)) {
          pointer.capture = 'held';
        } else {
          // Capture may arrive after a pause, car entry or the return to the menu.
          pointer.capture = null;
          pointer.fire = pointer.aim = false;
          pointer.lookX = pointer.lookY = 0;
          document.exitPointerLock();
        }
        return;
      }
      // A release reported while a request waits: the browser answered without capturing, so the next click may ask again.
      if (pointer.capture === 'requesting') pointer.capture = null;
      if (pointer.capture !== 'held') return;
      pointer.capture = null;
      this._footPointer.fire=this._footPointer.aim=false;
      if (document.pointerLockElement || !footMouseActive(this.duel.state)) return;
      this._footPointerReleasedAt=performance.now();
      // STORY-NIGHT-2-FLOW: with story-choices on, Esc while the picture holds the mouse only frees it and the game keeps running.
      // Pause stays on P, and on Esc once the mouse is free (Kyle, 19 November 2026).
      const escFreesOnly=(this.duel.featureFlags?.base||this.duel.featureFlags)?.enabled?.('story-choices')===true;
      if(!escFreesOnly && !this.duel.state.paused && !activeTalkStep(this.duel.state))this.togglePause();
    },{signal});
    if (typeof document !== 'undefined') document.addEventListener('pointerlockerror', () => {
      if (this._footPointer.capture === 'requesting') this._footPointer.capture = 'refused';
    }, {signal});
    window.addEventListener('blur', () => {
      this.keys = {};
      this.heliSession?.cancelHook();
      this._footPointer.fire=this._footPointer.aim=false;
      this._resetKeyboardInput();
      if (!this.duel.state.paused && ['racing', 'countdown', 'exploring'].includes(this.duel.state.status)) this.togglePause();
    },{signal});
  }

  // ---- dev globals -----------------------------------------------------
  _exposeGlobals() {
    if (typeof window === 'undefined') return;
    const a = this;
    window.__game = {
      get duel() { return a.duel; },
      get state() { return a.duel.state; },
      get stage() { return { index: a.duel.state.stageIndex, name: a.duel.stageDef.name }; },
      get speed() { return Math.round(Math.abs(a.duel.state.speedMph)); },
      get gear() { return a.duel.state.gear < 0 ? 'R' : a.duel.state.gear + 1; },
      get lives() { return a.duel.state.lives; },
      get penalties() { return Math.round(a.duel.state.penaltySec); },
      get status() { return a.duel.state.status; },
      get police() { return { beep: +a.duel.state.police.beep.toFixed(2), triggered: a.duel.state.police.triggered, pursuit: a.duel.state.police.pursuit }; },
      // verbs
      startCampaign: (o) => a.startCampaign(o),
      nextStage: () => a.nextStage(),
      chooseHiddenRoad: choice => a.chooseHiddenRoad(choice),
      setInput: (i) => a.duel.setInput(i),
      advance: (sec) => a.advance(sec),
      autopilotOn: () => { a.autopilot = true; a._scriptedCrashDone = false; },
      pause: () => a.togglePause(),
      resume: () => a.resume(),
      restart: () => a.restart(),
      get paused() { return a.duel.state.paused; },
      get cameraMode() { return a.cameraMode; },
      get audio() { return { unlocked: !!a.audio.context, muted: a.audio.muted, state: a.audio.context?.state ?? 'locked' }; },
    };
  }
}

function readGraphicsQuality(){try{return globalThis.localStorage?.getItem('duel_graphics_quality')==='performance'?'performance':'high';}catch{return 'high';}}
function readLightingMood(){try{return normalizeLightingMood(globalThis.localStorage?.getItem('duel_lighting_mood'));}catch{return 'clear';}}
