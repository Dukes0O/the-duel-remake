// RADIO-HOLDOUT-HOME: pictures of Home Ground's raid in waves for Claude's look (the card's Checks). Memory-only storage.
//
// The page's own dusk call starts a raid with the Road Rats' word at Hunting and the radio's switch on, which proves the
// raid in waves starts in the running game. Then a moment of a raid played by the measurement's player on the same probe
// home (tools/holdout-home-player.mjs) is put in its place, so every picture shows a moment the rule really reaches: the
// third wave in the yard, the screen's pennants and the heart's bar, the pick-ups on the ground, the heart's smoke and a
// Rat on foot climbing a tin panel. The thirds (the tin can, the hedgehog, the fireworks and the pie) are moments of the
// car and the launcher in play, so they wait for Claude's drive.
import {DUSK_START} from '../../src/world/open/day-rule.js';
import {groundPoint} from '../../src/world/open/home-rule.js';
import {newWorld} from '../../src/world/open/open-record.js';
import {playHomeRaid, probeHome} from '../holdout-home-player.mjs';
import {pageSource} from './open-home-ground.mjs';

const source = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
const FLAGS = 'hidden-road,story-choices,crew-gear,warlord-cards,home-ground,scablands-radio';
const seed = 37;

// The moments, each from the measurement's player on the probe home at Hunting, Medium (three waves).
function moments() {
  // Seed 45 is the first whose third wave has four riders within 16 m of the yard's middle at once.
  const yard = groundPoint(9, 9), inYard = raid => raid.riders.filter(row => row.holdout && /\/w\/1\//.test(row.id) &&
    row.health > 0 && !row.fled && Math.hypot(row.position.x - yard.x, row.position.z - yard.z) < 16).length;
  const third = playHomeRaid(45, 'Hunting', 'medium', {until: raid => raid.holdout?.wave === 1 && inYard(raid) >= 4});
  if (third.raid.outcome || third.raid.holdout?.wave !== 1) throw Error('The third wave was not reached on seed 45');
  let climber = null;
  const climb = playHomeRaid(30, 'Hunting', 'medium', {until: raid => {
    climber = raid.riders.find(row => row.climb && row.climb.elapsed > 1.2 && row.climb.elapsed < 1.8) ?? null;
    return !!climber;
  }});
  if (!climber) throw Error('No Rat on foot climbed on seed 30');
  return {third, climb, climber};
}

