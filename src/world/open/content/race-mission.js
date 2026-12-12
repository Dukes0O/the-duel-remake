import {makeRng} from '../../../rng.js';
import {PERSONS, nameOf} from '../register.js';

const EPS = 1e-8;
const CAR_LENGTH = 4.5;
// SALT-MILE-AND-TOLL: the rival's pace is a share of the player's own top speed on the ground the race is run on
// (`view.panTopKmh`), by difficulty, within 2 per cent either way from the night's draw. He pulls away from the line at
// RIVAL_ACCELERATION metres a second each second, as a car does. A headless run of the game's car flat out through the
// Salt Mile's drums took 26.5 s at 66.8 m/s; these shares make the rival's mile about 31.5 s on Easy, 30 s on Medium
// and 27.5 s on Hard.
export const RIVAL_PACE_SHARE = Object.freeze({easy: .92, medium: .97, hard: 1.02});
export const RIVAL_ACCELERATION = 11;
// Once the race is decided the rival drives over the line and pulls up `rule.pullUp` past it; the outcome waits for him
// to stop, for WIND_DOWN_SECONDS at most.
export const WIND_DOWN_SECONDS = 20;
// SALT-MILE-FOUL-STUCK: after a foul the rival's car stays where the shove left it, this far down in the soft salt and
// turned this far away from the strip, with nobody in it.
export const STUCK_DEPTH = .35;
const STUCK_TURN = .3;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const shift = (p, side) => ({...p, x: p.x + Math.cos(p.heading) * side, z: p.z - Math.sin(p.heading) * side});
const say = (id, text) => ({type: 'say', lineId: id, text, urgent: true});
// RAID-AND-RACE-SIGNALS: the count's words are in their storyline's caption group (the race's own when it has none) and
// each gives way to the next at once, so each is on the screen the second it is said, and a thought of the storyline that
// gives way goes when the count starts. The end line, the stop warning and the finish ahead take the gap call's place.
const counted = (mission, group, key, text) => ({...say(mission.id + '/' + key, text), group: group ?? mission.id + '/count',
  givesWay: true});
const overGap = (id, key, text) => ({...say(id + '/' + key, text), group: id + '/gap'});
// Seconds without a car length's gain along the route before the race warns, and before it counts the driver out.
export const STOP_WARN_SECONDS = 10;
export const STOP_LEFT_SECONDS = 20;
export const RACE_WORDS = Object.freeze({
  missedGate: 'You went outside the drums. Turn back and drive between them.',
  missedFinish: 'You missed the finish. Turn back and cross between the last drums.',
  soft: 'The salt is soft outside the drums. Get back between them.',
  go: 'Go! Drive for the first pair of drums.',
  early: 'You moved before the go, so your car is held for one more second.',
  finishAhead: 'The finish line is under the banner at the last pair of drums.',
  stopped: 'You have not gained any ground for ten seconds, so drive on or the race will count you out.',
  leftStopped: 'You have not gained any ground for twenty seconds, so the race counts you as having left it.',
  leftAway: 'You drove too far from the drums, so the race counts you as having left it.',
});
const endLine = (outcome, rival, why) => ({won: 'You crossed the line first.', lost: rival + ' crossed the line first.',
  'lost-close': rival + ' just beat you to the line.',
  'won-by-a-foul': 'You crossed first after pushing ' + rival + ' off the line.',
  left: why === 'away' ? RACE_WORDS.leftAway : RACE_WORDS.leftStopped})[outcome];

// A named draw from the save's seed, hashed as `namedThrow` (src/story/ledger.js) hashes its name, so that each race
// on each night has its own pace and its own mistake.
function namedRng(seed, name) {
  let hash = 2166136261 ^ seed;
  for (const ch of name) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  return makeRng(hash);
}

function gapLine(rival, lengths) {
  if (!lengths) return 'You are level with ' + rival + '.';
  const count = Math.abs(lengths);
  return rival + ' is ' + count + (count === 1 ? ' length ' : ' lengths ') + (lengths > 0 ? 'ahead.' : 'behind.');
}

