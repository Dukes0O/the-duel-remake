import {pathToFileURL} from 'node:url';
// RADIO-HOLDOUT-HOME: the measurement's player at Home Ground (the card's Design, "The measurement's player at Home
// Ground"). The probe home (a closed fence with its gate shut, a finished coop, shed and tower, no Finch) meets a raid at
// a Road Rats' word through the real raid rule and Home Ground's mover, and a scripted player defends it with the game's
// own numbers for what he carries by default.
//
// He is the hold-out rule's steady driver: 20 m/s at most inside the fence, turning 1.5 rad/s and slowing to 8 m/s when
// his aim is more than 0.6 rad off, his aim updated every quarter second without leading and off by a seeded ±0.08 rad.
// A run-over at 4 m/s or more within 2.2 m knocks a rider down (world-job.js, runDownRaiders). The bomb storm, every
// 9 s while a rider is within 52 m, throws eight bombs round the car's heading, as the game throws them: 27 m/s out and
// 13 m/s up from 3 m ahead and 1 m up, with the car's own speed, bursting at 1.4 s about 41 m out and 2.6 m up; each
// knocks down a rider within 11 m and hurts one within 22 m 60 times (1 less its share of 22 m) (crew-gear/contacts.js,
// splashCarFighter). The crossbow's targeting sees only cars, so at Home Ground its bolt flies straight from the car's
// nose and hits the first rider within 0.6 m of its line, for 35; he fires it every 4 s when a rider seems lined up
// (within 1.5 m of the nose's line and 80 m). When a Rat on foot is at the heart's wall, where the car cannot reach
// him, he parks 10 m off (a rocket does not burst within 8 m of its launch), gets out (0.4 s below 40 km/h), fires the
// launcher (three rockets and one more for each rocket crate, 0.8 s to aim the first and 2.2 s between shots, 80 on a
// direct hit within 0.6 m and 55 times (1 less its share of 8 m) in the splash, aim off by a seeded ±0.15 rad) and gets
// back in (0.6 s within 3.5 m), which fills the launcher again. In a breath he mends when the heart is below 60%. He
// takes the pick-ups he passes over, and a shove pushes his car.
import {build, newHome, markBuild, raiseBuild, groundPoint, buildInLand, groundCentre, greenhousePots, buildRefusal} from '../src/world/open/home-rule.js';
import {homeBounds} from '../src/world/open/content/home-bounds.js';
import {startHomeRaid, stepHomeRaid} from '../src/world/open/home-raid-rule.js';
import {holdoutDraw, holdoutPowers, fromHeart} from '../src/world/open/holdout-rule.js';
import {COMBAT_TUNING} from '../src/wasteland-tuning.js';

const T = COMBAT_TUNING, FOOT = T.foot, RAIDER = T.raider, BOMB = T.bomb;
export const DT = 1 / 30;
export const HOME_PLAYER = Object.freeze({mps: 20, accel: 6, turn: 1.5, turnAngle: .6, turnMps: 8, aimEvery: .25,
  aimError: .08, runOverMps: 4, runOverMetres: 2.2, wallInset: 2.2,
  bombEvery: 9, bombCount: BOMB.baseCount, bombRadius: BOMB.radius, bombDamage: 60, bombReach: 52,
  boltEvery: 4, boltDamage: 35, boltLined: 1.5, boltRange: 80,
  parkMetres: 10, atWall: 2.5, lockSeconds: FOOT.rpgLockSeconds, rocketEvery: FOOT.rpgReloadSeconds,
  rocketAim: .15, direct: RAIDER.directDamage, splash: RAIDER.splashDamage, splashMetres: FOOT.rpgSplashRadius,
  hitRadius: RAIDER.hitRadius, runMps: 5, mendBelow: .6});

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

