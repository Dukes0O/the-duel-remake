// BOWL-SHOW-3-ROUND-2: the smoke trail and the spark streaks, and the missile view that uses them, built and stepped
// without a browser. The pictures themselves are looked at in the look sheets.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createSmokeTrail, createStreaks} from '../src/bowl/bowl-ribbon.js';
import {createBowlMissileView} from '../src/bowl/bowl-missile-view.js';
import {MISSILE_RULES} from '../src/bowl/bowl-missile.js';

let checks = 0;
const ok = (value, message) => { assert.ok(value, message); checks++; };
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks++; };

// A trail is one ribbon: two vertices a piece, drawn as quads between neighbours, aged, thinned and dropped.
{
  const trail = createSmokeTrail({max: 10, seconds: 2});
  equal(trail.step(0), 0, 'nothing laid, nothing left');
  ok(!trail.mesh.visible, 'and nothing drawn');
  for (let i = 0; i < 4; i++) trail.add({x: i, y: 1, z: 0});
  equal(trail.step(.5), 4, 'four pieces');
  equal(trail.geometry.drawRange.count, 3 * 6, 'three quads between four pieces');
  ok(trail.mesh.visible, 'drawn');
  const age = trail.geometry.attributes.aAge.array;
  ok(age[0] === .25 && age[2] === .25, 'each is a quarter of its two seconds old');
  ok(trail.geometry.attributes.aSide.array[0] === -1 && trail.geometry.attributes.aSide.array[1] === 1, 'one vertex each side');
  equal(trail.step(1.6), 0, 'every piece is gone by two seconds');
  ok(!trail.mesh.visible, 'and the ribbon with them');
  for (let i = 0; i < 25; i++) trail.add({x: i, y: 0, z: 0});
  ok(trail.samples.length === 10, 'it never holds more than its limit, dropping the oldest');
  trail.clear();
  equal(trail.samples.length, 0, 'clear empties it');
  trail.dispose();
}

// Streaks: a head as bright as asked and a tail that fades to nothing, never more than were made.
{
  const streaks = createStreaks(5);
  streaks.set(0, {x: 1, y: 2, z: 3}, {x: 0, y: 2, z: 3}, [1, .5, .25]);
  streaks.used(1);
  const colour = streaks.geometry.attributes.color.array;
  equal([colour[6], colour[7], colour[8]], [1, .5, .25], 'the head is full colour');
  equal([colour[0], colour[1], colour[2]], [0, 0, 0], 'the tail is dark');
  equal(streaks.geometry.drawRange.count, 6, 'one card, two triangles');
  streaks.used(99);
  equal(streaks.drawn, 5, 'never more than it has');
  streaks.used(0);
  ok(!streaks.mesh.visible, 'none drawn, none visible');
  ok(streaks.material.depthTest === false && streaks.material.blending === THREE.AdditiveBlending, 'drawn over the picture and shining');
  streaks.dispose();
}

// The missile view: a round and its flame, a trail that outlives the flight, a ragged burst, and a ring that opens.
{
  const emitted = [];
  const view = createBowlMissileView({puffs: {emit: (at, options) => emitted.push({at: at.clone(), options})}});
  const find = name => { let found = null; view.group.traverse(node => { if (node.name === name) found = node; }); return found; };
  const night = {cpuDifficulty: 'medium'};
  const rival = new THREE.Object3D(); rival.position.set(50, 0, 0);
  const trucks = [new THREE.Object3D(), rival];
  const frame = (missile, dt = 1 / 60) => view.update({bowlMissile: missile, bowlNight: night, opponents: [{}]}, trucks, dt, true);
  const flightAt = x => ({sight: false, target: null, flight: {x, y: 3, z: 0, line: {x: 1, y: 0, z: 0}}, burst: null});

  frame(flightAt(0));
  ok(find('Bowl missile').visible, 'the round is drawn in flight');
  ok(find('Bowl missile').scale.x > 1.5, 'larger than a real one, so it reads from the chase camera');
  ok(find('Bowl missile flame') && find('Bowl missile flame core'), 'with a motor flame and a hot core');
  ok(emitted.length >= 6, 'the round leaves the tube in a gout of smoke');
  for (let x = 1; x < 60; x++) frame(flightAt(x * .7));
  const trail = find('Bowl missile smoke trail');
  ok(trail.visible && trail.geometry.drawRange.count > 30 * 6, 'the trail is one ribbon of many pieces');
  frame({sight: false, target: null, flight: null, burst: {x: 40, y: 2, z: 0, at: 'a', hit: true}});
  ok(trail.visible, 'the trail hangs on after the round is gone');
  const burstPuffs = emitted.length;
  ok(burstPuffs > 6, 'the burst throws smoke and dirt');
  const shown = () => view.group.children.filter(node => node.name.startsWith('Bowl missile fireball') && node.visible).length;
  for (let i = 0; i < 12; i++) frame({sight: false, target: null, flight: null, burst: {x: 40, y: 2, z: 0, at: 'a', hit: true}});
  ok(shown() >= 5, 'a fireball of several lumps, not one ball');
  const sizes = new Set(view.group.children.filter(node => node.name.startsWith('Bowl missile fireball') && node.visible).map(node => node.scale.x.toFixed(2)));
  ok(sizes.size >= 4, 'each its own size');
  ok(find('Bowl missile sparks').visible, 'sparks as streaks');
  for (let i = 0; i < 200; i++) frame({sight: false, target: null, flight: null, burst: {x: 40, y: 2, z: 0, at: 'a', hit: true}});
  ok(shown() === 0 && !find('Bowl missile sparks').visible, 'the fire and sparks are over in a second or so');
  ok(!trail.visible, 'and the trail is gone after its two seconds');

  // The ring: open on a rival in range, closing as the lock comes, whole and red once locked.
  const ring = find('Bowl missile lock ring'), closeOf = () => ring.material.uniforms.uClose.value;
  const sight = {sight: true, target: 0, progress: 0, locked: false, flight: null, burst: null};
  frame(sight);
  ok(ring.visible && closeOf() === 0, 'open, as wide as it goes');
  const wide = ring.scale.x;
  frame({...sight, progress: MISSILE_RULES.lockSeconds.medium / 2});
  ok(Math.abs(closeOf() - .5) < 1e-9 && ring.scale.x < wide, 'half closed and smaller at half the lock');
  frame({...sight, progress: MISSILE_RULES.lockSeconds.medium, locked: true});
  ok(closeOf() === 1 && ring.material.uniforms.uColour.value.getHex() === 0xff3a2a, 'whole and red when locked');
  view.dispose();
}
console.log(`bowl ribbon: ${checks} checks passed`);
