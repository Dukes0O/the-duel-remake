// NIGHTS-THINGS: Odessa's plate on Big Bess's tank (src/world/bess-plate-look.js), seen from where the player's car follows
// her on the East Road: plated, and the same frame bare; then with two plates knocked off, and a nearer view of the plate.
// Bess is set up as the chapter's escort truck with `plated` (and `platesLost`) on her actor, the data the scene reads.
// Memory-only storage; the look stand of tools/nights-things-stand.mjs.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {call, cut, furnaceStop, nightLedger, raise, startNight5, turn} from '../nights-things-stand.mjs';

const settle = async (context, seconds = 2) => {
  await context.evaluate(`new Promise(done => setTimeout(done, ${Math.round(seconds * 1000)}))`);
  await context.evaluate(call('frame'));
};
const bess = values => `(() => { const w = window.__qaApp.duel.state.arena.worldJob; w.definition.escortTruck = 'big-bess';
  w.actors = (w.actors || []).filter(actor => actor.id !== 'big-bess'); w.actors.push(${JSON.stringify(values)}); return true; })()`;
const measure = `(() => { const plate = window.__render.scene.getObjectByName("Odessa's plate on Bess's tank"); if (!plate) return {found: false};
  const shown = node => { for (let n = node; n; n = n.parent) if (!n.visible) return false; return true; };
  return {found: true, visible: shown(plate), plates: plate.children.filter(shown).map(node => node.name.replace('Plate on Bess, ', ''))}; })()`;

export async function run(context) {
  await startNight5(context, nightLedger([{type: 'mark', id: 'bess-plated'}]), 'Bess plate look');
  const stop = furnaceStop(120), {position, heading} = stop;
  const car = cut(raise(turn(position, heading, 4.5, -11), 1.35), raise(turn(position, heading, 0, -1), 1.9), 55);
  await context.evaluate(call('stage', {id: 'look', kind: 'night-5-action', action: 'still', stationary: true, seconds: 9999, then: 'done', camera: car,
    chapterStage: {positions: [], footStart: null, carStart: null, resetActors: true}}));
  await context.evaluate("window.__qaApp.duel.state.arena.worldJob.chapter.dawn = true");
  const actor = {id: 'big-bess', position: {...position, y: 0}, heading, speed: 0};
  await context.evaluate(bess({...actor, plated: true}));
  await settle(context, 5);
  const plated = await context.evaluate(measure);
  assert.equal(plated.visible, true, 'the plated tank shows its plate');
  assert.equal(plated.plates.length, 6);
  await context.screenshot('bess-plated');

  await context.evaluate(bess(actor));
  await settle(context, 1.5);
  const bare = await context.evaluate(measure);
  assert.equal(bare.visible, false, 'a tank never plated shows none');
  await context.screenshot('bess-bare');

  await context.evaluate(bess({...actor, plated: true, platesLost: 2}));
  await settle(context, 1.5);
  const knocked = await context.evaluate(measure);
  assert.deepEqual(knocked.plates.sort(), ['left-0', 'left-1', 'right-0', 'right-1'], 'the two rear plates are gone');
  await context.screenshot('bess-plate-knocked');

  await context.evaluate(bess({...actor, plated: true}));
  const near = cut(raise(turn(position, heading, 5.2, -3.5), 1.6), raise(turn(position, heading, .5, -1.4), 2), 55);
  await context.evaluate(`Object.assign(window.__qaApp.duel.state.arena.worldJob.chapter, {camera: ${JSON.stringify(near)}})`);
  await settle(context, 1.5);
  await context.screenshot('bess-plated-near');
  await writeFile(join(context.outputDir, 'bess-plate.json'), JSON.stringify({stop, plated, bare, knocked}, null, 2));
}
