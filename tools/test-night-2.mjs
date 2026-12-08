import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group, PerspectiveCamera, Texture, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {night2LightBlend} from '../src/world-job-camera.js';
import {worldHudModel, worldMapFrame} from '../src/world/world-hud.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import {App} from '../src/app.js';
import {yardHomeScreen} from '../src/screen-yard-home.js';
import {pageFunctions, pageSource} from './scenarios/story-night-2.mjs';
import {Duel} from '../src/game.js';
import {namedThrow, bankHearth, createLedger} from '../src/story/ledger.js';
import {NIGHT_2_CHOICES, NIGHT_2_RIDER_LINES, NIGHT_2_SCENES, night2Count} from '../src/story/scenes/night-2.js';
import {validateTalkScene, startTalk, actOnTalk, talkScreen} from '../src/story/talk.js';
import {NIGHT_2_GETAWAY_METRES, enterNight2Step, night2Job, night2Odds, night2Opening, watchNight2Riders} from '../src/world/jobs/night-2.js';
import {NIGHT_2_SITES as sites} from '../src/world/jobs/night-2-sites.js';
import {savedLedger} from '../src/story/ledger-save.js';
import {settleNight2} from '../src/story/night-2-save.js';
import {createScablandsScene, SCABLANDS_ASSETS} from '../src/world/scablands-scene.js';
import {syncScene} from '../src/scene-systems.js';
import {scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {sees} from '../src/world/scablands-ways.js';
import {sweepObstacle} from '../src/collision.js';
import {applyArmorDamage} from '../src/combat-armor.js';
import {worldPose} from '../src/arena/arena-floor.js';
import {FOOT_FIGHT_RULE} from '../src/world/jobs/foot-fight-rule.js';
import {settleNight2Knockout} from '../src/world/jobs/night-2-fight.js';
import {RIDER_RULE} from '../src/world/jobs/rider-rule.js';
import {createCombatHud} from '../src/combat-hud.js';
import {createHudScreen, worldKnockoutFade} from '../src/screen-hud.js';
import {arenaPauseScreen} from '../src/screen-arena.js';
import {selectFirstPersonPresentation} from '../src/first-person-presentation.js';
import {createFirstPersonGear} from '../src/first-person-gear.js';
import {missionNotes} from '../src/story/mission-board.js';
import {placeWashSurroundReview, startWashSurroundReview} from './night-2-wash-review.js';
import {PLAYERS_KEY, createPlayer, loadPlayers, replacePlayerProfile, savePlayers, selectPlayer} from '../src/progression.js';

// Rell's hidden follow-up never leaves an empty key between questions and answers.
{
  const scene = NIGHT_2_SCENES.gate;
  let state = startTalk(scene);
  const options = () => {
    while (state.phase !== 'options') state = actOnTalk(scene, state, {type: 'advance'}).state;
    const page = talkScreen(scene, state);
    assert.deepEqual(page.options.map((option, i) => option.number ?? i + 1), page.options.map((_, i) => i + 1));
    return page;
  };
  const initial = options();
  assert.equal(initial.options.length, 7, 'three questions lead straight into four answers');
  state = actOnTalk(scene, state, {type: 'select', index: 2}).state;
  assert.equal(options().options.length, 8, 'asking about Dace opens a fourth question with consecutive answers');
  // FOOT-BOXES-ASIDE (Kyle, 7 December 2026): the route rows leave the middle of the view for the way column at the right edge.
  const css = await readFile(new URL('../src/combat-hud.css', import.meta.url), 'utf8');
  const hud = await readFile(new URL('../src/combat-hud.js', import.meta.url), 'utf8');
  const ways = hud.match(/<div class="combat-foot-ways"[^>]*>([\s\S]*?)<div class="combat-foot-kit">/)?.[1] ?? '';
  assert.match(ways, /class="combat-foot-car combat-foot-town"[\s\S]*class="combat-foot-car combat-foot-town night-2-alternative-route"/,
    'both chase routes are rows of the way column, each on its own line');
  // BOXES-ASIDE-ALL: Night 2 shows the Scablands map, so the column stands at the right edge under its map key (in races
  // and arenas it stands at the upper left, where their right edge holds the clock and the standings).
  const column = css.match(/#stage:has\(> \.world-hud:not\(\[hidden\]\)\) \.combat-upgraded-hud\.on-foot \.combat-foot-ways\{([^}]*)\}/)?.[1] ?? '';
  assert.match(column, /left:auto;right:\d+px;top:\d+px/, 'the way column stands at the right edge, under the map key');
  assert.doesNotMatch(css, /\.combat-foot-(town|car|ways|kit|action|gear)[^{]*\{[^}]*left:50%/,
    'no on-foot row or panel is centred on the screen');
}

const seedFor = (name, chance, outcome) => {
  for (let seed = 1; seed < 10_000; seed++)
    if (namedThrow(createLedger(night2Opening(seed)), name, chance) === outcome) return seed;
  throw new Error('No seed for ' + name);
};
const theftSeed = seedFor('night-2/dace-steals', .5, true);
const giftSeed = seedFor('night-2/dace-steals', .5, false);
const refusesSeed = seedFor('night-2/clinker-offer', .5, true);
const goesSeed = seedFor('night-2/clinker-offer', .5, false);
const flags = {enabled: id => ['hidden-road', 'story-choices', 'crew-gear', 'warlord-cards'].includes(id)};

function chapter(seed, startedDuel, embers, belt = false) {
  const duel = startedDuel ?? new Duel({seed, featureFlags: {enabled: id => flags.enabled(id) || belt && id === 'belt'}});
  const cues = [];
  duel.onChange((_state, event) => { if (event.arenaTell) cues.push(event.arenaTell.cue); });
  if (!startedDuel) {
    duel.state.wastelandGateDiscovered = true;
    assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42', seed,
      opponents: [], job: night2Job(seed, {saved: embers === undefined ? null : createLedger({...night2Opening(seed), embers})})}));
  }
  const world = duel.state.arena.worldJob;
  const view = world.night2;
  duel.state.countdown = 0;
  const tick = (n = 1) => { for (let i = 0; i < n; i++) duel.step(1 / 60); };
  const stage = () => world.job.steps[world.job.stepIndex]?.id;
  const screen = () => world.job.stepState.screen;
  const send = action => { assert(duel.talkInput(action, screen())); tick(); };
  const say = words => {
    if (!screen()) tick();
    while (screen()?.phase !== 'options') send({type: 'advance'});
    const index = screen().options.findIndex(option => option.words === words);
    assert(index >= 0, 'Missing option: ' + words);
    send({type: 'select', index});
  };
  const advance = next => {
    for (let i = 0; i < 20 && stage() !== next; i++) {
      if (!screen()) tick();
      else {
        assert.notEqual(screen().phase, 'options', 'Must answer at ' + stage());
        send({type: 'advance'});
      }
    }
    assert.equal(stage(), next);
  };
  const follow = (id, limit = 2400) => {
    assert.equal(stage(), id);
    followRoute({duel, stage, view, tick}, id, limit, true);
    duel.setFighterInput({forward: false, sprint: false, lookX: 0});
    assert.notEqual(stage(), id, 'The fighter follows the route through ' + id);
  };
  const approach = (destination, radius, waypoint = () => destination()) => {
    const fighter = duel.state.fighter;
    for (let frame = 0; frame < 2400; frame++) {
      const target = destination();
      if (Math.hypot(fighter.x - target.x, fighter.z - target.z) <= radius) {
        duel.setFighterInput({forward: false, sprint: false, lookX: 0});
        return;
      }
      pointAt(duel, waypoint(), {forward: true, sprint: true});
      tick();
    }
    assert.fail('Could not approach ' + JSON.stringify(destination()) + ' from ' + fighter.x + ', ' + fighter.z);
  };
  const openGate = () => {
    tick(2);
    advance('walk-to-gate');
    follow('walk-to-gate');
    tick(2);
    assert.equal(stage(), 'gate');
  };
  const finish = count => {
    if (!screen()) tick();
    assert.equal(screen().line.words, night2Count(Math.max(0, count - 1)).lines[0].words);
    const state = duel.state, fighter = state.fighter;
    const position = fighter ? [fighter.x, fighter.y, fighter.z] : [state.s, state.lateral];
    advance(undefined);
    assert.deepEqual(fighter ? [fighter.x, fighter.y, fighter.z] : [state.s, state.lateral], position,
      'The closing camera cut leaves the player where they were');
    assert.equal(duel.state.arena.result.winnerId, 'player');
    assert.equal(view.ledger.night, 3);
    assert.deepEqual(view.bank, {burned: Math.min(1, count), needed: 1});
    assert.equal(view.page.embers, Math.max(0, count - 1));
    assert.equal(Object.hasOwn(view.page, 'feud'), false);
  };
  return {duel, world, view, tick, stage, screen, say, advance, follow, approach, openGate, finish, cues};
}

for (const scene of Object.values(NIGHT_2_SCENES)) validateTalkScene(scene);
for (const id of ['town.gate.bell', 'night.whistle', 'luck.kind', 'luck.unkind'])
  assert.equal(SOUND_BANK[id].flag, 'story-choices');
assert.notDeepEqual(SOUND_BANK['luck.kind'].layers, SOUND_BANK['luck.unkind'].layers);
assert.equal(bankHearth(createLedger(night2Opening(9))).needed, 1);
const opening = chapter(giftSeed);
opening.openGate();
assert(opening.cues.includes('town.gate.bell'));
assert.equal(opening.world.storyPeople.filter(person => person.cart).length, 4);
assert.equal(opening.world.storyPeople.length, 13);
assert.equal(opening.world.storyPeople.find(person => person.id === 'wim').seat, 'handcart');
const pose = JSON.parse(await readFile(new URL('./art/story-plates/night-2-pose.json', import.meta.url)));
const matchesPose = (point, relative) => {
  for (const [index, axis] of ['x', 'y', 'z'].entries())
    assert(Math.abs(point[axis] - pose.gateWorld[index] - relative[index]) < 1e-8, 'Gate staging ' + axis);
};
for (const {id, action, position, yaw} of pose.people) {
  const person = opening.world.storyPeople.find(person => person.id === id);
  matchesPose(person.position, position);
  assert.equal(person.action, action);
  assert.equal(person.yaw, yaw);
}
for (const {owner, axle, yaw} of pose.carts) {
  const {cart} = opening.world.storyPeople.find(person => person.id === owner);
  matchesPose(cart, axle);
  assert.equal(cart.yaw, yaw);
}
const camera = opening.view.camera;
const project = (camera, point) => {
  const lens = new PerspectiveCamera(camera.fov, 1280 / 720, .15, 2400);
  lens.position.copy(camera.position);
  lens.lookAt(new Vector3(camera.target.x, camera.target.y, camera.target.z));
  lens.updateMatrixWorld(true);
  return new Vector3(point.x, point.y, point.z).project(lens);
};
assert.equal(opening.screen()?.options?.length ?? 0, 0);
const feetLine = Math.max(...opening.world.storyPeople
  .filter(person => pose.people.some(item => item.id === person.id))
  .map(person => (1 - project(camera, person.position).y) * 360));
