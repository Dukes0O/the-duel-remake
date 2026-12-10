// NIGHT-2-GATE-WHITE-BLOCKS part 2: the bedding by the families in Day 4's first-light queue, in the queue's own camera and from
// 3 m. Memory-only storage. Run before and after a change to src/world/day-4-look.js and compare the two rows.
import {NIGHT_2_SITES} from '../../src/world/jobs/night-2-sites.js';
import {startDay4} from './story-day-4.mjs';

export async function run(context) {
  const call = (fn, ...args) => context.evaluate('(' + fn.toString() + ')(...' + JSON.stringify(args) + ')');
  await startDay4(context, 'Bedding look');
  const gate = NIGHT_2_SITES.gateOutside.position;
  await call(() => {
    for (const el of document.querySelectorAll('.story-talk')) { el.hidden = true; el.style.display = 'none'; }
    const app = window.__qaApp; app.stop();
    for (let i = 0; i < 3; i++) { app.onFrame(app.duel.state, 0); window.__render.renderFrame(); }
  });
  await context.evaluate('new Promise(done => setTimeout(done, 1200))');
  await call(() => { window.__render.renderFrame(); });
  await context.screenshot('queue-camera');
  // The second bedroll (x 3.3, z 12 from the gate's outside), from 3 m, a little above the ground.
  const roll = {x: gate.x + 3.3, z: gate.z + 12};
  await call((roll) => {
    const app = window.__qaApp, world = app.duel.state.arena.worldJob, step = world.job.steps[world.job.stepIndex];
    const y = window.__render.scene.getObjectByName('Bedding by the families').children[1].position.y;
    step.sceneCamera = {position: {x: roll.x - 1.2, y: y + 1.5, z: roll.z - 2.8}, target: {x: roll.x, y: y + .2, z: roll.z}, fov: 50, keepFrame: true};
    for (let i = 0; i < 3; i++) { app.onFrame(app.duel.state, 0); window.__render.renderFrame(); }
  }, roll);
  await context.evaluate('new Promise(done => setTimeout(done, 800))');
  await call(() => { window.__render.renderFrame(); });
  await context.screenshot('bedding-3m');
  // The school scene's own camera (Miss Quill and Bo), where a roll lies beside a person's feet.
  await call((gate) => {
    const app = window.__qaApp, world = app.duel.state.arena.worldJob, step = world.job.steps[world.job.stepIndex];
    const at = (dx, dy, dz) => ({x: gate.x + dx, y: gate.y + dy, z: gate.z + dz});
    step.sceneCamera = {position: at(8.7, 2.7, 13), target: at(1.1, 1.05, 7), fov: 48, keepFrame: true};
    for (let i = 0; i < 3; i++) { app.onFrame(app.duel.state, 0); window.__render.renderFrame(); }
  }, gate);
  await context.evaluate('new Promise(done => setTimeout(done, 800))');
  await call(() => { window.__render.renderFrame(); });
  await context.screenshot('talk-camera');
}
