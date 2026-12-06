import {arenaReward} from '../arena/arena-settlement.js';
import {chapterById, chapterEnabled, chapterForJob, chapterOffered, chapterState} from './chapters.js';
import {createRadioChain} from '../lessons/radio-voice.js';
import {koganeStep, storyOf, readKoganeLetter, markKoganeLesson, markKoganeAna, KOGANE_SKYLINE} from './story-save.js';
import {koganeDuelStart, levelStart, KOGANE_DUEL_MARK, KOGANE_DUEL_COURSE} from './kogane-duel.js';
import {createStoryRadio} from './story-radio.js';
import {STORY_LEAD_LINE} from './story-ui.js';
import {normalizeRival} from '../rival-settings.js';
import {mountStoryCaption} from './story-caption-view.js';
import {createWaterRoad} from './water-road.js';
import {courseClosed, CLOSURE, daysSinceBurn} from '../course-closures.js';
import {wastelandUnlocked} from '../wasteland-access.js';
import {EMBER_JOBS, markEmberJob, markEmberRead, applyArrivedRun, applyBattleEnding, emberBattleOpen, emberFurnaceDead, emberFeud, emberFeudWord, emberOf, emberRuns} from './ember-save.js';
import {EVERBURN_JOBS, EVERBURN_SIDE_JOBS, sideJobKey, sideJobOf} from '../world/jobs/everburn.js';
import {EXILE_REFUSAL, tinTownGateShut} from '../world/open/tin-town-exile.js';
import {tinTownJobUsesGate} from '../world/tin-town-exile-places.js';
import {GAS_RUN_ROADS, fieldBattleJob, fieldBattlePay, gasRunJob, gasRunPay, isGasRun} from '../world/jobs/gas-run.js';
import {night1Job, night1Page} from '../world/jobs/night-1.js';
import {day3Job, day3Page, day3Remembered, keepDay3Replay, settleDay3} from '../world/jobs/day-3.js';
import {day4Job, day4Page, day4Remembered} from '../world/jobs/day-4.js';
import {keepDay4Replay, settleDay4} from '../world/jobs/day-4-close.js';
import {mesaRadioScene} from '../world/jobs/day-3-mesa.js';
import {answerMesaRadio, MESA_RADIO_ID, MESA_RESERVE_GAS_LOSS, mesaRescueEffects, mesaTrouble, pendingMesaAnswer,
  rememberMesaAnswer} from '../world/jobs/day-3-mesa-rule.js';
import {applyChoice} from './ledger.js';
import {night5Job, night5Page, night5Remembered} from '../world/jobs/night-5.js';
import {night2Banked, night2Job, night2Page, night2Remembered} from '../world/jobs/night-2.js';
import {retryWorldNight1} from '../arena/modes/world-job.js';
import {keepNight1Replay, settleNight1} from './night-1-save.js';
import {discoverNight5Replay, keepNight5Replay, night5ReplayAvailable, night5ReplayWorld, settleNight5} from './night-5-save.js';
import {keepNight2Replay, settleNight2} from './night-2-save.js';
import {keepPeopleHarmAtStorySave, savedOpenRecord, settleOpenWorld} from '../world/open/open-save.js';
import {worldForProfile} from '../world/open/open-world.js';
import {outingAvailable, reserveOuting} from '../world/open/day-rule.js';
import {GAS_ROUTINE, learnerOf} from '../world/open/content/routines.js';
import {arriveHandRun, routineFor, takeHandRun} from '../world/open/routine-run-rule.js';
import {playJournalNote, playLedgerChoice, playLedgerPageTurn} from './ledger-ui.js';
import {savedLedger} from './ledger-save.js';
import {emberStoryProps} from './ember-road.js';
import {COURSE} from '../config.js';
import {matchesSaveOwner, readPlayerRegistry, validPlayerRegistry} from '../profile-store.js';
import {loadPlayers, savePlayers, activePlayer, replacePlayerProfile, isCarUnlocked} from '../progression.js';
import {isCourseUnlocked} from '../course-access.js';

const chapterHandlers = {night1Job, night1Page, keepNight1Replay, settleNight1, retryWorldNight1,
  night2Job, night2Page, night2Remembered, keepNight2Replay, settleNight2,
  day3FromProfile, day3Page, day3Remembered, keepDay3Replay, settleDay3,
  day4FromProfile, day4Page, day4Remembered, keepDay4Replay, settleDay4,
  night5FromProfile, night5Page, night5Remembered, settleNight5, keepNight5Replay, discoverNight5Replay};

function day3FromProfile(seed, profile) {
  return day3Job(seed, {world: worldForProfile(profile, seed),
    snapshot: {ledger: savedLedger(profile), open: savedOpenRecord(profile)}});
}

function day4FromProfile(seed, profile, flags) {
  return day4Job(seed, {world: worldForProfile(profile, seed),
    snapshot: {ledger: savedLedger(profile), open: savedOpenRecord(profile)}, mesaEnabled: flags?.enabled('story-day-3') === true});
}

function night5FromProfile(seed, profile, ownerId) {
  const world = night5ReplayWorld(profile, worldForProfile(profile, seed));
  return night5Job(seed, {world, snapshot: {ownerId, ledger: savedLedger(profile), open: savedOpenRecord(profile)}});
}

export function createStoryController(app, providers) {
  return new StoryController(app, providers);
}

class StoryController {
  constructor(app, providers) {
    this.app = app;
    this.providers = providers;
  }