// The probe of tools/test-home-ground.mjs with a shed beside it: a finished coop at (3, 5), a shed at (10, 4), a
// tower at (13, 7) and a panel on every edge of the ground. No gate stands: the shed's lane blocks one at (8, 0), so `build` leaves
// it out. `keeperHome` gives the keepers a gate.
export function probeHome() {
  let home = newHome('Probe');
  home = markBuild(home, {kind: 'coop', i: 3, j: 5, turn: 0, stage: 0});
  home = {...home, loads: {...home.loads, coop: {i: 3, j: 5}}, eggs: 40};
  for (let n = 0; n < 4; n++) home = raiseBuild(home, 'coop');
  home = {...home, builds: [...home.builds, {kind: 'shed', i: 10, j: 4, turn: 0, stage: 4},
    {kind: 'tower', i: 13, j: 7, turn: 0, stage: 4}]};
  home = build(home, {kind: 'gate', i: 8, j: 0, axis: 'x'});
  const edge = homeBounds(home);
  for (let i = edge.i0; i < edge.i1; i++) for (const j of [edge.j0, edge.j1]) home = build(home, {kind: 'panel', i, j, axis: 'x'});
  for (let j = edge.j0; j < edge.j1; j++) for (const i of [edge.i0, edge.i1]) home = build(home, {kind: 'panel', i, j, axis: 'z'});
  return {...home, raids: {...home.raids, testDone: true, sittings: 5}};
}

// RADIO-HOME-KEEPERS: the probe with its people moved in and their pieces standing: every keeper in `folk` (each with a hut of his own), a
// second tower for Rook and Wren, a full tank beside the cannon's post and a greenhouse for the growers. With
// `braced` every panel is braced with timber (level 2), as the card's measurement of the keepers alone asks.
export const KEEPER_FOLK = Object.freeze(['finch', 'slack', 'mr-penny', 'growers', 'dace', 'hetty', 'lug']);
export function keeperHome(start = probeHome(), {folk = KEEPER_FOLK, braced = false, second = true, litres = 1000, gate = true} = {}) {
  // Each person who has moved in has a hut of his own (a saved ground reads no other way): the first at (8, 14), the rest on the
  // first free cells in a fixed scan.
  let home = {...start,
    builds: [...start.builds, {kind: 'tank', i: 16, j: 3, turn: 0, stage: 4, litres, filled: 0},
      {kind: 'greenhouse', i: 3, j: 13, turn: 0, stage: 4}, ...(second ? [{kind: 'tower', i: 16, j: 12, turn: 0, stage: 4}] : [])],
    pots: [...(start.pots ?? []), ...greenhousePots({i: 3, j: 13})],
    pieces: braced ? start.pieces.map(piece => piece.kind === 'panel' ? {...piece, level: 2} : piece) : start.pieces};
  const huts = [];
  for (const id of folk) {
    let spot = null;
    if (!huts.length) spot = {i: 8, j: 14};
    else for (let i = 1; i < 20 && !spot; i++) for (let j = 1; j < 20 && !spot; j++) if (!buildRefusal(home, {kind: 'hut', i, j, turn: 0, stage: 4})) spot = {i, j};
    huts.push({id, hut: spot});
    home = {...home, builds: [...home.builds, {kind: 'hut', ...spot, turn: 0, stage: 4}]};
  }
  home = {...home, folk: huts.map(row => ({id: row.id, hut: {...row.hut}, arrived: true}))};
  if (!gate) return home;
  // The only edge the shed, tower, tank and huts leave a lane for is the west fence at j 16: four panels come out, the gate goes in.
  const open = {...home, pieces: home.pieces.filter(piece => !(piece.kind === 'panel' && piece.axis === 'z' && piece.i === 0 && piece.j >= 16 && piece.j < 20))};
  return build(open, {kind: 'gate', i: 0, j: 16, axis: 'z'});
}

// The rows of the raid a body stands for: wave 1's riders, the later waves' mirrored riders and any sneaks.
const bodies = raid => [...raid.riders, ...(raid.sneaks ?? [])];
const standing = (raid, hurt) => bodies(raid).filter(row => !row.fled && Math.min(row.health, hurt.get(row.id) ?? row.health) > 0);

