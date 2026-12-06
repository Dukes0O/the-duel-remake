import {EMBER_SCOOP} from './jobs/ember-rule.js';
import {night1BrazierAt, NIGHT_1_BRAZIER_NOTICE_METRES} from './jobs/night-1-rule.js';

export function night1BrazierCircle(step, here) {
  const brazier = night1BrazierAt(step, here, NIGHT_1_BRAZIER_NOTICE_METRES);
  return brazier ? {...brazier.position, radius: EMBER_SCOOP.radius} : null;
}

export function night1CarPot(worldJob, onFoot) {
  if (!worldJob?.job || worldJob.job.done) return null;
  const step = worldJob.job.steps[worldJob.job.stepIndex];
  if (step?.potOnCar) {
    const pot = worldJob.job.stepState.pot ?? step.pot ?? worldJob.chapter?.surrounded?.pot;
    return pot ? {ember: pot.ember, max: 100, out: pot.lumps === 0, rate: pot.rate ?? 0, jolts: pot.joltCount ?? 0} : null;
  }
  if (!step || !worldJob.night1 || worldJob.night1.carUnavailable || night1Carry(worldJob)?.tool === 'ember-pot' && onFoot) return null;
  const tip = worldJob.job.steps.findIndex(item => item.id === 'tip-hearth');
  if (worldJob.job.stepIndex > tip || step.id === 'tip-hearth') return null;
  const pot = worldJob.job.stepState.pot ?? worldJob.night1.pot;
  return {ember: pot.ember, max: 100, out: pot.lumps === 0, rate: pot.rate ?? 0, jolts: pot.joltCount ?? 0};
}

// Read-only hand and HUD choices. The job owns the pot, the brand and every clock.
export function night1Carry(worldJob) {
  if (!worldJob?.night1) return null;
  const step = worldJob.job.steps[worldJob.job.stepIndex];
  if (step?.id === 'dot-oven') return {tool: 'ember-tongs', name: 'TONGS AND EMBER', heat: 1};
  if (step?.id === 'light-gate' && worldJob.job.stepState.brandsUsed > 0) {
    const burning = worldJob.job.stepState.brandSeconds > 0;
    const age = worldJob.clockSec - worldJob.brandSwungAt;
    return {tool: 'burning-brand', name: burning ? 'BURNING BRAND' : 'SPENT BRAND', heat: burning ? 1 : 0,
      swing: age >= 0 && age < .43 ? age / .43 : null};
  }
  if (['walk-hearth', 'hearth', 'tip-hearth', 'walk-bridge-home'].includes(step?.id)) {
    const pot = worldJob.night1.pot;
    const left = Math.max(0, pot.lumps - (step.id === 'tip-hearth' ? worldJob.job.stepState.placed ?? 0 : 0));
    return {tool: 'ember-pot', name: 'EMBER POT', heat: left ? pot.ember / 100 : 0};
  }
  return null;
}