// How far along the route the player has come: to the mark ahead at most, so that a driver who misses a gate
// gains nothing by driving on past it.
function progressOf({path, metres}, index, player) {
  const at = Math.min(index, path.length - 1);
  const leg = project(path[at-1], path[at], player);
  return metres[at-1] + Math.min(leg.along, leg.length);
}

function project(a, b, p) {
  const dx = b.x-a.x, dz = b.z-a.z, length = Math.hypot(dx, dz);
  const along = ((p.x-a.x)*dx + (p.z-a.z)*dz)/length;
  const side = ((p.x-a.x)*dz - (p.z-a.z)*dx)/length;
  return {along, side, length, away: Math.hypot(side, Math.max(0, -along, along-length))};
}

// Intersect the movement with a finite gate perpendicular to its incoming leg.
function crossing(a, b, from, to, width) {
  const passed = gateLine(a, b, from, to);
  return passed && passed.offset <= width/2 ? passed.t : null;
}
// Where the movement crosses the line through a gate, perpendicular to its incoming leg: the share of the movement
// and the distance from the gate's middle, or null if it does not cross.
function gateLine(a, b, from, to) {
  const before = project(a,b,from), after = project(a,b,to);
  if (after.along < after.length-EPS || before.along > before.length+EPS || after.along <= before.along) return null;
  const t = Math.max(0, (before.length-before.along)/(after.along-before.along));
  return {t, offset: Math.abs(before.side + t*(after.side-before.side))};
}

// Whether the player's car stands just ahead of the rival in his lane, so that his next `step` metres would run into it.
function inTheWay(car, from, step) {
  if (!car) return false;
  const dx = car.x - from.x, dz = car.z - from.z;
  const forward = dx*Math.sin(from.heading) + dz*Math.cos(from.heading);
  const across = dx*Math.cos(from.heading) - dz*Math.sin(from.heading);
  return forward > 0 && forward < step + CAR_LENGTH && Math.abs(across) < 1.9;
}

// The rival's place once he is over the line: straight on along the last leg, easing over to the pull-up side.
function pastTheLine(path, rule, past) {
  const a = path.at(-2), b = path.at(-1), heading = Math.atan2(b.x - a.x, b.z - a.z);
  const share = Math.min(1, past / rule.pullUp.metres);
  return shift({x: b.x + Math.sin(heading) * past, z: b.z + Math.cos(heading) * past, heading},
    2 + (rule.pullUp.side - 2) * share);
}

// Sample the player's ordered route progress at the instant the rival finishes.
function lossAtFinish(state, player, fraction, rule) {
  if (!player || !Number.isFinite(rule.closeLengths) || rule.closeLengths < 0) return 'lost';
  const {path, metres} = state.route, from = state.previous;
  const at = {x: from.x + (player.x - from.x) * fraction, z: from.z + (player.z - from.z) * fraction};
  let index = state.index;
  while (index < path.length - 1 && crossing(path[index-1], path[index], from, at, rule.width) !== null) index++;
  const leg = project(path[index-1], path[index], at);
  const progress = metres[index-1] + Math.min(leg.along, leg.length);
  const gap = metres.at(-1) - progress;
  // A driver past the finish plane who has not crossed between the drums missed the finish.
  if (index === path.length - 1 && leg.along >= leg.length) return 'lost';
  return gap <= rule.closeLengths * CAR_LENGTH + EPS ? 'lost-close' : 'lost';
}

