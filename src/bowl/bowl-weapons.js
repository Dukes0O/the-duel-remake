// Close-range show weapons for the Bowl. Distances are metres and timers are seconds.
import {pilotStep} from '../arena/arena-pilot.js';
import {worldPose} from '../arena/arena-floor.js';
import {applyArmorDamage} from '../combat-armor.js';
import {combatOwnerId} from '../combat-teams.js';
import {outsideGateAt} from './bowl-outside.js';
import {clamp, freshDamageZones} from '../sim-common.js';

export const SHOW_WEAPONS = Object.freeze({
  hammer: {name:'Hammer', reach:4, rest:2.5, cue:'bowl.hammer.rise', picture:'🔨', line:'Swing at a truck in front. A miss holds you still.'},
  // A tap of F spins the player's saw for spinSec, as the hammer and launcher answer a tap (Kyle, 22 November 2026:
  // the saw seemed to do no damage, because a tap cut for one frame).
  saw: {name:'Saw', reach:1.5, spinSec:1, rest:3, cue:'bowl.saw.spin', picture:'⚙', line:'Hold F against a truck to cut. Four seconds of cutting heats the saw.'},
  // Kyle, 22 November 2026: the launcher "could use a bigger range". The player's reach is 6 m on Easy and Medium (it
  // was 4); the rivals' stays 4 m (rivalReach) and Hard keeps 3 m for both. 5 m only moved the Easy careful driver's
  // 10-seed result by chance (60 seeds: 35 wins at 5 m, 34 at 4 m); 6 m measured 40 of 60 (BOWL-LAUNCHER-REACH).
  launcher: {name:'Launcher', reach:6, rivalReach:4, hardReach:3, arc:40 * Math.PI / 180, rest:4, cue:'bowl.launcher.fire', picture:'↗', line:'Throws a truck high into the air. An empty shot hops your own truck.'},
  // BOWL-MISSILE, insane mode only: aimed with the mouse, not F (src/bowl/bowl-missile.js). Rivals carry none.
  missile: {name:'Missile', reach:0, rest:6, cue:'bowl.launcher.fire', picture:'🚀', line:'Look through the sight with the mouse, put a truck in the cross hairs and fire.'},
  horn: {reach:.6, rest:2.5, cue:'bowl.rhino.horn'},
  fire: {reach:6, rest:1, cue:'bowl.dragon.fire'},
});
const RIVALS = {'rust-rhino':'horn','big-kettle':'hammer','tin-lizard':'saw','old-bess':'launcher','dragon-wagon':'fire'};
const TELLS = {easy:.8,medium:.6,hard:.4};
const HAMMER_LEAN = Math.PI / 6;
const EASY_RIVAL_IMPACT_LIMIT = 8;
const EASY_RIVAL_CONTACT_PER_SECOND = 4;
const cue = (duel,id) => duel.emit({bowlWeaponCue:id});

function fit(actor, kind) {
  actor.bowlWeapon = {kind, phase:'ready', time:0, cutSeconds:0};
  actor.damageZones = freshDamageZones();
  delete actor.bowlFlight;
  delete actor.bowlLastHitBy;
  actor.bowlNoSteer=actor.bowlHeldStill=0;
  actor.bowlCut=actor.bowlWasCut=actor.bowlRighting=false;
  delete actor.bowlSawTargetId;
  actor.bowlPose=null;
}

export function prepareShowWeapons(duel, night, choices) {
  const s=duel.state;
  // BOWL-MISSILE: Night 5 of an insane show offers the missile beside the others.
  night.event.weaponChoices = night.insane && night.night === 5 ? [...choices, 'missile'] : [...choices];
  night.event.returnSeconds = null;
  for(const rival of s.opponents) fit(rival,RIVALS[rival.bowlRival]);
  fit(s, null);
  s.bowlWeapon.wallShare = night.cpuDifficulty === 'easy' ? .2 : 1;
  s.status='bowl_weapon_pick';
}

export function chooseShowWeapon(duel, kind) {
  const s=duel.state, event=s.bowlNight?.event;
  if(s.status!=='bowl_weapon_pick' || !event?.weaponChoices?.includes(kind)) return false;
  s.bowlWeapon.kind=kind;
  s.status='countdown';
  cue(duel,'bowl.weapon.pick');
  return true;
}

export function bowlHealthLoss(duel,actor,fraction,owner,side='front',styleHit=true) {
  const removed=applyArmorDamage(duel,actor,'fixed',{amount:fraction*actor.maxArmor,owner,contactFace:side,styleHit});
  if(removed>0) {
    actor.damageZones[side]=Math.min(5,actor.damageZones[side]+5*removed/actor.maxArmor);
    if(owner) actor.bowlLastHitBy=owner;
  }
  return removed;
}