// `until(raid, seconds)` stops the raid part-way, for a picture of a moment in it (tools/scenarios/open-home-holdout.mjs).
// `keepers` turns the radio's switch on for the keepers' rule, `alone` leaves the raid to them (no car, no weapons), `warned`
// has them at their posts before the first wave and `van` is Dot's van.
export function playHomeRaid(seed, word, difficulty, {home: start = probeHome(), log = null, until = null, keepers = false,
  alone = false, warned = true, van = false} = {}) {
  const P = HOME_PLAYER, rng = holdoutDraw(seed, 'measurement/home-player');
  const b = homeBounds(start), low = groundPoint(b.i0, b.j0), high = groundPoint(b.i1, b.j1);
  const yard = {x0: low.x + P.wallInset, z0: low.z + P.wallInset, x1: high.x - P.wallInset, z1: high.z - P.wallInset};
  const inside = at => at.x > low.x && at.x < high.x && at.z > low.z && at.z < high.z;
  const blocks = start.builds.filter(row => row.stage === 4).map(row => {
    const at = buildInLand(row);
    return {x: at.x, z: at.z, r: Math.max(at.width, at.depth) / 2 + 1.4};
  });
  const middle = groundCentre(start);
  const car = {x: middle.x, z: middle.z + 6, yaw: Math.PI, speed: 0};
  let home = start, raid = startHomeRaid(home, seed, false, difficulty, word);
  const hurt = new Map();
  const hit = (row, damage) => hurt.set(row.id, Math.max(0, Math.min(row.health, hurt.get(row.id) ?? row.health) - damage));
  let onFoot = false, player = null, aimYaw = car.yaw, aimClock = 0, getOut = 0, getIn = 0, mending = false;
  let bombAt = 0, boltAt = 0, rocketAt = 0, ammo = FOOT.rpgAmmo, seconds = 0, bombs = [];
  const tally = {runOvers: 0, bombs: 0, bombDowns: 0, bolts: 0, boltHits: 0, rockets: 0, rocketHits: 0, taken: 0, heart: 0, wave1: null,
    ram: 0, pry: 0, crate: 0, crates: 0, pin: 0, sack: 0};
  const heartOf = () => raid.holdout?.place.hearts ?? [];
  const atWall = row => raid.holdout && row.foot && row.holdout && fromHeart(raid.holdout, row.position) <= P.atWall;
  for (let n = 0; n < 30 * 1500 && !raid.outcome && !until?.(raid, seconds); n++) {
    const t = seconds, h = raid.holdout, powers = h ? holdoutPowers(h) : null, live = standing(raid, hurt);
    const prying = live.filter(atWall);
    if (!(h?.breath && h.heart < h.bar)) mending = false;
    if (h?.breath && h.heart < h.bar * P.mendBelow) mending = true;
    const wantFoot = prying.length > 0 || mending;
    if (alone) {
      // The player leaves the raid to the keepers.
    } else if (!onFoot) {
      let target, park = false;
      if (wantFoot) {
        const foe = prying.sort((a, c) => gap(car, a.position) - gap(car, c.position))[0];
        const wall = foe ? foe.position : null;
        const centre = foe ? heartOf().sort((a, c) => gap(a, wall) - gap(c, wall))[0] : heartOf()[0];
        const from = wall ?? centre, d = gap(from, centre) || 1, r = foe ? P.parkMetres : centre.radius + 4;
        const along = foe ? {x: (from.x - centre.x) / d, z: (from.z - centre.z) / d} : {x: 0, z: 1};
        target = {x: from.x + along.x * r, z: from.z + along.z * r}; park = true;
      } else {
        const prey = live.filter(row => inside(row.position) && !atWall(row))
          .sort((a, c) => gap(car, a.position) - gap(car, c.position))[0];
        if (prey) target = prey.position;
        else {
          const far = live.sort((a, c) => gap(car, a.position) - gap(car, c.position))[0];
          target = far ? far.position : middle; park = true;
        }
      }
      target = {x: Math.max(yard.x0, Math.min(yard.x1, target.x)), z: Math.max(yard.z0, Math.min(yard.z1, target.z))};
      aimClock -= DT;
      if (aimClock <= 0) {
        aimClock += P.aimEvery;
        aimYaw = Math.atan2(target.x - car.x, target.z - car.z) + rng.range(-P.aimError, P.aimError);
      }
      car.yaw += Math.max(-P.turn * DT, Math.min(P.turn * DT, wrap(aimYaw - car.yaw)));
      const far = gap(car, target);
      let want = park ? Math.min(P.mps, Math.sqrt(2 * P.accel * Math.max(0, far - .5))) : P.mps;
      if (Math.abs(wrap(aimYaw - car.yaw)) > P.turnAngle) want = Math.min(want, P.turnMps);
      car.speed = car.speed < want ? Math.min(want, car.speed + P.accel * DT) : Math.max(want, car.speed - P.accel * 2 * DT);
      car.x += Math.sin(car.yaw) * car.speed * DT; car.z += Math.cos(car.yaw) * car.speed * DT;
      // The fence and the buildings stop the car; a knock costs it most of its speed.
      const kept = {x: Math.max(yard.x0, Math.min(yard.x1, car.x)), z: Math.max(yard.z0, Math.min(yard.z1, car.z))};
      if (kept.x !== car.x || kept.z !== car.z) { Object.assign(car, kept); car.speed *= .3; }
      for (const block of blocks) {
        const d = gap(car, block);
        if (d >= block.r) continue;
        const k = block.r / (d || 1);
        car.x = block.x + (car.x - block.x) * k; car.z = block.z + (car.z - block.z) * k; car.speed *= .3;
      }
      if (car.speed >= P.runOverMps) for (const row of live) if (gap(car, row.position) <= P.runOverMetres) {
        hit(row, row.health); tally.runOvers++;
      }
      if (t >= bombAt && live.some(row => gap(car, row.position) <= P.bombReach)) {
        bombAt = t + P.bombEvery; tally.bombs++;
        const out = T.projectileSpawnOffset + BOMB.launchSpeed * BOMB.lifetime;
        const carry = {x: Math.sin(car.yaw) * car.speed * BOMB.lifetime, z: Math.cos(car.yaw) * car.speed * BOMB.lifetime};
        const up = T.pointHeight + T.projectileSpawnHeight + T.projectileInitialVerticalSpeed * BOMB.lifetime -
          BOMB.gravity * BOMB.lifetime ** 2 / 2 - .9;
        for (let k = 0; k < P.bombCount; k++) {
          const yaw = car.yaw + k * 2 * Math.PI / P.bombCount;
          bombs.push({at: t + BOMB.lifetime, up, x: car.x + Math.sin(yaw) * out + carry.x, z: car.z + Math.cos(yaw) * out + carry.z});
        }
      }
      // The crossbow's bolt flies the nose's line at 200 m/s; it reaches 80 m within half a second.
      const ahead = row => {
        const dx = row.position.x - car.x, dz = row.position.z - car.z;
        const along = dx * Math.sin(car.yaw) + dz * Math.cos(car.yaw);
        return {row, along, off: Math.abs(dx * Math.cos(car.yaw) - dz * Math.sin(car.yaw))};
      };
      if (t >= boltAt) {
        const lined = live.map(ahead).filter(row => row.along > 0 && row.along <= P.boltRange);
        if (lined.some(row => row.off <= P.boltLined)) {
          boltAt = t + P.boltEvery; tally.bolts++;
          const struck = lined.filter(row => row.off <= RAIDER.hitRadius).sort((a, c) => a.along - c.along)[0];
          if (struck) { hit(struck.row, P.boltDamage); tally.boltHits++; }
        }
      }
      if (park && wantFoot && far < 2.5 && car.speed * 3.6 < FOOT.stepOutBelowKph) {
        getOut += DT;
        if (getOut >= FOOT.stepOutHoldSeconds) {
          onFoot = true; getOut = 0; car.speed = 0; rocketAt = t + P.lockSeconds;
          player = {x: car.x + Math.sin(car.yaw + Math.PI / 2) * 1.2, z: car.z + Math.cos(car.yaw + Math.PI / 2) * 1.2};
        }
      } else getOut = 0;
    } else {
      const foe = prying.sort((a, c) => gap(player, a.position) - gap(player, c.position))[0];
      if (foe && ammo > 0) {
        if (t >= rocketAt) {
          rocketAt = t + P.rocketEvery; ammo--; tally.rockets++;
          const range = gap(player, foe.position), yaw = Math.atan2(foe.position.x - player.x, foe.position.z - player.z) +
            rng.range(-P.rocketAim, P.rocketAim);
          const land = {x: player.x + Math.sin(yaw) * range, z: player.z + Math.cos(yaw) * range};
          const direct = gap(land, foe.position) <= P.hitRadius;
          if (direct) { hit(foe, P.direct); tally.rocketHits++; }
          for (const row of live) {
            if (direct && row === foe) continue;
            const d = gap(land, row.position);
            if (d < P.splashMetres) hit(row, P.splash * (1 - d / P.splashMetres));
          }
        }
      } else {
        const heart = heartOf()[0];
        const target = mending && heart ? {x: heart.x, z: heart.z + heart.radius + 1} : car;
        const far = gap(player, target), stop = target === car ? FOOT.reentryRangeMeters - .5 : .2;
        if (far > stop) {
          const step = Math.min(far - stop, P.runMps * DT), yaw = Math.atan2(target.x - player.x, target.z - player.z);
          player = {x: player.x + Math.sin(yaw) * step, z: player.z + Math.cos(yaw) * step};
        }
        if (!(mending && !foe) && gap(player, car) <= FOOT.reentryRangeMeters) {
          getIn += DT;
          if (getIn >= FOOT.reentryHoldSeconds) {
            onFoot = false; getIn = 0; player = null; ammo = FOOT.rpgAmmo + (powers?.rockets ?? 0);
          }
        } else getIn = 0;
      }
    }
    for (const bomb of bombs.filter(row => t + 1e-9 >= row.at)) for (const row of standing(raid, hurt)) {
      const d = Math.hypot(bomb.x - row.position.x, bomb.z - row.position.z, bomb.up);
      if (d < P.bombRadius / 2) { hit(row, row.health); tally.bombDowns++; }
      else if (d < P.bombRadius) hit(row, P.bombDamage * (1 - d / P.bombRadius));
    }
    bombs = bombs.filter(row => t + 1e-9 < row.at);
    if (h?.shove) { car.x += h.shove.x * h.shove.mps * DT; car.z += h.shove.z * h.shove.mps * DT; }
    const actors = bodies(raid).map(row => ({id: row.id, health: Math.min(row.health, hurt.get(row.id) ?? row.health)}));
    const fighter = onFoot ? {position: {...player}, health: 100, knockedDown: false} : null;
    const before = raid.holdout?.stack.rockets ?? 0;
    const step = stepHomeRaid(home, raid, {onFoot, fighter, carPosition: {x: car.x, z: car.z}, difficulty,
      partOfDay: 'dusk', actors, gateOpen: false, mending: onFoot && mending && !prying.length,
      ...(keepers ? {homeRadio: true, homeWarned: warned, homeVan: van} : {})}, DT, seed);
    home = step.home; raid = step.raid; seconds += DT;
    if (raid.holdout && tally.wave1 === null) tally.wave1 = seconds;
    // A rocket crate fills the launcher at once, as the arena's adapter does.
    if ((raid.holdout?.stack.rockets ?? 0) > before) ammo = FOOT.rpgAmmo + raid.holdout.stack.rockets;
    for (const event of step.events) {
      if (event.type === 'holdoutTaken') tally.taken++;
      if (event.type === 'holdoutHeart') {
        tally.heart += event.damage; tally[event.why] = (tally[event.why] ?? 0) + event.damage;
        if (event.why === 'crate') tally.crates++;
      }
      log?.(seconds, event);
    }
  }
  const h = raid.holdout;
  return {outcome: raid.outcome ?? 'unfinished', seconds, waves: raid.waves ?? 1, reached: h ? h.wave + 2 : 1, hand: !!raid.hand,
    heart: h ? h.heart : null, bar: h ? h.bar : null, stack: h ? {...h.stack} : null, tally, home, raid};
}

