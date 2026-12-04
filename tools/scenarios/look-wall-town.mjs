// One memory-only outing, district views of the actual installed town. No art stand.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pageSource as roam} from './open-roam.mjs';
const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;

export const PICTURES = [
  {name: 'rim', from: [-48, 12, -83], to: [70, -5, -2]},
  {name: 'bonnet-street', from: [32, -4.76, -16], to: [160, -4.7, -16]},
  {name: 'stores-gate', from: [84, -4.76, 5], to: [76, -4.6, 45]},
  {name: 'gate-yard', from: [11, -4.9, 8], to: [-18, -4, 33]},
  {name: 'rows', from: [30, -3.8, -54], to: [65, -3.8, -30]},
  {name: 'works', from: [174, -1.8, -29], to: [137, -3.2, -59]},
  {name: 'quarry', from: [88, -4.5, -70], to: [94, -1, -79]},
  {name: 'ledge', from: [117, 5, 61], to: [139, 5, 71]},
];

// Eye-height walk through the Gate Yard and into Bonnet Street. The gate and door
// elevations come from the same surveyed spots as the people who stand there.
const WAY_IN = [
  {name: 'chain', from: [-51, 2.55, 30], to: [-36, .65, 29], level: 'guard-gate'},
  {name: 'gate-to-market', from: [-39, 1.65, 29], to: [23, 1.4, -16], level: 'guard-gate'},
  {name: 'back-door', from: [7, 1.65, -12], to: [24, 2.3, -16], level: 'guard-back-door'},
  {name: 'market-street', from: [30, 1.65, -16], to: [98, 1, -12], level: 'floor'},
];

