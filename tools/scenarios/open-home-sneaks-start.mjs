// RAID-AND-RACE-SIGNALS: the start of Home Ground's raid at the player's own camera, in a memory-only outing. The yard is
// the play-tester's of 10 December (a greenhouse with ripe pots, a finished tower, a fence of two-high tin all round),
// and the fighter stands in the yard between the greenhouse and the tower facing north, as the play-tester stood, with a
// clear view of the low panel in the south fence where a sneak climbs. The normal raid scheduler
// starts the raid at dusk. Two pictures: the raid's first second (its call in words, naming the side, and the compass
// pointing where the riders come in), and the sneak in sight on the far side, with the fighter turned to him.
import {DUSK_START} from '../../src/world/open/day-rule.js';
import {HOME_CROPS} from '../../src/world/open/content/home-ground.js';
import {newHome, greenhousePots, groundPoint, readableHome} from '../../src/world/open/home-rule.js';
import {newWorld} from '../../src/world/open/open-record.js';
import {pageSource} from './open-home-ground.mjs';

const source = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
const seed = 37;

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 800, deviceScaleFactor: 1, mobile: false});
  const greenhouse = {kind: 'greenhouse', i: 8, j: 8, turn: 0, stage: 4};
  const tower = {kind: 'tower', i: 13, j: 12, turn: 0, stage: 4};
  const panels = Array.from({length: 7}, (_, n) => n + 6).flatMap(i => [
    {kind: 'panel', i, j: 6, axis: 'x', level: 2}, {kind: 'panel', i, j: 13, axis: 'x', level: i === 9 ? 1 : 2},
    {kind: 'panel', i: 6, j: i, axis: 'z', level: 2}, {kind: 'panel', i: 13, j: i, axis: 'z', level: 2},
  ]);
  const home = newHome('Greenhouse raid');
  Object.assign(home, {builds: [greenhouse, tower], pieces: panels, pots: greenhousePots(greenhouse).map((row, n) =>
    n < 3 ? {...row, crop: 'firePeppers', grown: HOME_CROPS.firePeppers.seconds} : row),
    raids: {...home.raids, sittings: 5, nextDue: 0, testDone: true}, eggs: 24, scrap: 30});
  if (!readableHome(home)) throw Error('Invalid raid-start record');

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
    app.advance(4); app.audio.setMuted(true);
  }, {...newWorld({seed}).open, home}));
  await context.waitFor('window.__qaApp.visualReady && window.__qaApp.duel.state.arena?.worldJob?.open?.parts.home?.on',
    'loaded Home Ground', 90000);

  // The last daylight tick, the fighter in the yard facing north, at the player's own camera.
  await context.evaluate(source(corners => { window.__homeGroundPoint = corners; return true; }, [groundPoint(6, 6), groundPoint(13, 13)]));
  await context.evaluate(source((record, stand, dusk) => {
    const app = window.__qaApp, {duel} = app, {state, course} = duel;
    const job = state.arena.worldJob;
    delete app.inspectionCamera;
    const home = structuredClone(record);
    home.lastSeen = Date.now() / 1000;
    job.open.world = {...job.open.world, open: {...job.open.world.open, home}};
    job.open.parts.home = {...job.open.parts.home, on: true, raid: null, lastDay: 'day', tower: null};
    job.open.daySeconds = dusk - .05;
    job.open.partOfDay = job.definition.open.partOfDay = 'day';
    let land; window.__render.scene.traverse(node => { if (node.name === 'The Scablands') land = node; });
    const y = land.userData.drawnGroundHeightAt(stand.x, stand.z), {s, lateral} = course.nearest(stand.x, stand.z);
    Object.assign(state.fighter, {x: stand.x, y, z: stand.z, s, lateral, groundY: y, yaw: Math.PI, pitch: 0,
      health: state.fighter.maxHealth, knockedDown: false});
    // A sneak is in sight once he is up on the tin (a second into his climb) or inside the fence (ground cells 6 to 13).
    const [low, high] = [window.__homeGroundPoint[0], window.__homeGroundPoint[1]];
    window.__sneakInSight = row => row.climb?.elapsed > 1 || row.position.x > low.x && row.position.x < high.x &&
      row.position.z > low.z && row.position.z < high.z;
    // Step the game in tenths until `until` holds, while its renderer is ready; the scene waits between calls.
    window.__raidStartStep = (until, limit) => {
      const read = () => ({raid: job.open.parts.home.raid, fighter: state.fighter});
      for (let n = 0; n < limit; n++) {
        if (!app.visualReady) return {ready: false};
        if (until === 'start' ? read().raid?.seconds > 1.2 : read().raid?.sneaks?.some(window.__sneakInSight)) break;
        app.advance(.1, .05);
      }
      const {raid} = read();
      return {ready: true, seconds: raid?.seconds, side: raid?.side, entry: raid?.entry,
        sneaks: raid?.sneaks?.map(row => ({x: row.position.x, z: row.position.z, phase: row.phase, climbing: !!row.climb})) ?? [],
        markers: state.arena.markers?.map(row => row.id) ?? []};
    };
    return true;
  }, home, groundPoint(11.6, 11.7), DUSK_START));

  const stepUntil = async (until, label) => {
    let sample;
    for (let part = 0; part < 40 && !(sample?.ready && (until === 'start' ? sample.seconds > 1.2 :
      sample.sneaks.length && sample.closeEnough)); part++) {
      await context.waitFor('window.__qaApp.visualReady', 'ready to step the raid', 90000);
      sample = await context.evaluate('window.__raidStartStep(' + JSON.stringify(until) + ', 40)');
      if (until !== 'start') sample.closeEnough = await context.evaluate(
        'window.__qaApp.duel.state.arena.worldJob.open.parts.home.raid?.sneaks?.some(window.__sneakInSight) ?? false');
    }
    if (!sample?.ready) throw Error(label + ' did not come: ' + JSON.stringify(sample));
    console.log(label + ' ' + JSON.stringify(sample));
    return sample;
  };

  // The open land's words are drawn on the screen's next frame, in the race callout's line.
  const start = await stepUntil('start', 'raid start');
  const side = ['north', 'east', 'south', 'west'][start.side];
  await context.waitFor(source(words => document.querySelector('#callout-text')?.textContent === words,
    `Rats are on the road from the ${side}, so get up the tower!`), 'the raid called in words', 30000);
  if (!start.markers.includes('world-job-marker')) throw Error('The riders\' side is not marked');
  // RAID-START-PROMPT: the raid's call wins; the greenhouse's teaching prompt beside this stand steps aside for the raid.
  const prompt = await context.evaluate(source(() => {
    const line = document.querySelector('.world-hud-home');
    return line && !line.hidden ? line.textContent : '';
  }));
  if (prompt) throw Error('A prompt stays beside the raid\'s call: ' + prompt);
  // The compass is north-up: its arrow turns clockwise from north by the bearing to the riders' way in.
  const compass = await context.evaluate(source(entry => {
    const {fighter} = window.__qaApp.duel.state;
    const bearing = (Math.atan2(entry.x - fighter.x, entry.z - fighter.z) * 180 / Math.PI + 360) % 360;
    return {bearing, shown: document.querySelector('.world-hud-compass i')?.style.transform ?? ''};
  }, start.entry));
  console.log('compass ' + JSON.stringify(compass));
  const turned = Number(/rotate\(([-\d.]+)deg\)/.exec(compass.shown)?.[1]);
  if (!(Math.abs(turned - compass.bearing) < 2)) throw Error('The compass does not point at the riders: ' + JSON.stringify(compass));
  await context.screenshot('raid-start-facing-north');

  // On to the sneak in sight, the fighter turned to face him, eyes level.
  const seen = await stepUntil('sneak', 'sneak in sight');
  if (!(seen.seconds < 45)) throw Error('The sneak came into sight late: ' + seen.seconds + ' s');
  await context.evaluate(source(() => {
    const {state} = window.__qaApp.duel, sneak = state.arena.worldJob.open.parts.home.raid.sneaks.find(window.__sneakInSight);
    Object.assign(state.fighter, {yaw: Math.atan2(sneak.position.x - state.fighter.x, sneak.position.z - state.fighter.z), pitch: 0});
    window.__qaApp.advance(.05, .05);
    return true;
  }));
  await context.waitFor('window.__qaApp.visualReady', 'ready to draw the sneak', 90000);
  await context.screenshot('raid-sneak-in-sight');
}
