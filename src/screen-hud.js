import {keyboardControlName} from './control-text.js';
import {FOOT_FIGHT_RULE, isCarriedFootFighter} from './world/jobs/foot-fight-rule.js';
import {createCaptionQueue} from './story/caption-queue.js';
import {worldJobMapRoad} from './route-map.js';
import {DRIVE, LIVES} from './config.js';
import {speedKph, formatSpeed} from './speed-format.js';
import {arenaHud, arenaBoardMarkup, worldJobHeading} from './screen-arena.js';
import {onFootHint} from './onfoot-hints.js';
import {HOME_ROCKET_REFILL_WORDS} from './onfoot-transition.js';
import {controlsHelpMarkup, controlsHelpOptions, helpBindingName, promptControlOptions, renderControlText} from './controls-help.js';
import {drivingFireTruck} from './arena/modes/world-job.js';
import {wastelandRulesActive} from './wasteland-access.js';
import {fieldHudMarkup, presentField} from './screen-field.js';
import {gripReadout} from './race-surfaces.js';
import {pitView} from './pit-lane.js';
import {nitroLocked} from './race-field.js';
import {heardGear} from './sim-driving.js';
const escapeText = value => String(value).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
// GP-PASSING-2: the nitro label. Nitro is locked on lap 1 until the first braking zone's apex.
// The router renames the label to `nitro-label` at startup and writes it through this function.
export function nitroHudLabel(s) {
  const armS = s.field?.nitroArmS;
  if (armS === undefined) return 'NITRO';
  return nitroLocked(s, s.field) ? 'NITRO LOCKED' : !s.completedLaps && s.s - armS < 150 ? 'NITRO ARMED' : 'NITRO';
}
export function controlsHelpPanelMarkup() {
  return `<section id="controls-help" class="controls-help" aria-label="Controls" hidden>
    <div id="controls-help-rows"></div>
    <p id="onfoot-hint" class="onfoot-hint" aria-label="Car exit and entry controls" hidden></p>
  </section>`;
}

