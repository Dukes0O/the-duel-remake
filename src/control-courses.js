import {prepareFootPracticeStep, startFootPractice, stepFootPractice} from './control-course-foot.js';
import {startFlightPractice, prepareFlightPracticeStep} from './control-course-flight.js';
import {stepHazards} from './arsenal/hazards.js';
import {Duel} from './game.js';
import {SCRAPDOME_VENUE} from './arena/venues.js';
import {stepProjectiles, tickImpactCooldowns} from './combat-projectiles.js';
import {stepFootTransition} from './onfoot-transition.js';
import {WEAPON_IDS} from './weapon-upgrades.js';
import {COMBAT_TUNING} from './wasteland-tuning.js';

export const CONTROL_COURSES = Object.freeze({
  race: {name: 'A race', steps: [
    'accelerate', 'brake', 'first-bend', 'second-bend', 'shift-up', 'shift-down', 'boost', 'camera', 'pause', 'help',
  ]},
  scrapdome: {name: 'The Scrapdome', steps: ['ramp', 'air-turn', 'leave-car', 'enter-car', 'open-yard', 'close-yard']},
  weapons: {name: 'Weapons from the car', steps: ['wreck', 'rear-weapon', 'star-shield', 'moving-target']},
  foot: {name: 'On foot', steps: ['foot-walk', 'foot-sprint', 'foot-turn', 'look-up', 'look-down',
    'sidestep', 'foot-jump', 'use-crate', 'belt-draw', 'foot-aim', 'foot-fire', 'belt-stow', 'foot-enter']},
  heli: {name: 'The helicopter', steps: ['heli-liftoff', 'heli-hover', 'heli-landing', 'heli-tilt',
    'heli-yaw', 'heli-carry', 'heli-pour', 'heli-autopilot', 'heli-view']},

});

const raceBends = {
  'first-bend': {start: 20, end: 110},
  'second-bend': {start: 1880, end: 1960},
};
const rightTurn = .08; // radians of actual steering, excluding the road's own curvature
const seed = 2207;

