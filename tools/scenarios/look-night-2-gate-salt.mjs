// NIGHT-2-GATE-WHITE-BLOCKS: the salt blocks the Walkers leave at Tin Town's gate, in the gate lamps' light at night.
// Three fixed views, drawn by the game's own scene: the gate as the story people see it, the pile at 8 m, the pile at 3 m.
// Memory-only storage. Run it before and after a change to src/world/night-2-look.js and compare the pictures.
import {NIGHT_2_SITES as sites, night2Point} from '../../src/world/jobs/night-2-sites.js';
import {night2Job} from '../../src/world/jobs/night-2.js';
import {prepareLampLook} from './look-night-1-lamp.mjs';

export async function run(context) {
  const call = (fn, ...args) => context.evaluate('(' + fn.toString() + ')(...' + JSON.stringify(args) + ')');
  const pile = night2Point(sites.gate.x - 2.8, sites.gate.z + 9.4);
  const eye = (dx, dz, up) => ({...night2Point(pile.x + dx, pile.z + dz), y: pile.y + up});
  const views = {
    'gate-view': {position: sites.gateView.position, target: sites.gateView.target, fov: 55},
    'salt-8m': {position: eye(1.2, -8, 1.7), target: {...pile, y: pile.y + .3}, fov: 50},
    'salt-3m': {position: eye(.8, -3, 1.3), target: {...pile, y: pile.y + .25}, fov: 50},
  };
  await prepareLampLook(context);
  await context.evaluate('window.__qaApp.returnToYard()');
  await call(job => {
    const app = window.__qaApp;
    if (!app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job})) throw Error('Night 2 did not start');
  }, night2Job(29));
  await context.waitFor("window.__qaApp.visualReady && window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus === 'ready' && !!window.__render.scene.getObjectByName('Salt blocks from the Walkers')", 'the gate and its salt', 120000);
  for (const [name, camera] of Object.entries(views)) {
    await call((camera) => {
      const app = window.__qaApp, state = app.duel.state, world = state.arena.worldJob;
      app.stop(); state.status = 'racing'; state.paused = false; state.onFoot = true;
      for (const el of document.querySelectorAll('.story-talk, [data-world-map-close]')) { el.hidden = true; el.style.display = 'none'; }
      world.night2.night = true; world.night2.camera = null; world.night2.props.salt = true;
      const from = camera.position, to = camera.target, near = app.duel.course.nearest(from.x, from.z), ground = from.y - 1.6;
      const flat = Math.hypot(to.x - from.x, to.z - from.z);
      Object.assign(state.fighter, {x: from.x, z: from.z, y: ground, groundY: ground, yaw: Math.atan2(to.x - from.x, to.z - from.z),
        pitch: Math.atan2(to.y - from.y, flat), s: near.s, lateral: near.lateral, airHeight: 0});
      app.setFootCamera?.('first-person');
      for (let i = 0; i < 3; i++) { app.onFrame(state); window.__render.renderFrame(); }
    }, camera);
    await context.evaluate('new Promise(done => setTimeout(done, 1500))');
    await call(() => { window.__render.renderFrame(); });
    await context.screenshot(name);
  }
}
