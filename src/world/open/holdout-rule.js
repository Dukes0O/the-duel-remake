// RADIO-HOLDOUT-RULE. A hold-out: waves of riders come at one heart, and the player keeps it standing until the last
// wave breaks (docs/story/the-radio.md, section 5; the card's Design section).
// The rule reads no graphics. It owns the heart's bar, the waves and the breath, where every rider is and what he
// does, the lamps, the pick-ups and the end. Its caller owns the bodies, the weapons and the drawing, and reports each
// step through `view`:
//   car {x, z}, carWrecked, onFoot, player {x, z}, knockedOut,
//   hits [{id, damage}] (already scaled by holdoutPowers), relit [lamp index], mending (the wrench or the hammer held),
//   favours [{people, km}] (peoples who owe a favour), foods [food id eaten], move(rider, from, to) (optional solids).
// It steps in thirtieths of a second whatever dt it is given, and every draw is a named draw from the seed.
// A rider whose order is 'waiting' has not yet set off: he is not in the place, so the caller draws none of them and
// can hit none of them.
// Nothing here is saved. Its caller is Home Ground's raid in waves (RADIO-HOLDOUT-HOME), behind `scablands-radio`.
import {makeRng} from '../../rng.js';
import {FOOT_FIGHT_RULE} from '../jobs/foot-fight-rule.js';
import {HOLDOUT as H, HOLDOUT_RIDERS, HOLDOUT_GROUPS, HOLDOUT_PICKUPS, HOLDOUT_CUES, MISS_PELL_CARDS} from './content/holdouts.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const cue = name => ({type: 'holdoutCue', cue: name});
const footTune = difficulty => FOOT_FIGHT_RULE.difficulty[difficulty] ?? FOOT_FIGHT_RULE.difficulty.medium;
const EPSILON = 1e-6;

export const HOLDOUT_PICKUP_KINDS = Object.freeze(Object.keys(HOLDOUT_PICKUPS));

// A named draw: the same seed and name always give the same numbers, whatever else has been drawn.
export function holdoutDraw(seed, name) {
  let hash = 2166136261 ^ (seed >>> 0);
  for (const ch of name) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  return makeRng(hash >>> 0);
}

// A heart may stand in several parts with one bar (Home Ground's coop and store): `place.hearts`. Every distance is
// to the nearer part's edge, and a rider goes for the nearer part.
const heartsOf = holdout => holdout.place.hearts?.length ? holdout.place.hearts : [holdout.place.heart];
const edge = (heart, point) => Math.max(0, gap(point, heart) - (heart.radius ?? 0));
function nearestHeart(holdout, point) {
  const hearts = heartsOf(holdout);
  if (hearts.length === 1) return hearts[0];
  return hearts.reduce((best, heart) => edge(heart, point) < edge(best, point) - EPSILON ? heart : best);
}

// How far a point is from the heart's edge.
export function fromHeart(holdout, point) {
  return edge(nearestHeart(holdout, point), point);
}

function outward(holdout, point, fallbackYaw = 0) {
  const heart = nearestHeart(holdout, point), far = gap(point, heart);
  return far > EPSILON ? {x: (point.x - heart.x) / far, z: (point.z - heart.z) / far}
    : {x: Math.sin(fallbackYaw), z: Math.cos(fallbackYaw)};
}

// A point `metres` out from the heart's edge, on the line through `point`.
function besideHeart(holdout, point, metres, fallbackYaw) {
  const heart = nearestHeart(holdout, point), dir = outward(holdout, point, fallbackYaw), out = (heart.radius ?? 0) + metres;
  return {x: heart.x + dir.x * out, z: heart.z + dir.z * out};
}

function approachOf(holdout, id) {
  return holdout.place.approaches.find(way => way.id === id) ?? holdout.place.approaches[0];
}