export function raceMission({escortPoint, marker, lookoutsRequest}) {
  const grid = route => shift(escortPoint(route.path,-3), -2);
  const actor = (mission, rival) => lookoutsRequest(mission, [{...rival, car: mission.rule.car ?? 'falcone_heritage'}]);
  return {
    prepare({by, rule = {}}, place) {
      const {marks = [], width} = rule;
      if (by !== 'car' || !PERSONS.includes(rule.rival) || !Array.isArray(marks) || marks.length > 6 ||
          !Number.isFinite(width) || width <= 0 || (rule.soft && !(Number.isFinite(rule.softSpeedMph) && rule.softSpeedMph > 0))) return null;
      const point = key => Number.isFinite(key?.x) ? key : key && place(key);
      const path = [point(rule.start), ...marks.map(mark => point(mark?.at ?? mark)), point(rule.finish)];
      if (path.some(p => !Number.isFinite(p?.x) || !Number.isFinite(p?.z))) return null;
      const metres = [0];
      for (let i=1; i<path.length; i++) {
        const span = distance(path[i-1],path[i]);
        if (!span) return null;
        metres.push(metres[i-1]+span);
      }
      return {path, metres, posts: []};
    },
    begin(mission, route, view) {
      const previous = grid(route), rival = shift(escortPoint(route.path,-3),2);
      const captions = view.missionThread ?? null;
      return {state: {route, previous, rival, elapsed: 0, along: -3, index: 1, best: progressOf(route, 1, previous), stalled: 0,
        shove: 0, foul: false, captions},
        requests: [{type:'threadCarPosition',place:previous}, actor(mission,rival),
          marker(view,route.path[1],mission.rule.width/2), counted(mission,captions,'3','3')]};
    },
    step(mission, state, view, dt, {world}) {
      const {id, rule} = mission, {route} = state, {path, metres} = route;
      const next = {...state, elapsed: state.elapsed+dt}, requests = [], events = [];
      const car = view.onFoot ? null : view.carPosition;
      if (!state.pace) {
        const rng = namedRng(world.seed, id + '/night-' + world.ledger.night);
        const spread = rng.range(-5,5);
        next.pace = Number.isFinite(view.panTopKmh) && view.panTopKmh > 0
          ? view.panTopKmh / 3.6 * (RIVAL_PACE_SHARE[view.difficulty] ?? RIVAL_PACE_SHARE.medium) * (1 + spread * .004)
          : ({easy: 30, medium: 31, hard: 33}[view.difficulty] ?? 31) + spread;
        next.mistake = view.difficulty === 'hard' ? null : rng.int(1, Math.max(1,path.length-2));
      }
      if (state.elapsed < 3-EPS && car && (distance(car,grid(route)) > .12 || Math.abs(view.carSpeedMph) > .25)) next.early = true;
      for (let second=0; second<=3; second++) {
        if ((second === 0 ? state.elapsed !== 0 : state.elapsed+EPS >= second) || next.elapsed+EPS < second) continue;
        events.push({type:'threadCue',id,cue:second === 3 ? 'open.race.go' : 'open.race.count'});
        // RAID-AND-RACE-SIGNALS: GO is said the instant the car is free; a jump start is told why it waits a second more.
        if (second === 3) requests.push(next.early ? counted(mission,state.captions,'early',RACE_WORDS.early)
          : counted(mission,state.captions,'0',RACE_WORDS.go));
        else if (second) requests.push(counted(mission,state.captions,String(3-second),String(3-second)));
      }
      if (next.early && state.elapsed < 4-EPS && next.elapsed+EPS >= 4) requests.push(counted(mission,state.captions,'0',RACE_WORDS.go));
      const held = state.elapsed < (next.early ? 4 : 3)-EPS;
      if (held && car) requests.push({type:'threadCarPosition',place:grid(route)});
      const time = Math.max(0,next.elapsed-Math.max(state.elapsed,3));
      if (!time || next.elapsed <= 3+EPS) return {state:next, requests, events, outcome:null};

      const last = metres.at(-1);
      // SALT-MILE-AND-TOLL: once the race is decided the rival drives on over the line and pulls up past it, and the
      // outcome waits for him to stop. A car in his way holds him, as it does in the race.
      if (state.decided) {
        let advance;
        if (state.coast) {
          const speed = Math.max(0, state.coast.speed - state.coast.brake * time);
          const past = Math.min(rule.pullUp.metres, state.coast.past + (state.coast.speed + speed) / 2 * time);
          advance = () => {
            next.coast = {...state.coast, speed, past};
            next.rival = pastTheLine(path, rule, past);
          };
          if (!inTheWay(car, state.rival, past - state.coast.past)) advance();
        } else {
          const along = Math.min(last, state.along + next.pace * time);
          advance = () => {
            next.along = along;
            next.rival = shift(escortPoint(path, along), 2);
            if (along >= last - EPS)
              next.coast = {speed: next.pace, brake: next.pace * next.pace / (2 * rule.pullUp.metres), past: 0};
          };
          if (!inTheWay(car, state.rival, along - state.along)) advance();
        }
        requests.push(actor(mission, next.rival));
        const stopped = next.coast && (next.coast.speed <= EPS || next.coast.past >= rule.pullUp.metres - 1e-6);
        const over = next.elapsed - state.decided.at >= WIND_DOWN_SECONDS - EPS;
        return {state: next, requests, events, outcome: stopped || over ? state.decided.outcome : null};
      }
      const leg = Math.max(1, metres.findIndex(m => m > state.along && m > 0));
      const left = metres[leg]-state.along, bend = rule.marks?.[leg-1]?.bend;
      // Drift wide on approach, then steer back to the rival's own lane.
      // A straight with no intermediate mark has its run-wide on the approach to the finish.
      const wideAt = next.mistake ? (path.length === 2 ? last * .65 : metres[next.mistake]) : Infinity;
      const wide = Math.max(0,1-Math.abs(wideAt-state.along)/25);
      // He pulls away from the line as a car does, then holds his pace.
      let speed = Math.min(next.pace * (bend && left < 30 ? .64 : 1), RIVAL_ACCELERATION * Math.max(time, next.elapsed - 3));
      if (rule.soft && Math.abs(2+wide*(rule.width/2+2)+state.shove) > rule.width/2)
        speed = Math.min(speed,rule.softSpeedMph*.44704);
      next.along = Math.min(last,state.along+speed*time);
      const body = escortPoint(path,next.along);
      const side = 2+Math.max(0,1-Math.abs(wideAt-next.along)/25)*(rule.width/2+2);
      next.shove = Math.sign(state.shove)*Math.max(0,Math.abs(state.shove)-time*2);
      if (!held && car && distance(car,state.rival)<3 && Math.abs(view.carSpeedMph) > 2) {
        const dx = Math.cos(state.rival.heading), dz = -Math.sin(state.rival.heading);
        const direction = Math.sign((state.rival.x-car.x)*dx+(state.rival.z-car.z)*dz);
        const lateralTravel = (car.x-state.previous.x)*dx + (car.z-state.previous.z)*dz;
        next.shove += direction*Math.min(2, Math.max(0, direction*lateralTravel));
        if (direction*lateralTravel > 0 && Math.abs(side) <= rule.width/2 && Math.abs(side+next.shove)>rule.width/2) next.foul = true;
      }
      next.rival = shift(body,side+next.shove);
      // Yield when our own forward movement would close on the player's rear bumper.
      if (car && !held) {
        const dx = car.x - state.rival.x, dz = car.z - state.rival.z;
        const forward = dx*Math.sin(body.heading) + dz*Math.cos(body.heading);
        const across = dx*Math.cos(body.heading) - dz*Math.sin(body.heading);
        if (forward > 0 && forward < next.along-state.along+4.5 && Math.abs(across) < 1.9) {
          next.along = state.along;
          next.rival = shift(escortPoint(path,state.along), side+next.shove);
        }
      }
      if (!state.ranWide && next.along >= wideAt-12) {
        next.ranWide = true;
        events.push({type:'threadMissionMoment',id,moment:'ran-wide'});
      }
      // SALT-MILE-FOUL-STUCK: a rival shoved off a soft strip is stuck where the shove left him, turned a little away.
      if (next.foul && rule.soft) {
        if (state.foul) Object.assign(next, {along: state.along, rival: state.rival});
        else next.rival = {...next.rival, heading: next.rival.heading + (Math.sign(next.shove) || 1) * STUCK_TURN};
      }
      requests.push(actor(mission,next.rival));
      const player = held ? grid(route) : car;
      let playerFinish = Infinity, outcome = null, why = null;
      if (player) {
        const away = Math.min(...path.slice(1).map((p,i)=>project(path[i],p,player).away));
        if (away > 150) { outcome = 'left'; why = 'away'; }
        else if (rule.soft && away > rule.width/2) {
          requests.push({type:'threadCarSpeedCap',mph:rule.softSpeedMph});
          // SALT-MILE-AND-TOLL: the first time the race puts the car on the soft salt, it says why it slowed.
          if (!state.softSaid) {
            next.softSaid = true;
            requests.push(say(id+'/soft',RACE_WORDS.soft));
          }
        }
        while (!held && next.index < path.length) {
          const t = crossing(path[next.index-1],path[next.index],state.previous,player,rule.width);
          if (t === null) break;
          if (++next.index === path.length) playerFinish = t*dt;
          else {
            requests.push(marker(view,path[next.index],rule.width/2));
            // RAID-AND-RACE-SIGNALS: past the last mark the driver is told where the line is.
            if (next.index === path.length-1 && path.length > 2) requests.push(overGap(id,'finish-ahead',RACE_WORDS.finishAhead));
          }
        }
        // SALT-MILE-AND-TOLL: a car that passes a gate's line outside its drums is told so, once for each gate.
        const gate = next.index;
        if (!held && gate < path.length && !(state.missed ?? []).includes(gate) &&
            gateLine(path[gate-1],path[gate],state.previous,player)) {
          next.missed = [...(state.missed ?? []), gate];
          requests.push(say(id+'/missed/'+gate, gate === path.length-1 ? RACE_WORDS.missedFinish : RACE_WORDS.missedGate));
        }
        next.previous = {...player};
      }
      // Twenty seconds without a car length's gain along the route is leaving the race, whether the driver
      // stopped, stepped out, or circled in front of a rival that yields.
      const progress = player && !held ? progressOf(route, next.index, player) : null;
      if (progress !== null && !(progress < (state.best ?? -Infinity) + CAR_LENGTH)) {
        next.best = progress;
        next.stalled = 0;
        next.warned = false;
      } else if (!held) next.stalled = (state.stalled ?? 0) + time;
      if (!outcome && next.stalled >= STOP_LEFT_SECONDS-EPS) { outcome = 'left'; why = 'stopped'; }
      // RAID-AND-RACE-SIGNALS: halfway there the race says so, once for each stop.
      else if (!outcome && next.stalled >= STOP_WARN_SECONDS-EPS && !state.warned) {
        next.warned = true;
        requests.push(overGap(id,'stopped',RACE_WORDS.stopped));
      }
      const rivalFinish = next.along >= last ? dt - time + (last-state.along)/speed : Infinity;
      if (!outcome && Number.isFinite(Math.min(playerFinish,rivalFinish)))
        outcome = playerFinish <= rivalFinish ? (next.foul ? 'won-by-a-foul' : 'won')
          : lossAtFinish(state, player, rivalFinish / dt, rule);
      if (outcome) requests.push(overGap(id,outcome,endLine(outcome,nameOf(rule.rival),why)));
      if (outcome === 'won-by-a-foul' && rule.soft) next.stuck = true;
      // SALT-MILE-AND-TOLL: the gap is called every second, and each call takes the place of the one before it on
      // the screen at once (its own caption group), so the call read is never older than a second. It is not urgent,
      // so it never cuts short the words for a missed gate or the soft salt.
      else if (progress !== null && Math.floor(next.elapsed) !== Math.floor(state.elapsed))
        requests.push({...say(id+'/gap',gapLine(nameOf(rule.rival), Math.round((next.along-progress)/CAR_LENGTH) || 0)),
          urgent: false, group: id + '/gap', givesWay: true});
      // A race with a pull-up decides here but ends when the rival has stopped past the line.
      if (rule.pullUp && ['won', 'lost', 'lost-close'].includes(outcome)) {
        next.decided = {outcome, at: next.elapsed};
        outcome = null;
      }
      return {state:next,requests,events,outcome};
    },
    // A race decided at the line and cut short while the rival pulls up keeps its result (SALT-MILE-AND-TOLL).
    settled(state) { return state.decided?.outcome ?? null; },
    end(mission, state) {
      const stuck = state?.stuck && state.rival ? [{...state.rival, car: mission.rule.car ?? 'falcone_heritage', empty: true,
        sunk: STUCK_DEPTH}] : [];
      return [lookoutsRequest(mission, stuck), {type:'marker',place:null}];
    },
  };
}
