// Fixed samples of the attacked gate lamp. Each picture uses the game's own scene and HUD.
import {night1Job, createNight1, enterNight1, NIGHT_1_SITES} from '../../src/world/jobs/night-1.js';
import {createFootFight, FOOT_FIGHT_RULE} from '../../src/world/jobs/foot-fight-rule.js';
import {drawnPixels} from './night-1-look.mjs';
import {pageFunctions as yard} from '../yard-page.mjs';

const script = (fn, ...args) => {
  const source = '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
  new Function(source);
  return source;
};

export function pose(label, fight, lamp, entries, maxHealth, deadline, before = false) {
  const app = window.__qaApp, state = app.duel.state, world = state.arena.worldJob;
  if (label.startsWith('carried-')) {
    world.job.stepIndex = world.job.steps.findIndex(step => step.id === 'light-gate');
    world.night1.night = true;
    world.night1.ledger.feud = 'Raiding';
    world.night1.ledger.stocks.embers = 3;
    if (!world.night1.ledger.marks.includes('ash-saw-pot')) world.night1.ledger.marks.push('ash-saw-pot');
    delete world.night1.bank;
    world.night1.lamps = {};
  }
  const step = world.job.steps[world.job.stepIndex], light = step.places[0].id;
  const at = (x, z) => ({x: lamp.x + x, y: lamp.y, z: lamp.z + z});
  const make = (i, position) => ({id: 'night-1-thrower-' + i, ...position, yaw: Math.PI,
    health: fight.men['night-1-thrower-' + i].health, brandAsh: true, footFightKind: i === 1 ? 'ash-smotherer' : 'ash-thrower'});
  const guard = make(1, at(-.45, .65)), thrower = make(2, at(-1.35, -1.8));
  world.actors = [guard, thrower];
  step.attacked = true; step.ashEntries = entries;
  world.brandSwingHeld = false;
  world.clockSec = state.stageTimeSec = 12;
  world.sackLanding = null; delete world.lampHurtAt; delete world.brandSwungAt;
  world.job.stepState = {brandSeconds: 60, brandsUsed: 1, brandAsh: fight, defendersStarted: true,
    elapsed: 15, lastLamp: light, lamps: {[light]: true}};
  world.night1.camera = null;
  const hand = fight.men[thrower.id];
  let eye = at(1.5, -5.3), aim = at(-.8, -1.5), pitch = -.11;
  state.fighter.health = maxHealth;
  if (label === 'approach') {
    guard.walkedMetres = .36; guard.walkedAt = 12;
    thrower.walkedMetres = 1.0; thrower.walkedAt = 12;
  } else if (label === 'swing-and-windup') {
    hand.strike = .12; world.brandSwungAt = 11.83;
    eye = at(-1.35, -3.5); aim = thrower;
  } else if (label === 'sack-in-flight') {
    hand.ash = {from: {...thrower}, position: at(.7, -4.3), remaining: .55, flightSeconds: 1};
    thrower.yaw = Math.atan2(hand.ash.position.x - thrower.x, hand.ash.position.z - thrower.z);
    eye = at(2.5, -6.1); aim = at(-.5, -2.6); pitch = .02;
  } else if (label === 'landing-and-health') {
    world.sackLanding = {at: 11.86, position: at(.25, -3)};
    state.fighter.health = maxHealth - 24; world.lampHurtAt = 11.86; pitch = -.34;
  } else if (label === 'fallen') {
    thrower.knockedDown = true; thrower.fellAt = 11.3; hand.health = 0; pitch = -.38;
  } else if (label.startsWith('carried-')) {
    Object.assign(guard, step.places[0].smotherFoot);
    if (label === 'carried-held') {
      fight.men[guard.id].health = guard.health = 0;
      guard.knockedDown = true;
      guard.fellAt = 11;
    }
    eye = at(3, -2); aim = guard;
    hand.ash = {from: {...thrower}, position: eye, remaining: 1 / 120, flightSeconds: 1};
    state.fighter.health = 1;
    state.cpuDifficulty = 'easy';
  } else if (label.startsWith('strike-')) {
    Object.assign(guard, step.places[0].smotherFoot);
    Object.assign(thrower, {x: guard.x - 100});
    const distance = label === 'strike-far' ? 3 : label === 'strike-wounded' ? 1.05 : 1.5;
    const side = label === 'strike-blocked' ? Math.atan2(lamp.x - guard.x, lamp.z - guard.z) : Math.PI / 2;
    eye = {x: guard.x + distance * Math.sin(side), y: guard.y, z: guard.z + distance * Math.cos(side)};
    // Level with the man's chest, as a player faces him, so his bar stands clear above the lamp's own gauge.
    aim = guard; pitch = -.05;
    if (label === 'strike-blocked') world.job.stepState.lamps[light] = false;
    if (label === 'strike-wounded') state.fighter.health = 60;
    if (label === 'strike-downed') fight.men[guard.id].health = guard.health = 20;
  } else {
    const wide = label.endsWith('at-20m');
    eye = at(wide ? 0 : 2, wide ? -20 : -4.5); aim = lamp; pitch = wide ? .03 : .13;
    if (label.startsWith('smother') || label.startsWith('post-')) {
      Object.assign(guard, step.places[0].smotherFoot);
      world.job.stepState.smothering = true; world.job.stepState.smotherSeconds = 1.08;
    }
    if (label === 'out-before-dawn') {
      world.job.stepState.lamps[light] = false;
      world.job.stepState.elapsed = deadline - 15;
    }
    if (label.startsWith('post-')) {
      const side = label === 'post-gate' ? entries[0].position : step.hearth.position;
      const dx = side.x - guard.x, dz = side.z - guard.z;
      const distance = label === 'post-windup' ? 1.08 : 1.5;
      eye = {x: guard.x + dx / Math.hypot(dx, dz) * distance, y: guard.y,
        z: guard.z + dz / Math.hypot(dx, dz) * distance};
      aim = guard; pitch = Math.atan2(1.1, distance);
      Object.assign(thrower, entries[1].position);
    }
  }
  Object.assign(state.fighter, eye, {groundY: eye.y, yaw: Math.atan2(aim.x-eye.x, aim.z-eye.z),
    pitch, knockedDown: false, airHeight: 0});
  const near = app.duel.course.nearest(eye.x, eye.z);
  Object.assign(state.fighter, {s: near.s, lateral: near.lateral});
  state.paused = false; state.onFoot = true; state.status = 'racing';
  if (label.startsWith('carried-')) {
    app.duel.setFighterInput({fire: false});
    app.duel.step(1 / 120);
    if (!state.fighter.knockedDown || world.job.steps[world.job.stepIndex].id !== 'carried-in')
      throw Error('The native sack did not end the fight');
  }
  if (!before && label.startsWith('strike-')) {
    app.duel.setFighterInput({fire: label !== 'strike-wounded'});
    app.duel.step(1 / 120);
    app.duel.setFighterInput({fire: false});
    if (label === 'strike-wounded') for (let i = 0; i < 61; i++) app.duel.step(1 / 120);
  }
  if (label === 'post-windup') {
    app.duel.setFighterInput({fire: false});
    for (let i = 0; i < 42; i++) app.duel.step(1 / 120);
    if (!(world.job.stepState.brandAsh.men[guard.id].strike > 0 && world.job.stepState.smotherSeconds > 1.08))
      throw Error('Expected a strike warning while the lamp continues dimming');
  }
  app.onFrame(state);
  window.__render.renderFrame();
  // The aiming mark is placed from the camera of the frame before, so the screen is laid out once more for this camera.
  app.onFrame(state);
}