export class ControlCourse extends Duel {
  constructor(id, flags) {
    // Use the normal equipment in practice even with other Preview switches off.
    super({seed, featureFlags: {enabled: name => name === 'arsenal' || (id === 'foot' && name === 'belt') ||
      (id === 'heli' && name === 'helicopter') || flags.enabled(name)}});
    this.controlCourseId = id;
    this.definition = CONTROL_COURSES[id];
    this.progress = 0;
    this.yardOpen = false;
    this.steeringTurn = 0;
    this.openedOverlay = null;
    if (id === 'heli') {
      this.flight = startFlightPractice(this);
      prepareFlightPracticeStep(this);
      return;
    }
    if (id === 'race') {
      this.startCampaign({seed, difficulty: 'pro', opponentCount: 0});
      this.state.traffic = [];
      this.stageStart = 0;
    } else {
      this.state.mode = 'wasteland';
      this.state.wastelandGateDiscovered = true;
      this._loadArena(SCRAPDOME_VENUE, 'last-car-rolling', ['weapons', 'foot'].includes(id) ? [{car: this.state.car}] : []);
      Object.assign(this.state.arena, {phase: 'fight', timeLimitSec: null});
      this.stageStart = id === 'scrapdome' ? this.course.features.ramps[0].start - 30 : 104;
    }
    this.resetCar(this.stageStart, id === 'scrapdome' ? 24 : 0);
    if (id === 'foot') startFootPractice(this);
    if (id === 'weapons') {
      this.state.weaponLoadout = WEAPON_IDS.map(id => id === 'bomb' ? 'oil' : id);
      this.weaponTargetStart = this.stageStart + 15;
      const wreck = this.state.rival;
      Object.assign(wreck, {s: 123, prevS: 123, lateral: -1, prevLateral: -1, speedMph: 0,
        headingError: 0, wrecked: {roll: .16}});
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
    this.rampThrottleUsed = false;
  }

  advanceStep(expected) {
    if (!expected || this.stepId !== expected) return false;
    this.progress++;
    this.openedOverlay = null;
    const bend = raceBends[this.stepId];
    if (bend) this.resetCar(bend.start);
    if (this.stepId === 'shift-up') this.resetCar(2100);
    if (this.stepId === 'leave-car') this.resetCar(103);
    if (this.stepId === 'rear-weapon') {
      this.state.opponents = [];
      this.state.combat.cooldowns.oil = 0;
    }
    if (this.stepId === 'star-shield') this.state.combat.cooldowns.star = 0;
    if (this.stepId === 'moving-target') {
      this.resetCar(this.stageStart);
      this.state.combat.cooldowns.crossbow = 0;
      this.weaponTargetStart = this.stageStart + 15;
      this.targetTravel = 0;
      const moving = {...this.wreck, wrecked: null, combatWrecking: false,
        combatWreckTimer: 0, combatWreckSite: null, armor: this.wreck.maxArmor,
        damageZones: {front: 0, rear: 0, left: 0, right: 0}};
      this.state.opponents = [moving];
      this.moveTarget(0);
    }
    if (this.controlCourseId === 'foot' && !this.complete) prepareFootPracticeStep(this);
    if (this.flight && !this.complete) prepareFlightPracticeStep(this);
    this.emit({controlCourseStep: expected});
    return true;
  }

  skipStep() {
    const step = this.stepId;
    if (step === 'accelerate' && this.state.speedMph <= 0) this.resetCar(this.stageStart, 18);
    if (step === 'shift-up' && this.state.gear === 0) this.state.gear = 1;
    if (step === 'enter-car' && this.state.onFoot) {
      Object.assign(this.state, {onFoot: false, fighter: null, fighterInput: {}, footPresentation: null});
    }
    if (step === 'belt-draw') this.footBeltAction('draw');
    if (step === 'foot-enter') {
      Object.assign(this.state, {onFoot: false, fighter: null, fighterInput: {}, footPresentation: null});
    }
    return this.advanceStep(step);
  }

  visitOverlay(overlay, open) {
    if (this.stepId !== overlay) return false;
    if (open) { this.openedOverlay = overlay; return false; }
    return this.openedOverlay === overlay && this.advanceStep(overlay);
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

  fireWeapon(weapon) {
    if (this.controlCourseId !== 'weapons' || this.complete || !super.fireWeapon(weapon)) return false;
    if (weapon === 'oil') this.advanceStep('rear-weapon');
    if (weapon === 'star') this.advanceStep('star-shield');
    if (weapon === 'ufo' && this.state.rival) {
      // Keep the next shot available after a real UFO hop moves the parked car.
      this.weaponTargetStart = this.state.s + 15;
      if (this.stepId === 'moving-target') {
        this.targetTravel = 0;
        this.moveTarget(0);
      } else {
        Object.assign(this.wreck, {s: this.weaponTargetStart, prevS: this.weaponTargetStart,
          lateral: this.state.lateral - 1, prevLateral: this.state.lateral - 1});
      }
    }
    return true;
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
      s: this.weaponTargetStart + (forward ? phase : 24 - phase), lateral: this.state.lateral - 1,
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

    if (this.controlCourseId === 'foot') {
      stepFootPractice(this, dt);
      return;
    }
    const before = {gear: s.gear, speed: s.speedMph, airborne: s.airborne, boost: s.boost, onFoot: s.onFoot};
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
    if (step === 'ramp' && !before.airborne && s.input.throttle > 0) this.rampThrottleUsed = true;
    if (step === 'ramp' && this.rampThrottleUsed && s.airborne && s.airHeight >= .2 && s._jumpOrigin?.rampId === 'ramp-0') {
      this.advanceStep(step);
    } else if (step === 'air-turn' && before.airborne && s.airborne && s.airHeight >= .2 && s.input.steer > .05) {
      this.steeringTurn -= s.yawVelocity * dt;
      if (this.steeringTurn >= rightTurn) this.advanceStep(step);
    } else if (step === 'leave-car' && s.onFoot) {
      this.advanceStep(step);
    } else if (step === 'enter-car' && before.onFoot && !s.onFoot) {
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
    const step = this.stepId;
    const target = this.state.rival;
    let crossbowHit = false;
    if (this.stepId === 'moving-target' && this.state.rival) this.moveTarget(dt);
    tickImpactCooldowns(this, dt);
    combat.shield = Math.max(0, combat.shield - dt);
    this.state.invulnerableSec = Math.max(0, this.state.invulnerableSec - dt);
    for (const id of Object.keys(combat.cooldowns)) combat.cooldowns[id] = Math.max(0, combat.cooldowns[id] - dt);
    combat.bursts = combat.bursts.filter(burst => (burst.age += dt) < COMBAT_TUNING.effects.lifetime);
    stepProjectiles(this, dt, victim => { if (victim === target) crossbowHit = true; });
    stepHazards(this, dt);
    if (crossbowHit && ['wreck', 'moving-target'].includes(step)) this.advanceStep(step);
  }
}
