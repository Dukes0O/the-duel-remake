// WALL-TOWN-PEOPLE: one memory-only outing, Ratchet's people by day and at dusk. Split from look-wall-town at the merge.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pageSource as roam} from './open-roam.mjs';
import {WALL_TOWN_PEOPLE} from '../../src/world/open/content/wall-town-people.js';
import {newTownRecord} from '../../src/world/open/wall-town-notice-rule.js';
import {roomCamera} from '../../src/world/open/building-view.js';
const source = (fn, ...args) => {
  const code = `(${fn.toString()})(...${JSON.stringify(args)})`;
  new Function('return ' + code);
  return code;
};

// WALL-PEOPLE-POSTS: a picture is taken once the people in view are built and drawn. The first frame with bodies the
// page has not drawn before builds their shaders; in a browser with no graphics card that held the page for 19 s at
// the Rows by dusk, and a screenshot may take only 20 s. The wait ends when every people drawing has finished
// building its figures, the town has stepped twice and two frames have been drawn, with no new cast in between.
async function peopleDrawn(context) {
  await context.evaluate(source(() => {
    const scene = window.__render.scene, token = {};
    const building = () => {
      const list = [];
      scene.traverse(node => { if (node.name === 'Wasteland story people' && node.userData.ready) list.push(node.userData.ready); });
      return list;
    };
    window.__peopleDrawn = token;
    (async () => {
      for (let tries = 0; tries < 20; tries++) {
        const before = building();
        await Promise.all(before);
        await new Promise(done => setTimeout(done, 500));
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        const after = building();
        if (after.length === before.length && after.every((ready, i) => ready === before[i])) break;
      }
      if (window.__peopleDrawn === token) window.__peopleDrawn = true;
    })();
  }));
  await context.waitFor('window.__peopleDrawn === true', 'the people in view drawn', 120000);
}

