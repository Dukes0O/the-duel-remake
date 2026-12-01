// WALL-TOWN-PEOPLE: one memory-only outing, Ratchet's people by day and at dusk. Split from look-wall-town at the merge.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pageSource as roam} from './open-roam.mjs';
import {WALL_TOWN_PEOPLE} from '../../src/world/open/content/wall-town-people.js';
const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;

export const PICTURES = [
  {name: 'rim', from: [-48, 12, -83], to: [70, -5, -2]},
  {name: 'bonnet-street', from: [32, -4.76, -16], to: [160, -4.7, -16]},
  {name: 'stores-gate', from: [84, -4.76, 5], to: [76, -4.6, 45]},
  {name: 'ledge', from: [105, -2, 41], to: [138, 3.2, 71]},
  {name: 'rows-dusk', part: 'dusk', from: [24, -6.1, -40], to: [36, -6.1, -40]},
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
    state.arena.worldJob.definition.open.wallTownCargo = {eggs: 12};
    const style = document.createElement('style');
    style.textContent = 'body *{visibility:hidden!important} #view3d canvas{visibility:visible!important} canvas.world-hud-minimap,.world-hud-minimap canvas{visibility:hidden!important} .rear-view-frame{display:none!important}';
    document.head.appendChild(style);
    const frame = () => { if (app.running) return; app.onFrame(state, 0); requestAnimationFrame(frame); }; frame();
  }));
  await context.waitFor("window.__qaApp.visualReady && !!window.__render.scene.getObjectByName('Ratchet')", 'installed town drawing', 120000);
  const report = {card: 'WALL-TOWN-PEOPLE', memoryOnly: true, quality: 'performance', pictures: []};
  for (const picture of PICTURES) {
    const camera = await context.evaluate(source((picture, townIds) => {
      const app = window.__qaApp, town = app.duel.state.arena.worldJob.wallTown;
      const state = app.duel.state, job = state.arena.worldJob;
      job.open.daySeconds = picture.part === 'dusk' ? 1000 : 300;
      job.open.parts.people = {...job.open.parts.people, cast: [], active: null,
        townVisit: {tag: {hung: true}, admitted: true}};
      if (state.fighter) Object.assign(state.fighter, {x: town.origin.x + picture.from[0] - (picture.name === 'rows-dusk' ? 3 : 0), z: town.origin.z + picture.from[2],
        y: town.floor, groundY: town.floor});
      app.advance(.05);
      const point = p => [town.origin.x + p[0], picture.name === 'rows-dusk' ? town.floor + 1.2 : p[1], town.origin.z + p[2]];
      app.inspectionCamera = {position: point(picture.from), target: point(picture.to)};
      const people = job.open.parts.people.cast.filter(row => townIds.includes(row.id));
      if (!people.length) throw Error('Ratchet has no live people');
      if (people.length > 12) throw Error('Ratchet exceeds its people budget');
      return {...app.inspectionCamera, part: job.open.partOfDay, people: people.map(row => row.id)};
    }, picture, WALL_TOWN_PEOPLE.map(row => row.id)));
    await new Promise(resolve => setTimeout(resolve, 2500));
    const file = await context.screenshot(picture.name);
    report.pictures.push({name: picture.name, file, camera});
  }
  await writeFile(join(context.outputDir, 'look-wall-town.json'), JSON.stringify(report, null, 2) + '\n');
}
