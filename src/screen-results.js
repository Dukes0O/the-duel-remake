import {controlsHelp, promptControlOptions, unassignedControlText} from './controls-help.js';
import {cupResultPanel} from './screen-trophies.js';
import {isSummitAttack} from './summit-attack.js';
import {raceDistanceLabel} from './lap-choice.js';
import {medalResultLines, earnedCarCards, medalProgressLine} from './earned-cars-ui.js';
import {medalRowFor} from './medals.js';
import {storyOn, storyResultMarkup} from './story/story-ui.js';
import {waterResultLine} from './story/water-ui.js';
import {emberResultLine} from './story/ember-ui.js';
import {wantedPosterScreen} from './screen-card-wall.js';
import {CARS, COURSE} from './config.js';
import {COURSE_PRICES, isCourseUnlocked} from './course-access.js';
import {formatSpeed} from './speed-format.js';
import {arenaPauseScreen, arenaResultsScreen, warlordIntroScreen} from './screen-arena.js';
import {fieldResultsTable, fieldResultsText} from './screen-field.js';
import {tunedLapLines} from './lab/tune-view.js'; // LAB-TUNE-VIEW
import {deepHints, DEEP_HINT_IDS} from './deep/deep-hints.js';

export const screenMetric = (label,value,accent=false) => `<div class="result-metric${accent?' accent':''}"><span class="field-label">${label}</span><b>${value}</b></div>`;
export const screenAction = (label,verb,primary=false,arrow='') => `<button class="${primary?'start-button':'secondary-button'}" data-action="${verb}"><span>${label}</span>${primary?arrow:''}</button>`;
export function notorietyResultPresentation(result) {
  return Number.isSafeInteger(result?.notorietyEarned) &&
    Number.isSafeInteger(result?.notorietyRank)
    ? {xp: result.notorietyEarned, rank: result.notorietyRank} : null;
}
export function createResultsScreen({app, profile, credits, escapeHTML, time, arrow, metric:metricView=screenMetric, action:actionView, heliMenuActions = null}) {
  let lastEventResult=null;
  const metric=metricView;
  const action=actionView||((label,verb,primary=false)=>screenAction(label,verb,primary,arrow));
  const distanceLine=result=>result.lapChoiceEnabled===true?`<p class="event-brief">${raceDistanceLabel(COURSE[result.stageIndex??app.duel.state.stageIndex],result.laps,app.duel.state.mode)}</p>`:'';
  const rewardMetric=result=>{
    const pay=Number.isSafeInteger(result.scrapEarned)
      ? metric('SCRAP EARNED',`+${credits(result.scrapEarned)}`,true)
      : metric(result.creditReward<0?'CREDITS LOST':'CREDITS EARNED',
        `${result.creditReward<0?'−':'+'}${credits(Math.abs(result.creditReward||0))}`,true);
    return result.lapChoiceEnabled===true ? `<div>${pay}${distanceLine(result)}</div>` : pay;
  };
function modalScreen(s) {
  // The Scablands' big map holds the game still without the pause screen (src/world/world-hud.js).
  if (s.paused && (app.worldMapOpen === true || app.controlsHelpOpen)) return '';
  if (s.status === 'arena_result' && s.arena?.result?.reason === 'people-harm-failed' &&
      app._switches?.()?.enabled?.('people-harm') === true) {
    const issue = s.arena.result.harmRestartIssue;
    return `<section class="mission-failed${issue ? ' mission-failed--settled' : ''}" role="dialog" aria-modal="true"
      aria-labelledby="mission-failed-title"><div class="mission-failed-content">
      <h2 id="mission-failed-title">You have failed your mission.</h2>
      <div class="result-actions">${action('Restart from the last save', 'world-job-retry', true)}
        ${issue ? action('Back to the yard', 'arena-yard') : ''}</div>
      ${issue ? '<p role="status">The last save is unavailable. Try again.</p>' : ''}
    </div></section>`;
  }
  const r = s.results || {};
  const scrapResult = Number.isSafeInteger(r.scrapEarned);
  let eyebrow='',title='',description='',metrics='',combatMetrics='',actions='',arenaExtra='',arenaClosing=[];
  const arenaScreen=s.arena&&(s.paused?arenaPauseScreen(s,{metric,action,time,escapeHTML,featureFlags:app._switches?.()}):s.status==='arena_result'?arenaResultsScreen(s,{metric,action,escapeHTML,
    promptOptions:app._switches?.()?.enabled?.('controls-setup') ? promptControlOptions(app) : {}}):s.status==='warlord_intro'?warlordIntroScreen(s,{metric,action,escapeHTML}):null);
  if (arenaScreen) ({eyebrow,title,description,metrics,actions,extra:arenaExtra,closing:arenaClosing=[]}=arenaScreen);
  else if (s.paused && s.status === 'heli') {
    // The helicopter (docs/HELICOPTER.md): no run to restart, only back to
    // flying or to the main menu (the fuel left is kept).
    eyebrow='KESTREL ONE';
    title='HOVER<br>ON HOLD.';
    description='The flight is paused. Pick up where you left off, or land at the main menu; your fuel is kept.';
    metrics=metric('OVER',COURSE[s.stageIndex].name);
    actions=action('BACK TO FLYING','resume',true);
    const heli = heliMenuActions?.();
    if (heli?.board) actions += action('DISPATCH BOARD', 'heli-dispatch-board');
    if (heli?.map) actions += action("PILOT'S MAP", 'heli-pilot-map');
    actions += action('MAIN MENU','menu');
  }
  else if (s.paused) {
    const practice=!!COURSE[s.stageIndex]?.practice;
    eyebrow=practice?'FREE PRACTICE':'TAKE A BREATH';
    title='ROAD<br>ON HOLD.';
    description=practice?'Explore at your own pace. Practice has no timer, records or rewards.':'The clock is paused. Pick up where you left off.';
    if (s.status === 'exploring' && app.profileSaved === false)
      description += ' Storage is unavailable; progress lasts for this session.';
    metrics=metric('EVENT',COURSE[s.stageIndex].name)+(practice?'':metric('TIME',time(s.stageTimeSec)));
    actions=action('BACK TO THE ROAD','resume',true)+action(practice?'RESTART PRACTICE':'RESTART RUN','restart')+action('MAIN MENU','menu');
  }
  else if (s.status==='ticket') { const t=s.police.ticket; eyebrow='HIGHWAY PATROL'; title='BUSTED.'; description=`${formatSpeed(t.speedMph)} in a ${formatSpeed(t.limitMph)} zone. The fine reduces only this race's earnings when you finish. Your saved credits are untouched. Quitting forfeits the race earnings, not your saved balance.${app.profileSaved===false?' Storage is unavailable; progress lasts for this session.':''}`; metrics=metric('TIME PENALTY',`+${t.penaltySec} SEC`,true)+metric('RACE FINE',`${credits(t.fine)} CR`,true)+metric('SAVED BALANCE',`${credits(profile().credits)} CR`); actions=action('GET BACK OUT THERE','ticket',true)+action('MAIN MENU','menu'); }
  else if(isSummitAttack(COURSE[s.stageIndex])&&['stage_result','complete'].includes(s.status)) {
    if(s.status==='stage_result')lastEventResult={state:s,stageIndex:s.stageIndex,runId:app.runId,result:r};
    const result=s.status==='stage_result'?r:lastEventResult?.state===s&&lastEventResult.stageIndex===s.stageIndex&&lastEventResult.runId===app.runId?lastEventResult.result:r;
    const completed=result.completed===true;
    const medal=completed&&['gold','silver','bronze'].includes(result.medal)?result.medal:null;
    const targets=COURSE[s.stageIndex].attackTimes;
    eyebrow='SUMMIT TIME ATTACK';title=completed?'FINISHED.':'RUN<br>INCOMPLETE.';
    description=completed?(medal?`${medal.toUpperCase()} medal earned. Your valid time is recorded.`:'Your valid time is recorded. Finish within the bronze target to earn a medal.'):'This run did not finish. Try the climb again.';
    if(app.profileSaved===false)description+=' Storage is unavailable; progress lasts for this session.';
    metrics=metric('RACE TIME',time(result.timeSec??result.stageTimeSec??s.stageTimeSec),true);
    if(medal)metrics+=metric('MEDAL',medal.toUpperCase(),true);
    if(targets)metrics+=metric('GOLD',time(targets.gold))+metric('SILVER',time(targets.silver))+metric('BRONZE',time(targets.bronze));
    actions=action('RUN IT AGAIN','restart',true)+action('MAIN MENU','menu');
  }
  else if (s.status==='stage_result' && r.grandPrix) {
    // A Grand Prix shows the whole finishing order (src/screen-field.js).
    const words=fieldResultsText(r,time);
    eyebrow=`GRAND PRIX / ${escapeHTML(String(r.stageName).toUpperCase())}`;title=words.title;description=words.description;
    metrics=metric('FINISH',`${r.position} / ${r.fieldSize}`,true)+metric('RACE TIME',time(r.timeSec))+metric('BEST LAP',r.bestLapSec==null?'—':time(r.bestLapSec));
    if(app._switches?.().enabled('grand-prix-career')===true){
      if(Number.isSafeInteger(r.snowmen)&&r.snowmen>0)metrics+=metric('SNOWMEN',r.snowmen);
      metrics+=metric('POSITION PAY',`${credits(r.creditPositionReward||0)} CR`)+rewardMetric(r)+metric('BALANCE',`${credits(profile().credits)} CR`);
      if(app.profileSaved===false)description+=' Storage is unavailable; earnings last for this session.';
    }
    arenaExtra=fieldResultsTable(r,time)+cupResultPanel(r,{enabled:app.cupsAvailable?.()===true});
    actions=action('RACE AGAIN','restart',true)+action('MAIN MENU','menu');
  }
  else if (s.status==='stage_result') {
    lastEventResult={state:s,stageIndex:s.stageIndex,runId:app.runId,result:r};
    const stage=COURSE[s.stageIndex],drift=stage.kind==='drift',rush=stage.kind==='checkpoint',stunt=r.objective==='stuntTrial',kind=rush?'CHECKPOINT RUSH':drift?'DRIFT TRIAL':stunt?'STUNT TRIAL':stage.kind==='chase'?'PURSUIT':stage.arena?'ARENA':stage.kind==='rally'?'RALLY':'CIRCUIT';
    eyebrow=`${kind} / ${r.won?'VICTORY':r.completed?'COMPLETE':'DNF'}`;title=r.timeout?'TIME RAN<br>OUT.':r.objectiveMissed?(rush?'GATES<br>MISSED.':drift?'TARGET<br>MISSED.':'STUNTS NOT<br>DONE.'):r.won?'OWN THE<br>FINISH.':'SO CLOSE.';
    description=r.won?`${!scrapResult&&r.winStreak>=3?`${r.winStreak} wins in a row. Streak bonus earned.`:`${s.lapsTotal===1?'The lap is':s.lapsTotal+' laps are'} in the books.`}`:r.timeout?'The pursuit deadline passed. The car survives, but this run does not enter the leaderboard.':s.mode==='timetrial'?`You finished ${s.lapsTotal} laps but missed the target time.`:'Your rival took this one.';
    if(stunt)description=`${r.timeout?'The stunt deadline passed.':r.objectiveMissed?'Both laps finished, but the stunt targets were missed.':'Both laps and the stunt targets are complete.'} ${r.jumps||0} / ${r.targets?.jumps||s.objective?.targetJumps||4} landed jumps · ${r.crushCount||0} / ${r.targets?.crushes||s.objective?.targetCrushes||4} cars crushed.`;
    if(drift)description=`${r.timeout?'The deadline passed.':r.objectiveMissed?'Both laps finished, but the drift target was missed.':'Both laps and the drift target are complete.'} Banked ${credits(r.driftScore)} / ${credits(r.driftTarget||s.objective?.targetScore)} points. Best chain ${credits(r.driftBestChain)}. Time ${time(r.timeSec??r.stageTimeSec)}.${r.driftScoreImproved?' A new car score best.':''}${r.won?'':' Only successful trials set a car best.'}`;
    if(rush)description=`${r.timeout?'The checkpoint clock ran out.':r.objectiveMissed?'Both laps finished, but some gates were missed.':'Every gate cleared. Both laps complete.'} ${r.checkpointsPassed||0} / ${r.checkpointsRequired||s.checkpointRush?.total||12} gates passed. ${r.checkpointMisses||0} missed. Time ${time(r.timeSec??r.stageTimeSec)}.${r.won?'':' Only successful runs set a car best.'}`;
    if(r.opponentCount>1&&!s.objective&&!r.timeout&&!r.won&&s.mode!=='timetrial')description=`You finished ${r.position} of ${r.opponentCount+1}. Win by finishing ahead of every opponent.`;
    if (scrapResult) {
      if (r.personalBestStatus === 'baseline') description += ' First recorded time for this car and route.';
      else if (r.personalBestStatus === 'improved') description += ` Car best beaten by ${time(r.previousBest-r.best)}.`;
      else if (r.personalBestStatus === 'not-improved') description += ` Your matching car best is ${time(r.best)}.`;
      if (!r.won) description += ' Your earned scrap is banked when the event is completed.';
    } else {
      if(r.personalBestStatus==='baseline')description+=` First ${s.cpuDifficulty.toUpperCase()} / ${s.difficulty==='pro'?'Manual':'Auto'} time for this car and route. This sets the baseline; beat ${time(r.best)} next time for the car-best bonus.`;
      else if(r.personalBestStatus==='improved')description+=` Car best beaten by ${time(r.previousBest-r.best)}. The car-best bonus is included below.`;
      else if(r.personalBestStatus==='not-improved')description+=` Beat your matching car best of ${time(r.best)} to earn the car-best bonus.`;
      if(!r.won)description+=Object.hasOwn(r.creditBreakdown||{},'combat')?' Combat runs never debit saved credits.':s.mode==='duel'&&s.cpuDifficulty==='easy'?' Your saved credits are safe.':' The loss charge is half the CPU base reward, down to zero credits.';
    }
    metrics=(rush?metric('GATES PASSED',`${r.checkpointsPassed||0} / ${r.checkpointsRequired||12}`,true)+metric('RACE TIME',time(r.timeSec??r.stageTimeSec)):drift?metric('BANKED POINTS',credits(r.driftScore),true)+metric('TARGET',credits(r.driftTarget||s.objective?.targetScore)):metric('RACE TIME',time(r.timeSec??r.stageTimeSec),true)+metric('CAR BEST',r.best==null?'—':time(r.best)))+rewardMetric(r);
    if(r.snowmenEnabled===true && r.completed===true && Number.isSafeInteger(r.snowmen) && r.snowmen>0)metrics+=metric('SNOWMEN',r.snowmen);
    if(r.opponentCount>1)metrics+=metric('FINISH POSITION',`${r.position} / ${r.opponentCount+1}`);
    if(Number.isFinite(r.hitsLanded)){
      const damage=Number(r.damageDealt.toFixed(1)).toLocaleString();
      combatMetrics=`<section class="combat-results" aria-label="Combat results"><p class="field-label">COMBAT SCORECARD</p><div class="combat-result-metrics">`+
        metric('HITS LANDED',r.hitsLanded,true)+metric('WRECKS CAUSED',r.wrecksCaused)+
        metric('WRECKS TAKEN',r.wrecksTaken)+metric('KNOCKDOWNS',r.knockdowns)+
        metric('DAMAGE DEALT',damage)+metric('BEST COMBO',r.bestCombo)+
        metric('COMBAT STYLE',credits(r.combatStyleScore),true)+
        (notorietyResultPresentation(r)
          ? metric('NOTORIETY',`+${credits(r.notorietyEarned)} XP`,true)+
            metric('NOTORIETY RANK',r.notorietyRank)
          : '')+'</div></section>';
    }
    const atEnd=!!stage.kind||!COURSE[s.stageIndex+1]||!!COURSE[s.stageIndex+1].kind;
    actions=r.timeout?action('TRY AGAIN','restart',true)+action('MAIN MENU','menu'):action(atEnd?'FINISH THE RUN':'NEXT CIRCUIT','next',true)+action('RESTART RUN','restart')+action('MAIN MENU','menu');
    if(!r.timeout&&!atEnd&&!isCourseUnlocked(profile(),s.stageIndex+1)){description+=`${scrapResult ? ' Your earned scrap is safe.' : ' Completed race credits are safe.'} Unlock ${escapeHTML(COURSE[s.stageIndex+1].name)} for ${credits(COURSE_PRICES[COURSE[s.stageIndex+1].id])} CR in the course garage to continue.`;actions=action('UNLOCK NEXT COURSE','unlock-next',true)+action('RESTART RUN','restart')+action('MAIN MENU','menu');}
  }
  else if (s.status==='gameover') { eyebrow=s.catastrophic?'CATASTROPHIC DAMAGE':'END OF THE ROAD'; title=s.catastrophic?'TOTALLED.':'ONE MORE<br>RUN?'; const combatReward=Object.hasOwn(r.creditBreakdown||{},'combat');description=(s.catastrophic?'Five major crashes. The car is destroyed.':'Five crashes used every slot. This race is over.')+(combatReward||s.mode==='duel'&&s.cpuDifficulty==='easy'?' Saved credits are safe.':' The loss costs half the CPU base reward, down to zero credits.');metrics=metric('RACE TIME',time(s.stageTimeSec))+rewardMetric(r)+metric(Number.isSafeInteger(r.scrapEarned)?'SCRAP BALANCE':'BALANCE',Number.isSafeInteger(r.scrapEarned)?`${credits(r.scrapBalance||0)} SCRAP`:`${credits(profile().credits)} CR`);actions=action('RUN IT BACK','restart',true)+action('MAIN MENU','menu'); }
  else if (s.status==='complete') {
    const stage=COURSE[s.stageIndex];
    if(stage?.kind){
      // nextStage replaces the settlement payload with a generic run summary.
      // Retain the result that this UI just showed, tied to the actual run/event.
      const result=lastEventResult?.state===s&&lastEventResult.stageIndex===s.stageIndex&&lastEventResult.runId===app.runId?lastEventResult.result:{};
      const won=result.won===true,known=typeof result.won==='boolean',rush=stage.kind==='checkpoint',drift=stage.kind==='drift',stunt=!!stage.stuntTrial;
      eyebrow=`${escapeHTML(stage.name.toUpperCase())} / ${known&&won?'VICTORY':'COMPLETE'}`;
      title=!won?'RUN<br>COMPLETE.':rush?'GATES<br>CLEARED.':drift?'DRIFT<br>MASTERED.':stunt?'STUNTS<br>COMPLETE.':stage.kind==='chase'?'CITY<br>ESCAPED.':stage.kind==='rally'?'TRAIL<br>CONQUERED.':stage.arena?'ARENA<br>CONQUERED.':'CIRCUIT<br>CONQUERED.';
      description=!won?`${escapeHTML(stage.name)} is complete.${known?' The winning target was not met. Try another run.':''}`:rush?'Every checkpoint passed in order. Both laps complete before the clock ran out.':drift?'Drift target reached. Both city laps complete before the deadline.':stunt?'Both laps, the landed jumps and the crush targets are complete.':stage.kind==='chase'?'Both city laps complete. You escaped the pursuit before the deadline.':stage.kind==='rally'?`${s.lapsTotal} gravel laps complete. You conquered Ridge Rally.`:stage.arena?'Both stadium laps complete. The arena is yours.':`${s.lapsTotal} laps complete. You beat ${s.mode==='timetrial'?'the Time Trial target':'your rival'} at ${escapeHTML(stage.name)}.`;
      metrics=metric('RACE TIME',time(result.timeSec??s.stageTimeSec+(s.racePenaltySec||0)),true);
      metrics+=rush?metric('GATES PASSED',`${result.checkpointsPassed??s.checkpointRush?.passed??0} / ${result.checkpointsRequired??s.checkpointRush?.total??12}`):drift?metric('BANKED POINTS',credits(result.driftScore??s.drift?.bankedScore??0)):stunt?metric('LANDED JUMPS',result.jumps??s.jumps??0)+metric('CARS CRUSHED',result.crushCount??s.crushCount??0):metric('LAPS COMPLETE',`${s.completedLaps} / ${s.lapsTotal}`);
      if(result.opponentCount>1)metrics+=metric('FINISH POSITION',`${result.position} / ${result.opponentCount+1}`);
      if(Number.isFinite(result.creditReward))metrics+=rewardMetric(result);
      actions=action('RUN IT AGAIN','restart',true)+action('MAIN MENU','menu');
    }else{
      eyebrow='ALL STAGES COMPLETE';title='HORIZON<br>CONQUERED.';description='From desert heat to mountain air. You made it all the way.';
      metrics=metric('TOTAL TIME',time(r.totalTimeSec),true)+metric('LIVES LEFT',r.lives)+metric('STYLE POINTS',Number(s.score||0).toLocaleString());
      actions=action('CHASE IT AGAIN','restart',true)+action('MAIN MENU','menu');
    }
  }
  else return '';
  if(['stage_result','complete'].includes(s.status)){
    const eventId=COURSE[s.stageIndex]?.id,telemetry=app.getLapTelemetry?.({eventId});
    if(telemetry?.lap){
      actions+=`<button type="button" class="secondary-button" data-team-room="${escapeHTML(eventId)}"><span>ANALYSE MY LAP</span></button>`;
      if(telemetry.status==='session-only')description+=' Your best lap is available for this session only.';
    }
  }
  const bonus=r.creditBreakdown?Object.entries(r.creditBreakdown).filter(([key,value])=>key!=='base'&&key!=='milestones'&&key!=='medal'&&value>0).map(([key,value])=>`${{clean:'CLEAN RACE',personalBest:'CAR BEST',streak:'WIN STREAK',jumps:'ARENA JUMPS',crush:'CRUSH BONUS',drift:'DRIFT BONUS',police:'POLICE ESCAPE',combat:'COMBAT BONUS',snowmen:'SNOWMEN',manual:'PRO / MANUAL BONUS'}[key]} +${credits(value)}`).join(' · '):'';
  const repairs=r.won&&(r.crashesRepaired>0||r.livesRestored>0)?`<p class="result-bonuses">STAGE WIN REPAIRS · ${r.crashesRepaired||0} MAJOR CRASH${r.crashesRepaired===1?'':'ES'} REPAIRED · ${r.livesRestored||0} CRASH SLOT${r.livesRestored===1?'':'S'} REFILLED</p>`:'';
  // LAB-TUNE-VIEW: the stock lap, or how a tuned Time Trial lap did against it (docs/LAB.md 5.3).
  if (['stage_result','complete','gameover'].includes(s.status) && app.duel?.course?.def?.tricks &&
      !app.duel.course.def.bowl && app._switches?.().enabled('arena-tricks') && s.arenaTrickShow)
    metrics += metric('TRICK SCORE', credits(s.arenaTrickShow.event.score));
  const tunedLapHtml = s.status==='stage_result' ? tunedLapLines({profile:profile(),flags:app._switches?.(),state:s,result:r,courseId:COURSE[s.stageIndex]?.id,time})
    .map(line=>`<p class="result-bonuses tuned-lap" role="status">${escapeHTML(line)}</p>`).join('') : '';
  let grandPrixGhostNotice = '';
  if (r.grandPrix && app._switches?.().enabled('grand-prix-career')===true) {
    const messages = {
      pending: 'SAVING BEST GHOST…',
      saved: 'BEST GHOST SAVED',
      capacity: 'BEST GHOST · THIS SESSION ONLY · GHOST STORAGE FULL; EXISTING RECORDINGS KEPT. YOUR RACE RESULT IS SAFE.',
      session: 'BEST GHOST SAVE FAILED · THIS SESSION ONLY. YOUR RACE RESULT IS SAFE.',
    };
    const message = messages[app.grandPrixGhostSaveStatus];
    if (message) grandPrixGhostNotice =
      `<p class="result-bonuses ghost-saved" role="status">${message}</p>`;
  }
  // Earned cars: a new medal line or car card shows in the flow, so the headline takes the Grand Prix size to keep the buttons on screen at 1280 x 720.
  const earnedCards=earnedCarCards(r,{helicopter:app._switches?.().enabled('helicopter')===true}),medalLines=medalResultLines(r);
  // EARN-FINISH: every Duel or Grand Prix result says what medals are for and how close the next car is (inside the
  // car card when one shows). In a Grand Prix the medal block sits above the standings, so a new car is on screen.
  const medalRow=app._switches?.().enabled('earned-cars')===true&&['stage_result','complete'].includes(s.status)&&!COURSE[s.stageIndex]?.practice&&r.qualifying!==true?medalRowFor({mode:s.mode}):null;
  const progressLine=medalRow?medalProgressLine(profile(),{car:s.car,row:medalRow,newMedal:!!r.medal}):'';
  const progressHtml=progressLine?`<p class="${earnedCards.length?'medal-progress':'result-bonuses medal-progress'}">${escapeHTML(progressLine)}</p>`:'';
  const medalHtml=medalLines.map(line=>`<p class="result-bonuses medal-earned" role="status"><i class="medal-dot ${escapeHTML(r.medal?.colour||'')}" aria-hidden="true"></i>${escapeHTML(line)}</p>`).join('')+
    (earnedCards.length?earnedCards.map((card,index)=>`<div class="earned-car-card" role="status"><span class="field-label">NEW CAR EARNED</span><b>${escapeHTML(card.name)}</b><p>${escapeHTML(card.text)}</p>${index===earnedCards.length-1?progressHtml:''}</div>`).join(''):progressHtml);
  // STORY-KOGANE-SCREENS: the Night Duel's new-car card and Daichi's line (only for the story's own race, only with the switch on).
  const storyHtml=storyResultMarkup(r,{on:storyOn(app),carName:CARS[r.storyCar]?.name});
  // WATER-SCREENS: the Water Road's tick, on a won story job or a warlord's first defeat (only with its switch on).
  const waterLine=app._switches?.().enabled('water-road')===true?waterResultLine(s.arena?.result??r):'';
  const emberLine=app._switches?.().enabled('story-everburn')===true?emberResultLine(s.arena?.result??r):'';
  const controlsSetup = app._switches?.().enabled('controls-setup') === true;
  if (controlsSetup && s.paused && (s.bowlNight?.event || s.arenaTrickShow))
    actions += action('TRICK CARD', 'show-night-tricks');
  const waterHtml=[waterLine,emberLine].filter(Boolean).map(line=>`<p class="result-bonuses water-road-tick" role="status"><i class="story-tick" aria-hidden="true"></i>${escapeHTML(line)}</p>`).join('');
  let pauseHelp = '';
  if (s.paused && s.status === 'heli') {
    const options = controlsSetup ? promptControlOptions(app) : undefined;
    const flightControls = controlsHelp(app.duel, options).rows.map(([key, words]) =>
      key ? `${escapeHTML(key)}: ${escapeHTML(words)}` : escapeHTML(unassignedControlText(words))).join(' · ');
    pauseHelp = `<p class="pause-help">${flightControls}</p>`;
  } else if (s.paused && s.status !== 'heli' && arenaScreen?.showPauseHelp !== false) {
    const shortcuts = controlsSetup ? '' : 'ARROWS TO DRIVE · SPACE TO BOOST · C TO CHANGE CAMERA · H FOR ALL CONTROLS<br>';
    pauseHelp = `<p class="pause-help">${shortcuts}Restarting or leaving forfeits unbanked race earnings. Saved credits are safe.</p>`;
  }
  return `<section class="result-panel${r.grandPrix?' grand-prix-results':''}${earnedCards.length||medalLines.length||progressLine||storyHtml?' earned-car-results':''}" role="dialog" aria-modal="true" aria-labelledby="result-title"><p class="eyebrow"><i></i>${eyebrow}</p><h2 id="result-title">${title}</h2>${arenaClosing.length?`<div class="result-closing" role="status">${arenaClosing.map(line=>`<p>${escapeHTML(line)}</p>`).join('')}</div>`:''}<p class="result-description">${description}</p>${r.grandPrix?medalHtml:''}${waterHtml}<div class="result-metrics${combatMetrics?' combat-result-summary':''}">${metrics}</div>${combatMetrics}${arenaExtra}${wantedPosterScreen(s,escapeHTML,{warlordCardsEnabled:app._switches?.().enabled('warlord-cards')===true,paint:app._racePaint})}${r.creditCharge?`<p class="result-bonuses">LOSS CHARGE −${credits(r.creditCharge)} CR</p>`:''}${r.policeFineCharge?`<p class="result-bonuses">POLICE FINE FROM RACE EARNINGS −${credits(r.policeFineCharge)} CR</p>`:''}${bonus?`<p class="result-bonuses">${bonus}</p>`:''}${repairs}${tunedLapHtml}${r.milestoneAwards?.length?`<p class="result-bonuses milestone-earned" role="status">${r.milestoneAwards.map(award=>`${escapeHTML(award.name).toUpperCase()} +${credits(award.reward)} CR`).join(" · ")}</p>`:''}${r.grandPrix?'':medalHtml}${storyHtml}${deepGarageNotice(app)}${grandPrixGhostNotice}${r.ghostRecorded?`<p class="result-bonuses ghost-saved" role="status">${app.ghostSaveStatus==='pending'?'SAVING BEST GHOST…':app.ghostSaved===false?'BEST GHOST SAVE FAILED · THIS SESSION ONLY. YOUR RACE RESULT IS SAFE.':'BEST GHOST SAVED'}</p>`:''}<div class="result-actions">${actions}</div>${pauseHelp}</section>`;
}
  return modalScreen;
}

// The dive kit appears in the garage after enough Pacific Canyon finishes; the
// results screen says so until the player has seen the garage tip (Kyle,
// 25 October 2026: the unlock was not obvious). Reads only; saves nothing.
export function deepGarageNotice(app) {
  const snapshot = app.getDeepDiscovery?.();
  if (!snapshot) return '';
  const hints = deepHints(snapshot);
  if (!hints.kitAvailable || hints.kitOwned || snapshot.hintsShown?.includes(DEEP_HINT_IDS[0])) return '';
  return '<p class="result-bonuses deep-unlock" role="status">NEW IN THE GARAGE · THE DIVE KIT. Open the garage to explore below the old boat ramp.</p>';
}