async function lookKept(context) {
  // Since WALK-SOLIDS-RATCHET a walker put inside a solid (a stack, a counter) is set back where he last stood clear.
  // With a reach, he stands at the first clear place within that many metres of the spot, as a player does; either
  // way, a walker who was set back stops the outing here with the spot named.
  const put = (x, z, rise, seconds, reach = 0) => source((x, z, rise, seconds, reach) => {
    const app = window.__qaApp, state = app.duel.state, job = state.arena.worldJob;
    const town = job.wallTown, f = state.fighter, spots = [[0, 0]];
    state.onFoot = true;
    job.open.daySeconds = seconds;
    for (let r = .6; r <= reach + 1e-9; r += .6) for (let k = 0; k < 12; k++) spots.push([Math.cos(k * Math.PI / 6) * r, Math.sin(k * Math.PI / 6) * r]);
    const stood = spots.find(([dx, dz]) => {
      Object.assign(f, {x: town.origin.x + x + dx, z: town.origin.z + z + dz,
        y: town.floor + rise, groundY: town.floor + rise, yaw: 0, airHeight: 0});
      app.advance(.05);
      return Math.hypot(f.x - town.origin.x - x, f.z - town.origin.z - z) <= Math.max(reach, .6);
    });
    if (!stood) throw Error(`The walker cannot stand within ${Math.max(reach, .6)} m of (${x}, ${z})`);
    app.inspectionCamera = {position: [town.origin.x + x + 3, town.floor + rise + 2.5, town.origin.z + z + 4],
      target: [town.origin.x + x, town.floor + rise + 1, town.origin.z + z]};
    app.advance(.05);
  }, x, z, rise, seconds, reach);
  const interact = source(() => {
    const app = window.__qaApp;
    app.keys.KeyF = true; app.advance(.05);
    app.keys.KeyF = false; app.advance(.05);
  });
  const choose = async label => {
    await context.evaluate(interact);
    await context.waitFor(source(label => {
      const app = window.__qaApp;
      app.advance(.05);
      const talk = document.querySelector('.story-talk:not([hidden])');
      if (!['options', 'amounts'].includes(talk?.dataset.phase)) {
        const next = talk?.querySelector('.story-talk-controls button');
        if (next && !next.disabled) next.click();
      }
      const choice = [...(talk?.querySelectorAll('.story-options button') ?? [])].find(button => button.textContent.includes(label));
      return ['options', 'amounts'].includes(talk?.dataset.phase) && !!choice && !choice.disabled;
    }, label), label, 15000);
    await context.evaluate(source(label => {
      [...document.querySelectorAll('.story-options button')].find(button => button.textContent.includes(label)).click();
      window.__qaApp.advance(.15);
    }, label));
  };

  await context.evaluate(source(record => {
    const app = window.__qaApp, job = app.duel.state.arena.worldJob;
    job.open.world.open.wallTown = record;
    job.open.parts.people = {...job.open.parts.people, cast: [], active: null, townVisit: {}};
  }, newTownRecord()));
  await context.evaluate(put(132, -64.5, 0, 1000));
  await choose('Take the works apron and tool.');
  await context.evaluate(put(53, -63, 0, 1000));
  await choose('Put on the works apron.');
  await context.evaluate(put(135, -55, 0, 300));
  await context.evaluate(source(() => {
    const visit = window.__qaApp.duel.state.arena.worldJob.open.parts.people.townVisit;
    if (visit.notice.worn !== 'apron') throw Error('The apron did not stay on in the buggy line');
  }));
  const apron = await context.screenshot('buggy-line-apron');
  // The first stack itself is solid; the game offers it within 2.7 m.
  await context.evaluate(put(76.5, 46, 0, 1000, 2.4));
  await context.evaluate(interact);
  await context.waitFor(source(() => !!document.querySelector(
    '.story-talk:not([hidden]) [data-amount-id="fireworks/0"] [data-amount-control="more"]')), 'fireworks amount', 15000);
  await context.evaluate(source(() => {
    const app = window.__qaApp, job = app.duel.state.arena.worldJob;
    const row = document.querySelector('.story-talk:not([hidden]) [data-amount-id="fireworks/0"]');
    if (row.querySelector('.story-amount-value').textContent !== '1') throw Error('The crate should be ready to take');

    app.duel.talkInput({type: 'confirmAmount', id: 'fireworks/0'}, job.job.stepState.screen);
    app.advance(.05);
    const page = job.job.stepState.screen;
    if (page?.phase !== 'amounts') throw Error('Lifting the crate closed the menu');
    app.duel.talkInput({type: 'select', index: page.options.findIndex(row => row.words === 'Leave.')}, page);
    app.advance(.1);
  }));
  await context.evaluate(put(101, -16, 0, 300));
  await context.evaluate(source(() => {
    const app = window.__qaApp, job = app.duel.state.arena.worldJob;
    const start = app.duel.state.fighter.z;
    app.keys.KeyW = true; app.keys.ShiftLeft = true; app.advance(.5);
    app.keys.KeyW = false; app.keys.ShiftLeft = false;
    if (job.open.world.open.wallTown.kept.cargo[0] !== 'fireworks' ||
        job.open.parts.people.townVisit.notice.place !== 'market' ||
        app.duel.state.fighter.locomotion === 'sprint' || app.duel.state.fighter.z === start)
      throw Error('The crate did not walk through the Market');
  }));
  const crate = await context.screenshot('market-carried-crate');
  const asksFixture = newTownRecord();
  asksFixture.memories.spanner = {word: 'The new lad'};
  asksFixture.asks.dunkFizz = true;
  await context.evaluate(source(record => {
    const app = window.__qaApp, job = app.duel.state.arena.worldJob;
    job.open.world.open.wallTown = record;
    job.open.parts.people = {...job.open.parts.people, cast: [], active: null,
      townVisit: {notice: {dress: 'jacket'}}};
  }, asksFixture));
  // He stands a step from her post, so both of them show; the door and the window are in reach here too.
  await context.evaluate(put(93, 28.5, 0, 300));
  await choose('Talk to Spanner.');
  await context.waitFor(source(() => {
    window.__qaApp.advance(.05);
    return [...document.querySelectorAll('.story-talk:not([hidden]) .story-options button')]
      .some(button => button.textContent.includes('Do you like it here?'));
  }), 'the questions for Spanner on the screen', 15000);
  const spanner = await context.screenshot('spanner-counting-house');
  await choose('Do you like it here?');
  await context.waitFor(source(() => window.__qaApp.duel.state.arena.worldJob.open.world.open.wallTown.asks.questions.includes('spanner-likes')),
    'Spanner remembers the question', 15000);
  // WALL-ASKS-LOOK: Dunk in his chair by day, seen from the yard, before he hands it over.
  await context.evaluate(put(48, 33, 0, 300));
  await context.evaluate(source(() => {
    const app = window.__qaApp, job = app.duel.state.arena.worldJob, town = job.wallTown;
    app.advance(.3);
    const dunk = job.storyPeople?.find(person => person.id === 'dunk');
    if (dunk?.action !== 'sit' || Math.hypot(dunk.position.x - town.origin.x - 55, dunk.position.z - town.origin.z - 38.7) > .1)
      throw Error('Dunk is not sitting at his post: ' + JSON.stringify(dunk && {action: dunk.action, position: dunk.position}));
    app.inspectionCamera = {position: [town.origin.x + 50.5, town.floor + 2.4, town.origin.z + 34.5],
      target: [town.origin.x + 55, town.floor + 1, town.origin.z + 38.7]};
    app.advance(.05);
  }));
  const seated = await context.screenshot('dunk-seated');
  // Dunk's own seat is solid; he is spoken to from beside it.
  await context.evaluate(put(55, 38.7, 0, 1000, 2.4));
  // Nothing kept is in reach of the chair, so the talk key opens Dunk's ask directly.
  await choose('Mind the chair.');
  await context.waitFor(source(() => {
    const record = window.__qaApp.duel.state.arena.worldJob.open.world.open.wallTown;
    return !!record.asks.dunkDuty && record.kept.keys.includes('armoury');
  }), 'Dunk hands over the chair', 15000);
  // Look at the chair from the yard: the default camera sits inside the armoury's wall here.
  await context.evaluate(source(() => {
    const app = window.__qaApp, town = app.duel.state.arena.worldJob.wallTown;
    app.inspectionCamera = {position: [town.origin.x + 50.5, town.floor + 2.4, town.origin.z + 34.5],
      target: [town.origin.x + 55, town.floor + 1, town.origin.z + 38.7]};
    app.advance(.05);
  }));
  const chair = await context.screenshot('dunk-chair');
  return [{name: 'spanner-counting-house', file: spanner}, {name: 'dunk-seated', file: seated}, {name: 'dunk-chair', file: chair},
    {name: 'buggy-line-apron', file: apron}, {name: 'market-carried-crate', file: crate},
    ...await lookClose(context, put)];
}

