// MULE-SCENE: pictures from the running Scablands, with memory-only saves.
import {pageSource as job2} from '../yard-page.mjs';
import {pageSource as look} from './look-radio-hill.mjs';
import {BRAND_RULE} from '../../src/world/jobs/brand-rule.js';
import {LAND} from '../../src/world/scablands-names.js';
import {IRON_BRIDGE, IRON_DAM} from '../../src/world/iron-line-layout.js';
import {EVERBURN_JOBS} from '../fixtures/everburn-parts.mjs';

const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;
export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,scablands-runs,warlord-cards,scablands-realism,story-choices,iron-line&harness=look-iron-line');
  await context.waitFor(`(${job2('ready')}) && !!document.querySelector('#graphics-quality') && !!document.querySelector('#wasteland-visit:not(:disabled)')`, 'memory menu', 90000);
  await context.evaluate(job2('prepare'));
  await context.waitFor(job2('yard'), 'yard', 90000);
  await context.evaluate(job2('start', EVERBURN_JOBS[1]));
  await context.evaluate('window.__qaApp.advance(4)');
  await context.waitFor(job2('loaded', 'everburn-get-out-and-walk'), 'Scablands art', 120000);
  await context.waitFor("window.__render.scene.getObjectByName('The Iron Line')?.userData.ready === true", 'Iron Line geometry', 120000);
  await context.evaluate(source(() => {
    const dam = window.__render.scene.getObjectByName('Dry Dam');
    const piers = [], walls = [];
    dam.traverse(node => {
      if (!node.isMesh) return;
      if (node.name.startsWith('dam-buttress-lake-')) piers.push(node);
      if (/^(damface|dam-buttress-shell-\d+)$/.test(node.parent?.name ?? '') && !node.material.map) walls.push(node);
    });
    if (piers.length !== 7 || !walls.length || piers.some(node => node.material !== walls[0].material)) {
      throw Error('Lake buttresses must share the wall concrete and lighting');
    }
  }));
  await context.evaluate(look('hideInterface'));
  await context.evaluate(source(() => {
    window.__render.renderer.domElement.dataset.ironLook = 'true';
    const style = document.createElement('style');
    style.textContent = 'body canvas{visibility:hidden!important} body canvas[data-iron-look]{visibility:visible!important}';
    document.head.appendChild(style);
  }));
  await context.evaluate(source(() => {
    if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only saves required');
    const job = window.__qaApp.duel.state.arena.worldJob;
    // A local view fixture, never written to the profile or ledger.
    job.definition = {...job.definition, open: {world: {ledger: {marks: ['iron/mule-owned']}}}};
    window.__qaApp.duel.state.onFoot = false;
    return true;
  }));
  const trainView = () => source(() => {
    // The train runs the whole line and is drawn only within 2.2 km of the car, so ask whether it is owned, not whether
    // it is on screen yet; the next placement brings the car beside it.
    const train = window.__render.scene.getObjectByName('Iron Mule scenery');
    if (!train || window.__qaApp.duel.state.arena.worldJob.ironLine?.owned !== true) throw Error('Owned Iron Mule scenery is missing');
    const cab = train.children[0], tail = train.children[train.children.length - 1];
    const x = (cab.position.x + tail.position.x) / 2, z = (cab.position.z + tail.position.z) / 2;
    return {car: {x: cab.position.x + 6, z: cab.position.z}, eye: {x: x + 38, z: z + 15, y: cab.position.y + 3.2},
      look: {x, z, y: cab.position.y + 1.6}, dusk: true};
  });
  const halt = LAND.at('iron-line', 8, 30);
  await context.evaluate(look('place', {car: halt, eye: {...halt, y: 3.5}, look: {...halt, y: 1.5}, dusk: true}, BRAND_RULE.duskSeconds));
  await context.evaluate('window.__qaApp.advance(.1)');
  let view = await context.evaluate(trainView());
  await context.evaluate(look('place', view, BRAND_RULE.duskSeconds));
  await context.evaluate('window.__qaApp.advance(1.5)');
  await context.evaluate(look('startDuskBlend'));
  await context.waitFor(look('settled'), 'settled dusk', 180000);
  view = await context.evaluate(trainView());
  await context.evaluate(look('place', view, BRAND_RULE.duskSeconds));
  await context.screenshot('mule-dusk-performance');
  const loop = LAND.at('ships-in-sand', 0, 100);
  const views = {
    'dam-lake-bed': {car: {x: IRON_DAM.x + 12, z: IRON_DAM.z - 195},
      eye: {x: IRON_DAM.x, z: IRON_DAM.z - 180, y: IRON_DAM.y + 3},
      look: {x: IRON_DAM.x, z: IRON_DAM.z - 55, y: IRON_DAM.y + 24}},
    'dam-gate-cab': {car: {x: IRON_DAM.x + 25, z: IRON_DAM.z + 25},
      eye: {x: IRON_DAM.x + 22, z: IRON_DAM.z + 22, y: IRON_DAM.y + 2.5},
      look: {x: IRON_DAM.x, z: IRON_DAM.z, y: IRON_DAM.y + 3}},
    bridge: {car: {x: IRON_BRIDGE.x + 30, z: IRON_BRIDGE.z + 30},
      eye: {x: IRON_BRIDGE.x + 30, z: IRON_BRIDGE.z + 30, y: IRON_BRIDGE.y + 8},
      look: {x: IRON_BRIDGE.x, z: IRON_BRIDGE.z, y: IRON_BRIDGE.y - 2}},
    'deck-town-loop': {car: {x: loop.x, z: loop.z + 80}, eye: {x: loop.x + 90, z: loop.z + 100, y: 70},
      look: {x: loop.x, z: loop.z, y: 1}},
  };
  for (const [name, shot] of Object.entries(views)) {
    await context.evaluate(look('place', shot, BRAND_RULE.duskSeconds));
    await context.evaluate('window.__qaApp.advance(1)');
    await context.evaluate(look('place', shot, BRAND_RULE.duskSeconds));
    await context.waitFor("Number(document.querySelector('#view3d')?.dataset.evening) === 0", 'daylight ' + name, 180000);
    if (name === 'dam-lake-bed') await new Promise(done => setTimeout(done, 3200));
    await context.screenshot(name + '-performance');
  }
  await context.evaluate(source(() => {
    window.__qaApp.duel.state.arena.worldJob.definition.open.world.ledger.marks.push('iron/rail-gate-broken');
    window.__qaApp.advance(.1);
  }));
  await context.evaluate(look('place', views['dam-gate-cab'], BRAND_RULE.duskSeconds));
  await context.screenshot('dam-gate-broken-performance');
  // The original round mixed a fading dusk sky with day fixtures. Hold each
  // clock and wait for the real lighting blend before comparing the materials.
  for (const name of ['dam-lake-bed', 'dam-gate-cab', 'deck-town-loop']) {
    if (name === 'dam-gate-cab') await context.evaluate(source(() => {
      window.__qaApp.duel.state.arena.worldJob.definition.open.world.ledger.marks = ['iron/mule-owned'];
    }));
    await context.evaluate(look('place', {...views[name], dusk: true}, BRAND_RULE.duskSeconds));
    await context.evaluate('window.__qaApp.advance(.1)');
    await context.waitFor("document.querySelector('#view3d')?.dataset.evening === '1.00'", 'dusk ' + name, 180000);
    if (name === 'dam-lake-bed') await new Promise(done => setTimeout(done, 3200));
    await context.screenshot(name + '-dusk-performance');
  }
  await context.evaluate(source(() => {
    window.__qaApp.duel.state.arena.worldJob.definition.open.world.ledger.marks.push('iron/rail-gate-broken');
    window.__qaApp.advance(.1);
  }));
  await context.evaluate(look('place', {...views['dam-gate-cab'], dusk: true}, BRAND_RULE.duskSeconds));
  await context.screenshot('dam-gate-broken-dusk-performance');
}
