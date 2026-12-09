// HOME-GROUND-FIX-A: a focused, memory-only outing through the real renderer and machine controls.
import {pageSource} from './open-home-ground.mjs';
import {newHome, buildInLand, groundPoint, markWell, drillHomeWell, fitHomePump, giveHens, coopBoxes} from '../../src/world/open/home-rule.js';
import {createMachineState, machineToolPosition} from '../../src/machines/machine.js';
import {machineDefinition} from '../../src/machines/content/machines.js';
import {newWorld} from '../../src/world/open/open-record.js';
import {applyEffects} from '../../src/world/open/open-effects.js';
import {startWorkVehicle} from '../../src/vehicles/work-vehicles.js';

export async function run(context) {
  const wait = (name, ...args) => context.waitFor(pageSource(name, ...args), name, 90000);
  const read = (name, ...args) => context.evaluate(pageSource(name, ...args));
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,crew-gear,warlord-cards,home-ground&harness=story-night-2');
  await wait('prepare');
  for (const action of ['wasteland-visit', 'yard-cards', 'story-open-roam']) {
    await wait('control', action);
    await read('control', action, true);
  }
  await wait('ready');
  let home = {...newHome('Digger check', 1000), pieces: [{kind: 'gate', i: 8, j: 0, axis: 'x'}], builds: [
    {kind: 'tank', i: 15, j: 15, turn: 0, stage: 4, litres: 0, filled: null},
    {kind: 'shed', i: 2, j: 7, turn: 0, stage: 4},
    {kind: 'coop', i: 2, j: 13, turn: 0, stage: 4},
    {kind: 'tower', i: 13, j: 7, turn: 0, stage: 4},
  ]};
  home = giveHens(home); home.boxes = coopBoxes(home).map(cell => ({...cell, eggs: 0}));
  home = markWell(home, {i: 12, j: 12}, 42);
  home = fitHomePump(drillHomeWell(home, 42, {mastDown: true, feed: .5}, 2000).home);
  const at = buildInLand(home.builds[1]);
  const radio = applyEffects(newWorld({seed: 42, night: 2}), {id: 'qa/radio', effects: [
    {type: 'thread', id: 'radio-hill-voice', to: 'second-voice'}, {type: 'mark', id: 'radio-hill-voice/entered/first-call'},
  ]}).world;
  const setup = ({home, vehicle, at, radio}) => {
    if (!window.name.startsWith('__duel_qa_tab_v2:') || !Object.getOwnPropertyDescriptor(window, 'localStorage')?.value)
      throw Error('Memory-only storage is required.');
    const {duel} = window.__qaApp, state = duel.state, job = state.arena.worldJob;
    job.open.world = {...job.open.world, ledger: {...job.open.world.ledger,
      marks: [...job.open.world.ledger.marks, ...radio.ledger.marks]},
      open: {...job.open.world.open, home, threads: radio.open.threads}};
    job.open.parts.threads = {...job.open.parts.threads,
      beatSeconds: {'radio-hill-voice': {'first-call': -30, 'second-voice': -1}}};
    job.vehicle = vehicle;
    state.onFoot = false; state.fighter = null;
    const near = duel.course.nearest(at.x, at.z - 6);
    Object.assign(state, {s: near.s, lateral: near.lateral, headingError: -duel.course.at(near.s).heading, speedMph: 0});
    return true;
  };
  await context.evaluate(`(${setup})(${JSON.stringify({home, at, radio, vehicle: startWorkVehicle('excavator', {enabled: true})})})`);
  const key = (type, code, key, number) => context.command('Input.dispatchKeyEvent', {type, code, key, windowsVirtualKeyCode: number});
  await read('advance', .2);
  // Leave enough drawn frames for the asynchronously loaded hens, people and machine models too.
  const frames = count => context.evaluate(`new Promise(resolve => { let left = ${count};
    const frame = () => --left <= 0 ? resolve(true) : requestAnimationFrame(frame); requestAnimationFrame(frame); })`);
  await frames(120);
  await key('keyDown', 'KeyB', 'b', 66); await read('advance', .1); await key('keyUp', 'KeyB', 'b', 66);
  const machine = createMachineState(machineDefinition('excavator'));
  machine.jointAngles.boom = 0;
  const tip = machineToolPosition(machineDefinition('excavator'), machine, 'bucket');
  const aim = ({kind, at, tip, machine}) => {
    const {duel} = window.__qaApp, state = duel.state, job = state.arena.worldJob;
    const x = at.x - tip.x, z = at.z - tip.z, near = duel.course.nearest(x, z);
    Object.assign(state, {s: near.s, lateral: near.lateral, headingError: -duel.course.at(near.s).heading, speedMph: 0});
    job.open.parts.home.digger = {...job.open.parts.home.digger, machine: {...machine, x, z}, kind, mode: 'work'};
  };
  for (const [kind, at, scoops] of [['tear', buildInLand(home.builds[3]), 4], ['ditch', groundPoint(-1, 6), 1],
    ['cellar', buildInLand(home.builds[1]), 4]]) {
    await context.evaluate(`(${aim})(${JSON.stringify({kind, at, tip, machine})})`);
    for (let n = 0; n < scoops; n++) {
      await key('keyDown', 'Space', ' ', 32); await read('advance', 3); await key('keyUp', 'Space', ' ', 32);
      await key('keyDown', 'KeyE', 'e', 69); await read('advance', 1.2); await key('keyUp', 'KeyE', 'e', 69);
      await read('advance', .1); await wait('framesDrawn');
    }
    await frames(120);
  }
  await key('keyDown', 'KeyF', 'f', 70); await read('advance', .6); await key('keyUp', 'KeyF', 'f', 70);
  await wait('framesDrawn');
  const result = await context.evaluate(`(() => { const state = window.__qaApp.duel.state; return {
    onFoot: state.onFoot, digger: !!state.arena.worldJob.open.parts.home.digger,
    home: state.arena.worldJob.open.world.open.home,
    drawn: !!window.__render.scene.getObjectByName('machine-view-excavator')}; })()`);
  if (!result.onFoot || !result.digger || !result.drawn) throw Error('Digger outing did not draw, work and exit: ' + JSON.stringify(result));
  if (result.home.builds.some(row => row.kind === 'tower') || result.home.ditch.length !== 1 || result.home.cellar.dug !== 4)
    throw Error('The bucket did not finish teardown, a ditch and the cellar: ' + JSON.stringify(result.home));
  // Isolate the existing car refill from a fresh on-foot radio conversation, then read the actual HUD.
  await context.evaluate(`(() => { const state = window.__qaApp.duel.state;
    state.arena.worldJob.open.world.open.threads = {}; state.footWeapons.ammo = 0; })()`);
  await read('advance', .1);
  await key('keyDown', 'KeyF', 'f', 70); await read('advance', .8); await key('keyUp', 'KeyF', 'f', 70);
  await wait('framesDrawn');
  const refilled = await context.evaluate(`(() => { const state = window.__qaApp.duel.state,
    caption = document.querySelector('#race-callout'); return {driving: !state.onFoot,
      ammo: state.footWeapons.ammo, text: caption.hidden ? '' : caption.textContent}; })()`);
  if (!refilled.driving || refilled.ammo !== 3 || !refilled.text.includes("You refilled your rockets from the car's supplies."))
    throw Error('The HUD did not explain the car refill: ' + JSON.stringify(refilled));
}
