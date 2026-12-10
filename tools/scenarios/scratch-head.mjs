// Scratch, not committed (NIGHT-5-COLD-ENDING look): every Night 5 ending reached fast through the game's own steps,
// with pictures drawn only where they are taken. Memory-only saves.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {applyChoice, createLedger} from '../../src/story/ledger.js';
import {pageSource as story} from './story-night-2.mjs';

const mark = id => ({type: 'mark', id});
const word = (person, set) => ({type: 'word', person, set});
const CASES = {
  four: {effects: [mark('dot-pies'), mark('school-fire-long-cold'), mark('rule-fire-for-anyone'),
    mark('paid-ash-toll'), word('walkers', 'Sworn'), word('deck-folk', 'Sworn')],
  choose: {gate: "I'll carry it", 'one-short': 'Ask Dot', 'parley-offer': 'Hear Old Smoke out.', 'tower-view': "There's room for you"}},
  two: {effects: [mark('school-fire-one-night'), mark('rule-fire-for-work'), mark('ships-watch'),
    mark('ash-raid-lamp/4/pump'), mark('ash-raid-lamp/4/forge-yard'), mark('ash-raid-lamp/4/night-1-gate-lamp'),
    word('walkers', 'Friendly'), word('deck-folk', 'Sworn')],
  choose: {gate: 'Take this ember', bo: 'No ember for Bo.', 'one-short': 'Ask the ships', 'parley-offer': 'Hear Old Smoke out.',
    'last-stand': 'Stand on the East Road.',
    'his-fire': 'Leave it lit'}, stop: true},
  none: {effects: [], choose: {gate: 'Take this ember', 'last-stand': 'Stand in Tin Town.', 'parley-offer': 'Hear Old Smoke out.'}},
  kiln: {effects: [], choose: {gate: 'Take this ember', 'last-stand': 'Stand in Tin Town.', 'parley-offer': 'Hear Old Smoke out.',
    'his-fire': "Bank it into Tin Town's kiln."}, stop: true},
  three: {effects: [], embers: 5, choose: {gate: 'Take this ember', 'last-stand': 'Stand in Tin Town.',
    'parley-offer': 'Hear Old Smoke out.', 'his-fire': 'Leave it lit'}, stop: true, lostHearth: true},
  alone: {effects: [mark('paid-ash-toll'), mark('paid-over-wall')], choose: {gate: 'Go home', 'last-bill': 'Refuse the bill.',
    'last-stand': 'Stand in Tin Town.'}},
};
const t0 = Date.now(), say = (...words) => console.error('[n5 ' + ((Date.now() - t0) / 1000).toFixed(0) + 's]', ...words);
const js = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';

const prepare = ledger => {
  if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only storage is required.');
  const app = window.__qaApp;
  document.querySelector('.qa-temporary-saves')?.setAttribute('hidden', '');
  if (app.duel.state.status !== 'menu') app.returnToMenu();
  if (!app.addPlayer('Night 5 look ' + app.players.players.length).ok) throw Error('No temporary player.');
  app.profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true},
    story: {version: 1, ledger: {version: 1, ...ledger}}};
  if (!app._saveProfile() || !app.visitWasteland()) throw Error('The temporary player did not enter the yard.');
};