export function measureHome(word, difficulty, seeds = 100, options = {}) {
  const rows = Array.from({length: seeds}, (_, n) => playHomeRaid(n + 1, word, difficulty, options));
  const wins = rows.filter(row => row.outcome === 'won').length;
  const mean = key => (rows.reduce((sum, row) => sum + row.tally[key], 0) / rows.length).toFixed(1);
  const lengths = rows.map(row => row.seconds).sort((a, c) => a - c);
  return {wins, rows, line: `${word} ${difficulty}: ${wins}/${seeds} won; raids ${lengths[0].toFixed(0)} to ` +
    `${lengths.at(-1).toFixed(0)} s (median ${lengths[Math.floor(seeds / 2)].toFixed(0)}); ${rows[0].waves} waves; ` +
    `run-overs ${mean('runOvers')}, bombs ${mean('bombs')} (${mean('bombDowns')} downs), bolts ${mean('bolts')} ` +
    `(${mean('boltHits')} hits), rockets ${mean('rockets')} (${mean('rocketHits')} direct), ` +
    `pick-ups ${mean('taken')}, heart lost ${mean('heart')}; lost at wave ` +
    `${JSON.stringify(rows.filter(row => row.outcome !== 'won').reduce((m, row) => ({...m, [row.reached]: (m[row.reached] ?? 0) + 1}), {}))}`};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [word = 'Raiding', difficulty = 'medium', seeds = '20'] = process.argv.slice(2).filter(arg => !arg.startsWith('--'));
  const result = measureHome(word, difficulty, Number(seeds));
  console.log(process.argv.includes('--json') ? JSON.stringify({wins: result.wins, line: result.line}) : result.line);
}
