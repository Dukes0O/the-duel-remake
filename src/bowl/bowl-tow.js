// BOWL-TOW, insane mode only: every show truck's tow hook on G, the thing on its cable and what it pays when
// the truck drags it into the crowd. Fixed step, from the state and the driver's inputs alone: no DOM, graphics
// or storage. The towed thing follows the truck's own track, so the rule is one over positions the truck has
// already been, not a second piece of physics.
import {BOOST} from '../config.js';
import {BOWL_FLOOR, BOWL_STADIUM} from './bowl-course.js';
import {TOW_LENGTH, signedAngle, truckPoint} from './bowl-hook.js';
import {insaneNight} from './bowl-insane.js';
import {outsideGateAt, terraceHeight} from './bowl-outside.js';

export const TOW_RULES = Object.freeze({
  // The fight's own reach and bite (src/bowl/bowl-hook.js hookMarker).
  reach: 25, arc: Math.PI / 3, flySeconds: .3, missSeconds: .6,
  reelMps: 10, snagSeconds: 1, snagStretch: 8, restSeconds: .5, trailStep: .5, trailMost: 200,
  // A show truck settles near 50 mph on this floor (BOWL_FLOOR); the weight keeps this share of it.
  topMph: 50, dragMphPerSec: 40, share: Object.freeze({car: .9, bus: .7, truck: .6}),
  points: Object.freeze({car: 150, bus: 300, truck: 500}),
  bonusScrap: 300,
});

export const TOW_CUES = Object.freeze({fire: 'bowl.tow.fire', bite: 'bowl.tow.bite', snap: 'bowl.tow.snap',
  letgo: 'bowl.tow.letgo', delivered: 'bowl.crowd.delivered', bonus: 'bowl.tow.bonus', drag: 'bowl.tow.drag'});

// The scrape of the thing on the cable, once every 1.8 seconds while it is being dragged along. Call once a frame.
export function createTowDragSound(play) {
  let next = 0, last = null;
  return state => {
    const tow = state?.bowlTow, thing = tow?.phase === 'towing' ? tow.things[tow.id] : null;
    const clock = state?.bowlNight?.clock ?? 0;
    const moving = !!thing && !!last && last.id === tow.id && Math.hypot(thing.x - last.x, thing.z - last.z) > .02;
    last = thing ? {id: tow.id, x: thing.x, z: thing.z} : null;
    if (!thing) next = 0;
    else if (moving && !state.paused && (clock >= next || next - clock > 2)) { play(TOW_CUES.drag); next = clock + 1.8; }
  };
}

const newTow = () => ({phase: 'idle', held: false, id: null, kind: null, time: 0, length: TOW_LENGTH,
  trail: [], snag: 0, rest: 0, tip: null, origin: null, things: {}, delivered: [], capMph: null, pullIn: false});

export function prepareTow(duel, night) {
  const state = duel.state;
  if (insaneNight(state) && night.event.type !== 'scrapasaurus') state.bowlTow = newTow();
  else delete state.bowlTow;
}

const kindOf = prop => prop.sourceKind === 'bowlBus' || prop.sourceKind === 'bowlRv' ? 'bus' : 'car';

// A bus under another bus holds the pile up; the hook takes the pile's top bus first.
function underAnother(state, prop, props) {
  if (!prop.bowlCrushGroup || prop.bowlStackBase != null) return false;
  if (state.crushedProps.includes(prop.id)) return false;
  return props.some(other => other.bowlCrushGroup === prop.bowlCrushGroup && other.bowlStackBase != null &&
    !state.crushedProps.includes(other.id));
}

// The floor's cars and buses and the car park's cars. The course is built fresh for every event, and the tow moves
// a prop by moving it there, as Last Truck Rolling already moves the junk cars it rams.
const propsOf = course => [...course.features.crushables, ...course.features.bowl.outside.parking];
// The thing the id names, when it is a truck or a parked car that has a place in the state.
const actorOf = (state, id) => id.startsWith('rival-') ? state.opponents[+id.slice(6)]
  : id.startsWith('traffic-') ? state.traffic[+id.slice(8)] : null;

