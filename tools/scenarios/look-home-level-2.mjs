// The real Home Ground drawing, beside its references in level-2.jpg. Memory-only saves.
import {newHome, groundPoint, buildInLand, readableHome} from '../../src/world/open/home-rule.js';
import {newWorld} from '../../src/world/open/open-record.js';
import {pageSource} from './open-home-ground.mjs';
const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 900, deviceScaleFactor: 1, mobile: false});
  const home = {...newHome('Bracing inspection'), pieces: [
    {kind: 'panel', i: 4, j: 3, axis: 'x', level: 2},
    {kind: 'panel', i: 5, j: 3, axis: 'x', level: 2},
    {kind: 'panel', i: 6, j: 3, axis: 'x', level: 2},
  ], builds: [{kind: 'tower', i: 13, j: 8, turn: 0, stage: 4, level: 2}]};
  if (!readableHome(home)) throw Error('Invalid bracing inspection record');
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,crew-gear,warlord-cards,home-ground&harness=story-night-2');
  await context.waitFor(pageSource('prepare'), 'memory player', 90000);
  await context.waitFor(pageSource('control', 'wasteland-visit', true), 'home yard', 90000);
  await context.waitFor(pageSource('control', 'yard-cards', true), 'yard ready', 90000);
  await context.evaluate(source(open => {
    if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only saves required');
    const app = window.__qaApp;
    open.home.lastSeen = Date.now() / 1000;
    app.profile = {...app.profile, story: {...app.profile.story, version: 1, open}}; app._saveProfile();
    if (!app.startOpenRoam()) throw Error('Home outing refused');
    app.audio.setMuted(true); return true;
  }, {...newWorld({seed: 42}).open, home}));
  // OPEN-ROAM-TIN-COOK: the game does not step while the Scablands it has just started to draw is loading, so time is advanced only once it is drawn.
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.arena?.worldJob?.definition?.id === 'open-roam' && " +
    "window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus === 'ready'", 'the open land drawn', 90_000);
  await context.evaluate('window.__qaApp.advance(4); true');
  await context.waitFor('!!window.__qaApp.duel.state.arena?.worldJob?.open?.parts.home?.on', 'home outing', 90000);
  await context.evaluate(source(at => {
    const app = window.__qaApp, fighter = app.duel.state.fighter;
    fighter.x = at.x; fighter.z = at.z; fighter.yaw = 0;
    app.advance(.05); app.duel.state.paused = true;
    const style = document.createElement('style');
    style.textContent = 'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}canvas{visibility:visible!important}.world-hud-minimap,.world-hud-minimap canvas,#route-map{visibility:hidden!important}';
    document.head.appendChild(style); window.dispatchEvent(new Event('resize')); return true;
  }, groundPoint(10, 10)));
  await context.waitFor(source(() => {
    window.__render.renderFrame();
    return !!window.__render.scene.getObjectByName('home-tower-rail-roof');
  }), 'loaded tower', 90000);
  const panel = groundPoint(5.5, 3), tower = buildInLand(home.builds[0]);
  const shots = [
    ['fence', panel, {x: panel.x - 3.3, z: panel.z + 7}, 1.7, .95],
    ['fence-close', panel, {x: panel.x - 1, z: panel.z + 2.5}, 1.65, 1],
    ['tower', tower, {x: tower.x + 9, z: tower.z + 13}, 1.65, 3.3],
    ['tower-deck', tower, {x: tower.x + 5, z: tower.z + 7}, 8.2, 5.8],
  ];
  for (const [name, target, eye, height, aim] of shots) {
    await context.evaluate(source((target, eye, height, aim) => {
      let land; window.__render.scene.traverse(node => { if (node.name === 'The Scablands') land = node; });
      const ground = (x, z) => land.userData.drawnGroundHeightAt(x, z);
      window.__qaApp.inspectionCamera = {position: [eye.x, ground(eye.x, eye.z) + height, eye.z], target: [target.x, ground(target.x, target.z) + aim, target.z]};
      window.__render.renderFrame(); return true;
    }, target, eye, height, aim));
    await context.screenshot(name);
  }
}
