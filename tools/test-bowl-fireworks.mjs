// BOWL-FIREWORKS and BOWL-SHOW-3-ROUND-2: fireworks start only after a night won in insane mode, alone or as the winning
// go of a Turn Show; never after a loss or in an ordinary Show Night. They follow the night's clock. Every star is a
// short bright streak, white-hot at its burst and a dim red at its end; the first burst is a big gold willow in the
// middle of the open sky; every burst is above the stand roofs; smoke stays; a light is in the scene only in an insane
// night. No browser and no save.
// test-reads: src/bowl/
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {BOWL_STAND} from '../src/bowl/bowl-stadium.js';
import {FIREWORKS, burstAt, burstsBy, createBowlFireworksView, fireworksSeconds, fireworksSince, isOpener, shapeOf, shellOffset,
  shellsAlive, starColour} from '../src/bowl/bowl-fireworks.js';

let checks = 0;
const ok = (actual, label) => { assert.ok(actual, label); checks++; };
const equal = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const state = (night = {}, status = 'bowl_break') => ({status, bowlNight: {insane: true, phase: 'complete', clock: 12, resultAt: 10, ...night}});

equal(fireworksSince(state()), 2, 'a night won in insane mode');
equal(fireworksSince(state({insane: false})), null, 'none in an ordinary Show Night');
equal(fireworksSince(state({phase: 'result'})), null, 'none after an event that does not win the night, or a loss');
equal(fireworksSince(state({}, 'racing')), null, 'none while driving');
equal(fireworksSince({status: 'bowl_break'}), null, 'none without a night');
const turn = state({turn: true, phase: 'turn'});
equal(fireworksSince(turn, {lastGo: {settled: {wonNight: false}}}), null, 'a Turn Show go that wins no night');
equal(fireworksSince(turn, {lastGo: {settled: {wonNight: true}}}), 2, 'the go that completes a driver\'s night');

equal([burstsBy(null), burstsBy(0), burstsBy(burstAt(0)), burstsBy(burstAt(3)), burstsBy(99)], [0, 0, 1, 4, FIREWORKS.shells],
  'shells burst one after another');
ok(fireworksSeconds() > FIREWORKS.before + 4, 'and go on well after the results card comes up');

{
  // The first thing the player sees is a big gold willow in the middle of the open sky, before the card comes up.
  const opener = shellOffset(0);
  ok(isOpener(0) && shapeOf(0) === 1 && opener.side === 0 && opener.size > 1.4, 'the opener is a big willow in the middle');
  ok(burstAt(0) + 1 < FIREWORKS.before, 'and it bursts, with time to be seen, before the results card');
  // The results card stands in the middle of the picture, so no other shell bursts there, and both sides get some.
  const offsets = Array.from({length: FIREWORKS.shells - 1}, (_, index) => shellOffset(index + 1));
  ok(offsets.every(({side}) => Math.abs(side) >= FIREWORKS.sideMin && Math.abs(side) <= FIREWORKS.side), 'no other burst is behind the results card');
  ok(offsets.filter(({side}) => side < 0).length >= 8 && offsets.filter(({side}) => side > 0).length >= 8, 'and both sides of it get plenty');
  equal(shellOffset(3), shellOffset(3), 'a shell bursts in the same place every time');
  // The chase camera is about 6 m up, and the stands rise to BOWL_STAND.top, so every burst's centre is at least 4 m above them.
  ok(Array.from({length: FIREWORKS.shells}, (_, index) => shellOffset(index))
    .every(({far, side, deg}) => 5.8 + Math.hypot(far, side) * Math.tan(deg * Math.PI / 180) >= BOWL_STAND.top + 4), 'every burst is above the stand roofs');
  // Two or three are always going from when the card comes up until the last of them bursts.
  let least = 99;
  for (let since = FIREWORKS.before; since <= burstAt(FIREWORKS.shells - 1); since += .05) least = Math.min(least, shellsAlive(since));
  ok(least >= 2, `at least two shells in the air the whole time (${least})`);
}
{
  // A star is white-hot at its burst, its own colour soon after, and a deep shade of that colour at its end.
  const [r0, g0, b0] = starColour([0, 1, 0], 0), [r1, g1, b1] = starColour([0, 1, 0], .16), [r2, g2, b2] = starColour([0, 1, 0], 1);
  ok(r0 > .9 && g0 > .9 && b0 > .7, 'white-hot at the burst');
  equal([r1, g1, b1], [0, 1, 0], 'its own colour soon after');
  ok(g2 > 0 && g2 < .5 && r2 === 0 && b2 === 0, 'a deep shade of its own colour at the end, not white');
}

