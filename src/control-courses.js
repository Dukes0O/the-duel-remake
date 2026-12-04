import {stepHazards} from './arsenal/hazards.js';
import {Duel} from './game.js';
import {SCRAPDOME_VENUE} from './arena/venues.js';
import {stepProjectiles, tickImpactCooldowns} from './combat-projectiles.js';
import {stepFootTransition} from './onfoot-transition.js';
import {helpBindingName} from './controls-help.js';
import {COMBAT_TUNING} from './wasteland-tuning.js';

export const CONTROL_COURSES = Object.freeze({
  race: {name: 'A race', steps: [
    'accelerate', 'brake', 'first-bend', 'second-bend', 'shift-up', 'shift-down', 'boost', 'camera', 'pause', 'help',
  ]},
  scrapdome: {name: 'The Scrapdome', steps: ['ramp', 'air-turn', 'leave-car', 'enter-car', 'open-yard', 'close-yard']},
  weapons: {name: 'Weapons from the car', steps: ['wreck', 'rear-weapon', 'change-weapon', 'moving-target']},
});

const raceBends = {
  'first-bend': {start: 20, end: 110},
  'second-bend': {start: 1880, end: 1960},
};
const rightTurn = .08; // radians of actual steering, excluding the road's own curvature
const seed = 2207;

export function controlCoursePrompt(course, options = {}) {
  const named = (context, ...actions) => helpBindingName(context, actions, options) ||
    helpBindingName(context, actions);
  const car = (...actions) => named('car', ...actions);
  const menu = action => named('menu', action);
  const right = car('steerRight');
  const drive = car('throttle');
  switch (course.stepId) {
    case 'accelerate': return `Use ${drive} to speed up.`;
    case 'brake': return `Let go of ${drive} and use ${car('brake')} to slow the car until it stops.`;
    case 'first-bend': return `Use ${drive} to get moving and use ${right} to follow the first bend, where the road curves right.`;
    case 'second-bend': return `Use ${drive} to get moving and use ${right} to stay on the road through this sharper right turn.`;
    case 'shift-up': return `Use ${car('shift-up')} to go up a gear, which lets the car go faster without making the engine spin so fast.`;
    case 'shift-down': return `Use ${car('shift-down')} to go back down a gear.`;
    case 'boost': return `Use ${drive} to get moving, then use ${car('boost')} for a short burst of extra speed called boost.`;
    case 'camera': return `Press ${car('camera-cycle')} to change where you see the car from.`;
    case 'pause': return `Press ${car('pause')} to pause the game, which holds the car still until you return.`;
    case 'help': return `Return to the road if the game is paused, then press ${car('help')} to open the controls card.`;
    case 'ramp': return `Use ${drive} to drive up the ramp, a sloped stretch that launches the car into the air.`;
    case 'air-turn': return `Use ${right} to turn right while the car is in the air. If you land first, drive up the ramp again with ${drive}.`;
    case 'leave-car': return `Stop with ${car('brake')} if you are moving, then hold ${car('interact')} to step out of the car.`;
    case 'enter-car': return `Stay near the car, let go, then hold ${named('foot', 'enter-car')} to get back in.`;
    case 'open-yard': return `Press ${car('pause')} and choose Open the yard with ${menu('menu-confirm')}. The yard is where you prepare your car between events.`;
    case 'close-yard': return `Press ${menu('menu-back')} or choose Close the yard to return to the car.`;
    case 'wreck': return `The crossbow on the front of the car shoots short arrows. Press ${car('weapon:crossbow')} to hit the wreck, the broken car ahead.`;
    case 'rear-weapon': return `Press ${car('weapon:bomb')} to switch to the rear weapon and spill slippery oil behind the car.`;
    case 'change-weapon': return `Press ${car('weapon:star')} to switch from oil back to the front crossbow.`;
    case 'moving-target': return `Press ${car('weapon:crossbow')} to fire the crossbow and hit the moving car.`;
    default: return 'You finished the course. You can return to setup and choose another one.';
  }
}