assert(feetLine < 608, 'At 1280×720 the bottom 112 px clear the approved cast');
for (const id of ['rell', 'dace', 'wim']) {
  const person = opening.world.storyPeople.find(person => person.id === id);
  const feet = project(camera, person.position), head = project(camera, {...person.position, y: person.position.y + person.height});
  assert(Math.abs(feet.x) < .9 && Math.abs(head.x) < .9 && Math.abs(head.y) < .95 && feet.z > 0 && feet.z < 1);
  assert((head.y - feet.y) * 360 >= 65, `${id} is at least 65 pixels tall in the gate talk`);
}
const hearthLook = chapter(giftSeed);
for (const point of [sites.hearth.position, {...sites.auntie.position, y: sites.auntie.position.y + 1.7}]) {
  const projected = project(hearthLook.view.camera, point);
  assert(Math.abs(projected.x) < .9 && Math.abs(projected.y) < .9,
    'The hearth shot contains the fire and Auntie');
}
assert.equal(night2LightBlend(0, true, 1), .25);
assert.equal(night2LightBlend(.25, true, 1), .5);
assert.equal(night2LightBlend(.5, true, 2), 1);
assert.equal(night2LightBlend(1, false, 2), .5);
console.log(`Gate cast feet at/before pixel ${feetLine.toFixed(1)} of 720; hearth and Auntie both in frame; four-second dusk blend.`);
opening.say(NIGHT_2_CHOICES[0].words);
assert.deepEqual([opening.view.ledger.stocks.embers, opening.view.ledger.words.walkers, opening.view.ledger.roadWord],
  [3, 'Friendly', 1]);
opening.advance('salt');
assert(opening.cues.includes('luck.kind'));
opening.advance('close');
opening.finish(3);
assert(opening.view.page.memories.includes('Dace kept a watch nobody asked for.'));
assert.equal(opening.view.ledger.feud, 'Raiding');
const profile = {wasteland: {scrap: 7}};
const saved = settleNight2(profile, opening.view);
assert(saved.ok && saved.changed);
assert.equal(saved.profile.wasteland.scrap, 17);
assert.deepEqual({...savedLedger(saved.profile), version: undefined}, {...opening.view.ledger, version: undefined});
assert.equal(settleNight2(saved.profile, opening.view).profile, saved.profile);
const newer = {story: {version: 7}, wasteland: {scrap: 91}};
assert.equal(settleNight2(newer, opening.view).profile, newer);

const nightScene = createScablandsScene(opening.duel.course, {loadAsset: async path => {
  if (path === SCABLANDS_ASSETS.folk || path.includes('/wasteland/people/') ||
      path.endsWith('/story-walkers.glb') || path.endsWith('/cinder.glb')) {
    const bytes = await readFile(new URL('../public' + path, import.meta.url));
    const loader = new GLTFLoader();
    loader.register(() => ({name: 'TEST_TEXTURE', loadTexture: () => Promise.resolve(new Texture())}));
    return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  }
  const root = new Group();
  if (path === SCABLANDS_ASSETS.bess || path === SCABLANDS_ASSETS.furnace) {
    const vehicle = new Group();
    vehicle.name = path === SCABLANDS_ASSETS.bess ? 'Big Bess gas truck' : "Old Smoke's rolling furnace";
    root.add(vehicle);
  }
  return {scene: root};
}});
assert(await nightScene.ready);
const findScene = (run, name) => {
  syncScene(nightScene.group, run.duel.state);
  return nightScene.group.getObjectByName(name);
};
function checkCampSmoke(run) {
  const fires = findScene(run, 'Walkers’ camp fires');
  assert(fires.visible);
  const smoke = fires.children.map(fire => fire.getObjectByName('Brazier smoke column'));
  assert.equal(smoke.length, 2);
  for (const plume of smoke) {
    assert(plume.visible);
    const {uHeight, uFoot, uTop, uWind, uLean, uDark, uPale, uStrength} = plume.material.uniforms;
    assert(uHeight.value < 5 && uFoot.value < .3 && uTop.value < 1.6 && uFoot.value < uTop.value);
    assert(uLean.value > .3 && uWind.value.length() > .9, 'Small plumes lean with the wind');
    assert(uDark.value.g > .4 && uPale.value.g > uDark.value.g && uStrength.value < .45,
      'Campfire smoke is pale and translucent');
    assert(plume.geometry.attributes.position.count > 24, 'The plume bends over its visible height');
  }
  const seconds = () => smoke.map(plume => plume.material.uniforms.uTime.value);
  const before = seconds();
  assert.notEqual(before[0], before[1]);
  syncScene(nightScene.group, run.duel.state, 0, .5);
  assert(seconds().every((value, index) => value > before[index]));
}