// WALL-KEPT-LOOK: a close picture of each dress he can wear and each kind of load he can carry, by day in the Market.
// A camera is [ahead, toward his right hand, up] from his feet, as is the point it looks at.
export const CLOSE_PICTURES = [
  {name: 'close-apron-front', dress: 'apron', from: [2, .35, 1.4], to: [0, 0, .95]},
  {name: 'close-apron-stride', dress: 'apron', stride: .62, from: [0, 2.3, 1.05], to: [0, 0, .85]},
  {name: 'close-apron-back', dress: 'apron', from: [-1.8, .6, 1.5], to: [0, 0, 1.05]},
  {name: 'close-armband', dress: 'armband', from: [-.9, -1.3, 1.65], to: [0, -.2, 1.3]},
  {name: 'close-jacket', dress: 'jacket', from: [2, .35, 1.4], to: [0, 0, 1.05]},
  // WALL-DRESS-LOOK: the jacket from behind, mid-stride, and as the talk camera sees him over his shoulder
  // (talkCameraPose in src/story/talk-view.js, with the one he speaks to 2.4 m ahead): the nearest camera that shows him.
  {name: 'close-jacket-back', dress: 'jacket', from: [-1.8, .6, 1.5], to: [0, 0, 1.05]},
  {name: 'close-jacket-stride', dress: 'jacket', stride: .62, from: [1.2, -2.2, 1.3], to: [0, 0, 1]},
  {name: 'close-jacket-talk', dress: 'jacket', from: [-1.65, .85, 1.9], to: [2.4, 0, 1.47]},
  {name: 'close-tag', dress: 'tag', from: [2, .35, 1.4], to: [0, 0, 1.05]},
  ...['fireworks', 'rockets', 'glasshouse', 'mall-road', 'panels'].map(kind =>
    ({name: 'close-crate-' + kind, dress: 'own', cargo: [kind], from: [1.75, 1.05, 1.75], to: [.47, 0, .95]})),
  {name: 'close-crates-two', dress: 'apron', cargo: ['fireworks', 'rockets'], from: [1.75, 1.05, 1.9], to: [.47, 0, 1.1]},
  {name: 'close-crate-behind', dress: 'apron', cargo: ['glasshouse'], stride: .62, from: [-2.4, .7, 2.2], to: [.4, 0, 1]},
];

