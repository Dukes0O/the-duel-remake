import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {TIN_TOWN_GATE} from '../../src/world/tin-town-gate.js';
import {createPretendPads} from '../pretend-pads.mjs';
import {CONTROLLER_HELP, CONTROLLER_INPUT_STORAGE_KEY} from '../../src/input-setup.js';

const url = '/tools/menu-check.html?flags=controls-setup&memory-backups=1';
const wheel = 'Pretend T128P Wheel';
const buttons = {confirm: 7, back: 6, previous: 10, next: 11, up: 13, right: 14, down: 15, left: 16};
const bind = (action, index) => ['menu.menu-' + action, {kind: 'button', index}];
const settings = {devices: {[wheel]: {
  ...Object.fromEntries(Object.entries(buttons).map(([action, index]) => bind(action, index))),
  [CONTROLLER_HELP]: {kind: 'button', index: 12},
}}};
const appReady = '!!window.__qaApp && !!document.querySelector(".qa-temporary-saves")';

export async function run({command, navigate, waitFor, evaluate, screenshot}) {
  await command('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.__pretendPads = (' + createPretendPads.toString() + ')();' +
      'Object.defineProperty(navigator, "getGamepads", {value: window.__pretendPads.getGamepads});',
  });
  await navigate(url);
  await waitFor(appReady, 'isolated menu');
  await evaluate('(() => {' +
    'if (!Object.getOwnPropertyDescriptor(window, "localStorage")?.value ||' +
    ' !window.name.startsWith("__duel_qa_tab_v2:") || !window.__duelQaBackupStore)' +
    ' throw Error("Expected memory-only storage before preparing wheel binds");' +
    'window.__qaPhysicalStorage.setItem(' + JSON.stringify(CONTROLLER_INPUT_STORAGE_KEY) + ',' +
    JSON.stringify(JSON.stringify(settings)) + ');' +
    '})()');
  await navigate(url);
  await waitFor(appReady, 'menu with saved pretend-wheel bindings');
  await evaluate('document.querySelector(".qa-temporary-saves").hidden = true; window.__pretendPads.connect("wheel");');

  const focused = selector => 'document.activeElement?.matches(' + JSON.stringify(selector + '[data-menu-focus]') + ')';
  const waitFocus = (selector, label) => waitFor(focused(selector), label);
  const step = (name, down) => evaluate('(() => {' +
    '__pretendPads.button("wheel",' + buttons[name] + ',' + down + ');' +
    'return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));})()');
  const press = async name => {
    await step(name, true);
    await step(name, false);
  };
  const walkFocus = async (selector, direction, limit = 50) => {
    for (let i = 0; i < limit; i++) {
      if (await evaluate(focused(selector))) return;
      await press(direction);
    }
    const active = await evaluate('document.activeElement?.outerHTML.slice(0, 500)');
    throw Error('Cannot reach ' + selector + ' with ' + direction + '; focused ' + active);
  };

  await waitFor('document.querySelector("#start-engine:not(:disabled)")', 'race ready to start', 90_000);
  await waitFocus('#start-engine', 'Start Engine is the opening choice');
  assert.equal(await evaluate('getComputedStyle(document.activeElement).outlineStyle'), 'solid', 'wheel focus is visible');
  await press('next');
  assert.equal(await evaluate(focused('#start-engine')), false, 'Next moves the focus');
  await press('previous');
  await waitFocus('#start-engine', 'Previous returns to the matching choice');

  await walkFocus('[data-mode="duel"]', 'previous');
  await press('right');
  await waitFocus('[data-mode="wasteland"]', 'Right moves to the next race mode');
  await press('left');
  await waitFocus('[data-mode="duel"]', 'Left moves back to Rival Duel');
  const focusY = () => evaluate('(() => { const box = document.activeElement.getBoundingClientRect(); return box.top + window.scrollY + box.height / 2; })()');
  const y = await focusY();
  await press('down');
  const below = await focusY();
  assert.ok(below > y, 'Down moves the highlight lower on the menu');
  await press('up');
  assert.ok(await focusY() < below, 'Up moves the highlight higher on the menu');

  await walkFocus('#garage-open', 'previous');
  await press('confirm');
  await waitFor('window.__qaApp.duel.state.status === "menu" && !document.querySelector("#modal-layer").hidden', 'Garage opens');
  await waitFocus('[data-garage-car][aria-pressed="true"]', 'Garage starts on the selected car');
  await screenshot('wheel-garage');
  await press('back');
  await waitFor('document.querySelector("#modal-layer").hidden', 'Back closes the Garage');

  await walkFocus('#start-engine', 'next');
  await press('confirm');
  await waitFor('["countdown", "racing"].includes(window.__qaApp.duel.state.status) && window.__qaApp.visualReady', 'started a real race', 90_000);
  await press('back');
  await waitFocus('[data-action="resume"]', 'pause card opens on Back to the road');
  await screenshot('wheel-pause');
  await press('back');
  await waitFor('!window.__qaApp.duel.state.paused', 'Back resumes driving');
  await press('back');
  await waitFocus('[data-action="resume"]', 'pause card opens a second time');
  await walkFocus('#modal-layer [data-action="menu"]', 'next');
  await press('confirm');
  await waitFor('window.__qaApp.duel.state.status === "menu"', 'back at the main menu');
  await waitFocus('#start-engine', 'Start Engine is highlighted again');
  await screenshot('wheel-return');

  await press('confirm');
  await waitFor('window.__qaApp.duel.state.status === "racing"', 'race reaches the track');
  await evaluate('(() => { const duel = window.__qaApp.duel; duel.state.completedLaps = duel.state.lapsTotal;' +
    'duel.state.s = duel.raceLength; duel._finishStage(); })()');
  await resultStays('stage_result', 'wheel-race-results');
  await choose('[data-action="menu"]');
  await waitFocus('#start-engine', 'back from results');

  await walkFocus('#driving-instructor', 'next');
  await press('confirm');
  await waitFor('document.querySelector(".drive-lesson-host:not([hidden])")', 'Instructor opens from the menu');
  await waitFocus('.drive-lesson-board [data-drive-action="start:corner"]', 'Instructor highlights the first available lesson');
  assert.equal(await evaluate('document.querySelector("#driving-instructor").hasAttribute("data-menu-focus")'), false,
    'The main menu gives up the highlight while the Instructor is open');

  await yardAndStory();
  await hiddenRoad();

  async function choose(selector, direction = 'next') {
    await waitFor('document.querySelector(' + JSON.stringify(selector) + ')?.checkVisibility()', 'available ' + selector);
    await walkFocus(selector, direction);
    await press('confirm');
  }

  async function initial(scope, picture) {
    await waitFor('document.activeElement?.matches("[data-menu-focus]") && document.activeElement.closest(' +
      JSON.stringify(scope) + ') && document.querySelectorAll("[data-menu-focus]").length === 1', picture + ' opening highlight');
    await screenshot(picture);
  }

  async function resultStays(status, picture) {
    const statusIs = 'window.__qaApp.duel.state.status === ' + JSON.stringify(status);
    await waitFor(statusIs, picture + ' status');
    await initial('#modal-layer .result-actions', picture);
    const focus = await evaluate('document.activeElement.dataset.action');
    assert.ok(focus, 'a visible result action has the opening focus');
    await press('back');
    assert.equal(await evaluate(statusIs), true, 'Back leaves the result in place');
    assert.equal(await evaluate('document.activeElement.dataset.action'), focus, 'Back keeps the result highlight');
  }


  async function yardAndStory() {
    const fixtureUrl = new URL('../fixtures/saves/27-story-save-point.json', import.meta.url);
    const {storage} = JSON.parse(await readFile(fixtureUrl, 'utf8'));
    const registry = Object.values(storage)[0];
    registry.players[0].profile.courses = {version: 1, unlocked: ['kogane-pass']};
    const flags = [
      'hidden-road', 'scrapdome', 'grand-prix', 'story-choices', 'story-everburn', 'save-points', 'scablands-runs',
      'kogane-invitation', 'kogane-pass', 'kogane-pass-night', 'nissan-skyline', 'helicopter', 'driving-lessons',
    ];
    const entry = new URL(url, 'http://qa.invalid');
    entry.searchParams.set('flags', ['controls-setup', ...flags].join(','));
    entry.searchParams.set('memory-backups', '1');
    await navigate(entry.pathname + entry.search);
    await waitFor(appReady, 'isolated profile fixture');
    await evaluate('(() => {' +
      'if (!Object.getOwnPropertyDescriptor(window, "localStorage")?.value || !window.name.startsWith("__duel_qa_tab_v2:"))' +
      'throw Error("Expected memory-only storage for the disposable QA profile");' +
      'const rows = ' + JSON.stringify(storage) + ';' +
      'for (const [key, value] of Object.entries(rows)) localStorage.setItem(key, JSON.stringify(value));' +
      '})()');
    await navigate(entry.pathname + entry.search);
    await connectWheel();

    await choose('[data-action="courses"]');
    await choose('[data-team-room="pacific-canyon"]');
    await waitFocus('[data-team-close]', 'Team Room starts on Close');
    await initial('.team-room-layer', 'wheel-team-room');
    await press('next');
    assert.equal(await evaluate(focused('[data-team-close]')), false, 'wheel moves inside the Team Room');
    await press('back');
    await waitFocus('[data-team-room="pacific-canyon"]', 'Team Room Back restores the course choice');
    await press('back');
    await waitFocus('#start-engine', 'Back closes Courses');

    await choose('#story-visit');
    await initial('.story-layer', 'wheel-story-choice');
    if (await evaluate('!!document.querySelector(".story-chooser")')) {
      await waitFocus('[data-story-choose="kogane"]', 'Story chooser starts on the first story');
      await press('confirm');
      await initial('.story-layer .story-card:not(.story-chooser)', 'wheel-story-card');
    }
    assert.ok(await evaluate('document.activeElement.matches("[data-story-step]")'),
      'the story starts on a playable choice');
    await press('back');
    await waitFor('!document.querySelector(".story-layer")', 'Back closes the story card');

    await choose('#wasteland-visit');
    const yard = panel => '[data-yard-panel="' + panel + '"]';
    const yardReady = panel => waitFor('window.__qaApp.isYardHomeActive() && !!document.querySelector(' +
      JSON.stringify(yard(panel)) + ')', panel + ' panel');
    await yardReady('home');
    await waitFocus('[data-action="yard-career"]', 'yard starts on Career');
    await initial(yard('home'), 'wheel-yard-home');
    for (const panel of ['career', 'territory', 'armory', 'crew', 'scrapdome', 'cards']) {
      await choose('[data-action="yard-' + panel + '"]');
      await yardReady(panel);
      await waitFocus('[data-action="yard-' + panel + '"]', panel + ' starts on its selected tab');
      await initial(yard(panel), 'wheel-yard-' + panel);
      if (panel === 'cards') {
        await choose('[data-action="yard-ledger"]');
        await yardReady('ledger');
        await initial(yard('ledger'), 'wheel-ledger');
        await choose('.yard-home-content [data-action="yard-cards"]');
        await yardReady('cards');
      }
      await press('back');
      await yardReady('home');
    }
    await choose('[data-action="yard-cards"]');
    await choose('[data-action="story-open-roam"]');
    await waitFor('window.__qaApp.openRoamReturnPrompt()?.id === "glasshouse"', 'saved location question');
    await waitFocus('[data-action="open-roam-return-saved"]', 'save question starts on Carry on');
    const warning = 'If you start in Tin Town, your save at The Glasshouse is replaced at the next save point you reach.';
    assert.equal(await evaluate('document.querySelector("#open-roam-return-title + .result-actions + p")?.textContent'),
      warning, 'the question explains when the held save is replaced');
    await initial('.result-panel', 'wheel-where-to-start');
    await press('back');
    await waitFor('!window.__qaApp.openRoamReturnPrompt() && window.__qaApp.isYardHomeActive()', 'Back cancels the question');
    await yardReady('cards');

    await choose('[data-action="story-night-2"]');
    await waitFor('window.__qaApp.duel.state.status === "racing" && !!window.__qaApp.duel.state.arena?.worldJob?.night2',
      'the real Night 2 job starts', 90_000);
    // The menu proof starts at the decision, with a completed Night 2 fixture on the real run.
    await evaluate('(() => {const s = window.__qaApp.duel.state;' +
      's.arena.worldJob.night2.completed = true; s.status = "arena_result";' +
      's.arena.result = {night2Replay: {differences: [], confirming: false}};' +
      '})()');
    await initial('.story-replay', 'wheel-replay-question');
    const replayFocus = await evaluate('document.activeElement.dataset.action');
    await press('back');
    assert.equal(await evaluate('document.activeElement.dataset.action'), replayFocus, 'Back leaves the question unanswered');
    await choose('[data-action="night-2-replay-review"]');
    await waitFor('!!document.querySelector(".story-replay-warning")', 'review requires a second choice');
    await initial('.story-replay', 'wheel-replay-confirmation');
    await press('back');
    await waitFor('!!document.querySelector("[data-action=night-2-replay-keep]")', 'Back cancels the confirmation');
    await evaluate('window.__qaApp.returnToYard()');
    await yardReady('home');

    await choose('[data-action="yard-scrapdome"]');
    await choose('[data-action="arena-start"]');
    await waitFor('window.__qaApp.duel.state.status === "racing" && window.__qaApp.duel.state.arena?.phase === "fight"',
      'Scrapdome fight starts', 90_000);
    await evaluate('(() => { const arena = window.__qaApp.duel.state.arena;' +
      'arena.phase = "sudden-death"; arena.suddenDeathSec = arena.suddenDeathLimitSec; })()');
    await resultStays('arena_result', 'wheel-arena-results');
    await choose('[data-action="arena-yard"]');
    await yardReady('home');

    const feet = {x: TIN_TOWN_GATE.x + 2, z: TIN_TOWN_GATE.z + 4};
    const carStart = {x: feet.x, z: feet.z + 6, heading: Math.PI};
    const plain = {lines: [{speaker: 'cinder', words: 'Two ways to pack.'}],
      choices: [{id: 'first', words: 'Take the first bag.'}, {id: 'second', words: 'Take the other bag.'}]};
    const amounts = {lines: [{speaker: 'cinder', words: 'Pack the basket.'}],
      amountsAfterChoices: true, amounts: [{id: 'eggs', words: 'Pack eggs', max: 4}],
      choices: [{id: 'leave', words: 'Leave.'}]};
    const steps = [plain, amounts].map(scene => ({kind: 'talk', scene, carStart}));
    assert.ok(await evaluate('window.__qaApp._startArenaFight(' + JSON.stringify({
      venueId: 'scablands', mode: 'world-job', opponents: 0,
      job: {id: 'menu-directions-proof', title: 'Pack a basket', steps},
    }) + ')'), 'the conversation fixture starts from the yard');
    const talk = phase => '.story-talk:not([hidden])[data-phase="' + phase + '"]';
    const first = '.story-option-say:first-of-type';
    await initial(talk('lines'), 'wheel-talk-opening');
    await press('confirm');
    await initial(talk('options'), 'wheel-talk-options');
    assert.ok(await evaluate(focused(first)), 'the first plain option starts highlighted');
    await walkFocus('.story-option-say:last-of-type', 'right', 5);
    await press('confirm');
    await waitFor('document.querySelector(".story-talk:not([hidden])")?.textContent.includes("Pack the basket.")',
      'Confirm takes the highlighted option');
    await press('confirm');
    const row = '[data-amount-id="eggs"]';
    await waitFocus(row + ' output', 'the amount value starts highlighted');
    await initial(talk('amounts'), 'wheel-talk-amounts');
    await press('up');
    await waitFor('document.querySelector(' + JSON.stringify(talk('amounts') + ' output') +
      ')?.textContent === "1"', 'Up increases the amount');
    await press('down');
    assert.equal(await evaluate('document.querySelector(".story-amount-value").textContent'), '0', 'Down decreases the amount');
    await walkFocus(row + ' [data-amount-control="less"]', 'left');
    await press('left');
    await waitFocus(talk('amounts') + ' ' + first, 'Left at the edge exits to the preceding choice');
    await walkFocus(row + ' :is(button, output)', 'right', 5);
    await walkFocus(row + ' [data-amount-control="confirm"]', 'right');
    await press('right');
    assert.ok(await evaluate('!document.activeElement.closest(' + JSON.stringify(row) + ')'), 'Right exits the row to the next control');
    await press('back');
    await waitFocus('[data-action="resume"]', 'Back pauses the conversation without choosing');
    await press('back');
    await initial(talk('amounts'), 'wheel-talk-amounts-resumed');
  }

  async function connectWheel() {
    await waitFor(appReady, 'isolated menu');
    await evaluate('document.querySelector(".qa-temporary-saves").hidden = true; window.__pretendPads.connect("wheel");');
    await waitFocus('#start-engine', 'wheel menu ready');
  }

  async function hiddenRoad() {
    await navigate('/tools/menu-check.html?flags=controls-setup,hidden-road&memory-backups=1');
    await connectWheel();
    await evaluate('(() => {const app = window.__qaApp; app.addPlayer("Hidden Road QA");' +
      'if (app.player.name !== "Hidden Road QA") throw Error("Could not create the temporary discovery player");' +
      'app.profile = {...app.profile, wasteland: {...app.profile.wasteland, pacificFinishes: 10}};' +
      'if (!app._saveProfile()) throw Error("Could not save the temporary finish count"); })()');
    await choose('[data-mode="wasteland"]');
    await choose('#start-engine');
    await waitFor('window.__qaApp.duel.state.status === "racing" && !!window.__qaApp.duel.course.hiddenRoad', 'Mad Max Duel starts');
    // Begin each approach at the same two road poses as the discovery scenario.
    await evaluate('(() => { const d = window.__qaApp.duel, s = d.state;' +
      'const place = (progress, speed) => { const p = d.course.hiddenRoad.poseAt(progress);' +
      'Object.assign(s, {s:p.s, prevS:p.s, lateral:p.lateral, prevLateral:p.lateral,' +
      'headingError:p.heading-d.course.at(p.s).heading, speedMph:speed, groundHeight:p.y,' +
      'airborne:false, airHeight:0, yawVelocity:0, pushVelocity:0}); };' +
      'place(149.9, 35); for (let i = 0; i < 12; i++) d.step(1/120);' +
      'place(d.course.hiddenRoad.length - 59.5, 45);' +
      'for (let i = 0; i < 1600 && !s.hiddenRoadJourney.choiceReady; i++) d.step(1/120); })()');
    await waitFor('window.__qaApp.duel.state.hiddenRoadJourney?.choiceReady', 'hidden road asks the player');
    await initial('[data-hidden-road-dialog]', 'wheel-hidden-road-choice');
    await press('back');
    await waitFocus('[data-action="resume"]', 'Back pauses at the hidden road');
    assert.equal(await evaluate('window.__qaApp.duel.state.hiddenRoadJourney.phase'), 'choice', 'Back did not answer the invitation');
  }
}