// `waves` (optional) is a caller's own run of the group's rows, as Home Ground's raid brings rows after its first wave;
// `place.bar` (optional) is a place's own bar.
// `firstHorn` (optional) is how long before the first horn, a breath, as after Home Ground's first wave.
export function createHoldout({seed, group, difficulty = 'medium', place, id = 'holdout', waves = null, firstHorn = 0}) {
  const table = HOLDOUT_GROUPS[group];
  if (!table) throw new Error(`Unknown hold-out group: ${group}`);
  if (!place?.heart || !place.approaches?.length) throw new Error('A hold-out needs a heart and at least one approach.');
  if (waves && (!waves.length || waves.some(row => !row.length || row.some(kind => !HOLDOUT_RIDERS[kind]))))
    throw new Error('A hold-out\'s own waves need riders of known kinds.');
  const level = table.waves[difficulty] ? difficulty : 'medium', bar = place.bar ?? H.bar[level];
  return {
    id, seed: seed >>> 0, group, difficulty: level, place, waves: waves ?? table.waves[level], bar, heart: bar,
    tick: 0, carry: 0, seconds: 0,
    wave: -1, horn: null, nextHorn: Math.max(0, firstHorn), waveEnded: null, breath: firstHorn > 0,
    riders: [],
    lamps: (place.lamps ?? []).map((lamp, index) => ({index, x: lamp.x, z: lamp.z, lit: true, smother: 0})),
    ground: [], stack: Object.fromEntries(HOLDOUT_PICKUP_KINDS.map(kind => [kind, 0])), over: {},
    crates: 0, friend: null, favourSpent: false, foods: [],
    pinned: false, pinFor: 0, shove: null, turnedHome: false,
    outcome: null, endedAt: null, settled: null,
  };
}

// What the pick-ups give, for the caller to apply until the fight ends.
export function holdoutPowers(holdout) {
  const s = holdout.stack, over = holdout.over;
  return {
    carTakes: .75 ** s.plate,                     // share of each knock the car takes
    // 1.5, 2, 2.5: the first is the arsenal's own spiked ram, so the caller uses this in place of the car's own
    // spiked bonus, never on top of it.
    ram: s.spikes ? 1 + .5 * s.spikes : 1,
    spiked: s.spikes > 0,
    rockets: s.rockets,                          // rockets more than the launcher carries
    flame: 1 + s.oil / 3,                        // the brand and the Hand Flamer
    tinCan: !!over.tinCan, hedgehog: !!over.hedgehog, fireworks: !!over.fireworks,
    fullOfPie: !!over.fullOfPie, torch: !!over.torch,
    friend: holdout.friend,
    foods: [...holdout.foods],                   // power foods eaten here last until the fight ends
  };
}

export function holdoutStatus(holdout) {
  return {wave: holdout.wave + 1, waves: holdout.waves.length, heart: holdout.heart, bar: holdout.bar,
    breath: holdout.breath, nextHornIn: holdout.wave < holdout.waves.length - 1 && holdout.waveEnded !== null
      ? Math.max(0, holdout.nextHorn - holdout.seconds) : null,
    lampsLit: holdout.lamps.filter(lamp => lamp.lit).length, outcome: holdout.outcome};
}

const out = rider => rider.gone !== null;
const started = (holdout, rider) => holdout.seconds + EPSILON >= rider.setOff;
const leaving = rider => rider.retreat || rider.home || rider.crate;
const anyLit = holdout => holdout.lamps.some(lamp => lamp.lit);

function copy(holdout) {
  return {...holdout, riders: holdout.riders.map(row => ({...row})), lamps: holdout.lamps.map(row => ({...row})),
    ground: [...holdout.ground], stack: {...holdout.stack}, over: {...holdout.over}, foods: [...holdout.foods]};
}