async function lookClose(context, put) {
  const pictures = [];
  for (const picture of CLOSE_PICTURES) {
    await context.evaluate(source((record, picture) => {
      const app = window.__qaApp, job = app.duel.state.arena.worldJob;
      record.kept.cargo = picture.cargo ?? [];
      job.open.world.open.wallTown = record;
      job.open.parts.people = {...job.open.parts.people, cast: [], active: null,
        townVisit: {notice: {dress: picture.dress}, ...(picture.dress === 'tag' ? {tag: {hung: true}, admitted: true} : {})}};
    }, newTownRecord(), picture));
    await context.evaluate(put(104, -16, 0, 300, 2.4));
    await context.evaluate(source(picture => {
      const app = window.__qaApp, state = app.duel.state, f = state.fighter, job = state.arena.worldJob;
      // A walk is held through the picture: a drawn frame with no key down stands him still.
      if (picture.stride) { app.keys.KeyW = true; app.advance(picture.stride); }
      else app.advance(.3);
      const worn = job.open.parts.people.townVisit.notice.worn;
      if (worn !== picture.dress) throw Error(`He wears ${worn}, not ${picture.dress}, for ${picture.name}`);
      if (JSON.stringify(job.open.world.open.wallTown.kept.cargo) !== JSON.stringify(picture.cargo ?? []))
        throw Error('The load changed before ' + picture.name);
      const ahead = [Math.sin(f.yaw), Math.cos(f.yaw)], hand = [Math.cos(f.yaw), -Math.sin(f.yaw)];
      const at = ([a, r, up]) => [f.x + ahead[0] * a + hand[0] * r, (f.groundY ?? f.y) + up, f.z + ahead[1] * a + hand[1] * r];
      app.inspectionCamera = {position: at(picture.from), target: at(picture.to)};
    }, picture));
    await new Promise(resolve => setTimeout(resolve, 600));
    // What he wears is cut from his drawn figure and follows it; the stand-in shape would not prove that.
    const following = await context.evaluate(source(() =>
      window.__render.scene.getObjectByName('Ratchet/kept carry')?.userData.following ?? null));
    if (['apron', 'armband', 'jacket', 'tag'].includes(picture.dress) && following === null)
      throw Error(`The ${picture.dress} does not follow his drawn figure in ${picture.name}`);
    pictures.push({name: picture.name, file: await context.screenshot(picture.name), following});
    await context.evaluate(source(() => { window.__qaApp.keys.KeyW = false; }));
  }
  return pictures;
}

export const PICTURES = [
  {name: 'rim', from: [-48, 12, -83], to: [70, -5, -2]},
  {name: 'bonnet-street', from: [32, -4.76, -16], to: [160, -4.7, -16]},
  {name: 'stores-gate', from: [84, -4.76, 5], to: [76, -4.6, 45]},
  {name: 'ledge', from: [105, -2, 41], to: [138, 3.2, 71]},
  {name: 'rows-dusk', part: 'dusk', from: [24, -6.1, -40], to: [36, -6.1, -40]},
  {name: 'looking-twice', noticing: 'ratchet-back-guard', relative: true, from: [26, 1.6, -8], to: [26, 1.5, -16]},
  {name: 'lamps-street', lamps: 3, from: [89, -4.76, -16], to: [103, -1.5, -10]},
  {name: 'flat-tyre-sale', sale: true, from: [160, -4.76, -18], to: [164, -4.7, -18]},
  {name: 'lamps-rim', lamps: 3, from: [70, 9, -83], to: [103, -1.5, -10]},
];

