// HOME-SNEAKS: the live rule chooses the route and advances all three poses in a memory-only outing.
import {DUSK_START} from '../../src/world/open/day-rule.js';
import {HOME_CROPS} from '../../src/world/open/content/home-ground.js';
import {newHome, greenhousePots, groundPoint, readableHome} from '../../src/world/open/home-rule.js';
import {newWorld} from '../../src/world/open/open-record.js';
import {homeTowerPose} from '../../src/world/open/home-raid-rule.js';
import {pageSource} from './open-home-ground.mjs';

const source = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
const seed = 37;

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 900, deviceScaleFactor: 1, mobile: false});
  const greenhouse = {kind: 'greenhouse', i: 8, j: 8, turn: 0, stage: 4};
  const tower = {kind: 'tower', i: 13, j: 12, turn: 0, stage: 4};
  const panels = Array.from({length: 7}, (_, n) => n + 6).flatMap(i => [
    {kind: 'panel', i, j: 6, axis: 'x', level: 2}, {kind: 'panel', i, j: 13, axis: 'x', level: i === 9 ? 1 : 2},
    {kind: 'panel', i: 6, j: i, axis: 'z', level: 2}, {kind: 'panel', i: 13, j: i, axis: 'z', level: 2},
  ]);
  const home = newHome('Greenhouse raid');
  Object.assign(home, {builds: [greenhouse, tower], pots: greenhousePots(greenhouse).map((row, n) =>
    n < 3 ? {...row, crop: 'firePeppers', grown: HOME_CROPS.firePeppers.seconds} : row),
    raids: {...home.raids, sittings: 5, nextDue: 0, testDone: true}, eggs: 24, scrap: 30});
  if (!readableHome(home) || !readableHome({...home, pieces: panels})) throw Error('Invalid greenhouse raid record');

  await context.navigate('/tools/menu-check.html?seed=' + seed +
    '&flags=hidden-road,story-choices,crew-gear,warlord-cards,home-ground&harness=story-night-2');
  await context.waitFor(pageSource('prepare'), 'memory player', 90000);
  await context.waitFor(pageSource('control', 'wasteland-visit', true), 'home yard', 90000);
  await context.waitFor(pageSource('control', 'yard-cards', true), 'yard ready', 90000);
  await context.evaluate(source(open => {
    if (!window.name.startsWith('__duel_qa_tab_v2:') || !Object.getOwnPropertyDescriptor(window, 'localStorage')?.value)
      throw Error('Memory-only storage required');
    const app = window.__qaApp;
    open.home.lastSeen = Date.now() / 1000;
    app.profile = {...app.profile, story: {...app.profile.story, version: 1, open}};
    app._saveProfile();
    if (!app.startOpenRoam()) throw Error('Home outing refused');
    app.audio.setMuted(true);
  }, {...newWorld({seed}).open, home}));
  // OPEN-ROAM-TIN-COOK: the game does not step while the Scablands it has just started to draw is loading, so time is advanced only once it is drawn.
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.arena?.worldJob?.definition?.id === 'open-roam' && " +
    "window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus === 'ready'", 'the open land drawn', 90_000);
  await context.evaluate('window.__qaApp.advance(4); true');
  await context.waitFor('window.__qaApp.visualReady && window.__qaApp.duel.state.arena?.worldJob?.open?.parts.home?.on',
    'loaded Home Ground', 90000);

  const cases = [
    {name: 'climb-tin-at-dusk', home: {...home, pieces: panels}, field: 'climb'},
    {name: 'at-the-greenhouse-latch', home: {...home, builds: [{...greenhouse, latch: true}, tower]}, field: 'latch'},
    {name: 'turned-back-by-lamplight', home: {...home, lamps: [{i: 8, j: 12}]}, field: 'turnedBack',
      tower, lamp: groundPoint(8.5, 12.5), obstructions: [
        {...groundPoint(9.5, 9.5), radius: 4.3}, {...groundPoint(14, 13), radius: 2.85},
      ]},
  ];
  const selected = process.env.HOME_SNEAKS_FRAME ?? null;
  if (selected && !cases.some(row => row.name === selected)) throw Error('Unknown greenhouse review frame: ' + selected);
  for (const scenario of cases.filter(row => !selected || row.name === selected)) {
    // A manned tower's lookout stands where the game's climb ends, at the ladder head. When this scene set him straight
    // onto the deck from the yard, the game stood him in the rail's corner, and from then on it searched for a free place
    // to stand on every step: a ten-second part took 14 s instead of 3, and one passed the minute limit on the night of
    // 8 December 2026.
    await context.evaluate(source((scenario, playerAt, dusk) => {
      document.querySelector('#home-sneak-still')?.remove();
      const app = window.__qaApp, {duel} = app, {state, course} = duel;
      const job = state.arena.worldJob;
      delete app.inspectionCamera;
      state.paused = true;
      const home = structuredClone(scenario.home);
      home.lastSeen = Date.now() / 1000;
      // Return to the last daylight tick so that the normal raid scheduler issues the dusk call.
      job.open.world = {...job.open.world, open: {...job.open.world.open, home}};
      job.open.parts.home = {...job.open.parts.home, on: true, raid: null, lastDay: 'day',
        tower: scenario.tower ? {row: scenario.tower, progress: 1, direction: 0} : null};
      job.open.daySeconds = dusk - .05;
      job.open.partOfDay = job.definition.open.partOfDay = 'day';
      const {x, z} = playerAt, {s, lateral} = course.nearest(x, z);
      let land; window.__render.scene.traverse(node => { if (node.name === 'The Scablands') land = node; });
      const y = playerAt.y ?? land.userData.drawnGroundHeightAt(x, z);
      Object.assign(state.fighter, {x, y, z, s, lateral, groundY: y, yaw: 0, health: state.fighter.maxHealth, knockedDown: false});
      window.__homeSneakQaStep = () => {
        state.paused = false;
        const read = () => job.open.parts.home.raid;
        const seen = row => scenario.field === 'climb' ? row.climb?.elapsed > 1.1 : scenario.field === 'latch' ?
          row.latch?.elapsed > .5 : row.turnedBack === true && row.phase === 'return';
        let raid, rat;
        for (let n = 0; n < 100; n++) {
          app.advance(.1, .05);
          raid = read();
          rat = raid?.sneaks.find(seen);
          if (rat) break;
        }
        state.paused = true;
        if (!rat) return {phase: job.open.partOfDay, seconds: raid?.seconds, visualReady: app.visualReady,
          status: duel.state.status, activeStep: job.job.steps[job.job.stepIndex]?.kind,
          currentState: state === duel.state, currentJob: job === duel.state.arena?.worldJob,
          rats: raid?.sneaks.map(row => ({position: row.position, waited: row.waited, reachable: row.reachable, phase: row.phase}))};
        const target = scenario.lamp ? {x: (rat.position.x + scenario.lamp.x) / 2,
          z: (rat.position.z + scenario.lamp.z) / 2} : rat.position;
        let eye = {x: target.x + 4, z: target.z + (scenario.field === 'climb' ? 4.5 : 5.5)};
        if (scenario.lamp) {
          const dx = rat.position.x - scenario.lamp.x, dz = rat.position.z - scenario.lamp.z;
          const scale = 16 / Math.hypot(dx, dz);
          const views = [-1, 1].map(side => ({x: target.x + side * dz * scale, z: target.z - side * dx * scale}));
          const clearance = (view, subject) => {
            const x = subject.x - view.x, z = subject.z - view.z, length = x * x + z * z;
            return Math.min(...scenario.obstructions.map(p => {
              const t = Math.max(0, Math.min(1, ((p.x - view.x) * x + (p.z - view.z) * z) / length));
              return Math.hypot(p.x - view.x - t * x, p.z - view.z - t * z) - p.radius;
            }));
          };
          const clear = view => Math.min(clearance(view, rat.position), clearance(view, scenario.lamp));
          eye = views.sort((a, b) => clear(b) - clear(a))[0];
        }
        const ground = (at) => land.userData.drawnGroundHeightAt(at.x, at.z);
        app.inspectionCamera = {position: [eye.x, ground(eye) + (scenario.lamp ? 3.8 : 2.4), eye.z],
          target: [target.x, ground(target) + (scenario.field === 'climb' ? 1.8 : .95), target.z]};
        window.__render.renderFrame();
        return {seen: true, seconds: raid.seconds, phase: job.open.partOfDay, at: rat.position};
      };
      return true;
    }, scenario, scenario.tower ? homeTowerPose({row: scenario.tower, progress: 1}) : groundPoint(2, 16), DUSK_START));
    let sample;
    for (let part = 0; part < 16 && !sample?.seen; part++) {
      // A new raid body can pause simulation while its graphics prepare between chunks.
      await context.waitFor('window.__qaApp.visualReady', 'ready to advance the greenhouse raid', 90000);
      sample = await context.evaluate('window.__homeSneakQaStep()');
    }
    if (!sample?.seen) throw Error(scenario.name + ' did not occur: ' + JSON.stringify(sample));
    console.log(scenario.name + ' ' + JSON.stringify(sample));
    await context.waitFor(source(() => {
      window.__render.renderFrame();
      const figures = window.__render.scene.getObjectByName('home-sneaks')?.getObjectByName('Wasteland story people');
      return figures?.children.some(row => row.visible);
    }), 'visible foot Rat at ' + scenario.field, 30000);
    await context.evaluate(source(async () => {
      const render = window.__render;
      render.renderFrame();
      const still = new Image();
      still.id = 'home-sneak-still';
      still.alt = 'Held frame of the greenhouse raid at dusk';
      still.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#000;z-index:99999';
      still.src = render.renderer.domElement.toDataURL('image/png');
      await still.decode();
      document.body.append(still);
    }));
    await context.screenshot(scenario.name);
  }
}