function weaponImpact(duel, actor, fraction, owner, side) {
  const state = duel.state;
  if (actor === state && owner && owner !== 'player' && state.bowlNight?.cpuDifficulty === 'easy') {
    fraction = Math.min(fraction, EASY_RIVAL_IMPACT_LIMIT / actor.maxArmor);
  }
  return bowlHealthLoss(duel, actor, fraction, owner, side);
}

function weaponContact(duel, actor, fraction, owner, side, contactBudget) {
  const remaining = owner === 'player' ? undefined : contactBudget?.get(actor);
  if (remaining === undefined) {
    bowlHealthLoss(duel, actor, fraction, owner, side, false);
    return;
  }
  const underLimit = Math.min(fraction, remaining / actor.maxArmor);
  const lost = bowlHealthLoss(duel, actor, underLimit, owner, side, false);
  contactBudget.set(actor, Math.max(0, remaining - lost));
}

// Measure from the nose to the nearest point on the target truck's oriented body.
export function showTarget(duel, actor, reach, allHits = null, arc = Math.PI) {
  const origin=worldPose(duel,actor), own=duel._vehicleSpec(actor);
  const sx=Math.sin(origin.heading), cz=Math.cos(origin.heading);
  const noseX=origin.x+sx*own.halfLength, noseZ=origin.z+cz*own.halfLength;
  let best=null, closest=Infinity;
  for(const other of [duel.state,...duel.state.opponents]) {
    if(other===actor || other.combatWrecking || other.airHeight>2 || !other.bowlWeapon) continue;
    const p=worldPose(duel,other), dx=p.x-noseX, dz=p.z-noseZ, body=duel._vehicleSpec(other);
    if((p.x-origin.x)*sx+(p.z-origin.z)*cz<=0) continue;
    const sin=Math.sin(p.heading), cos=Math.cos(p.heading);
    const right=dx*cos-dz*sin, forward=dx*sin+dz*cos;
    const rightGap = Math.sign(right) * Math.max(0, Math.abs(right) - body.halfWidth);
    const forwardGap = Math.sign(forward) * Math.max(0, Math.abs(forward) - body.halfLength);
    const distance = Math.hypot(rightGap, forwardGap);
    if (distance > reach) continue;
    const x = rightGap * cos + forwardGap * sin, z = forwardGap * cos - rightGap * sin;
    const angle = distance > 1e-8 ? Math.atan2(x * cz - z * sx, x * sx + z * cz)
      : Math.atan2((p.x - origin.x) * cz - (p.z - origin.z) * sx, (p.x - origin.x) * sx + (p.z - origin.z) * cz);
    if (Math.abs(angle) > arc) continue;
    const side=Math.abs(right)/body.halfWidth>Math.abs(forward)/body.halfLength
      ? (right>0?'right':'left') : (forward>0?'rear':'front');
    const hit={actor:other,side,angle};
    if(allHits) allHits.push(hit);
    if(distance<closest) {best=hit; closest=distance;}
  }
  return best;
}

function launch(duel,attacker,victim,side) {
  const self=attacker===victim, at=worldPose(duel,victim), heading=worldPose(duel,attacker).heading;
  const height=self?1.5:6;
  const feet=victim._jumpY??duel.course.groundAt(victim.s,victim.lateral).y;
  victim.bowlFlight={x:at.x,z:at.z,y:feet,heading,height,range:self?0:12,
    elapsed:0, duration:Math.sqrt(8*height/18), owner:self?null:combatOwnerId(duel,attacker),side};
  if(!self) victim.bowlLastHitBy=victim.bowlFlight.owner;
  victim.knock=null; victim._jumpOrigin=null; victim.airTime=0; victim.airDistance=0;
  victim.airborne=true;
}

function rest(weapon,seconds) {
  weapon.phase='rest'; weapon.time=seconds; weapon.cutSeconds=0;
}

function fire(duel,actor,weapon,target) {
  const kind=weapon.kind, rules=SHOW_WEAPONS[kind], owner=combatOwnerId(duel,actor);
  if(kind==='hammer') {
    if(target) {
      const hits=[];
      showTarget(duel,actor,rules.reach,hits);
      for (const hit of hits) {
        weaponImpact(duel,hit.actor,.3,owner,hit.side);
        hit.actor.bowlNoSteer=1;
      }
    } else actor.bowlHeldStill=.5;
    cue(duel,target?'bowl.hammer.hit':'bowl.hammer.miss');
  } else if(kind==='launcher') {
    launch(duel,actor,target?.actor??actor,target?.side);
    cue(duel,'bowl.launcher.fire');
  } else if(kind==='horn' && target) {
    weaponImpact(duel,target.actor,Math.max(0,Math.abs(actor.speedMph)-20)/100,owner,target.side);
  }
  rest(weapon,rules.rest);
}