for (const [answer, count, word, mark] of [
  [0, 3, 'Sworn', 'dace-runner'], [1, 2, 'Friendly', 'dace-secret'], [2, 3, 'Wary', 'dace-sent-away'], [null, 1, 'Friendly', null],
]) {
  const run = chapter(theftSeed);
  run.openGate();
  run.say(NIGHT_2_CHOICES[0].words);
  run.advance('theft');
  assert(run.cues.includes('luck.unkind'));
  const {x, y, z} = run.duel.state.fighter;
  run.advance('reach-store');
  assert.deepEqual([run.duel.state.fighter.x, run.duel.state.fighter.y, run.duel.state.fighter.z], [x, y, z]);
  run.follow('reach-store');
  run.tick(2);
  assert.equal(run.stage(), 'chase');
  run.tick();
  assert.equal(run.view.routes.length, 2);
  if (answer === null) {
    let lastSeen, disappeared = false;
    // Observe each simulation tick: Dace can briefly cross a visible gap between two posts.
    for (let i = 0; i < 4800 && run.stage() === 'chase'; i++) {
      run.duel.step(.05);
      const track = run.view.daceTrack;
      if (track?.visible) lastSeen = null;
      else if (track) {
        if (lastSeen) assert.deepEqual(track.position, lastSeen, 'A hidden map mark stays at the last sighting');
        else lastSeen = {...track.position};
        const map = worldMapFrame({state: run.duel.state, course: run.duel.course});
        assert.deepEqual(map.actors.find(actor => actor.id === 'dace')?.position, track.position);
        disappeared = true;
      }
    }
    assert(disappeared, 'Dace disappears behind a solid or beyond sight of the store');
    assert.equal(run.stage(), 'escaped');
    const fires = findScene(run, 'Walkers’ camp fires');
    assert(fires.visible && fires.children.every(fire => fire.visible));
    checkCampSmoke(run);
    const cast = run.world.storyPeople;
    const carts = cast.filter(person => person.cart);
    assert.equal(carts.length, 4);
    const rell = cast.find(person => person.id === 'rell');
    const peopleView = nightScene.group.getObjectByName('Wasteland story people');
    await peopleView.userData.ready;
    assert.ifError(peopleView.userData.loadError);
    syncScene(nightScene.group, run.duel.state);
    const drawnCarts = carts.map(({id}) => peopleView.getObjectByName('story-handcart-' + id));
    assert(drawnCarts.every(cart => cart?.visible));
    const rellDraw = peopleView.getObjectByName('story-person-' + rell.id);
    assert(rellDraw.visible);
    const targets = [rellDraw.getWorldPosition(new Vector3()), ...fires.children.map(fire => fire.position),
      ...drawnCarts.map(cart => cart.getWorldPosition(new Vector3()))];
    for (const target of targets) {
      const image = project(run.view.camera, target);
      assert(Math.abs(image.x) < .9 && Math.abs(image.y) < .9 && image.z > 0 && image.z < 1,
        'Escape camera frames Rell, her fires and all four carts');
    }
    assert.match(run.world.job.steps[run.world.job.stepIndex].scene.lines[0].words, /they've burned away/);
    assert(run.view.ledger.obligations.some(item => item.id === 'walkers-great-favour'));
  } else {
    run.follow('chase');
    run.tick(2);
    assert.equal(run.stage(), 'caught');
    run.say(NIGHT_2_SCENES.caught.choices[answer].words);
    assert(run.view.ledger.marks.includes(mark));
  }
  assert.equal(run.view.ledger.words.walkers, word);
  run.advance('close');
  run.finish(count);
}

// Run the production App mouse handler against the native fighter. The laptop
// scenario additionally dispatches a real CDP mouse press at the canvas.
function withMouse(run, press) {
  const win = new EventTarget(), doc = new EventTarget();
  class Canvas {
    closest(selector) { return selector === '#view3d canvas' ? this : null; }
    requestPointerLock() { doc.pointerLockElement = this; }
  }
  const previous = {window: globalThis.window, document: globalThis.document, Element: globalThis.Element};
  const input = Object.assign(Object.create(App.prototype), {duel: run.duel, _footPointer: {},
    _resetKeyboardInput() {}, _readGamepad() { return {}; }, keys: {}});
  try {
    Object.assign(globalThis, {window: win, document: doc, Element: Canvas});
    input._bindKeys();
    const canvas = new Canvas();
    const mouse = type => {
      const event = new Event(type, {cancelable: true});
      Object.defineProperties(event, {button: {value: 0}, target: {value: canvas}});
      win.dispatchEvent(event);
      return event;
    };
    assert(mouse('mousedown').defaultPrevented && !input._footPointer.fire,
      'The first canvas press only captures the mouse');
    mouse('mouseup');
    assert(mouse('mousedown').defaultPrevented && input._footPointer.fire,
      'The next canvas press reaches the fighter input');
    input._applyInput(1 / 60);
    assert(run.duel.state.fighterInput.fire);
    press();
  } finally {
    input._inputEvents?.abort();
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
}

function pumpFalloff(lamp, radius, intensity) {
  const light = lamp.children.find(object => object.isPointLight);
  assert(light.intensity >= intensity && light.distance >= radius && light.decay === 2,
    'The pump illuminates ground nearby with falloff');
}

for (const stopped of [false, true]) {
  const run = chapter(giftSeed);
  run.openGate();
  run.say(NIGHT_2_CHOICES[1].words);
  assert.equal(run.view.ledger.stocks.embers, 3);
  assert.equal(run.view.ledger.roadWord, 1);
  assert.equal(run.view.ledger.words.walkers, 'Friendly');
  assert(run.view.ledger.obligations.some(item => item.id === 'walkers-watch'));
  run.advance('walk-watch-post');
  run.follow('walk-watch-post');
  run.tick(2);
  run.advance('scout');
  assert(run.cues.includes('night.whistle'));
  if (stopped) {
    const scout = run.world.actors.find(actor => actor.brandAsh);
    const falls = [], impacts = [];
    run.duel.onChange((_state, event) => {
      if (event.footEnemyDown) falls.push(event.footEnemyDown);
      if (event.fightImpact) impacts.push(event.fightImpact);
    });
    run.approach(() => ({x: scout.x, z: scout.z + 3.5}), .35);
    Object.assign(run.duel.state.fighter, {yaw: Math.PI, pitch: 0});
    pumpFalloff(findScene(run, 'Town lamp: pump'), 25, 100);
    assert.equal(findScene(run, 'Night 2 hearth light').visible, true);
    run.tick();
    assert.equal(run.view.scoutReach, 'burn');
    assert.equal(worldHudModel({worldJob: run.world, player: run.duel.state.fighter, onFoot: true}).line,
      'The scout is in reach. Hold the left mouse button to burn him.');
    Object.assign(run.duel.state.fighter, {yaw: Math.PI / 2});
    run.tick();
    assert.equal(run.view.scoutReach, 'turn', 'Near enough but to one side');
    Object.assign(run.duel.state.fighter, {yaw: Math.PI, pitch: -1.2});
    run.tick();
    assert.equal(run.view.scoutReach, 'aim', 'Facing him with the barrel off his chest');
    Object.assign(run.duel.state.fighter, {yaw: Math.PI, pitch: 0});
    withMouse(run, () => {
      const aim=()=>{const f=run.duel.state.fighter;f.yaw=Math.atan2(scout.x-f.x,scout.z-f.z);f.pitch=0;};
      for (let i=0;i<30;i++) {aim();run.tick();}
      assert(Math.abs(scout.health-20)<1e-6 && !scout.knockedDown);
      for(let i=0;i<35 && !scout.knockedDown;i++){aim();run.tick();}
    });
    assert(run.view.scoutBurned && run.view.scoutDowned && scout.knockedDown,
      'The canvas press stops the scout on the spot with the loaned hand flamer');
    assert.equal(scout.health, 0);
    assert.equal(falls.length, 1, 'The look gets one fall event');
    assert.equal(falls[0].cause, 'hand-flamer');
    assert(impacts.some(hit => hit.id === scout.id && hit.kind === 'down' && hit.frames === 8 && hit.cause === 'hand-flamer'));
    assert(scout.flameAsh?.fromHandFlamer);
    assert(run.duel.state.combat.bursts.some(b => b.kind === 'fight-ash' && b.x === scout.x && b.z === scout.z));
    assert.deepEqual(falls[0].position, {x: scout.x, y: scout.y, z: scout.z});
    const frozen = run.duel.state.stageTimeSec;
    const age = scout.flameAsh.age;
    run.tick(12);
    assert(scout.flameAsh.age > age && run.duel.state.stageTimeSec === frozen, 'ash disperses while dialogue freezes the fight');
    assert.equal(run.view.scoutReach, null, 'A fallen scout needs no more fire');
    assert.equal(run.world.job.steps[run.world.job.stepIndex].scene.lines[0].words,
      NIGHT_2_SCENES['scout-burned'].lines[0].words);
    run.duel.setFighterInput({fire: false});
  }
  for (let i = 0; i < 750 && run.stage() === 'scout'; i++) run.tick(7);
  assert.equal(run.stage(), stopped ? 'scout-downed' : 'scout-escaped');
  assert.equal(run.view.ledger.feud, stopped ? 'Watching' : 'Raiding');
  run.advance('close');
  run.finish(3);
}

// STORY-NIGHT-2-FLOW item 7: a hit from your car knocks the scout flat for good, as it does an Ash Man on foot at the Wash.
{
  const run = chapter(giftSeed);
  run.openGate();
  run.say(NIGHT_2_CHOICES[1].words);
  run.advance('walk-watch-post');
  run.follow('walk-watch-post');
  run.tick(2);
  // Park by the watch before the whistle so the scout is still on the road when we board.
  const parking = {...sites.watchPost.position, z: sites.watchPost.position.z + 5};
  const spot = run.duel.course.nearest(parking.x, parking.z);
  Object.assign(run.duel.state, {s: spot.s, lateral: spot.lateral, prevS: spot.s, prevLateral: spot.lateral});
  run.advance('scout');
  const scout = run.world.actors.find(actor => actor.brandAsh);
  run.approach(() => parking, 2.5);
  run.duel.setInput({interact: true});
  for (let i = 0; i < 120 && run.duel.state.onFoot; i++) run.tick();
  run.duel.setInput({interact: false});
  assert(!run.duel.state.onFoot, 'The player can take the car during the watch');
  const {s, lateral} = run.duel.course.nearest(scout.x, scout.z);
  Object.assign(run.duel.state, {s, lateral, prevS: s, prevLateral: lateral, speedMph: 20});
  run.tick();
  assert(scout.knockedDown && run.view.scoutDowned, 'A car hit stops the scout for good');
  assert(run.cues.includes('night.ash-man.down'));
  run.tick();
  // Changed assertion (NIGHT-2-AND-TRUCK-POLISH, fix 4): a scout run down by the car has his own step, 'scout-downed', so Dace's
  // line says what happened. A flamer knockdown uses its own line in the same step.
  assert.equal(run.stage(), 'scout-downed');
  assert.equal(run.view.ledger.feud, 'Watching');
  assert(run.world.actors.some(actor => actor.id === 'night-2-scout' && actor.knockedDown), 'He stays down on the ground where he fell');
  run.tick(30);
  assert(run.world.actors.some(actor => actor.id === 'night-2-scout' && actor.knockedDown), 'and stays there while the scene is told');
  assert(!/run/.test(NIGHT_2_SCENES['scout-downed'].lines[0].words), 'Dace does not say the man ran');
  console.log('PASS Night 2 scout run down by the car.');
}

// Run from the watch post to the actual parked car using the walk and board controls.
{
  const run = chapter(giftSeed);
  const {duel} = run;
  duel.state.cpuDifficulty = 'easy';
  run.openGate();
  run.say(NIGHT_2_CHOICES[1].words);
  run.advance('walk-watch-post');
  run.follow('walk-watch-post');
  run.tick(2);
  run.advance('scout');
  const startedAt = duel.state.stageTimeSec;
  const car = worldPose(duel, duel.state);
  assert(Math.hypot(car.x - sites.car.x, car.z - sites.car.z) < .5, 'The car starts at home');
  const path = run.view.ways.path(duel.state.fighter, sites.gateOutside.id);
  assert(path?.length, 'The gate route is walkable');
  const waypoints = [...path, car];
  let target = 0;
  let scoutEndedAt, boardedAt;
  for (let frame = 0; frame < 4200 && (boardedAt === undefined || scoutEndedAt === undefined); frame++) {
    if (run.stage() === 'scout-escaped') {
      scoutEndedAt ??= duel.state.stageTimeSec;
      if (boardedAt === undefined) run.advance('close');
    }
    if (boardedAt === undefined && duel.state.onFoot) {
      const fighter = duel.state.fighter;
      const gap = point => Math.hypot(point.x - fighter.x, point.z - fighter.z);
      if (target < waypoints.length - 1 && gap(waypoints[target]) < 1.5) target++;
      const boarding = target === waypoints.length - 1 && gap(car) < 2.5;
      pointAt(duel, waypoints[target], {forward: !boarding, sprint: true});
      duel.setInput({interact: boarding});
    }
    run.tick();
    if (!duel.state.onFoot) boardedAt ??= duel.state.stageTimeSec;
  }
  assert(boardedAt !== undefined && scoutEndedAt !== undefined, 'Measure both the boarding and the unopposed escape');
  console.log(`Easy watch post to car: ${(boardedAt - startedAt).toFixed(2)} s, ${(scoutEndedAt - boardedAt).toFixed(2)} s before the scout escaped.`);
}

const lamp = chapter(23);
lamp.openGate();
lamp.say(NIGHT_2_CHOICES[2].words);
assert.equal(lamp.view.ledger.extraHeatFrom, 2);
assert.equal(lamp.view.ledger.stocks.embers, 4);
assert.equal(lamp.view.ledger.words['auntie-solder'], 'Wary');
assert.equal(lamp.view.ledger.roadWord, 2);
lamp.advance('light-pump');
lamp.tick();
const lampHud = () => worldHudModel({worldJob: lamp.world, player: lamp.duel.state.fighter, onFoot: true});
assert.equal(lampHud().line, 'Take a brand from the hearth.');
assert.equal(lampHud().target.name, 'The hearth');
const darkLamp = findScene(lamp, 'Town lamp: pump');
assert.equal(darkLamp.children.find(object => object.isPointLight).intensity, 0);
for (let frame = 0; frame < 2400 && !lamp.world.job.stepState.brandSeconds; frame++) {
  pointAt(lamp.duel, lamp.view.routes[0].point, {forward: true, sprint: true});
  lamp.tick();
}
lamp.duel.setFighterInput({forward: false, sprint: false});
lamp.tick();
assert(lamp.world.job.stepState.brandSeconds > 0);
const guide = lampHud();
assert.equal(guide.line, 'Carry the brand to the pump lamp.');
assert.equal(guide.target.name, 'The pump lamp');
assert.deepEqual([guide.target.x, guide.target.z], [lamp.world.marker.x, lamp.world.marker.z]);
const weapon = lamp.duel.state.footWeapons;
assert.equal(weapon.selected, 'rpg');
assert(weapon.ammo > 0);
const {ammo, serial} = weapon;
withMouse(lamp, () => lamp.tick(5));
assert.equal(weapon.ammo, ammo);
assert.equal(weapon.serial, serial);
assert(!lamp.duel.state.combat.projectiles.some(projectile => projectile.kind === 'rpg'));
lamp.duel.setFighterInput({fire: false});
// Use the new arrow from the hearth to the pump through the real foot mover.
let atPump = false;
for (let frame = 0; frame < 1800 && lamp.stage() === 'light-pump'; frame++) {
  const fighter = lamp.duel.state.fighter;
  if (!atPump && Math.hypot(fighter.x - sites.pump.position.x, fighter.z - sites.pump.position.z) < 8) {
    atPump = true;
    withMouse(lamp, () => lamp.tick(5));
    assert.equal(weapon.ammo, ammo);
    assert.equal(weapon.serial, serial);
  }
  const route = lamp.view.routes[0];
  if (route) pointAt(lamp.duel, route.point, {forward: route.metres > .4, sprint: true});
  lamp.tick();
}
assert(atPump, 'The mouse press also reaches the peaceful guard among the shacks by the pump');
assert.equal(lamp.stage(), 'back-to-hearth');
assert(lamp.view.lamps.pump);
pumpFalloff(findScene(lamp, 'Town lamp: pump'), 25, 100);
assert.equal(findScene(lamp, 'Night 2 hearth light').visible, true);
followRoute(lamp, 'back-to-hearth', 1800, true);
assert.equal(lamp.stage(), 'at-hearth');
lamp.advance('close');
lamp.finish(4);

for (const [seed, mall, outcome] of [
  [refusesSeed, false, 'walkers-refuse-clinker'],
  [goesSeed, false, 'walkers-go-with-clinker'],
  [refusesSeed, true, 'walkers-refuse-clinker'],
]) {
  const run = chapter(seed);
  run.openGate();
  run.say(NIGHT_2_CHOICES[3].words);
  run.say(NIGHT_2_SCENES.refuse.choices[mall ? 0 : 1].words);
  run.advance('tower');
  if (!run.screen()) run.tick();
  assert.equal(night2Odds(run.view).refuseClinker, mall ? .75 : .5);
  assert.equal(run.view.ledger.words.walkers, mall ? 'Wary' : 'Cold');
  assert.equal(run.view.ledger.roadWord, 0);
  const options = run.world.job.steps[run.world.job.stepIndex].scene.choices;
  assert.deepEqual(options.map(choice => choice.id), ['watch-clinker', 'carry-ember']);
  assert.match(options[0].detail, mall ? /^Rell will probably turn Clinker down/ : /^Rell might take Clinker/);
  if (mall) {
    const camera = run.view.camera, eye = camera.position;
    // STORY-NIGHT-2-FLOW: fire follows the ember. A refused camp is dark; the riders' lights are what the tower sees.
    const fires = findScene(run, 'Walkers’ camp fires');
    assert(!fires.visible, 'The refused Walkers have no fire');
    assert(!run.world.solidGrid.camp.some(solid => solid.id.startsWith('walkers-fire-')), 'An unlit fire is not a solid');
    const points = [];
    for (const [index, actor] of run.world.actors.filter(actor => actor.id.startsWith('wash-rider-')).entries()) {
      const pair = nightScene.group.getObjectByName(`Wash rider ${index + 1} lights`);
      const lenses = pair.children.filter(object => object.isMesh);
      assert(pair.visible && lenses.length === 2);
      // The siege rider also throws a headlight beam ahead along the ground; it never leaves the scene, it only goes dark.
      if (index === 0) {
        const beam = nightScene.group.getObjectByName('Wash siege rider headlights');
        assert(beam.isSpotLight && beam.intensity > 0 && Math.hypot(beam.position.x - actor.position.x, beam.position.z - actor.position.z) < 3);
      }
      assert.deepEqual([pair.position.x, pair.position.z], [actor.position.x, actor.position.z]);
      points.push(...lenses);
    }
    assert.equal(points.length, 6);
    const screenPoints = points.map(light => {
      const at = light.getWorldPosition(new Vector3());
      const center = project(camera, at);
      assert(Math.abs(center.x) < .75 && Math.abs(center.y) < .75 && center.z > -1 && center.z < 1,
        'All camp flames and rider lights fit inside the actual tower camera');
      assert(sees(eye, at, {heightAt: scablandsSurfaceHeightAt, eye: 0, target: 0, step: 2, actorFloors: true}),
        'No land hides the light from the tower');
      const nearby = run.world.solidGrid.near(eye.x, eye.z, at.x, at.z, 1);
      assert(!nearby.some(solid => solid.kind !== 'person' && sweepObstacle(eye, at, solid, 0,
        {halfWidth: 0, halfLength: 0, height: 0})), 'No town solid hides the light from the tower');
      const radius = light.geometry.parameters.radius ?? light.geometry.parameters.width * light.getWorldScale(new Vector3()).x / 2;
      const edge = project(camera, {...at, z: at.z + radius});
      assert(Math.abs(edge.x - center.x) * 1280 >= 4, 'Projected light is at least four pixels across');
      return center;
    });
    assert(screenPoints.every((point, index) => screenPoints.every((other, j) => index === j ||
      Math.hypot((point.x - other.x) * 640, (point.y - other.y) * 360) >= 4)), 'The projected lights stay distinct');
    // The rider laying siege stands on its 30 m circle round the dark camp (the talk holds the world still).
    const circler = run.world.actors.find(actor => actor.id === 'wash-rider-1');
    assert(Math.abs(Math.hypot(circler.position.x - sites.camp.position.x, circler.position.z - sites.camp.position.z) - 30) < .01);
    console.log(`Tower camera resolves six rider lights round a dark camp through actual scene geometry.`);
  }
  run.say('Stay on the tower and watch');
  assert.equal(run.view.watchOutcome, outcome);
  run.advance('close');
  run.finish(4);
  assert.equal(run.view.ledger.feud, outcome === 'walkers-go-with-clinker' ? 'Hunting' : 'Raiding');
}

console.log('PASS Night 2 real world job: opening cast, both named throws, caught choices and escape, scout, lamp, Mall and bank.');

// The scripted play follows the two real navigation arrows and uses only
// talk choices and on-foot controls to carry out the watch, from start to end.
const memory = new Map();
globalThis.localStorage = {getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)),
  removeItem: key => memory.delete(key)};