  // ---- The Kogane Invitation (STORY-KOGANE-HOOKS; docs/story/kogane-invitation.md) --------------------------------
  // Everything here waits for the kogane-invitation switch and its partners. With it off nothing below changes anything.
  _storyOn(){
    const app = this.app;
    return app._switches().enabled('kogane-invitation')===true;
  }
  // The story shows only when the switch and the features it uses are on, the player owns Kogane Pass, and the save is not from a newer game.
  _storyAvailable(){
    const app = this.app;
    const flags=app._switches();
    return !!app.player&&app._storyOn()&&['kogane-pass','nissan-skyline','helicopter','pilot-map','driving-lessons'].every(name=>flags.enabled(name)===true)&&
      isCourseUnlocked(app.profile,'kogane-pass')&&koganeStep(app.profile)!==null;
  }
  koganeStepNow(){
    const app = this.app;
    return app._storyAvailable()?koganeStep(app.profile):null;
  }
  // The road the Night Duel runs on: the Night version, or the day road while the Night version is not built.
  _storyCourseId(){return COURSE.some(course=>course.id===KOGANE_DUEL_COURSE)?KOGANE_DUEL_COURSE:'kogane-pass';}
  // The plain object the Story card and the other screens draw from (docs/story/kogane-invitation.md 12.1).
  storyProps(key='kogane'){
    const app = this.app;
    if(key==='water')return app._waterRoad().props(app.isYardHomeActive()?'yard':'menu');
    if(key==='ember'){
      // RUN-GAS: the gas run's entry needs its own switch as well as the Everburn's, and the sixth job won.
      const runs=app._switches().enabled('scablands-runs')===true;
      const props = emberStoryProps(app.profile,{available:app._switches().enabled('story-everburn')===true&&app.wastelandUnlocked(),runs,
        runPay:runs?{...Object.fromEntries(GAS_RUN_ROADS.map(road=>[road,gasRunPay(road,app.cpuDifficulty)])),battle:fieldBattlePay(app.cpuDifficulty)}:{}});
      if (!tinTownGateShut(savedOpenRecord(app.profile), app._switches())) return props;
      return {...props,
        steps: props.steps.map((step, i) => props.read && step.state === 'open' && tinTownJobUsesGate(EVERBURN_JOBS[i])
          ? {...step, state: 'locked', note: EXILE_REFUSAL, refusal: EXILE_REFUSAL} : step),
        sideJobs: props.sideJobs.map(row => tinTownJobUsesGate(sideJobOf(row.id))
          ? {...row, refusal: EXILE_REFUSAL} : row),
        ...(props.run && {run: {...props.run, roads: [], refusal: EXILE_REFUSAL}})};
    }
    const none={available:false,step:null,read:false,steps:[],fireClosed:null,skylineOwned:false,lead:''};
    if(!app._storyAvailable())return none;
    const profile=app.profile,step=koganeStep(profile),k=storyOf(profile).kogane,won=typeof k.duel==='string';
    const carryDone=this.providers.heliOf(profile).lessons.carry===true;
    const state=(done,open)=>done?'done':open?'open':'locked';
    const steps=[
      {id:'lesson',state:state(k.lesson===true,true),note:'',button:''},
      {id:'supplies',state:state(k.supplies===true,k.lesson===true),button:'',
        note:k.lesson===true&&k.supplies!==true&&!carryDone?"Finish Brian's flying lessons at the helipad first, then take the job.":''},
      {id:'duel',state:state(won,k.supplies===true),note:'',button:''},
      {id:'ana',state:state(k.ana===true,won),note:'',button:''},
    ];
    const fireOn=app._fireOn(),closed=fireOn&&courseClosed(profile,'kogane-pass',undefined,{enabled:true});
    return {available:true,step,read:k.read===true,steps,
      fireClosed:closed?{days:Math.max(1,CLOSURE.closedDays-daysSinceBurn(profile,'kogane-pass'))}:null,
      skylineOwned:isCarUnlocked(profile,KOGANE_SKYLINE),lead:k.ana===true?STORY_LEAD_LINE:''};
  }
  // Opening the Story card reads the letter. Only the red dot goes away.
  openStory(key='kogane'){
    const app = this.app;
    if(key==='water')return app._waterRoad().open();
    if(key==='ember'){if(app._switches().enabled('story-everburn')!==true)return false;const marked=markEmberRead(app.profile);if(marked.ok&&marked.changed){app.profile=marked.profile;app._saveProfile();}return marked.ok;}
    if(app.duel.state.status!=='menu'||!app._storyAvailable())return false;
    app._refreshPlayer();
    const read=readKoganeLetter(app.profile);
    if(!read.ok)return false;
    if(read.changed){app.profile=read.profile;app._saveProfile();}
    return true;
  }
  // "Race Daichi": fills the setup (the Night road, Rival Duel, the level already chosen) and marks it as the story's race.
  // The player still presses START. Changing the road, the mode or the rival before then cancels the mark.
  startStoryDuel(){
    const app = this.app;
    if(app.duel.state.status!=='menu'||!app._storyAvailable())return false;
    app._refreshPlayer();
    if(!['duel','ana','done'].includes(koganeStep(app.profile)))return false;
    const courseId=app._storyCourseId(),stage=COURSE.find(course=>course.id===courseId);
    if(!stage||!isCourseUnlocked(app.profile,stage)||app._fireClosedRefused(stage))return false;
    this._storyPending=null;
    app.setRaceSettings({eventId:courseId,mode:'duel'});
    this._storyPending={courseId};
    return true;
  }
  // Whether a start is the story's race: asked for by the Story card (pending) or by a restart of it (`story` in the options).
  _storyRunFor(stage,options){
    const app = this.app;
    if(!app._storyAvailable())return null;
    const explicit=options.story===KOGANE_DUEL_MARK;
    if(!explicit&&!(this._storyPending&&options.story===undefined&&this._storyPending.courseId===stage.id))return null;
    if(stage.id!==app._storyCourseId()||(options.mode??app._raceSettings.mode)!=='duel')return null;
    if(!['duel','ana','done'].includes(koganeStep(app.profile)))return null;
    const level=['easy','medium','hard'].includes(options.cpuDifficulty)?options.cpuDifficulty:app.cpuDifficulty;
    return koganeDuelStart(level)?{level}:null;
  }
  // The story's words: a caption through the radio (the click and hiss of the lessons' radio), no voice file.
  _storyRadioNow(){
    const app = this.app;
    return this._storyRadio??=createStoryRadio({
      getChain:()=>{
        if(!app.audio.context)return null;
        try{
          app.audio._syncMixer?.();
          const target=app.audio.mixer?.output('interface.bonus')||app.audio.buses?.voice||app.audio.master;
          return this._storyRadioChain??=createRadioChain(app.audio.context,target);
        }catch{return null;}
      },
      show:(id,text,readMs,controlText)=>{this.storyCaption={id,text,readMs,...(controlText && {controlText})};app.duel.emit({storyCaption:id});},
      hide:id=>{if(this.storyCaption?.id===id){this.storyCaption=null;app.duel.emit({storyCaption:null});}},
      isMuted:()=>this._storyQuiet===true||!app.audio.context||app.audio.muted===true||app.audio.paused===true,
      schedule:(callback,ms)=>app._storyTimer(callback,ms),cancel:handle=>app._storyUntimer(handle)});
  }
  _storyTimer(callback,ms){return setTimeout(callback,ms);}
  _storyUntimer(handle){clearTimeout(handle);}
  // `quiet`: words only, so a caption does not talk over a recorded line.
  _storySay(id,{quiet=false}={}){
    const app = this.app;
    if(!app._storyOn()&&!app._waterRoad().on())return false;
    this._storyQuiet=quiet;
    try{return app._storyRadioNow().say(id);}finally{this._storyQuiet=false;}
  }
  // The finished-step chime (interface.bonus), once per step.
  _storyBonus(){
    const app = this.app;
    if(app.audio.context&&!app.audio.muted)app.audio._playCue?.('interface.bonus');
  }
  // The Kogane opening caption is quiet so Brian's recorded lesson intro can play.
  _storyLessonStarted(lessonId, courseId) {
    const app = this.app;
    if (app._storyOn() && lessonId === 'corner' && courseId === 'kogane-pass' &&
        ['invite', 'lesson'].includes(app.koganeStepNow())) app._storySay('story.kogane.brian.intro', {quiet: true});
  }
  // Either scored pass on the Kogane row marks the story step in the same profile change.
  _storyLessonPass(result, completion) {
    const app = this.app;
    if (!app._storyAvailable() || completion.id !== 'corner' || completion.courseId !== 'kogane-pass' ||
        (completion.stage !== 'your-turn' && completion.stage !== 'beat')) return null;
    const marked=markKoganeLesson(result.profile);
    return marked.ok&&marked.changed?{profile:marked.profile}:null;
  }
  // The chime and Brian's caption once the story pass is saved.
  _storyLessonSaid(){
    const app = this.app;
    app._storyBonus();
    app._storySay('story.kogane.brian.pass');
  }
  // The next time the main menu opens after the win, Ana calls (once; her mark rises as she starts).
  storyMenuOpened(){
    const app = this.app;
    if(!app._storyAvailable()||koganeStep(app.profile)!=='ana')return false;
    const marked=markKoganeAna(app.profile);
    if(!marked.ok||!marked.changed)return false;
    app.profile=marked.profile;app._saveProfile();
    app._storyBonus();
    this._storyQuiet=false;
    return app._storyRadioNow().sayAna();
  }
  // The story's captions stop when the player leaves for a race, a flight or a lesson.
  _storyLeave(){
    const app = this.app;
    app._cancelStoryThanks();this._storyRadio?.leave();this.storyCaption=null;
  }
  // Daichi's thanks waits 3.2 s after the crate is down; leaving the flight (or the game) before then drops it.
  _cancelStoryThanks() {
    if (this._storyThanks != null) {
      this.app._storyUntimer(this._storyThanks);
      this._storyThanks = null;
    }
  }

