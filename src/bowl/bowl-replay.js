// BOWL-REPLAY, insane mode: the replay of a missile hit. Three parts, none with a DOM or graphics of its own:
//  the rule: which hits get a replay, how long the night holds for one and how a key or a click ends it;
//  the store: the last few seconds of what was drawn, kept by the view;
//  the camera: behind the missile for the first half of its flight, then still, turning to keep the scene in view.
// Nothing in the rules runs again: the night stands still, as at the pause screen, while the picture is replayed.

export const REPLAY_RULES = Object.freeze({
  lead: .25, slow: .6, slowRate: .5, after: 1, skipAfter: .5, store: 6, fade: .4,
  behind: 4, up: 1, shortFlight: .8, side: 14, sideUp: 4, floor: 3.2,
});
// Sounds the game already has (the missile's own launch and blast among them), until the sound card records the replay's.
export const REPLAY_CUES = Object.freeze({start: 'bowl.replay.start', fire: 'bowl.missile.fire', hit: 'bowl.missile.hit',
  end: 'bowl.replay.end'});

// ---- The rule -------------------------------------------------------------

// A hit waits one second, so that what the blast did is recorded too. Every knock-out is shown, and the first hit of an
// event.
export function queueReplay(night, hit) {
  const event = night.event;
  if (!hit.knockout && event.missileReplayed) return false;
  event.missileReplayed = true;
  event.replayDue = {...hit, at: hit.hitAt + REPLAY_RULES.after};
  return true;
}

// The parts of a replay in recorded time: full speed to just before the hit, half speed into it, full speed after.
function parts({launchAt, hitAt}) {
  const start = Math.max(launchAt - REPLAY_RULES.lead, hitAt + REPLAY_RULES.after - REPLAY_RULES.store);
  const slowFrom = Math.max(start, hitAt - REPLAY_RULES.slow);
  return {start, slowFrom, quick: slowFrom - start, slow: (hitAt - slowFrom) / REPLAY_RULES.slowRate};
}
export const replayLength = replay => { const p = parts(replay); return p.quick + p.slow + REPLAY_RULES.after; };
// The recorded moment on screen `elapsed` seconds into the replay.
export function replayMoment(replay, elapsed) {
  const p = parts(replay);
  if (elapsed <= p.quick) return p.start + Math.max(0, elapsed);
  if (elapsed <= p.quick + p.slow) return p.slowFrom + (elapsed - p.quick) * REPLAY_RULES.slowRate;
  return replay.hitAt + Math.min(REPLAY_RULES.after, elapsed - p.quick - p.slow);
}

export function startDueReplay(duel, night) {
  const due = night.event.replayDue;
  if (!due || night.clock + 1e-8 < due.at) return false;
  night.event.replayDue = null;
  night.replay = {...due, elapsed: 0, skips: duel.state.input.skips ?? 0};
  night.replay.length = replayLength(night.replay);
  duel.emit({bowlReplay: {phase: 'start', target: due.target}, bowlReplayCue: REPLAY_CUES.start});
  return true;
}

// One fixed step of the hold. The night's clock, its trucks and its dice all stand still.
export function stepReplayHold(duel, night, dt) {
  const replay = night.replay, before = replayMoment(replay, replay.elapsed);
  replay.elapsed += dt;
  const now = replayMoment(replay, replay.elapsed);
  if (before < replay.launchAt && now >= replay.launchAt) duel.emit({bowlReplayCue: REPLAY_CUES.fire});
  if (before < replay.hitAt && now >= replay.hitAt) duel.emit({bowlReplayCue: REPLAY_CUES.hit});
  // A key or a click ends it, once it has been on screen for half a second.
  const skips = duel.state.input.skips ?? 0;
  const skipped = replay.elapsed >= REPLAY_RULES.skipAfter && skips > replay.skips;
  if (replay.elapsed < REPLAY_RULES.skipAfter) replay.skips = skips;
  if (!skipped && replay.elapsed + 1e-8 < replay.length) return;
  night.replay = null;
  night.event.replayEndedAt = night.clock;
  if (duel.state.bowlMissile) duel.state.bowlMissile.burst = null; // shown; the picture must not set it off again
  duel.emit({bowlReplay: {phase: 'end', skipped}, bowlReplayCue: REPLAY_CUES.end});
}