globalThis.cancelAnimationFrame = () => {};
const app = new App();
app.audio.unlock = () => {};
app.profile = {...app.profile, unlockedCars: [...app.profile.unlockedCars, 'falcone_vasca'],
  wasteland: {...app.profile.wasteland, discoveredGate: true}};
assert(app._saveProfile());
app.duel.featureFlags = flags;
const wall = yardHomeScreen({profile: app.profile, playerName: app.player.name, escapeHTML: String, panel: 'cards', featureFlags: flags});
assert.match(wall, /Five Cold Nights/);
assert.match(wall, /data-action="story-night-2"/);
assert(app.visitWasteland());
app.advance(8);
assert(app.isYardHomeActive());
app.duel.featureFlags = {enabled: id => id === 'hidden-road'};
assert.equal(app.startNight2(), false);
app.duel.featureFlags = flags;
assert(app.startNight2());
const drive = chapter(app.seed, app.duel);
function pointAt(duel, point, options) {
  const fighter = duel.state.fighter;
  const yaw = Math.atan2(point.x - fighter.x, point.z - fighter.z);
  const turn = Math.atan2(Math.sin(fighter.yaw - yaw), Math.cos(fighter.yaw - yaw));
  duel.setFighterInput({...options, lookX: turn / .0022, lookY: fighter.pitch / .0022});
}
drive.tick(2);
drive.advance('walk-to-gate');
for (let i = 0; i < 800 && drive.stage() === 'walk-to-gate'; i++) {
  const route = drive.view.routes[0];
  if (route) pointAt(drive.duel, route.point, {forward: true, sprint: true});
  drive.tick();
}
assert.equal(drive.stage(), 'gate');
drive.duel.setFighterInput({forward: false});
drive.say(NIGHT_2_CHOICES[1].words);
drive.advance('walk-watch-post');
for (let i = 0; i < 1800 && drive.stage() === 'walk-watch-post'; i++) {
  const route = drive.view.routes[0];
  if (route) pointAt(drive.duel, route.point, {forward: true, sprint: true});
  drive.tick();
}
assert.equal(drive.stage(), 'whistle');
drive.advance('scout');
for (let i = 0; i < 3600 && drive.stage() === 'scout'; i++) {
  const route = drive.view.routes[0];
  if (route) pointAt(drive.duel, route.point, {
    forward: !drive.view.scoutDowned && route.metres > 3, sprint: true, fire: !drive.view.scoutDowned && route.metres < 5,
  });
  drive.tick();
}
assert.equal(drive.stage(), 'scout-downed');
drive.advance('close');
drive.finish(3);
assert.equal(savedLedger(app.profile).night, 3);
assert.equal(savedLedger(app.profile).feud, 'Watching');
assert.equal(app.duel.state.arena.result.settlementSaved, true);
// STORY-NIGHT-2-FLOW: the night ends in the world at dawn with one line of what people remember, not the journal page.
assert.equal(app.duel.state.arena.result.night2Remembered, "Remembered: the Walkers owe you two nights' watch.");
assert(app.duel.state.arena.result.night2Page, 'The journal stays, for the pause card and the Story Wall');
assert.equal(drive.view.night, false, 'Dawn comes up over the hearth');
assert.equal(drive.view.evening, .27);
console.log('PASS Night 2 scripted play: the watch, hearth to close, scout downed by the hand flamer.');

// The carry uses the ordinary pot from pickup to arrival. Set the car's
// position only to isolate the cost and delivery rule from the scripted play.
const pot = chapter(22);
pot.openGate();
pot.say(NIGHT_2_CHOICES[3].words);
pot.say('Say nothing');
pot.advance('tower');
pot.say('Carry one ember out to the Walkers now');
assert.equal(pot.stage(), 'pot');
assert.equal(pot.view.ledger.stocks.embers, 3);
assert(pot.world.actors.filter(actor => actor.renderCar).length === 3);
const parked = {x: sites.car.x + 18, y: sites.car.y, z: sites.car.z + 6};
const relocated = pot.duel.course.nearest(parked.x, parked.z);
Object.assign(pot.duel.state, {s: relocated.s, lateral: relocated.lateral, prevS: relocated.s,
  prevLateral: relocated.lateral, speedMph: 0});
pot.approach(() => sites.gateOutside.position, sites.gateOutside.radius,
  () => pot.view.ways.aim(pot.duel.state.fighter, sites.gateOutside.id));
pot.approach(() => parked, 2.5);
pot.tick();
assert.equal(pot.world.job.stepState.loaded, undefined, 'The parked car needs to be boarded');
assert(Math.hypot(pot.world.marker.x - parked.x, pot.world.marker.z - parked.z) < .05);
pot.duel.setInput({interact: true});
for (let i = 0; i < 120 && pot.duel.state.onFoot; i++) pot.tick();
assert.equal(pot.duel.state.onFoot, false, 'The pot branch starts next to the usable car');
pot.duel.setInput({interact: false});
pot.tick(3);
assert(pot.world.job.stepState.loaded);
const {s, lateral} = pot.duel.course.nearest(sites.camp.position.x + 6, sites.camp.position.z);
Object.assign(pot.duel.state, {s, lateral, prevS: s, prevLateral: lateral, speedMph: 0});
pot.tick(2);
assert.equal(pot.stage(), 'delivery');
assert.equal(pot.view.ledger.words.walkers, 'Friendly');
assert(pot.view.ledger.marks.includes('changed-mind-in-night'));
pot.advance('close');
pot.finish(3);

const asked = chapter(11);
asked.openGate();
asked.say('Who is the boy staring at our hearth?');
asked.say('Dace, can I talk to you?');
asked.say('Where are you going?');
asked.say('Why do you need an ember? Why not just take a flame from our hearth?');
asked.say(NIGHT_2_CHOICES[0].words);
assert.equal(asked.view.ledger.stocks.embers, 3);
assert(asked.view.ledger.marks.includes('know-south-ford'));
assert.equal(night2Odds(asked.view).theft, .22);
for (const [name, fn] of Object.entries(pageFunctions)) new Function('return ' + pageSource(name, ...Array(fn.length).fill(null)));
for (const source of [
  "document.querySelector('.night-2-alternative-route')?.hidden === false",
  'window.__qaApp.duel.state.arena.worldJob.job.stepState.brandSeconds > 0',
]) new Function('return (' + source + ')');
console.log('PASS Night 2 pot, questions, memory-only entry and scenario expression syntax.');

// Drive only the reviewed approach and chase segment with the same fighter
// inputs a player has. The opening-to-closing scripted play remains the watch.
const chaseDrive = chapter(theftSeed);
chaseDrive.openGate();
chaseDrive.say(NIGHT_2_CHOICES[0].words);
chaseDrive.advance('reach-store');
function followRoute(run, scene, limit, sprint) {
  for (let frame = 0; frame < limit && run.stage() === scene; frame++) {
    const route = run.view.routes[0];
    if (route) pointAt(run.duel, route.point, {forward: true, sprint});
    run.tick();
  }
}
followRoute(chaseDrive, 'reach-store', 1800, true);
assert.equal(chaseDrive.stage(), 'chase');
chaseDrive.tick();
assert(chaseDrive.view.daceTrack?.visible, 'Dace is seen before leaving the store');
const firstDace = {...chaseDrive.view.daceTrack.position};
assert.match(worldHudModel({worldJob: chaseDrive.world, onFoot: true}).line, /Catch Dace.*west alleys/);
assert.equal(chaseDrive.view.holstered, false, 'The chase starts with the hand flamer drawn');
assert.equal(chaseDrive.duel.state.footWeapons.selected, 'hand-flamer');
{
  const beltChase = chapter(theftSeed, undefined, undefined, true);
  beltChase.openGate();
  beltChase.say(NIGHT_2_CHOICES[0].words);
  beltChase.advance('reach-store');
  assert.equal(beltChase.view.holstered, undefined, 'the chapter has no separate holster rule with the belt');
  assert.equal(beltChase.duel.state.footWeapons.selected, null, 'the walk starts empty');
  assert(beltChase.duel.footBeltAction('draw'), 'the player can deliberately draw in town');
  assert.equal(beltChase.duel.state.footWeapons.selected, 'rpg');
  assert(beltChase.duel.footBeltAction('draw'));
  assert.equal(beltChase.duel.state.footWeapons.selected, null);
}
assert.notDeepEqual(chaseDrive.view.routes[0].point, chaseDrive.view.routes[1].point,
  'Inside town, the alley route and the route through the gate offer different ways');
