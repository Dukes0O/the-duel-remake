// VEHICLE-LOAD-NO-HANG: a car model that will not load must never freeze the game. This scenario fails the Falcone
// Heritage's model file on purpose (every request for it is answered "404 Not Found" inside the page, so no real request
// goes out and memory-only storage is kept), then starts an ordinary race on the first course against a Heritage rival.
// The player's own car is the Falcone F42, which is built in code and always ready. The race must come off the
// "PREPARING THE ROAD" veil, count down and run: the rival is drawn as the plain stand-in body, the model was asked for
// twice (the first try and one retry), and the failure is written to the console as a warning.
//
// The waits are on the game's own clock, not on real time, because a computer drawing in software (the cloud's) runs the
// game at about a tenth of its speed. The picture quality is set to performance, as the smoke run does, for the same reason.
//
// Before the card, the renderer waited for the failed model for good: the veil stayed up and the countdown never ended.
const entry = '/tools/menu-check.html';
const MODEL = '/assets/models/car-concept.glb';

// Runs in the page before the game loads. It answers the model's requests with a 404 and counts them.
export const failModel = `(() => {
  const model = ${JSON.stringify(MODEL)}, realFetch = window.fetch.bind(window);
  window.__failedModelLoads = 0;
  window.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input?.url ?? String(input);
    if (new URL(url, location.href).pathname === model) {
      window.__failedModelLoads++;
      return Promise.resolve(new Response('missing on purpose', {status: 404, statusText: 'Not Found'}));
    }
    return realFetch(input, init);
  };
})();`;

const menuReady = `document.readyState === 'complete' &&
  !!document.querySelector('#stage.in-menu') &&
  !!document.querySelector('#view3d canvas') &&
  document.querySelector('#view3d').dataset.vehicleAsset === 'ready' &&
  !document.querySelector('#start-engine').disabled &&
  !!Object.getOwnPropertyDescriptor(window, 'localStorage')?.value && !!window.__qaApp`;

export const startRace = `(() => window.__qaApp.startCampaign({car: 'falcone_f42', startStage: 0,
  rival: {car: 'falcone_heritage', driverId: 'club', upgradeLevel: 0}}) !== false)()`;

// The veil is down, the countdown is over and the race is on.
export const raceRunning = `(() => {
  const veil = document.querySelector('#renderer-loading'), state = window.__qaApp?.duel.state;
  return !!veil && veil.hidden && document.querySelector('#countdown').hidden &&
    document.querySelector('#overlay').dataset.status === 'racing' && state?.status === 'racing' && state.stageTimeSec > 0;
})()`;

export const readClock = `(() => {
  const state = window.__qaApp.duel.state, host = document.querySelector('#view3d');
  return {status: state.status, clock: state.stageTimeSec, rival: state.rival?.car,
    veilHidden: document.querySelector('#renderer-loading').hidden, errorHidden: document.querySelector('#renderer-error').hidden,
    standIns: host.dataset.vehicleStandIns || '', tries: window.__failedModelLoads};
})()`;

const performance = `(() => {
  const select = document.querySelector('#graphics-quality');
  select.value = 'performance';
  select.dispatchEvent(new Event('change', {bubbles: true}));
  return true;
})()`;

export async function run(context) {
  await context.command('Page.addScriptToEvaluateOnNewDocument', {source: failModel});
  await context.navigate(entry);
  await context.waitFor(menuReady, 'menu, renderer and memory storage', 60_000);
  await context.evaluate(performance);
  await new Promise(done => setTimeout(done, 1200));
  await context.waitFor(`document.querySelector('#graphics-quality')?.value === 'performance' && (${menuReady})`, 'performance pictures', 60_000);
  const before = await context.evaluate('window.__failedModelLoads');
  if (before !== 0) throw Error(`The menu asked for the Heritage model ${before} times before the race; the check needs it untouched.`);

  if (!await context.evaluate(startRace)) throw Error('The race against a Heritage rival did not start.');
  // Before the card this wait timed out: the veil said PREPARING THE ROAD and the countdown stood still.
  try { await context.waitFor(raceRunning, 'veil lifted and the race running with the rival model missing', 120_000); }
  catch (error) {
    const seen = await context.evaluate(`({...${readClock}, veil: document.querySelector('#renderer-loading').textContent.trim(),
      countdown: window.__qaApp.duel.state.countdown})`);
    await context.screenshot('race-held-by-missing-model');
    throw Error(`${error.message} The page showed ${JSON.stringify(seen)}.`);
  }
  const first = await context.evaluate(readClock);
  // The go keeps running: another second on the race clock, with nothing over the picture.
  try { await context.waitFor(`window.__qaApp.duel.state.stageTimeSec > ${first.clock + 1}`, 'one more second on the race clock', 60_000); }
  catch (error) { throw Error(`The race clock did not run: ${JSON.stringify({first, later: await context.evaluate(readClock)})}`); }
  const later = await context.evaluate(readClock);
  if (!later.veilHidden || !later.errorHidden) throw Error(`A veil or error is over the race: ${JSON.stringify(later)}`);
  if (later.rival !== 'falcone_heritage') throw Error(`The rival is not the Heritage: ${later.rival}`);
  if (!later.standIns.split(' ').includes('falcone_heritage')) throw Error(`The rival is not drawn as a stand-in: ${JSON.stringify(later)}`);
  if (later.tries !== 2) throw Error(`The model should be asked for twice (one try and one retry), not ${later.tries} times.`);
  const warned = context.warnings.filter(line => line.includes('Falcone Heritage') && line.includes('stand-in'));
  if (warned.length !== 1) throw Error(`The failure should be written to the console once, not ${warned.length} times: ${JSON.stringify(context.warnings)}`);
  // The runner counts any console warning as a failure; this one is the point of the scenario and was just checked, so it leaves the report.
  for (let at = context.warnings.length - 1; at >= 0; at--) if (context.warnings[at] === warned[0]) context.warnings.splice(at, 1);
  await context.screenshot('race-with-stand-in-rival');
  console.log(`Race ran with the Heritage model missing: clock ${first.clock.toFixed(1)} s to ${later.clock.toFixed(1)} s, ${later.tries} tries, stand-ins "${later.standIns}". Console: ${warned[0]}`);
}
