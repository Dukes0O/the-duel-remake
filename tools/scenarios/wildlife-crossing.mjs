// WILD-PLENTY look check (docs/HELI_WILDLIFE.md section 3.6, switch wildlife-plenty): the animal that crosses the
// road, seen from the driver's seat on the verge and in the middle of the road, then knocked down into a heap with its
// pool. The race's own loop is stopped and the race's first crossing is put in each phase by hand, where the race
// planned it (fixed play day), so the pictures are the same on every run. The rule itself (when it comes out, the hit,
// the lost speed) is checked without graphics in tools/test-wildlife-crossing.mjs. Memory-only saves, no frame timing.
// Run:
//   node tools/browser-harness.mjs scenario wildlife-crossing

const SIZE = {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false};
const DAY = 20800;   // the play day tools/test-wildlife-crossing.mjs uses
const MENU_READY = `window.__qaApp?.visualReady && !!window.__render && document.querySelector('#view3d')?.dataset.vehicleAsset==='ready'`;
const frames = (count, wait = 30) => `(async () => { for (let i = 0; i < ${count}; i++) { window.__render.renderFrame(); await new Promise(r => setTimeout(r, ${wait})); } })()`;
const STATE = `(() => {
  const st = window.__qaApp.duel.state, animal = st.wildCrossing?.crossings?.[0];
  let root = null, pool = null;
  window.__render.scene.getObjectByName('Wildlife')?.traverse(node => { if (animal && node.name === 'Wildlife crossing ' + animal.index) root = node; });
  root?.parent?.traverse(node => { if (node.name === 'Wildlife blood' && node.visible) pool = {radius: node.userData.radius, x: node.position.x, y: node.position.y, z: node.position.z}; });
  return {animal: animal ? {index: animal.index, species: animal.species, size: animal.size, side: animal.side, raceS: animal.raceS, phase: animal.phase} : null,
    drawn: !!root?.visible, down: !!root && Math.abs(root.rotation.x - Math.PI / 2) < 1e-6,
    at: root ? {x: root.position.x, y: root.position.y, z: root.position.z} : null, pool,
    status: document.querySelector('#view3d').dataset.wildlife ?? ''};
})()`;
const place = (s, lateral = 0) => `(() => { const st = window.__qaApp.duel.state; st.s = ${s}; st.lateral = ${lateral}; st.speedMph = 0; st.headingError = 0; })()`;
const phase = values => `(() => {
  const a = window.__qaApp, animal = a.duel.state.wildCrossing.crossings[0], half = a.duel.course.roadHalfWidthAt(animal.s);
  Object.assign(animal, ${values});
})()`;

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', SIZE);
  await context.navigate('/tools/menu-check.html?flags=wildlife,wildlife-hits,wildlife-plenty');
  await context.waitFor(MENU_READY, 'the menu with more animals and their crossings', 90_000);
  await context.evaluate(`globalThis.__qaWildlifeDay = ${DAY}`);
  await startRace(context);
  const planned = await context.evaluate(STATE);
  if (!planned.animal) throw Error(`The race should have a crossing: ${JSON.stringify(planned)}`);
  const at = planned.animal.raceS;

  // Near enough for its model to load, still in cover: not drawn.
  await context.evaluate(place(at - 140));
  await context.evaluate(frames(40));
  const waiting = await context.evaluate(STATE);
  if (waiting.drawn) throw Error(`In cover it should not be drawn: ${JSON.stringify(waiting)}`);

  // On the verge, looking at the car, from the driver's seat 60 m off.
  await context.evaluate(`(() => { window.__qaApp.cameraMode = 'hood'; })()`);
  await context.evaluate(phase(`{phase: 'looking', look: .2, aim: 0, lateral: animal.side * (half + .8)}`));
  await context.evaluate(place(at - 60));
  await context.evaluate(frames(20));
  const verge = await context.evaluate(STATE);
  if (!verge.drawn) throw Error(`On the verge it should be drawn: ${JSON.stringify(verge)}`);
  await context.screenshot('verge');

  // In the middle of the road, 25 m off.
  await context.evaluate(phase(`{phase: 'crossing', lateral: 0}`));
  await context.evaluate(place(at - 25));
  await context.evaluate(frames(10));
  const crossing = await context.evaluate(STATE);
  if (!crossing.drawn) throw Error(`Crossing it should be drawn: ${JSON.stringify(crossing)}`);
  await context.screenshot('crossing');

  // Hit: left as the race leaves it, thrown on as its size is thrown, then the heap and its pool seen from beside it.
  await context.evaluate(phase(`{phase: 'down', hitBy: 'player', hitAt: window.__qaApp.duel.state.stageTimeSec, crushed: false, push: [1, 0],
    restS: animal.raceS + ({small: 4.5, medium: 1.2, large: .3})[animal.size], restLateral: 0}`));
  await context.evaluate(place(at - 2));
  await context.evaluate(frames(30));
  const hit = await context.evaluate(STATE);
  if (!hit.down || !hit.pool) throw Error(`It should lie on its side with its pool: ${JSON.stringify(hit)}`);
  await context.screenshot('hit-from-seat');
  await context.evaluate(`(() => { window.__qaApp.inspectionCamera = {position: [${hit.at.x} + 4.5, ${hit.at.y} + 2.2, ${hit.at.z} + 3], target: [${hit.at.x}, ${hit.at.y} + .2, ${hit.at.z}]}; })()`);
  await context.evaluate(frames(20));
  await context.screenshot('heap');
  await context.evaluate(`(() => { window.__qaApp.inspectionCamera = null; window.__qaApp.cameraMode = 'chase'; })()`);
  console.log('CROSSING ' + JSON.stringify({day: DAY, animal: planned.animal, pool: hit.pool.radius, status: hit.status}));
}

async function startRace(context) {
  await context.evaluate(`(() => {
    const a = window.__qaApp; a.audio.setMuted?.(true);
    if (!a.player) a.addPlayer('Wildlife QA');
    let index = -1; for (let i = 0; i < 80; i++) if (a.getMenuCourse(i)?.def.id === 'tremblant-woods') { index = i; break; }
    if (index < 0) throw Error('Tremblant Woods not in the menu');
    // A throwaway memory career that owns every course.
    a.profile = {...a.profile, courses: {version: 1, unlocked: Array.from({length: 80}, (_, i) => a.getMenuCourse(i)?.def.id).filter(Boolean)}}; a._saveProfile();
    if (!a.startCampaign({mode: 'timetrial', startStage: index, car: 'falcone_f42', seed: 1989, difficulty: 'casual'})) throw Error('Race start rejected: ' + a.courseAccessMessage);
    document.head.insertAdjacentHTML('beforeend', '<style>details,#overlay{display:none!important}</style>');
    // Only this check moves the car and the animal; traffic stays where the start put it.
    a.stop();
  })()`);
  await context.waitFor(`window.__qaApp.duel.state.status !== 'menu' && window.__qaApp.visualReady`, 'the race is on', 90_000);
}
