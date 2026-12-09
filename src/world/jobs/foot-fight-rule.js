import {RIDER_RULE} from './rider-rule.js';
import {canUseFrom} from './steps/reach.js';

const sack = Object.freeze({reach: 8, damage: 24, flightSeconds: 1, radius: 1.4, cooldown: 3.2});
export const FOOT_FIGHT_RULE = Object.freeze({
  kinds: Object.freeze({
    'ash-smotherer': Object.freeze({pace: 3.2, health: 80, reach: 1.2, damage: 25, throws: null}),
    'night-2-scout': Object.freeze({pace: 2.4, health: 40, reach: 1.2, damage: 25, throws: null}),
    'night-2-pursuer': Object.freeze({pace: 3.2, health: 80, reach: 1.2, damage: 25, throws: null}),
    'night-2-wash-crew': Object.freeze({pace: RIDER_RULE.crewMps, health: 40, reach: 1.2, damage: 20, throws: null}),
    'ash-searcher': Object.freeze({pace: 3.2, health: 40, reach: 1.2, damage: 16, throws: null}),
    'home-sneak': Object.freeze({pace: 3, run: 5.2, health: 40, reach: 1.2, damage: 15, fixedDamage: true, throws: null}),
    'ash-thrower': Object.freeze({pace: 3.5, health: 40, reach: 1.2, damage: 20, throws: sack}),
    // RADIO-HOLDOUT-RULE: a Road Rat on foot with a crowbar. He goes for the hold-out's heart rather than the player
    // (src/world/open/holdout-rule.js gives his orders).
    'wrecker': Object.freeze({pace: 3.2, health: 60, reach: 1.2, damage: 20, throws: null}),
  }),
  difficulty: Object.freeze({
    easy: Object.freeze({damage: 1.1, recoverySeconds: 1.05}),
    medium: Object.freeze({damage: 1.3, recoverySeconds: .72}),
    hard: Object.freeze({damage: 1.35, recoverySeconds: .55}),
  }),
  bodyRadius: .4,
  bodyHeight: 1.8,
  strikeWindup: .5,
  bop: Object.freeze({reach: 6, speed: 22, reelSeconds: .82, damage:14, staggerSeconds:.5,
    townEnemyHealth:40, roadCrewDamage:1/3}),
  taser: Object.freeze({reach:1.35, damage:0, stunSeconds:3, rechargeSeconds:8, sparkSeconds:.16}),
  handFlamer: Object.freeze({damagePerSecond:40}),
  brand: Object.freeze({damage: 20, reach: 1.75, halfArc: Math.PI / 2.6, cooldown: .6}),
  warmth: Object.freeze({reach: 3, healthPerSecond: 14}),
  down: Object.freeze({seconds: 2.5, notice: 'You are knocked out. Your night ends here.'}),
  // clearSeconds: with the lamp lit and every attacker down, the lamp counts as held after this long.
  // Kyle, 4 December 2026, after his own try: lighting the lamp again from its ring, out of the smotherer's reach,
  // stays. "It's not a cheat because the lamp relights, but then he puts it out", and the other clocks end the fight.
  lamp: Object.freeze({deadline: 90, smotherSeconds: 4, smotherReach: 2, guardReach: 19, clearSeconds: 2}),
});

export function footFallProgress(actor, now) {
  if (!actor?.knockedDown) return 0;
  const t = Number.isFinite(actor.fellAt) ? Math.max(0, Math.min(1,(now-actor.fellAt)/.32)) : 1;
  return t*t*(3-2*t);
}

export function friendlyFlinch(world, id) {
  const blow = world?.friendlyBlows?.[id];
  return blow ? Math.max(0, 1 - (world.clockSec - blow.at) / .8) : 0;
}

const R = FOOT_FIGHT_RULE;
const STRIKE_CUES = Object.freeze({noticeReach: 5, missSeconds: 2, hurtBelow: 40, rearmAbove: 60, hurtSeconds: 3});
const at = value => value?.position ?? value;
export const footFightGap = (a, b) => a && b
  ? Math.hypot(a.x - b.x, (a.y ?? 0) - (b.y ?? 0), a.z - b.z) : Infinity;
const countDown = (remaining, dt) => Math.max(0, remaining - dt);

export function createFootFight(foes) {
  return {swingWait: 0, strikeCues: {}, men: Object.fromEntries(foes.map(({id, kind}) =>
    [id, {kind, health: R.kinds[kind].health, strike: null, attackWait: 0, ash: null, throwWait: 0}]))};
}

export const isCarriedFootFighter = step => step?.kind === 'night-1-carried' || step?.kind === 'night-2-carried';

