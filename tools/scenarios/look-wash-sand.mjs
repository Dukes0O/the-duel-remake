// WASH-SAND-SEEN-ALWAYS: the Wash's soft sand outside Night 1. A memory-only browser starts Day 3 (a story job,
// not Night 1) and stands the car on the Boneyard Road 150 m and 100 m before the sand's middle, as `night-1-look` does in
// Night 1, then looks down on the crossing from 120 m up. Each picture of the chase camera counts the pixels the sand
// changes (`drawnPixels`, from `night-1-look`). The ground drives soft there in every mode, so the sand must be drawn in
// every mode. Picture-only: it takes the pictures for the look sheet in `docs/board/looks/wash-sand-seen-always/`.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {LAND} from '../../src/world/scablands-names.js';
import {drawnPixels} from './night-1-look.mjs';

const QUALITY = 'performance';
const SAND = 'Night 1 Wash soft sand';
// Where `night-1-look` stands the car: on the Boneyard Road from the Halfway Camp, facing the sand's middle.
const FROM = {x: 2001, z: 1199};

const call = (context, fn, ...args) => context.evaluate(`(${fn.toString()})(...${JSON.stringify(args)})`);
const click = (context, selector) => context.evaluate(`(() => {
  const button = document.querySelector(${JSON.stringify(selector)});
  if (!button || button.hidden || button.disabled) throw Error('Missing ' + ${JSON.stringify(selector)});
  button.click(); return true;
})()`);

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  const report = {card: 'WASH-SAND-SEEN-ALWAYS', recipe: 'look-wash-sand', quality: QUALITY, pictureOnly: true, views: []};
  const persist = () => writeFile(join(context.outputDir, 'look-wash-sand.json'), JSON.stringify(report, null, 2) + '\n');
  try {
    await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,story-day-3,crew-gear,warlord-cards&harness=look-wash-sand');
    await context.waitFor('window.__qaApp?.duel.state.status==="menu" && !!window.__render', 'memory-only menu', 90000);
    await context.evaluate(`(() => {
      const a = window.__qaApp, select = document.querySelector('#graphics-quality');
      if (!window.name.startsWith('__duel_qa_tab_v2:') || !Object.getOwnPropertyDescriptor(window, 'localStorage')?.value) throw Error('Memory-only fixture required');
      select.value = ${JSON.stringify(QUALITY)}; select.dispatchEvent(new Event('change', {bubbles: true}));
      a.audio.setMuted(true);
      a.profile = {...a.profile, wasteland: {...a.profile.wasteland, version: 1, discoveredGate: true}}; a._saveProfile();
    })()`);
    // LOOK-WASH-SAND-SCENE: the way in is Day 3, as `story-day-3` starts it (a memory-only player in the yard with a Night 3 ledger, then the
    // chapter's own button): a world job that is not Night 1, which is all these pictures need. The Story Wall's way in was removed with Everburn.
    await context.evaluate(`(() => {
      const app = window.__qaApp;
      if (!app.addPlayer('Wash sand QA ' + app.players.players.length).ok) throw Error('Could not create the test player.');
      const ledger = {version: 1, night: 3, seed: 37, stocks: {embers: 2, gas: 0}, words: {walkers: 'Friendly'}, feud: 'Watching', roadWord: 1,
        marks: [], made: [], obligations: [], encounters: {}, extraHeatFrom: null, history: []};
      app.profile = {...app.profile, wasteland: {...app.profile.wasteland, version: 1, discoveredGate: true}, story: {version: 1, ledger}};
      if (!app._saveProfile() || !app.visitWasteland()) throw Error('The test player could not enter the yard.');
    })()`);
    await context.waitFor('window.__qaApp?.isYardHomeActive?.()', 'Scablands yard', 90000);
    await context.waitFor(`(() => { const el = document.querySelector('[data-action="story-day-3"]'); return !!el && !el.hidden; })()`, 'Day 3 next up', 90000);
    await click(context, '[data-action="story-day-3"]');
    await context.waitFor('window.__qaApp?.duel.state.arena?.mode==="world-job" && window.__qaApp.duel.state.status==="racing" && window.__qaApp.visualReady', 'Day 3 racing', 120000);
    await context.waitFor(`(() => {let root = null; window.__render.scene.traverse(n => {if (n.name === 'The Scablands') root = n;});
      return root?.userData.assetStatus === 'ready';})()`, 'the Scablands art', 120000);
    report.job = await call(context, () => {
      const job = window.__qaApp.duel.state.arena.worldJob;
      if (job.night1 || job.definition.id === 'story-night-1') throw Error('These pictures are of the Wash outside Night 1');
      return job.definition.id;
    });
    // Only the 3D view is drawn in the pictures: the HUD and the captions are hidden.
    await context.evaluate(`(() => { const style = document.createElement('style'); style.textContent = 'body *{visibility:hidden !important} canvas{visibility:visible !important}'; document.head.appendChild(style); })()`);
    const sand = LAND.at('the-wash'), run = Math.hypot(sand.x - FROM.x, sand.z - FROM.z);
    const tx = (sand.x - FROM.x) / run, tz = (sand.z - FROM.z) / run;
    const view = async (name, back, air = null) => {
      await call(context, (at, heading, air, sand) => {
        const app = window.__qaApp, duel = app.duel, s = duel.state;
        s.opponents = []; s.opponentCount = 0;
        s.arena.participants = s.arena.participants.filter(p => p.id === 'player');
        s.onFoot = false; s.paused = false; s.status = 'racing'; s.stageTimeSec = 12;
        const {s: along, lateral} = duel.course.nearest(at.x, at.z), floor = duel.course.groundAt(along, lateral).y;
        Object.assign(s, {s: along, lateral, prevS: along, prevLateral: lateral, groundHeight: floor, prevGroundHeight: floor,
          speedMph: 0, yawVelocity: 0, headingError: heading - duel.course.at(along).heading, airHeight: 0});
        app.inspectionCamera = air ? {position: [sand.x - air.back * Math.sin(heading), floor + air.height, sand.z - air.back * Math.cos(heading)],
          target: [sand.x, floor - 8, sand.z]} : null;
        app.cameraMode = 'chase';
        app.onFrame?.(s);
      }, {x: sand.x - tx * back, z: sand.z - tz * back}, Math.atan2(tx, tz), air, sand);
      // The road and the gorge are built a piece a frame as the car nears them.
      for (let frames = 0; frames < 45; frames += 9) await call(context, async frames => {
        for (let i = frames; i < frames + 9; i++) {
          window.__qaApp.onFrame?.(window.__qaApp.duel.state);
          window.__render.renderFrame({presentationSeconds: 12 + i / 60});
          await new Promise(requestAnimationFrame);
        }
      }, frames);
      await context.waitFor('window.__qaApp.visualReady', name + ' drawn', 90000);
      await call(context, () => { window.__qaApp.onFrame?.(window.__qaApp.duel.state); window.__render.renderFrame(); });
      const picture = await context.screenshot(QUALITY + '-' + name);
      const seen = await call(context, drawnPixels, SAND, null, !air);
      const row = {name, back, air, picture, seen};
      report.views.push(row);
      console.log(JSON.stringify({view: name, seen}));
      return row;
    };
    // The same least counts as Night 1's pictures from the same places (`night-1-look`).
    for (const [back, least] of [[150, 4000], [100, 25000]]) {
      const {seen} = await view('wash-sand-from-' + back + '-metres', back);
      if (!seen.visible || seen.count - seen.noise < least)
        throw Error(`From ${back} m outside Night 1 the Wash's soft sand changes ${seen.count} pixels (${seen.noise} by chance); at least ${least} are needed`);
    }
    const {seen} = await view('wash-sand-from-above', 100, {back: 90, height: 120});
    if (!seen.visible || seen.count - seen.noise < 25000) throw Error(`From above the Wash's soft sand changes ${seen.count} pixels`);
    await context.evaluate('window.__qaApp.inspectionCamera = null');
    await persist();
  } catch (error) {
    report.failure = error.message; await persist(); throw error;
  }
}
