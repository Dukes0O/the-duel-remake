import {controlKey} from '../src/control-text.js';
import assert from 'node:assert/strict';
import {App} from '../src/app.js';
import {Duel} from '../src/game.js';
import {TIN_TOWN_GATE} from '../src/world/tin-town-gate.js';
import {mountTalkView} from '../src/story/talk-view.js';
import {EMBER_NOTE} from '../src/story/ember-lines.js';

// Native EventTargets and a small document let the game request capture before
// the mounted conversation receives the browser's later pointerlockchange.
class TestElement extends EventTarget {
  constructor(doc) {
    super();
    this.ownerDocument = doc;
    this.children = [];
    this.classList = {add() {}, remove() {}, toggle() {}};
    this.style = {setProperty() {}};
    this.dataset = {};
    this.clientWidth = 800;
    this.clientHeight = 600;
    this.offsetWidth = 120;
    this.offsetHeight = 50;
  }
  append(...nodes) {
    for (const node of nodes) node.parent = this;
    this.children.push(...nodes);
  }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute(name, value) { (this.attrs ??= {})[name] = value; }
  getAttribute(name) { return this.attrs?.[name]; }
  closest(selector) {
    if (selector === '[data-amount-id]') return this.dataset.amountId ? this : this.parent?.closest(selector);
    return null;
  }
  click() { this.dispatchEvent(new Event('click')); }
  contains(other) { return this === other || this.children.some(node => node.contains?.(other)); }
  focus() { this.ownerDocument.activeElement = this; }
  remove() {}
}

globalThis.Element = TestElement;
globalThis.window = new EventTarget();
globalThis.document = Object.assign(new EventTarget(), {defaultView: window, pointerLockElement: null});
document.createElement = () => new TestElement(document);
document.createTextNode = text => ({textContent: text});
const stage = new TestElement(document), canvas = new TestElement(document), foreign = new TestElement(document);
stage.querySelector = selector => selector === '#view3d canvas' ? canvas : null;
canvas.closest = selector => selector === '#view3d canvas' ? canvas : null;
let grant, releases = 0, pauses = 0;
function lockChanged(element) {
  document.pointerLockElement = element;
  document.dispatchEvent(new Event('pointerlockchange'));
}
canvas.requestPointerLock = () => new Promise(resolve => {
  grant = () => { lockChanged(canvas); resolve(); };
});
document.exitPointerLock = () => { releases++; lockChanged(null); };
const app = Object.create(App.prototype);
Object.assign(app, {keys: {}, audio: {unlock() {}}, _footPointer: {lookX: 0, lookY: 0, fire: false, aim: false}});
app.togglePause = () => { pauses++; app.duel.state.paused = !app.duel.state.paused; };
app._bindKeys();
function requestWhileWalking() {
  assert(app.duel.state.onFoot && app.duel.state.status === 'racing' && !app.duel.state.paused);
  grant = null;
  const down = new Event('mousedown', {cancelable: true});
  Object.defineProperty(down, 'target', {value: canvas});
  Object.assign(down, {button: 0});
  window.dispatchEvent(down);
  assert.equal(typeof grant, 'function', 'the real game input requested the canvas lock');
}

const duel = new Duel({seed: 19, featureFlags: {enabled: id => ['hidden-road', 'story-choices'].includes(id)}});
duel.state.wastelandGateDiscovered = true;
const gate = {...TIN_TOWN_GATE, heading: 0};
const job = {id: 'gate', steps: [
  {kind: 'reach', position: gate, radius: 50, onFoot: true, bellowsFootStart: gate},
  {kind: 'talk', scene: {lines: [{speaker: 'rell', words: 'Wait here.'}]}},
  {kind: 'reach', position: {x: gate.x + 100, z: gate.z}, radius: 1},
]};
assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42', seed: 19, opponents: [], job}));
duel.state.countdown = 0;
duel.step(.01);
app.duel = duel;
assert.equal(duel.state.arena.worldJob.job.stepIndex, 0);
requestWhileWalking();
duel.step(.02);
duel.step(.02);
assert.equal(duel.state.arena.worldJob.job.stepIndex, 1);
const page = duel.state.arena.worldJob.job.stepState.screen;
const view = mountTalkView(stage, (action, screen) => duel.talkInput(action, screen));
view.update(page, {x: .5, y: .4});
assert.equal(stage.children[0].hidden, false);
grant();
assert.equal(document.pointerLockElement, null, 'late gameplay capture must release the pointer for the open conversation');
assert.equal(releases, 1);
assert.equal(pauses, 0);
assert.equal(duel.state.paused, false);

