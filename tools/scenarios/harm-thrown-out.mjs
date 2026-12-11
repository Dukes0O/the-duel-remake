import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {EXILE_CAMP, EXILE_GATE_DROP, EXILE_PILES} from '../../src/world/tin-town-exile-places.js';
import {TIN_TOWN_GATE} from '../../src/world/tin-town-gate.js';
import {scablandsSurfaceHeightAt} from '../../src/world/scablands-ground.js';

const fixture = JSON.parse(readFileSync(new URL('../fixtures/saves/27-story-save-point.json', import.meta.url))).storage;
const playersKey = Object.keys(fixture).find(key => fixture[key]?.activePlayerId);
const entry = '/tools/menu-check.html?flags=story-choices,people-harm&harness=harm-thrown-out';
const source = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';

function start(fixture, key) {
  const app = window.__qaApp;
  const style = document.createElement('style');
  style.textContent = '.qa-temporary-saves, details:has(> #performance-results), #race-callout { display: none !important; }';
  document.head.append(style);
  for (const [name, value] of Object.entries(fixture)) localStorage.setItem(name, JSON.stringify(value));
  if (!app.selectPlayer(fixture[key].activePlayerId) || !app.visitWasteland()) throw Error('The memory career could not enter the Wasteland.');
  app.advance(8);
  if (!app.startOpenRoam()) throw Error('Open roaming refused the memory career.');
  return true;
}

// OPEN-ROAM-TIN-COOK: the game does not step while the Scablands it has just started to draw is loading, so the
// outing's people are placed only once it is drawn; a scene that went on at once found no one in Tin Town.
const roamDrawn = "window.__qaApp.visualReady && window.__qaApp.duel.state.arena?.worldJob?.definition?.id === 'open-roam' && " +
  "window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus === 'ready'";

function begin() {
  const app = window.__qaApp, {duel} = app;
  app.advance(4);
  app.stop();
  app._footCameraMode = 'overhead';
  const {state} = duel, job = state.arena.worldJob, cues = [];
  if (job.tinTownExile || job.tinTownGateProgress !== 1) throw Error('The legacy career did not start with an open gate.');
  duel.onChange((_state, event) => {
    if (event.peopleHarmExile || event.tinTownGateOpened) cues.push(event.arenaTell?.cue);
  });
  window.__exileProof = {cues};
  let at = 0;
  for (const id of ['tin-cook', 'tin-porter']) {
    const actor = job.storyPeople.find(person => person.id === id);
    if (!actor) throw Error('Missing native resident ' + id);
    for (let i = 0; i < 3; i++) {
      duel.emit({personInjured: {personId: id, cause: 'blast', item: 'rpg', damage: 40, at: ++at, position: actor.position}});
      duel.step(1 / 60);
    }
  }
  return true;
}

async function show(point, offset, aim) {
  const r = window.__render;
  r.renderFrame();
  const camera = r.camera;
  camera.position.set(point.x + offset.x, point.y + offset.y, point.z + offset.z);
  camera.lookAt(aim.x, aim.y, aim.z);
  camera.updateMatrixWorld(true);
  r.renderer.render(r.scene, camera);
  // Copy this exact native camera frame before the renderer's separate animation loop moves it again.
  let still = document.getElementById('exile-native-frame');
  if (!still) {
    still = document.createElement('img');
    still.id = 'exile-native-frame';
    still.alt = 'Native Tin Town review frame';
    Object.assign(still.style, {position: 'fixed', inset: 0, width: '100vw', height: '100vh',
      objectFit: 'cover', zIndex: 2147483647, pointerEvents: 'none'});
    document.body.append(still);
  }
  still.src = r.renderer.domElement.toDataURL('image/png');
  await still.decode();
  const camp = r.scene.getObjectByName('Camp outside Tin Town');
  let visible = true;
  for (let node = camp; node; node = node.parent) visible &&= node.visible;
  return {camp: !!camp && visible, flatbed: !!camp?.getObjectByName('supply-truck'),
    gate: window.__qaApp.duel.state.arena.worldJob.tinTownGateProgress};
}

