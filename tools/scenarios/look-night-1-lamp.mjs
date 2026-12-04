// Fixed samples of the attacked gate lamp. Each picture uses the game's own scene and HUD.
import {night1Job, NIGHT_1_SITES} from '../../src/world/jobs/night-1.js';
import {createFootFight, FOOT_FIGHT_RULE} from '../../src/world/jobs/foot-fight-rule.js';
import {drawnPixels} from './night-1-look.mjs';
import {pageFunctions as yard} from './everburn-job2.mjs';

const script = (fn, ...args) => {
  const source = '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
  new Function(source);
  return source;
};

function pose(label, fight, lamp, maxHealth) {
  const app = window.__qaApp, state = app.duel.state, world = state.arena.worldJob;
  const step = world.job.steps[world.job.stepIndex], light = step.places[0].id;
  const at = (x, z) => ({x: lamp.x + x, y: lamp.y, z: lamp.z + z});
  const make = (i, position) => ({id: 'night-1-thrower-' + i, ...position, yaw: Math.PI,
    brandAsh: true, footFightKind: i === 1 ? 'ash-smotherer' : 'ash-thrower'});
  const guard = make(1, at(-.45, .65)), thrower = make(2, at(-1.35, -1.8));
  world.actors = [guard, thrower];
  step.attacked = true;
  world.clockSec = state.stageTimeSec = 12;
  world.sackLanding = null; delete world.lampHurtAt; delete world.brandSwungAt;
  world.job.stepState = {brandSeconds: 60, brandsUsed: 1, brandAsh: fight, defendersStarted: true,
    elapsed: 15, lamps: {[light]: true}};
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
  } else {
    const wide = label.endsWith('at-20m');
    eye = at(wide ? 0 : 2, wide ? -20 : -4.5); aim = lamp; pitch = wide ? .03 : .13;
    if (label.startsWith('smother')) {
      world.job.stepState.smothering = true; world.job.stepState.smotherSeconds = 1.08;
    }
  }
  Object.assign(state.fighter, eye, {groundY: eye.y, yaw: Math.atan2(aim.x-eye.x, aim.z-eye.z),
    pitch, knockedDown: false, airHeight: 0});
  const near = app.duel.course.nearest(eye.x, eye.z);
  Object.assign(state.fighter, {s: near.s, lateral: near.lateral});
  state.paused = false; state.onFoot = true; state.status = 'racing';
  app.onFrame(state);
  window.__render.renderFrame();
}

export async function run(context) {
  const call = (fn, ...args) => context.evaluate(script(fn, ...args));
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-everburn,story-choices&harness=story-talk');
  await context.waitFor("window.__qaApp?.visualReady && window.__render && document.querySelector('#graphics-quality') && document.querySelector('#wasteland-visit')", 'memory-only menu', 90000);
  await call(yard.prepare);
  await context.waitFor(script(yard.yard), 'yard', 60000);
  const job = night1Job(29), step = job.steps.find(s => s.id === 'light-gate'), lamp = NIGHT_1_SITES.lamp.position;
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
  const foes = Object.keys(FOOT_FIGHT_RULE.kinds).map((kind,i) => ({id: 'night-1-thrower-' + (i + 1), kind}));
  for (const label of ['approach', 'swing-and-windup', 'sack-in-flight', 'landing-and-health', 'fallen', 'smother-close', 'steady-at-20m', 'smother-at-20m']) {
    await call(pose, label, createFootFight(foes), lamp, maxHealth);
    await context.waitFor("(()=>{window.__render.renderFrame(); return window.__render.scene.getObjectByName('First-person hands and gear')?.userData.assetStatus === 'ready'})()", 'brand and hands', 60000);
    await call(async () => {
      for (let i=0;i<12;i++) { window.__render.renderFrame(); await new Promise(requestAnimationFrame); }
    });
    const subject = {'fallen': 'Small ground stain 2', 'landing-and-health': 'Ash sack landing puff'}[label];
    if (subject) {
      const pixels = await call(drawnPixels, subject);
      if (pixels.count - pixels.noise < 90) throw Error(subject + ' is hidden: ' + JSON.stringify(pixels));
    }
    const seen = await call(() => {
      const scene = window.__render.scene, gear = scene.getObjectByName('First-person hands and gear');
      return {arc: gear.getObjectByName('Brand swing arc')?.visible,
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
    await context.screenshot(label);
  }
}