export async function prepareLampLook(context, extraFlags = [], {loadTrial = false} = {}) {
  const call = (fn, ...args) => context.evaluate(script(fn, ...args));
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  const flags = ['hidden-road', 'scablands-runs', 'story-choices', ...extraFlags].join(',');
  const nativeKits = loadTrial ? '&p4-kits-native=1' : '';
  await context.navigate('/tools/menu-check.html?flags=' + flags + '&harness=story-talk' + nativeKits);
  await context.waitFor("window.__qaApp?.visualReady && window.__render && document.querySelector('#graphics-quality') && document.querySelector('#wasteland-visit')", 'memory-only menu', 90000);
  await call(yard.prepare);
  await context.waitFor(script(yard.yard), 'yard', 60000);
  const job = night1Job(29), step = job.steps.find(s => s.id === 'light-gate'), lamp = NIGHT_1_SITES.lamp.position;
  const chapter = createNight1(job);
  chapter.ledger.feud = 'Raiding';
  enterNight1({night1: chapter, job: {steps: [step], stepIndex: 0, stepState: {}}});
  const entries = step.ashEntries;
  step.carStart = {x: lamp.x + 12, z: lamp.z - 10, heading: 0};
  step.footStart = {...lamp, z: lamp.z - 5, heading: 0};
  job.steps = [step, ...job.steps.filter(s => s !== step)];
  await call(job => {
    if (!window.__qaApp._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job}))
      throw Error('Gate fight did not start');
  }, job);
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.status === 'racing' && window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus === 'ready'", 'gate lamp scene', 120000);
  const maxHealth = await call(() => {
    const app = window.__qaApp; app.stop(); app.setFootCamera('first-person');
    document.querySelector('[data-world-map-close]')?.click();
    const style = document.createElement('style');
    style.textContent = '.qa-temporary-saves, body > details { display:none!important }'; document.head.append(style);
    return app.duel.state.fighter.maxHealth;
  });
  // Night 1's two men by name: the table of kinds also holds Night 2's men, in an order this look must not depend on.
  const foes = ['ash-smotherer', 'ash-thrower'].map((kind, i) => ({id: 'night-1-thrower-' + (i + 1), kind}));
  return {foes, lamp, entries, maxHealth};
}

