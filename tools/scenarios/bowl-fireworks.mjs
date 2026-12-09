// BOWL-FIREWORKS: the last event of a night won in insane mode, in the production UI with memory-only saves: shells
// over the Bowl with a clear screen, then the same show behind the night's results card.
import assert from 'node:assert/strict';
import {createSideBySideDriver, page} from './bowl-night-pay.mjs';

const start = `(() => { const app = window.__qaApp;
  if (!app.setShowNightInsane(true)) throw Error('Insane mode would not turn on');
  if (!app._bowl._launchBowlNight(1, {cpuDifficulty: 'easy', eventIndex: 2})) throw Error('Night 1 would not start');
  const drive = (${createSideBySideDriver.toString()})();
  app._driveAutopilot = function () { if (this.duel.state.status === 'racing') this.duel.setInput(drive(this.duel)); };
  app.autopilot = true;
  app.start();
  return true; })()`;
const won = `(() => window.__qaApp.duel.state.bowlNight?.phase === 'complete')()`;
const since = seconds => `(() => { const night = window.__qaApp.duel.state.bowlNight;
  return !!night && night.clock - night.resultAt >= ${seconds}; })()`;
const clear = `(() => !document.querySelector('.bowl-result'))()`;
const card = `(() => !!document.querySelector('[data-bowl-result="night"]'))()`;
const stars = `(() => { const points = window.__render?.scene.getObjectByName('Bowl fireworks');
  return !!points?.visible && points.geometry.drawRange.count > 100; })()`;
const picture = async (context, name) => { await context.evaluate(page.frame); await context.screenshot(name); };

export async function run(context) {
  await context.navigate('/tools/menu-check.html?flags=titan-bowl,bowl-insane');
  await context.waitFor(page.ready, 'isolated test game', 60000);
  await context.evaluate(page.enter);
  await context.evaluate(start);
  await context.waitFor(page.drawn, 'the Bowl is drawn', 120000);
  await context.waitFor(won, 'the night is won', 180000);
  await context.waitFor(since(2), 'two seconds of fireworks', 30000);
  assert.ok(await context.evaluate(clear), 'the results card holds back');
  assert.ok(await context.evaluate(stars), 'shells are bursting');
  await picture(context, 'bowl-fireworks-clear');
  await context.waitFor(card, 'the night results', 30000);
  await context.waitFor(since(5.5), 'the show goes on', 30000);
  assert.ok(await context.evaluate(stars), 'shells burst behind the card');
  await picture(context, 'bowl-fireworks-results');
  await context.waitFor(since(8), 'near the end of the show', 30000);
  await picture(context, 'bowl-fireworks-late');
  assert.deepEqual(context.issues, [], 'no page error');
}