function soundHorn(h, events) {
  const k = h.wave + 1, kinds = h.waves[k], last = k === h.waves.length - 1, ways = h.place.approaches;
  const rng = holdoutDraw(h.seed, `${h.id}/wave-${k}/approach`);
  const first = rng.int(0, ways.length - 1);
  // A wave of five or more comes by two approaches when the place has them.
  const second = kinds.length >= 5 && ways.length > 1 ? (first + 1 + rng.int(0, ways.length - 2)) % ways.length : first;
  const heart = h.place.heart, start = (heart.radius ?? 0) + H.startMetres;
  kinds.forEach((kind, index) => {
    const row = HOLDOUT_RIDERS[kind], way = ways[index % 2 ? second : first];
    const dir = {x: Math.sin(way.yaw), z: Math.cos(way.yaw)}, lane = ((index % 3) - 1) * 4;
    // An approach may name where its riders set off (`from`); otherwise they start on a ring round the heart.
    const base = way.from ?? {x: heart.x + dir.x * start, z: heart.z + dir.z * start};
    const position = {x: base.x + dir.z * lane, z: base.z - dir.x * lane};
    const health = row.health(h.difficulty);
    h.riders.push({id: `${h.id}/${k}/${index}`, kind, wave: k, body: row.body, look: row.look ?? null,
      name: row.name ?? null, approach: way.id, position, yaw: way.yaw + Math.PI, health, maxHealth: health,
      setOff: h.seconds + H.hornLead + H.spreadSeconds * index / kinds.length,
      order: 'waiting', crate: false, grab: 0, backOff: null, strike: null, strikeWait: 0, throwWait: 0,
      pushing: false, shoveFor: 0, ramOnce: false, waited: 0, retreat: false, home: false, leavingFor: 0,
      dropped: false, gone: null, via: 0, heldBack: null, stuck: 0});
  });
  h.wave = k; h.horn = h.seconds; h.waveEnded = null; h.breath = false;
  h.nextHorn = h.horn + H.longestWave;   // the latest it can be; a wave broken sooner brings it forward
  events.push({type: 'holdoutHorn', wave: k, approach: ways[first].id, approaches: [...new Set([ways[first].id, ways[second].id])],
    last}, cue(HOLDOUT_CUES.horn));
  if (h.group === 'water-men') events.push({type: 'holdoutCard', speaker: 'Miss Pell',
    line: MISS_PELL_CARDS[Math.min(k, MISS_PELL_CARDS.length - 1)]});
}

// `view.move` may stop a rider short (a wall) and may answer `back` (a wall that held a ram): he backs off to that point
// before he goes on. A rider who makes almost no way counts the time, for a place's give-up time.
function moveRider(h, rider, target, speed, view, stopAt = 0, face = null) {
  const from = rider.position, far = gap(from, target);
  if (far <= stopAt + EPSILON) { rider.stuck = 0; return true; }
  const step = Math.min(far - stopAt, speed * H.tick), yaw = Math.atan2(target.x - from.x, target.z - from.z);
  let to = {x: from.x + Math.sin(yaw) * step, z: from.z + Math.cos(yaw) * step};
  if (view.move) {
    const moved = view.move(rider, from, to, target);
    if (moved) {
      to = moved;
      if (moved.back) rider.heldBack = {x: moved.back.x, z: moved.back.z};
    }
  }
  rider.position = {x: to.x, z: to.z};
  rider.yaw = face ?? yaw;
  rider.stuck = gap(from, rider.position) < step * .2 ? rider.stuck + H.tick : 0;
  return gap(rider.position, target) <= stopAt + 1e-3;
}

const VIA_METRES = .75;
const wayIn = way => way.via ?? [];
const facing = (h, point) => { const heart = nearestHeart(h, point); return Math.atan2(heart.x - point.x, heart.z - point.z); };

function hurtHeart(h, damage, events, why, id) {
  if (!(damage > 0)) return;
  h.heart = Math.max(0, h.heart - damage);
  events.push({type: 'holdoutHeart', damage, why, id});
}

function nearestLitLamp(h, point) {
  return h.lamps.filter(lamp => lamp.lit).sort((a, b) => gap(point, a) - gap(point, b) || a.index - b.index)[0] ?? null;
}

function carNear(h, view) {
  return view.car && fromHeart(h, view.car) <= H.shove.carMetres ? view.car : null;
}

function strikeAtHeart(h, rider, events) {
  const kind = FOOT_FIGHT_RULE.kinds[HOLDOUT_RIDERS[rider.kind].foot], tune = footTune(h.difficulty);
  if (rider.strikeWait > 0) { rider.strikeWait = Math.max(0, rider.strikeWait - H.tick); return; }
  if (rider.strike === null) { rider.strike = FOOT_FIGHT_RULE.strikeWindup; return; }
  rider.strike -= H.tick;
  if (rider.strike > EPSILON) return;
  hurtHeart(h, kind.damage * tune.damage, events, 'pry', rider.id);
  rider.strike = null; rider.strikeWait = tune.recoverySeconds;
}