  // ---- The Water Road (WATER-HOOKS; docs/story/wasteland-water-road.md) ------------------------------------------------
  // Everything here waits for the water-road switch and its partners (src/story/water-road.js). With it off nothing changes.
  _waterRoad(){return this._water??=createWaterRoad(this.app);}
  // A chapter's button on the Story card or the Story Wall: fills the setup, opens the Scrapdome panel or starts the fight.
  waterStep(id){
    const app = this.app;
    return app._waterRoad().step(id);
  }
  everburnStep(id, restartOwner = null){
    const app = this.app, profile = restartOwner?.profile ?? app.profile;
    if(app._switches().enabled('story-everburn')!==true||!wastelandUnlocked(profile))return false;
    const props=emberStoryProps(profile,{available:true});
    if(id==='read'){const marked=markEmberRead(app.profile);if(!marked.ok)return false;app.profile=marked.profile;app._saveProfile();return true;}
    const index=EMBER_JOBS.indexOf(id),open=props.steps.find(step=>step.id===id);
    if(index<0||open?.state!=='open'||props.read!==true)return false;
    return app.startArenaEvent({venueId:'scablands',mode:'world-job',job:EVERBURN_JOBS[index],restartOwner});
  }
  // The Tin Town notice board (the Story Wall's "Take job"): a side job starts exactly as a story job does, in the same world-job mode.
  // It is on the board once the second story job is won, and it stays on the board: nothing about it is written to the save except the
  // scrap the settlement pays for any finished world job.
  _sideJobOpen(job, profile = this.app.profile){
    const props=emberStoryProps(profile,{available:true});
    return props.read===true&&props.sideJobs.some(item=>`everburn-${item.id}`===job?.id);
  }
  everburnSideJob(key, restartOwner = null){
    const app = this.app, profile = restartOwner?.profile ?? app.profile;
    if(app._switches().enabled('story-everburn')!==true||!wastelandUnlocked(profile))return false;
    const job=sideJobOf(key);
    if(!job||!app._sideJobOpen(job, profile))return false;
    return app.startArenaEvent({venueId:'scablands',mode:'world-job',job,restartOwner});
  }

