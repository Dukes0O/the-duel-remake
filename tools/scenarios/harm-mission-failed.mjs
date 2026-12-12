import {readFileSync} from 'node:fs';

const fixture = JSON.parse(readFileSync(new URL('../fixtures/saves/27-story-save-point.json', import.meta.url))).storage;
const playersKey = Object.keys(fixture).find(key => fixture[key]?.activePlayerId);
const entry = '/tools/menu-check.html?flags=story-choices,save-points,people-harm';

export async function run(context) {
  await context.command('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 'no-preference'}]});
  await context.navigate(entry);
  await context.waitFor('window.__qaApp?.visualReady === true', 'the native game', 90_000);
  await context.evaluate(`(() => {
    const app = window.__qaApp, duel = app.duel, key = ${JSON.stringify(playersKey)};
    const proofStyle = document.createElement('style');
    proofStyle.textContent =
      '.qa-temporary-saves, details:has(> #performance-results) { display: none !important; }' +
      '.mission-failed, .mission-failed-content { animation-play-state: paused !important; }';
    document.head.append(proofStyle);
    for (const [name, value] of Object.entries(${JSON.stringify(fixture)})) localStorage.setItem(name, JSON.stringify(value));
    if (!app.selectPlayer(${JSON.stringify(fixture[playersKey].activePlayerId)})) throw Error('The memory career was not selected.');
    if (!app.visitWasteland()) throw Error('The memory career did not enter the Wasteland.');
    app.advance(8);
    if (!app.startOpenRoam() || !app.chooseOpenRoamReturn('saved')) throw Error('The memory career did not reopen its save.');
    return true;
  })()`);
  // OPEN-ROAM-TIN-COOK: the game does not step while the Scablands it has just started to draw is loading, so the
  // outing's people are placed only once it is drawn; a scene that went on at once found no one in Tin Town.
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.arena?.worldJob?.definition?.id === 'open-roam' && " +
    "window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus === 'ready'", 'the open land drawn', 90_000);
  await context.evaluate(`(() => {
    const app = window.__qaApp, duel = app.duel, key = ${JSON.stringify(playersKey)};
    app.advance(4);
    const state = duel.state, job = state.arena.worldJob, cues = [];
    duel.onChange((_state, event) => {
      if (event.peopleHarmMissionFailed) cues.push(event.arenaTell?.cue);
    });
    window.__harmProof = {before: localStorage.getItem(key), save: job.savePointVisit.id, cues};
    for (const personId of ['tin-cook', 'auntie-solder']) {
      const person = job.storyPeople.find(actor => actor.id === personId);
      if (!person) throw Error('Missing ' + personId);
      for (let i = 0; i < 3; i++) {
        duel.emit({personInjured: {personId, cause: 'blast', item: 'rpg', damage: 40,
          at: state.stageTimeSec, position: person.position}});
        duel.step(1 / 120);
      }
    }
    if (job.peopleHarm.killings !== 1 || !job.peopleHarm.warned) throw Error('The outing never earned its unsaved warning.');
    return true;
  })()`);

  await context.waitFor("!!document.querySelector('.mission-failed')", 'the failed-mission result', 30_000);
  const frame = ms => context.evaluate(`(async () => {
    const panel = document.querySelector('.mission-failed'), content = panel.querySelector('.mission-failed-content');
    for (const node of [panel, content]) for (const animation of node.getAnimations()) {
      animation.pause(); animation.currentTime = ${ms};
    }
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return {color: getComputedStyle(panel).backgroundColor, opacity: getComputedStyle(content).opacity,
      heading: content.querySelector('h2').textContent, actions: [...panel.querySelectorAll('button')].map(button => button.textContent.trim()),
      cues: window.__harmProof.cues};
  })()`);
  const first = await frame(45);
  if (first.color !== 'rgb(57, 13, 16)' || first.opacity !== '0') throw Error('The screen did not start dark red.');
  await context.screenshot('01-dark-red');
  const middle = await frame(450);
  if (middle.color === 'rgb(57, 13, 16)' || middle.color === 'rgb(40, 40, 40)') throw Error('The failure screen did not fade.');
  const final = await frame(960);
  if (final.color !== 'rgb(40, 40, 40)' || final.opacity !== '1' ||
      final.heading !== 'You have failed your mission.' || final.actions.join() !== 'Restart from the last save' ||
      final.cues.join() !== 'world.harm.mission-failed') throw Error('Wrong failure text, action or cue: ' + JSON.stringify(final));
  await context.screenshot('02-grey-failure');

  await context.evaluate(`document.querySelector('.mission-failed [data-action="world-job-retry"]').click()`);
  await context.waitFor(`window.__qaApp.duel.state.status === 'racing' && !document.querySelector('.mission-failed')`,
    'restart at the same saved stop', 45_000);
  const restarted = await context.evaluate(`(() => {
    const {before, save} = window.__harmProof, job = window.__qaApp.duel.state.arena.worldJob;
    return {sameStop: job.savePointVisit?.id === save, sameBytes: localStorage.getItem(${JSON.stringify(playersKey)}) === before,
      forgotten: !job.peopleHarm?.warned && !job.peopleHarm?.killings, citizen: job.storyPeople.some(person => person.id === 'tin-cook')};
  })()`);
  if (Object.values(restarted).some(value => value !== true)) throw Error('Restart carried consequences: ' + JSON.stringify(restarted));
  await context.screenshot('03-last-save');

  await context.evaluate(`(() => {
    const {duel} = window.__qaApp, {state} = duel;
    const person = state.arena.worldJob.storyPeople.find(actor => actor.id === 'auntie-solder');
    if (!person) throw Error('Missing main character after restart.');
    for (let i = 1; i <= 3; i++) {
      duel.emit({personInjured: {personId: person.id, cause: 'blast', item: 'rpg', damage: 40,
        at: i, position: person.position}});
      duel.step(1 / 120);
    }
    return true;
  })()`);
  await context.waitFor("!!document.querySelector('.mission-failed')", 'the second failed outing', 30_000);
  await context.evaluate(`(() => {
    localStorage.setItem(${JSON.stringify(playersKey)}, '{');
    document.querySelector('.mission-failed [data-action="world-job-retry"]').click();
    return true;
  })()`);
  await context.waitFor("!!document.querySelector('.mission-failed [data-action=arena-yard]')",
    'the yard action after a refused restart', 10_000);
  const refused = await context.evaluate(`(() => {
    const panel = document.querySelector('.mission-failed');
    return {refusal: panel.querySelector('[role=status]').textContent,
      actions: [...panel.querySelectorAll('button')].map(button => button.textContent.trim())};
  })()`);
  if (refused.refusal !== 'The last save is unavailable. Try again.' ||
      refused.actions.join() !== 'Restart from the last save,Back to the yard') throw Error('Wrong refused-restart actions.');
  await context.screenshot('04-refused-restart');
  await context.evaluate(`document.querySelector('.mission-failed [data-action="arena-yard"]').click()`);
  await context.waitFor("window.__qaApp.isYardHomeActive() && !document.querySelector('.mission-failed')",
    'the yard after a refused restart', 30_000);
  const yard = await context.evaluate(`(() => ({
    yardSaveUntouched: localStorage.getItem(${JSON.stringify(playersKey)}) === '{',
    ownerPreserved: window.__qaApp.player.id === ${JSON.stringify(fixture[playersKey].activePlayerId)}
  }))()`);
  if (!yard.yardSaveUntouched || !yard.ownerPreserved) throw Error('Returning to the yard changed the refused career.');
  await context.screenshot('05-back-to-yard');
}
