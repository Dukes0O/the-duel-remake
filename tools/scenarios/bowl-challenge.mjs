// Claude runs this scene on the laptop. The menu-check page supplies memory-only saves.
import assert from 'node:assert/strict';

export async function run(context) {
  await context.navigate('/tools/menu-check.html?flags=titan-bowl,show-night-challenge,story-choices,save-points');
  await context.waitFor(`!!window.__qaApp && !!Object.getOwnPropertyDescriptor(window, 'localStorage')?.value && window.name.startsWith('__duel_qa_tab_v2:')`, 'memory-only test game', 60000);
  assert.ok(await context.evaluate(`(async () => {
    const app = window.__qaApp; app.stop();
    if (!app.addPlayer('Bout test').ok) return false;
    const {createLedger} = await import('/src/story/ledger.js');
    const {newOpenRecord} = await import('/src/world/open/open-record.js');
    app.profile.wasteland.discoveredGate = true;
    app.profile.story = {version: 1, ledger: {version: 1, ...createLedger({night: 2, seed: 1989, embers: 3, gas: 8})},
      open: {...newOpenRecord({seed: 1989}), day: {night: 2, seconds: 120}}};
    if (!app._saveProfile()) return false;
    app.cpuDifficulty = 'easy'; window.__boutScrap = app.profile.wasteland.scrap;
    app.start(); return app.startChallengeBout('dace');
  })()`));
  await context.waitFor(`document.querySelector('[data-action="show-night-challenge-begin"]') && document.querySelector('.bowl-result')?.textContent.includes('Dace')`, 'Big Mo introduces the bout', 60000);
  await context.screenshot('bowl-challenge-big-mo-card');
  await context.evaluate(`document.querySelector('[data-action="show-night-challenge-begin"]').click()`);
  await context.waitFor(`(() => {
    const app = window.__qaApp, view = window.__render;
    let trucks = 0; view?.scene?.traverse(node => { if (node.userData?.vehicleKey === 'titan_monster' && node.visible) trucks++; });
    return app.visualReady && trucks >= 2 && app.duel.state.opponents[0]?.bowlChallenge?.id === 'dace';
  })()`, "Dace's truck is drawn in the second lane", 180000);
  await context.screenshot('bowl-challenge-dace-side-by-side');
  assert.ok(await context.evaluate(`(() => {
    const app = window.__qaApp; app.stop(); const duel = app.duel;
    for (let i = 0; i < 120 * 85 && duel.state.status !== 'bowl_break'; i++) {
      const s = duel.state;
      const steer = Math.max(-1, Math.min(1, s.lateral * .28 + (s.headingError || 0) * 1.8));
      duel.setInput(s.airborne ? {throttle: 0, brake: 0, steer: 0, boost: false}
        : {throttle: +(s.speedMph < 36), brake: 0, steer, boost: false}); duel.step(1 / 120);
    }
    for (let i = 0; i < 300; i++) duel.step(1 / 120);
    app.onFrame?.(duel.state); app.start();
    return duel.state.bowlNight?.result?.won === true && app.showNightRun()?.settled?.saved === true;
  })()`), 'a driven bout finishes and saves');
  await context.waitFor(`document.querySelector('[data-action="show-night-challenge-again"]') && document.querySelector('.bowl-result')?.textContent.includes('50 scrap')`, 'the result offers a paid purse and Go again', 30000);
  await context.screenshot('bowl-challenge-result-card');
  assert.ok(await context.evaluate(`(() => {
    const app = window.__qaApp;
    if (app.profile.wasteland.scrap !== window.__boutScrap + 50 || app.profile.bowl.nightsWon.length) return false;
    document.querySelector('[data-action="show-night-challenge-again"]').click();
    return app.duel.state.bowlNight?.challengeOpening === true;
  })()`), 'Go again starts a fresh bout without winning a night');
  await context.waitFor(`document.querySelector('[data-action="show-night-challenge-begin"]')`, 'the rematch opening', 30000);
  assert.ok(await context.evaluate(`(() => {
    const app = window.__qaApp; app.leaveShowNight('menu');
    return app.duel.state.status === 'menu' && app.profile.wasteland.scrap === window.__boutScrap + 50 &&
      app.profile.story.ledger.marks.filter(mark => mark.startsWith('challenge/dace/')).length === 1;
  })()`), 'leaving the rematch preserves the single purse and mark');
}
