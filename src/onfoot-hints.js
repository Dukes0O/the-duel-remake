import {NIGHT_1_GATE_PROMPT, NIGHT_1_HEARTH_PROMPT} from './story/night-1-guidance.js';
import {canLeaveCar, fighterDistanceToCar} from './onfoot-transition.js';
import {COMBAT_TUNING} from './wasteland-tuning.js';

const T = COMBAT_TUNING.foot;
const CONTROL = 'F (keyboard) / X (gamepad)';

// Presentation only: share availability and tuning with the real transition.
export function onFootHint(duel, control = CONTROL, showingControls = false, nearbyOnly = false) {
  const state = duel?.state;
  if (!control || !state?.footTransition || !canLeaveCar(duel, {ignorePause: showingControls}) || state.combatWrecking)
    return null;

  const world = state.arena?.worldJob;
  if (world?.night1 && world.job.steps[world.job.stepIndex]?.id === 'walk-hearth') {
    if (state.onFoot) return NIGHT_1_HEARTH_PROMPT;
    return control === CONTROL ? NIGHT_1_GATE_PROMPT : NIGHT_1_GATE_PROMPT.replace('hold F', 'hold ' + control);
  }
  if (state.onFoot) {
    const fighter = state.fighter;
    if (!fighter || fighter.knockedDown || fighter.bailTumbleSeconds > 0)
      return null;
    const instruction = state.footTransition.needsRelease
      ? 'Release ' + control + ', then hold for ' + T.reentryHoldSeconds + ' s'
      : 'Hold ' + control + ' for ' + T.reentryHoldSeconds + ' s';
    const range = T.reentryRangeMeters + ' m of your car';
    if (fighterDistanceToCar(duel) > T.reentryRangeMeters) {
      return nearbyOnly ? null : 'Move closer. ' + instruction + ' within ' + range + ' to get in.';
    }
    return nearbyOnly ? instruction + ' to get in.' : instruction + ' within ' + range + ' to get in.';
  }

  if (state.impactTimer > 0) return null;
  const release = state.footTransition.needsRelease
    ? 'Release ' + control + ' first. ' : '';
  return release + 'Hold ' + control + ': below ' + T.stepOutBelowKph +
    ' km/h, hold ' + T.stepOutHoldSeconds + ' s to step out; at ' +
    T.stepOutBelowKph + ' km/h or above, hold ' + T.bailHoldSeconds +
    ' s to bail out (costs ' + T.bailHealthLoss + ' health).';
}