const chaseHud = worldHudModel({worldJob: chaseDrive.world, onFoot: true});
assert.equal(chaseHud.target.x, chaseDrive.view.routes[0].point.x);
assert.equal(chaseHud.target.z, chaseDrive.view.routes[0].point.z);
const map = worldMapFrame({state: chaseDrive.duel.state, course: chaseDrive.duel.course});
assert.equal(map.actors.find(actor => actor.id === 'dace')?.kind, 'dace');
let seen = 0, hidden = 0;
for (let frame = 0; frame < 5400 && chaseDrive.stage() === 'chase'; frame++) {
  const track = chaseDrive.view.daceTrack;
  const route = chaseDrive.view.routes[0];
  if (route) pointAt(chaseDrive.duel, route.point, {forward: true, sprint: true});
  if (track?.visible) seen++;
  else hidden++;
  chaseDrive.tick();
  if (track && !track.visible && chaseDrive.view.daceTrack && !chaseDrive.view.daceTrack.visible)
    assert.deepEqual(chaseDrive.view.daceTrack.position, track.position, 'A hidden map mark stays at the last sighting');
}
assert.equal(chaseDrive.stage(), 'caught', 'The sprint can catch Dace before the Wash');
assert(seen > 0, 'The sprint starts from a visible Dace');
assert(Math.hypot(firstDace.x - sites.store.position.x, firstDace.z - sites.store.position.z) < 1);
console.log(`PASS Night 2 chase: real route caught Dace, ${seen} visible steps and ${hidden} last-seen steps.`);

// Use the same installed player for each replay through the ordinary result path.
const firstSave = memory.get(PLAYERS_KEY);
const keptBefore = savedLedger(app.profile);
const yardPhases = [];
app.duel.onChange((_state, event) => { if (event.hiddenRoadPhase) yardPhases.push(event.hiddenRoadPhase.phase); });
function reachReplayClose(tellMall = false) {
  // STORY-NIGHT-2-FLOW: Continue at dawn (or the way back from a night left unfinished) goes straight to the yard, and the
  // Wasteland arrival never plays again on the way.
  yardPhases.length = 0;
  assert(app.night2Continue() || app.returnToYard());
  assert(app.isYardHomeActive(), 'The night returns straight to the yard');
  // The visit is set up at its gate and arrives in the same call, so no frame draws the gate opening, its subtitle or the
  // gatekeeper's welcome (the sound plays only while a frame finds the journey still opening).
  assert.equal(app.duel.state.hiddenRoadJourney.phase, 'arrived', 'without the gate opening or the gatekeeper’s welcome');
  assert(!yardPhases.includes('entering') && yardPhases.at(-1) === 'arrived');
  app.advance(8);
  assert(app.startNight2());
  const replay = chapter(app.seed, app.duel);
  replay.openGate();
  replay.say(NIGHT_2_CHOICES[3].words);
  replay.say(tellMall ? NIGHT_2_SCENES.refuse.choices[0].words : 'Say nothing');
  replay.advance('tower');
  replay.say('Stay on the tower and watch');
  replay.advance('close');
  return replay;
}
reachReplayClose();
assert.equal(app.chooseNight2Replay('replace'), false);
// The pause card opens the journal; it holds tonight's night as it stands.
app.togglePause();
const pauseCard = arenaPauseScreen(app.duel.state, {metric: () => '', time: String,
  action: (label, act) => `<button data-action="${act}">${label}</button>`});
assert.match(pauseCard.actions, /data-action="story-journal">THE JOURNAL</);
assert.match(pauseCard.actions, /data-action="world-job-retry">START AGAIN</);
app.togglePause();
assert(app.leaveWorldJob());
assert.equal(app.duel.state.arena.result.night2Replay, undefined);
assert.equal(memory.get(PLAYERS_KEY), firstSave);

const firstReplay = reachReplayClose();
firstReplay.finish(4);
assert(firstReplay.duel.state.arena.result.night2Replay.differences.some(({key, kept, played}) =>
  key === 'embers' && kept === keptBefore.stocks.embers && played === 3));
assert.equal(memory.get(PLAYERS_KEY), firstSave);
assert.equal(savedLedger(new App().profile).stocks.embers, keptBefore.stocks.embers, 'reload before choice');
assert(app.chooseNight2Replay('keep'));
assert.equal(firstReplay.duel.state.arena.result.night2Page.embers, keptBefore.stocks.embers);
assert.equal(firstReplay.duel.state.arena.result.night2Remembered, "Remembered: the Walkers owe you two nights' watch.",
  'The telling kept is the one remembered');
assert.equal(memory.get(PLAYERS_KEY), firstSave);

const secondReplay = reachReplayClose();
secondReplay.finish(4);
assert.equal(app.chooseNight2Replay('replace'), false, 'require confirmation');
assert(app.chooseNight2Replay('review'));
assert.equal(memory.get(PLAYERS_KEY), firstSave);
assert(app.chooseNight2Replay('cancel'));
assert.equal(memory.get(PLAYERS_KEY), firstSave);
assert(app.chooseNight2Replay('review'));
const setItem = localStorage.setItem;
localStorage.setItem = (key, value) => {
  if (key === PLAYERS_KEY) throw Error('Temporary write failure');
  setItem(key, value);
};
assert.equal(app.chooseNight2Replay('replace'), false);
assert.equal(memory.get(PLAYERS_KEY), firstSave);
assert.deepEqual(savedLedger(app.profile), keptBefore);
assert(secondReplay.duel.state.arena.result.night2Replay.confirming);
localStorage.setItem = setItem;
const registry = loadPlayers();
const invalid = JSON.parse(memory.get(PLAYERS_KEY));
invalid.players.find(player => player.id === app.player.id).profile.unlockedCars.push('bogus-car');
const invalidBytes = JSON.stringify(invalid);
memory.set(PLAYERS_KEY, invalidBytes);
assert.equal(app.chooseNight2Replay('replace'), false, 'invalid registry never gets normalized and overwritten');
assert.equal(memory.get(PLAYERS_KEY), invalidBytes);
const career = {...app.profile, credits: 412, wasteland: {...app.profile.wasteland, scrap: 37}};
assert(savePlayers(replacePlayerProfile(registry, app.player.id, career)));
assert(app.chooseNight2Replay('replace'), 'retry after storage failure');
assert.equal(secondReplay.duel.state.arena.result.night2Page.embers, 3);
assert.equal(secondReplay.duel.state.arena.result.night2Replay, undefined);
const refreshed = new App().profile;
assert.equal(savedLedger(refreshed).stocks.embers, 3);
assert(refreshed.unlockedCars.includes('falcone_vasca'), 'previously earned car stays owned while its switch is off');
assert.equal(refreshed.credits, 412);
assert.equal(refreshed.wasteland.scrap, 37);
const secondSave = memory.get(PLAYERS_KEY);
assert.equal(app.chooseNight2Replay('replace'), false);
assert.equal(memory.get(PLAYERS_KEY), secondSave);
console.log('PASS Night 2 replay: unfinished, reload, both choices, failed write and retry through the App.');

const ownerId = app.player.id;
const other = createPlayer(loadPlayers(), 'Second Night 2 player');
assert(other.ok);
const otherId = other.registry.activePlayerId;
assert(savePlayers(selectPlayer(other.registry, ownerId)));
const liveReplay = reachReplayClose(true);
liveReplay.finish(4);
assert(app.chooseNight2Replay('review'));
const beforeGain = loadPlayers();
const beforeGainBytes = memory.get(PLAYERS_KEY);
const rejectSave = (key, value) => {
  if (key === PLAYERS_KEY) throw Error('Temporary write failure');
  setItem(key, value);
};
localStorage.setItem = rejectSave;
app.profile = {...app.profile, credits: 427, wasteland: {...app.profile.wasteland, scrap: 53}};
assert.equal(app._saveProfile(), false);
assert.equal(app.profileSaved, false);
assert.equal(memory.get(PLAYERS_KEY), beforeGainBytes);
const liveBeforeConfirm = app.profile;

localStorage.setItem = setItem;
const concurrent = replacePlayerProfile(beforeGain, otherId, {...other.player.profile, credits: 553});
const durableOwner = concurrent.players.find(player => player.id === ownerId).profile;
assert(savePlayers(replacePlayerProfile(concurrent, ownerId, {...durableOwner, credits: 719})));
const conflictingBytes = memory.get(PLAYERS_KEY);
assert.equal(app.chooseNight2Replay('replace'), false, 'never overwrite a changed durable owner while live progress is pending');
assert.match(liveReplay.duel.state.arena.result.night2Replay.issue, /Try again/);
assert.equal(memory.get(PLAYERS_KEY), conflictingBytes);
assert.strictEqual(app.profile, liveBeforeConfirm);

assert(savePlayers(concurrent));
const verifiedBytes = memory.get(PLAYERS_KEY);
localStorage.setItem = rejectSave;
assert.equal(app.chooseNight2Replay('replace'), false);
assert.strictEqual(app.profile, liveBeforeConfirm);
assert.equal(memory.get(PLAYERS_KEY), verifiedBytes);
localStorage.setItem = setItem;
assert(app.chooseNight2Replay('replace'));
const afterConfirm = loadPlayers();
const ownerSaved = afterConfirm.players.find(player => player.id === ownerId).profile;
assert.equal(ownerSaved.credits, 427);
assert.equal(ownerSaved.wasteland.scrap, 53);
assert(savedLedger(ownerSaved).marks.includes('told-walkers-of-mall'));
assert.deepEqual(afterConfirm.players.find(player => player.id === otherId),
  concurrent.players.find(player => player.id === otherId));
console.log('PASS Night 2 replay preserves unsaved live gains and concurrent changes to a second player.');

