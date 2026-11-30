// Read-only hand and HUD choices. The job owns the pot, the brand and every clock.
export function night1Carry(worldJob) {
  if (!worldJob?.night1) return null;
  const step = worldJob.job.steps[worldJob.job.stepIndex];
  if (step?.id === 'dot-oven') return {tool: 'ember-tongs', name: 'TONGS AND EMBER', heat: 1};
  if (step?.id === 'light-gate' && worldJob.job.stepState.brandsUsed > 0) {
    const burning = worldJob.job.stepState.brandSeconds > 0;
    return {tool: 'burning-brand', name: burning ? 'BURNING BRAND' : 'SPENT BRAND', heat: burning ? 1 : 0};
  }
  if (['walk-hearth', 'hearth', 'tip-hearth', 'walk-bridge-home'].includes(step?.id)) {
    const pot = worldJob.night1.pot;
    const left = Math.max(0, pot.lumps - (step.id === 'tip-hearth' ? worldJob.job.stepState.placed ?? 0 : 0));
    return {tool: 'ember-pot', name: 'EMBER POT', heat: left ? pot.ember / 100 : 0};
  }
  return null;
}