view.update(null);
lockChanged(canvas);
view.update(page);
assert.equal(document.pointerLockElement, null, 'capture already held when talk opens also releases');
assert.equal(releases, 2);
lockChanged(foreign);
assert.equal(document.pointerLockElement, foreign, 'another interface keeps its own lock');
view.update(null);
view.update(page);
assert.equal(document.pointerLockElement, foreign, 'opening a conversation preserves a foreign lock');
assert.equal(releases, 2);
assert.equal(pauses, 0);
view.dispose();

// Open-land answers accept browser key values as well as physical key codes.
// Test the view's capture handler alone; native EventTarget has no DOM capture phase.
app._inputEvents.abort();
const actions = [];
const openView = mountTalkView(stage, (action, page) => actions.push({action, page}));
const options = {phase: 'options', line: null, thoughts: [], history: [], stocks: {}, walking: true,
  options: [{words: 'I will be going.'}]};
openView.update(options);
function press(type, code, key) {
  const event = Object.assign(new Event(type, {cancelable: true}), {code, key, repeat: false});
  window.dispatchEvent(event);
  return event;
}
assert.equal(press('keydown', 'KeyW', 'w').defaultPrevented, false, 'walking reaches the game during open-land answers');
assert.equal(press('keydown', 'ArrowRight', 'ArrowRight').defaultPrevented, false, 'turning reaches the game during answers');
for (const [code, key] of [['Digit1', '1'], ['Numpad1', '1'], ['', '1']]) {
  const before = actions.length;
  press('keydown', code, key);
  assert.equal(actions.length, before, 'holding a number only previews its answer');
  press('keyup', code, key);
  assert.equal(actions.length, before + 1, 'releasing the number selects the visible answer');
  assert.deepEqual(actions.at(-1), {action: {type: 'select', index: 0}, page: options});
}
const numbered = {...options, options: [{words: 'Which road?', number: 1, disabled: 'I told you already which road.'},
  {words: 'I will be going.', number: 2}]};
openView.update(numbered);
const beforeNumbered = actions.length;
press('keydown', 'Digit3', '3'); press('keyup', 'Digit3', '3');
assert.equal(actions.length, beforeNumbered, 'a key beyond the visible options does nothing');
press('keydown', 'Digit2', '2'); press('keyup', 'Digit2', '2');
assert.deepEqual(actions.at(-1), {action: {type: 'select', index: 1}, page: numbered}, 'the printed number selects the right answer');
openView.dispose();