function stepRider(h, rider, view, events) {
  if (out(rider) || !started(h, rider)) return;
  const row = HOLDOUT_RIDERS[rider.kind], way = approachOf(h, rider.approach);
  rider.pushing = false;
  if (leaving(rider)) {
    rider.order = rider.crate ? 'away' : 'home';
    rider.leavingFor += H.tick;
    rider.heldBack = null;
    // Out the way he came in, then away along his approach; with no way in, straight out from the heart.
    if (rider.via > 0) {
      if (moveRider(h, rider, wayIn(way)[rider.via - 1], row.mps, view, VIA_METRES)) rider.via--;
      return;
    }
    if (wayIn(way).length) {
      const dir = {x: Math.sin(way.yaw), z: Math.cos(way.yaw)};
      moveRider(h, rider, {x: rider.position.x + dir.x * 400, z: rider.position.z + dir.z * 400}, row.mps, view);
      return;
    }
    const dir = outward(h, rider.position, way.yaw), heart = h.place.heart;
    moveRider(h, rider, {x: heart.x + dir.x * 400, z: heart.z + dir.z * 400}, row.mps, view);
    return;
  }
  if (rider.heldBack) {
    rider.order = 'held';
    // A back-off that a wall stops is over.
    if (moveRider(h, rider, rider.heldBack, H.backOffMps, view, 0, facing(h, rider.position)) || rider.stuck > .5)
      rider.heldBack = null;
    return;
  }
  // A place's walls hold a rider who makes no way for its give-up time, and he turns for home.
  if (h.place.giveUpSeconds && rider.stuck + EPSILON >= h.place.giveUpSeconds) {
    rider.retreat = true; rider.stuck = 0;
    events.push({type: 'holdoutGaveUp', id: rider.id});
    shed(h, rider, events);
    return;
  }
  if (rider.via < wayIn(way).length) {
    rider.order = 'come';
    if (moveRider(h, rider, wayIn(way)[rider.via], row.mps, view, VIA_METRES)) rider.via++;
    return;
  }
  if (row.smothers && anyLit(h)) {
    rider.order = 'lamp'; rider.strike = null;
    const lamp = nearestLitLamp(h, rider.position);
    moveRider(h, rider, lamp, row.mps, view, FOOT_FIGHT_RULE.lamp.smotherReach * .75);
    return;
  }
  if (row.lamps && anyLit(h) && rider.waited + EPSILON < H.waitSeconds) {
    // The Ash Men's riders and throwers keep off until the last lamp is out, or until their patience runs out, so a
    // lamp lit again and again cannot hold them off for ever.
    rider.order = 'wait'; rider.waited += H.tick;
    const heart = h.place.heart, outAt = (heart.radius ?? 0) + H.waitMetres;
    moveRider(h, rider, {x: heart.x + Math.sin(way.yaw) * outAt, z: heart.z + Math.cos(way.yaw) * outAt}, row.mps, view);
    return;
  }
  const car = row.does === 'shove' && !rider.ramOnce ? carNear(h, view) : null;
  if (car) {
    rider.order = 'shove'; rider.backOff = null;
    rider.pushing = moveRider(h, rider, car, row.mps, view, H.shove.contactMetres);
    // A shove that pins nothing is given up after a while, and he rams the heart once before trying again.
    rider.shoveFor = h.pinned ? 0 : rider.shoveFor + H.tick;
    if (rider.shoveFor + EPSILON >= H.shove.giveUpSeconds) { rider.ramOnce = true; rider.shoveFor = 0; }
    return;
  }
  if (row.does === 'grab') {
    rider.order = 'grab';
    if (!moveRider(h, rider, besideHeart(h, rider.position, H.contactMetres, way.yaw), row.mps, view)) return;
    rider.grab += H.tick;
    if (rider.grab + EPSILON >= H.grabSeconds) {
      rider.crate = true; rider.grab = 0;
      events.push({type: 'holdoutGrab', id: rider.id});
    }
    return;
  }
  if (row.does === 'ram' || row.does === 'shove') {
    rider.order = 'ram';
    if (rider.backOff) {
      const heart = nearestHeart(h, rider.position);
      if (moveRider(h, rider, rider.backOff, H.backOffMps, view, 0,
        Math.atan2(heart.x - rider.position.x, heart.z - rider.position.z)) || rider.stuck > .5) rider.backOff = null;
      return;
    }
    if (!moveRider(h, rider, besideHeart(h, rider.position, H.contactMetres, way.yaw), row.mps, view)) return;
    hurtHeart(h, row.ram, events, 'ram', rider.id);
    events.push({type: 'holdoutRam', id: rider.id, damage: row.ram});
    rider.backOff = besideHeart(h, rider.position, H.backOffMetres, way.yaw);
    rider.ramOnce = false;
    return;
  }
  const kind = FOOT_FIGHT_RULE.kinds[row.foot];
  if (row.does === 'throw') {
    rider.order = 'throw';
    if (!moveRider(h, rider, besideHeart(h, rider.position, kind.throws.reach * .9, way.yaw), row.mps, view)) return;
    if (rider.throwWait > 0) { rider.throwWait = Math.max(0, rider.throwWait - H.tick); return; }
    hurtHeart(h, kind.throws.damage * footTune(h.difficulty).damage, events, 'sack', rider.id);
    rider.throwWait = kind.throws.cooldown;
    return;
  }
  // A wrecker, or a smotherer with no lamp left, pries at the heart.
  rider.order = 'pry';
  if (!moveRider(h, rider, besideHeart(h, rider.position, kind.reach * .9, way.yaw), row.mps, view)) {
    rider.strike = null;
    return;
  }
  strikeAtHeart(h, rider, events);
}

