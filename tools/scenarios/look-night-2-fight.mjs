// The native scout outing, sampled in first person. The rule owns his movement, windup and flamer hit.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {prepareLampLook, pose} from './look-night-1-lamp.mjs';
import {createFootFight, FOOT_FIGHT_RULE, stepFootFight} from '../../src/world/jobs/foot-fight-rule.js';
import {night2Job} from '../../src/world/jobs/night-2.js';
import {NIGHT_2_SITES} from '../../src/world/jobs/night-2-sites.js';

export async function run(context) {
  const call = (fn, ...args) => context.evaluate('(' + fn.toString() + ')(...' + JSON.stringify(args) + ')');
  const {foes, lamp, entries, maxHealth} = await prepareLampLook(context);
  await call(pose, 'strike-ready', createFootFight(foes), lamp, entries, maxHealth, FOOT_FIGHT_RULE.lamp.deadline);
  const edge = await call(() => {
    const mark = document.querySelector('.combat-foot-reticle.can-strike i');
    return mark && getComputedStyle(mark).boxShadow;
  });
  if (!edge?.includes('rgb(40, 20, 11)')) throw Error('The orange mark needs its dark border');
  await context.screenshot('ready-on-pale-face');

  const job = night2Job(29), step = job.steps.find(item => item.id === 'scout');
  const pump = NIGHT_2_SITES.pump.position;
  step.footStart = {x: pump.x + 1.5, z: pump.z + 3.2, heading: Math.PI};
  job.steps = [step, ...job.steps.filter(item => item !== step)];
  await call(job => {
    const app = window.__qaApp; app.returnToYard();
    if (!app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job}))
      throw Error('The scout outing did not start');
    app.setFootCamera('first-person');
  }, job);
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.arena.worldJob.actors.some(actor=>actor.id==='night-2-scout')", 'the scout');

  const setup = await call(async () => {
    const app = window.__qaApp, {state,course} = app.duel;
    const world = state.arena.worldJob, scout = world.actors.find(actor => actor.id === 'night-2-scout');
    app.stop(); state.status = 'racing'; state.paused = false; state.onFoot = true;
    // The preceding whistle sets Night 2 to night in an ordinary outing.
    world.night2.night = true; world.night2.camera = null;
    document.querySelector('[data-world-map-close]')?.click();
    const paint = () => { app.onFrame(state); window.__render.renderFrame(); };
    const focus = (distance, side = 0) => {
      const x = scout.x + side, z = scout.z + distance, near = course.nearest(x,z);
      Object.assign(state.fighter, {x, z, y: scout.y, groundY: scout.y, yaw: Math.atan2(scout.x - x, scout.z - z), pitch: -.08,
        s: near.s, lateral: near.lateral, airHeight: 0});
      paint();
    };
    const audio = app.audio;
    audio.setMuted(false); audio.setPaused(false); audio.unlock(); await audio.context.resume();
    const output = audio.context.createMediaStreamDestination();
    audio.buses.impacts.connect(output);
    const rec = new MediaRecorder(output.stream), chunks = [];
    rec.ondataavailable = e => chunks.push(e.data);
    const recorded = new Promise(resolve => rec.onstop = () => {
      const file = new FileReader();
      file.onload = () => resolve(file.result.split(',')[1]);
      file.readAsDataURL(new Blob(chunks, {type: rec.mimeType}));
    });
    window.scoutLook = {scout, focus, paint, rec, recorded, world, state};
    focus(3.7);
    const started = performance.now();
    while (performance.now() - started < 4500) {
      await new Promise(requestAnimationFrame); window.__render.renderFrame();
    }
    for (let i = 0; i < 44; i++) app.advance(1/120);
    focus(3.2);
    return {walked: scout.walkedMetres, onFoot: state.onFoot, weapon: state.footWeapons.selected};
  });
  if (!setup.walked || setup.weapon !== 'hand-flamer') throw Error('Scout or loaned flamer missing: ' + JSON.stringify(setup));
  await context.waitFor("(()=>{window.__render.renderFrame();return window.__render.scene.getObjectByName('First-person hands and gear')?.userData.assetStatus==='ready'})()", 'first-person gear');
  await context.screenshot('scout-walk');
  const windup = await call(() => {
    const app = window.__qaApp, {world,scout,focus,paint} = window.scoutLook;
    focus(1.04);
    for (let i=0; i<350; i++) {
      app.advance(1/120);
      const strike = world.night2.footFight?.men[scout.id]?.strike;
      if (strike != null && strike < .12) { focus(1.85, -1.1); paint(); return strike; }
    }
    return null;
  });
  if (windup == null) throw Error('No native scout windup at arm’s reach');
  await context.screenshot('scout-windup');
  // The scout outing lends the flamer. Sample the brand ending separately using the real
  // shared rule and the same live scout, without replacing the outing's weapon or its outcome.
  const target = await call(() => {
    const {x,y,z,id,footFightKind} = window.scoutLook.scout;
    return {id, kind: footFightKind, position: {x,y,z}};
  });
  let fight = createFootFight([target]), blow;
  const near = {...target.position, z: target.position.z + 1.3};
  for (let i=0; i<4 && !blow; i++) {
    const next = stepFootFight(fight, {onFoot: true, fighter: {position: near, yaw: Math.PI, health: 100},
      brandSeconds: 30, brandSwing: true, ashMen: [target]}, {}, .61);
    fight = next.state; blow = next.events.find(event => event.type === 'footEnemyDown');
  }
  if (!blow) throw Error('The shared brand rule did not put the scout down');
  await call(event => {
    const {scout,world,state,focus,paint} = window.scoutLook;
    window.scoutLook.original = {health:scout.health, knockedDown:scout.knockedDown, fellAt:scout.fellAt};
    Object.assign(scout,{health:event.health,knockedDown:true,fellAt:world.clockSec-.65});
    window.scoutLook.reach = world.night2.scoutReach;
    world.night2.scoutReach = null;
    focus(1.15, -1.75); state.fighter.pitch=-.54; paint();
    const stains = window.__render.scene.getObjectByName('Night 2 ground stains');
    if (!stains?.children.some(stain => stain.visible)) throw Error('The fallen scout has no ground mark');
  },blow);
  await context.screenshot('brand-fall-pose');
  await call(() => { const {scout,original,world,reach} = window.scoutLook; Object.assign(scout,original); world.night2.scoutReach = reach; });
  const held = await call(() => {
    const app = window.__qaApp, {state,scout,focus,paint,rec} = window.scoutLook;
    focus(2.7);
    rec.start(); app._footPointer.fire = true;
    let halfway;
    for (let i = 0; i < 200 && !scout.knockedDown; i++) {
      state.fighter.yaw=Math.atan2(scout.x-state.fighter.x,scout.z-state.fighter.z);
      app.advance(1/120);
      if (i===59) halfway=scout.health;
    }
    if (!(halfway>0 && halfway<40)) throw Error('Expected a standing scout halfway through the burn: '+halfway);
    app._footPointer.fire = false;
    paint();
    return {halfway,held: app.fightStop.hit?.kind, cue: app.fightStop.afterSounds?.[0]?.arenaTell?.cue};
  });
  if (held.held !== 'down' || held.cue !== 'night.ash-man.poof') throw Error('Expected the flamer finisher: ' + JSON.stringify(held));
  await context.screenshot('flamer-contact');
  const visible = await call(() => {
    const app = window.__qaApp, {state,paint} = window.scoutLook;
    app.advance(app.fightStop.remaining);
    for (const id of ['fight.boof', 'night.ash-man.poof']) {
      if (!app.audio.mixer?.voices.get(id)?.size) throw Error('No native voice at release for ' + id);
    }
    app.advance(.14); paint();
    const clouds = [];
    window.__render.scene.traverseVisible(node => { if (node.name === 'Enemy landing ash') clouds.push(node); });
    const at = clouds[0]?.children[0].getWorldPosition(window.__render.camera.position.clone());
    return at && {world: at.toArray(), screen: at.project(window.__render.camera).toArray(),
      stage: state.arena.worldJob.job.steps[state.arena.worldJob.job.stepIndex].id};
  });
  if (!visible || Math.abs(visible.screen[0]) > .55 || Math.abs(visible.screen[1]) > .95 || Math.abs(visible.screen[2]) > 1)
    throw Error('The scout cloud is outside the game camera: ' + JSON.stringify(visible));
  await context.screenshot('scout-ash');
  await call(() => { const app=window.__qaApp; app.advance(.6); window.scoutLook.paint(); });
  await context.screenshot('ash-drifting');
  const recording = await call(async () => {
    await new Promise(resolve => setTimeout(resolve, 400));
    const {rec, recorded, scout, state} = window.scoutLook;
    if (!(scout.flameAsh.age > .5) || state.combat.bursts.filter(b => b.fromHandFlamer).length !== 1) throw Error('Ash froze during the closing line');
    rec.stop(); return await recorded;
  });
  const clear = await call(() => {
    const app = window.__qaApp, {scout, state, paint} = window.scoutLook;
    app.advance(.9); paint();
    const visible = [];
    window.__render.scene.traverseVisible(node => { if (node.name === 'Enemy landing ash') visible.push(node); });
    return !visible.length && !state.combat.bursts.includes(scout.flameAsh) && scout.flameAsh.age >= 1.5;
  });
  if (!clear) throw Error('The flamed man or his cloud stayed on screen');
  await context.screenshot('after-the-ash');
  await writeFile(join(context.outputDir,'scout-thump-and-poof.webm'),Buffer.from(recording,'base64'));
  await writeFile(join(context.outputDir,'scout.json'),JSON.stringify({setup,windup,held,visible},null,2));
}