export async function run(context) {
  const screenshot = context.screenshot;
  context = {...context, screenshot: async name => { await peopleDrawn(context); return screenshot(name); }};
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,home-ground,under-the-wall,warlord-cards&harness=look-wall-town');
  await context.waitFor(roam('prepare'), 'memory player', 90000);
  await context.waitFor(roam('control', 'wasteland-visit'), 'yard button', 90000);
  await context.evaluate(roam('control', 'wasteland-visit', true));
  await context.waitFor('window.__qaApp.isYardHomeActive()', 'yard', 90000);
  await context.evaluate(source(() => {
    if (!window.name.startsWith('__duel_qa_tab_v2:') || !Object.getOwnPropertyDescriptor(window, 'localStorage')?.value)
      throw Error('Memory-only saves required');
    const app = window.__qaApp, select = document.querySelector('#graphics-quality');
    select.value = 'performance'; select.dispatchEvent(new Event('change', {bubbles: true}));
    app.audio.setMuted(true);
    if (!app.startOpenRoam()) throw Error('Could not start open roam');
    app.stop();
    const state = app.duel.state, town = state.arena.worldJob.wallTown;
    if (!town || town.rooms.length !== 15) throw Error('The production town was not installed');
    const p = app.duel.course.nearest(town.origin.x + 30, town.origin.z - 16);
    Object.assign(state, {status: 'racing', countdown: 0, paused: false, s: p.s, prevS: p.s, lateral: p.lateral, prevLateral: p.lateral, speedMph: 0});
    if (state.fighter) Object.assign(state.fighter, {x: town.origin.x + 30, z: town.origin.z - 16, y: town.floor, groundY: town.floor});
    state.arena.worldJob.open.parts.sites = {...state.arena.worldJob.open.parts.sites, marketSites: true, partOfDay: 'day'};
    // Every save in this tab is the harness's in-memory player.
    const style = document.createElement('style');
    style.textContent = 'body *{visibility:hidden!important} #view3d canvas{visibility:visible!important} canvas.world-hud-minimap,.world-hud-minimap canvas{visibility:hidden!important} .rear-view-frame{display:none!important}';
    document.head.appendChild(style);
    const frame = () => { if (app.running) return; app.onFrame(state, 0); setTimeout(frame, 200); }; frame();
  }));
  await context.waitFor("window.__qaApp.visualReady && !!window.__render.scene.getObjectByName('Ratchet')", 'installed town drawing', 120000);
  const report = {card: 'WALL-BELL-PEN', memoryOnly: true, quality: 'performance', pictures: []};
  for (const picture of PICTURES) {
    const camera = await context.evaluate(source((picture, townIds, record) => {
      const app = window.__qaApp, town = app.duel.state.arena.worldJob.wallTown;
      const state = app.duel.state, job = state.arena.worldJob;
      job.open.world.open.wallTown = {...record, visits: 1, lamps: picture.lamps ?? 1};
      job.open.world.open.wallTown.trade.basket = {eggs: 12, scrap: 4};
      // WALL-ROOM-CAMERA owns the generic room camera crash in this base commit.
      // This look uses its authored inspection camera; trade and town rules remain production code.
      job.serviceSheds = !picture.sale;
      job.open.daySeconds = picture.part === 'dusk' ? 1000 : 300;
      job.open.parts.people = {...job.open.parts.people, cast: [], active: null,
        townVisit: {tag: {hung: true}, admitted: true}};
      if (state.fighter) Object.assign(state.fighter, {x: town.origin.x + picture.from[0] - (picture.name === 'rows-dusk' ? 3 : 0), z: town.origin.z + picture.from[2],
        y: town.floor, groundY: town.floor});
      app.advance(.05);
      if (picture.sale) {
        // Since WALK-SOLIDS-RATCHET, the Flat Tyre's shop point lies in a table (Ma Clutch has stood beside it since
        // WALL-PEOPLE-POSTS), and a walker put inside a solid is set back where he last stood clear. Stand at the first
        // clear place within her three metres of speech, as a player does.
        const shop = {x: town.origin.x + 164, z: town.origin.z - 18}, f = state.fighter, spots = [[0, 0]];
        for (const r of [1.2, 1.8, 2.4]) for (let k = 0; k < 12; k++) spots.push([Math.cos(k * Math.PI / 6) * r, Math.sin(k * Math.PI / 6) * r]);
        const clear = spots.find(([dx, dz]) => {
          Object.assign(f, {x: shop.x + dx, z: shop.z + dz, y: town.floor, groundY: town.floor});
          app.advance(.05);
          return Math.hypot(f.x - shop.x, f.z - shop.z) <= 2.9;
        });
        if (!clear) throw Error('No clear place to stand within speech of Flat Tyre');
      }
      if (picture.sale) {
        const style = document.createElement('style'); style.textContent = '.story-talk,.story-talk *{visibility:visible!important}'; document.head.appendChild(style);
        app.keys.KeyF = true; app.advance(.05); app.keys.KeyF = false;
      }
      if (picture.noticing) {
        app.advance(2.1);
        const notice = job.open.parts.people.townVisit.notice.people[picture.noticing];
        if (notice?.step !== 1) throw Error('The person did not actually look twice: ' + JSON.stringify(notice));
      }
      const point = p => [town.origin.x + p[0], picture.relative ? town.floor + p[1] : picture.name === 'rows-dusk' ? town.floor + 1.2 : p[1], town.origin.z + p[2]];
      app.inspectionCamera = {position: point(picture.from), target: point(picture.to)};
      const people = job.open.parts.people.cast.filter(row => townIds.includes(row.id));
      if (!people.length) throw Error('Ratchet has no live people');
      if (people.length > 12) throw Error('Ratchet exceeds its people budget');
      return {...app.inspectionCamera, part: job.open.partOfDay, people: people.map(row => row.id)};
    }, picture, WALL_TOWN_PEOPLE.map(row => row.id), newTownRecord()));
    if (picture.sale) {
      await context.waitFor(source(() => {
        const app = window.__qaApp; app.advance(.05);
        const talk = document.querySelector('.story-talk:not([hidden])');
        const more = talk?.querySelector('[data-amount-id="sell/eggs"] [data-amount-control="more"]');
        if (more?.getAttribute('aria-disabled') === 'false' && talk.dataset.phase === 'amounts') return true;
        talk?.querySelector('.story-talk-controls button')?.click(); return false;
      }), 'Flat Tyre egg sale option', 15000);
      await context.evaluate(source(() => {
        const app = window.__qaApp, job = app.duel.state.arena.worldJob;
        const more = document.querySelector('.story-talk:not([hidden]) [data-amount-id="sell/eggs"] [data-amount-control="more"]');
        more.click();
        app.advance(.05);
        app.duel.talkInput({type: 'adjustAmount', id: 'sell/eggs', by: 1}, job.job.stepState.screen);
        app.advance(.05);
        app.duel.talkInput({type: 'confirmAmount', id: 'sell/eggs'}, job.job.stepState.screen);
        app.advance(.05);
        const t = job.open.world.open.wallTown.trade;
        if (t.eggSales !== 2 || t.basket.eggs !== 10 || t.basket.scrap !== 10)
          throw Error('The production sale did not conserve eggs and scrap: ' + JSON.stringify(t));
        const page = job.job.stepState.screen;
        if (page?.phase !== 'amounts') throw Error('Selling the eggs closed the conversation');
        app.duel.talkInput({type: 'select', index: page.options.findIndex(row => row.words === 'Leave.')}, page);
        app.advance(.1);
      }));
    }
    await new Promise(resolve => setTimeout(resolve, 2500));
    const file = await context.screenshot(picture.name);
    report.pictures.push({name: picture.name, file, camera});
  }
  // Use the production room camera, with no inspection camera masking a lookup failure.
  for (const id of ['flat-tyre', 'wash-house']) {
    const row = await context.evaluate(source(id => {
      const app = window.__qaApp, state = app.duel.state, job = state.arena.worldJob;
      const row = job.wallTown.rooms.find(row => row.id === 'ratchet/' + id);
      app.inspectionCamera = null;
      state.onFoot = true;
      Object.assign(state.fighter, {x: row.origin.x + row.at[0], z: row.origin.z + row.at[1],
        y: row.floor, groundY: row.floor});
      app.advance(.05);
      if (job.open.parts.buildings.inside !== row.id) throw Error('Room entry failed: ' + row.id);
      return row;
    }, id));
    const expected = roomCamera(row, row.floor);
    await context.waitFor(source(pose => {
      const camera = window.__render.camera;
      return camera.fov === 52 && ['x', 'y', 'z'].every(axis => Math.abs(camera.position[axis] - pose.position[axis]) < .001);
    }, expected), id + ' room camera', 10000);
    const name = id + '-room';
    report.pictures.push({name, file: await context.screenshot(name), camera: expected});
  }
  report.pictures.push(...await lookKept(context));
  // WALL-ASKS-LOOK: Sump in his chair is taken from the talk camera's place (talkCameraPose in src/story/talk-view.js),
  // the camera a player has in the pen; the pen's chained gate and its wire are taken from behind his chair.
  for (const [name, inPen] of [['gate-chained', false], ['sump-in-the-pen', true], ['pen-gate', true]]) {
    const camera = await context.evaluate(source((record, inPen, name) => {
      const app = window.__qaApp, state = app.duel.state, job = state.arena.worldJob;
      const town = job.wallTown;
      const at = (x, y, z) => [town.origin.x + x, town.floor + y, town.origin.z + z];
      record.lamps = 3;
      record.bell.prisoner = 'tinker';
      // A player in the pen always has the pen's record, which the catch writes (wall-town-bell-rule.js).
      if (inPen) record.bell.pen = {stage: 'opening', ransomOnly: false, friends: [], remaining: 300, pumpkin: false};
      job.open.world.open.wallTown = record;
      job.open.parts.people = {...job.open.parts.people, cast: [], active: null,
        townVisit: {notice: {inside: true, bell: {remaining: 300, inPen}}}};
      const [x, y, z] = inPen ? at(1, 0, -24) : at(-39, 0, 29);
      Object.assign(state.fighter, {x, y, z, groundY: y});
      app.advance(.05);
      // Frame each picture from the thing it shows: the gate and the pen stand on the land, not on the town's floor.
      const shown = window.__render.scene.getObjectByName(inPen ? 'Ratchet/Sump-chair' : 'Ratchet/gate-chain');
      const p = shown.getWorldPosition(new shown.position.constructor());
      // His head as he sits, and the talk camera's pose from the player's feet to it.
      const head = {x: p.x, y: p.y + 1.22, z: p.z}, f = state.fighter;
      const dx = head.x - f.x, dz = head.z - f.z, distance = Math.hypot(dx, dz), ux = dx / distance, uz = dz / distance;
      const reach = Math.min(distance + 1.65, 5.65);
      app.inspectionCamera = name === 'sump-in-the-pen' ?
        {position: [head.x - ux * reach + uz * .85, head.y + .25, head.z - uz * reach - ux * .85], target: [head.x, head.y - .18, head.z]} :
        name === 'pen-gate' ? {position: [p.x + 2.2, p.y + 2.6, p.z - 2.4], target: [p.x - .8, p.y + 1.1, p.z + 4]} :
        {position: [p.x + 8, p.y + 1.4, p.z + 2.5], target: [p.x, p.y - .2, p.z]};
      if (inPen && !job.open.parts.people.cast.some(row => row.id === 'sump' && row.task === 'sit'))
        throw Error('Sump is missing from his chair');
      return app.inspectionCamera;
    }, newTownRecord(), inPen, name));
    // The drawing learns of the bell on the next drawn frame, so wait for it there.
    await context.waitFor(source(inPen =>
      !!window.__render.scene.getObjectByName(inPen ? 'Ratchet/Sump-chair' : 'Ratchet/gate-chain')?.visible, inPen),
      'the bell fixture in the drawing', 15000);
    report.pictures.push({name, file: await context.screenshot(name), camera});
    // A person drawn with a turn that is not a number is not drawn at all: that left the pen's chair empty.
    if (inPen) await context.evaluate(source(() => {
      const scene = window.__render.scene, chair = scene.getObjectByName('Ratchet/Sump-chair');
      const p = chair.getWorldPosition(new chair.position.constructor()), drawn = [];
      scene.traverse(node => { if (node.name === 'Wasteland story people') drawn.push(...node.children.filter(child => child.visible)); });
      const lost = drawn.filter(child => !Number.isFinite(child.rotation.y) || !child.matrixWorld.elements.every(Number.isFinite));
      if (lost.length) throw Error('People drawn with no heading: ' + lost.map(child => child.name).join(', '));
      const sump = drawn.find(child => child.name === 'story-person-sump' &&
        Math.hypot(child.position.x - p.x, child.position.z - p.z) < .3);
      if (!sump) throw Error('Sump is not drawn in his chair');
    }));
  }
  await writeFile(join(context.outputDir, 'look-wall-town.json'), JSON.stringify(report, null, 2) + '\n');
}
