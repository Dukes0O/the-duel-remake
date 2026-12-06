import {createFootFight, footFightGap, stepFootFight, warmFootFighter} from './foot-fight-rule.js';
import {NIGHT_2_PURSUER, NIGHT_2_SCOUT, recordNight2, recordNight2Wash} from './night-2.js';
import {NIGHT_2_SITES as sites} from './night-2-sites.js';
import {NIGHT_2_EFFECTS} from '../../story/scenes/night-2.js';

export const NIGHT_2_WASH_CREW = 'night-2-wash-crew';

export function stepNight2FootFight(worldJob, step, view, foes, dt) {
  const chapter = worldJob.night2;
  const here = view.fighter?.position;
  const previous = chapter.footFight ?? createFootFight([]);
  const newFoes = foes.filter(foe => !previous.men[foe.id]).map(foe => ({id: foe.id, kind: foe.footFightKind}));
  const state = newFoes.length ? {...previous, men: {...previous.men, ...createFootFight(newFoes).men}} : previous;
  const orders = Object.fromEntries(foes.map(foe => {
    if (foe.id === NIGHT_2_SCOUT.id) return [foe.id, sites.scoutWall];
    if (foe.id === NIGHT_2_PURSUER.id)
      return [foe.id, footFightGap(here, foe) <= NIGHT_2_PURSUER.noticeMetres ? here : chapter.pursuerHome];
    return [foe.id, foe.footFightGoal ?? step.crewGoal];
  }));
  const ashMen = foes.map(({id, x, y, z, health}) => ({id, health, position: {x, y, z}}));
  const fight = stepFootFight(state, {...view, ashMen}, orders, dt);
  fight.health = warmFootFighter(view.fighter, fight.health, [sites.hearthFront], view.walkingGrid, dt);
  return fight;
}

// Read story facts at the end of the last playable tick, before the carried
// scene freezes the job. Only ordinary story consequences enter the ledger.
export function settleNight2Knockout(worldJob, step, wrecked) {
  const chapter = worldJob.night2;
  if (step.id === 'scout') {
    if (chapter.scoutDowned) chapter.carriedOutcome = 'The scout went down before he could get over the wall.';
    else {
      recordNight2(chapter, 'scout-escaped', NIGHT_2_EFFECTS['scout-escaped']);
      chapter.carriedOutcome = 'The scout got away with his count.';
    }
  } else if (step.id === 'chase') {
    recordNight2(chapter, 'escaped', NIGHT_2_EFFECTS.escaped);
    chapter.carriedOutcome = 'Dace was gone with the embers by the time we found you.';
  } else if (step.id === 'wash-fight') {
    const outcome = worldJob.riderFight?.outcome;
    recordNight2Wash(chapter, outcome, wrecked);
    if (outcome == null) {
      recordNight2(chapter, 'wash-fight-not-won', NIGHT_2_EFFECTS['wash-fight-not-won']);
      chapter.carriedOutcome = 'We did not drive the riders off at the Wash.' +
        (chapter.campTaken ? ' The Ash Men took the Walkers’ camp.' : '');
      return;
    }
    chapter.carriedOutcome = chapter.campTaken ? 'The Ash Men took the Walkers’ camp.'
      : outcome === 'won' ? 'You drove the riders off. The Walkers kept their camp.'
      : 'The Walkers still held their camp.';
  }
}