export async function run(context) {
  const wayIn = process.env.WALL_TOWN_WAY_IN === '1';
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,home-ground,under-the-wall,warlord-cards&harness=look-wall-town');
  await context.waitFor(roam('prepare'), 'memory player', 90000);
  await context.waitFor(roam('control', 'wasteland-visit'), 'yard button', 90000);
  await context.evaluate(roam('control', 'wasteland-visit', true));
  await context.waitFor('window.__qaApp.isYardHomeActive()', 'yard', 90000);
  await context.evaluate(source(wayIn => {
    if (!window.name.startsWith('__duel_qa_tab_v2:') || !Object.getOwnPropertyDescriptor(window, 'localStorage')?.value)
      throw Error('Memory-only saves required');
    const app = window.__qaApp, select = document.querySelector('#graphics-quality');
    select.value = 'performance'; select.dispatchEvent(new Event('change', {bubbles: true}));
    app.audio.setMuted(true);
    if (!app.startOpenRoam()) throw Error('Could not start open roam');
    app.stop();
    const state = app.duel.state, town = state.arena.worldJob.wallTown;
    if (!town || town.rooms.length !== 15) throw Error('The production town was not installed');
    const p = app.duel.course.nearest(town.origin.x + (wayIn ? -66 : 30), town.origin.z + (wayIn ? 29 : -16));
    Object.assign(state, {status: 'racing', countdown: 0, paused: false, s: p.s, prevS: p.s, lateral: p.lateral, prevLateral: p.lateral, speedMph: 0});
    if (state.fighter) Object.assign(state.fighter, {x: town.origin.x + 30, z: town.origin.z - 16, y: town.floor, groundY: town.floor});
    state.arena.worldJob.open.parts.sites = {...state.arena.worldJob.open.parts.sites, marketSites: true, partOfDay: 'day'};
    const style = document.createElement('style');
    style.textContent = 'body *{visibility:hidden!important} #view3d canvas{visibility:visible!important} canvas.world-hud-minimap,.world-hud-minimap canvas{visibility:hidden!important} .rear-view-frame{display:none!important}';
    document.head.appendChild(style); window.dispatchEvent(new Event('resize'));
    const frame = () => { if (app.running) return; app.onFrame(state, 1 / 60); requestAnimationFrame(frame); }; frame();
  }, wayIn));
  await context.waitFor("window.__qaApp.visualReady && !!window.__render.scene.getObjectByName('Ratchet')", 'installed town drawing', 120000);
  await context.evaluate(source(wayIn => {
    const {scene} = window.__render, town = window.__qaApp.duel.state.arena.worldJob.wallTown;
    const car = scene.children.find(n => n.visible && n.userData.wheels && n.userData.size);
    if (!car) throw Error('A loaded player car is required for the eight-car look');
    // Parked copies of the loaded car are drawing fixtures only, never race actors.
    const saved = []; car.traverse(n => {saved.push([n, n.userData]); n.userData = {};});
    try {
      for (let i = 0; i < (wayIn ? 0 : 7); i++) {
        const copy = car.clone(true); copy.name = 'Ratchet QA car ' + i;
        copy.position.set(town.origin.x + 45 + i * 5, town.floor + .05, town.origin.z - 19);
        copy.rotation.set(0, Math.PI / 2, 0); copy.visible = true; scene.add(copy);
      }
    } finally {for (const [n, data] of saved) n.userData = data;}
    window.__wallTownCars = wayIn ? 0 : 7;
    // Same night light ratios as tools/open-look-stand.js. The slice has no
    // story-night controller yet, so dim only this drawing and restore after it.
    const before = scene.onBeforeRender, after = scene.onAfterRender;
    let savedLight = null;
    scene.onBeforeRender = function (...args) {
      before.apply(this, args);
      if (!window.__wallTownNight || savedLight) return;
      const lights = scene.children.filter(n => n.isHemisphereLight || n.isDirectionalLight);
      const skies = scene.children.filter(n => n.material?.uniforms?.horizon && n.material.uniforms.top);
      const colours = skies.flatMap(n => ['top', 'horizon', 'cloudTint'].map(k => n.material.uniforms[k]?.value).filter(v => v?.isColor || v?.isVector3));
      savedLight = {lights: lights.map(n => [n, n.intensity]), environment: scene.environmentIntensity,
        fog: scene.fog?.color.clone(), colours: colours.map(c => [c, c.clone()])};
      for (const n of lights) n.intensity *= n.isHemisphereLight ? .22 : .09;
      scene.environmentIntensity *= .14; scene.fog?.color.multiplyScalar(.07);
      for (const c of colours) c.multiplyScalar(.06);
    };
    scene.onAfterRender = function (...args) {
      if (savedLight) {
        for (const [n, value] of savedLight.lights) n.intensity = value;
        scene.environmentIntensity = savedLight.environment;
        if (savedLight.fog) scene.fog.color.copy(savedLight.fog);
        for (const [c, value] of savedLight.colours) c.copy(value);
        savedLight = null;
      }
      after.apply(this, args);
    };
  }, wayIn));
  const report = {card: wayIn ? 'WALL-WAY-IN-LOOK' : 'WALL-TOWN-LOOK-3', memoryOnly: true, cars: wayIn ? 1 : 8, pictures: []};
  for (const quality of (wayIn ? ['performance'] : ['performance', 'high'])) {
    await context.evaluate(source(quality => {
      const select = document.querySelector('#graphics-quality');
      select.value = quality; select.dispatchEvent(new Event('change', {bubbles: true}));
    }, quality));
    await context.waitFor('window.__qaApp.visualReady', 'quality ready', 120000);
    for (const light of (wayIn ? ['day', 'dusk'] : process.env.WALL_TOWN_BASELINE ? ['day'] : ['day', 'dusk', 'night'])) {
      await context.evaluate(source(light => {
        const job = window.__qaApp.duel.state.arena.worldJob;
        job.job.steps[job.job.stepIndex].brand = true;
        job.job.stepState.dusk = light === 'day' ? 0 : 1;
        window.__wallTownNight = light === 'night';
        job.open.parts.sites.partOfDay = light === 'night' ? 'dark' : light;
      }, light));
      await context.waitFor(source(light => {
        const host = document.querySelector('#view3d');
        return window.__qaApp.visualReady && host.dataset.evening === (light === 'day' ? '0' : '1.00');
      }, light), 'settled lighting', 120000);
      await new Promise(resolve => setTimeout(resolve, 3000));
      for (const picture of (wayIn ? WAY_IN : PICTURES)) {
        const camera = await context.evaluate(source((picture, light) => {
          const app = window.__qaApp, town = app.duel.state.arena.worldJob.wallTown;
          const base = picture.level === 'floor' ? town.floor : town.spots[picture.level]?.y ?? town.floor + 6.36;
          const point = p => [town.origin.x + p[0], base + p[1], town.origin.z + p[2]];
          if (picture.level) {
            const state = app.duel.state, job = state.arena.worldJob;
            state.onFoot = true;
            job.open.daySeconds = light === 'day' ? 300 : 1000;
            Object.assign(state.fighter, {x: town.origin.x + picture.from[0] - 3, z: town.origin.z + picture.from[2],
              y: base, groundY: base});
            app.advance(.05);
            job.job.steps[job.job.stepIndex].brand = true;
            job.job.stepState.dusk = light === 'day' ? 0 : 1;
          }
          app.inspectionCamera = {position: point(picture.from), target: point(picture.to)};
          return app.inspectionCamera;
        }, picture, light));
        await new Promise(resolve => setTimeout(resolve, 900));
        const cost = await context.evaluate(source(() => {
          const api = window.__render, r = api.renderer, town = api.scene.getObjectByName('Ratchet');
          const shadow = r.shadowMap.enabled;
          const draw = () => { r.info.reset(); r.render(api.scene, api.camera); return {draws: r.info.render.calls, triangles: r.info.render.triangles}; };
          try {
            r.shadowMap.enabled = false;
            const total = draw(); town.visible = false; const without = draw(); town.visible = true;
            return {total, town: {draws: total.draws - without.draws, triangles: total.triangles - without.triangles},
              cars: window.__wallTownCars + 1, quality: document.querySelector('#graphics-quality').value};
          } finally {town.visible = true; r.shadowMap.enabled = shadow;}
        }));
        const name = `${quality}-${light}-${picture.name}`;
        const file = await context.screenshot(name);
        report.pictures.push({name, file, camera, cost});
      }
    }
  }
  await writeFile(join(context.outputDir, 'look-wall-town.json'), JSON.stringify(report, null, 2) + '\n');
}
