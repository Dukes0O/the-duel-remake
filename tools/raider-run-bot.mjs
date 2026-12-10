// Raider Run's scripted players (docs/board/cards/ARCADE-RAIDER-RUN.md): `bot` plays a perfect game, `humanly(seed)` the
// same with a human's reactions. The rules suite (tools/test-arcade-raider-run.mjs) holds them to "a player with a
// human's reactions clears the first stage on a first go about half the time", and the look tool
// (tools/raider-run-look.mjs) plays its goes with them.
import * as R from '../arcade/games/raider-run/rules.js';

const {ENEMIES, FIELD} = R;

// The scripted player: steers under the lowest raider, goes for people, dodges shots, uses the special when pressed.
// Its places across the field are the first design's, times ACROSS (the card's "The field").
export const bot = go => {
  const car = go.cars[0];
  if (!car.alive) return {};
  let threat = null, near2 = 1e9;
  for (const s of go.shots) {
    if (s.y > car.y + 10 || s.y < car.y - 70) continue;
    const t = (car.y - s.y) / Math.max(20, s.vy), sx = s.x + s.vx * t;
    if (Math.abs(sx - car.x) < 16 && Math.abs(car.y - s.y) < near2) { threat = sx; near2 = Math.abs(car.y - s.y); }
  }
  for (const e of go.enemies) if (!threat && !ENEMIES[e.kind].ground && e.y > car.y - 40 && e.y < car.y + 10 && Math.abs(e.x - car.x) < 16) threat = e.x;
  let dx = 0, dy = 0;
  if (threat !== null) { dx = threat >= car.x ? -1 : 1; if (car.x < 30 * R.ACROSS) dx = 1; if (car.x > 210 * R.ACROSS) dx = -1; }
  else {
    const person = go.people.filter(p => p.y > 60 && p.y < car.y + 20).sort((p, q) => q.y - p.y)[0];
    const low = go.enemies.filter(e => e.y > 0 && e.y < car.y).sort((p, q) => q.y - p.y)[0];
    let tx = FIELD.width / 2;
    const rescue = person && !(low && low.y > car.y - 90);
    if (rescue) tx = person.x;
    else if (go.boss && !go.boss.down) { const part = go.boss.parts.find(q => q.alive && !go.boss.parts.some(r => r.alive && r.order < q.order)); if (part) tx = go.boss.x + part.dx; }
    else if (low) tx = low.x;
    if (rescue) {
      dy = Math.abs(person.y + 6 - car.y) < 3 ? 0 : Math.sign(person.y + 6 - car.y);
      dx = Math.hypot(person.x - car.x, person.y - car.y) < 10 ? 0 : Math.abs(tx - car.x) < 2 ? 0 : Math.sign(tx - car.x);
      if (Math.hypot(person.x - car.x, person.y - car.y) < 10) dy = 0;
    } else { dx = Math.abs(tx - car.x) < 2 ? 0 : Math.sign(tx - car.x); dy = car.y < 270 ? 1 : 0; }
  }
  return {dx, dy, special: (go.shots.length > 6 || (go.boss && !go.boss.down && go.stats.specials < 2) || car.health < 60) && go.stageTime % 1 < .02};
};
// A human's reactions: it looks again every 0.15 s or so, and now and then lets go of the stick.
export const humanly = seed => {
  let held = {}, until = 0, n = seed * 7919;
  const rnd = () => { n = (n * 1103515245 + 12345) & 0x7fffffff; return n / 0x7fffffff; };
  return go => {
    if (go.seconds >= until) { held = bot(go); until = go.seconds + .15 * (.5 + rnd()); if (rnd() < .4) held = {...held, dx: 0}; }
    const out = {...held}; held = {...held, special: false}; return out;
  };
};

// A driver for the power-up card: same firing and special controls, deliberately chases visible crates.
// It uses only state a player can see and ordinary steering, never moves a car or grants a level directly.
export const crateHunter = go => {
  const input = bot(go), car = go.cars[0];
  if (!car.alive || go.phase !== 'play') return input;
  const pickup = go.pickups.filter(p => p.y < R.CAR.bottom + R.POWER.radius)
    .sort((a, b) => Math.hypot(a.x - car.x, a.y - car.y) - Math.hypot(b.x - car.x, b.y - car.y))[0];
  if (!pickup) return input;
  const targetY = Math.max(R.CAR.top, Math.min(R.CAR.bottom, pickup.y));
  const dx = Math.abs(pickup.x - car.x) > 2 ? Math.sign(pickup.x - car.x) : 0;
  const dy = Math.abs(targetY - car.y) > 2 ? Math.sign(targetY - car.y) : car.y >= R.CAR.bottom ? -1 : 1;
  return {...input, dx, dy};
};