function dropOnGround(h, kind, at, events, extra = {}) {
  const item = {id: `${h.id}/drop/${h.ground.length}/${kind}/${h.tick}`, kind, x: at.x, z: at.z, ...extra};
  h.ground.push(item);
  events.push({type: 'holdoutDrop', kind, at: {x: at.x, z: at.z}});
}

// A rider beaten off sheds what he carries, wrecked or turning for home, once: a plate torn off, the spikes, the oil.
function shed(h, rider, events) {
  if (rider.dropped) return;
  rider.dropped = true;
  const row = HOLDOUT_RIDERS[rider.kind], drops = [...row.drops];
  if (row.spikes && holdoutDraw(h.seed, `${rider.id}/spikes`).chance(H.spikesChance)) drops.push('spikes');
  drops.forEach((kind, index) => dropOnGround(h, kind,
    {x: rider.position.x + (index - (drops.length - 1) / 2) * 1.2, z: rider.position.z}, events));
}

function wreck(h, rider, events) {
  rider.health = 0; rider.gone = 'wrecked'; rider.order = 'wrecked'; rider.pushing = false;
  events.push({type: 'holdoutWrecked', id: rider.id, kind: rider.kind});
  if (rider.crate) {
    rider.crate = false;
    events.push({type: 'holdoutCrateSaved', id: rider.id});
  }
  shed(h, rider, events);
}

function applyHits(h, hits, events) {
  const share = h.place.retreat ?? H.retreat[h.difficulty];
  for (const hit of hits ?? []) {
    const rider = h.riders.find(row => row.id === hit.id);
    if (!rider || out(rider) || !started(h, rider) || !(hit.damage > 0)) continue;
    rider.health = Math.max(0, rider.health - hit.damage);
    if (rider.health <= 0) wreck(h, rider, events);
    else if (!rider.name && !rider.retreat && rider.health <= rider.maxHealth * share) {
      rider.retreat = true;
      events.push({type: 'holdoutRetreat', id: rider.id});
      shed(h, rider, events);
    }
  }
}

function stepLamps(h, events) {
  const reach = FOOT_FIGHT_RULE.lamp.smotherReach;
  for (const lamp of h.lamps) {
    if (!lamp.lit) continue;
    const at = h.riders.some(rider => !out(rider) && rider.order === 'lamp' && gap(rider.position, lamp) <= reach + EPSILON);
    if (!at) { lamp.smother = 0; continue; }
    lamp.smother += H.tick;
    if (lamp.smother + EPSILON < FOOT_FIGHT_RULE.lamp.smotherSeconds) continue;
    lamp.lit = false; lamp.smother = 0;
    events.push({type: 'holdoutLampOut', lamp: lamp.index});
  }
}