// ---- The store ------------------------------------------------------------

// Frames are {t, trucks: [{p: [x, y, z], q: [x, y, z, w]}], missile: [x, y, z] | null}, stamped with the night's clock.
export function createReplayStore(seconds = REPLAY_RULES.store) {
  const frames = [];
  const mix = (a, b, u) => a.map((value, i) => value + (b[i] - value) * u);
  const turn = (a, b, u) => {
    const sign = a.reduce((sum, value, i) => sum + value * b[i], 0) < 0 ? -1 : 1;
    const q = a.map((value, i) => value + (b[i] * sign - value) * u), size = Math.hypot(...q) || 1;
    return q.map(value => value / size);
  };
  return {
    frames,
    clear() { frames.length = 0; },
    push(frame) {
      if (frames.length && frame.t <= frames.at(-1).t) return;
      frames.push(frame);
      while (frames.length > 2 && frames[1].t < frame.t - seconds) frames.shift();
    },
    sample(t) {
      if (!frames.length) return null;
      let after = frames.findIndex(frame => frame.t >= t);
      if (after < 0) after = frames.length - 1;
      const b = frames[after], a = frames[Math.max(0, after - 1)];
      const u = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 1;
      return {
        t,
        trucks: b.trucks.map((truck, i) => ({p: mix(a.trucks[i]?.p ?? truck.p, truck.p, u),
          q: turn(a.trucks[i]?.q ?? truck.q, truck.q, u)})),
        missile: a.missile && b.missile ? mix(a.missile, b.missile, u) : (u < .5 ? a.missile : b.missile),
      };
    },
  };
}

// ---- The camera -----------------------------------------------------------

const minus = (a, b) => ({x: a.x - b.x, y: a.y - b.y, z: a.z - b.z});
const unit = v => { const size = Math.hypot(v.x, v.y, v.z) || 1; return {x: v.x / size, y: v.y / size, z: v.z / size}; };
const lerp = (a, b, u) => ({x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u});

// `replay` names where the missile left and burst; `cam` is the camera's own memory (an empty object at the start);
// `missile` is where the recorded missile is now, or null once it has burst.
export function replayCameraPose(cam, replay, missile) {
  const {from, to} = replay;
  const flown = missile ? Math.hypot(missile.x - from.x, missile.z - from.z) : Infinity;
  const whole = Math.hypot(to.x - from.x, to.z - from.z);
  const line = unit(minus(to, from));
  const at = missile ?? to;
  // A short flight is watched from the side, with no chase.
  if (replay.hitAt - replay.launchAt < REPLAY_RULES.shortFlight) {
    cam.position ??= {x: (from.x + to.x) / 2 - line.z * REPLAY_RULES.side, y: Math.max(from.y, to.y) + REPLAY_RULES.sideUp,
      z: (from.z + to.z) / 2 + line.x * REPLAY_RULES.side};
    return {position: cam.position, target: lerp(at, to, .5), chasing: false};
  }
  const chasing = !cam.stopped && missile != null && flown < whole / 2;
  if (chasing || !cam.position) {
    const way = cam.last && missile && Math.hypot(missile.x - cam.last.x, missile.y - cam.last.y, missile.z - cam.last.z) > .05
      ? unit(minus(missile, cam.last)) : cam.way ?? line;
    cam.way = way;
    const spot = missile ?? from;
    cam.position = {x: spot.x - way.x * REPLAY_RULES.behind, z: spot.z - way.z * REPLAY_RULES.behind,
      y: Math.max(REPLAY_RULES.floor, spot.y - way.y * REPLAY_RULES.behind + REPLAY_RULES.up)};
  }
  cam.last = missile ? {...missile} : cam.last;
  // The replay opens a moment before the launch: until the missile has been seen, the camera waits behind the tube.
  if (!cam.last) return {position: cam.position, target: from, chasing: false};
  if (!chasing) cam.stopped = true;
  // Still now, it turns only: towards the middle of the missile and its target.
  return {position: cam.position, target: chasing ? at : lerp(at, to, .5), chasing};
}