function tickWeapon(duel,actor,night,dt,contactBudget) {
  const weapon=actor.bowlWeapon;
  if(!weapon?.kind || weapon.kind==='missile' || actor.combatWrecking) return;
  const kind=weapon.kind, rules=SHOW_WEAPONS[kind], player=actor===duel.state;
  const pressed=player && actor.input.interact && !weapon.wasHeld;
  if(player) weapon.wasHeld=!!actor.input.interact;
  if(player && kind==='saw') weapon.spinSec=weapon.phase==='rest' ? 0 : actor.input.interact ? rules.spinSec : Math.max(0,(weapon.spinSec||0)-dt);
  if(weapon.phase==='rest') {
    weapon.time-=dt;
    if(weapon.time>1e-8) return;
    weapon.phase='ready';
    if(kind==='launcher') cue(duel,'bowl.launcher.fill');
    if(kind==='hammer') weapon.lean=0;
  }
  if(actor.bowlFlight || actor.bowlHeldStill>0) return;
  const hard = night.cpuDifficulty === 'hard';
  const reach = hard ? rules.hardReach ?? rules.reach : player ? rules.reach : rules.rivalReach ?? rules.reach;
  const target = showTarget(duel, actor, reach, null, rules.arc);
  const held=player ? actor.input.interact || weapon.spinSec>0 : !!target;
  if(weapon.phase==='ready') {
    if(!held || actor.airborne || player && kind!=='saw' && !pressed) return;
    weapon.phase='tell'; weapon.time=player?(kind==='hammer'?.4:0):TELLS[night.cpuDifficulty];
    if (!player || kind !== 'launcher') cue(duel,kind==='launcher'?'bowl.launcher.tell':rules.cue);
    actor.arenaTellSec=weapon.time;
  }
  if(weapon.phase==='tell') {
    if (kind === 'hammer') weapon.lean = !hard && target ? clamp(target.angle, -HAMMER_LEAN, HAMMER_LEAN) : 0;
    weapon.time-=dt;
    if(weapon.time>1e-8) return;
    if(!player && !target) { weapon.phase='ready'; return; }
    if(kind==='saw' || kind==='fire') weapon.phase='active';
    else {fire(duel,actor,weapon,target); return;}
  }
  if(!held) {weapon.phase='ready';weapon.cutting=false;return;}
  if(!target) {weapon.cutting=false;return;}
  const owner=combatOwnerId(duel,actor);
  if(kind==='saw') {
    if(!weapon.cutting) cue(duel,'bowl.saw.cut');
    weapon.cutting=true;
    actor.bowlCut=target.actor.bowlCut=true;
    actor.bowlSawTargetId = combatOwnerId(duel, target.actor);
    const cut=Math.min(dt,4-weapon.cutSeconds);
    weaponContact(duel,target.actor,cut/8,owner,target.side,contactBudget);
    weapon.cutSeconds+=cut;
    if(weapon.cutSeconds>=4-1e-8) {rest(weapon,3);weapon.cutting=false;cue(duel,'bowl.saw.hot');}
  } else weaponContact(duel,target.actor,dt/10,owner,target.side,contactBudget);
}

export function stepShowWeapons(duel,night,dt) {
  const actors=[duel.state,...duel.state.opponents], e=night.event;
  const contactBudget = night.cpuDifficulty === 'easy'
    ? new Map((night.night === 5 ? actors : [duel.state]).map(actor => [actor, EASY_RIVAL_CONTACT_PER_SECOND * dt]))
    : null;
  for (const actor of actors) {
    actor.bowlCut = false;
    delete actor.bowlSawTargetId;
  }
  for(const actor of actors) tickWeapon(duel,actor,night,dt,contactBudget);
  for(const actor of actors) if(!actor.bowlCut) actor.bowlWasCut=false;
  const outside=duel.course.features.bowl.outside, wall=outside.wall;
  // BOWL-TOW (insane mode): the stands are part of the fight, and only the car park is out of the Bowl.
  const standsIn=!!duel.state.bowlTow;
  // A driver who is back up in the stands is back in the Bowl.
  if(standsIn && duel.state.lateral<=outside.back && (duel.state.groundHeight??0)>=outside.firstHeight-.5) e.returnSeconds=null;
  for(const actor of actors) {
    if(actor.combatWrecking) continue;
    if(standsIn ? actor.bowlTowed || actor.lateral<=outside.back
      : !actor.airborne || actor.lateral<=wall || actor.prevLateral>wall || outsideGateAt(outside,duel.course.phase(actor.s))) continue;
    if(actor===duel.state) {
      if(e.returnSeconds==null) {e.returnSeconds=15; cue(duel,'bowl.out.of.the.bowl');}
    } else {
      cue(duel,'bowl.out.of.the.bowl');
      bowlHealthLoss(duel,actor,1,actor.bowlLastHitBy,'rear');
    }
  }
  if(e.returnSeconds!=null) {
    e.returnSeconds=Math.max(0,e.returnSeconds-dt);
    if(e.returnSeconds===0 && !duel.state.combatWrecking)
      bowlHealthLoss(duel,duel.state,1,duel.state.bowlLastHitBy,'rear');
  }
}

