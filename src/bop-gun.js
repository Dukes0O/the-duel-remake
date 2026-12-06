import {isTownEnemy} from './world/jobs/night-1-walk.js';
import {sweepObstacle} from './collision.js';
import {damageRaider} from './raiders.js';
import {cpuCrewFighters, damageCpuCrewFighter} from './crew-gear/cpu-crews.js';
import {hostile} from './combat-teams.js';
import {fightImpact} from './fight-stop.js';
import {FOOT_FIGHT_RULE, footFightBody} from './world/jobs/foot-fight-rule.js';

const tune = FOOT_FIGHT_RULE.bop;
const size = {halfWidth: .11, halfLength: .11, height: .16};
const between = (a,b,t) => ({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});

export function bopHand(fighter) {
  const yaw = fighter.yaw || 0;
  return {x: fighter.x + Math.sin(yaw)*.24 + Math.cos(yaw)*.18, y: fighter.y + 1.35,
    z: fighter.z + Math.cos(yaw)*.24 - Math.sin(yaw)*.18};
}

function tell(duel, cue, position) {
  duel.emit({arenaTell: {id: cue, cue, position: {...position}}});
}

export function firstFootContact(duel, start, end, reach) {
  const {state,course} = duel, world = state.arena?.worldJob;
  const grid = world?.solidGrid, people = new Map(), fallen = new Set();
  const add = (actor, kind, at = actor?.position ?? actor) => {
    if (!actor) return;
    const id = actor.id;
    if (actor.knockedDown || actor.health === 0 || actor.launch || world?.fallenPeople?.[id]?.knockedDown) {
      fallen.add(id);
      return;
    }
    if (fallen.has(id) || people.has(id)) return;
    people.set(id, {actor, kind, solid: footFightBody(id, at, actor.radius ?? FOOT_FIGHT_RULE.bodyRadius)});
  };
  for (const {actor,fighter} of cpuCrewFighters(duel)) {
    add(fighter, hostile(duel,state,actor) ? 'hostile-crew' : 'crew');
  }
  for (const zone of state.raids?.zones ?? []) for (const raider of zone.raiders) add(raider,'raider');
  for (const foe of world?.actors ?? []) {
    if (foe.footFightKind || foe.brandAsh || foe.riderCrew || foe.ambushKey) add(foe,'opponent');
  }
  for (const person of grid?.people ?? []) add(person,'friend');
  for (const person of grid?.walkPeople ?? world?.storyPeople ?? [])
    add(person,isTownEnemy(person.id) ? 'town-enemy' : 'friend',grid?.walkPose?.(person.id)?.position ?? person.position ?? person);
  let first = null;
  function test(solid, person = null) {
    const hit = sweepObstacle(start,end,solid,0,size);
    if (hit && (!first || hit.t < first.t)) first = {t: hit.t, person};
  }
  const from = state.fighter.s ?? state.s;
  // The road and walking grids can both contain the same person's collision shape.
  // Resolve their hit against the one standing body so a second copy cannot absorb the weight.
  for (const solid of course.obstaclesNear(from-reach,from+reach)) {
    if (!people.has(solid.id) && !fallen.has(solid.id)) test(solid);
  }
  for (const solid of (grid?.walking ?? grid)?.near?.(start.x,start.z,end.x,end.z,.15) ?? []) {
    if (!people.has(solid.id) && !fallen.has(solid.id)) test(solid);
  }
  for (const person of people.values()) test(person.solid,person);
  return first;
}

function hitPerson(duel, person, at) {
  const {state} = duel, {actor,kind} = person, world=state.arena?.worldJob;
  if (kind === 'friend' || kind === 'crew') {
    const injury = {personId:actor.id, cause:'blow', item:'bop-gun', damage:tune.damage,
      position:{...at}, at:state.stageTimeSec};
    if (kind === 'crew') damageCpuCrewFighter(duel,actor,injury.damage,{owner:'player',source:'bop-gun'});
    else {
      world.friendlyBlows ??= {};
      const previous = world.friendlyBlows[actor.id];
      world.friendlyBlows[actor.id] = {...injury, blows:(previous?.blows ?? 0)+1,
        totalDamage:(previous?.totalDamage ?? 0)+injury.damage};
    }
    duel.emit({personInjured:injury});
    duel._callout('FRIEND HURT',1.2);
  } else if (actor.footFightKind) {
    // The chapter's shared fight rule owns health, endings, impact holds and poses.
    world.bopHit = actor.id;
  } else {
    const source = {owner:'player',source:'bop-gun'};
    let body = actor;
    if (kind === 'town-enemy') {
      world.fallenPeople ??= {};
      body = world.fallenPeople[actor.id] ??= {health:tune.townEnemyHealth};
    }
    // Road crews outside the chapter fights use a one-point health scale.
    const damage = actor.riderCrew ? tune.roadCrewDamage : tune.damage;
    if (kind === 'hostile-crew') {
      if (!damageCpuCrewFighter(duel,actor,damage,source)) return;
    } else if (kind === 'raider') {
      if (!damageRaider(duel,actor,damage,source)) return;
    } else {
      body.health = Math.max(0,body.health-damage);
      if (body.health < 1e-8) Object.assign(body,{health:0,knockedDown:true,fellAt:state.stageTimeSec,approachTarget:null});
    }
    body.bopStaggerUntil = state.stageTimeSec+tune.staggerSeconds;
    const hit = {type:body.health>0?'footEnemyHit':'footEnemyDown',id:actor.id,health:body.health,
      position:{...at},cause:'bop-gun'};
    duel.emit({fightImpact:fightImpact(hit),[hit.type]:hit});
  }
  tell(duel,'bop.hit',at);
}

export function stepBopGun(duel, dt, pressed, direction) {
  const {state} = duel, weapons = state.footWeapons, hand = bopHand(state.fighter);
  let shot = weapons.bop;
  const fired = !shot && !!pressed;
  if (fired) {
    shot = weapons.bop = {phase:'out',point:{...hand},direction,distance:0,elapsed:0};
    tell(duel,'bop.shot',hand);
  }
  if (!shot) return false;
  if (shot.phase === 'out') {
    const step = Math.min(tune.reach-shot.distance,dt*tune.speed);
    const end = {x:shot.point.x+shot.direction.x*step,y:shot.point.y+shot.direction.y*step,
      z:shot.point.z+shot.direction.z*step};
    const hit = firstFootContact(duel,shot.point,end,tune.reach);
    shot.point = hit ? between(shot.point,end,hit.t) : end;
    shot.distance += step*(hit?.t ?? 1);
    if (hit || shot.distance >= tune.reach-1e-8) {
      if (hit?.person) hitPerson(duel,hit.person,shot.point);
      shot.phase='reel'; shot.end={...shot.point}; shot.elapsed=0;
    }
  } else {
    if (shot.elapsed === 0) tell(duel,'bop.reel',shot.point);
    shot.elapsed += dt;
    const share = Math.min(1,shot.elapsed/tune.reelSeconds);
    shot.point = between(shot.end,hand,share);
    if (share >= 1) weapons.bop=null;
  }
  return fired;
}
