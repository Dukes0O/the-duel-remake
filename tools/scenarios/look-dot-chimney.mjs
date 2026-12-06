// NIGHTS-THINGS: Dot's Diner on the Boneyard road after Night 1 (src/world/dot-diner-look.js), her oven's chimney cold and
// then smoking by the ledger (`dot-oven-lit`), by day as Day 4's girder haul passes it, from near and from the road, and at
// night. The look stand of tools/nights-things-stand.mjs starts the Long Cold, one of the two chapters that draw the diner;
// the camera is put at the diner (the Long Cold draws it near its camera, as Day 4 draws it near the car). Memory-only
// storage.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {call, cut, near, nightLedger, raise, startNight5} from '../nights-things-stand.mjs';
import {NIGHT_1_DINER, NIGHT_1_SITES} from '../../src/world/jobs/night-1.js';

const oven = NIGHT_1_SITES.oven.position, diner = {x: NIGHT_1_DINER.x, z: NIGHT_1_DINER.z};
const front = {x: -Math.cos(NIGHT_1_DINER.heading), z: Math.sin(NIGHT_1_DINER.heading)};
const out = (metres, side) => near(oven, front.x * metres + front.z * side, front.z * metres - front.x * side);
const settle = async (context, seconds = 2) => {
  await context.evaluate(`new Promise(done => setTimeout(done, ${Math.round(seconds * 1000)}))`);
  await context.evaluate(call('frame'));
};
const world = 'window.__qaApp.duel.state.arena.worldJob';
const camera = values => `Object.assign(${world}.chapter, {camera: ${JSON.stringify(values)}})`;
const marks = lit => `(() => { const marks = ${world}.chapter.ledger.marks; const at = marks.indexOf('dot-oven-lit');
  if (${lit} && at < 0) marks.push('dot-oven-lit'); if (!${lit} && at >= 0) marks.splice(at, 1); return marks.includes('dot-oven-lit'); })()`;
const measure = `(() => { const look = window.__render.scene.getObjectByName("Dot's Diner on the Boneyard road");
  const shown = node => { for (let n = node; n; n = n.parent) if (!n.visible) return false; return true; };
  const ovenModel = look?.getObjectByName("Dot's brick bread oven");
  return {drawn: shown(look), diner: !!look && look.children.some(node => node.visible && node !== ovenModel && node.children.length > 0),
    oven: (ovenModel?.children.length ?? 0) > 2, smoke: shown(look?.getObjectByName("Smoke from Dot's chimney")),
    fire: shown(look?.getObjectByName("Fire in Dot's oven")), light: +(look?.getObjectByName("Light of Dot's oven")?.intensity ?? 0).toFixed(1)}; })()`;

export async function run(context) {
  await startNight5(context, nightLedger([]), 'Dot look');
  await context.evaluate(call('stage', {id: 'look', kind: 'night-5-action', action: 'still', stationary: true, seconds: 9999, then: 'done',
    camera: cut(raise(out(12, 7), 2.4), raise(diner, 2), 55), chapterStage: {positions: [], footStart: null, carStart: null, resetActors: true}}));
  await context.evaluate(`${world}.chapter.night = false`);
  await context.waitFor(`window.__render.scene.getObjectByName("Dot's Diner on the Boneyard road")?.userData.ready !== undefined`, "Dot's diner made", 30000);
  await context.evaluate(`window.__render.scene.getObjectByName("Dot's Diner on the Boneyard road").userData.ready`);
  assert.equal(await context.evaluate(marks(false)), false);
  await settle(context, 4);
  const cold = await context.evaluate(measure);
  assert.equal(cold.drawn, true, "Dot's diner stands on the Boneyard road");
  assert.equal(cold.diner, true, 'the diner is drawn');
  assert.equal(cold.oven, true, 'her oven is drawn');
  assert.equal(cold.smoke, false, 'a cold chimney');
  assert.equal(cold.fire, false);
  await context.screenshot('dot-chimney-cold');

  assert.equal(await context.evaluate(marks(true)), true);
  await settle(context, 3);
  const lit = await context.evaluate(measure);
  assert.equal(lit.smoke, true, 'the chimney smokes once her oven is lit');
  assert.equal(lit.fire, true);
  assert.ok(lit.light > 1, 'the oven lights her doorstep');
  await context.screenshot('dot-chimney-smoking');

  // From the Boneyard road, as the haul goes by.
  await context.evaluate(camera(cut(raise(out(62, -18), 2.2), raise(near(diner, 0, 0), 3), 50)));
  await settle(context, 2);
  await context.screenshot('dot-chimney-smoking-from-the-road');
  assert.equal(await context.evaluate(marks(false)), false);
  await settle(context, 2);
  await context.screenshot('dot-chimney-cold-from-the-road');

  // At night, lit.
  assert.equal(await context.evaluate(marks(true)), true);
  await context.evaluate(`${world}.chapter.night = true`);
  await context.evaluate(camera(cut(raise(out(12, 7), 2.4), raise(diner, 2), 55)));
  await settle(context, 3);
  await context.screenshot('dot-chimney-smoking-at-night');
  await writeFile(join(context.outputDir, 'dot-chimney.json'), JSON.stringify({cold, lit}, null, 2));
}