// Runs the night on without drawing until one of `until` is the step (or the result), answering talks from `choose`.
const fast = (until, choose, stopFurnace, lostHearth) => {
  const app = window.__qaApp, {duel} = app, {state, course} = duel;
  const world = state.arena.worldJob;
  const cur = () => world.job.steps[world.job.stepIndex];
  const seen = [];
  const place = (x, z) => {
    const {s, lateral} = course.nearest(x, z, state.s);
    const ground = course.groundAt(s, lateral);
    Object.assign(state, {s, prevS: s, lateral, prevLateral: lateral, groundHeight: ground.y, prevGroundHeight: ground.y,
      speedMph: 0, airHeight: 0, verticalSpeed: 0});
  };
  app.stop();
  const began = performance.now();
  try {
    for (let i = 0; i < 9000; i++) {
      if (performance.now() - began > 40000) return {at: 'more', seen};
      if (state.status === 'arena_result') return {at: 'result', seen};
      const step = cur();
      if (!step) return {at: 'nothing', seen};
      if (seen.at(-1) !== step.id) seen.push(step.id);
      if (until.includes(step.id)) return {at: step.id, seen};
      if (step.kind === 'talk') {
        const screen = world.job.stepState.screen;
        if (screen?.phase === 'options') {
          const want = choose[step.id];
          const index = screen.options.findIndex(option => want ? option.words.includes(want) : option.kind === 'say' && !option.disabled);
          if (index < 0) throw Error('No choice "' + want + '" at ' + step.id + ': ' + screen.options.map(o => o.words).join(' / '));
          world.talkAction = {type: 'select', index};
        } else if (screen) world.talkAction = {type: 'advance'};
      } else if (step.place?.position && state.onFoot) {
        const {x, y, z} = step.place.position;
        const {s, lateral} = course.nearest(x, z);
        Object.assign(state.fighter, {x, y, z, s, lateral, groundY: y, speed: 0, verticalSpeed: 0, airHeight: 0});
      } else if (step.id === 'bridge-road' && !state.onFoot && step.path) {
        for (const marker of step.path) { place(marker.position.x, marker.position.z); app.advance(1 / 60, 1 / 120); }
      } else if (step.id === 'last-road' && !world.job.stepState.roadDone) {
        app.advance(.1, 1 / 60);
        const bess = world.actors.find(actor => actor.id === 'big-bess'), points = step.path.map(row => row.position);
        if (stopFurnace) {
          let metres = step.furnaceActor.battle.comesOutAtMetres + 2, index = 1;
          for (; index < points.length; index++) {
            const from = points[index - 1], to = points[index], d = Math.hypot(to.x - from.x, to.z - from.z);
            if (metres <= d) { Object.assign(bess.position, {x: from.x + (to.x - from.x) * metres / d, z: from.z + (to.z - from.z) * metres / d}); break; }
            metres -= d;
          }
          bess.pathIndex = index;
          app.advance(.1, 1 / 60);
          const actor = world.actors.find(row => row.furnace);
          const furnace = actor.furnace;
          for (let k = 0; k < furnace.battle.doorsToStop; k++) {
            const prior = {x: furnace.x - Math.sin(furnace.heading) * 16, z: furnace.z - Math.cos(furnace.heading) * 16};
            place(prior.x, prior.z);
            for (let t = 0; furnace.phase !== 'glow' && t < 260; t++) app.advance(.16, 1 / 60);
            state.worldJobThingsHit = [{id: 'old-smoke-furnace:door-' + furnace.door, actorId: actor.id,
              kind: 'furnace-vent', door: furnace.door, damage: 1, glowing: true}];
            app.advance(.1, 1 / 60);
          }
        }
        // As on the real route: the car ends the road fight out on the East Road, far from Tin Town.
        place(points.at(-1).x, points.at(-1).z);
        Object.assign(bess.position, points.at(-1));
        Object.assign(bess, {pathIndex: points.length - 1, atDestination: true, pathProgress: 1, health: Math.max(bess.health, 1)});
        world.job.stepState.roadDone = true;
      } else if (step.id === 'last-town') {
        const raid = world.job.stepState;
        if (raid.phase === 'fight' && !raid.hurried) { raid.elapsed = step.seconds - .15; raid.hurried = true; }
        if (lostHearth && raid.phase === 'fight') raid.hearthSmothered = true;
      } else if (step.kind === 'night-5-escape') {
        if ((world.job.stepState.elapsed ?? 0) >= 3.2) {
          const next = step.path[world.job.stepState.reached ?? 0] ?? step.path.at(-1);
          place(next.position.x, next.position.z);
          Object.assign(state, {speedMph: 8, combatWrecking: false});
        }
      }
      app.advance(.2, 1 / 60);
    }
    return {at: 'budget', seen, step: cur()?.id};
  } finally { app.start(); }
};