export async function run(context) {
  const call = (fn, ...args) => context.evaluate(script(fn, ...args));
  const {foes, lamp, entries, maxHealth} = await prepareLampLook(context);
  for (const label of ['approach', 'swing-and-windup', 'sack-in-flight', 'landing-and-health', 'fallen', 'smother-close', 'steady-at-20m', 'smother-at-20m',
    'out-before-dawn', 'post-hearth', 'post-gate', 'post-windup',
    'strike-far', 'strike-blocked', 'strike-ready', 'strike-wounded', 'strike-downed']) {
    await call(pose, label, createFootFight(foes), lamp, entries, maxHealth, FOOT_FIGHT_RULE.lamp.deadline);
    await context.waitFor("(()=>{window.__render.renderFrame(); return window.__render.scene.getObjectByName('First-person hands and gear')?.userData.assetStatus === 'ready'})()", 'brand and hands', 60000);
    await call(async () => {
      for (let i=0;i<12;i++) { window.__render.renderFrame(); await new Promise(requestAnimationFrame); }
    });
    const subject = {'fallen': 'Small ground stain 2', 'landing-and-health': 'Ash sack landing puff',
      'strike-ready': 'Ash Man health bars'}[label];
    if (subject) {
      const pixels = await call(drawnPixels, subject);
      if (pixels.count - pixels.noise < 90) throw Error(subject + ' is hidden: ' + JSON.stringify(pixels));
    }
    const seen = await call(() => {
      const scene = window.__render.scene, gear = scene.getObjectByName('First-person hands and gear');
      const lampProgress = document.querySelector('.combat-lamp-progress');
      const dawn = document.querySelector('.world-hud-dawn');
      const reticle = document.querySelector('.combat-foot-reticle');
      const mark = reticle?.checkVisibility() ? {
        ready: reticle.classList.contains('can-strike'), width: reticle.getBoundingClientRect().width,
        colour: getComputedStyle(reticle.firstElementChild).backgroundColor,
      } : null;
      const bar = scene.getObjectByName('Ash Man health bars')?.children[0];
      return {mark, guardBar: bar?.visible ? bar.getObjectByName('Health fill').scale.x : null,
        top: document.querySelector('.world-hud-line > span')?.textContent,
        dawnLine: document.querySelector('.world-hud-dawn-line:not([hidden])')?.textContent,
        dawn: dawn?.checkVisibility() && dawn.querySelector('b').textContent,
        dawnWidth: parseFloat(dawn?.querySelector('i').style.width),
        lampFraction: lampProgress?.checkVisibility()
          ? Number(lampProgress.querySelector('i').style.transform.match(/^scaleX\(([^)]+)\)$/)?.[1]) : null,
        arc: gear.getObjectByName('Brand swing arc')?.visible,
        sack: scene.getObjectByName('Knotted ash sack')?.visible, puff: scene.getObjectByName('Ash sack landing puff')?.visible,
        down: scene.getObjectByName('Gate lamp fight')?.children.some(n => n.name.startsWith('Small ground stain') && n.visible !== false),
        hurt: !!document.querySelector('.combat-upgraded-hud.lamp-hurt'),
        health: document.querySelector('.combat-foot-health')?.checkVisibility(),
        light: scene.getObjectByName('Glow of the town lamp: night-1-gate-lamp')?.material.opacity};
    });
    if (label === 'swing-and-windup' && !seen.arc || label === 'sack-in-flight' && !seen.sack ||
        label === 'landing-and-health' && !(seen.puff && seen.hurt && seen.health) ||
        // The renderer draws anything whose flag is not exactly false, so a pool under a standing man is caught here.
        (label === 'fallen') !== !!seen.down || label.startsWith('smother') && !(seen.light < .45))
      throw Error(label + ': ' + JSON.stringify(seen));
    if (label.startsWith('smother') && (
        seen.top !== 'An Ash Man is smothering the gate lamp. Knock him down before it goes out.' ||
        seen.lampFraction !== .73 || seen.dawn !== 'DAWN' || seen.dawnLine))
      throw Error('Smothering HUD: ' + JSON.stringify(seen));
    if (label === 'out-before-dawn' && (
        seen.top !== 'The gate lamp is out. Light it again before dawn.' || seen.dawnLine !== 'Dawn is close.' ||
        seen.lampFraction !== null || seen.dawn !== 'DAWN' || !(Math.abs(seen.dawnWidth - 1500 / FOOT_FIGHT_RULE.lamp.deadline) < .1)))
      throw Error('Dark lamp HUD: ' + JSON.stringify(seen));
    const prompt = {'strike-far': 'Too far. Step closer to strike.',
      'strike-blocked': 'Something is in the way.',
      'strike-wounded': 'You are badly hurt. The hearth will warm you.'}[label];
    if (prompt && seen.top !== prompt) throw Error(label + ': ' + JSON.stringify(seen));
    if (label.startsWith('strike-')) {
      const ready = label === 'strike-ready' || label === 'strike-wounded';
      const barWidth = label === 'strike-downed' ? null : label === 'strike-ready' ? .48 : .64;
      if (!seen.mark || seen.mark.ready !== ready || (seen.mark.width > 24) !== ready ||
          seen.mark.colour !== (ready ? 'rgb(255, 173, 85)' : 'rgb(255, 242, 212)') ||
          seen.guardBar !== barWidth)
        throw Error('Strike mark or health bar: ' + JSON.stringify({label, seen}));
    }
    if (label.startsWith('post-')) await call(() => {
      const {scene, camera} = window.__render;
      const world = window.__qaApp.duel.state.arena.worldJob;
      const guard = world.actors.find(person => person.footFightKind === 'ash-smotherer');
      const drawings = scene.getObjectByName('Town Ash Men').getObjectByName('Ash body drawings');
      const man = drawings.children.find(person => person.visible && person.userData.fightActor === guard.id);
      const chest = man?.getObjectByName('chest');
      if (!chest?.isBone) throw Error('The defender’s fitted chest did not load');
      const projected = chest.getWorldPosition(camera.position.clone()).project(camera);
      if (![projected.x, projected.y, projected.z].every(n => Math.abs(n) < 1))
        throw Error('The drawn defender is outside the picture: ' + projected.toArray());
    });
    await context.screenshot(label);
    if (label === 'post-gate' || label === 'post-hearth') await call(() => {
      const duel = window.__qaApp.duel, world = duel.state.arena.worldJob;
      const guard = world.actors.find(man => man.footFightKind === 'ash-smotherer'), before = guard.health;
      const distance = Math.hypot(duel.state.fighter.x - guard.x, duel.state.fighter.z - guard.z);
      if (Math.abs(distance - 1.5) > .001) throw Error('Expected a 1.5 m swing, got ' + distance);
      duel.setFighterInput({fire: true});
      duel.step(1 / 60);
      duel.setFighterInput({fire: false});
      if (before - guard.health !== 20) throw Error('One swing took ' + (before - guard.health));
    });
  }
  for (const [label, words] of [
    ['carried-held', 'Lie still. Our people carried you in from the gate. The lamp is still burning, because you knocked down the man who came to smother it before you fell.'],
    ['carried-dark', "Lie still. Our people carried you in from the gate. Nobody was left to guard the lamp, so the Ash Men put it out, and we'll light it again tomorrow."],
  ]) {
    await call(pose, label, createFootFight(foes), lamp, entries, maxHealth, FOOT_FIGHT_RULE.lamp.deadline);
    await call(seconds => {
      const app = window.__qaApp, {duel} = app;
      for (let i = 0; i < Math.round(seconds * 60); i++) duel.step(1 / 120);
      app.onFrame(duel.state);
      window.__render.renderFrame();
      const stage = document.querySelector('#stage');
      const opacity = Number(getComputedStyle(stage, '::after').opacity);
      if (!duel.state.fighter.knockedDown || !(opacity > .49 && opacity < .51) ||
          document.querySelector('#callout-text')?.textContent !== 'You are knocked out. Your night ends here.')
        throw Error('Expected the halfway blackout and knockout notice');
    }, FOOT_FIGHT_RULE.down.seconds);
    await context.screenshot(label + '-blackout');
    await call((seconds, words) => {
      const app = window.__qaApp, {duel} = app, state = duel.state, world = state.arena.worldJob;
      for (let i = 0; i <= Math.round(seconds * 60); i++) duel.step(1 / 120);
      const hearth = world.job.steps.find(step => step.id === 'light-gate').hearth.position;
      if (world.job.steps[world.job.stepIndex].id !== 'close' || !state.onFoot ||
          state.fighter.knockedDown || state.fighter.health !== state.fighter.maxHealth ||
          Math.hypot(state.fighter.x - hearth.x, state.fighter.z - hearth.z) > .01)
        throw Error('The player did not wake at the hearth');
      app.onFrame(state);
      window.__render.renderFrame();
      const speech = document.querySelector('.story-words');
      if (!speech?.checkVisibility() || speech.textContent !== words) throw Error('Expected the waking line: ' + words);
    }, FOOT_FIGHT_RULE.down.seconds, words);
    await context.screenshot(label + '-waking-line');
  }
}
