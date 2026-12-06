// NIGHTS-THINGS: Old Smoke's furnace stopped on the East Road at midnight with its doors open, its fire, its light on the road and
// its step, in the frame of Night 5's "his fire" (src/world/jobs/night-5-last.js). One picture with the open furnace and one
// of the same frame with the doors shut; then the fire put out, and a nearer view of the mouth and the step.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {call, hisFireStep, startNight5, nightLedger, raise, turn, furnaceStop, cut} from '../nights-things-stand.mjs';

const settle = async (context, seconds = 3) => {
  await context.evaluate(`new Promise(done => setTimeout(done, ${Math.round(seconds * 1000)}))`);
  await context.evaluate(call('frame'));
};

const measure = () => {
  const scene = window.__render.scene, look = scene.getObjectByName("Old Smoke's furnace, stopped, doors open");
  const rig = scene.getObjectByName("Old Smoke's moving furnace rig"), figure = scene.getObjectByName('story-person-clinker-folk');
  rig.updateMatrixWorld(true);
  const inverse = rig.matrixWorld.clone().invert(), local = node => node.getWorldPosition(node.position.clone()).applyMatrix4(inverse);
  let pelvis = null;
  figure?.traverse(node => { if (node.isBone && /^pelvis/.test(node.name)) pelvis = local(node); });
  const step = scene.getObjectByName("The furnace's step"), light = scene.getObjectByName('Light of the open furnace');
  // The tread under the hip: cast a ray down from the hip through the step alone.
  let seat = null;
  if (pelvis && step) {
    const origin = pelvis.clone().applyMatrix4(rig.matrixWorld), ray = new origin.constructor(0, -1, 0);
    const hits = [];
    const position = step.geometry.attributes.position, a = origin.clone(), triangle = [a.clone(), a.clone(), a.clone()];
    step.updateMatrixWorld(true);
    for (let i = 0; i < position.count; i += 3) {
      for (let k = 0; k < 3; k++) triangle[k].fromBufferAttribute(position, i + k).applyMatrix4(step.matrixWorld);
      const [p, q, r] = triangle, e1 = q.clone().sub(p), e2 = r.clone().sub(p), h = ray.clone().cross(e2), det = e1.dot(h);
      if (Math.abs(det) < 1e-9) continue;
      const s = origin.clone().sub(p), u = s.dot(h) / det, qv = s.clone().cross(e1), v = ray.dot(qv) / det, t = e2.dot(qv) / det;
      if (u >= 0 && v >= 0 && u + v <= 1 && t > 0) hits.push(t);
    }
    seat = hits.length ? +Math.min(...hits).toFixed(3) : null;
  }
  const doors = look?.children.filter(node => node.isGroup && /fire door/.test(node.children[0]?.name ?? '')).map(node => +node.rotation.y.toFixed(2));
  return {visible: look?.visible === true, stepVisible: step?.visible === true, light: light?.visible && light.parent.visible ? +light.intensity.toFixed(1) : 0,
    doors, pelvis: pelvis && [+pelvis.x.toFixed(2), +pelvis.y.toFixed(2), +pelvis.z.toFixed(2)], hipOverTread: seat,
    oldVentsShown: (() => { let shown = 0; rig.traverse(node => { if (/old-smoke-vent-\d-glow/.test(node.name) && node.visible) shown++; }); return shown; })()};
};

export async function run(context) {
  await startNight5(context, nightLedger([{type: 'mark', id: 'rule-fire-for-work'}]), 'Furnace look');
  const stop = furnaceStop();
  await context.evaluate(call('stage', hisFireStep({stop})));
  await context.evaluate('window.__qaApp.duel.state.arena.worldJob.chapter.night = true');
  await settle(context, 8);
  const open = await context.evaluate('(' + measure.toString() + ')()');
  assert.equal(open.visible, true);
  assert.equal(open.stepVisible, true);
  assert.ok(open.light > 30, 'the open furnace lights the road');
  assert.equal(open.oldVentsShown, 0, 'the barred door does not glow through the open firebox');
  assert.ok(open.doors.every(angle => Math.abs(angle) > 2), 'both doors swung wide');
  // Old Smoke's hip stands over the step's lower tread, about a hand's depth above it.
  assert.ok(open.hipOverTread !== null && open.hipOverTread > .05 && open.hipOverTread < .2, 'Old Smoke sits on the step: ' + open.hipOverTread);
  await context.screenshot('furnace-open');

  await context.evaluate(call('patch', {furnaceOpen: null}));
  await settle(context, 1.5);
  const shut = await context.evaluate('(' + measure.toString() + ')()');
  assert.equal(shut.visible, false);
  await context.screenshot('furnace-shut');

  await context.evaluate(call('patch', {furnaceOpen: true, furnaceQuenched: true}));
  await settle(context, 3);
  const quenched = await context.evaluate('(' + measure.toString() + ')()');
  assert.equal(quenched.light, 0);
  await context.screenshot('furnace-put-out');

  await context.evaluate(call('patch', {furnaceQuenched: null}));
  const eye = turn(stop.position, stop.heading, 2.6, -8.6);
  const near = cut(raise(eye, 1.5), raise(turn(stop.position, stop.heading, -.4, -4.6), 1.6), 50);
  await context.evaluate(`Object.assign(window.__qaApp.duel.state.arena.worldJob.chapter, {camera: ${JSON.stringify(near)}})`);
  await settle(context, 2.5);
  await context.screenshot('furnace-open-near');
  await writeFile(join(context.outputDir, 'furnace-open.json'), JSON.stringify({stop, open, shut, quenched}, null, 2));
}
