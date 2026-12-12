import {advanceNight2Dialogue as advanceDialogue, pageSource as story} from './story-night-2.mjs';

const prepare = () => {
  if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only storage is required.');
  const app = window.__qaApp;
  const name = 'Day 3 QA ' + app.players.players.length;
  if (!app.addPlayer(name).ok) throw Error('Could not create the test player.');
  const ledger = {version: 1, night: 3, seed: 37, stocks: {embers: 2, gas: 0}, words: {walkers: 'Friendly'},
    feud: 'Watching', roadWord: 1, marks: [], made: [], obligations: [], encounters: {}, extraHeatFrom: null, history: []};
  app.profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}, story: {version: 1, ledger}};
  if (!app._saveProfile() || !app.visitWasteland()) throw Error('The test player could not enter the yard.');
};

const roadReady = id => {
  const world = window.__qaApp?.duel.state.arena?.worldJob;
  const step = world?.job.steps[world.job.stepIndex];
  return step?.id === id && world.actors.find(row => row.id === step.actorId)?.position != null;
};

// Land at the far end of the test stretch once its actors and normal escort
// update are visible. The rules still have to report the delivery and advance.
const atLastMarker = () => {
  const world = window.__qaApp.duel.state.arena.worldJob;
  const step = world.job.steps[world.job.stepIndex];
  const truck = world.actors.find(actor => actor.id === step.actorId);
  if (!truck?.position) throw Error('Bess is missing from the running road.');
  const point = step.path.at(-1).position;
  Object.assign(truck, {position: {...point}, pathIndex: step.path.length - 1, pathProgress: 1,
    reachedEnd: true, atDestination: true});
};

const inYard = () => window.__qaApp?.isYardHomeActive();
const savedDawn = () => {
  const {profile, duel} = window.__qaApp;
  return duel.state.status === 'arena_result' && profile.story.ledger.night === 4 &&
    profile.story.ledger.stocks.embers === 5 && profile.story.ledger.marks.includes('paid-ash-toll') &&
    profile.story.open.outingNight === 3 && document.querySelector('.story-dawn button') != null;
};

const showMap = () => {
  const map = document.querySelector('.world-hud-map:not([hidden])');
  return !!map && ['The Girder Bridge', 'The long road, by the ships', 'The South Ford, by night', 'Under the mesa']
    .every(name => map.textContent.includes(name));
};

const closeMap = () => {
  const map = document.querySelector('.world-hud-map:not([hidden])');
  const close = map?.querySelector('[data-world-map-close]');
  if (close) close.click();
  else document.dispatchEvent(new KeyboardEvent('keydown', {code: 'Escape', bubbles: true}));
};

const ride = () => {
  const app = window.__qaApp;
  app.returnToMenu();
  if (app.duel.state.status !== 'menu') throw Error('Could not leave the test road.');
};

const js = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,story-day-3,crew-gear,warlord-cards&harness=story-day-3');
  await context.waitFor(story('ready'), 'memory-only chapter controls', 90000);
  const waitStep = (id, phase) => context.waitFor(story('step', id, phase), id, 90000);
  const advance = (id, n) => advanceDialogue(context, id, 'lines', n);
  const choose = words => context.evaluate(story('choose', words));
  const waitRoad = id => context.waitFor(js(roadReady, id), 'Bess on ' + id, 90000);
  const endRoad = () => context.evaluate(js(atLastMarker));
  const start = async () => {
    await context.evaluate(js(prepare));
    await context.waitFor(js(inYard), 'Scrapdome yard', 90000);
    await context.waitFor(story('control', 'story-day-3'), 'Day 3 next up', 90000);
    await context.evaluate(story('control', 'story-day-3', true));
    await waitStep('forge', 'lines');
  };
  const leaveForge = async way => {
    await advance('forge', 4);
    await waitStep('forge', 'options');
    await context.waitFor(js(showMap), 'four authored ways on the map', 90000);
    await context.evaluate(js(closeMap));
    await choose(way);
    await waitRoad('road-well');
    await endRoad();
  };

  await start();
  await context.screenshot('day-3-forge');
  await advance('forge', 4);
  await waitStep('forge', 'options');
  await context.waitFor(js(showMap), 'four authored ways on the map', 90000);
  await context.screenshot('day-3-four-ways');
  await context.evaluate(js(closeMap));
  await choose('The Girder Bridge');
  await waitRoad('road-well');
  await endRoad();
  await waitStep('meet-bridge', 'lines');
  await context.screenshot('day-3-clinker');
  await advance('meet-bridge', 3);
  await waitStep('meet-bridge', 'options');
  await choose('Pay the toll.');
  await advance('toll-grey', 1);
  await waitRoad('road-bridge');
  await endRoad();
  // DAY-3-SCOUT: the well road's scout was left alone, so Moss calls before the road home (the paid bridge's line first).
  await waitStep('home-radio', 'lines');
  await context.screenshot('day-3-home-radio');
  await advance('home-radio', 4);
  await waitStep('home-radio', 'options');
  await choose('Keep to the road.');
  await waitRoad('road-home');
  await endRoad();
  await waitStep('kiln-count');
  await context.screenshot('day-3-kiln');
  await waitStep('kiln', 'lines');
  await advance('kiln', 1);
  await context.waitFor(js(savedDawn), 'Night 3 banked with toll and delivered gas', 90000);

  await context.evaluate(js(ride));
  await start();
  await leaveForge('The long road');
  await waitStep('meet-ships', 'lines');
  await context.screenshot('day-3-imre-lamp');

  await context.evaluate(js(ride));
  await start();
  await leaveForge('The South Ford');
  await advance('meet-ford', 1);
  await waitRoad('road-ford');
  await context.waitFor("!!window.__qaApp.duel.state.arena.worldJob.chapter.lantern", 'Dace’s moving lantern', 90000);
  const fordStarted = await context.evaluate("window.__qaApp.duel.state.stageTimeSec");
  await context.waitFor("window.__qaApp.duel.state.stageTimeSec >= " + (fordStarted + 10), 'ten seconds into the dark ford', 90000);
  await context.screenshot('day-3-ford-lantern');
}