// Draws `frames` frames of the stopped game (the light blends from night to dawn over four seconds of frames).
const draw = async (frames, panels) => {
  const app = window.__qaApp;
  app.stop();
  document.body.style.visibility = panels ? '' : 'hidden';
  const view = document.querySelector('#view3d');
  if (view) view.style.visibility = panels ? '' : 'visible';
  const began = performance.now();
  let i = 0;
  for (; i < frames && performance.now() - began < 35000; i++) { app.onFrame(app.duel.state, 0); window.__render.renderFrame(); await new Promise(done => setTimeout(done, 5)); }
  return i;
};
const probe = () => {
  const {scene} = window.__render, chapter = window.__qaApp.duel.state.arena?.worldJob?.chapter;
  const at = chapter?.pot; if (!at) return null;
  const out = [], v = new (scene.position.constructor)();
  const cam = window.__render.camera, dir = cam.getWorldDirection(new (scene.position.constructor)());
  out.push({camera: cam.position.toArray().map(n => +n.toFixed(1)), looks: dir.toArray().map(n => +n.toFixed(2)), fov: cam.fov, pot: [at.x, at.y, at.z],
    car: window.__qaApp.duel.state.player?.position?.toArray?.().map(n => +n.toFixed(1))});
  scene.traverseVisible(node => {
    if (!node.isMesh && !node.isSprite && !node.isPoints && !node.isLight) return;
    node.getWorldPosition(v);
    const d = Math.hypot(v.x - at.x, v.z - at.z);
    if (d > 40 && !/vfx|flame|fire/i.test(node.name)) return;
    if (d > 6 && !/vfx|flame|fire/i.test(node.name)) return;
    const path = []; for (let n = node; n && n !== scene; n = n.parent) path.push(n.name || n.type);
    out.push({d: +d.toFixed(2), y: +v.y.toFixed(2), path: path.slice(0, 5).join(' < '), scale: node.scale.toArray().map(n => +n.toFixed(2))});
  });
  return out.sort((a, b) => a.d - b.d).slice(0, 40);
};
const domProbe = () => {
  const rect = node => { const r = node.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  const shown = node => { for (let n = node; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden' || n.hidden) return false; } return true; };
  const out = {};
  const pick = (name, selector) => { const node = document.querySelector(selector); out[name] = node ? {rect: rect(node), shown: shown(node), classes: node.className, text: node.textContent.trim().slice(0, 80)} : null; };
  pick('line', '.world-hud-line'); pick('mirror', '.rear-view-frame'); pick('stage', '#stage, .stage');
  out.stageClasses = document.querySelector('#stage, .stage')?.className ?? null;
  out.hudClasses = document.querySelector('.world-hud')?.className ?? null;
  out.matches = [...document.querySelectorAll('body *')].filter(n => !n.children.length && /your car|embers? \d|^embers/i.test(n.textContent) && n.textContent.length < 60)
    .map(n => ({tag: n.tagName, cls: n.className?.toString?.().slice(0, 50), text: n.textContent.trim(), rect: rect(n), shown: shown(n), parent: n.parentElement?.className?.toString?.().slice(0, 50)}));
  return out;
};
const look = () => {
  const app = window.__qaApp, world = app.duel.state.arena?.worldJob, {scene} = window.__render;
  const step = world?.job.steps[world.job.stepIndex];
  return {step: step?.id, what: step?.what ?? null, ending: world?.chapter?.lastNight?.ending,
    embers: world?.chapter?.ledger?.stocks?.embers, dawn: world?.chapter?.dawn ?? null, night: world?.chapter?.night ?? null,
    lines: step?.scene?.lines?.map(line => line.speaker + ': ' + line.words) ?? null,
    pot: scene.getObjectByName("Cinder's ember pot, off the car")?.visible === true,
    carPot: scene.getObjectByName("Cinder's ember pot")?.visible === true,
    flames: scene.getObjectsByProperty('name', 'Forge flame').filter(flame => flame.visible).length,
    glow: scene.getObjectByName('Firelight at the forge mouth')?.visible === true,
    flameChain: scene.getObjectsByProperty('name', 'Forge flame').map(f => { const c = []; for (let n = f; n; n = n.parent) c.push((n.name || n.type) + ':' + n.visible); return c.slice(0, 6).join(' < '); }),
    ash: scene.getObjectByName('Cold ash on the hearth')?.visible ?? null, gasStep: step?.hearthEmbers ?? null, playerKeys: Object.keys(app.duel.state.player ?? {}).slice(0, 12), carAt: app.duel.state.player?.pos ?? app.duel.state.player?.position ?? null,
    wraps: scene.getObjectsByProperty('name', 'story-wrap').filter(wrap => wrap.visible).length,
    result: app.duel.state.status === 'arena_result' ? {
      text: document.querySelector('.story-ledger')?.closest('section,article,div')?.textContent?.slice(0, 600) ?? null,
      title: [...document.querySelectorAll('h2,h3,.result-title')].map(node => node.textContent.trim()).filter(Boolean).slice(0, 6)} : null};
};


const dump = () => {
  const out = {};
  for (const id of ['stage-label','lap-number','lap-time','stage-name','stage-objective','route-section','route-lap','route-remaining','callout-kicker'])
    { const n = document.getElementById(id); out[id] = n ? {t: n.textContent, shown: n.offsetParent !== null} : null; }
  out.matches = [...document.querySelectorAll('body *')].filter(n => /long cold/i.test(n.textContent) && n.textContent.length < 80)
    .map(n => ({tag: n.tagName, id: n.id, cls: String(n.className).slice(0, 60), text: n.textContent, shown: n.offsetParent !== null}));
  out.dots = [...document.querySelectorAll('body *')].filter(n => /·\s*$/.test(n.textContent) && n.textContent.length < 80 && !n.children.length)
    .map(n => ({tag: n.tagName, id: n.id, cls: String(n.className).slice(0, 60), text: n.textContent}));
  return out;
};
export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,story-night-5,crew-gear,warlord-cards,mission-board&harness=story-night-5');
  await context.waitFor(story('ready'), 'temporary chapter menu', 90000);
  const plan = CASES.none;
  const ledger = applyChoice(createLedger({seed: 37, night: 5, embers: 2}), {id: 'night-5-look', effects: plan.effects}).ledger;
  await context.evaluate("window.__qaApp.start(); document.body.style.visibility = ''; true");
  await context.evaluate(js(prepare, ledger));
  await context.waitFor(story('control', 'story-night-5'), 'Night 5 offered in the yard', 90000);
  await context.evaluate(story('control', 'story-night-5', true));
  await context.waitFor("window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus === 'ready'", 'art', 180000);
  const log = [];
  for (const stop of (process.env.DUEL_STOPS ?? 'hearth,last-road').split(',')) {
    const reached = await context.evaluate(js(fast, [stop], plan.choose, false, false));
    say('reached', reached.at);
    await context.evaluate('window.__qaApp.start(); true');
    await new Promise(r => setTimeout(r, 800));
    log.push({stop, reached: reached.at, ...await context.evaluate(js(dump))});
    await context.screenshot('heading-' + stop);
  }
  for (let round = 0; round < 12; round++) {
    const reached = await context.evaluate(js(fast, ['never'], plan.choose, false, false));
    say('end', reached.at);
    if (reached.at === 'result') {
      await context.evaluate('window.__qaApp.start(); true');
      await new Promise(r => setTimeout(r, 1500));
      const text = await context.evaluate("document.body.innerText");
      log.push({stop: 'result', reached: 'result', text: text.slice(0, 1500), ...await context.evaluate(js(dump))});
      await context.screenshot('heading-result');
      break;
    }
    if (reached.at !== 'more') break;
  }
  await writeFile(join(context.outputDir, 'dump.json'), JSON.stringify(log, null, 1));
}
