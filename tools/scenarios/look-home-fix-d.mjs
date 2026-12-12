// HOME-GROUND-FIX-D. Real keys and the merged drawings in a disposable memory-only outing.
import {newHome, newsBoardSpot} from '../../src/world/open/home-rule.js';
import {vanePlace} from '../../src/world/open/home-vane-rule.js';
import {newWorld} from '../../src/world/open/open-record.js';
import {IRON_LINE, nearestIronLineDistance, sampleIronLine} from '../../src/world/iron-line.js';
import {MULE_HALT} from '../../src/world/open/content/home-mule.js';
import {pageSource} from './open-home-ground.mjs';

const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;
export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,crew-gear,warlord-cards,home-ground,iron-line&harness=story-night-2');
  await context.waitFor(pageSource('prepare'), 'memory-only temporary player', 90000);
  await context.waitFor(pageSource('control', 'wasteland-visit', true), 'yard', 90000);
  await context.waitFor(pageSource('control', 'yard-cards', true), 'yard ready', 90000);
  const gate = {kind: 'gate', axis: 'x', i: 8, j: 0};
  const home = {...newHome('Drive six'), scrap: 500, pieces: [gate],
    builds: [{kind: 'hut', i: 1, j: 10, turn: 0, stage: 4}, {kind: 'hut', i: 7, j: 10, turn: 0, stage: 4}],
    folk: [{id: 'slack', hut: {i: 1, j: 10}, arrived: true}, {id: 'mr-penny', hut: {i: 7, j: 10}, arrived: true}]};
  home.raids.sittings = 4;
  home.vane.note = {tank: 0, posted: 2};
  home.vane.kiosk = vanePlace(home);
  await context.evaluate(source(open => {
    const app = window.__qaApp;
    if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only player required.');
    open.home.lastSeen = Date.now() / 1000;
    app.profile = {...app.profile, story: {...app.profile.story, version: 1, open}};
    app._saveProfile();
    if (!app.startOpenRoam()) throw Error('Open roam refused.');
    app.audio.setMuted(true);
    return true;
  }, {...newWorld({seed: 19, night: 4}).open, home}));
  // OPEN-ROAM-TIN-COOK: the game does not step while the Scablands it has just started to draw is loading, so time is advanced only once it is drawn.
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.arena?.worldJob?.definition?.id === 'open-roam' && " +
    "window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus === 'ready'", 'the open land drawn', 90_000);
  await context.evaluate('window.__qaApp.advance(3); true');
  await context.waitFor('window.__qaApp?.visualReady && !!window.__qaApp.duel.state.arena?.worldJob?.open?.parts.home?.on', 'home drawing', 90000);
  const place = async (point, yaw = 0) => context.evaluate(source((point, yaw) => {
    const app = window.__qaApp, state = app.duel.state;
    state.paused = false;
    const near = app.duel.course.nearest(point.x, point.z);
    let land; window.__render.scene.traverse(n => { if (n.name === 'The Scablands') land = n; });
    const y = land.userData.drawnGroundHeightAt(point.x, point.z);
    Object.assign(state.fighter, {x: point.x, y, z: point.z, groundY: y, s: near.s, lateral: near.lateral, yaw, speed: 0});
    app.advance(.05); window.__render.renderFrame();
    return true;
  }, point, yaw));
  const tap = async (code, key) => {
    await context.command('Input.dispatchKeyEvent', {type: 'keyDown', code, key});
    await context.evaluate('window.__qaApp.advance(.05); true');
    await context.command('Input.dispatchKeyEvent', {type: 'keyUp', code, key});
    await context.evaluate('window.__qaApp.advance(.05); window.__render.renderFrame(); true');
  };
  const board = newsBoardSpot(gate, home);
  await place(board);
  await tap('KeyF', 'f');
  await context.waitFor('!!document.querySelector(".story-talk:not([hidden])")', 'Vane card', 10000);
  await context.waitFor('document.querySelector(".story-speaker")?.textContent === "Mrs Vane"', 'signed card', 10000);
  await context.screenshot('signed-card');
  for (let i = 0; i < 3; i++) await tap('Space', ' ');
  await context.waitFor('document.querySelector(".story-talk")?.dataset.phase === "options"', 'card answer', 10000);
  await tap('Digit1', '1');
  await context.waitFor('window.__qaApp.duel.state.arena.worldJob.job.steps[0].kind === "roam"', 'number-key answer', 10000);

  const kiosk = home.vane.kiosk;
  await place({x: kiosk.x + Math.sin(kiosk.yaw) * 8, z: kiosk.z + Math.cos(kiosk.yaw) * 8}, kiosk.yaw + Math.PI);
  await context.evaluate(source(kiosk => {
    const app = window.__qaApp;
    app.duel.state.arena.worldJob.open.daySeconds = 200;
    app.advance(60);
    let land; window.__render.scene.traverse(n => { if (n.name === 'The Scablands') land = n; });
    const y = land.userData.drawnGroundHeightAt(kiosk.x, kiosk.z);
    app.inspectionCamera = {position: [kiosk.x + Math.sin(kiosk.yaw) * 7 + Math.cos(kiosk.yaw) * 3, y + 2.4,
      kiosk.z + Math.cos(kiosk.yaw) * 7 - Math.sin(kiosk.yaw) * 3], target: [kiosk.x, y + 1.1, kiosk.z]};
    return true;
  }, kiosk));
  await context.waitFor(source(() => {
    window.__render.renderFrame();
    const scene = window.__render.scene;
    const people = window.__qaApp.duel.state.arena.worldJob.storyPeople;
    if (!people.some(p => p.id === 'vane-attendant')) throw Error('The kiosk has no attendant.');
    const attendant = people.find(p => p.id === 'vane-attendant');
    let visible = false;
    scene.traverse(node => {
      if (node.userData.loadError) throw Error(node.userData.loadError);
      if (node.name !== 'story-person-walker-3' || !node.visible) return;
      const p = node.getWorldPosition(node.position.clone());
      if (Math.hypot(p.x - attendant.position.x, p.z - attendant.position.z) < .5) visible = true;
    });
    return !!scene.getObjectByName('kiosk-fridge') && visible;
  }), 'merged kiosk and attendant art', 90000);
  for (const quality of ['performance', 'high']) {
    await context.evaluate(source(quality => {
      const select = document.querySelector('#graphics-quality');
      select.value = quality; select.dispatchEvent(new Event('change', {bubbles: true}));
      window.__render.renderFrame(); return true;
    }, quality));
    await new Promise(done => setTimeout(done, 1500));
    await context.screenshot('kiosk-' + quality);
  }

  const railHome = structuredClone(home);
  railHome.filter = {...railHome.filter, invited: 1, reason: 'bottle', plan: true, source: 'shore', bags: 4,
    sandReady: 100, pipe: 6, pipeDone: 100, salt: true, crank: true, skin: 100, clean: 4};
  railHome.mule.opened = 4;
  await context.evaluate(source(home => {
    const app = window.__qaApp, world = app.duel.state.arena.worldJob;
    delete app.inspectionCamera;
    home.lastSeen = world.open.world.open.home.lastSeen;
    world.open.world = {...world.open.world, open: {...world.open.world.open, home}};
    world.open.parts.home.solidsKey = '';
    world.open.daySeconds = 100;
    return true;
  }, railHome));
  await place(MULE_HALT.position);
  const heading = sampleIronLine(IRON_LINE, nearestIronLineDistance(IRON_LINE, MULE_HALT.position).metres).heading;
  await context.evaluate(source((at, heading) => {
    const app = window.__qaApp;
    let land; window.__render.scene.traverse(n => { if (n.name === 'The Scablands') land = n; });
    const point = (x, z, y) => { const px = at.x + x * Math.cos(heading) + z * Math.sin(heading), pz = at.z - x * Math.sin(heading) + z * Math.cos(heading); return [px, land.userData.drawnGroundHeightAt(px, pz) + y, pz]; };
    app.inspectionCamera = {position: point(-21, 20, 6), target: point(-6, -3, 1.5)};
    window.__render.renderFrame(); return true;
  }, MULE_HALT.position, heading));
  await context.screenshot('rail-halt-day');
  await context.evaluate('delete window.__qaApp.inspectionCamera; window.__render.renderFrame(); true');
  await tap('KeyF', 'f');
  for (let i = 0; i < 2; i++) await tap('Space', ' ');
  await context.waitFor('document.querySelector(".story-talk")?.dataset.phase === "options"', 'Pim answers', 10000);
  const before = await context.evaluate('({x:window.__qaApp.duel.state.fighter.x,z:window.__qaApp.duel.state.fighter.z,yaw:window.__qaApp.duel.state.fighter.yaw})');
  await context.command('Input.dispatchKeyEvent', {type: 'keyDown', code: 'ArrowRight', key: 'ArrowRight'});
  await context.evaluate('window.__qaApp.advance(.2); true');
  await context.command('Input.dispatchKeyEvent', {type: 'keyUp', code: 'ArrowRight', key: 'ArrowRight'});
  const yaw = await context.evaluate('window.__qaApp.duel.state.fighter.yaw');
  if (yaw === before.yaw) throw Error('Pim answers held the walker from turning.');
  await context.command('Input.dispatchKeyEvent', {type: 'keyDown', code: 'KeyW', key: 'w'});
  await context.evaluate('window.__qaApp.advance(.2); true');
  await context.command('Input.dispatchKeyEvent', {type: 'keyUp', code: 'KeyW', key: 'w'});
  const moved = await context.evaluate('({x:window.__qaApp.duel.state.fighter.x,z:window.__qaApp.duel.state.fighter.z})');
  if (Math.hypot(moved.x - before.x, moved.z - before.z) < .1) throw Error('Pim answers held the walker from walking.');
  await context.evaluate('window.__render.renderFrame(); true');
  const aboveGround = await context.evaluate(source(() => {
    let land; window.__render.scene.traverse(n => { if (n.name === 'The Scablands') land = n; });
    const p = window.__render.camera.position;
    return p.y > land.userData.drawnGroundHeightAt(p.x, p.z);
  }));
  if (!aboveGround) throw Error('The talk camera is below the embankment.');
  await context.screenshot('pim-options');
  await tap('Digit1', '1');
  await context.waitFor('window.__qaApp.duel.state.arena.worldJob.open.partOfDay === "dark"', 'wait for dark', 10000);
  await context.evaluate('window.__render.renderFrame(); true');
  await context.screenshot('rail-halt');
}