// The choice page's retained line is drawing only: input receives the original page.
const drawingActions = [];
let storyControls = {};
const drawingView = mountTalkView(stage, (...args) => drawingActions.push(args), () => storyControls);
const choicePage = {...options, history: [{speaker: 'cinder', words: 'Drive gently.'}, {speaker: 'you', words: 'Which road?'}]};
const snapshot = JSON.stringify(choicePage);
drawingView.update(choicePage, null, 'gate');
const drawingRoot = stage.children.at(-1), body = drawingRoot.children[0];
const speech = body.children[0], thoughtBox = body.children[1];
assert.equal(speech.hidden, false, 'the last spoken line remains at a choice');
assert.equal(speech.children[1].textContent, 'Drive gently.', 'the player question does not replace the speaker');
press('keydown', 'Digit1', '1');
press('keyup', 'Digit1', '1');
assert.equal(drawingActions.at(-1)[1], choicePage, 'drawing does not replace the page used by the rule');
assert.equal(JSON.stringify(choicePage), snapshot, 'drawing and preview leave the public page unchanged');
drawingView.update(null);
assert.doesNotThrow(() => drawingView.update(null), 'later frames after a spoken choice closes remain safe');
const notePage = {phase: 'thoughts', line: null, history: [], thoughts: [EMBER_NOTE.text], options: [], stocks: {}};
drawingView.update(notePage, null, 'note');
const note = thoughtBox.children[0];
assert.equal(note.className, 'story-note');
assert.equal(note.children.map(child => child.textContent).join(''), EMBER_NOTE.text, 'the written note keeps every authored character');
assert.equal(note.children[1].textContent, 'Hollis', 'the existing signature sits at the foot');
drawingView.update({...notePage}, null, 'tracks');
assert.equal(thoughtBox.children[0].className, 'story-cloud', 'only the note step uses paper');
drawingView.update({...options});
assert.equal(speech.hidden, true, 'a choice without spoken history invents no speaker');
// Headings are outside the choice buttons, so keys and native focus keep their indices.
const grouped = {...options, walking: false, history: [{speaker: 'cinder', words: 'Choose a road.'}],
  choiceHeading: 'Choose your road', choiceHint: 'If you take another road, Cinder will guide you along it.',
  options: [{kind: 'ask', words: 'Which road?'}, {kind: 'say', words: 'East', detail: 'Start the drive.'}]};
drawingView.update(grouped, null, 'gate');
const choices = body.children[3];
assert.equal(choices.children[0].textContent, 'Ask Cinder');
assert.equal(choices.children[2].textContent, 'Choose your road');
assert(choices.children[3].textContent.includes('If you take another road'));
choices.children.at(-1).focus();
press('keydown', 'Enter', 'Enter');
assert.equal(drawingActions.at(-1)[0].index, 1, 'a heading cannot offset the focused decision');
press('keydown', 'Digit2', '2'); press('keyup', 'Digit2', '2');
assert.equal(drawingActions.at(-1)[0].index, 1, 'number keys keep the decision index');
const wheel = {id: 'Test wheel', index: 1, mapping: ''};
const spokenPage = {...notePage, phase: 'line', thoughts: [], line: {speaker: 'cinder',
  words: `Hold ${controlKey('foot', 'use')} to take a brand.`}};
drawingView.update(spokenPage);
assert.equal(speech.children[1].textContent, 'Hold F to take a brand.');
const setUse = index => {
  storyControls = {device: wheel, controllers: [{pad: wheel, bindings: {'foot.use': {kind: 'button', index}}}]};
  drawingView.update(spokenPage);
};
setUse(4);
assert.equal(speech.children[1].textContent, 'Hold wheel button 5 to take a brand.');
setUse(8);
assert.equal(speech.children[1].textContent, 'Hold wheel button 9 to take a brand.');
storyControls = {};
drawingView.update(spokenPage);
assert.equal(speech.children[1].textContent, 'Hold F to take a brand.');
drawingView.dispose();

// MISSION-BOARD-READ (Kyle, 2 December 2026: summaries first, the detail after a note is chosen). At the board a
// number, a click or Enter puts the note in his hand and takes nothing; F, Enter or the sheet's button takes it;
// B goes back one step, from the note to the board and from the board to the street. Escape pauses, as in any talk.
const boardActions = [], boardView = mountTalkView(stage, action => boardActions.push(action));
const slip = (id, op) => ({id, title: id, stock: 0, op, summary: 'One sentence.', time: 'About 15 minutes.', fresh: false});
const boardPage = {phase: 'options', line: null, thoughts: [], history: [], stocks: {}, news: [], options: [
  {words: 'Take The white kiosk.', detail: 'Read the cream card.\nWhere: Your gate.\nDanger: Low.', danger: 1, note: slip('kiosk', 'take')},
  {words: 'Put back Clean water.', detail: 'Read the plan.\nWhere: Your ground.', danger: 1, note: slip('water', 'return')},
  {words: 'Leave the board.', note: slip('leave', 'leave')}]};
