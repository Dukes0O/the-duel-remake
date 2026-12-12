// The gap between the wrecks (ROADBLOCK-PLAN-AND-GAP): trucks come down a road abreast towards an opening one truck
// wide, and the car must be in the opening when the first truck reaches it. Then they turn in together, jam against
// the wrecks and stop, and the car holds the opening for `holdSeconds`. A car anywhere else when they arrive, or out of
// the opening for `outOfLineSeconds` once they have jammed, lets them through.
//
// rule.path is the trucks' road from where they start to the gap, as points with the heading they drive at; rule.lanes
// are their sideways places on it (metres to the right of that heading), one truck to a lane; rule.lags holds back a
// truck by that many metres. The car counts as in the opening within `inGapMetres` of the gap and as still holding it
// within `holdMetres`. Mission thoughts with `moment: 'wedged'` are heard when the trucks jam. With `brakeMetres` the
// trucks slow over that last stretch before they stop, to BRAKE_SHARE of their speed at the wrecks
// (OPEN-T-ROAD-SECOND-DRIVE).
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const shift = (p, side) => ({...p, x: p.x + Math.cos(p.heading) * side, z: p.z - Math.sin(p.heading) * side});
const BRAKE_SHARE = .35;
// How fast the trucks come with `left` metres to go before they stop.
export const truckPace = (rule, left) => rule.brakeMetres > 0
  ? rule.speed * Math.max(BRAKE_SHARE, Math.min(1, left / rule.brakeMetres)) : rule.speed;

// The point `metres` along a path of points, with the heading of the stretch it is on.
function along(path, metres) {
  let left = Math.max(0, metres);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], span = distance(a, b);
    if (left <= span || i === path.length - 1) {
      const t = span ? Math.min(1, left / span) : 0;
      return {x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, heading: Math.atan2(b.x - a.x, b.z - a.z)};
    }
    left -= span;
  }
  return {...path[0]};
}

export function gapMission({atGround, marker, lookoutsRequest}) {
  const trucksAt = (mission, state, view) => {
    const {rule} = mission, {path, length} = state.route;
    const stop = length - rule.stopMetres;
    return rule.lanes.map((lane, index) => {
      const travelled = Math.min(stop, state.travelled - (rule.lags?.[index] ?? 0));
      const point = shift(along(path, travelled), lane);
      // Jammed, the outer trucks have turned in at the wrecks and rock against them.
      const turn = state.wedged ? Math.sign(lane) * -.85 + (lane ? 0 : .3) : 0;
      const rock = state.wedged ? Math.sin(state.elapsed * 3.1 + index * 1.7) * .25 : 0;
      const at = {x: point.x + Math.sin(point.heading) * rock, z: point.z + Math.cos(point.heading) * rock};
      return {...atGround(view, at), heading: point.heading + turn};
    });
  };
  const actors = (mission, state, view) => {
    const trucks = trucksAt(mission, state, view);
    return [lookoutsRequest(mission, trucks), {type: 'solids', id: mission.id, solids: trucks.map((row, i) => ({
      id: mission.id + '/' + i, kind: 'prop', shape: 'box', x: row.x, z: row.z, base: row.y, heading: row.heading,
      halfX: 1.1, halfZ: 2.4, height: 1.8}))}];
  };
  return {
    prepare({by, rule}, place) {
      const gap = place(rule.at);
      const path = rule.path?.filter(point => Number.isFinite(point?.x) && Number.isFinite(point?.z)) ?? [];
      if (by !== 'car' || !gap || path.length < 2 || !rule.lanes?.length || !(rule.holdSeconds > 0) ||
          !(rule.outOfLineSeconds > 0) || !(rule.speed > 0) || !(rule.inGapMetres > 0)) return null;
      const length = path.slice(1).reduce((sum, point, i) => sum + distance(path[i], point), 0);
      return {gap, path, length, posts: []};
    },
    begin(mission, route, view) {
      const state = {route, travelled: 0, elapsed: 0, wedged: false, held: 0, away: 0,
        weapons: {...view.missionWeapons}};
      return {state, requests: [marker(view, route.gap, mission.rule.inGapMetres), ...actors(mission, state, view)]};
    },
    step(mission, state, view, dt) {
      const {rule} = mission;
      const weapons = {...view.missionWeapons};
      const finish = (outcome, next, requests = [], events = []) => ({state: {...next, weapons}, outcome, requests, events});
      if (view.missionShot || Object.entries(weapons).some(([id, time]) => time > (state.weapons[id] ?? 0) + 1e-6))
        return finish('shooting-first', state);
      if (view.combatWrecking) return finish('broke', state);
      const car = !view.onFoot && view.carPosition;
      const gap = state.route.gap;
      const stop = state.route.length - rule.stopMetres;
      const next = {...state, elapsed: state.elapsed + dt,
        travelled: Math.min(stop, state.travelled + truckPace(rule, stop - state.travelled) * dt)};
      const requests = [];
      if (!state.wedged) {
        if (next.travelled + 1e-9 < state.route.length - rule.stopMetres) return finish(null, next, actors(mission, next, view));
        // The first truck is at the wrecks: the car is in the opening, or the trucks have the road.
        if (!car || distance(car, gap) > rule.inGapMetres) return finish('broke', next);
        next.wedged = true;
        (mission.thoughts ?? []).forEach((row, index) => {
          if (row?.moment === 'wedged') requests.push({type: 'say', lineId: mission.id + '/wedged/' + index, text: row.thought});
        });
      }
      const holding = !!car && distance(car, gap) <= rule.holdMetres;
      next.held = state.held + (holding ? dt : 0);
      next.away = holding ? 0 : state.away + dt;
      requests.push(...actors(mission, next, view));
      if (next.away + 1e-9 >= rule.outOfLineSeconds) return finish('broke', next, requests);
      return finish(next.held + 1e-9 >= rule.holdSeconds ? 'held' : null, next, requests);
    },
    end(mission) {
      return [lookoutsRequest(mission, []), {type: 'solids', id: mission.id, solids: []}, {type: 'marker', place: null}];
    },
  };
}
