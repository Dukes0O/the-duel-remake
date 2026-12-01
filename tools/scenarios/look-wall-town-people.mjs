// WALL-TOWN-PEOPLE: one memory-only outing, Ratchet's people by day and at dusk. Split from look-wall-town at the merge.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pageSource as roam} from './open-roam.mjs';
import {WALL_TOWN_PEOPLE} from '../../src/world/open/content/wall-town-people.js';
import {newTownRecord} from '../../src/world/open/wall-town-notice-rule.js';
import {roomCamera} from '../../src/world/open/building-view.js';
const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;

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
  const report = {card: 'WALL-TOWN-TRADE', memoryOnly: true, quality: 'performance', pictures: []};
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
      if (picture.sale) Object.assign(state.fighter, {x: town.origin.x + 164, z: town.origin.z - 18});
      app.advance(.05);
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
        const option = [...(talk?.querySelectorAll('.story-options button') ?? [])].find(b => b.textContent.includes('Sell one eggs'));
        if (option && !option.disabled && talk.dataset.phase === 'options') return true;
        talk?.querySelector('.story-talk-controls button')?.click(); return false;
      }), 'Flat Tyre egg sale option', 15000);
      await context.evaluate(source(() => {
        [...document.querySelectorAll('.story-options button')].find(b => b.textContent.includes('Sell one eggs')).click();
        window.__qaApp.advance(.1);
        const t = window.__qaApp.duel.state.arena.worldJob.open.world.open.wallTown.trade;
        if (t.eggSales !== 1 || t.basket.eggs !== 11 || t.basket.scrap !== 7) throw Error('The production sale did not conserve eggs and scrap: ' + JSON.stringify(t));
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
  await writeFile(join(context.outputDir, 'look-wall-town.json'), JSON.stringify(report, null, 2) + '\n');
}
