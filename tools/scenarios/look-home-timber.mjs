// HOME-GROUND-9: first Sawpit picture and yard/scene hookup, using a temporary player.
// This places the truck at the clearing. Claude's hand drive checks the complete road journey.
import {newHome, coopBoxes} from '../../src/world/open/home-rule.js';
import {newWorld} from '../../src/world/open/open-record.js';
import {TIMBER} from '../../src/world/open/content/home-timber.js';
import {pageSource} from './open-home-ground.mjs';

const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;
export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,crew-gear,warlord-cards,home-ground&harness=story-night-2');
  await context.waitFor(pageSource('prepare'), 'memory player', 90000);
  await context.waitFor(pageSource('control', 'wasteland-visit', true), 'yard', 90000);
  await context.waitFor(pageSource('control', 'yard-cards', true), 'yard ready', 90000);
  const home = {...newHome('Timber inspection'), eggs: 36, builds: [
    {kind: 'coop', i: 2, j: 3, turn: 0, stage: 4}, {kind: 'shed', i: 2, j: 8, turn: 0, stage: 4},
  ]};
  home.boxes = coopBoxes(home).map(row => ({...row, eggs: 0}));
  const open = {...newWorld({seed: 42}).open, home};
  await context.evaluate(source(open => {
    if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only saves required');
    const app = window.__qaApp;
    app.profile = {...app.profile, story: {...app.profile.story, version: 1, open}};
    app._saveProfile();
    if (!app.startOpenRoam('timber')) throw Error('Timber yard hook refused');
    return true;
  }, open));
  // OPEN-ROAM-TIN-COOK: the game does not step while the Scablands it has just started to draw is loading, so time is advanced only once it is drawn.
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.arena?.worldJob?.definition?.id === 'open-roam' && " +
    "window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus === 'ready'", 'the open land drawn', 90_000);
  await context.evaluate('window.__qaApp.advance(4); true');
  await context.waitFor('!!window.__qaApp.duel.state.arena?.worldJob?.open?.parts.home?.timberRun', 'active Timber Road', 90000);
  await context.evaluate(source(arrival => {
    const app = window.__qaApp, part = app.duel.state.arena.worldJob.open.parts.home;
    part.timberRun = {...part.timberRun, stage: 'sawpit', atSawpit: true,
      transfer: {id: 'inspection', at: arrival, yaw: Math.PI}};
    app.advance(.1); app.audio.setMuted(true);
    return true;
  }, TIMBER.arrival));
  await context.waitFor(source(() => {
    const group = window.__render?.scene.getObjectByName('home-timber');
    const people = group?.getObjectByName('Wasteland story people');
    if (people?.userData.loadError) throw Error(people.userData.loadError);
    return !!group?.getObjectByName('The Sawpit') && people?.children.filter(row => row.visible).length >= 5;
  }), 'forest and all three woodcutters with the escort', 90000);
  await context.evaluate(source(() => {
    const app = window.__qaApp; let land;
    window.__render.scene.traverse(node => { if (node.name === 'The Scablands') land = node; });
    const ground = (x, z) => land.userData.drawnGroundHeightAt(x, z);
    app.inspectionCamera = {position: [6516, ground(6516, 219) + 4, 219], target: [6498, ground(6498, 200) + 1, 200]};
    const style = document.createElement('style');
    style.textContent = '.rear-view-frame{display:none!important}'; document.head.appendChild(style);
    return true;
  }));
  await new Promise(done => setTimeout(done, 2000));
  await context.screenshot('sawpit-first');
  const state = await context.evaluate(source(() => {
    const job = window.__qaApp.duel.state.arena.worldJob;
    return {vehicle: job.vehicle.id, stage: job.open.parts.home.timberRun.stage, solids: job.homeSawpitSolids};
  }));
  console.log(JSON.stringify(state));
  if (state.vehicle !== 'flatbed' || state.stage !== 'sawpit' || !state.solids) throw Error('Timber scene adapter mismatch');
}