function haul(camp, drop, piles) {
  const app = window.__qaApp, {duel} = app, {state} = duel, job = state.arena.worldJob;
  const park = (point, mph = 0) => {
    const near = duel.course.nearest(point.x, point.z);
    Object.assign(state, {s: near.s, prevS: near.s, lateral: near.lateral, prevLateral: near.lateral,
      groundHeight: point.y, prevGroundHeight: point.y, speedMph: mph, pushVelocity: 0, airHeight: 0, verticalSpeed: 0});
    state.onFoot = false;
  };
  const tick = (count, step = 1 / 60) => { for (let i = 0; i < count; i++) duel.step(step); };
  const {s, lateral} = duel.course.nearest(camp.flatbed.x, camp.flatbed.z);
  Object.assign(state.fighter, camp.flatbed, {s, lateral, groundY: camp.flatbed.y, speed: 0, airHeight: 0, verticalSpeed: 0});
  app.keys.KeyF = true;
  for (let i = 0; i < 12 && job.vehicle?.id !== 'flatbed'; i++) app.advance(1 / 60);
  app.keys.KeyF = false;
  duel.setInput({interact: false});
  if (job.vehicle?.id !== 'flatbed') throw Error('The camp did not lend its real flatbed on the use control.');
  const carry = (position, seconds) => {
    park(position);
    tick(1);
    tick(Math.ceil(seconds * 4), .25);
    if (!job.vehicle.loadKg) throw Error('The haul did not load the truck.');
    park(position, 5);
    tick(2);
    park(drop.position);
    tick(2);
    tick(40, .25);
  };
  carry(piles.steel.position, 3.25);
  const short = job.tinTownExile.amends[0].deliveredKg;
  if (short <= 0 || short >= 2000) throw Error('The short haul did not count.');
  carry(piles.steel.position, 24);
  carry(piles.timber.position, 15);
  tick(8, .25);
  return {short, delivered: job.tinTownExile.amends.map(row => row.deliveredKg), open: !job.tinTownExile.gateClosed,
    cues: window.__exileProof.cues};
}

export async function run(context) {
  await context.navigate(entry);
  await context.waitFor('window.__qaApp?.visualReady === true', 'the native game', 90_000);
  await context.evaluate(source(start, fixture, playersKey));
  await context.waitFor(roamDrawn, 'the open land drawn', 90_000);
  await context.evaluate(source(begin));
  await context.waitFor("window.__qaApp.duel.state.arena?.worldJob?.savePointVisit?.saved === true",
    'the automatic camp save after ejection', 30_000);
  const arrived = await context.evaluate(source(key => {
    const state = window.__qaApp.duel.state;
    const registry = JSON.parse(localStorage.getItem(key));
    const owner = registry.players.find(player => player.id === registry.activePlayerId);
    const record = owner?.profile?.story?.open;
    return {foot: state.onFoot, saved: record?.savePointId, deaths: record?.peopleHarm?.killings,
      closed: record?.tinTownExile?.gateClosed};
  }, playersKey));
  if (!arrived.foot || arrived.saved !== 'tin-town-camp' || arrived.deaths !== 2 || !arrived.closed)
    throw Error('The native career did not keep the exile at camp.');
  await context.evaluate('window.__qaApp.advance(2.5); window.__render.renderFrame()');
  await context.waitFor("document.querySelector('.world-hud-travel-fade')?.hidden !== false",
    'the exile fade to clear', 10_000);
  await context.waitFor("!!window.__render.scene.getObjectByName('Camp outside Tin Town')?.getObjectByName('supply-truck')",
    'the camp and its native flatbed', 35_000);

  const gate = {...TIN_TOWN_GATE, y: scablandsSurfaceHeightAt(TIN_TOWN_GATE.x, TIN_TOWN_GATE.z)};
  const look = (point, offset, aim) => context.evaluate(source(show, point, offset, aim));
  const closed = await look(gate, {x: 7, y: 5.3, z: 19}, {...gate, y: gate.y + 3.1});
  if (!closed.camp || closed.gate !== 0) throw Error('The shut gate was not rendered.');
  await context.screenshot('01-shut-gate');

  const fire = EXILE_CAMP.fire;
  const camp = await look(fire, {x: 12, y: 6.2, z: 13}, {x: fire.x - 3, y: fire.y + 1.3, z: fire.z + 2});
  if (!camp.camp || !camp.flatbed) throw Error('The closed camp or flatbed was not drawn.');
  await context.screenshot('02-camp');

  const delivery = await context.evaluate(source(haul, EXILE_CAMP, EXILE_GATE_DROP, EXILE_PILES));
  if (!delivery.open || delivery.delivered.join() !== '2000,2000' ||
      delivery.cues.join() !== 'world.harm.warning.aloud,world.tintown.gate')
    throw Error('The native haul did not reopen the gate with its cues: ' + JSON.stringify(delivery));
  const open = await look(gate, {x: 7, y: 5.3, z: 19}, {...gate, y: gate.y + 3.1});
  if (open.camp || open.gate !== 1) throw Error('The reopened gate still showed the camp or closed leaves.');
  await context.screenshot('03-open-gate');

  writeFileSync(join(context.outputDir, 'facts.json'), JSON.stringify({arrived, closed, camp, delivery, open}, null, 2) + '\n');
}
