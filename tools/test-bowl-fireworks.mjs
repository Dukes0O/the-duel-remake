// BOWL-FIREWORKS: fireworks start only after a night won in insane mode, alone or as the winning go of a Turn Show;
// never after a loss or in an ordinary Show Night. They follow the night's clock and are drawn in one batch of points.
// No browser and no save.
// test-reads: src/bowl/
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {FIREWORKS, burstAt, burstsBy, createBowlFireworksView, fireworksSeconds, fireworksSince, shellOffset} from '../src/bowl/bowl-fireworks.js';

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
  // The results card stands in the middle of the picture, so no shell bursts there, and both sides get some.
  const offsets = Array.from({length: FIREWORKS.shells}, (_, index) => shellOffset(index));
  ok(offsets.every(({side}) => Math.abs(side) >= FIREWORKS.sideMin && Math.abs(side) <= FIREWORKS.side), 'none bursts behind the results card');
  ok(offsets.filter(({side}) => side < 0).length >= 5 && offsets.filter(({side}) => side > 0).length >= 5, 'and both sides of it get some');
  equal(shellOffset(3), shellOffset(3), 'a shell bursts in the same place every time');
}

const view = createBowlFireworksView(), camera = new THREE.PerspectiveCamera();
camera.position.set(0, 5, 0);
camera.lookAt(0, 3, 20);
const points = view.group.children[0];
equal(view.update(state({insane: false}), null, camera, .016), 0, 'nothing for an ordinary night');
ok(!points.visible, 'and nothing drawn');
let lift = 0, most = 0;
const night = state({clock: 10});
for (let i = 0; i < 60 * 6; i++) {
  night.bowlNight.clock = 10 + i / 60;
  lift = view.update(night, null, camera, 1 / 60);
  most = Math.max(most, points.geometry.drawRange.count);
}
ok(points.visible && most > 300 && most <= points.geometry.attributes.position.count, `drawn in one batch (${most} points at most)`);
ok(lift > FIREWORKS.lift * .9, 'the camera lifts its eyes');
ok(points.material.depthTest === false, 'the stands never hide a shell');
const first = points.geometry.attributes.position;
const seen = new THREE.Vector3().fromBufferAttribute(first, 0);
ok(seen.z > 20 && seen.y > camera.position.y, 'ahead of the camera and above it');
const again = [...first.array.slice(0, 30)];
view.update(night, null, camera, 0);
equal([...first.array.slice(0, 30)], again, 'a stopped clock holds them where they are');
// A camera that turns and moves while the shells are up keeps them in front of it.
camera.fov = 55; camera.aspect = 1.6; camera.updateProjectionMatrix();
camera.position.set(40, 5, -30); camera.lookAt(80, 3, -30); camera.updateMatrixWorld(true);
night.bowlNight.clock = 12.2;
view.update(night, null, camera, 0);
{
  const count = points.geometry.drawRange.count, here = new THREE.Vector3();
  let inView = 0;
  for (let i = 0; i < count; i++) {
    here.fromBufferAttribute(points.geometry.attributes.position, i).project(camera);
    if (Math.abs(here.x) < 1.25 && Math.abs(here.y) < 1.3 && here.z < 1) inView++;
  }
  ok(count > 200 && inView > count * .8, `after the camera turned, ${inView} of ${count} points are in front of it`);
}
night.bowlNight.clock = 10 + fireworksSeconds() + 1;
view.update(night, null, camera, 1);
ok(!points.visible, 'then they end');
view.dispose();

console.log(`test-bowl-fireworks: ${checks} checks passed`);