export class ControlCourse extends Duel {
  constructor(id, flags) {
    // Enable the practice weapons for this session alone, even in a QA
    // build with only the two controls switches selected.
    super({seed, featureFlags: {enabled: name => name === 'arsenal' || flags.enabled(name)}});
    this.controlCourseId = id;
    this.definition = CONTROL_COURSES[id];
    this.progress = 0;
    this.yardOpen = false;
    this.steeringTurn = 0;
    this.selectedWeapon = 'crossbow';
    if (id === 'race') {
      this.startCampaign({seed, difficulty: 'pro', opponentCount: 0});
      this.state.traffic = [];
      this.stageStart = 0;
    } else {
      this.state.mode = 'wasteland';
      this.state.wastelandGateDiscovered = true;
      this._loadArena(SCRAPDOME_VENUE, 'last-car-rolling', id === 'weapons' ? [{car: this.state.car}] : []);
      Object.assign(this.state.arena, {phase: 'fight', timeLimitSec: null});
      this.stageStart = id === 'scrapdome' ? this.course.features.ramps[0].start - 30 : 104;
    }
    this.resetCar(this.stageStart, id === 'scrapdome' ? 24 : 0);
    if (id === 'weapons') {
      const wreck = this.state.rival;
      Object.assign(wreck, {s: 123, prevS: 123, lateral: -1, prevLateral: -1, speedMph: 0,
        headingError: 0, armor: 1, wrecked: {roll: .16}});
      wreck.damageZones = {front: .6, rear: .8, left: .8, right: .6};
      this.wreck = wreck;
    }
  }

  get stepId() { return this.definition.steps[this.progress]; }
  get complete() { return this.progress === this.definition.steps.length; }
  get scoreMultiplier() { return 0; }
  get diff() {
    return this.controlCourseId === 'race' ? {...super.diff, autoShift: false, engineBlow: false} : super.diff;
  }

  resetCar(s, speed = 0) {
    const elapsed = this.state.stageTimeSec;
    this._resetStageDriving();
    Object.assign(this.state, {s, prevS: s, lateral: 0, prevLateral: 0, speedMph: speed,
      status: 'racing', countdown: 0, stageTimeSec: elapsed});
    if (this.controlCourseId === 'scrapdome' && speed > 0) {
      // Aim along the approach to the middle of the ramp.
      const from = this.course.at(s), to = this.course.at(this.course.features.ramps[0].start + 22);
      this.state.headingError = Math.atan2(to.x - from.x, to.z - from.z) - from.heading;
    }
    this.steeringTurn = 0;
  }

  advanceStep(expected) {
    if (this.stepId !== expected) return false;
    this.progress++;
    const bend = raceBends[this.stepId];
    if (bend) this.resetCar(bend.start);
    if (this.stepId === 'shift-up') this.resetCar(2100);
    if (this.stepId === 'leave-car') this.resetCar(103);
    if (this.stepId === 'rear-weapon') this.state.opponents = [];
    if (this.stepId === 'moving-target') {
      this.resetCar(this.stageStart);
      this.state.combat.cooldowns.crossbow = 0;
      this.targetTravel = 0;
      const moving = {...this.wreck, wrecked: null, combatWrecking: false,
        combatWreckTimer: 0, combatWreckSite: null, armor: this.wreck.maxArmor,
        damageZones: {front: 0, rear: 0, left: 0, right: 0}};
      this.state.opponents = [moving];
      this.moveTarget(0);
    }
    this.emit({controlCourseStep: expected});
    return true;
  }

  openYard() {
    if (this.stepId !== 'open-yard' || !this.state.paused) return false;
    this.yardOpen = true;
    return this.advanceStep('open-yard');
  }

  closeYard() {
    if (!this.yardOpen) return false;
    this.yardOpen = false;
    return this.advanceStep('close-yard');
  }

  weaponAction(action) {
    if (this.controlCourseId !== 'weapons' || this.state.paused) return false;
    if (action === 'weapon:bomb' && this.stepId === 'rear-weapon' && this.fireWeapon('oil')) {
      this.selectedWeapon = 'oil';
      return this.advanceStep('rear-weapon');
    }
    if (action === 'weapon:star' && this.stepId === 'change-weapon' && this.selectedWeapon === 'oil') {
      this.selectedWeapon = 'crossbow';
      return this.advanceStep('change-weapon');
    }
    if (action === 'weapon:crossbow' && this.selectedWeapon === 'crossbow' &&
        ['wreck', 'moving-target'].includes(this.stepId)) return this.fireWeapon('crossbow');
    return false;
  }