export function hudMarkup({controlsSetup = false} = {}) {
  return `  <section id="race-hud" class="hud" aria-label="Race information" hidden>
    <div class="race-progress"><i id="progress-fill"></i>
    </div>
    <div class="race-heading"><p class="eyebrow" id="stage-label"></p><h2 id="stage-name"></h2><p id="stage-objective"></p>
    </div>
    <div class="race-clock"><span id="race-time-label" class="field-label">RACE TIME</span><b id="race-time">00:00.00</b><span id="penalty-time"></span>
    <div class="lap-readout"><b id="lap-number">LAP 1 / 2</b><span id="lap-time">00:00.00</span>
    </div>
    </div>
    <div class="race-position"><span class="position-number"><b id="race-position">01</b><span id="position-total">/02</span></span>
    <div><span class="field-label" id="gap-label">RIVAL BEHIND</span><b id="rival-gap">0.0 SEC</b>${fieldHudMarkup.gaps}
    </div>
    </div>
  ${controlsSetup ? '' : controlsHelpPanelMarkup()}
  <section id="arena-board" class="arena-board" aria-label="Scrapdome scoreboard" hidden><p class="arena-board-title"><span>SCRAPDOME</span><b id="arena-board-hunted"></b></p>
    <ol id="arena-board-rows"></ol>
    </section>
  <div class="route-hud">
    <div class="route-hud-top"><span class="field-label">CIRCUIT / LIVE</span><b id="route-percent">0%</b>
    </div>
    <div class="route-section"><span id="route-section"></span><b id="route-lap">1 / 2</b>
    </div>
    <canvas id="route-map" width="400" height="280" role="img" aria-label="Circuit map with your heading, race actors and shortcut branches"></canvas>
    <div class="route-legend"><span><i class="player-dot"></i> YOU</span><span id="rival-legend"><i class="rival-dot"></i> RIVAL</span><span id="police-legend" hidden><i class="police-dot"></i> PATROL</span>
    </div>
    <div class="route-map-footer"><span id="arena-crush" class="arena-crush" role="status" hidden>CRUSHED 0 / 6</span><span id="shortcut-legend" class="shortcut-legend" hidden>SHORTCUTS <i class="shortcut-a"></i>A <span id="shortcut-b-legend"><i class="shortcut-b"></i>B</span></span><b id="route-remaining"></b>
    </div>
    </div>
    <div class="race-health"><span class="field-label">CHASSIS INTEGRITY</span><span id="lives-display"></span><b id="damage-label">0 / 5 CRASHES</b><span id="radar-label">RADAR CLEAR</span>
    <div id="radar-meter" class="radar-meter"><i id="radar-fill"></i>
    </div>
    </div>
  <div class="speedometer">
    <section id="jump-height-panel" class="jump-height" aria-label="Jump height above the ground" hidden><span id="jump-height-label" class="field-label">HEIGHT ABOVE GROUND</span>
    <div class="jump-height-number"><b id="jump-height-value">0.0</b><span>m</span>
    </div><span id="jump-height-peak" class="jump-height-peak">PEAK 0.0 m</span><span id="jump-distance" class="jump-distance">DISTANCE 0.0 m · 0.0 s</span>
    </section>
    <div class="speed-top">
    <div class="gear"><span class="field-label">GEAR</span><b id="gear-value">1</b>
    </div>
    <div class="speed"><b id="speed-value">000</b><span>km/h</span>
    </div>${fieldHudMarkup.tow}
    </div>
    <div class="rpm-track"><i id="rpm-fill"></i>
    </div>
    <div class="rpm-labels"><span>0</span><span>RPM × 1000</span><span id="rpm-value">8</span>
    </div>
    <div class="boost-readout"><span class="field-label">NITRO</span>
    <div class="boost-track"><i id="boost-fill"></i>
    </div>${controlsSetup ? '' : `<kbd>${keyboardControlName('car', 'boost').toUpperCase()}</kbd>`}
    </div>
    <div id="pit-readout" class="grip-readout" role="status" hidden></div>
    <div id="grip-readout" class="grip-readout" role="status" aria-label="Tyres and road surface" hidden><b id="tyre-icon" aria-hidden="true"></b><span id="tyre-name"></span><span id="surface-hint"></span></div>
    <div class="speed-footer"><span id="camera-label">CHASE CAM</span>${controlsSetup ? '' : `<span><kbd>${keyboardControlName('car', 'pause', 'Escape').slice(0, 3).toUpperCase()}</kbd> PAUSE · <kbd>${keyboardControlName('car', 'help', 'KeyH')}</kbd> HELP</span>`}
    </div>
    </div>
    <div id="style-score-panel" class="style-score"><b id="style-score">0000</b><span class="field-label">STYLE POINTS</span><span id="combo-label"></span>
    </div>
    <section id="drift-panel" class="drift-panel" aria-label="Drift trial score" hidden>
    <div class="drift-score-row">
    <div><span>BANKED <small id="drift-target-label"></small></span><b id="drift-banked">0</b>
    </div>
    <div><span>LIVE CHAIN</span><b id="drift-chain">+0 <small id="drift-multiplier">×1.00</small></b>
    </div>
    </div>
    <div class="drift-target-track"><i id="drift-target-fill"></i>
    </div><p id="drift-notice" aria-live="polite">Straighten to bank your chain.</p>
    </section>
  <section id="checkpoint-panel" class="drift-panel checkpoint-panel" aria-label="Checkpoint rush progress" hidden>
    <div class="drift-score-row">
    <div><span>GATES PASSED</span><b id="checkpoint-passed">0 / 12</b>
    </div>
    <div><span>TIME LEFT</span><b id="checkpoint-time">00:00.00</b>
    </div>
    </div>
    <div class="drift-target-track"><i id="checkpoint-target-fill"></i>
    </div><p id="checkpoint-next">NEXT GATE 1 / 12</p><p id="checkpoint-notice" aria-live="polite">Each gate adds time.</p>
    </section>
  ${fieldHudMarkup.board}
  <div id="countdown" class="countdown" hidden><span id="countdown-word">GET READY</span>${fieldHudMarkup.lights}<b id="countdown-number">3</b><p id="countdown-help">HOLD W OR ↑ TO ACCELERATE</p>
    </div>
    <div id="race-callout" class="race-callout" aria-live="polite" hidden><span id="callout-kicker"></span><b id="callout-text"></b>
    </div>
    <div id="crash-flash" class="crash-flash" hidden>
    </div>
    </section>`;
}
export function speedGearPresentation(s) {
  // The number shows the gear the player hears (the automatic kick-down, GEARBOX-KICKDOWN-PULL), as the rev counter does.
  const gear=heardGear(s);
  return [String(speedKph(s.speedMph)).padStart(3,'0'), gear===-1?'R':gear+1];
}
export function presentJumpHeight(readout, s, app, ui, text) {
  const jumpHeight=readout.update(s,app.duel.course);
  ui['jump-height-panel'].hidden=jumpHeight.phase==='hidden'||!!s.bowlNight||app.duel.course?.def?.bowl===true||s.arena?.mode==='world-job';
  ui['jump-height-panel'].dataset.phase=jumpHeight.phase;
  text('jump-height-label',jumpHeight.phase==='landed'?'JUMP PEAK':'HEIGHT ABOVE GROUND');
  text('jump-height-value',(jumpHeight.phase==='landed'?jumpHeight.peakMeters:jumpHeight.heightMeters).toFixed(1));
  text('jump-height-peak',jumpHeight.phase==='landed'?'LANDED':`PEAK ${jumpHeight.peakMeters.toFixed(1)} m`);
  text('jump-distance',`DISTANCE ${(jumpHeight.distanceMeters||0).toFixed(1)} m · ${(jumpHeight.durationSeconds||0).toFixed(1)} s`);
}
// EVERBURN-PLAY-FIXES, third round: in a world job the crash message (and its kicker) shows only while the car is wrecked and
// recovering or the crash is the catastrophic one. A plain collision shows nothing there and does not pause or cut the caption.
const walkingFromWash = state => state.onFoot && state.arena?.worldJob?.night2?.washCarUnavailable === true;
const jobCrashShown = s => !walkingFromWash(s) && (s.crashFlash > 0 || s.impactTimer > 0) &&
  (s.combatWrecking === true || s.catastrophic === true);