function stepShove(h, view, events) {
  const pushers = h.riders.filter(rider => !out(rider) && rider.pushing);
  h.shove = pushers.length && view.car ? (() => {
    const heart = nearestHeart(h, view.car), far = gap(view.car, heart) || 1;
    return {x: (heart.x - view.car.x) / far, z: (heart.z - view.car.z) / far, mps: H.shove.mps, by: pushers.map(r => r.id)};
  })() : null;
  h.pinned = !!(h.shove && fromHeart(h, view.car) <= H.shove.pinMetres);
  if (!h.pinned) { h.pinFor = 0; return; }
  h.heart = Math.max(0, h.heart - H.shove.perSecond * H.tick);
  h.pinFor += H.tick;
  if (h.pinFor + EPSILON < 1) return;
  h.pinFor = Math.max(0, h.pinFor - 1);
  events.push({type: 'holdoutHeart', damage: H.shove.perSecond, why: 'pin', id: h.shove.by[0]});
}

function stepMend(h, view) {
  if (!view.mending || !view.onFoot || !view.player || fromHeart(h, view.player) > H.mend.reach) return;
  h.heart = Math.min(h.bar, h.heart + H.mend.perSecond * H.tick);
}

function take(h, item, events) {
  const kind = item.kind, rule = HOLDOUT_PICKUPS[kind];
  h.ground = h.ground.filter(row => row !== item);
  const count = ++h.stack[kind];
  events.push({type: 'holdoutTaken', kind, count}, cue(HOLDOUT_CUES.pickup));
  if (kind === 'pie') events.push({type: 'holdoutPie'});
  if (kind === 'rockets') events.push({type: 'holdoutRockets', rockets: count});
  if (kind === 'whistle' && !h.favourSpent) {
    h.favourSpent = true; h.friend = item.people;
    events.push({type: 'holdoutFavour', people: item.people});
  }
  if (rule.third && count === H.most) {
    h.over[rule.third] = true;
    events.push({type: 'holdoutThird', kind, moment: rule.third}, cue(HOLDOUT_CUES.third));
  }
}

function stepPickups(h, view, events) {
  const car = !view.onFoot && !view.carWrecked && view.car ? view.car : null;
  const player = view.onFoot && view.player ? view.player : null;
  for (const item of [...h.ground]) {
    const rule = HOLDOUT_PICKUPS[item.kind];
    if (h.stack[item.kind] >= (rule.most ?? H.most)) continue;   // a fourth is left lying
    const byCar = car && rule.taken !== 'foot' && gap(item, car) <= H.pickReach.car;
    const byFoot = player && rule.taken !== 'car' && gap(item, player) <= H.pickReach.foot;
    if (byCar || byFoot) take(h, item, events);
  }
}

function stepGone(h, events) {
  for (const rider of h.riders) {
    if (out(rider) || !started(h, rider) || !leaving(rider)) continue;
    if (fromHeart(h, rider.position) <= H.goneMetres && rider.leavingFor + EPSILON < H.leavingSeconds) continue;
    rider.gone = 'fled'; rider.order = 'gone';
    if (rider.crate) {
      hurtHeart(h, h.bar * H.crateShare, events, 'crate', rider.id);
      events.push({type: 'holdoutCrateLost', id: rider.id});
    }
  }
}

function friendsCrate(h, view, events) {
  if (h.heart >= h.bar * H.friendsCrate.below) return;
  const way = approachOf(h, h.riders.findLast(rider => rider.wave === h.wave)?.approach);
  const heart = h.place.heart, inside = (heart.radius ?? 0) + H.friendsCrate.metres;
  const at = h.place.crate ?? {x: heart.x - Math.sin(way.yaw) * inside, z: heart.z - Math.cos(way.yaw) * inside};
  const side = {x: Math.cos(way.yaw) * H.friendsCrate.spread / 2, z: -Math.sin(way.yaw) * H.friendsCrate.spread / 2};
  events.push({type: 'holdoutCrate', at: {x: at.x, z: at.z}, number: h.crates + 1}, cue(HOLDOUT_CUES.pickup));
  dropOnGround(h, 'rockets', {x: at.x + side.x, z: at.z + side.z}, events);
  dropOnGround(h, 'pie', {x: at.x - side.x, z: at.z - side.z}, events);
  const owed = h.crates === 0 && (view.favours ?? []).filter(row => row.km <= H.friendsCrate.favourKm)
    .sort((a, b) => a.km - b.km || String(a.people).localeCompare(String(b.people)))[0];
  if (owed) dropOnGround(h, 'whistle', {x: at.x + side.x * 3, z: at.z + side.z * 3}, events, {people: owed.people});
  h.crates++;
}

