// All fifteen production room cameras, memory-only saves, eight drawn cars.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pageSource as roam} from './open-roam.mjs';
const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;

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
    const style = document.createElement('style');
    style.textContent = 'body *{visibility:hidden!important} #view3d canvas{visibility:visible!important} canvas.world-hud-minimap,.world-hud-minimap canvas{visibility:hidden!important} .rear-view-frame{display:none!important}';
    document.head.appendChild(style); window.dispatchEvent(new Event('resize'));
    const frame = () => { if (app.running) return; app.onFrame(state, 1 / 60); requestAnimationFrame(frame); }; frame();
  }));
  await context.waitFor("window.__qaApp.visualReady && !!window.__render.scene.getObjectByName('Ratchet')", 'installed town drawing', 120000);
  await context.evaluate(source(() => {
    const {scene} = window.__render, town = window.__qaApp.duel.state.arena.worldJob.wallTown;
    const car = scene.children.find(n => n.visible && n.userData.wheels && n.userData.size);
    if (!car) throw Error('A loaded player car is required for the eight-car look');
    // Parked copies of the loaded car are drawing fixtures only, never race actors.
    const saved = []; car.traverse(n => {saved.push([n, n.userData]); n.userData = {};});
    try {
      for (let i = 0; i < 7; i++) {
        const copy = car.clone(true); copy.name = 'Ratchet QA car ' + i;
        copy.position.set(town.origin.x + 45 + i * 5, town.floor + .05, town.origin.z - 19);
        copy.rotation.set(0, Math.PI / 2, 0); copy.visible = true; scene.add(copy);
      }
    } finally {for (const [n, data] of saved) n.userData = data;}
    window.__wallTownCars = 7;
  }));
  const report = {card: 'WALL-ROOM-DRESS', memoryOnly: true, cars: 8, rooms: []};
  const rooms = await context.evaluate("window.__qaApp.duel.state.arena.worldJob.wallTown.rooms.map(row => row.id.slice(8))");
  for (const id of rooms) {
    await context.evaluate(source(id => {
      const app = window.__qaApp, state = app.duel.state, job = state.arena.worldJob;
      const town = job.wallTown, row = town.rooms.find(row => row.id === 'ratchet/' + id);
      const x = town.origin.x + row.at[0], z = town.origin.z + row.at[1];
      state.onFoot = true;
      Object.assign(state.fighter, app.duel.course.nearest(x, z), {x, z, y: row.floor, groundY: row.floor, yaw: Math.PI});
      app.duel.step(1 / 120);
      if (job.open.parts.buildings.inside !== row.id) throw Error('Room rule did not find ' + id);
    }, id));
    await new Promise(resolve => setTimeout(resolve, 1200));
    const result = await context.evaluate(source(id => {
      const app = window.__qaApp, job = app.duel.state.arena.worldJob, api = window.__render;
      const town = api.scene.getObjectByName('Ratchet'), row = job.wallTown.rooms.find(row => row.id === 'ratchet/' + id);
      const r = api.renderer, shadow = r.shadowMap.enabled;
      const draw = () => {r.info.reset(); r.render(api.scene, api.camera); return {draws: r.info.render.calls, triangles: r.info.render.triangles};};
      const cost = () => {
        town.visible = true; const total = draw(); town.visible = false; const without = draw(); town.visible = true;
        return {total, town: {draws: total.draws - without.draws, triangles: total.triangles - without.triangles}};
      };
      try {
        r.shadowMap.enabled = false;
        town.userData.updateRoom(null); const before = cost();
        town.userData.updateRoom(row.id, row.floor); const after = cost();
        if (Math.abs(after.town.draws - before.town.draws) > 3) throw Error('Cutaway added draws');
        if (after.town.triangles >= before.town.triangles) throw Error('No room shell was hidden');
        if (Math.abs(api.camera.position.z - (job.wallTown.origin.z + row.at[1] + row.size[1] / 2 + 2.6)) > .01)
          throw Error('Not the production room camera');
        return {id, before, after, camera: api.camera.position.toArray()};
      } finally {town.visible = true; r.shadowMap.enabled = shadow;}
    }, id));
    result.file = await context.screenshot(id);
    report.rooms.push(result);
  }
  // Check the production height hook upstairs without taking another shot.
  await context.evaluate(source(() => {
    const app = window.__qaApp, state = app.duel.state, town = state.arena.worldJob.wallTown;
    const room = town.rooms.find(row => row.id === 'ratchet/flat-tyre');
    const x = town.origin.x + room.at[0], z = town.origin.z + room.at[1];
    Object.assign(state.fighter, app.duel.course.nearest(x, z), {x, z, y: room.floor + room.loft, groundY: room.floor + room.loft});
    app.duel.step(1 / 120);
  }));
  await new Promise(resolve => setTimeout(resolve, 900));
  await context.evaluate(source(() => {
    const town = window.__render.scene.getObjectByName('Ratchet');
    const set = town.userData.cutawaySets.get('ratchet/flat-tyre');
    const loft = set.parts.find(p => p.side === 'ceiling' && p.height === set.row.floor + set.row.loft);
    const geometry = town.getObjectByName('Ratchet/' + loft.kind).geometry;
    if (!geometry.index.array.subarray(0, geometry.drawRange.count).includes(loft.start)) throw Error('Loft floor hidden upstairs');
  }));
  report.loftFloorVisible = true;
  report.loftFile = await context.screenshot('flat-tyre-loft');
  await writeFile(join(context.outputDir, 'draw-counts.json'), JSON.stringify(report, null, 2) + '\n');
}