export function stepCarriedFootFighter(step, state, _view, dt = 0) {
  const elapsed = (state.elapsed ?? 0) + dt;
  const complete = elapsed + 1e-9 >= R.down.seconds;
  const requests = complete ? [{type: 'brandRecovery', place: step.hearth, step}] : [];
  return {state: {elapsed}, complete, requests};
}

export function warmFootFighter(fighter, health, sources, walkingGrid, dt) {
  if (!fighter?.position || fighter.knockedDown || !Number.isFinite(health) || health <= 0 ||
      !Number.isFinite(fighter.maxHealth)) return health;
  const {reach, healthPerSecond} = R.warmth;
  return sources.some(source => canUseFrom(fighter.position, source, reach, walkingGrid))
    ? Math.min(fighter.maxHealth, health + healthPerSecond * dt) : health;
}

export function footFightBody(id, position, radius = R.bodyRadius) {
  const {x, y, z} = position;
  return {id, x, y, z, kind: 'person', shape: 'ellipse', heading: 0, halfX: radius, halfZ: radius,
    height: R.bodyHeight, minY: y, maxY: y + R.bodyHeight, verticalClearance: true};
}

// A fighter hanging on the lantern is exposed around its own post. Other cover still counts.
function meleeTarget(id, position, onPost) {
  return position && onPost?.id === id ? {position, useSolidId: onPost.useSolidId} : position;
}

function brandAim(view, fighter, men, swinging) {
  let nearest = R.brand.reach, noticeGap = Infinity, target, reason, reachable = 0;
  const origin = fighter.position;
  const noticeReach = swinging ? STRIKE_CUES.noticeReach : R.brand.reach;
  const arc = Math.cos(R.brand.halfArc);
  for (const enemy of view.ashMen ?? []) {
    const point = at(enemy), gap = footFightGap(origin, point);
    if (!(men[enemy.id]?.health > 0) || gap > noticeReach) continue;
    const bearing = Math.atan2(point.x - origin.x, point.z - origin.z);
    if (Math.cos(bearing - (fighter.yaw ?? 0)) < arc) continue;
    // Use the same line to judge a hit and explain a miss, including the exception for a man on a post.
    const reach = gap <= R.brand.reach ? R.brand.reach : noticeReach;
    const clear = canUseFrom(origin, meleeTarget(enemy.id, point, view.onPost), reach, view.walkingGrid);
    if (clear && gap <= R.brand.reach) {
      reachable++;
      if (gap <= nearest) {
        target = enemy;
        nearest = gap;
      }
    } else if (gap < noticeGap) {
      noticeGap = gap;
      reason = clear ? 'far' : 'blocked';
    }
  }
  return {target, reachable, missed: swinging && !target ? reason : undefined};
}

