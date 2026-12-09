// BOWL-REPLAY: the picture side of a missile hit's replay. While the fight runs it keeps what was drawn (where each
// truck stood and how it leaned, and where the missile was); during a replay it puts the trucks back there and gives the
// renderer the replay's camera. It reads the race state and never writes it.
import {createReplayStore, replayCameraPose, replayMoment} from './bowl-replay.js';

export function createBowlReplayView() {
  const store = createReplayStore();
  let event = null, camera = {}, drawn = null;
  const point = value => value ? {x: value[0], y: value[1], z: value[2]} : null;

  return {store,
    // Call once the trucks stand where the race has them, and before anything copies where they stand. `trucks` are the
    // drawn trucks in the order of [state, ...state.opponents]. Returns null outside a replay.
    update(state, trucks) {
      const night = state?.bowlNight;
      if (night?.event !== event) { event = night?.event ?? null; store.clear(); camera = {}; drawn = null; }
      if (!night || state.bowlWeapon?.kind !== 'missile') return null;
      const replay = night.replay;
      if (!replay) {
        camera = {}; drawn = null;
        const flight = state.bowlMissile?.flight;
        if (state.status === 'racing' && !state.paused) store.push({t: night.clock,
          trucks: trucks.map(mesh => ({p: mesh.position.toArray(), q: mesh.quaternion.toArray()})),
          missile: flight && Number.isFinite(flight.x) ? [flight.x, flight.y, flight.z] : null});
        return null;
      }
      const moment = replayMoment(replay, replay.elapsed), frame = store.sample(moment);
      if (!frame) return null;
      frame.trucks.forEach((truck, index) => {
        const mesh = trucks[index];
        if (!mesh) return;
        mesh.position.fromArray(truck.p);
        mesh.quaternion.fromArray(truck.q);
      });
      const missile = moment < replay.hitAt ? point(frame.missile) : null;
      const line = {x: replay.to.x - replay.from.x, y: replay.to.y - replay.from.y, z: replay.to.z - replay.from.z};
      drawn = {
        // The race state as the picture should read it: the missile where it was, and its burst once it gets there.
        state: {...state, bowlMissile: {sight: false, target: null,
          flight: missile ? {...missile, line} : null,
          burst: moment >= replay.hitAt ? {...replay.to, at: `replay ${replay.hitAt}`, hit: true} : null}},
        pose: replayCameraPose(camera, replay, missile),
      };
      return drawn;
    },
  };
}
