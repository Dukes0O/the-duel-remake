// NIGHTS-THINGS: the frame time on Performance in Tin Town at night with the five lamps lit and the furnace's fire open (the
// card's measure). The furnace stands open just outside the gate; the camera, high over the town's south end, sees the five
// lamps and, past them, the fire. The frame is timed twice: lit and open, then with the lamps out and the furnace shut, so
// the change note can give what the card's things cost. Each run times 300 frames as the game draws them and 60 frames drawn
// and finished one at a time (the whole cost of drawing one frame), and records which graphics chip drew them. Memory-only
// storage; the look stand of tools/nights-things-stand.mjs.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {call, cut, furnaceStop, hisFireStep, nightLedger, raise, startNight5} from '../nights-things-stand.mjs';
import {TOWN_RAID_SITES} from '../../src/world/jobs/town-raid.js';
import {night2Point} from '../../src/world/jobs/night-2-sites.js';

const places = TOWN_RAID_SITES.places, all = places.map(place => place.id);
const sample = `(async () => {
  const render = window.__render, renderer = render.renderer, gl = renderer.getContext();
  const stats = list => { const sorted = [...list].sort((a, b) => a - b), at = k => +sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * k))].toFixed(2);
    return {samples: sorted.length, mean: +(sorted.reduce((sum, value) => sum + value, 0) / sorted.length).toFixed(2), p50: at(.5), p95: at(.95), max: at(1)}; };
  const paced = []; let last = 0;
  for (let i = 0; i < 330; i++) { const t = await new Promise(requestAnimationFrame); if (last && i >= 30) paced.push(t - last); last = t; }
  const whole = [];
  for (let i = 0; i < 60; i++) { const t0 = performance.now(); render.renderFrame(); gl.finish(); whole.push(performance.now() - t0); await new Promise(done => setTimeout(done, 5)); }
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  let lights = 0; render.scene.traverseVisible(node => { if (node.isPointLight && node.intensity > 0) lights++; });
  return {quality: window.__qaApp.ambientOcclusionEnabled === false ? 'performance' : 'high', paced: stats(paced), whole: stats(whole),
    calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, pointLights: lights,
    chip: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null, size: [renderer.domElement.width, renderer.domElement.height]};
})()`;

export async function run(context) {
  await startNight5(context, nightLedger([]), 'Frame look');
  assert.equal(await context.evaluate("window.__qaApp.setGraphicsQuality('performance')"), 'performance');
  const stop = furnaceStop(28);
  await context.evaluate(call('stage', {...hisFireStep({stop}), places, dawnLamps: all,
    camera: cut(raise(night2Point(5998, -70), 12), raise(night2Point(5978, 70), 2), 62)}));
  await context.evaluate('window.__qaApp.duel.state.arena.worldJob.chapter.night = true');
  await context.evaluate('new Promise(done => setTimeout(done, 6000))');
  const lit = await context.evaluate(sample);
  assert.equal(lit.quality, 'performance');
  assert.ok(lit.pointLights >= 6, 'five lamps and the furnace light the town: ' + lit.pointLights);
  await context.screenshot('frame-lamps-lit-furnace-open');

  await context.evaluate(call('patch', {furnaceOpen: null, dawnLamps: []}));
  await context.evaluate('new Promise(done => setTimeout(done, 3000))');
  const dark = await context.evaluate(sample);
  await context.screenshot('frame-lamps-out-furnace-shut');
  await writeFile(join(context.outputDir, 'nights-frame.json'), JSON.stringify({stop, lit, dark}, null, 2));
}