// Everything on the floor or in the car park that is not driving, with where it is now. The burning stacks
// stay, and so do the Long Jump's own buses, which that event measures.
export function towTargets(duel) {
  const state = duel.state, course = duel.course, tow = state.bowlTow, list = [];
  const props = course.features.crushables;
  for (const prop of propsOf(course)) {
    if (prop.sourceKind === 'bowlBurningHeap' || prop.id.startsWith('bowl-long-bus-') || underAnother(state, prop, props)) continue;
    list.push({id: prop.id, kind: kindOf(prop), x: prop.x, y: prop.y, z: prop.z, heading: prop.heading ?? 0});
  }
  state.traffic.forEach((car, index) => {
    if (!car.bowlParked || car.alive === false) return;
    const at = course.groundAt(car.s, car.lateral);
    list.push({id: `traffic-${index}`, kind: 'car', x: at.x, y: at.y + (car.airHeight || 0), z: at.z, heading: at.heading});
  });
  (state.bowlNight.event.rivals ?? []).forEach((entry, index) => {
    const truck = state.opponents[index];
    if (!entry.out || !truck) return;
    const at = truckPoint(course, truck);
    list.push({id: `rival-${index}`, kind: 'truck', rival: entry.id, x: at.x, y: at.y - 1.15, z: at.z, heading: at.heading});
  });
  return list.filter(thing => !tow.delivered.includes(thing.id));
}

// The nearest thing within the hook's reach and ahead of the nose, or null.
export function towMark(duel) {
  const state = duel.state, from = truckPoint(duel.course, state);
  let best = null;
  for (const thing of towTargets(duel)) {
    const dx = thing.x - from.x, dz = thing.z - from.z, distance = Math.hypot(dx, thing.y - from.y, dz);
    if (distance > TOW_RULES.reach || Math.abs(signedAngle(Math.atan2(dx, dz) - from.heading)) > TOW_RULES.arc) continue;
    if (!best || distance < best.distance) best = {...thing, distance};
  }
  return best;
}

// Whether a point is inside the Spine or the stand wall. The gates and the crowd ramp are openings.
export function towBlocked(course, point, hint) {
  const {s, lateral} = course.nearest(point.x, point.z, hint);
  if (lateral < -(BOWL_FLOOR.wallOffset - .5)) return point.y < BOWL_STADIUM.spineHeight - .05;
  const outside = course.features.bowl.outside;
  if (lateral <= outside.wall - .5 || lateral >= outside.wall + .5) return false;
  const phase = course.phase(s), ramp = course.features.bowl.crowdRamp;
  if (outsideGateAt(outside, phase)) return false;
  if (ramp && Math.abs(phase - ramp.s) <= ramp.halfWidth + ramp.flank) return false;
  return point.y < course.groundAt(s, outside.wall - 1).y + BOWL_STADIUM.wallHeight - .05;
}

function crosses(course, from, to, hint) {
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z)));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (towBlocked(course, {x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t,
      z: from.z + (to.z - from.z) * t}, hint)) return true;
  }
  return false;
}

// Write where a thing is now to whatever the game draws and collides it by.
function place(duel, id, at) {
  const state = duel.state, course = duel.course;
  const road = course.nearest(at.x, at.z, at.s ?? state.s);
  const ground = course.groundAt(road.s, road.lateral).y;
  const lift = Math.max(0, at.y - ground);
  const actor = actorOf(state, id);
  if (!actor) {
    const prop = propsOf(course).find(entry => entry.id === id);
    // A pile's top bus leaves its pile when it is hooked, so crushing the pile no longer flattens it.
    if (prop) Object.assign(prop, {x: at.x, y: Math.max(ground, at.y), z: at.z, heading: at.heading, s: road.s,
      off: road.lateral, lateral: road.lateral, prevS: road.s, prevLateral: road.lateral, knock: null,
      speedMph: 0, pushVelocity: 0, bowlCrushGroup: undefined, bowlHooked: true, bowlMoved: true});
  } else {
    actor.s = actor.prevS = road.s; actor.lateral = actor.prevLateral = road.lateral;
    actor.airHeight = actor.prevAirHeight = lift; actor.groundHeight = ground; actor._jumpY = null;
    actor.airborne = false; actor.speedMph = 0; actor.pushVelocity = 0; actor.knock = null;
    actor.bowlTowed = actor.contactExempt = true;
    actor.headingError = signedAngle(at.heading - course.at(road.s).heading);
  }
  Object.assign(state.bowlTow.things[id] ??= {}, {x: at.x, y: Math.max(ground, at.y), z: at.z, heading: at.heading,
    s: road.s, lateral: road.lateral, ground});
}

// On the terraces: beyond the stand wall and up on the deck, not in a gate's tunnel under it.
export function inTheCrowd(course, thing) {
  const outside = course.features.bowl.outside;
  return !!thing && thing.lateral > outside.wall + .5 && thing.lateral <= outside.back &&
    thing.y >= terraceHeight(outside, thing.lateral) - .8;
}

function emit(duel, phase, what) {
  duel.emit({bowlTow: {phase, what}, bowlTowCue: TOW_CUES[phase]});
}