// Both mounted HUDs read the real arena state. This small DOM adapter records
// their actual text and visibility without needing a browser or WebGL.
function inspectWashHud(duel, check) {
  function element() {
    const children = new Map(), attrs = new Map(), styles = new Map();
    return {dataset: {}, hidden: false, textContent: '', firstChild: {textContent: ''}, lastChild: {textContent: ''},
      style: {getPropertyValue: key => styles.get(key) ?? '', setProperty: (key, value) => styles.set(key, value)},
      classList: {toggle() {}}, append() {}, remove() {}, addEventListener() {},
      getBoundingClientRect: () => ({left: 0, top: 0, width: 1280, height: 720}),
      setAttribute: (key, value) => attrs.set(key, String(value)), getAttribute: key => attrs.get(key) ?? null,
      querySelector(key) {
        if (!children.has(key)) children.set(key, element());
        return children.get(key);
      }, querySelectorAll() { return []; }};
  }
  const previous = globalThis.document, created = [];
  globalThis.document = {createElement() {const node = element(); created.push(node); return node;}};
  const app = {duel, player: {name: 'QA'}}, ui = new Proxy({}, {get: (all, key) => all[key] ??= element()});
  const raceHud = createHudScreen({app, ui, text: (key, value) => {ui[key].textContent = String(value);},
    time: String, credits: String, clamp: value => Math.max(0, Math.min(1, value)), routeMap: {update() {}}});
  const combatHud = createCombatHud({root: element(), app});
  const refresh = () => {
    const before = JSON.stringify(duel.state);
    raceHud(duel.state); combatHud.update(duel.state);
    assert.equal(JSON.stringify(duel.state), before, 'drawing both HUDs leaves the simulation unchanged');
  };
  try { check({refresh, ui, nodes: created}); }
  finally {
    combatHud.dispose();
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
}

function checkCarriedDawn(run, words) {
  const {duel, view} = run;
  const {fighter} = duel.state;
  assert.equal(run.stage(), 'carried-in');
  assert(run.cues.includes('night.lamp.strike'));
  assert.equal(fighter.health, 0);
  assert.equal(worldKnockoutFade(duel.state), 0);
  const fadeTicks = Math.round(FOOT_FIGHT_RULE.down.seconds * 60);
  run.tick(fadeTicks - 1);
  assert.equal(run.stage(), 'carried-in');
  assert(fighter.knockedDown && worldKnockoutFade(duel.state) > .98, 'The fighter stays down during the fade');
  run.tick(2);
  assert.equal(run.stage(), 'carried-dawn');
  assert(view.dawn && !view.night);
  assert.equal(fighter.respawns, 1);
  assert.equal(fighter.health, fighter.maxHealth);
  assert(Math.hypot(fighter.x - sites.hearthApproach.position.x, fighter.z - sites.hearthApproach.position.z) < .5);
  run.tick();
  assert.equal(run.screen().line.speaker, 'auntie-solder');
  assert.match(run.screen().line.words, words);
  assert.equal(run.world.job.steps[run.world.job.stepIndex].scene.lines.length, 1);
  assert(!JSON.stringify(view.ledger).includes('health'));
  run.advance(undefined);
  assert.equal(view.ledger.night, 3);
}

// Use a fresh memory profile for each outcome so the existing replay policy
// can never mask an incorrect durable Wash result.
for (const result of ['win', 'wreck', 'surrounded', 'win-and-wreck', 'camp-taken', 'knockout']) {
  // STORY-NIGHT-2-FLOW: 'camp-taken' beats the riders but lets their crews run on into the Walkers' camp.
  const campTaken = result === 'camp-taken';
  const won = result.startsWith('win'), surrounded = result === 'surrounded', towed = result.includes('wreck');
  const washApp = new App();
  washApp.audio.unlock = () => {};
  assert(washApp.addPlayer('Wash ' + result).ok);
  washApp.profile = {...washApp.profile, wasteland: {...washApp.profile.wasteland, discoveredGate: true}};
  assert(washApp._saveProfile());
  washApp.duel.featureFlags = {enabled: id => id === 'road-riders' || flags.enabled(id)};
  assert(washApp.visitWasteland());
  washApp.advance(8);
  assert(surrounded ? startWashSurroundReview(washApp) : washApp.startNight2());
  // NIGHT-2-TRY-FIXES item 1: a story night is not a race. It starts at once, with no countdown.
  if (!surrounded) assert.equal(washApp.duel.state.status, 'racing', 'Night 2 starts with no countdown');
  const run = chapter(washApp.seed, washApp.duel), {duel, world, view} = run, state = duel.state;
  assert.equal(state.opponents.length, 0, 'Reserved riders stay out of earlier chapter branches');
  const riderCount = surrounded ? 5 : 3;
  assert.equal(world.riderReserve.length, riderCount);
  run.openGate();
  run.say(NIGHT_2_CHOICES[3].words);
  // The camp-taken telling first tells Rell of the Mall, so that the camp's loss has a word to drop from.
  run.say(campTaken ? NIGHT_2_SCENES.refuse.choices[0].words : 'Say nothing');
  run.advance('tower');
  const tower = world.job.steps[world.job.stepIndex];
  assert.deepEqual(tower.scene.choices.map(option => option.id), ['watch-clinker', 'drive-riders-off', 'carry-ember']);
  run.say('Drive out and run the riders off');
  assert.equal(run.stage(), 'wash-get-car');
  assert.equal(view.ledger.stocks.embers, 4);
  const parked = worldPose(duel, state);
  const circler = world.actors.find(actor => actor.id === 'wash-rider-1');
  const siegeStart = {...circler.position};
  for (let frame = 0; frame < 850; frame++) {
    const route = view.routes[0];
    if (route) pointAt(duel, route.point, {forward: route.metres > 2.3, sprint: true});
    run.tick();
  }
  assert.equal(run.stage(), 'wash-get-car', 'Approaching the marker cannot board for the player');
  // NIGHT-2-AND-TRUCK-POLISH, fix 5: one "Your car" distance pill on foot: the story's route one (the way round by the alley), not the straight-line one as well.
  if (result === 'win') inspectWashHud(duel, ({refresh, nodes}) => {
    refresh();
    assert(view.routes.some(route => route.name === 'Your car'), 'the story names a Your car route');
    assert(nodes[0].querySelector('.combat-foot-car').hidden, 'the straight-line car pill hides while the story shows its own');
  });
  // STORY-NIGHT-2-FLOW: while the player goes for the car, the siege rider drives its 30 m circle round the camp.
  assert(Math.abs(Math.hypot(circler.position.x - sites.camp.position.x, circler.position.z - sites.camp.position.z) - 30) < .01 &&
    Math.hypot(circler.position.x - siegeStart.x, circler.position.z - siegeStart.z) > 20, 'The siege rider drives its circle');
  assert(Math.hypot(state.fighter.x - parked.x, state.fighter.z - parked.z) < 3);
  duel.setFighterInput({forward: false});
  duel.setInput({interact: true});
  for (let i = 0; i < 120 && run.stage() === 'wash-get-car'; i++) run.tick();
  assert.equal(run.stage(), 'wash-drive');
  assert(!state.onFoot && !world.riderFight);
  duel.setInput({interact: false});
  const park = ({x, z}, heading) => {
    const {s, lateral} = duel.course.nearest(x, z);
    Object.assign(state, {s, lateral, prevS: s, prevLateral: lateral, speedMph: 0,
      headingError: heading - duel.course.at(s).heading});
  };
  // Sample the edge of the arrival ring, and cross it on the drivetrain.
  if (surrounded) assert(placeWashSurroundReview(duel));
  else park({...sites.washApproach.position, x: sites.washApproach.position.x + sites.washApproach.radius + 3}, -Math.PI / 2);
  duel.setInput({throttle: 1});
  for (let i = 0; i < 210 && run.stage() === 'wash-drive'; i++) run.tick();
  assert.equal(run.stage(), 'wash-fight');
  assert(!state.onFoot);
  assert.equal(world.riderFight.riders.length, riderCount);
  assert(state.opponents.every(actor => actor.roadRider?.weapon === 'ash-sack'));
  assert.equal(world.actors.filter(actor => actor.id.startsWith('wash-rider-')).length, 0, 'The fight replaces the three distant silhouettes');
  if (!surrounded) assert(findScene(run, 'Wash rider 1 lights').visible, 'The real arena cars have the lights seen from the tower');
  // STORY-NIGHT-2-FLOW: the refused camp is dark and cold, and solid: its lean-tos and carts stop a car.
  assert(!findScene(run, 'Walkers’ camp fires').visible, 'The refused Walkers have no fire at the Wash');
  assert(world.solidGrid.camp.filter(solid => solid.id.startsWith('walkers-lean-to-')).length === 2 &&
    world.solidGrid.camp.filter(solid => solid.id.startsWith('walkers-cart-')).length === 4, 'The camp is solid');
  assert(world.solidGrid.near(sites.campShelter.position.x, sites.campShelter.position.z,
    sites.campShelter.position.x, sites.campShelter.position.z, 1).some(solid => solid.id === 'walkers-lean-to--5'));
  const at = worldPose(duel, state);
  assert(Math.hypot(at.x - sites.washApproach.position.x, at.z - sites.washApproach.position.z) < sites.washApproach.radius);
  if (result === 'knockout') {
    const aftermath = {night2: {...view, journal: [...view.journal]}, riderFight: {outcome: 'won'}};
    settleNight2Knockout(aftermath, {id: 'wash-fight'}, true);
    assert(aftermath.night2.ledger.history.some(change => change.choiceId === 'wash-fight-won'));
    assert(aftermath.night2.ledger.marks.includes('wash-car-towed-at-dawn'));
    assert.match(aftermath.night2.carriedOutcome, /drove the riders off/);
    state.cpuDifficulty = 'medium';
    duel.setInput({throttle: 0, brake: 1, interact: true});
    for (let i = 0; i < 120 && !state.onFoot; i++) run.tick();
    assert(state.onFoot, 'The Wash can be fought on foot');
    duel.setInput({interact: false});
    const rider = state.opponents.find(car => !car.roadRider.circle);
    rider.armor = 1;
    assert(applyArmorDamage(duel, rider, 'crossbow', {owner: 'player'}));
    run.tick();
    const man = world.actors.find(actor => actor.riderCrew);
    assert(man);
    // ASH-RIDERS-CLIMB-OUT: he climbs out of his seat and walks clear of his car before he joins the fight on foot.
    for (let i = 0; i < 600 && (man.leaving || man.crewRoute?.length); i++) run.tick();
    assert(!man.leaving && !man.crewRoute?.length && run.stage() === 'wash-fight', 'The man is clear of his car and the fight goes on');
    const fighter = state.fighter;
    Object.assign(man, {x: fighter.x, y: fighter.y, z: fighter.z + 1});
    // Test the real hit path at the first landed blow, with the other rider
    // still in the fight and the crew well outside the camp.
    fighter.health = FOOT_FIGHT_RULE.kinds['night-2-wash-crew'].damage;
    for (let i = 0; i < 180 && run.stage() === 'wash-fight'; i++) run.tick();
    checkCarriedDawn(run, /^We carried you in\. We did not drive the riders off at the Wash\.$/);
    const kept = savedLedger(washApp.profile);
    assert.equal(kept.night, 3);
    assert(!kept.history.some(change => change.choiceId === 'wash-fight-won'));
    assert(kept.marks.includes('wash-fight-not-won'));
    assert(!kept.marks.includes('wash-camp-taken'));
    assert(!kept.marks.includes('wash-car-towed-at-dawn'));
    assert(!JSON.stringify(kept).includes('health'));
    washApp.dispose();
    console.log('PASS Wash outcome knockout');
    continue;
  }
  let wreckAt;
  const finishFight = (afterOutcome = () => {}) => {
    if (surrounded) {
      for (let i = 0; i < 3900 && !world.riderFight.outcome; i++) run.tick();
      assert.equal(world.riderFight.outcome, 'surrounded');
      assert(world.riderFight.heldSec >= RIDER_RULE.boxSeconds && !state.combatWrecking);
      console.log(`QA roadblock reports intact surround at ${world.riderFight.elapsed.toFixed(2)} s.`);
    }
    duel.setInput({throttle: 0, brake: 1});
    const wreckPlayer = () => {
      wreckAt = worldPose(duel, state);
      state.armor = 1;
      assert(applyArmorDamage(duel, state, 'crossbow', {owner: state.opponents[0].arenaId}));
      assert(state.combatWrecking);
    };
    if (won || campTaken) {
      // In the plain win the two riders who came to meet the player are wrecked, and the one laying siege breaks off last.
      const circler = state.opponents.find(rider => rider.roadRider.circle);
      assert(circler, 'One rider lays siege to the camp');
      const wrecked = result === 'win' ? state.opponents.filter(rider => rider !== circler) : state.opponents;
      // Kyle's picture of 19 November 2026 showed a man standing in the player's car with a wreck's smoke behind: a rider
      // wrecked alongside put its crew out of the door that touched the player's car. Wreck the first one there.
      {
        const me = worldPose(duel, state), side = {x: me.x + Math.cos(me.heading) * 2, z: me.z - Math.sin(me.heading) * 2};
        const near = duel.course.nearest(side.x, side.z);
        Object.assign(wrecked[0], {s: near.s, prevS: near.s, lateral: near.lateral, prevLateral: near.lateral,
          headingError: me.heading - duel.course.at(near.s).heading, speedMph: 0});
      }
      for (const rider of wrecked) {
        rider.armor = 2;
        assert(applyArmorDamage(duel, rider, 'crossbow', {owner: 'player', amount: 1}));
      }
      duel.step(1 / 120);
      if (result === 'win')
        assert.equal(circler.roadRider.phase, 'fighting', 'The siege rider holds its ring while the crews still run');
      const crew = world.actors.filter(actor => actor.riderCrew);
      assert.equal(crew.length, wrecked.length * RIDER_RULE.crewPerCar, 'Each wrecked rider puts out its crew');
      const camp = {x: sites.camp.position.x, z: sites.camp.position.z};
      const inPlayerCar = man => {
        const carBox = worldPose(duel, state);
        const dx = man.x - carBox.x, dz = man.z - carBox.z, sin = Math.sin(carBox.heading), cos = Math.cos(carBox.heading);
        return Math.abs(dx * cos - dz * sin) < RIDER_RULE.crewClearHalfWidth - 1e-9 &&
          Math.abs(dx * sin + dz * cos) < RIDER_RULE.crewClearHalfLength - 1e-9;
      };
      // ASH-RIDERS-CLIMB-OUT: each man starts in his seat and climbs out of his door before he runs for the camp.
      assert(crew.every(man => man.leaving && man.crewGoal?.x === camp.x && man.crewGoal?.z === camp.z),
        'The crews climb out to run for the camp');
      duel.step(1 / 120);
      assert.equal(world.riderFight.outcome, null, 'The fight is not won while Ash Men on foot still run for the camp');
      for (let i = 0; i < 600 && crew.some(man => man.leaving); i++) {
        duel.step(1 / 120);
        assert(!crew.some(inPlayerCar), 'No bailing man stands in the player’s car');
      }
      assert(crew.every(man => !man.leaving), 'Every man is out within five seconds');
      for (const man of crew) {
        assert(!inPlayerCar(man), 'No bailing man stands in the player’s car');
        // Nor in his own wreck: the man whose door met the player's car climbs out of the far door.
        const own = state.opponents.find(rider => man.id.startsWith(rider.jobId + '/')), wreck = worldPose(duel, own);
        const ws = Math.sin(wreck.heading), wc = Math.cos(wreck.heading), wx = man.x - wreck.x, wz = man.z - wreck.z;
        assert(Math.abs(wx * wc - wz * ws) >= 1.2 || Math.abs(wx * ws + wz * wc) >= 2.3, 'No bailing man stands in his own wreck');
      }
      for (let i = 0; i < 1200 && crew.some(man => !man.atGoal && (man.leaving || man.crewRoute?.length)); i++) duel.step(1 / 120);
      for (const man of crew) if (!man.atGoal)
        // Clear of his car he joins the fight on foot, which keeps him running for the camp.
        assert.deepEqual(man.footFightKind ? man.footFightGoal : man.approachTarget, camp, 'The crews run for the camp');
      assert.equal(world.riderFight.outcome, null, 'The fight is not won while Ash Men on foot still run for the camp');
      if (campTaken) {
        for (let i = 0; i < 4800 && !view.campTaken; i++) duel.step(1 / 60);
        assert(view.campTaken && world.crewGoalTaken, 'An Ash Man on foot who reaches the camp takes it');
        assert(run.cues.includes('night.camp.taken'));
        assert.equal(view.ledger.words.walkers, 'Cold', 'The Walkers’ word drops one step');
        assert(view.ledger.marks.includes('wash-camp-taken'));
        assert(world.storyPeople.filter(person => person.id !== 'auntie-solder' && person.id !== 'clinker')
          .every(person => ['walk', 'push-cart'].includes(person.action)), 'The Walkers are driven off');
      } else {
        // A hit from the player's car knocks each one flat for good (the ambush rule: within 2.2 m at 4 m/s or more).
        for (const man of crew) {
          park({x: man.x, z: man.z}, 0);
          state.speedMph = 20;
          duel.step(1 / 120);
          assert(man.knockedDown && man.approachTarget === null, 'A car hit stops an Ash Man on foot for good');
        }
        assert(run.cues.includes('night.ash-man.down'));
        duel.setInput({throttle: 0, brake: 1});
        state.speedMph = 0;
        if (result === 'win') {
          duel.step(1 / 120);
          assert.equal(circler.roadRider.phase, 'withdrawing', 'The siege rider breaks off last, once the others are beaten');
          assert(run.cues.includes('rider.breaks-off'));
          // NIGHT-2-TRY-FIXES item 3: the player is told who got away, and a rider leaving is never gone while it is near.
          assert.equal(world.riderFight.outcome, 'won');
          assert.equal(state.callout, NIGHT_2_RIDER_LINES.gotAway(1), 'The player is told one rider got away');
          const me = worldPose(duel, state), home = {...circler.roadRider.home};
          const putRider = ({x, z}) => {
            const near = duel.course.nearest(x, z);
            Object.assign(circler, {s: near.s, prevS: near.s, lateral: near.lateral, prevLateral: near.lateral, speedMph: 0});
          };
          putRider(home);
          duel.step(1 / 120);
          assert.equal(circler.roadRider.phase, 'withdrawing', 'A rider at its home but near the player drives on');
          assert(Math.hypot(circler.roadRider.home.x - me.x, circler.roadRider.home.z - me.z) >
            Math.hypot(home.x - me.x, home.z - me.z), 'It drives on away from the player');
          const away = Math.atan2(home.x - me.x, home.z - me.z), out = NIGHT_2_GETAWAY_METRES + 10;
          circler.roadRider.home = {x: me.x + Math.sin(away) * out, z: me.z + Math.cos(away) * out};
          putRider(circler.roadRider.home);
          duel.step(1 / 120);
          assert.equal(circler.roadRider.phase, 'home', 'Out of sight, the rider is gone');
        }
      }
      if (towed) {
        const fight = world.riderFight;
        const step = 1 / 120;
        for (let i = 0; i < 400 && (!fight.outcome || fight.elapsed + step - fight.endedAt < RIDER_RULE.aftermathSec); i++)
          duel.step(step);
        assert.equal(fight.outcome, 'won');
        assert.equal(run.stage(), 'wash-fight', 'Deliver the final hit in the same tick as the story settles the win');
        wreckPlayer();
        duel.step(step);
        assert.equal(run.stage(), 'wash-fight-won');
      }
    } else if (towed) wreckPlayer();
    for (let i = 0; i < 300 && !world.riderFight.outcome; i++) run.tick();
    assert(world.riderFight.outcome);
    afterOutcome();
    for (let i = 0; i < 300 && run.stage() === 'wash-fight'; i++) run.tick();
  };
  if (result === 'wreck') inspectWashHud(duel, ({refresh, ui, nodes}) => {
    refresh();
    const riders = nodes.filter(node => node.className === 'combat-opponent-marker');
    assert(riders.length === 3 && riders.every(node => node.querySelector('.combat-marker-heading').textContent.includes('HUNTING YOU')));
    finishFight(() => {
      assert.equal(run.stage(), 'wash-fight', 'The combat HUD updates during the aftermath');
      refresh();
      assert(riders.every(node => node.hidden), 'Resolved Wash riders lose their floating labels');
    });
    refresh();
    assert(nodes[0].querySelector('.combat-foot-car').hidden, 'The towed-car arrow disappears');
    assert(!ui['callout-text'].textContent.includes('Wrecked. Open ground'));
    assert(ui['race-callout'].hidden, 'The wreck leaves the story objective as the only notice');
  });
  else finishFight();
  assert.equal(world.riderFight.outcome, won || campTaken ? 'won' : surrounded ? 'surrounded' : 'lost');
  assert.equal(state.arena.result, null, 'The fight hands back to the chapter');
  if (campTaken) assert.equal(run.stage(), 'wash-drive-home', 'Rell does not thank you for a camp the crews took');
  if (won) {
    assert.equal(run.stage(), 'wash-fight-won');
    run.tick();
    assert.equal(run.screen().line.words, NIGHT_2_SCENES['wash-fight-won'].lines[0].words);
    assert.equal(view.ledger.words.walkers, 'Strangers');
    assert.equal(view.ledger.feud, 'Raiding');
    run.advance(towed ? 'wash-walk-to-cut' : 'wash-drive-home');
  }
  assert.equal(view.washCarUnavailable, towed);
  if (!towed) {
    assert.equal(run.stage(), 'wash-drive-home');
    assert(!state.onFoot && !state.combatWrecking, 'An intact car drives home even after a surround');
    park({...sites.carHome.position, x: sites.carHome.position.x - sites.carHome.radius - 3}, Math.PI / 2);
    duel.setInput({throttle: 1, brake: 0});
    for (let i = 0; i < 210 && run.stage() === 'wash-drive-home'; i++) run.tick();
  } else {
    assert.equal(run.stage(), 'wash-walk-to-cut');
    assert(state.onFoot && state.combatWrecking);
    assert.match(worldHudModel({worldJob: world}).line, /towed in at dawn/);
    assert(Math.hypot(state.fighter.x - wreckAt.x, state.fighter.z - wreckAt.z) < 12, 'The fighter comes out near the wreck');
    duel.setInput({interact: true});
    run.tick(120);
    assert(state.onFoot && state.combatWrecking, 'Holding F and waiting cannot recover the wreck tonight');
    duel.setInput({interact: false});
    for (const name of ['wash-walk-to-cut', 'wash-walk-to-gap', 'wash-walk-home']) {
      assert.equal(run.stage(), name);
      followRoute(run, name, 4800, true);
      assert.notEqual(run.stage(), name, 'The walker can follow the way back from the wreck');
    }
  }
  assert.equal(run.stage(), 'close');
  run.finish(4);
  const kept = savedLedger(washApp.profile);
  assert.equal(kept.stocks.embers, 3);
  assert.equal(kept.marks.includes('wash-car-towed-at-dawn'), towed);
  assert.equal(kept.history.some(change => change.choiceId === 'wash-fight-won'), won || campTaken);
  assert.equal(kept.words.walkers, won ? 'Strangers' : 'Cold');
  assert.equal(kept.feud, won || campTaken ? 'Hunting' : 'Raiding');
  assert.equal(kept.marks.includes('wash-camp-taken'), campTaken);
  const expectedMemory = campTaken
    ? "Remembered: the Ash Men took the Walkers' camp at the Wash."
    : towed ? 'Remembered: your car will be towed in at dawn, so Bess leaves late.'
      : won ? 'Remembered: the Walkers still do not know what to make of you.'
        : 'Remembered: the Walkers will not forget that you turned them away.';
  assert.equal(washApp.duel.state.arena.result.night2Remembered, `${view.fightReport} ${expectedMemory}`);
  assert.match(view.fightReport, /riders? (?:was|were) wrecked\./);
  assert.match(view.fightReport, campTaken ? /crews from the wrecked cars reached the camp/ : /Walkers kept their camp/);
  if (result === 'win') assert.match(view.fightReport, /^Two riders were wrecked\. One rider got away\./);
  assert.equal(view.page.memories.some(line => line.includes('Bess leaves late')), towed);
  assert(washApp.returnToYard());
  washApp.dispose();
  console.log('PASS Wash outcome ' + result);
}
nightScene.dispose();
console.log('PASS Night 2 Wash: real boarding and approach, three actual rider cars, victory and wreck, distinct returns and saved ledgers.');

// NIGHT-2-FIX-7: continue from the actual stock, including a one-ember theft.
const chooseId = (run, id) => run.say(run.world.job.steps[run.world.job.stepIndex].scene.choices.find(choice => choice.id === id).words);
for (const embers of [1, 2, 3, 4]) {
  const amount = ['no', 'one', 'two', 'three', 'four'][embers];
  const refused = chapter(theftSeed, null, embers);
  refused.openGate();
  const gate = refused.world.job.steps[refused.world.job.stepIndex].scene;
  assert.match(gate.lines.at(-1).words, new RegExp(`only have ${amount} ember${embers === 1 ? '' : 's'}`));
  assert.match(gate.lines.at(-1).words, new RegExp(`that's ${amount} ${embers === 1 ? 'night' : 'nights'} of fire`));
  chooseId(refused, 'refuse');
  const refusal = refused.world.job.steps[refused.world.job.stepIndex].scene.lines[0].words;
  assert(refusal.startsWith(`${amount[0].toUpperCase() + amount.slice(1)} ${embers === 1 ? 'night' : 'nights'} of fire`));
  for (const answer of ['take-dace-to-rell', 'keep-secret', 'send-away', 'escaped']) {
    const run = chapter(theftSeed, null, embers);
    run.openGate();
    chooseId(run, 'gift');
    if (embers === 1) {
      run.advance('salt');
      assert.equal(run.view.ledger.stocks.embers, 0, 'A gift of the last ember cannot be followed by theft');
      continue;
    }
    run.advance('theft');
    if (!run.screen()) run.tick();
    const stolen = Math.min(2, embers - 1), countWords = stolen === 1 ? 'one ember' : 'two embers';
    assert.match(run.screen().line.words, new RegExp(`taken ${countWords}`));
    assert.equal(run.view.ledger.stocks.embers, embers - 1 - stolen);
    run.advance('reach-store'); run.follow('reach-store'); run.tick(2);
    if (answer === 'escaped') {
      for (let i = 0; i < 480 && run.stage() === 'chase'; i++) run.duel.step(.5);
      assert.equal(run.stage(), 'escaped');
      if (!run.screen()) run.tick();
      assert.match(run.screen().line.words, new RegExp(`nothing worth ${countWords}`));
    } else {
      run.follow('chase'); run.tick(2);
      assert.equal(run.stage(), 'caught');
      const option = run.world.job.steps[run.world.job.stepIndex].scene.choices.find(choice => choice.id === answer);
      assert.equal(option.plain.after - option.plain.before, answer === 'keep-secret' ? stolen - 1 : stolen);
      if (stolen === 1) assert(!/both|other|embers/.test(option.words), 'A single ember is described in the singular');
      chooseId(run, answer);
      const returned = embers - 1 - (answer === 'keep-secret' ? 1 : 0);
      assert.equal(run.view.ledger.stocks.embers, run.stage() === 'close' ? Math.max(0, returned - 1) : returned,
        'Only the actual refund is returned, then the closing hearth burns one');
      assert(run.cues.includes('night.whistle'), 'Catching Dace has an audible cue');
    }
  }
}
assert(!/shawl/.test(NIGHT_2_SCENES['at-hearth'].lines[0].words));
const MISSION_NOTES = missionNotes();
assert.equal(MISSION_NOTES.find(note => note.id === 'night-2').duration, 'About 5 minutes.');
inspectWashHud(opening.duel, ({refresh, ui}) => {
  refresh(); assert.equal(ui['stage-label'].textContent, 'STRANGERS AT THE GATE');
});

// Ten declared novice profiles: normal running, delayed reactions, no sprint.
// These measure the control window; a real child's success still needs a hand drive.
let catches = 0;
const reactions = [0, 3, 6, 10, 15, 20, 35, 45, 60, 80];
for (const [index, delay] of reactions.entries()) {
  const run = chapter(theftSeed);
  run.duel.state.cpuDifficulty = 'easy';
  run.openGate(); run.say(NIGHT_2_CHOICES[0].words); run.advance('reach-store');
  run.follow('reach-store'); run.tick(2);
  run.tick(delay * 60);
  let movedMark = false, mark = run.world.marker;
  for (let frame = 0; frame < 14400 && run.stage() === 'chase'; frame++) {
    const route = run.view.routes[index % 2] ?? run.view.routes[0];
    if (route) pointAt(run.duel, route.point, {forward: true});
    run.tick();
    if (mark && run.world.marker && (mark.x !== run.world.marker.x || mark.z !== run.world.marker.z)) movedMark = true;
    mark = run.world.marker;
  }
  if (run.stage() === 'caught') { catches++; assert(movedMark, 'The chase marker moves with the route'); }
  else if (run.stage() === 'carried-in') {
    assert.equal(run.duel.state.fighter.health, 0, 'A chase lost to the Ash Man ends with a knockout');
    assert.equal(run.view.carriedOutcome, 'Dace was gone with the embers by the time we found you.');
  } else assert.equal(run.stage(), 'escaped');
  console.log(`Easy chase: ${delay}s reaction, route ${index % 2 + 1}: ${run.stage()}`);
}
assert(catches >= 5 && catches <= 7, `Easy novice profiles catch Dace about six in ten (${catches}/10)`);

for (const route of ['scout', 'chase']) {
  const run = chapter(route === 'scout' ? giftSeed : theftSeed);
  const {duel} = run;
  duel.state.cpuDifficulty = 'medium';
  run.openGate();
  run.say(NIGHT_2_CHOICES[route === 'scout' ? 1 : 0].words);
  const approach = route === 'scout' ? 'walk-watch-post' : 'reach-store';
  run.advance(approach);
  run.follow(approach);
  run.tick(2);
  if (route === 'scout') run.advance('scout');
  assert.equal(run.stage(), route);
  const foe = run.world.actors.find(actor => actor.footFightKind);
  const fighter = duel.state.fighter;
  const x = foe.x, z = foe.z + 1, y = scablandsSurfaceHeightAt(x, z);
  Object.assign(fighter, duel.course.nearest(x, z), {x, y, z, groundY: y});
  assert.equal(fighter.health, fighter.maxHealth);
  for (let frame = 0; frame < 480 && run.stage() === route; frame++) run.tick();
  assert.equal(run.stage(), 'carried-in', `Medium ${route}: the unopposed foe can knock the fighter out`);
  checkCarriedDawn(run, route === 'scout' ? /We carried you in.*scout got away/ :
    /^We carried you in\. Dace was gone with the embers by the time we found you\.$/);
  if (route === 'chase') {
    const kept = settleNight2({}, run.view, {flags});
    assert(kept.ok);
    const ledger = savedLedger(kept.profile);
    assert.equal(ledger.stocks.embers, 0, 'The gift, theft and dawn fire account for all four embers');
    assert.equal(ledger.obligations.filter(item => item.id === 'walkers-great-favour').length, 1);
    assert.equal(ledger.history.filter(change => change.choiceId === 'escaped').length, 1);
  }
  console.log(`PASS Night 2 Medium ${route}: damage, knockout, and one line at dawn.`);
}

const scoutView = chapter(giftSeed);
scoutView.openGate(); scoutView.say(NIGHT_2_CHOICES[1].words); scoutView.advance('walk-watch-post');
scoutView.follow('walk-watch-post'); scoutView.tick(2);
const eye = {...scoutView.view.camera.position};
enterNight2Step(scoutView.world, eye);
assert(Math.hypot(scoutView.view.camera.position.x - eye.x, scoutView.view.camera.position.z - eye.z) > 5,
  'Even a car parked at the scout cut moves the camera outside its body');
scoutView.advance('scout');
const entry = {fighter: scoutView.duel.state.fighter, input: scoutView.duel.state.fighterInput, weapons: scoutView.duel.state.footWeapons, night2: true};
assert.equal(selectFirstPersonPresentation(entry).weapon, 'hand-flamer');
assert.equal(selectFirstPersonPresentation({...entry, night2: false}).weapon, 'rpg', 'The off-chapter presentation is unchanged');
const entryBefore = structuredClone(entry);
const handsId = selectFirstPersonPresentation(entry).crewId;
const handsBytes = await readFile(new URL(`../public/assets/models/wasteland/first-person/hands/${handsId}.glb`, import.meta.url));
const handsLoader = new GLTFLoader();
handsLoader.register(() => ({name: 'TEST_TEXTURE', loadTexture: () => Promise.resolve(new Texture())}));
const handsAsset = await handsLoader.parseAsync(handsBytes.buffer.slice(handsBytes.byteOffset, handsBytes.byteOffset + handsBytes.byteLength), '');
const gear = createFirstPersonGear({loadAsset: async (kind, id) => {
  assert.equal(kind, 'hands', 'The flamer is built locally rather than loading an RPG');
  assert.equal(id, handsId);
  return handsAsset;
}});
const gearOptions = {enabled: true, active: true, firstPerson: true, camera: new PerspectiveCamera(), time: 1};
gear.update(entry, gearOptions);
await new Promise(resolve => setImmediate(resolve));
gear.update(entry, gearOptions);
assert.equal(gear.group.userData.assetStatus, 'ready', gear.group.userData.loadErrors.join('; '));
assert(gear.group.visible && gear.group.getObjectByName('Cinder hand flamer')?.visible);
assert(gear.group.getObjectByName('Flamer fuel bottle') && gear.group.getObjectByName('Flamer burner tube'));
assert.deepEqual(entry, entryBefore, 'Drawing the flamer leaves the simulation unchanged');
gear.dispose();
console.log(`PASS drive 7: actual counts and refunds, scout camera and flamer, pause, title, duration; Easy ${catches}/10.`);

// The existing retry action must work during a paused chapter, not only in the yard.
{
  const retryApp = new App();
  retryApp.audio.unlock = () => {};
  retryApp.profile = {...retryApp.profile, wasteland: {...retryApp.profile.wasteland, discoveredGate: true}};
  assert(retryApp._saveProfile());
  retryApp.duel.featureFlags = {enabled: id => id === 'road-riders' || flags.enabled(id)};
  assert(retryApp.visitWasteland()); retryApp.advance(8);
  const definition = night2Job(theftSeed, {saved: createLedger({...night2Opening(theftSeed), embers: 3}), washFight: true});
  assert(retryApp._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job: definition}));
  const run = chapter(theftSeed, retryApp.duel);
  run.openGate(); chooseId(run, 'gift'); run.advance('theft');
  assert.equal(run.view.ledger.stocks.embers, 0);
  retryApp.togglePause();
  const bytes = memory.get(PLAYERS_KEY);
  assert(retryApp.worldJobAgain(), 'START AGAIN accepts a paused Night 2');
  const restarted = retryApp.duel.state.arena.worldJob;
  assert.equal(restarted.job.steps[restarted.job.stepIndex].id, 'hearth');
  assert.equal(restarted.night2.ledger.stocks.embers, 3, 'Retry uses the chapter opening, before the gift and theft');
  assert.equal(restarted.definition.seed, theftSeed);
  assert(restarted.job.steps.some(step => step.id === 'wash-fight'));
  assert.equal(retryApp.duel.state.paused, false);
  assert.equal(memory.get(PLAYERS_KEY), bytes, 'An unfinished retry does not write a player save');
  retryApp.dispose();
}
// Aftermath snapshots may change after the fight first resolves.
{
  const world = {night2: {}, job: {steps: [{id: 'wash-fight'}, {id: 'close'}], stepIndex: 0},
    riderFight: {index: 0, riders: ['a', 'b', 'c'], outcome: 'won'}};
  const cars = ['wrecked', 'withdrawing', 'withdrawing'].map((phase, index) => ({arenaId: ['a', 'b', 'c'][index], roadRider: {phase}}));
  watchNight2Riders(world, cars, () => {});
  assert.match(world.night2.fightReport, /^One rider was wrecked\. Two riders got away\..*kept their camp/);
  world.night2.campTaken = true;
  cars[1].roadRider.phase = 'wrecked';
  watchNight2Riders(world, cars, () => {});
  assert.match(world.night2.fightReport, /^Two riders were wrecked\. One rider got away\..*crews from the wrecked cars reached the camp/);
  const final = world.night2.fightReport;
  world.job.stepIndex++;
  cars[2].roadRider.phase = 'wrecked';
  watchNight2Riders(world, cars, () => {});
  assert.equal(world.night2.fightReport, final, 'The report is final once the chapter leaves the fight');
}