boardView.update(boardPage, null, 'mission-board/read');
const boardRoot = stage.children.at(-1), boardBody = boardRoot.children[0];
const boardNotes = boardBody.children[3].children.filter(node => node.className.startsWith('story-board-note'));
const sheet = boardBody.children.at(-1);
assert.equal(boardNotes.length, 3, 'two notes and the tag for leaving');
assert(boardNotes[0].children.some(node => node.className === 'story-board-what'), 'a note on the board carries its one sentence');
assert(!boardNotes[0].children.some(node => node.className === 'story-option-detail'), 'a note on the board keeps its facts for his hand');
assert.equal(boardBody.children[4].hidden, false, 'the head of the board is shown at the board');
assert.equal(sheet.hidden, true);
press('keydown', 'Digit1', '1'); press('keyup', 'Digit1', '1');
assert.equal(boardActions.length, 0, 'a number puts the note in his hand and takes nothing');
assert.equal(sheet.hidden, false);
assert.equal(boardRoot.dataset.note, 'kiosk');
assert(sheet.children[1].children.some(node => node.children?.[0]?.textContent === 'Where:'), 'the note in his hand shows its labelled facts');
press('keydown', 'Digit2', '2'); press('keyup', 'Digit2', '2');
press('keydown', 'Digit3', '3'); press('keyup', 'Digit3', '3');
assert.equal(boardRoot.dataset.note, 'kiosk', 'the numbers behind an open note do nothing');
assert.equal(boardActions.length, 0);
assert.equal(press('keydown', 'Escape', 'Escape').defaultPrevented, false, 'Escape reaches the game at the board too');
assert.equal(sheet.hidden, false, 'Escape is the game\'s pause key and does not close the note');
press('keydown', 'KeyB', 'b');
assert.equal(sheet.hidden, true, 'B puts the note back on the board');
assert.equal(boardActions.length, 0);
press('keydown', 'KeyR', 'r');
assert.equal(boardRoot.children[3].hidden, true, 'R recalls nothing at the board, which has no spoken lines');
boardNotes[0].focus();
press('keydown', 'Enter', 'Enter');
assert.equal(boardRoot.dataset.note, 'kiosk', 'Enter on a note opens it');
assert.equal(boardActions.length, 0, 'Enter on a note takes nothing');
sheet.children[2].children[1].focus();
press('keydown', 'Enter', 'Enter');
assert.equal(sheet.hidden, true, 'Enter on "Back to the board" hangs the note up');
assert.equal(boardActions.length, 0);
assert.equal(document.activeElement, boardNotes[0], 'the note that was hung up keeps the focus');
boardNotes[1].dispatchEvent(new Event('pointerenter'));
press('keydown', 'KeyF', 'f');
assert.equal(boardRoot.dataset.note, 'water', 'F opens the note he points at, not the one that kept the focus');
assert.equal(boardActions.length, 0, 'opening takes nothing');
press('keydown', 'KeyF', 'f');
assert.deepEqual(boardActions, [{type: 'select', index: 1}], 'F does what the open note offers');
boardView.update({...boardPage}, null, 'mission-board/read');
assert.equal(sheet.hidden, true, 'the board is redrawn with nothing in his hand');
press('keydown', 'KeyF', 'f');
assert.equal(boardActions.length, 1, 'F with no note in his hand or pointed at does nothing');
press('keydown', 'Digit3', '3'); press('keyup', 'Digit3', '3');
assert.deepEqual(boardActions.at(-1), {type: 'select', index: 2}, 'the tag for leaving needs no second step');
press('keydown', 'KeyB', 'b');
assert.deepEqual(boardActions.at(-1), {type: 'select', index: 2}, 'B at the board leaves it');
assert.equal(boardActions.length, 3);
// Any other conversation keeps its keys: Escape still reaches the game, and the board's parts stay out of sight.
boardView.update({...options, walking: false}, null, 'gate');
assert.equal(press('keydown', 'Escape', 'Escape').defaultPrevented, false, 'Escape reaches the game in another conversation');
assert.equal(boardActions.length, 3);
assert.equal(boardBody.children[4].hidden, true, 'the head of the board is not part of another conversation');
press('keydown', 'Digit1', '1'); press('keyup', 'Digit1', '1');
assert.deepEqual(boardActions.at(-1), {type: 'select', index: 0}, 'a number still chooses at once in another conversation');
boardView.dispose();
app._bindKeys();