// Called from each combatant's ordinary movement branch while an effect is active.
// A held truck keeps its previous contact pose, so the world's collision sweep stays valid.
export function showMotion(duel,actor,dt,drive) {
  const flight=actor.bowlFlight;
  if(flight || actor.bowlHeldStill>0) {
    actor.prevS=actor.s;
    actor.prevLateral=actor.lateral;
    actor.prevAirHeight=actor.airHeight || 0;
    actor.prevGroundHeight=actor.groundHeight;
    actor.speedMph=actor.yawVelocity=actor.pushVelocity=0;
    if(!flight) {
      actor.bowlHeldStill=Math.max(0,actor.bowlHeldStill-dt);
      if(actor.bowlRighting) {
        actor.bowlPose={roll:Math.PI/2*actor.bowlHeldStill/2.5,pitch:0,yaw:0};
        if(!actor.bowlHeldStill) {actor.bowlRighting=false;actor.bowlPose=null;}
      }
      return true;
    }
    flight.elapsed=Math.min(flight.duration,flight.elapsed+dt);
    const t=flight.elapsed/flight.duration, step=flight.range*t;
    const at=duel._roadPosition({x:flight.x+Math.sin(flight.heading)*step,z:flight.z+Math.cos(flight.heading)*step},actor.s);
    actor.s=at.s; actor.lateral=at.lateral;
    const ground=duel._supportAt(actor.s,actor.lateral,actor).y;
    actor.groundHeight=ground;
    actor._jumpY=flight.y+4*flight.height*t*(1-t);
    actor._verticalSpeed=4*flight.height*(1-2*t)/flight.duration;
    actor.airHeight=Math.max(0,actor._jumpY-ground);
    actor.airborne=true;
    if(flight.owner) actor.bowlPose={roll:Math.PI/2*t,pitch:0,yaw:0};
    if(flight.turn) actor.headingError=flight.from+flight.turn*t; // BOWL-MISSILE: a hit turns the truck a quarter
    if(t>=1 || t>.5 && actor._jumpY<=ground) {
      actor.airHeight=actor._verticalSpeed=0; actor.airborne=false; actor._jumpY=ground;
      delete actor.bowlFlight;
      if(flight.owner) {
        actor.bowlHeldStill=2.5; actor.bowlRighting=true;
        actor.bowlPose={roll:Math.PI/2,pitch:0,yaw:0};
        weaponImpact(duel,actor,1/6,flight.owner,flight.side);
      }
    }
    return true;
  }
  const locked=actor.bowlNoSteer>0, cutting=actor.bowlCut;
  if(!locked && !cutting) return false;
  if(locked) {
    actor.yawVelocity=actor.steerVisual=0;
    actor.bowlNoSteer=Math.max(0,actor.bowlNoSteer-dt);
  }
  const input=actor===duel.state?actor.input:null, steering=input?.steer;
  if(locked && input) input.steer=0;
  // Keep the halved road speed visible to contacts and the speedometer; on
  // the next cutting step undo that one scale before asking the pilot to move.
  if(cutting && actor.bowlWasCut) actor.speedMph*=2;
  drive(cutting?dt*.5:dt,locked);
  if(cutting) {actor.speedMph*=.5; actor.bowlWasCut=true;}
  if(locked && input) input.steer=steering;
  return true;
}

// The arena asks only for active show effects. A later normal arena can reuse
// the same player state, so the mounted weapon alone does not enable this path.
export function stepShowWeaponMotion(duel,actor,dt,pilotGoal=null) {
  if (!actor.bowlWeapon || duel.state.bowlNight?.event?.type !== 'lastTruckRolling' ||
      duel.featureFlags?.enabled('titan-bowl') !== true) return false;
  return showMotion(duel,actor,dt,(moveDt,locked)=>{
    if(actor===duel.state) {
      duel._drive(moveDt);
      duel._jump(actor,dt);
    } else {
      pilotStep(duel,actor,locked?{...pilotGoal,steeringScale:0}:pilotGoal,moveDt);
      if(!duel._ramFlight(actor,dt)) duel._jump(actor,dt);
    }
  });
}