  moveTarget(dt) {
    // A shuttle makes another pass whenever the player needs it. Its native
    // projectile collider sees the same motion and heading as the renderer.
    const moving = this.state.rival;
    this.targetTravel += dt * 8;
    const phase = this.targetTravel % 24;
    const forward = phase < 12;
    const sign = forward ? 1 : -1;
    Object.assign(moving, {prevS: moving.s, prevLateral: moving.lateral,
      s: 119 + (forward ? phase : 24 - phase), lateral: -1,
      speedMph: 8 / .44704, headingError: sign > 0 ? 0 : Math.PI});
  }

  step(dt) {
    const s = this.state;
    if (!Number.isFinite(dt) || dt <= 0 || s.paused || this.complete || s.status !== 'racing') return;
    if (dt > .05) {
      super.step(dt);
      return;
    }
    s.stageTimeSec += dt;
    if (this.controlCourseId === 'weapons') {
      this.stepWeapons(dt);
      return;
    }

    const before = {gear: s.gear, speed: s.speedMph, airborne: s.airborne, boost: s.boost};
    const enterOrLeave = this.stepId === 'leave-car' || this.stepId === 'enter-car';
    const onFoot = enterOrLeave && stepFootTransition(this, dt);
    if (!onFoot) {
      this._drive(dt);
      this._jump(s, dt);
    }
    if (this.controlCourseId === 'race') this.stepRace(before, dt);
    else this.stepScrapdome(before, dt);
  }

  stepRace(before, dt) {
    const s = this.state, step = this.stepId;
    const bend = raceBends[step];
    if (bend) {
      if (s.input.steer > .05 && s.speedMph > 5) this.steeringTurn -= s.yawVelocity * dt;
      if (s.s >= bend.end && this.steeringTurn >= rightTurn && !s.offRoad) {
        this.advanceStep(step);
      } else if (s.s >= bend.end || s.offRoad || s.s < bend.start - 6) {
        this.resetCar(bend.start);
      }
    } else if (step === 'accelerate' && s.input.throttle > 0 && s.speedMph >= 18) {
      this.advanceStep(step);
    } else if (step === 'brake' && s.input.brake > 0 && before.speed > 0 && s.speedMph === 0) {
      this.advanceStep(step);
    } else if ((step === 'shift-up' && s.gear > before.gear) || (step === 'shift-down' && s.gear < before.gear)) {
      this.advanceStep(step);
    } else if (step === 'boost' && s.boosting && s.boost < before.boost) {
      this.advanceStep(step);
    } else if (s.offRoad && step !== 'brake') {
      this.resetCar(step === 'accelerate' ? this.stageStart : 2100);
    }
  }

  stepScrapdome(before, dt) {
    const s = this.state, step = this.stepId;
    if (step === 'ramp' && s.airborne && s.airHeight >= .2 && s._jumpOrigin?.rampId === 'ramp-0') {
      this.advanceStep(step);
    } else if (step === 'air-turn' && before.airborne && s.airborne && s.airHeight >= .2 && s.input.steer > .05) {
      this.steeringTurn -= s.yawVelocity * dt;
      if (this.steeringTurn >= rightTurn) this.advanceStep(step);
    } else if (step === 'leave-car' && s.onFoot) {
      this.advanceStep(step);
    } else if (step === 'enter-car' && !s.onFoot) {
      this.advanceStep(step);
    }
    if (['ramp', 'air-turn'].includes(this.stepId) && !s.airborne &&
        (s.s > this.course.features.ramps[0].end + 10 || Math.abs(s.lateral) > 15 ||
          s.s < this.stageStart - 6)) {
      this.resetCar(this.stageStart, 24);
    }
  }

  stepWeapons(dt) {
    const combat = this.state.combat;
    const hits = combat.hits;
    if (this.stepId === 'moving-target' && this.state.rival) this.moveTarget(dt);
    tickImpactCooldowns(this, dt);
    for (const id of Object.keys(combat.cooldowns)) combat.cooldowns[id] = Math.max(0, combat.cooldowns[id] - dt);
    combat.bursts = combat.bursts.filter(burst => (burst.age += dt) < COMBAT_TUNING.effects.lifetime);
    stepProjectiles(this, dt);
    stepHazards(this, dt);
    if (combat.hits > hits && ['wreck', 'moving-target'].includes(this.stepId)) this.advanceStep(this.stepId);
  }
}