function stepWaves(h, view, events) {
  if (h.wave < 0) return;
  const last = h.wave === h.waves.length - 1, since = h.seconds - h.horn;
  if (last && !h.turnedHome && since + EPSILON >= H.longestWave) {
    // The last wave has no next: at its 68 s every rider still standing, from any wave, turns for home.
    h.turnedHome = true;
    for (const rider of h.riders) if (!out(rider)) { rider.home = true; rider.backOff = null; rider.strike = null; }
    events.push({type: 'holdoutTurnHome'});
  }
  if (h.waveEnded !== null) return;
  const broken = h.riders.filter(rider => rider.wave === h.wave).every(out);
  if (broken && since + EPSILON >= H.shortestWave) {
    h.waveEnded = h.seconds;
    events.push({type: 'holdoutWaveBroken', wave: h.wave}, cue(HOLDOUT_CUES.broken));
    if (!last) {
      h.breath = true;
      h.nextHorn = h.seconds + H.breathSeconds;
      friendsCrate(h, view, events);
    }
    return;
  }
  if (since + EPSILON < H.longestWave || last) return;
  h.waveEnded = h.seconds;
  h.nextHorn = h.seconds;
  friendsCrate(h, view, events);
}

function finish(h, outcome, events, settled = null) {
  h.outcome = outcome; h.endedAt = h.seconds; h.settled = settled; h.breath = false; h.shove = null; h.pinned = false;
  events.push({type: 'holdoutOver', outcome, settled}, cue(outcome === 'won' ? HOLDOUT_CUES.won : HOLDOUT_CUES.lost));
}

function tick(h, view, events) {
  h.tick += 1;
  h.seconds = h.tick * H.tick;
  if (h.wave < h.waves.length - 1 && h.seconds + EPSILON >= h.nextHorn) soundHorn(h, events);
  for (const rider of h.riders) stepRider(h, rider, view, events);
  stepLamps(h, events);
  stepShove(h, view, events);
  stepMend(h, view);
  stepPickups(h, view, events);
  stepGone(h, events);
  if (h.heart <= 0) return finish(h, 'lost', events, 'heart');
  stepWaves(h, view, events);
  const lastHorn = h.wave === h.waves.length - 1 ? h.horn : null;
  if (lastHorn !== null && h.seconds - lastHorn + EPSILON >= H.shortestWave && h.riders.every(out)) finish(h, 'won', events);
}

// The caller's inputs that are moments (hits, relit lamps, foods, a knock-out) land once, before the clock moves.
export function stepHoldout(holdout, view = {}, dt = 0) {
  if (!holdout || holdout.outcome) return {holdout, events: []};
  const h = copy(holdout), events = [];
  applyHits(h, view.hits, events);
  for (const index of view.relit ?? []) {
    const lamp = h.lamps[index];
    if (lamp && !lamp.lit) { lamp.lit = true; lamp.smother = 0; events.push({type: 'holdoutLampLit', lamp: index}); }
  }
  for (const food of view.foods ?? []) if (!h.foods.includes(food)) h.foods.push(food);
  if (view.knockedOut && view.onFoot) {
    // The fight is settled at that moment, as Home Ground's sneaks rule settles a raid.
    const near = h.riders.some(rider => !out(rider) && started(h, rider) && rider.health > 0 &&
      fromHeart(h, rider.position) <= H.knockoutMetres);
    finish(h, near ? 'lost' : 'won', events, 'knockout');
    return {holdout: h, events};
  }
  h.carry += Math.max(0, Number.isFinite(dt) ? dt : 0);
  while (h.carry + EPSILON >= H.tick && !h.outcome) {
    h.carry = Math.max(0, h.carry - H.tick);
    tick(h, view, events);
  }
  return {holdout: h, events};
}