// What is under a thing: the floor, or the terraces, whose deck also runs over a gate's tunnel.
function restHeight(course, thing) {
  const deck = inTheCrowd(course, thing) ? terraceHeight(course.features.bowl.outside, thing.lateral) : 0;
  return Math.max(deck, course.groundAt(thing.s, thing.lateral).y);
}

// A thing let go in the air, or frozen there by a go reset, is set down on what is under it.
function setDown(duel, id) {
  const thing = duel.state.bowlTow.things[id];
  if (!thing) return;
  const rest = restHeight(duel.course, thing);
  if (thing.y > rest + .05) place(duel, id, {...thing, y: rest});
}

function free(duel) {
  const tow = duel.state.bowlTow;
  // Off the cable a thing is solid again, where it lies.
  if (tow.id) {
    if (tow.phase === 'towing') setDown(duel, tow.id);
    const thing = actorOf(duel.state, tow.id) ?? propsOf(duel.course).find(entry => entry.id === tow.id);
    if (thing) { delete thing.bowlTowed; delete thing.contactExempt; delete thing.bowlHooked; }
  }
  Object.assign(tow, {phase: 'idle', id: null, kind: null, time: 0, trail: [], snag: 0, rest: 0, tip: null,
    length: TOW_LENGTH, capMph: null, pullIn: false});
}

export function releaseTow(duel, phase = 'letgo') {
  const tow = duel.state.bowlTow;
  if (!tow || tow.phase === 'idle') return;
  if (tow.phase !== 'missing') emit(duel, phase, tow.kind);
  free(duel);
}

// A thing that has stopped on the terraces has been delivered to the crowd: once for each thing.
function deliver(duel, night, id, kind, hooks) {
  const state = duel.state, tow = state.bowlTow;
  if (tow.delivered.includes(id)) return;
  tow.delivered.push(id);
  const index = id.startsWith('rival-') ? +id.slice(6) : null;
  const entry = index == null ? null : night.event.rivals[index];
  const rival = entry?.id ?? null;
  const points = hooks.score({type: 'towDelivery', points: TOW_RULES.points[kind]});
  duel.emit({bowlDelivered: {what: kind, points, rival}, bowlTowCue: TOW_CUES.delivered});
  night.event.trickPopups = [{notice: 'INTO THE CROWD!', detail: `+${points}`, at: night.clock}];
  // Big Mo asks for a bonus only in a night that has one left to pay, and never for a truck knocked out up there.
  const bonus = kind === 'truck' && !entry.downedInStands && !night.towBonus && !night.towBonusPaid;
  const big = kind === 'bus' && propsOf(duel.course).find(prop => prop.id === id)?.sourceKind;
  const line = kind === 'truck' ? bonus ? `tow.truck.${rival}` : 'tow.again'
    : big === 'bowlRv' ? 'tow.rv' : kind === 'bus' ? 'tow.bus' : 'tow.car';
  hooks.say(duel, line, {once: true});
  if (!bonus) return;
  night.towBonus = night.event.towBonus = {rival, scrap: TOW_RULES.bonusScrap};
  duel.emit({bowlTowBonus: {...night.towBonus}, bowlTowCue: TOW_CUES.bonus});
}

// The cable is pulled out behind the truck's own track: while the thing is farther than the cable's length it
// moves to the oldest place the truck has been, then to the next.
function follow(duel, tow, from, dt) {
  const course = duel.course, thing = tow.things[tow.id];
  const last = tow.trail.at(-1) ?? from;
  if (Math.hypot(from.x - last.x, from.y - last.y, from.z - last.z) >= TOW_RULES.trailStep || !tow.trail.length)
    tow.trail.push({x: from.x, y: from.y - 1.15, z: from.z, heading: from.heading});
  if (tow.trail.length > TOW_RULES.trailMost) tow.trail.shift();
  const stretch = () => Math.hypot(from.x - thing.x, from.z - thing.z);
  let at = {x: thing.x, y: thing.y, z: thing.z, heading: thing.heading, s: thing.s}, moved = 0, caught = false;
  let excess = stretch() - tow.length;
  while (excess > 1e-4 && tow.trail.length) {
    const next = tow.trail[0], dx = next.x - at.x, dz = next.z - at.z, d = Math.hypot(dx, dz);
    const step = Math.min(excess, d);
    const t = d > 1e-6 ? step / d : 1;
    const to = {x: at.x + dx * t, y: at.y + (next.y - at.y) * t, z: at.z + dz * t,
      heading: d > .05 ? Math.atan2(dx, dz) : at.heading, s: at.s};
    if (crosses(course, at, to, at.s)) { caught = true; break; }
    at = to; moved += step;
    if (t >= 1 - 1e-6) tow.trail.shift();
    excess = Math.hypot(from.x - at.x, from.z - at.z) - tow.length;
    if (step <= 1e-6) break;
  }
  // A thing in the air with a slack cable falls to what is under it.
  if (!moved) {
    const road = course.nearest(at.x, at.z, at.s);
    const rest = restHeight(course, {s: road.s, lateral: road.lateral, y: at.y});
    if (at.y > rest) at.y = Math.max(rest, at.y - 9 * dt);
  }
  place(duel, tow.id, at);
  tow.snag = caught || stretch() > tow.length + TOW_RULES.snagStretch ? tow.snag + dt : 0;
  tow.rest = moved < .01 && Math.abs(duel.state.speedMph) < 1 ? tow.rest + dt : 0;
}