// Leave the foreign interface, then capture and release through ordinary game input.
document.pointerLockElement = null;
assert(duel.talkInput({type: 'advance'}, page));
duel.step(.02);
assert.equal(duel.state.arena.worldJob.job.stepIndex, 2);
requestWhileWalking();
grant();
assert.equal(document.pointerLockElement, canvas);
document.exitPointerLock();
// STORY-NIGHT-2-FLOW: with story-choices on, a release outside a conversation frees the mouse and the game keeps running.
assert.equal(pauses, 0, 'manual release outside a conversation frees the mouse without pausing');
assert.equal(duel.state.paused, false);
// A mouse movement belongs to one simulation tick, even when a talk stays open.
const worldJob = duel.state.arena.worldJob;
worldJob.job.steps[worldJob.job.stepIndex] = {kind: 'talk', scene: {walking: true,
  lines: [{speaker: 'pim', words: 'Pull up a seat.'}], choices: [{id: 'leave', words: 'I will be going.'}]}};
worldJob.job.stepState = {};
duel.step(.02);
const beforeLook = duel.state.fighter.yaw;
duel.setFighterInput({lookX: 10});
duel.step(.02);
const afterLook = duel.state.fighter.yaw;
assert.notEqual(afterLook, beforeLook, 'the open-land talk lets the player look around');
duel.step(.02);
assert.equal(duel.state.fighter.yaw, afterLook, 'a consumed mouse movement cannot turn him again');
app._inputEvents.abort();
console.log('Story input passed: late, already-held and foreign lock ownership, conversation pause and a release that keeps playing.');

// Quantity keys act on the focused row and send the immutable displayed page back.
const quantityActions = [], quantityView = mountTalkView(stage, (action, page) => quantityActions.push({action, page}));
const egg = {id: 'eggs', words: 'Sell eggs', max: 5, amount: 0, quote: '0 for 0 scrap'};
const quantityPage = {...options, phase: 'amounts', walking: false, amounts: [egg]};
quantityView.update(quantityPage, null, 'eggs');
const list = stage.children.at(-1).children[0].children[3];
const row = list.children[0];
const amount = row.children[2], all = row.children[4];
assert.equal(document.activeElement, amount, 'the first quantity has focus as soon as the amounts page opens');
assert(press('keydown', 'ArrowUp', 'ArrowUp').defaultPrevented);
assert.deepEqual(quantityActions.at(-1), {action: {type: 'adjustAmount', id: 'eggs', by: 1}, page: quantityPage});
const adjusted = {...quantityPage, amounts: [{...egg, amount: 2, quote: '2 for 5 scrap'}]};
quantityView.update(adjusted, null, 'eggs');
assert.equal(list.children[0], row, 'adjusting an amount keeps the row and its focused control');
assert.equal(document.activeElement, amount);
assert.equal(row.children[0].children[1].textContent, '2 for 5 scrap', 'the row updates the quoted total');
press('keydown', 'Home', 'Home');
assert.deepEqual(quantityActions.at(-1).action, {type: 'setAmount', id: 'eggs', to: 'none'});
press('keydown', 'End', 'End');
assert.deepEqual(quantityActions.at(-1).action, {type: 'setAmount', id: 'eggs', to: 'all'});
all.click();
assert.deepEqual(quantityActions.at(-1).action, {type: 'setAmount', id: 'eggs', to: 'all'});
press('keydown', 'Enter', 'Enter');
assert.deepEqual(quantityActions.at(-1), {action: {type: 'confirmAmount', id: 'eggs'}, page: adjusted});
quantityView.dispose();