// Combat owns hit points, strike clocks and the fixed endpoints of each sack.
// The job supplies opponents' orders. The arena owns walking and posing.
export function stepFootFight(state, view, orders, dt) {
  const difficulty = R.difficulty[view.difficulty] ?? R.difficulty.medium;
  const fighter = view.onFoot ? view.fighter : null;
  let health = fighter?.health;
  let here = !fighter?.knockedDown && (health === undefined || health > 0) ? fighter?.position : null;
  let brandAshed = false;
  const events = [], requests = [];
  const men = Object.fromEntries(Object.entries(state.men).map(([id, man]) => [id, {...man}]));
  let swingWait = countDown(state.swingWait, dt);
  const brandLive = here && view.brandSeconds > 0;
  const swinging = brandLive && view.brandSwing && swingWait === 0;
  const {target, reachable, missed} = brandLive ? brandAim(view, fighter, men, swinging) : {};
  if (swinging) {
    swingWait = R.brand.cooldown;
    if (target) {
      const man = men[target.id];
      man.health = countDown(man.health, R.brand.damage);
      if (man.health === 0) man.strike = null;
      events.push({type: man.health === 0 ? 'footEnemyDown' : 'footEnemyHit',
        id: target.id, health: man.health, position: {...at(target)}, cue: man.health === 0 ? 'night.ash-man.down' : 'night.lamp.strike'});
    }
  }
  for (const enemy of view.ashMen ?? []) {
    const man = men[enemy.id];
    if (!man) continue;
    const point = at(enemy), kind = R.kinds[man.kind];
    const bopped = view.bopHit === enemy.id;
    const burning = dt > 0 && view.handFlamerHits?.includes(enemy.id);
    man.attackWait = countDown(man.attackWait, dt);
    man.throwWait = countDown(man.throwWait, dt);
    if (man.health > 0 && (bopped || burning)) {
      const damage = bopped ? R.bop.damage : R.handFlamer.damagePerSecond * dt;
      man.health = countDown(man.health, damage);
      if (man.health < 1e-8) man.health = 0;
      if (bopped || man.health === 0) man.strike = null;
      if (bopped) {
        man.attackWait = Math.max(man.attackWait, R.bop.staggerSeconds);
        man.throwWait = Math.max(man.throwWait, R.bop.staggerSeconds);
      }
      events.push({type: man.health === 0 ? 'footEnemyDown' : 'footEnemyHit',
        id: enemy.id, health: man.health, position: {...point}, cause: bopped ? 'bop-gun' : 'hand-flamer',
        cue: !bopped && man.health === 0 ? 'night.ash-man.down' : null});
    }
    if (man.ash) {
      const ash = {...man.ash, remaining: countDown(man.ash.remaining, dt)};
      man.ash = ash.remaining > 0 ? ash : null;
      if (!man.ash) {
        events.push({type: 'footSackLanded', id: enemy.id, position: ash.position, cue: 'night.lamp.sack',
          ...(ash.targetId && {targetId: ash.targetId})});
        if (canUseFrom(ash.position, here, kind.throws.radius, view.walkingGrid)) {
          if (Number.isFinite(health)) health = countDown(health, kind.throws.damage * difficulty.damage);
          brandAshed = true;
        }
      }
    }
    if (health === 0) here = null;
    if (man.health === 0 || enemy.health === 0) continue;
    if (view.stunnedId === enemy.id) {
      man.strike = null;
      continue;
    }
    const inReach = canUseFrom(point, meleeTarget(enemy.id, here, view.onPost), kind.reach, view.walkingGrid);
    if (man.strike !== null) {
      man.strike = countDown(man.strike, dt);
      if (man.strike === 0) {
        man.strike = null;
        man.attackWait = difficulty.recoverySeconds;
        if (inReach && Number.isFinite(health)) {
          const strength = kind.fixedDamage ? view.footDamageScale ?? 1 : difficulty.damage;
          health = countDown(health, kind.damage * strength);
          events.push({type: 'footPlayerHit', id: enemy.id, position: {...here}, cue: 'night.lamp.strike'});
          if (health === 0) here = null;
        }
      }
      continue;
    }
    if (inReach && man.attackWait === 0) {
      man.strike = R.strikeWindup;
      events.push({type: 'footStrikeWindup', id: enemy.id, position: {...point}, target: {...here}, cue: 'arena.tell'});
      continue;
    }
    // A thrower stays at the release point until this sack lands.
    if (man.ash || inReach) continue;
    const order = view.throwTargets?.[enemy.id];
    const throwTarget = order ?? here;
    if (view.throwsEnabled !== false && kind.throws && man.throwWait === 0 &&
        canUseFrom(point, throwTarget, kind.throws.reach, view.walkingGrid)) {
      man.ash = {from: {...point}, position: {...at(throwTarget)}, remaining: kind.throws.flightSeconds,
        flightSeconds: kind.throws.flightSeconds, ...(order && {targetId: order.id})};
      man.throwWait = kind.throws.cooldown;
      events.push({type: 'ashThrow', id: enemy.id, position: man.ash.from, target: man.ash.position});
      continue;
    }
    const place = orders[enemy.id];
    if (place) requests.push({type: 'moveBrandAsh', id: enemy.id, place});
  }
  const cues = state.strikeCues ?? {};
  const hurtArmed = cues.hurtArmed !== false || fighter?.health > STRIKE_CUES.rearmAbove;
  const badlyHurt = here && hurtArmed && fighter.health >= STRIKE_CUES.hurtBelow && health < STRIKE_CUES.hurtBelow;
  // A blow that lands takes the reason for the miss before it off the screen.
  const missSeconds = missed ? STRIKE_CUES.missSeconds : swinging && target ? 0 : countDown(cues.missSeconds ?? 0, dt);
  const hurtSeconds = badlyHurt ? STRIKE_CUES.hurtSeconds : countDown(cues.hurtSeconds ?? 0, dt);
  const strikeCues = {ready: Boolean(here && reachable > 0 && (reachable > 1 || men[target.id].health > 0)),
    missed: missSeconds > 0 ? missed ?? cues.missed : undefined,
    missSeconds: here ? missSeconds : 0,
    hurtSeconds: here ? hurtSeconds : 0,
    hurtArmed: hurtArmed && !badlyHurt};
  const knockedOut = Boolean(fighter && (fighter.knockedDown || health === 0));
  if (knockedOut && !state.knockedOut) events.push({type: 'footKnockout'});
  return {state: {swingWait, men, strikeCues, knockedOut: knockedOut || state.knockedOut},
    events, requests, health, brandAshed, missed};
}