const KINDS = ['plate', 'spikes', 'rockets', 'pie'];

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 900, deviceScaleFactor: 1, mobile: false});
  const {third, climb, climber} = moments();
  const home = probeHome();
  await context.navigate('/tools/menu-check.html?seed=' + seed + '&flags=' + FLAGS + '&harness=story-night-2');
  await context.waitFor(pageSource('prepare'), 'memory player', 90000);
  await context.waitFor(pageSource('control', 'wasteland-visit', true), 'home yard', 90000);
  await context.waitFor(pageSource('control', 'yard-cards', true), 'yard ready', 90000);
  const world = newWorld({seed});
  await context.evaluate(source(open => {
    if (!window.name.startsWith('__duel_qa_tab_v2:') || !Object.getOwnPropertyDescriptor(window, 'localStorage')?.value)
      throw Error('Memory-only storage required');
    const app = window.__qaApp;
    open.home.lastSeen = Date.now() / 1000;
    app.profile = {...app.profile, story: {...app.profile.story, version: 1, open}};
    app._saveProfile();
    if (!app.startOpenRoam()) throw Error('Home outing refused');
    app.audio.setMuted(true);
  }, {...world.open, feuds: {...world.open.feuds, 'road-rats': 'Hunting'},
    home: {...home, raids: {...home.raids, nextDue: 0}, eggs: 30, scrap: 30}}));
  // OPEN-ROAM-TIN-COOK: the game does not step while the Scablands it has just started to draw is loading, so time is advanced only once it is drawn.
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.arena?.worldJob?.definition?.id === 'open-roam' && " +
    "window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus === 'ready'", 'the open land drawn', 90_000);
  await context.evaluate('window.__qaApp.advance(4); true');
  await context.waitFor('window.__qaApp.visualReady && window.__qaApp.duel.state.arena?.worldJob?.open?.parts.home?.on',
    'loaded Home Ground', 90000);

  // The page's own dusk call: with the switch on and the Rats at Hunting, the raid it starts on Medium has three waves.
  const started = await context.evaluate(source((dusk, standAt) => {
    const app = window.__qaApp, {duel} = app, {state, course} = duel, job = state.arena.worldJob;
    // The moments below are Medium's, so the page's raid is too (the memory player starts on Easy).
    state.cpuDifficulty = 'medium';
    job.open.parts.home = {...job.open.parts.home, on: true, raid: null, lastDay: 'day'};
    job.open.daySeconds = dusk - .05;
    job.open.partOfDay = job.definition.open.partOfDay = 'day';
    let land; window.__render.scene.traverse(node => { if (node.name === 'The Scablands') land = node; });
    const {x, z} = standAt, near = course.nearest(x, z), y = land.userData.drawnGroundHeightAt(x, z);
    Object.assign(state.fighter, {x, y, z, s: near.s, lateral: near.lateral, groundY: y, yaw: 0,
      health: state.fighter.maxHealth, knockedDown: false});
    for (let n = 0; n < 40 && !job.open.parts.home.raid; n++) app.advance(.1, .05);
    const raid = job.open.parts.home.raid;
    return raid ? {id: raid.id, waves: raid.waves ?? 1, word: raid.word ?? null} : null;
  }, DUSK_START, groundPoint(9, 9)));
  if (!started || started.waves !== 3 || started.word !== 'Hunting')
    throw Error('The dusk call did not start a raid in three waves: ' + JSON.stringify(started));
  console.log('dusk raid ' + JSON.stringify(started));
  // From here only the scenario steps the game, so each moment holds without the pause menu over the screen.
  await context.evaluate(pageSource('stepOnlyByAdvance', true));

  // Put a moment in place, let the bodies and looks catch up for a tenth of a second, and hold it.
  const hold = async (moment, edit = {}) => context.evaluate(source((moment, edit) => {
    const app = window.__qaApp, {duel} = app, {state} = duel, job = state.arena.worldJob;
    document.querySelector('#holdout-still')?.remove();
    delete app.inspectionCamera;
    // Each moment gets a raid id of its own, and every rider id under it, as each raid in play has. Both moments come
    // from the probe's first raid, so without this a rider of the second would read the first's wrecked body.
    const look = (window.__holdoutLooks = (window.__holdoutLooks ?? 0) + 1);
    const raid = JSON.parse(JSON.stringify(moment.raid).split(moment.raid.id).join(moment.raid.id + '-look-' + look));
    if (edit.ground) raid.holdout.ground = edit.ground;
    if (edit.heartShare !== undefined) raid.holdout.heart = Math.round(raid.holdout.bar * edit.heartShare);
    const home = job.open.world.open.home;
    job.open.world = {...job.open.world, open: {...job.open.world.open,
      home: {...home, builds: moment.home.builds, pieces: moment.home.pieces}}};
    job.open.parts.home = {...job.open.parts.home, raid};
    app.advance(.1, .05);
    const now = job.open.parts.home.raid;
    return {seconds: now?.seconds, wave: now?.holdout ? now.holdout.wave + 2 : 1, outcome: now?.outcome ?? null,
      riders: now?.riders.filter(row => row.health > 0 && !row.fled).length, ground: now?.holdout?.ground.length};
  }, moment, edit));
  const look = async (name, eye, target, {screen = false, riders = 0} = {}) => {
    await context.waitFor('window.__qaApp.visualReady', 'ready to draw ' + name, 90000);
    // Every standing rider's figure, on foot or in the saddle, is loaded and drawn before the picture.
    await context.waitFor(source(riders => {
      window.__render.renderFrame();
      const people = window.__render.scene.getObjectByName('home-road-rats')?.getObjectByName('Wasteland story people');
      return (people?.children.filter(node => node.visible).length ?? 0) >= riders;
    }, riders), 'the riders\' figures for ' + name, 60000);
    await context.evaluate(source(async (eye, target, screen) => {
      const app = window.__qaApp, render = window.__render;
      document.querySelector('#holdout-still')?.remove();
      let land; render.scene.traverse(node => { if (node.name === 'The Scablands') land = node; });
      const ground = at => land.userData.drawnGroundHeightAt(at.x, at.z);
      app.inspectionCamera = {position: [eye.x, ground(eye) + eye.up, eye.z], target: [target.x, ground(target) + target.up, target.z]};
      render.renderFrame();
      if (screen) return;
      const still = new Image();
      still.id = 'holdout-still';
      still.alt = 'Held frame of the raid in waves';
      still.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#000;z-index:99999';
      still.src = render.renderer.domElement.toDataURL('image/png');
      await still.decode();
      document.body.append(still);
    }, eye, target, screen));
    await context.screenshot(name);
  };

  const yard = groundPoint(9, 9);
  const held = await hold(third);
  console.log('third wave ' + JSON.stringify(held));
  await look('third-wave-from-above', {x: yard.x - 12, z: yard.z + 20, up: 13}, {...yard, up: 0}, {riders: held.riders});
  await look('third-wave-screen', {x: yard.x - 12, z: yard.z + 20, up: 13}, {...yard, up: 0}, {screen: true, riders: held.riders});

  // Each pick-up on the ground, in a row in the yard's open middle.
  const row = KINDS.map((kind, n) => ({id: 'look/' + kind, kind, ...groundPoint(6 + n * .8, 11)}));
  const middle = {x: (row[0].x + row.at(-1).x) / 2, z: row[0].z};
  console.log('pick-ups ' + JSON.stringify(await hold(third, {ground: row.map(({id, kind, x, z}) => ({id, kind, x, z}))})));
  await look('pickups-on-the-ground', {x: middle.x, z: middle.z + 7, up: 2.6}, {...middle, up: .3});

  // The heart's damage: the coop and the shed with the bar at a fifth.
  const coop = groundPoint(3.5, 5.5), shed = groundPoint(10.5, 4.5), between = {x: (coop.x + shed.x) / 2, z: (coop.z + shed.z) / 2};
  console.log('heart smoke ' + JSON.stringify(await hold(third, {heartShare: .2})));
  await look('heart-smoke', {x: between.x, z: between.z + 26, up: 9}, {...between, up: 4});

  // A Rat on foot halfway over a tin panel.
  const climbing = await hold(climb);
  console.log('climb ' + JSON.stringify(climbing) + ' at ' + JSON.stringify(climber.position));
  // Seen from inside the yard, 7 m in from the panel he is climbing and a little to one side.
  const at = climber.position, inward = Math.hypot(yard.x - at.x, yard.z - at.z);
  const ux = (yard.x - at.x) / inward, uz = (yard.z - at.z) / inward;
  await look('rat-climbing-tin', {x: at.x + ux * 7 - uz * 2.5, z: at.z + uz * 7 + ux * 2.5, up: 2.2}, {...at, up: 1.4},
    {riders: climbing.riders});
}
