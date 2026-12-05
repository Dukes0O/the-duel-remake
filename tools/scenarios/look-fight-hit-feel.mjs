// Frame strips from the ordinary lamp and scout scenes, sampled at fixed presentation times.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {prepareLampLook, pose} from './look-night-1-lamp.mjs';
import {createFootFight, FOOT_FIGHT_RULE} from '../../src/world/jobs/foot-fight-rule.js';
import {NIGHT_2_SITES} from '../../src/world/jobs/night-2-sites.js';
import {night2Job} from '../../src/world/jobs/night-2.js';

export async function run(context) {
  const call = (fn, ...args) => context.evaluate('(' + fn.toString() + ')(...' + JSON.stringify(args) + ')');
  const {foes, lamp, entries, maxHealth} = await prepareLampLook(context);
  await call(async () => {
    const audio = window.__qaApp.audio;
    audio.setMuted(false); audio.setPaused(false); audio.unlock();
    await audio.context.resume();
    const dest = audio.context.createMediaStreamDestination();
    audio.buses.impacts.connect(dest);
    window.hitAudio = {dest};
  });
  async function recordHit(kind, trigger) {
    await context.screenshot(kind + '-before');
    await call(() => {
      const rec = new MediaRecorder(window.hitAudio.dest.stream);
      const chunks = [];
      rec.ondataavailable = e => chunks.push(e.data);
      window.hitAudio.recording = new Promise(resolve => rec.onstop = () => {
        const file = new FileReader();
        file.onload = () => resolve(file.result.split(',')[1]);
        file.readAsDataURL(new Blob(chunks, {type: rec.mimeType}));
      });
      window.hitAudio.rec = rec; rec.start();
    });
    const hit = await call(trigger, kind);
    if (hit !== kind) throw Error('Expected ' + kind + ' from the native rule, got ' + hit);
    await context.screenshot(kind + '-impact');
    if (kind === 'car' || kind === 'down') {
      const pixels = await call(() => {
        const canvas = document.querySelector('#view3d').lastElementChild;
        const ctx = canvas.getContext('2d'), data = ctx.getImageData(0,0,canvas.width,canvas.height).data;
        let count = 0;
        for (let i=0; i<data.length; i+=4) if (data[i]>200 && data[i+1]>62 && data[i+1]<190 && data[i+2]<95) count++;
        return count;
      });
      if (pixels < 120) throw Error('The struck body is outside the ' + kind + ' frame (' + pixels + ' orange pixels)');
    }
    const clocks = await call(() => {
      const app = window.__qaApp, state = app.duel.state, at = state.stageTimeSec;
      const flash = app.fightStop.hit.pictureFrames / 60;
      app.advance(flash);
      app.onFrame(state); window.__render.renderFrame();
      return {at, held: state.stageTimeSec};
    });
    if (clocks.at !== clocks.held) throw Error('Clocks ran during hit stop');
    await context.screenshot(kind + '-hold');
    await call(() => {
      const app = window.__qaApp;
      app.advance(app.fightStop.remaining + 1 / 60);
      app.onFrame(app.duel.state); window.__render.renderFrame();
    });
    await context.screenshot(kind + '-release');
    const data = await call(async () => {
      await new Promise(resolve => setTimeout(resolve, 230));
      window.hitAudio.rec.stop();
      return await window.hitAudio.recording;
    });
    await writeFile(join(context.outputDir, kind + '.webm'), Buffer.from(data, 'base64'));
  }
  for (const [kind, label] of [['brand', 'strike-ready'], ['down', 'strike-downed'], ['hurt', 'strike-wounded']]) {
    await call(pose, label, createFootFight(foes), lamp, entries, maxHealth, FOOT_FIGHT_RULE.lamp.deadline, true);
    await call(kind => {
      const app = window.__qaApp, world = app.duel.state.arena.worldJob;
      if (kind === 'hurt') world.job.stepState.brandAsh.men[world.actors[0].id].strike = 1 / 120;
      app._footPointer.fire = false;
      app.duel.setFighterInput({fire: false});
    }, kind);
    await context.waitFor("(()=>{window.__render.renderFrame();return window.__render.scene.getObjectByName('First-person hands and gear')?.userData.assetStatus === 'ready'})()", 'first-person hands');
    await recordHit(kind, kind => {
      const app = window.__qaApp, state = app.duel.state;
      app._footPointer.fire = kind !== 'hurt';
      app.advance(1 / 120);
      app._footPointer.fire = false;
      app.onFrame(state); window.__render.renderFrame();
      return app.fightStop.active(state) ? app.fightStop.hit.kind : null;
    });
    // Walk the clock past the one-second flash lock before the next independent contact.
    await call(() => { const app = window.__qaApp; app.advance(1.05); });
  }
  const job = night2Job(29), scoutStep = job.steps.find(step => step.id === 'scout');
  job.steps = [scoutStep, ...job.steps.filter(step => step !== scoutStep)];
  await call(job => {
    const app = window.__qaApp; app.returnToYard();
    // The first native outing (9908) rolls ash for this scout. Raider-flight covers the night shells.
    app._arenaSerial = 0;
    if (!app._startArenaFight({venueId:'scablands', mode:'world-job', opponents:0, job})) throw Error('Scout failed to start');
    app.setCamera('hood');
  }, job);
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.arena.worldJob.actors.some(a=>a.id==='night-2-scout')", 'Night 2 scout');
  await call(road => {
    const app = window.__qaApp, {state, course} = app.duel;
    const world = state.arena.worldJob, scout = world.actors.find(a => a.id === 'night-2-scout');
    state.onFoot = false; state.status = 'racing'; state.paused = false; world.night2.camera = null;
    const foot = course.nearest(road.x, road.z);
    Object.assign(scout, road, {s: foot.s, lateral: foot.lateral, yaw: Math.PI});
    const near = course.nearest(scout.x, scout.z - 5), at = course.worldAt(near.s,near.lateral);
    Object.assign(state, {s:near.s, prevS:near.s, lateral:near.lateral, prevLateral:near.lateral,
      groundHeight:course.groundAt(near.s,near.lateral).y, speedMph: 18,
      headingError:Math.atan2(scout.x-at.x,scout.z-at.z)-course.at(near.s).heading});
    document.querySelector('[data-world-map-close]')?.click(); app.onFrame(state); window.__render.renderFrame();
  }, NIGHT_2_SITES.gateOutside.position);
  await recordHit('car', () => {
    const app = window.__qaApp, state = app.duel.state;
    for (let i = 0; i < 120 && !app.fightStop.active(state); i++) app.advance(1/120);
    app.onFrame(state); window.__render.renderFrame();
    return app.fightStop.active(state) ? app.fightStop.hit.kind : null;
  });
  await call(() => {
    const app = window.__qaApp; app.keys.ArrowDown = true; app.advance(.55); app.onFrame(app.duel.state); window.__render.renderFrame();
  });
  await context.screenshot('car-flight');
  const landing = await call(() => {
    const app = window.__qaApp, {scene, camera} = window.__render;
    app.keys.ArrowDown = false; app.advance(.58); app.onFrame(app.duel.state); window.__render.renderFrame();
    const burst = app.duel.state.combat.bursts.find(b => b.kind === 'fight-ash');
    const cloud = scene.getObjectByName('Enemy landing ash');
    if (!burst || !cloud) throw Error('Scout did not land in visible ash');
    const at = cloud.children[0].getWorldPosition(camera.position.clone());
    const screen = at.clone().project(camera);
    if (Math.abs(screen.x) > 1 || Math.abs(screen.y) > 1 || screen.z >= 1 || screen.z < -1)
      throw Error('The landing cloud is outside the driver’s view');
    return {burst, drawn: at.toArray(), screen: screen.toArray()};
  });
  await writeFile(join(context.outputDir, 'landing.json'), JSON.stringify(landing));
  await context.screenshot('car-ash');
}
