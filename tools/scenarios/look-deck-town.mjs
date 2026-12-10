// SHIPS-SCENE: actual open Scablands art, memory-only player, no frame timing.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pageSource as job2} from '../yard-page.mjs';
import {pageSource as look} from './look-radio-hill.mjs';
import {BRAND_RULE} from '../../src/world/jobs/brand-rule.js';
import {SHIPS, SHIPS_LIGHTHOUSE, SHIPS_BOAT_START, SHIPS_BOAT_HOME, SHIPS_LOCKUP} from '../../src/world/ships-layout.js';
import {EVERBURN_JOBS} from '../fixtures/everburn-parts.mjs';

const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;
const view = (at, eye, target) => {
  const dx = eye[0] - target[0], dz = eye[2] - target[2], length = Math.hypot(dx, dz) || 1;
  return {car: {x: at.x + eye[0] + dx / length * 25, z: at.z + eye[2] + dz / length * 25},
    eye: {x: at.x + eye[0], y: eye[1], z: at.z + eye[2]},
    look: {x: at.x + target[0], y: target[1], z: at.z + target[2]}};
};

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,scablands-runs,warlord-cards,scablands-realism,story-choices,iron-line,deck-town&harness=look-deck-town');
  await context.waitFor(`(${job2('ready')}) && !!document.querySelector('#graphics-quality') && !!document.querySelector('#wasteland-visit:not(:disabled)')`, 'memory menu', 90000);
  await context.evaluate(job2('prepare'));
  await context.waitFor(job2('yard'), 'yard', 90000);
  await context.evaluate(job2('start', EVERBURN_JOBS[1]));
  await context.evaluate('window.__qaApp.advance(4)');
  await context.waitFor(job2('loaded', 'everburn-get-out-and-walk'), 'Scablands art', 120000);
  await context.waitFor("window.__render.scene.getObjectByName('Deck Town scenery')?.userData.ready === true", 'Deck Town art', 120000);
  await context.evaluate(look('hideInterface'));
  await context.evaluate(source(() => {
    const style = document.createElement('style');
    style.textContent = 'canvas{visibility:hidden !important} #view3d canvas{visibility:visible !important}';
    document.head.appendChild(style);
    window.__render.scene.getObjectByName('Arena floor markers').visible = false;
  }));
  const report = {card: 'DECK-TOWN-LOOK-2', pictures: [], facts: {}};
  report.facts = await context.evaluate(source(() => {
    if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only player required');
    const scene = window.__render.scene, job = window.__qaApp.duel.state.arena.worldJob;
    window.__deckTownBeamBefore = scene.getObjectByName('Deck Town lighthouse beam').rotation.y;
    if (!job.deckTown?.solidsReady) throw Error('Deck Town collision was not installed');
    return {solidsReady: job.deckTown.solidsReady, loadErrors: scene.getObjectByName('The Scablands').userData.loadErrors};
  }));
  await context.waitFor("window.__render.scene.getObjectByName('Deck Town lighthouse beam').rotation.y !== window.__deckTownBeamBefore", 'turning lighthouse beam', 15000);
  report.facts.beamTurns = true;
  const shots = {
    fleet: view(SHIPS[2], [-125, 65, 135], [0, 5, 25]),
    'good-hope': view(SHIPS[0], [-45, 10, -45], [0, 5, 0]),
    marigold: view(SHIPS[1], [40, 9, 40], [0, 5, 0]),
    patience: view(SHIPS[2], [-45, 16, -55], [0, 7, 0]),
    lighthouse: view(SHIPS_LIGHTHOUSE, [30, 4, 48], [0, 13, 0]),
    'lamp-room': view(SHIPS_LIGHTHOUSE, [2.5, 25.6, 1], [0, 26, 1.2]),
    'pilot-boat': view(SHIPS_BOAT_START, [-13, 3, 15], [0, 2.4, 0]),
    lockup: view(SHIPS_LOCKUP, [-5, 2, -8], [0, 1.7, .4]),
  };
  for (const quality of ['performance', 'high']) {
    await context.evaluate(source(value => {
      const select = document.querySelector('#graphics-quality'); select.value = value;
      select.dispatchEvent(new Event('change', {bubbles: true}));
    }, quality));
    // High recompiles its drawing pipeline. RAF callbacks keep running while
    // that happens, but the canvas still holds the previous Performance view.
    await context.waitFor(`window.__qaApp.visualReady && document.querySelector('#view3d')?.dataset.ambientShading === '${quality === 'high'}' && document.querySelector('#view3d')?.dataset.warmupStatus === 'ready'`,
      quality + ' drawing ready', 120000);
    for (const [name, shot] of Object.entries(shots)) {
      await context.evaluate(look('place', shot, BRAND_RULE.duskSeconds));
      await context.evaluate('window.__qaApp.advance(.5)');
      await context.evaluate(look('place', shot, BRAND_RULE.duskSeconds));
      await context.evaluate('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))');
      await context.screenshot(name + '-' + quality); report.pictures.push(name + '-' + quality);
    }
  }
  const dusk = {...shots.lighthouse, dusk: true};
  await context.evaluate(look('place', dusk, BRAND_RULE.duskSeconds));
  await context.evaluate('window.__qaApp.advance(1.5)');
  await context.evaluate(look('startDuskBlend'));
  await context.waitFor(look('settled'), 'settled dusk', 180000);
  await context.evaluate(look('place', dusk, BRAND_RULE.duskSeconds));
  await context.screenshot('lighthouse-dusk-high'); report.pictures.push('lighthouse-dusk-high');
  await context.evaluate(source(() => {
    const job = window.__qaApp.duel.state.arena.worldJob;
    job.definition = {...job.definition, open: {world: {ledger: {marks: ['ships/pilot-boat-at-gate']}}}};
    window.__qaApp.advance(.1);
  }));
  const home = view(SHIPS_BOAT_HOME, [-14, 4, 18], [0, 2.8, 0]);
  await context.evaluate(look('place', home, BRAND_RULE.duskSeconds));
  await context.evaluate('window.__qaApp.advance(.5)');
  await context.evaluate(look('place', home, BRAND_RULE.duskSeconds));
  const boat = await context.evaluate(source(() => window.__render.scene.getObjectByName('pilot-boat').position.toArray()));
  if (Math.abs(boat[2] - SHIPS_BOAT_HOME.z) > .01) throw Error('Boat did not reach the north gate');
  await context.screenshot('pilot-boat-home-high'); report.pictures.push('pilot-boat-home-high');
  // An actual loaded vehicle held aloft for an optical comparison, not a fake
  // gameplay jump. The two images use identical geometry, camera and dusk.
  const optical = view(SHIPS_LIGHTHOUSE, [35, 29, 16], [48, 26, 1.2]);
  await context.evaluate(look('place', {...optical, dusk: true}, BRAND_RULE.duskSeconds));
  await context.evaluate('window.__qaApp.advance(.1)');
  await context.evaluate(look('startDuskBlend'));
  await context.waitFor(look('settled'), 'settled airborne dusk', 180000);
  for (const lit of [false, true]) {
    const capture = await context.evaluate(source((at, lit) => {
      const api = window.__render, beam = api.scene.getObjectByName('Deck Town lighthouse beam');
      const light = api.scene.getObjectByName('Deck Town airborne spotlight');
      const original = api.scene.children.find(node => node.userData.vehicleKey && node.visible);
      if (!original) throw Error('No loaded vehicle for airborne light check');
      const car = original.clone(true); car.name = 'Airborne optical sample'; car.visible = true;
      car.position.set(at.x + 48, 25.3, at.z + 1.2); car.rotation.set(.12, -.5, -.2); api.scene.add(car);
      const angle = beam.rotation.y, intensity = light.intensity;
      try {
        beam.rotation.y = 0; light.intensity = lit ? intensity : 0;
        api.camera.position.set(at.x + 35, 29, at.z + 16); api.camera.lookAt(at.x + 48, 26, at.z + 1.2);
        api.composer.render();
        return {png: api.renderer.domElement.toDataURL('image/png').split(',')[1], vehicle: original.userData.vehicleKey};
      } finally {
        api.scene.remove(car); beam.rotation.y = angle; light.intensity = intensity;
      }
    }, SHIPS_LIGHTHOUSE, lit));
    const name = 'airborne-' + (lit ? 'lit' : 'unlit') + '-high';
    await writeFile(join(context.outputDir, name + '.png'), Buffer.from(capture.png, 'base64'));
    report.pictures.push(name); report.facts.airborneVehicle = capture.vehicle;
  }
  await writeFile(join(context.outputDir, 'deck-town.json'), JSON.stringify(report, null, 2) + '\n');
}
