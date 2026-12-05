import {keyboardControlName} from './control-text.js';
import {cacheControlWords, controlInstruction, helpBindingName} from './controls-help.js';
import {CONVOY_RULES, convoyBoardingOpen, convoyBodyGap, convoyRig, convoyStopped}
  from './arena/modes/convoy-raid.js';
import {canLeaveCar} from './onfoot-transition.js';
import {BOARDING_RULES} from './crew-gear/boarding.js';
import {COMBAT_TUNING} from './wasteland-tuning.js';

const T = COMBAT_TUNING.foot;
const KPH_PER_MPH = 1.609344;

// The big on-screen prompt for the end of a Convoy Raid or Tollkeeper fight:
// get out, run, climb aboard, plant. Presentation only. It reads the same
// rules the game uses and never changes race state.
// Returns {title, sub, progress, angle, distance} or null.
const convoyControlNames = cacheControlWords(options => {
  const name = (context, ...actions) => helpBindingName(context, actions, {...options, form: 'prose'});
  return {plant: name('foot', 'use', 'fire'), climb: name('foot', 'use'), leave: name('car', 'interact'),
    turn: name('foot', 'turnLeft', 'turnRight')};
});

export function convoyPrompt(duel, options = {}) {
  const state = duel?.state, arena = state?.arena, convoy = arena?.convoy;
  if (!convoy || arena.result || state.paused || convoy.finished) return null;
  const rig = convoyRig(duel);
  if (!rig) return null;
  const boarding = state.boarding;
  const names = options.device ? convoyControlNames(options) : null;
  const use = keyboardControlName('foot', 'use');
  const leave = keyboardControlName('car', 'interact');
  const instruction = (task, label, words, keyboard) => names ? controlInstruction(task, label, words) : keyboard;
  if (convoy.chargePlanted) {
    const fuse = Number.isFinite(boarding?.fuseSeconds) ? Math.max(0, boarding.fuseSeconds) : 0;
    return {title: 'CHARGE PLANTED', sub: `GET CLEAR · BLAST IN ${Math.ceil(fuse)} s`,
      progress: 1, angle: null, distance: 0};
  }
  if (!convoyBoardingOpen(duel, rig)) return null;
  const left = `${Math.ceil(convoy.boardingLeftSec)} s LEFT`;
  if (state.onFoot && state.fighter && boarding?.phase === 'roof') {
    return {title: instruction('Plant the charge', names?.plant, name => `HOLD ${name.toUpperCase()} TO PLANT THE CHARGE`,
        `HOLD ${use} OR LEFT MOUSE TO PLANT THE CHARGE`),
      sub: names ? left : `Gamepad: hold X or the right trigger · ${left}`,
      progress: Math.min(1, (boarding.fireSeconds || 0) / BOARDING_RULES.plantHoldSeconds),
      angle: null, distance: 0};
  }
  const onFoot = state.onFoot && !!state.fighter;
  const here = onFoot ? state.fighter : duel.course.worldAt(state.s, state.lateral || 0);
  const gap = convoyBodyGap(duel, rig, here);
  const distance = Math.round(gap);
  const stopped = convoyStopped(duel, rig);
  const heading = onFoot ? state.fighter.yaw || 0 :
    Number.isFinite(state.yaw) ? state.yaw : (here.heading || 0) + (state.headingError || 0);
  const at = duel.course.groundAt(rig.s, rig.lateral);
  const dx = at.x - here.x, dz = at.z - here.z;
  const angle = Math.round(Math.atan2(dx * Math.cos(heading) - dz * Math.sin(heading),
    dx * Math.sin(heading) + dz * Math.cos(heading)) * 180 / Math.PI);
  if (onFoot) {
    if (stopped && gap <= CONVOY_RULES.climbReach)
      return {title: instruction('Climb aboard', names?.climb, name => `PRESS ${name.toUpperCase()} TO CLIMB ABOARD`,
          `PRESS ${use} TO CLIMB ABOARD`), sub: names ? left : `Gamepad: X · ${left}`,
        progress: null, angle: null, distance};
    return {title: `RUN TO THE TANKER · ${distance} m`,
      sub: instruction('Turn', names?.turn, name => `Turn with ${name} · ${left}`,
        `Turn with ${keyboardControlName('foot', 'turnLeft', 'KeyA')} / ${keyboardControlName('foot', 'turnRight', 'KeyD')} or the arrows · ${left}`),
      progress: null, angle, distance};
  }
  if (!canLeaveCar(duel)) return null;
  if (gap <= CONVOY_RULES.promptRange) {
    const fast = Math.abs(state.speedMph) * KPH_PER_MPH >= T.stepOutBelowKph;
    return {title: instruction('Get out', names?.leave, name => `PRESS ${name.toUpperCase()} TO GET OUT`, `PRESS ${leave} TO GET OUT`),
      sub: fast ? `Slow below ${T.stepOutBelowKph} km/h first, or you bail out · ${left}` :
        names ? left : `Gamepad: X · ${left}`, progress: null, angle: null, distance};
  }
  return {title: `DRIVE TO THE TANKER · ${distance} m`,
    sub: `Park within ${CONVOY_RULES.promptRange} m, then get out · ${left}`,
    progress: null, angle, distance};
}
