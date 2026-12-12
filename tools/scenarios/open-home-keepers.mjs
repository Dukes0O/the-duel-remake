// RADIO-HOME-KEEPERS: pictures of what the keepers add to Home Ground's look, for Claude's look (the card's Checks): the ground in
// a raid with the keepers at their posts, and the water cannon and the egg thrower close up. Memory-only storage.
//
// The page's own dusk call starts a raid with the Road Rats at War party and the radio's switch on (so the keepers act in the
// running game). Then a moment of a raid played by the measurement's player on the keepers' home (tools/holdout-home-player.mjs,
// `keeperHome`) is put in its place, so the picture shows a moment the rule really reaches. The keepers' own figures (the sit of a
// winded keeper, the shoulders) are the people part's, and this page's story has none of the folk as residents to move to their
// posts, so those two pictures wait for Claude's drive of the running game.
import {DUSK_START} from '../../src/world/open/day-rule.js';
import {groundPoint} from '../../src/world/open/home-rule.js';
import {newWorld} from '../../src/world/open/open-record.js';
import {keeperPosts} from '../../src/world/open/home-keepers-rule.js';
import {playHomeRaid, keeperHome, probeHome, KEEPER_FOLK} from '../holdout-home-player.mjs';
import {pageSource} from './open-home-ground.mjs';