  startChapter(id) {
    const app = this.app, row = chapterById(id);
    const arena = app.duel.state.arena, exit = arena?.result?.openExit;
    const arrived = row?.firstScene?.enter && exit?.to === 'story-chapter' && exit.id === row.id &&
      arena.result.settlementSaved === true;
    if (!row || !(app.isYardHomeActive() || arrived) || app._switches().enabled('story-choices') !== true) return false;
    app._refreshPlayer();
    const flags = app._switches(), ledger = savedLedger(app.profile);
    const replay = row.replayAtYard && !arrived && chapterEnabled(row, flags) && night5ReplayAvailable(app.profile, ledger);
    if (!chapterOffered(row, ledger, flags) && !replay) return false;
    return app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0,
      job: row.buildJob(app.seed, {...chapterHandlers, ledger, flags, profile: app.profile, ownerId: app.player.id})});
  }

  // RUN-GAS: the gas run needs both switches (the run's own and the Everburn's) and the sixth Everburn job won.
  gasRunAvailable(profile = this.app.profile){
    const app = this.app;
    return app._switches().enabled('scablands-runs')===true&&app._switches().enabled('story-everburn')===true&&wastelandUnlocked(profile)&&
      EMBER_JOBS.every(id=>(emberOf(profile).jobs??[]).includes(id));
  }
  // A road button on the Story Wall's gas run: Big Bess drives from the well to Tin Town by that road ('long' or 'boneyard').
  gasRun(road, restartOwner = null){
    const app = this.app, savedProfile = restartOwner?.profile;
    if(!app.gasRunAvailable(savedProfile)||!GAS_RUN_ROADS.includes(road))return false;
    // FIELD-BATTLE-ASH: at War party, while the furnace is alive, the Boneyard road is the battle (four shares), not an ordinary run.
    // Once the furnace is dead a Boneyard run is the ordinary run again, with the wreck on the road.
    const tracksRoutine = app._switches().enabled('story-choices') === true;
    if (tracksRoutine && !restartOwner) {
      app._refreshPlayer();
      if (!app.gasRunAvailable()) return false;
    }
    const profile = savedProfile ?? app.profile;
    const runs=emberRuns(profile),difficulty=app.cpuDifficulty;
    const mesaEnabled = app._switches().enabled('story-day-3') === true;
    const mesaTunnel = mesaEnabled && savedLedger(profile)?.marks.includes('tunnel-open');
    const battle = road === 'boneyard' && !mesaTunnel && emberBattleOpen(profile);
    let routineRun = null, atStart = null, savedAtStart = null;
    if (tracksRoutine && !battle && night2Banked(savedLedger(profile))) {
      atStart = {...worldForProfile(profile, app.seed), legacyHandRuns: runs};
      const record = routineFor(atStart), night = atStart.ledger.night;
      if (record.deliveredNight === night || (!outingAvailable(atStart) && record.handNight !== night)) return false;
      const passenger = record.lessonPending ? learnerOf(GAS_ROUTINE, record.learner) : null;
      routineRun = {night, passenger: passenger ? {id: passenger.id, name: passenger.name} : null};
      savedAtStart = {ledger: savedLedger(profile), open: savedOpenRecord(profile)};
    }
    const caller = mesaEnabled && atStart && mesaTrouble(atStart.ledger);
    const pendingAnswer = caller && pendingMesaAnswer(atStart.ledger);
    const mesaRadio = caller && !pendingAnswer ? {caller, scene: mesaRadioScene(atStart.ledger, caller)} : null;
    const plated = app._switches().enabled('story-day-4') === true && savedLedger(profile)?.marks.includes('bess-plated');
    const job = battle ? fieldBattleJob({runs,difficulty}) :
      gasRunJob({road,feud:emberFeud(profile),runs,difficulty,furnaceDead:emberFurnaceDead(profile),routineRun,
        mesaTunnel, mesaRadio, plated});
    const started = app.startArenaEvent({venueId:'scablands',mode:'world-job',job,restartOwner});
    if (started && savedAtStart) {
      const keep = app.duel.state.arena.worldJob;
      keep.savedRoutineAtStart = savedAtStart;
      if (pendingAnswer) {
        keep.mesaRadioAnswer = pendingAnswer.answer;
        keep.mesaReached = pendingAnswer.reached;
      }
      if (restartOwner) return started;
      // A trip takes the outing when Bess leaves, even if the game closes
      // before an arrival. Retry a refused reservation with the delivery.
      const registry = loadPlayers(), owner = activePlayer(registry);
      if (owner.id !== app._runPlayerId || app.profileSaved === false) return started;
      const reserved = settleOpenWorld(owner.profile, reserveOuting(takeHandRun(atStart)), {atStart, savedAtStart});
      if (reserved.ok && reserved.changed) {
        const candidate = replacePlayerProfile(registry, owner.id, reserved.profile);
        if (savePlayers(candidate)) {
          app._adoptWarlordRegistry(candidate, true);
          keep.savedRoutineAtStart = {ledger: savedLedger(app.profile), open: savedOpenRecord(app.profile)};
        }
      }
    }
    return started;
  }
  // Another mode or venue picked in the yard's Scrapdome panel cancels a story game.
  waterArenaChoice(choice){this._water?.arenaChoice(choice);}
  // The water works' stage in the yard: chapters done, 0 to 8, or null while the story is not shown. Read only.
  waterYardStage(){
    const app = this.app;
    return app._waterRoad().stage();
  }

  _waterArenaSettled(state){
    const app = this.app;
    const arena=state?.arena,result=arena?.result;
    // WATER-SCREENS: the results say which chapter is done; Vesper speaks after the Baron. Only the warlord's first defeat
    // (the settlement's own firstWin, which reads every saved form of a defeat); a rematch says neither.
    if(arena?.mode!=='warlord'||result?.winnerId!=='player'||result.settlementSaved!==true||result.firstWin!==true||
      result.waterChapter||!app._waterRoad().available())return;
    result.waterChapter=arena.warlordId;
    if(arena.warlordId==='blackiron')app._storySay('story.water.vesper.8');
    // WARLORD-NINE: a warlord with its own lines after the first defeat (Magnus, then Hollis).
    else{this._storyQuiet=false;app._storyRadioNow().saySequence('water',`won-${arena.warlordId}`);}
  }
  _waterYardArrived(){
    const app = this.app;
    if(!app._waterRoad().yardArrived())return false;
    this._storyQuiet=false;
    return app._storyRadioNow().saySequence('water','end');
  }

  chooseNight2Replay(action) {
    const app = this.app;
    const state = app.duel.state, result = state.arena?.result;
    const job = state.arena?.worldJob, row = chapterForJob(job);
    const replay = result?.night2Replay, chapter = chapterState(job, row);
    if (state.status !== 'arena_result' || !replay || !chapter?.completed ||
        !app.runId || app._runPlayerId !== app.player.id || state.playerId !== app._runPlayerId) return false;
    if (action === 'review' && !replay.discoveryPending && !replay.confirming) {
      playLedgerChoice(app.audio);
      replay.confirming = true;
      replay.issue = '';
      return true;
    }
    if (action === 'cancel' && replay.confirming) {
      replay.confirming = false;
      replay.issue = '';
      return true;
    }
    const retryDiscovery = action === 'discover' && replay.discoveryPending && row.discoverReplay;
    if (replay.discoveryPending && !retryDiscovery) return false;
    if (action === 'keep' && !replay.confirming) {
      playLedgerChoice(app.audio);
      app._refreshPlayer();
      if (app.player.id !== app._runPlayerId) {
        replay.issue = 'Your saved telling could not be opened. Try again.';
        return false;
      }
      result.night2Page = row.page?.(savedLedger(app.profile), undefined, chapterHandlers);
    } else if (action === 'replace' && replay.confirming || retryDiscovery) {
      const durable = readPlayerRegistry();
      const registry = durable.registry;
      const owner = registry?.players.find(player => player.id === app._runPlayerId);
      if (durable.status !== 'ready' || !owner || registry.activePlayerId !== owner.id) {
        replay.issue = 'Your saved telling could not be opened. Try again.';
        return false;
      }
      let profile = owner.profile;
      if (app.profileSaved === false) {
        // Keep live earnings from a failed save only when the stored owner is
        // still the last verified copy, just as in Warlord settlement.
        const verified = app._warlordVerifiedOwner;
        if (!matchesSaveOwner(owner, verified)) {
          replay.issue = 'Your progress could not be saved with this telling. Try again.';
          return false;
        }
        profile = app.profile;
        const live = {...registry, players: registry.players.map(player =>
          player.id === owner.id ? {...player, profile} : player)};
        if (!validPlayerRegistry(live)) {
          replay.issue = 'Your progress could not be saved with this telling. Try again.';
          return false;
        }
      }
      const keep = retryDiscovery ? row.discoverReplay : row.keepReplay;
      const updated = keep(profile, chapter, replay.expected, {...chapterHandlers, ownerId: owner.id});
      if (!updated.ok) {
        replay.issue = updated.reason;
        return false;
      }
      const candidate = replacePlayerProfile(registry, owner.id, updated.profile);
      if (updated.changed !== false && !savePlayers(candidate)) {
        replay.issue = 'The saved telling is still in place. Try again.';
        return false;
      }
      app._adoptWarlordRegistry(candidate, true);
      result.settlementSaved = true;
      if (retryDiscovery) {
        replay.discoveryPending = false;
        replay.issue = '';
        return true;
      }
      result.night2Page = row.page?.(savedLedger(app.profile), undefined, chapterHandlers);
    } else return false;
    if (result.night2Page) result.night2Page.saltScrap = 0;
    // The telling that stands is the one remembered.
    result.night2Remembered = row.remembered?.(savedLedger(app.profile), row.night, chapterHandlers);
    playJournalNote(app.audio);
    delete result.night2Replay;
    return true;
  }
  // STORY-NIGHT-2-FLOW: Continue at dawn. Until the next chapter exists the night returns to the yard, without the
  // Wasteland arrival (it plays once in a career). The replay choice comes first when there is one.
  night2Continue() {
    const app = this.app;
    const state = app.duel.state, result = state.arena?.result;
    if (state.status !== 'arena_result' || !chapterState(state.arena?.worldJob)?.completed || !result?.night2Page || result.night2Replay)
      return false;
    const row = chapterForJob(state.arena.worldJob);
    if (row?.retryNightSave && result.retryNightSave) {
      app._refreshPlayer();
      if (!app.runId || state.playerId !== app.player.id || app._runPlayerId !== app.player.id) return false;
      this.settleNight(result, state.arena.worldJob, row);
      return true;
    }
    return app.returnToYard();
  }

  _settleDeepStory(event,state) {
    const app = this.app;
    const {rememberDeep, raiseFind, raiseJoke, JOKE_FIND, recordLogged, recordPearl, phoneLineFor} = this.providers;
    const journey=state?.deepJourney;
    if(!app.runId||state!==app.duel.state||!journey?.committed||state.playerId!==app._runPlayerId||app._runPlayerId!==app.player?.id||
      !app._switches().enabled('the-deep'))return false;
    app._refreshPlayer();
    if(event.deepPlace?.title){
      const place=app.duel.deepRuntime?.zone.places.find(row=>row.id===event.deepPlace.place?.id);
      if(state.status!=='exploring'||journey.phase!=='underwater'||!place)return false;
      const profile=rememberDeep(app.profile,'places',place.id,{enabled:true});
      if(profile!==app.profile){app.profile=profile;app._saveProfile();}
      return true;
    }
    const on={enabled:true},result=event.deepRaised?.find===JOKE_FIND
      ?raiseJoke(app.profile,{enabled:app._switches().enabled('deep-vasca')===true})
      :event.deepRaised?raiseFind(app.profile,event.deepRaised.find,on):
      event.deepLogged?recordLogged(app.profile,event.deepLogged.creature,on):recordPearl(app.profile,event.deepPearl.pearl,on);
    if(result.profile!==app.profile){app.profile=result.profile;app._saveProfile();}
    if(!event.deepRaised)for(const line of phoneLineFor(event,result))app.duel.emit({deepPhone:{line}});
    return result.ok;
  }

  chapterPage(job, options) {
    const row = chapterForJob(job);
    return row?.page?.(chapterState(job, row)?.ledger, options, chapterHandlers);
  }

  restartChapter(definition, restartOwner = null) {
    const app = this.app, row = chapterById(definition.id);
    // A restart after a failed mission uses the saved career it was admitted with.
    const profile = restartOwner?.profile ?? app.profile;
    const context = {...chapterHandlers, profile, ledger: savedLedger(profile), flags: app._switches(),
      ownerId: restartOwner?.ownerId ?? app.player.id};
    const job = row.restartJob ? row.restartJob(definition, context) : definition;
    return app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job, restartOwner});
  }

  retryEmberJob(definition, restartOwner = null) {
    const app = this.app;
    const side=sideJobKey(definition);
    if(side)return app.everburnSideJob(side, restartOwner);
    if(definition.steps?.some(step=>step.kind==='rider-fight') && !EVERBURN_JOBS.some(job=>job.id===definition.id))
      return app._startArenaFight({venueId:'scablands',mode:'world-job',opponents:0,job:definition,restartOwner});
    const id=EMBER_JOBS[definition.number-1];
    return id?app.everburnStep(id, restartOwner):false;
  }

  settleNight(result, job, row) {
    const app = this.app, chapter = chapterState(job, row);
    if (!chapter?.completed || result.winnerId !== 'player' || result.night2Replay ||
        result.night2Page && !result.retryNightSave) return false;
    const previous = app.profile;
    const pay = row.paysCareer ? arenaReward(app.duel.state.arena, app.duel.state.cpuDifficulty).total : 0;
    const updated = row.settle(previous, chapter, {...chapterHandlers, pay, ownerId: app._runPlayerId});
    if (updated.replay) {
      if (updated.changed) {
        app.profile = updated.profile;
        result.settlementSaved = app._saveShopProfile(previous);
      }
      result.night2Replay = !updated.ok || updated.changed && !result.settlementSaved
        ? {...updated.replay, discoveryPending: true, issue: updated.reason || 'These discoveries could not be saved. Try again.'}
        : updated.replay;
      playLedgerPageTurn(app.audio);
      return result.settlementSaved === true;
    }
    const harm = updated.changed && job.peopleHarmOn
      ? keepPeopleHarmAtStorySave(updated.profile, job.peopleHarm, job.peopleHarmAtStart, chapter.opening.seed,
        {exile: job.tinTownExile, exileAtStart: job.tinTownExileAtStart})
      : {ok: true, profile: updated.profile};
    if (updated.changed && harm.ok) {
      app.profile = harm.profile;
      result.settlementSaved = app._saveShopProfile(previous);
    }
    result.night2Page = chapter.page;
    if (row.retryNightSave) result.retryNightSave = updated.ok && updated.changed && harm.ok && !result.settlementSaved;
    // STORY-NIGHT-2-FLOW: the night ends in the world with one line of what people remember, not the journal page.
    result.night2Remembered = chapter.remembered ?? row.remembered?.(chapter.ledger, undefined, chapterHandlers);
    result.night2SaveIssue = updated.reason || harm.reason || (updated.changed && !result.settlementSaved ? 'Tonight’s ledger could not be saved.' : '');
    playJournalNote(app.audio);
    return result.settlementSaved;
  }

  prepareGasSettlement(result, job, runDefinition, keepGasResult) {
    const app = this.app;
    if (keepGasResult && result.settlementSaved) return {ok: false, saved: false};
    const trip = keepGasResult ? runDefinition.routineRun : null;
    const gasRegistry = keepGasResult ? readPlayerRegistry().registry : null;
    const owner = gasRegistry && activePlayer(gasRegistry);
    const verified = app.profileSaved === false && this.gasSaveOwner?.ownerId === app._runPlayerId
      ? this.gasSaveOwner : app._warlordVerifiedOwner;
    if (owner && (owner.id !== app._runPlayerId ||
        (app.profileSaved === false && !matchesSaveOwner(owner, verified)))) {
      result.routineSaveIssue = job.gasSettlementPending
        ? 'Your saved progress changed. Your earnings are kept for this session.'
        : 'Your saved progress changed during the run. Return to the yard.';
      return {ok: false, saved: false};
    }
    const previous = owner && app.profileSaved !== false ? owner.profile : app.profile;
    const saveGasResult = keepGasResult && (profile => {
      const candidate = replacePlayerProfile(gasRegistry ?? app.players, app._runPlayerId, profile);
      const saved = !!gasRegistry && savePlayers(candidate);
      const ownerSnapshot = owner && app.profileSaved !== false ? JSON.stringify(owner.profile) :
        (verified?.ownerId === app._runPlayerId ? verified.snapshot : null);
      this.gasSaveOwner = saved ? null : {ownerId: app._runPlayerId, snapshot: ownerSnapshot};
      if (!saved && owner && app.profileSaved !== false) app._warlordVerifiedOwner = this.gasSaveOwner;
      // Carry the complete earned result into the yard even if storage
      // refuses it. A retry writes the same result without awarding again.
      app._adoptWarlordRegistry(candidate, saved);
      job.gasSettlementPending = !saved;
      const pendingMessage = trip ? 'Your earnings are kept for this session. Try saving again.' :
        'Your earnings are kept for this session. Choose Drive Another Run to try saving again.';
      result.routineSaveIssue = saved ? '' : pendingMessage;
      result.settlementSaved = saved;
      return saved;
    });
    if (keepGasResult && job.gasSettlementPending) return {ok: false, saved: saveGasResult(previous)};
    return {ok: true, trip, previous, saveGasResult};
  }

  awardEmberResult({state, result, job, gasRun, runDefinition, trip, previous, awardedProfile}) {
    const app = this.app;
    if (gasRun && result.winnerId === 'player') {
      // RUN-GAS: an arrived run moves the feud one step and counts one run. A run that is left or not finished writes nothing.
      // FIELD-BATTLE-ASH: the battle on the Boneyard road writes by how it ended: 'won' (the furnace is dead) or 'arrived' (Big
      // Bess is home with the furnace still rolling).
      const battle=runDefinition.battle===true,ending=state.arena.worldJob?.battleEnding;
      const arrived=app.gasRunAvailable(previous)?(battle?applyBattleEnding(awardedProfile,ending,
        {countRun: app._switches().enabled('story-choices') !== true}):applyArrivedRun(awardedProfile,runDefinition.road)):null;
      if (trip) {
        const world = {...worldForProfile(previous, app.seed), legacyHandRuns: emberRuns(previous)};
        const measured = job.routineGasArrival;
        const validMeasurement = typeof measured?.clean === 'boolean' && Number.isSafeInteger(measured.load) &&
          measured.load >= 0 && measured.load <= GAS_ROUTINE.fullLoad;
        const pending = pendingMesaAnswer(world.ledger);
        const reply = pending?.answer ?? job.mesaRadioAnswer;
        const reached = pending?.reached || job.mesaReached;
        const answer = validMeasurement && reply && answerMesaRadio(world.ledger, reply);
        let ledger = answer ? applyChoice(world.ledger, {id: MESA_RADIO_ID + '/' + reply, effects: answer.effects}).ledger : world.ledger;
        if (answer && reached) ledger = applyChoice(ledger, {id: 'day-4/mesa-reached', effects: mesaRescueEffects(ledger)}).ledger;
        const candidate = {...world, ledger};
        const tripMeasurement = answer?.mossAlone
          ? {...measured, load: Math.max(0, measured.load - MESA_RESERVE_GAS_LOSS), clean: false} : measured;
        const delivery = arrived?.ok && validMeasurement && world.ledger.night === trip.night &&
          arriveHandRun(candidate, {...tripMeasurement, passenger: trip.passenger?.id});
        const kept = delivery && delivery.world !== candidate && settleOpenWorld(arrived.profile, reserveOuting(delivery.world), {
          atStart: world, savedAtStart: job.savedRoutineAtStart,
        });
        if (kept?.ok) {
          arrived.profile = kept.profile;
          result.routineGas = {gas: delivery.gas, embers: delivery.embers};
        } else {
          const pendingLedger = answer && world.ledger.night === trip.night && rememberMesaAnswer(world.ledger, reply, reached);
          if (pendingLedger && pendingLedger !== world.ledger) {
            const pendingWrite = settleOpenWorld(arrived?.profile ?? awardedProfile, {...world, ledger: pendingLedger}, {
              atStart: world, savedAtStart: job.savedRoutineAtStart,
            });
            if (pendingWrite.ok) {
              if (arrived?.ok) arrived.profile = pendingWrite.profile;
              else awardedProfile = pendingWrite.profile;
            }
          }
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
    return awardedProfile;
  }

  gasSettlementMode(runDefinition) {
    const app = this.app;
    const gasRun = isGasRun(runDefinition);
    const keepGasResult = gasRun && runDefinition.battle !== true && app._switches().enabled('story-choices') === true;
    return {gasRun, keepGasResult};
  }

  canStartEmberJob(venueId, job, profile = this.app.profile) {
    const app = this.app;
    // A gas run is the one job here that is not one of the six: it is allowed only when gasRunAvailable() says so.
    // A notice-board job is the other job allowed here (the very definition the board hands over): only once the board is open and the note is read.
    return !(app._switches().enabled('story-everburn')!==true||venueId!=='scablands'||(isGasRun(job)?!app.gasRunAvailable(profile):
      EVERBURN_SIDE_JOBS.includes(job)?!app._sideJobOpen(job, profile):
      !EVERBURN_JOBS.includes(job)||emberStoryProps(profile,{available:true}).steps.find(step=>step.id===EMBER_JOBS[job.number-1])?.state!=='open'));
  }

  restartChapterInPlace() {
    const app = this.app;
    const row = chapterForJob(app.duel.state.arena?.worldJob);
    if (!row?.retryInPlace?.(app.duel, chapterHandlers)) return false;
    app.keys = {}; app._resetKeyboardInput(); app._stepAccumulator = 0;
    app.duel.setInput({throttle: 0, brake: 0, steer: 0, boost: false, interact: false});
    app.resume();
    return true;
  }

  prepareCampaign(stage, options) {
    const app = this.app;
    // STORY-KOGANE-HOOKS: the Night Duel. The story's settings replace the options (Daichi, one rival, the level); any other start drops the mark.
    const storyRun=app._storyRunFor(stage,options);
    if(storyRun)options={...options,...koganeDuelStart(storyRun.level)};
    else if(options.story!==undefined)options={...options,story:undefined};
    this._storyPending=null;app._storyLeave();
    return {storyRun, options};
  }

  campaignStarted(storyRun, waterLine) {
    const app = this.app;
    this._storyRace=storyRun?{runId:app.runId,level:storyRun.level}:null;
    if(storyRun){levelStart(app.duel);app._storySay('story.kogane.daichi.grid');}
    // WATER-HOOKS: a Water Road race, asked for by the Story card (or a restart of one), and its radio line.
    // The line waits for GO: while the road loads the player cannot see it yet.
    this._waterStartLine=waterLine;
  }

  settingsChanged(values) {
    const app = this.app;
    // The story's race is cancelled when the road, the mode or the rival changes, so it cannot be won by accident.
    if(this._storyPending){
      const now=app._raceSettings,rivalOf=value=>JSON.stringify(normalizeRival(value));
      if((Object.hasOwn(values,'eventId')&&values.eventId!==now.eventId)||(Object.hasOwn(values,'mode')&&values.mode!==now.mode)||
        (Object.hasOwn(values,'rival')&&rivalOf(values.rival)!==rivalOf(now.rival)))this._storyPending=null;
    }
    this._water?.settingsChanged(values,app._raceSettings); // WATER-HOOKS: another road or mode cancels a story race
  }

  heliEvent(event) {
    const app = this.app;
    // STORY-KOGANE-HOOKS: Roger's offer as words when the job is taken (Brian's recorded line plays); the chime and Daichi's thanks
    // when the crate is down (after Brian's recorded "Delivered" line).
    if (event.type === 'jobTaken' && event.job?.story === 'kogane') app._storySay('story.kogane.roger.offer', {quiet: true});
    if (event.type === 'jobDone' && event.job?.story === 'kogane') {
      app._storyBonus();
      app._cancelStoryThanks();
      this._storyThanks = app._storyTimer(() => { this._storyThanks = null; app._storySay('story.kogane.daichi.thanks'); }, 3200);
    }
  }

  raceSettlement(state) {
    const app = this.app;
    // STORY-KOGANE-HOOKS: the story's race carries its mark (and Daichi, in `rival`) into the settlement and onto the results card.
    const storyRace=this._storyRace?.runId===app.runId&&!!app.runId&&state===app.duel.state&&state.mode==='duel'&&
      state.rivalSettings?.car===KOGANE_SKYLINE&&app._storyOn();
    const storyBefore=storyRace?koganeStep(app.profile):null;
    return {storyMark: storyRace ? KOGANE_DUEL_MARK : undefined, storyBefore};
  }

  presentDuelWin(storyMark, storyBefore, awarded, result) {
    const app = this.app;
    // The Night Duel (STORY-KOGANE-HOOKS): the Skyline won, or the kind line if it was owned. One chime, only when the step was just finished.
    if(storyMark&&awarded.storyDuel){
      Object.assign(result,{storyDuel:awarded.storyDuel,...(awarded.storyCar?{storyCar:awarded.storyCar}:{storyOwned:true})});
      if(storyBefore==='duel')app._storyBonus();
    }
  }

  restartMark() {
    const app = this.app;
    return this._storyRace?.runId === app.runId && app.runId ? KOGANE_DUEL_MARK : undefined;
  }

  waterRaceStarted(stage, mode, options) {
    const app = this.app;
    const waterLine = app._waterRoad().raceStarted({stage, mode, runId: app.runId, rematch: options.waterRematch === true});
    return {waterLine, waterRoad: app._waterRoad().run?.mark ?? null};
  }

  waterArenaStarted(mode, venueId, warlordId, state) {
    const app = this.app;
    return app._waterRoad().arenaStarted({mode, venueId, warlordId, runId: app.runId, rematch: !!state.arena});
  }

  waterArenaMark(warlordId, waterRoad) {
    const app = this.app;
    return app._waterRoad().available() ? (warlordId ? waterRoad : app._waterRoad().run?.mark) : null;
  }

  waterRematch() {
    const app = this.app;
    return this._water?.run?.kind === 'race' && this._water.run.runId === app.runId;
  }

  settleWater(profile, facts) { return this._water?.settle(profile, facts); }

  mountCaption() {
    const app = this.app;
    if ((app._storyOn() || app._waterRoad().on()) && typeof document !== 'undefined')
      this._storyCaptionView ??= mountStoryCaption(this.app);
  }

  dispose() {
    const app = this.app;
    app._cancelStoryThanks();
    this._storyRadio?.dispose();
    this._storyRadioChain?.dispose?.();
    this._storyCaptionView?.dispose();
  }

  lessonEnded() {
    if (this.storyCaption?.id?.startsWith('story.kogane.brian.')) this._storyRadio?.leave();
  }

  playWaterStartLine() {
    const app = this.app;
    if (!this._waterStartLine) return;
    const line = this._waterStartLine;
    this._waterStartLine = null;
    app._storySay(line);
  }

  setWaterStartLine(line) { this._waterStartLine = line; }

  leaveForFlight() {
    const app = this.app;
    this._storyPending = null;
    app._storyLeave();
  }

  playerChanged() {
    this._storyPending = null;
    this._water?.clear();
  }

  menuReturned() {
    this._storyRace = null;
    this.playerChanged();
    this._waterStartLine = null;
  }

  mute() { this._storyRadio?.mute(); }
}