const view = createBowlFireworksView(), camera = new THREE.PerspectiveCamera(55, 1.6, .1, 1000);
camera.position.set(0, 5.8, 0);
camera.lookAt(0, 12, 26); camera.updateMatrixWorld(true);
const streaks = view.streaks.mesh, smoke = view.smoke.points, cores = view.cores.points;
equal(view.update(state({insane: false}), null, camera, .016), 0, 'nothing for an ordinary night');
ok(!streaks.visible && !smoke.visible && !cores.visible, 'and nothing drawn');
ok(view.light.parent === null, 'and no light in the scene');
const night = state({clock: 10});
const at = since => { night.bowlNight.clock = 10 + since; return view.update(night, null, camera, 1 / 60); };

// Two seconds after the win: one big burst in the open sky, in the middle of the picture, over a clear screen.
{
  for (let i = 0; i <= 120; i++) at(i / 60);
  ok(view.light.parent === view.group, 'an insane night has its firework light');
  ok(streaks.visible && view.streaks.drawn >= 90, `the opener's streaks are drawn (${view.streaks.drawn})`);
  const heads = new THREE.Vector3(), position = view.streaks.geometry.attributes.position;
  let middle = 0, visibleHeads = 0;
  for (let i = 0; i < view.streaks.drawn; i++) {
    heads.fromBufferAttribute(position, 4 * i + 2).project(camera);
    if (heads.z < 1 && Math.abs(heads.x) < 1 && Math.abs(heads.y) < 1) visibleHeads++;
    if (Math.abs(heads.x) < .45 && heads.y > -1 && heads.y < 1.2) middle++;
  }
  ok(middle >= 60, `most of the first burst is in the middle of the picture (${middle} of ${view.streaks.drawn})`);
  ok(visibleHeads >= 60, `and in view (${visibleHeads})`);
}
// A burst is white-hot first: its centre is drawn big and bright, then it is gone.
{
  at(burstAt(2) + .05);
  const sizes = [...cores.geometry.attributes.aSize.array.slice(0, cores.geometry.drawRange.count)];
  ok(sizes.length >= 1 && Math.max(...sizes) > 6, 'a white-hot centre at the burst');
}
// Smoke stays after each burst and the light flashes at each.
{
  at(burstAt(1) + 3.5);
  ok(smoke.geometry.drawRange.count >= 4, `thin smoke stays (${smoke.geometry.drawRange.count} puffs)`);
  const alpha = smoke.geometry.attributes.aAlpha.array;
  ok([...alpha.slice(0, smoke.geometry.drawRange.count)].every(value => value >= 0 && value <= .25), 'thin enough to see the sky through');
  at(burstAt(5) + .02);
  const bright = view.light.intensity;
  at(burstAt(5) + .4);
  ok(bright > 10000 && view.light.intensity < bright * .2, 'each burst throws a flash of its colour that dies away');
}
let most = 0;
for (let i = 0; i < 60 * 12; i++) { at(i / 60); most = Math.max(most, view.streaks.drawn); }
ok(most > 250 && most <= view.streaks.count, `drawn in one batch of streaks (${most} at most)`);
ok(view.streaks.material.depthTest === false, 'the stands never hide a shell');
const lift = at(5);
ok(lift > FIREWORKS.lift * .9, 'the camera lifts its eyes');
const snapshot = [...view.streaks.geometry.attributes.position.array.slice(0, 60)];
view.update(night, null, camera, 0);
equal([...view.streaks.geometry.attributes.position.array.slice(0, 60)], snapshot, 'a stopped clock holds them where they are');

// A camera that turns and moves while the shells are up keeps them in front of it.
camera.position.set(40, 5.8, -30); camera.lookAt(80, 12, -30); camera.updateMatrixWorld(true);
at(3.2);
{
  const here = new THREE.Vector3(), position = view.streaks.geometry.attributes.position;
  let inView = 0;
  for (let i = 0; i < view.streaks.drawn; i++) {
    here.fromBufferAttribute(position, 4 * i + 2).project(camera);
    if (Math.abs(here.x) < 1.25 && Math.abs(here.y) < 1.4 && here.z < 1) inView++;
  }
  ok(view.streaks.drawn > 150 && inView > view.streaks.drawn * .8, `after the camera turned, ${inView} of ${view.streaks.drawn} streaks are in front of it`);
}
at(fireworksSeconds() + 1);
ok(!streaks.visible && !smoke.visible, 'then they end');
night.bowlNight.insane = false;
view.update(night, null, camera, .016);
ok(view.light.parent === null, 'and a night that is not insane takes the light away');
view.dispose();

console.log(`test-bowl-fireworks: ${checks} checks passed`);
