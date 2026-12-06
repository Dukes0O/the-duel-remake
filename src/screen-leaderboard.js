import {offeredRaceLaps, defaultRaceLaps, supportsLapChoice} from './lap-choice.js';
import {shownCars, wonCars} from './earned-cars-ui.js';
import {COURSE, CARS} from './config.js';
import {eventKey, UPGRADE_TYPES} from './progression.js';
import {getLeaderboard} from './leaderboard.js';
import {DRIVERS, normalizeDriverId} from './drivers.js';
import {BOARD_LINES} from './bowl/bowl-lines.js';

const hasRaceScores = course => !!course && !course.practice && !course.bowl;

export function createLeaderboardScreen({app, boardFilter, escapeHTML, credits, time}) {
function leaderboardScreen(){
  if (!hasRaceScores(COURSE[boardFilter.stage])) boardFilter.stage = 0;
  const stage=COURSE[boardFilter.stage],drift=stage.kind==='drift',rush=stage.kind==='checkpoint';
  const circuitOptions = COURSE.map((scene, index) => hasRaceScores(scene)
    ? `<option value="${index}" ${index === boardFilter.stage ? 'selected' : ''}>${scene.name}</option>` : '').join('');
  const available = app.grandPrixAvailable?.(stage) === true && app._switches?.().enabled('grand-prix-career') === true;
  if (boardFilter.mode === 'grandprix' && !available) boardFilter.mode = '';
  const grandPrix = boardFilter.mode === 'grandprix';
  const mode=grandPrix?'grandprix':'duel';
  const lapChoices=offeredRaceLaps(stage,mode);
  const laps=lapChoices.includes(Number(boardFilter.laps))?Number(boardFilter.laps):defaultRaceLaps(stage,mode);
  const lapFilter=app._switches?.().enabled('lap-choice')===true&&supportsLapChoice(stage,mode)?`<label>LAPS<select data-board-filter="laps" aria-label="Leaderboard laps">${lapChoices.map(count=>`<option value="${count}" ${count===laps?'selected':''}>${count} laps</option>`).join('')}</select></label>`:'';
  const oneRun = grandPrix && stage.closed === false;
  const lapLabel = oneRun ? 'one run' : `${laps} laps`;
  const event = eventKey({stageIndex:boardFilter.stage, seed:app.getMenuSeed(boardFilter.stage),
    laps, ...(grandPrix ? {mode:'grandprix'} : {})});
  const rows=grandPrix
    ? getLeaderboard(app.leaderboard,{event,mode:'grandprix',car:boardFilter.car,driverId:boardFilter.driverId})
    : getLeaderboard(app.leaderboard,{event,car:boardFilter.car,driverId:boardFilter.driverId});
  const modeFilter = available ? `<label>RACE MODE<select data-board-filter="mode" aria-label="Leaderboard race mode">
    <option value="" ${grandPrix ? '' : 'selected'}>All existing modes</option>
    <option value="grandprix" ${grandPrix ? 'selected' : ''}>Grand Prix</option></select></label>` : '';
  const driverFilter=`<label>DRIVER CLASS<select data-board-filter="driverId" aria-label="Leaderboard driver skill class">${Object.values(DRIVERS).map(driver=>`<option value="${driver.id}" ${driver.id===boardFilter.driverId?'selected':''}>${escapeHTML(driver.name)}</option>`).join('')}</select></label>`;
  const description=grandPrix?`Fastest completed Grand Prix races. ${oneRun?'The full run counts.':`All ${laps} laps count.`} Records are separate from other race modes.`:rush?"Fastest successful checkpoint runs. All gates and both laps must be completed before the earned deadline. Time includes penalties.":drift?"Each player's highest banked score for this car from a successful trial. Equal scores are ranked by finish time, including penalties.":`Each player's fastest valid finish for this circuit, route and car. ${laps} laps count, including time penalties.`;
  const resultRows=rows.map((row,index)=>{const challenge=row.mode==='grandprix'?'GRAND PRIX':rush?'CHECKPOINT RUSH':drift?'DRIFT TRIAL':stage.stuntTrial?'STUNT TRIAL':stage.kind==='chase'?'PURSUIT':row.mode==='wasteland'?'MAD MAX DUEL':row.mode==='timetrial'?'TIME TRIAL':(row.rival?'CUSTOM RIVAL':'DUEL'),difficultyLabel=stage.kind==='chase'?'PURSUIT':rush||drift||stage.stuntTrial||row.mode==='timetrial'?'TARGET':'CPU';
    return `<tr class="${row.playerId===app.player.id?'current-player':''}"><td>${String(index+1).padStart(2,'0')}</td><td><b>${escapeHTML(row.playerName)}</b><small>${escapeHTML(CARS[row.car]?.name||row.car)}</small></td><td><b>${drift?`${credits(row.driftScore)} PTS`:time(row.timeSec)}</b><small>${drift?`${time(row.timeSec)} · TARGET ${credits(row.driftTarget)} · ${row.tyreSlipRules===true?'SLIDING TYRES':'STANDARD TYRES'}`:rush?`${row.checkpointsPassed} / ${row.checkpointsRequired} GATES`:oneRun?'ONE RUN':`${row.laps} LAPS`}</small></td><td><b>${escapeHTML(row.cpuDifficulty.toUpperCase())} ${difficultyLabel} · ${row.difficulty==='pro'?'MANUAL':'AUTO'}</b><small>${escapeHTML(DRIVERS[normalizeDriverId(row.driverId)].name)}</small><small title="${escapeHTML(Object.entries(row.upgrades).map(([key,level])=>`${UPGRADE_TYPES[key].name} ${level}`).join(', '))}">${Object.values(row.upgrades).reduce((n,level)=>n+level,0)} / 21 UPGRADES · ${challenge}</small></td></tr>`;
  }).join('');
  // SHOW-LEADERBOARD: only a player who found the Wasteland, where the Bowl is, is offered the Show Night board here.
  const showBoardLink = app.wastelandUnlocked?.() === true && app.showNightAvailable?.() === true
    ? `<p><button type="button" class="secondary-action" data-action="show-board-open" data-from="leaderboard">${BOARD_LINES.leaderboardButton}</button></p>` : '';
  return `<section class="career-panel leaderboard-panel" role="dialog" aria-modal="true" aria-labelledby="leaderboard-title"><header class="shop-heading"><div><p class="eyebrow">THIS COMPUTER · LOCAL LEADERBOARD</p><h2 id="leaderboard-title">${drift?'SCORES TO CHASE.':'NAMES TO CHASE.'}</h2></div><button class="shop-close" data-action="leaderboard-close" aria-label="Close leaderboard">×</button></header><p>${description}</p>${showBoardLink}<div class="leaderboard-filters"><label>CIRCUIT<select data-board-filter="stage" aria-label="Leaderboard circuit">${circuitOptions}</select></label><label>CAR<select data-board-filter="car" aria-label="Leaderboard car"><option value="">All cars</option>${[...shownCars(app._switches?.().enabled('earned-cars')===true), ...wonCars(app.profile)].map(([key,item])=>`<option value="${key}" ${key===boardFilter.car?'selected':''}>${item.name}</option>`).join('')}</select></label>${driverFilter}${modeFilter}${lapFilter}</div><div class="leaderboard-table"><table><thead><tr><th>RANK</th><th>PLAYER / CAR</th><th>${drift?'SCORE / TIME':'TIME'}</th><th>RACE / BUILD</th></tr></thead><tbody>${resultRows||`<tr><td colspan="4" class="empty-board">${drift?'No scores here yet. Reach the target and finish both laps before the deadline.':grandPrix?`No Grand Prix times yet. Finish ${oneRun?'the full run':`all ${laps} laps`} to set a record.`:`No times here yet. Finish all ${laps} laps to set the first record.`}</td></tr>`}</tbody></table></div><p class="career-note">Saved in this browser on this computer. ${app.getMenuRouteLabel(boardFilter.stage)} · ${lapLabel}. ${app.leaderboardSaved===false?'Storage is unavailable; new records last for this session.':''}</p></section>`;
}
  return leaderboardScreen;
}