export function worldKnockoutFade(state) {
  const world = state.arena?.worldJob, job = world?.job;
  const raid = world?.open?.parts.home?.raid;
  if (raid?.knockout !== undefined) return Math.min(1, raid.knockout / FOOT_FIGHT_RULE.down.seconds);
  return isCarriedFootFighter(job?.steps[job.stepIndex])
    ? Math.min(1, (job.stepState.elapsed ?? 0) / FOOT_FIGHT_RULE.down.seconds) : null;
}

export function worldReturnNotice(state) {
  if (state.arena?.mode !== 'world-job') return '';
  const world = state.arena.worldJob, job = world?.job;
  if (world?.open?.parts.home?.raid?.knockout !== undefined) return 'You are knocked out.';
  if (worldKnockoutFade(state) !== null) return FOOT_FIGHT_RULE.down.notice;
  if (walkingFromWash(state)) return '';
  if (state.onFoot && state.fighter?.knockedDown) {
    const defence = world?.defenceKnockout;
    if (defence?.fighter === state.fighter && defence.respawns === state.fighter.respawns)
      return 'You are knocked out.';
    return job?.stepState?.brandKnockdown && job.stepState.returnNotice
      ? job.stepState.returnNotice.text : 'Down. Getting up by your car.';
  }
  if (state.combatWrecking) return 'Wrecked. Open ground in ' + Math.ceil(state.combatWreckTimer) + ' s.';
  return job?.stepState?.returnNotice?.text ?? '';
}
// How a story line reaches the caption queue: shown on the stage clock, and held while a crash or a return notice is up.
export function addStoryCaption(captions, line, urgent, state, fixedTime, controlText, caption) {
  captions.add(controlText ?? line, urgent, state.stageTimeSec, fixedTime, jobCrashShown(state) || !!worldReturnNotice(state), line,
    caption ?? undefined);
}
export function createHudScreen({app, ui, text, time, clamp, credits, routeMap}) {
  const positionPanel=ui['race-position'].closest?.('.race-position');
  const clockPanel=ui['race-time'].closest?.('.race-clock');
  const mapHeading=ui['route-section'].closest?.('.route-hud')?.querySelector('.route-hud-top .field-label');
  let lastWorldJob=false, lastJobHeading='CIRCUIT / LIVE';
  const captions = createCaptionQueue();
  let captionJob = null;
  app.duel.onStoryCaption = (line, urgent, state, fixedTime, controlText, caption) => {
    const job = state.arena?.mode === 'world-job' ? state.arena.worldJob : null;
    if (!job) return;
    if (job !== captionJob) { captions.clear(state.stageTimeSec); captionJob = job; }
    addStoryCaption(captions, line, urgent, state, fixedTime, controlText, caption);
  };
  function updateHud(s) {
    const worldJob=s.arena?.mode==='world-job';
    if (clockPanel) clockPanel.hidden=worldJob;
    const jobRoad=worldJob ? worldJobMapRoad(s) : null;
    if (!worldJob || s.arena.worldJob.job?.done || !['countdown', 'racing'].includes(s.status)) { captions.clear(s.stageTimeSec); captionJob = null; }
    const returnNotice = worldReturnNotice(s);
    const knockoutFade = worldKnockoutFade(s);
    ui.stage.classList.toggle('foot-knockout', knockoutFade !== null);
    if (knockoutFade !== null) ui.stage.style.setProperty('--foot-knockout-fade', String(knockoutFade));
    const machineOwnsUse = worldJob && s.arena.worldJob.open?.parts.home?.machineOwnsUse;
    const rocketsRefilled = worldJob && s.arena.worldJob.open?.parts.home?.on &&
      s.calloutTimer > 0 && s.callout === HOME_ROCKET_REFILL_WORDS;
    const queuedCaption = worldJob ? captions.advance(s.stageTimeSec,
      jobCrashShown(s) || !!returnNotice || machineOwnsUse || rocketsRefilled) : '';
    const captionOptions = queuedCaption.includes('[[control:') && app.duel.featureFlags?.enabled?.('controls-setup') ? promptControlOptions(app) : {};
    const storyCaption = rocketsRefilled ? HOME_ROCKET_REFILL_WORDS : machineOwnsUse ? '' : renderControlText(queuedCaption, captionOptions, s.onFoot);
    if(worldJob!==lastWorldJob) {
      if(positionPanel && positionPanel.hidden!==worldJob) positionPanel.hidden=worldJob;
      lastWorldJob=worldJob;
    }
    if(worldJob || lastJobHeading!=='CIRCUIT / LIVE') {
      const heading=worldJob ? worldJobHeading({modeLabel: s.arena.worldJob.definition?.name ?? 'WORLD JOB'}) : 'CIRCUIT / LIVE';
      if(heading!==lastJobHeading) { if(mapHeading) mapHeading.textContent=heading; lastJobHeading=heading; }
    }
    // Controls are shown only on request (the H key), never by themselves.
    const controlsSetup = app.duel.featureFlags?.enabled?.('controls-setup') === true;
    const helpShown = app.helpVisible === true && (controlsSetup || !s.paused) &&
      (['racing', 'countdown', 'exploring'].includes(s.status) || controlsSetup && s.status === 'heli');
    const helpOptions = helpShown && controlsSetup ? controlsHelpOptions(app) : undefined;
    ui['controls-help'].hidden = !helpShown;
    if (helpShown) {
      const markup = controlsHelpMarkup(app.duel, helpOptions);
      if (ui['controls-help-rows'].dataset.markup !== markup) {
        ui['controls-help-rows'].innerHTML = markup;
        ui['controls-help-rows'].dataset.markup = markup;
      }
    }
    const transition = helpOptions ? (helpBindingName(s.onFoot ? 'foot' : 'car',
      [s.onFoot ? 'enter-car' : 'interact'], helpOptions) || null) : undefined;
    const footHint = helpShown && s.status !== 'heli' && !(controlsSetup && drivingFireTruck(s))
      ? onFootHint(app.duel, transition, controlsSetup) : null;
    ui['onfoot-hint'].hidden = footHint === null;
    text('onfoot-hint', footHint ?? '');
    text('race-time',time(s.stageTimeSec));
    text('penalty-time',s.racePenaltySec?`+${Math.round(s.racePenaltySec)} SEC PENALTIES`:'');
    const lapsTotal=s.lapsTotal||app.duel.stageDef.laps||2;
    text('lap-number',s.field&&s.field.finalLap?`FINAL LAP ${s.lapsTotal} / ${s.lapsTotal}`:`LAP ${s.currentLap||s.lap||1} / ${lapsTotal}`);
    text('lap-time',time(s.lapTimeSec||0));
    const section=app.duel.course?.sectionAt?.(s.s)?.name||'COMPLETE BOTH LAPS';
    ui['stage-objective'].style.color='';
    text('stage-objective',s.field?`GRAND PRIX · ${s.lapsTotal} ${s.lapsTotal===1?'LAP':'LAPS'} · ${s.field.size} CARS · ${section}`:s.objective?.kind==='checkpointRush'?`GATES ${s.checkpointRush?.passed||0} / ${s.checkpointRush?.total||12} · EACH GATE +${s.checkpointRush?.extensionSec||0} SEC`:s.objective?.kind==='driftTrial'?`BANK ${credits(s.objective.targetScore)} POINTS · FINISH BOTH LAPS`:s.objective?.kind==='stuntTrial'?`LANDINGS ${s.jumps||0} / ${s.objective.targetJumps} · CRUSHES ${s.crushCount||0} / ${s.objective.targetCrushes} · ${time(Math.max(0,s.timeLimitSec-s.stageTimeSec-(s.racePenaltySec||0)))} LEFT`:`${section}${s.timeLimitSec?` · ESCAPE IN ${time(Math.max(0,s.timeLimitSec-s.stageTimeSec-(s.racePenaltySec||0)))}`:s.mode==='timetrial'&&s.parTimeSec?` · TARGET ${time(s.parTimeSec)}`:''}`);
    const [speedValue,gearValue]=speedGearPresentation(s);
    text('speed-value',speedValue);
    text('gear-value',gearValue);
    text('rpm-value',(clamp(s.revs)*8).toFixed(1));
    ui['rpm-fill'].style.transform=`scaleX(${clamp(s.revs)})`;
    ui['rpm-fill'].classList.toggle('redline',s.revs>DRIVE.redlineWarnFrac);
    ui['boost-fill'].style.transform=`scaleX(${clamp(s.boost??1)})`;
    ui.stage.classList.toggle('is-boosting',!!s.boosting);
    text('camera-label',`${(app.cameraMode||'chase').toUpperCase()} CAM`);
    // Tyre icon on a snow or ice circuit; the surface name when grip drops below 0.8.
    const pit=pitView(app.duel);ui['pit-readout'].hidden=!pit;text('pit-readout',pit?.text??'');
    const grip=gripReadout(app.duel);ui['grip-readout'].hidden=!grip.tyre&&!grip.hint;
    text('tyre-icon',grip.tyre?(grip.tyre.icon==='snowflake'?'❄':'☀'):'');text('tyre-name',grip.tyre?.name.toUpperCase()??'');text('surface-hint',grip.hint);
    ui['grip-readout'].classList.toggle('slippery',!!grip.hint);
    text('style-score',String(s.score||0).padStart(4,'0'));
    text('combo-label',s.combo>1?`×${s.combo} COMBO`:'');
    const drift=s.objective?.kind==='driftTrial',rush=s.objective?.kind==='checkpointRush';
    ui['drift-panel'].hidden=!drift;
    ui['checkpoint-panel'].hidden=!rush;
    ui['style-score-panel'].hidden=worldJob||drift||rush;
    if(rush){
      const gates=s.checkpointRush,notice=app.checkpointNotice,left=Math.max(0,s.timeLimitSec-s.stageTimeSec-(s.racePenaltySec||0));
      text('checkpoint-passed',`${gates.passed} / ${gates.total}`);
      text('checkpoint-time',time(left));
      ui['checkpoint-panel'].classList.toggle('time-low',left<10);
      ui['checkpoint-target-fill'].style.transform=`scaleX(${clamp(gates.passed/gates.total)})`;
      const physicalGates=app.duel.course.features.rushGates,next=physicalGates[gates.nextGate%physicalGates.length],distance=next?Math.max(0,Math.floor(gates.nextGate/physicalGates.length)*app.duel.course.length+next.s-s.s):0;
      text('checkpoint-next',gates.nextGate>=gates.total?'FINISH BOTH LAPS':`NEXT GATE ${gates.nextGate+1} / ${gates.total} · ${Math.ceil(distance)} M`);
      text('checkpoint-notice',notice&&notice.expiresAt>s.stageTimeSec?notice.type==='passed'?`Gate ${notice.index+1} passed · +${notice.extensionSec} seconds`:`Gate ${notice.index+1} missed · no time gained`:gates.missed?`${gates.missed} missed. Complete the run or try again.`:gates.nextGate>=gates.total?'All gates passed. Bring it home.':`Pass through the next lit gate for +${gates.extensionSec} seconds.`);
    }
    if(drift){
      const banked=Math.round(s.drift?.bankedScore||0),chain=Math.round(s.drift?.chainScore||0),target=s.objective.targetScore,notice=app.driftNotice;
      text('drift-banked',credits(banked));
      text('drift-target-label',`/ ${credits(target)}`);
      ui['drift-chain'].firstChild.textContent=`+${credits(chain)} `;
      text('drift-multiplier',`×${(s.drift?.multiplier||1).toFixed(2)}`);
      ui['drift-target-fill'].style.transform=`scaleX(${clamp(banked/target)})`;
      ui['drift-panel'].classList.toggle('target-met',banked>=target);
      const reason={hit:'collision',reset:'reset',offroad:'off-road',uncontrolled:'spin',reverse:'wrong way',airborne:'airborne',inactive:'run stopped',invalid:'recovery',unfinished:'run ended'};
      text('drift-notice',notice&&notice.expiresAt>s.stageTimeSec?notice.type==='banked'?`Banked +${credits(notice.points)}`:`Chain lost · ${reason[notice.reason]||'recovery'}`:banked>=target?'Target met. Finish both laps.':chain?'Straighten to bank. Avoid impacts and dirt.':`Slide above ${formatSpeed(45)} to build a chain.`);
    }
    const length=app.duel.course?.raceLength||app.duel.course?.length||1,progress=clamp(s.s/length);
    text('route-percent',`${Math.floor(progress*100)}%`);
    text('route-remaining',`${(Math.max(0,length-s.s)/1000).toFixed(1)} KM TO GO`);
    ui['progress-fill'].style.transform=`scaleX(${progress})`;
    const opponents=(s.opponents|| (s.rival?[s.rival]:[])).filter(opponent=>!opponent.decoy);
    if(opponents.length>1){
      const settled=s.status==='stage_result'||s.status==='complete';
      const ahead=opponents.filter(opponent=>opponent.finished||opponent.s>s.s);
      const position=settled&&Number.isFinite(s.results?.position)?s.results.position:1+ahead.length;
      const nearest=ahead.length?ahead.reduce((best,opponent)=>opponent.s<best.s?opponent:best):opponents.reduce((best,opponent)=>opponent.s>best.s?opponent:best);
      const gap=Math.abs(nearest.s-s.s);
      text('race-position',String(position).padStart(2,'0'));
      const objectiveDeadline=!!s.objective||app.duel.stageDef?.kind==='chase';
      text('gap-label',settled?'FINISH POSITION':objectiveDeadline?(s.objective?.kind==='checkpointRush'?'CHECKPOINT CLOCK':s.objective?.kind==='driftTrial'?'DRIFT DEADLINE':s.objective?'STUNT DEADLINE':'ESCAPE THE PURSUIT'):ahead.length?'NEXT OPPONENT':'FIELD BEHIND');
      text('rival-gap',settled?`${position} / ${opponents.length+1}`:objectiveDeadline?time(Math.max(0,s.timeLimitSec-s.stageTimeSec-(s.racePenaltySec||0))):nearest.finished?'OPPONENT FINISHED':`${(gap/(Math.max(45,s.speedMph,nearest.speedMph||0)*DRIVE.mphToWorld)).toFixed(1)} SEC`);
      if(ui['rival-legend'].lastChild)ui['rival-legend'].lastChild.textContent=' RIVALS';
    }else if(s.rival){
      const gap=s.rival.s-s.s, settled=s.status==='stage_result'||s.status==='complete';
      const behind=settled?s.results?.beatRival===false:s.rival.finished||gap>0;
      text('race-position',behind?'02':'01');
      text('gap-label',settled?'FINISH POSITION':s.rival.finished?'RIVAL FINISHED':behind?'RIVAL AHEAD':'RIVAL BEHIND');
      text('rival-gap',settled?(behind?'SECOND PLACE':'FIRST PLACE'):s.rival.finished?'KEEP PUSHING':`${(Math.abs(gap)/(Math.max(45,s.speedMph,s.rival.speedMph||0)*DRIVE.mphToWorld)).toFixed(1)} SEC`);
    }else{
      text('race-position',rush?'CP':s.objective?.kind==='driftTrial'?'DR':s.objective?'ST':s.timeLimitSec?'GO':'TT');
      text('gap-label',rush?'CHECKPOINT CLOCK':s.objective?.kind==='driftTrial'?'DRIFT DEADLINE':s.objective?'STUNT DEADLINE':s.timeLimitSec?'ESCAPE THE PURSUIT':app.ghostRecord?(app.ghostEnabled?'BEST GHOST':'BEST GHOST OFF'):'RACE THE CLOCK');
      text('rival-gap',s.objective?time(Math.max(0,s.timeLimitSec-s.stageTimeSec-(s.racePenaltySec||0))):s.timeLimitSec?'BEAT THE DEADLINE':app.ghostRecord?time(app.ghostRecord.timeSec):'RECORD YOUR GHOST');
    }
    if(opponents.length<=1&&ui['rival-legend'].lastChild)ui['rival-legend'].lastChild.textContent=' RIVAL';
    if(opponents.length)text('position-total',`/${String(opponents.length+1).padStart(2,'0')}`);
    ui['position-total'].hidden=!s.rival;
    const hideRival=!s.rival || !!jobRoad;
    if(ui['rival-legend'].hidden!==hideRival) ui['rival-legend'].hidden=hideRival;
    presentField(ui,text,s);
    const hits=s.combat?s.majorCrashes||0:Math.max(0,LIVES.start-s.lives),limit=s.combat?DRIVE.majorCrashLimit:LIVES.start,persistent=!!app.duel.stageDef.persistentVehicle;
    const armored=s.mode==='wasteland'&&!!s.combat&&wastelandRulesActive(s)&&Number.isFinite(s.armor)&&Number.isFinite(s.maxArmor);
    ui['lives-display'].hidden=persistent||armored||!!s.field;
    const hitKey=`${s.combat?'combat':'race'}:${hits}`;
    if(ui['lives-display'].dataset.value!==hitKey){
      ui['lives-display'].dataset.value=hitKey;
      ui['lives-display'].innerHTML=Array.from({length:limit},(_,i)=>`<i class="${i<limit-hits?'healthy':''}"></i>`).join('');
      ui['lives-display'].setAttribute('aria-label',s.combat?`${hits} of ${limit} major hits; automatic recovery`:`${hits} of ${limit} crashes`);
    }
    text('damage-label',armored?`ARMOR ${Math.round(s.armor)} / ${Math.round(s.maxArmor)}${s.combatWrecking?' · RECOVERING':''}`:s.combat?`${hits} MAJOR HITS · AUTO RECOVERY`:persistent?`IMPACTS ADD +${app.duel.stageDef.chaseCrashPenaltySec||8} SEC`:`${hits} / ${limit} CRASHES`);
    if(s.field)text('damage-label','CLOSED ROAD · NO TRAFFIC, POLICE OR RADAR');
    ui['damage-label'].classList.toggle('critical',armored?s.armor<=s.maxArmor*.25:!s.combat&&!persistent&&hits>=limit-1);
    const objectiveTrial=!!s.objective||!!s.field;
    ui['radar-label'].hidden=objectiveTrial;
    ui['radar-meter'].hidden=objectiveTrial;
    const p=s.police;
    text('radar-label',p.pursuit?.active?'PURSUIT / OUTRUN THE PATROL':p.beep>.2?'RADAR / SPEED TRAP AHEAD':'RADAR CLEAR');
    ui['radar-label'].classList.toggle('warning',p.beep>.2||!!p.pursuit?.active);
    ui['radar-fill'].style.transform=`scaleX(${p.pursuit?.active?1:clamp(p.beep)})`;
    if(s.status==='countdown'&&!s.field){
      ui['countdown-help'].hidden = s.onFoot === true;
      text('countdown-number',Math.max(1,Math.ceil(s.countdown)));
      text('countdown-word',s.countdown>1?'GET READY':'MAKE IT COUNT');
    }
    const crashFlashing=!walkingFromWash(s)&&(s.crashFlash>0||s.impactTimer>0);
    // In a world job only a wreck (the car recovering) or the catastrophic crash takes the caption's place; a bump shows nothing here.
    const crash=worldJob?jobCrashShown(s):crashFlashing;
    ui['crash-flash'].hidden=!crashFlashing;
    const dirtCourse=!!app.duel.stageDef.offroad||!!app.duel.stageDef.arena;
    const trafficWreckCrash=crash&&s.combat&&s.calloutTimer>0&&s.callout?.startsWith('TRAFFIC WRECKED / IMPACT');
    // DEEP-RAMP-2: the concrete ramp has its own calm guidance, not a loose-surface warning.
    const boatRamp=!!app.duel.course.deepRamp&&!!app.duel.course.surfaceAt(s.s,s.lateral).deepRamp;
    const storyWords = app.duel.storyCalloutWords;
    const liveCallout = storyWords?.keyboard === s.callout
      ? renderControlText(storyWords.authored, controlsSetup ? promptControlOptions(app) : {}, s.onFoot) : s.callout;
    const callout=crash?(s.combatWrecking?'WRECKED / RECOVERING':s.catastrophic?'CATASTROPHIC IMPACT':trafficWreckCrash?s.callout:s.lastCrashReason==='engine_blew'?'ENGINE BLOWN':s.lastCrashReason==='rock'?'ROCK IMPACT':'COLLISION'):worldJob?storyCaption:s.calloutTimer>0?liveCallout:boatRamp?'BOAT RAMP':s.boundaryWarning?'RETURN TO THE ROUTE':s.preparedGravel&&!s.arena?'GRAVEL TRACK':s.offRoad?'LOOSE SURFACE':s.drifting?'DRIFT':'';
    ui['race-callout'].hidden=!callout||(!!s.paused && !(worldJob && app.worldMapOpen));
    text('callout-kicker',worldJob&&!crash?'':s.combatWrecking?'ARMOR GONE. RECOVERY IN PROGRESS.':s.catastrophic?'FIVE HITS. END OF THE ROAD.':crash?persistent?'THE CAR SURVIVES. THE CLOCK KEEPS RUNNING.':s.combat?'ARMOR HIT. AUTO RECOVERY.':hits===limit-1?'CHASSIS CRITICAL. NEXT CRASH ENDS RACE.':'SHAKE IT OFF. KEEP DRIVING.':boatRamp?'SLOW ROLL. STEER TO THE WATER. BRAKE TO BACK UP.':s.boundaryWarning?'COURSE BOUNDARY · RESET AHEAD':s.preparedGravel?'KEEP YOUR LINE':s.offRoad?dirtCourse?'CONTROL THE SLIDE':'FIND THE TARMAC':s.boosting?'FULL SEND':'MAKE EVERY MOVE COUNT');
    if (returnNotice) {
      ui['race-callout'].hidden = !!s.paused;
      text('callout-kicker','');
    }
    text('callout-text',returnNotice || callout);
    ui['race-callout'].classList.toggle('crash-callout',crash);
    // DAY-4-RIDERS-CALL-PLATE: a caption added with `plate: true` stands on a dark plate.
    ui['race-callout'].classList.toggle('rider-call',worldJob&&!crash&&!returnNotice&&!!queuedCaption&&captions.plated());
    ui.stage.classList.toggle('is-arena',!!app.duel.stageDef.arena);
    // A world job moves the spoken-line subtitle below the story caption, off the rear-view mirror (src/combat-hud.css).
    ui.stage.classList.toggle('is-world-job',worldJob);
    // A town work truck has no nitro, no armor line and none of the car's four weapon buttons (NIGHT-2-AND-TRUCK-POLISH).
    ui.stage.classList.toggle('is-work-truck',worldJob&&!!s.arena.worldJob?.vehicle);
    ui['arena-crush'].hidden=!app.duel.stageDef.arena||!!s.arena;
    const crushed=Math.max(0,Math.floor(s.crushCount||0));
    text('arena-crush',app.duel.stageDef.practice?`CRUSHED ${crushed}`:`CRUSHED ${Math.min(6,crushed)} / 6`);
    text('route-section',section);
    text('route-lap',`${s.currentLap||s.lap||1} / ${lapsTotal}`);
    ui['police-legend'].hidden=!s.police?.pursuit?.active;
    ui['shortcut-legend'].hidden=!app.duel.course?.features.shortcuts.length;
    ui['shortcut-b-legend'].hidden=(app.duel.course?.features.shortcuts.length||0)<2;
    if (!s.bowlNight) routeMap.update(app.duel.course,s);
    const practice=!!app.duel.stageDef.practice;
    ui.stage.classList.toggle('is-practice',practice);
    // A driving lesson is a private Time Trial: its ghost banner, lap and style readouts do not apply.
    ui.stage.classList.toggle('is-lesson',!!app.duel.drivingLesson);
    text('race-time-label',practice?'NO TIMER · NO REWARDS':'RACE TIME');
    if(practice){
      text('race-time','FREE PRACTICE');
      text('penalty-time','');
      text('lap-number','NO LAP TARGET');
      text('lap-time','');
      text('stage-label',`${app.player.name.toUpperCase()} · FREE PRACTICE`);
      ui['stage-objective'].style.color='';
      text('stage-objective','EXPLORE THE RAMPS · NO TIMER, RIVAL OR FINISH LINE');
      text('route-percent','FREE');
      text('route-remaining','EXPLORE AT YOUR OWN PACE');
      text('route-lap','PLAYGROUND');
      ui['progress-fill'].style.transform='scaleX(0)';
      text('race-position','∞');
      text('gap-label','FREE PRACTICE');
      text('rival-gap','NO RECORDS OR REWARDS');
      ui['style-score-panel'].hidden=true;
      ui['lives-display'].hidden=true;
      ui['radar-label'].hidden=true;
      ui['radar-meter'].hidden=true;
      text('damage-label','PRACTICE · RECOVER AND KEEP DRIVING');
      if(crash)text('callout-kicker','RECOVER AND TRY AGAIN · NO RACE PENALTY');
      if(s.status==='countdown')text('countdown-word','EXPLORE THE PLAYGROUND');
    }
    const arena=arenaHud(s);
    ui['arena-board'].hidden=!arena||!!arena.worldJob;
    ui.stage.classList.toggle('is-scrapdome',!!arena&&!arena.worldJob);
    if(arena){
    // Scrapdome events replace laps, route progress and race position.
      text('race-time-label',arena.timeLabel);
      text('race-time',arena.ambush && arena.remainingSec === 0 ? `${arena.fortHealth} / 300` : arena.fuel && arena.phase==='sudden-death' ? 'NEXT DELIVERY' : time(arena.remainingSec));
      text('penalty-time','');
      text('lap-number',arena.modeLabel);
      text('lap-time',worldJob ? '' : arena.scoreText);
      // NIGHT-1-FIX-7 and NIGHT-2-FIX-7: the story nights show their name only, never the job's internal step count.
      // DAY-4-LIGHT-AND-STEP: so does every other world job and story day.
      text('stage-label',arena.worldJob ? worldJobHeading(arena) : `${app.player.name.toUpperCase()} · ${(s.cpuDifficulty||'medium').toUpperCase()} · SCRAPDOME`);
      text('stage-objective',arena.worldJob ? '' : arena.ambush ? arena.enemyText : arena.convoy ? arena.scoreText : s.arena.mode === 'warlord' ?
        'FIRST TO THREE WRECKS' : arena.bounty ? 'HUNT THE BEACON · SURVIVE WITH THE BOUNTY' :
          arena.fuel ? `BRING FUEL TO YOUR ${arena.fuelColorName ?? 'MATCHING'} DEPOT` : 'WRECK THEM MORE THAN THEY WRECK YOU');
      // The objective line takes the colour of the player's own depot.
      ui['stage-objective'].style.color=arena.fuel&&arena.fuelColor?arena.fuelColor:'';
      text('route-percent','');
      text('route-remaining',worldJob ? '' : arena.scoreText);
      text('route-lap',worldJob ? '' : 'ARENA');
      text('route-section',worldJob ? (s.arena.worldJob.open?.parts?.home?.on && s.arena.worldJob.open.parts.home.timberRun?.atSawpit ? 'THE SAWPIT' : s.arena.worldJob.definition?.road ? `${s.arena.worldJob.definition.road.toUpperCase()} ROAD` : 'THE SCABLANDS') : 'THE SCRAPDOME');
      if(worldJob)text('stage-name',s.arena.worldJob.open?.parts?.home?.on && s.arena.worldJob.open.parts.home.timberRun?.atSawpit ? 'The Sawpit' : app.duel.stageDef.name);
      ui['progress-fill'].style.transform=`scaleX(${arena.ambush ? arena.progress : clamp(1-arena.remainingSec/Math.max(1,s.arena.timeLimitSec))})`;
      text('race-position',String(arena.place).padStart(2,'0'));
      text('position-total',`/${String(arena.field).padStart(2,'0')}`);
      text('gap-label','PLACING');
      text('rival-gap',arena.leaderText);
      ui['radar-label'].hidden=true;
      ui['radar-meter'].hidden=true;
      text('arena-board-hunted',arena.huntedBy.length?`${arena.huntedBy.join(' + ')} HUNTING YOU`:'');
      const rows=arenaBoardMarkup(arena,escapeText);
      if(ui['arena-board-rows'].dataset.markup!==rows){
        ui['arena-board-rows'].dataset.markup=rows;
        ui['arena-board-rows'].innerHTML=rows;
      }
      if(arena.respawnSec){
        text('callout-text','WRECKED');
        text('callout-kicker',`BACK IN THE FIGHT IN ${arena.respawnSec}`);
      }
      if(s.status==='countdown')text('countdown-word',arena.worldJob ? 'THE SCABLANDS' : s.countdown>1?'SCRAPDOME':arena.bounty?'HUNT THE BEACON':arena.fuel?'BRING IT HOME':'WRECK THEM');
    }
    if(worldJob && ui['callout-kicker'].textContent==='KEEP YOUR LINE') text('callout-kicker','');
  }
  return updateHud;
}