// One fixed step, after the show's own observers. `hooks` holds the night's score and caption functions.
export function stepTow(duel, night, dt, hooks) {
  const state = duel.state, tow = state.bowlTow;
  if (!tow) return;
  const down = !!state.input.tow, press = down && !tow.held;
  tow.held = down;
  const from = truckPoint(duel.course, state);
  tow.origin = from;
  if (state.combatWrecking) { releaseTow(duel); return; }
  if (press) {
    if (tow.phase !== 'idle') {
      const id = tow.id, kind = tow.kind;
      const there = tow.phase === 'towing' && tow.pullIn && inTheCrowd(duel.course, tow.things[id]);
      releaseTow(duel);
      if (there) deliver(duel, night, id, kind, hooks);
      return;
    }
    const mark = towMark(duel);
    Object.assign(tow, {phase: mark ? 'flying' : 'missing', time: 0, id: mark?.id ?? null, kind: mark?.kind ?? null,
      start: {x: from.x, y: from.y, z: from.z},
      aim: mark ? {x: mark.x, y: mark.y + .6, z: mark.z}
        : {x: from.x + Math.sin(from.heading) * 15, y: from.y, z: from.z + Math.cos(from.heading) * 15}});
    emit(duel, 'fire', tow.kind);
  }
  if (tow.phase === 'idle') return;
  tow.time += dt;
  if (tow.phase === 'flying' || tow.phase === 'missing') {
    const seconds = tow.phase === 'flying' ? TOW_RULES.flySeconds : TOW_RULES.missSeconds;
    const out = tow.phase === 'flying' ? Math.min(1, tow.time / seconds) : Math.sin(Math.PI * Math.min(1, tow.time / seconds));
    const base = tow.phase === 'flying' ? tow.start : from;
    tow.tip = {x: base.x + (tow.aim.x - base.x) * out, y: base.y + (tow.aim.y - base.y) * out, z: base.z + (tow.aim.z - base.z) * out};
    if (tow.time + 1e-8 < seconds) return;
    const thing = tow.phase === 'flying' ? towTargets(duel).find(entry => entry.id === tow.id) : null;
    if (!thing) { free(duel); return; }
    place(duel, thing.id, thing);
    Object.assign(tow, {phase: 'towing', time: 0, trail: [], snag: 0, rest: 0,
      length: Math.max(TOW_LENGTH, Math.hypot(from.x - thing.x, from.z - thing.z)),
      // A thing already lying in the crowd has not been pulled there until it has been out of it.
      pullIn: !inTheCrowd(duel.course, tow.things[thing.id])});
    emit(duel, 'bite', tow.kind);
    return;
  }
  tow.length = Math.max(TOW_LENGTH, tow.length - TOW_RULES.reelMps * dt);
  follow(duel, tow, from, dt);
  const thing = tow.things[tow.id];
  if (!inTheCrowd(duel.course, thing)) tow.pullIn = true;
  tow.tip = {x: thing.x, y: thing.y + .6, z: thing.z};
  // The weight on the cable: the truck eases down to the share of its speed it keeps; nitro lifts it as ever.
  tow.capMph = TOW_RULES.topMph * TOW_RULES.share[tow.kind];
  const cap = state.boosting ? tow.capMph * BOOST.topSpeedMult : tow.capMph;
  if (state.speedMph > cap) state.speedMph = Math.max(cap, state.speedMph - TOW_RULES.dragMphPerSec * dt);
  if (tow.snag >= TOW_RULES.snagSeconds) {
    releaseTow(duel, 'snap');
    hooks.say(duel, 'tow.snapped');
    return;
  }
  if (tow.rest >= TOW_RULES.restSeconds && tow.pullIn && inTheCrowd(duel.course, thing)) {
    const id = tow.id, kind = tow.kind;
    releaseTow(duel);
    deliver(duel, night, id, kind, hooks);
  }
}