const source = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
const FLAGS = 'hidden-road,story-choices,crew-gear,warlord-cards,home-ground,scablands-radio';
const seed = 37;

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 900, deviceScaleFactor: 1, mobile: false});
  // Hetty keeps the mast and no post, and the land of this page has no Radio Hill for her to walk from, so she is not moved in.
  const home = keeperHome(probeHome(), {folk: KEEPER_FOLK.filter(id => id !== 'hetty')});
  // Every keeper at his post: the first wave is on, 24 s in.
  const posted = playHomeRaid(11, 'War party', 'easy', {home, keepers: true, until: (raid, seconds) => seconds >= 24});
  const posts = keeperPosts(home), at = id => posts.find(post => post.id === id).at;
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
  }, {...world.open, feuds: {...world.open.feuds, 'road-rats': 'War party'},
    home: {...home, raids: {...home.raids, nextDue: 0, sittings: 9}, eggs: 30, scrap: 30}}));
  // OPEN-ROAM-TIN-COOK: the game does not step while the Scablands it has just started to draw is loading, so time is advanced only once it is drawn.
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.arena?.worldJob?.definition?.id === 'open-roam' && " +
    "window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus === 'ready'", 'the open land drawn', 90_000);
  await context.evaluate('window.__qaApp.advance(4); true');
  await context.waitFor('window.__qaApp.visualReady && window.__qaApp.duel.state.arena?.worldJob?.open?.parts.home?.on',
    'loaded Home Ground', 90000);

  // The page's own dusk call: with the switch on and the Rats at War party, the raid on Easy has three waves, and the keepers
  // act in it (the raid carries their bookkeeping).
  const started = await context.evaluate(source((dusk, standAt) => {
    const app = window.__qaApp, {duel} = app, {state, course} = duel, job = state.arena.worldJob;
    job.open.parts.home = {...job.open.parts.home, on: true, raid: null, lastDay: 'day'};
    job.open.daySeconds = dusk - .05;
    job.open.partOfDay = job.definition.open.partOfDay = 'day';
    let land; window.__render.scene.traverse(node => { if (node.name === 'The Scablands') land = node; });
    const {x, z} = standAt, near = course.nearest(x, z), y = land.userData.drawnGroundHeightAt(x, z);
    Object.assign(state.fighter, {x, y, z, s: near.s, lateral: near.lateral, groundY: y, yaw: 0,
      health: state.fighter.maxHealth, knockedDown: false});
    for (let n = 0; n < 40 && !job.open.parts.home.raid; n++) app.advance(.1, .05);
    const raid = job.open.parts.home.raid;
    return raid ? {id: raid.id, waves: raid.waves ?? 1, word: raid.word ?? null, keepers: !!raid.keepers} : null;
  }, DUSK_START, groundPoint(9, 9)));
  if (!started || started.waves !== 3 || started.word !== 'War party' || !started.keepers)
    throw Error('The dusk call did not start a raid the keepers act in: ' + JSON.stringify(started));
  console.log('dusk raid ' + JSON.stringify(started));
  await context.evaluate(pageSource('stepOnlyByAdvance', true));

  // Put a moment in place (the raid, or the carry), let the bodies and looks catch up, and hold it.
  const hold = async (moment, edit = {}) => context.evaluate(source((moment, edit) => {
    const app = window.__qaApp, {duel} = app, {state} = duel, job = state.arena.worldJob;
    document.querySelector('#keepers-still')?.remove();
    delete app.inspectionCamera;
    const look = (window.__keeperLooks = (window.__keeperLooks ?? 0) + 1);
    const raid = moment.raid ? JSON.parse(JSON.stringify(moment.raid).split(moment.raid.id).join(moment.raid.id + '-look-' + look)) : null;
    const record = job.open.world.open.home;
    job.open.world = {...job.open.world, open: {...job.open.world.open,
      home: {...record, builds: moment.home.builds, pieces: moment.home.pieces, pots: moment.home.pots, folk: moment.home.folk}}};
    job.open.parts.home = {...job.open.parts.home, raid, carry: edit.carry ?? null, graduation: edit.carry ? {id: 'look'} : null,
      raidWake: null};
    app.advance(.1, .05);
    const now = job.open.parts.home.raid;
    return {seconds: now?.seconds ?? null, outcome: now?.outcome ?? null, carry: job.open.parts.home.carry?.t ?? null,
      figures: Object.keys(job.open.parts.home.keepers ?? {})};
  }, moment, edit));
  const look = async (name, eye, target) => {
    await context.waitFor('window.__qaApp.visualReady', 'ready to draw ' + name, 90000);
    for (let n = 0; n < 6; n++) await context.evaluate('window.__qaApp.advance(.1, .05)');
    await context.evaluate(source(async (eye, target) => {
      const app = window.__qaApp, render = window.__render;
      for (let n = 0; n < 6; n++) app.advance(.1, .05);
      document.querySelector('#keepers-still')?.remove();
      let land; render.scene.traverse(node => { if (node.name === 'The Scablands') land = node; });
      const ground = at => land.userData.drawnGroundHeightAt(at.x, at.z);
      app.inspectionCamera = {position: [eye.x, ground(eye) + eye.up, eye.z], target: [target.x, ground(target) + target.up, target.z]};
      render.renderFrame();
      const still = new Image();
      still.id = 'keepers-still';
      still.alt = 'Held frame of the keepers at Home Ground';
      still.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#000;z-index:99999';
      still.src = render.renderer.domElement.toDataURL('image/png');
      await still.decode();
      document.body.append(still);
    }, eye, target));
    await context.screenshot(name);
  };

  const yard = groundPoint(9, 9);
  console.log('posted ' + JSON.stringify(await hold(posted)));
  await look('every-keeper-at-post', {x: yard.x + 2, z: yard.z + 30, up: 22}, {...yard, up: 0});
  // What the page drew in that picture: the cannon and the thrower, and a figure set at the post of each keeper that has one.
  const drawn = await context.evaluate(source(() => {
    const scene = window.__render.scene, group = scene.getObjectByName('home-keepers'), job = window.__qaApp.duel.state.arena.worldJob;
    return {seconds: job.open.parts.home.raid?.seconds, group: group ? {visible: group.visible, children: group.children.map(node => [node.visible, Math.round(node.position.x), Math.round(node.position.z)])} : null,
      figures: Object.entries(job.open.parts.home.keepers ?? {}).map(([id, row]) => [id, Math.round(row.at.x), Math.round(row.at.z), row.sit, row.set])};
  }));
  if (!drawn.group?.visible || drawn.figures.length < 6 || drawn.figures.some(row => !row[4])) throw Error('The keepers were not drawn at post: ' + JSON.stringify(drawn));

  // Close up: from the yard's side of the cannon, and then of the thrower.
  const cannon = at('mr-penny'), thrower = at('growers');
  const near = (post, up) => {
    const toward = {x: yard.x - post.x, z: yard.z - post.z}, far = Math.hypot(toward.x, toward.z) || 1;
    return {x: post.x + toward.x / far * 5 + toward.z / far * 2.5, z: post.z + toward.z / far * 5 - toward.x / far * 2.5, up};
  };
  await look('the-water-cannon', near(cannon, 2.4), {...cannon, up: 1.1});
  await look('the-egg-thrower', near(thrower, 2.4), {...thrower, up: 1.1});
}
