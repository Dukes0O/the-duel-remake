import {installWalkingTown} from '../src/world/scablands-story-data.js';
import {validateTalkScene} from '../src/story/talk.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {missionNotes, BOARD_CUES, BOARD_POINTER, changeMissionNote, missionBoardList, missionNote,
  newMissionBoard, readableMissionBoard, refreshMissionBoard, missionNoteWords} from '../src/story/mission-board.js';
import {savedMissionBoard, writeMissionBoard} from '../src/story/mission-board-save.js';
import {boardForYard, missionBoardMarkup, useYardMissionBoard} from '../src/story/mission-board-ui.js';
import {yardHomeScreen} from '../src/screen-yard-home.js';
import {worldForProfile} from '../src/world/open/open-world.js';
import {settleOpenWorld} from '../src/world/open/open-save.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {missionBoardPart} from '../src/world/open/parts/mission-board.js';
import {createJobSolidGrid} from '../src/world/scablands-solids.js';
import {scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {BOARD_PLACE} from '../src/story/mission-board-places.js';
import {openMapMarks} from '../src/world/open/map-marks.js';
import {newHome, upgradeHome, canBorrowDrill, canBorrowDigger} from '../src/world/open/home-rule.js';
import {canRunTimber} from '../src/world/open/home-timber-rule.js';
import {canPlanHomeRaid} from '../src/world/open/home-raidout-rule.js';
import {apprenticeAway} from '../src/world/open/content/home-timber.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import {normalizeProfile, createProfile} from '../src/progression.js';

const MISSION_NOTES = missionNotes();
assert.equal(MISSION_NOTES, missionNotes(), 'board reads share a stable note catalog');
assert(MISSION_NOTES.every(Object.isFrozen) && Object.isFrozen(MISSION_NOTES), 'the shared catalog is immutable');
const flags = {enabled: () => true};
const off = {enabled: id => id !== 'mission-board'};
const esc = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const facts = {gate: true, storyChoices: true, homeGround: true, ironLine: true, open: null, ledger: null};
const ground = () => upgradeHome(newHome('Our ground'));
const condition = (id, home, extra = {}) => missionNote(id).condition({...facts, open: home ? {home} : null, ...extra});
const profile = {...createProfile(), wasteland: {...createProfile().wasteland, discoveredGate: true}};

assert.equal(condition('night-1', null, {gate: false}), false);
assert.equal(condition('night-1'), true);
assert(missionNoteWords(missionNote('night-1')).includes(
  'Danger: Risky on the East Road, rough in the Wash, scavengers on the Boneyard road.'));
assert.equal(condition('night-2'), true, 'Night 2 can be taken to skip Night 1; no false prerequisite');
assert.equal(condition('scablands'), true);
assert.equal(condition('ground'), false);
assert.equal(condition('ground', null, {open: {}}), true);
assert.equal(condition('ground', ground(), {homeGround: false}), false);
let h = ground();
for (const [id, gate] of [['timber', canRunTimber], ['drill', canBorrowDrill], ['digger', canBorrowDigger], ['rats', canPlanHomeRaid]]) {
  assert.equal(condition(id, h), gate(h));
}
h = {...h, builds: [...h.builds, {kind: 'coop', stage: 3}]};
assert.equal(condition('timber', h), false);
h.builds[0].stage = 4;
assert.equal(condition('timber', h), canRunTimber(h));
assert.equal(condition('drill', h), true);
h = {...h, apprentice: {outcome: {returned: false}}};
assert.equal(condition('flatbed', h), !apprenticeAway(h));
assert.equal(condition('timber', h), false);
h = {...h, apprentice: null, piles: [{building: {kind: 'tank'}}]};
assert.equal(condition('digger', h), canBorrowDigger(h));
h = {...h, raids: {...h.raids, lost: 1}};
assert.equal(condition('rats', h), true);
for (const id of ['kiosk', 'water', 'deeds', 'train', 'collection', 'milk']) assert.equal(condition(id, ground()), false, id);
h = ground();
h.vane.note.posted = 0; h.filter.invited = 0; h.deeds = {letter: null}; h.mule.opened = 0;
h.collection = {notice: 0}; h.mule.owned = 0;
for (const id of ['kiosk', 'water', 'deeds', 'train', 'collection', 'milk']) assert.equal(condition(id, h), true, id + ' accepts sitting zero');
assert.equal(condition('train', h, {ironLine: false}), false);
assert.equal(condition('milk', h, {ironLine: false}), false);
assert.equal(condition('memories'), true);
for (const row of MISSION_NOTES) {
  assert.ok(row.duration && row.worth && row.lead && row.asker && row.where);
  assert.ok(missionNoteWords(row).every(line => !line.includes('—') && /[.!?"]$/.test(line)), row.id + ' uses whole sentences');
  assert.ok(SOUND_BANK[BOARD_CUES.pin] && row.danger >= 1 && row.danger <= 3);
}

h.builds = [{kind: 'coop', stage: 4}, {kind: 'tank', stage: 4}];
h.raids.lost = 1; h.mule.owned = null;
const many = {...facts, open: {home: h}, ledger: {night: 1}};
let board = refreshMissionBoard(null, many);
assert.equal(missionBoardList(board, 'pinned').length, 6);
assert.ok(missionBoardList(board, 'waiting').length > 0);
const original = structuredClone(board);
for (let i = 0; i < 3; i++) {
  board = changeMissionNote(board, missionBoardList(board, 'pinned')[0].id, 'take');
  board = refreshMissionBoard(board, many);
}
assert.deepEqual(original, refreshMissionBoard(original, many), 'reading facts does not age notes');
assert.equal(missionBoardList(board, 'carried').length, 3);
assert.equal(changeMissionNote(board, missionBoardList(board, 'pinned')[0].id, 'take'), null);
const returned = missionBoardList(board, 'carried')[0].id;
board = changeMissionNote(board, returned, 'return');
assert.equal(board.entries[returned].status, 'pinned', 'return works with six pins by queuing the newest');
assert.equal(missionBoardList(board, 'pinned').length, 6);
assert.ok(readableMissionBoard(board));
let side = refreshMissionBoard(null, {...facts, open: {home: {...ground(), builds: [{kind: 'coop', stage: 4}]}}});
side = refreshMissionBoard(side, facts);
assert.equal(side.entries.timber.status, 'torn');
assert.equal(side.entries['night-1'].status, 'pinned', 'story notes never tear down');
assert.ok(side.notices.length);
assert.deepEqual(refreshMissionBoard(side, facts), side, 'tear notice is added once');
assert.equal(refreshMissionBoard(null, {...facts, gate: false}).serial, 0);

const old = createProfile(), snapshot = JSON.stringify(old);
assert.equal(savedMissionBoard(old), null);
boardForYard(old, flags);
assert.equal(JSON.stringify(old), snapshot, 'loading and projecting never add fields');
assert.deepEqual(normalizeProfile(old).story, old.story);
for (const story of [null, [], {version: 2, 'mission-board': board}, {version: 1, 'mission-board': {version: 2}}, {version: 1, 'mission-board': {}}]) {
  const p = {...old, story}, before = JSON.stringify(p);
  assert.equal(writeMissionBoard(p, board).ok, false);
  assert.equal(JSON.stringify(p), before);
}
const kept = writeMissionBoard({...profile, story: {version: 1, future: {keep: 7}}}, board).profile;
assert.deepEqual(kept.story.future, {keep: 7});
for (const invalid of [null, undefined, {}, {version: 2}]) {
  const result = writeMissionBoard(kept, invalid);
  assert.equal(result.ok, false);
  assert.equal(result.profile, kept, 'invalid writes cannot reset a kept board');
}
assert.deepEqual(normalizeProfile(kept).story['mission-board'], board);
assert.equal(boardForYard(kept, off), null);
const oldWall = yardHomeScreen({profile, playerName: 'Tester', panel: 'cards', escapeHTML: esc, featureFlags: off});
assert.ok(oldWall.includes('Five Cold Nights') && !oldWall.includes('data-mission-board'));
for (const action of ['story-night-1', 'story-night-2', 'story-open-roam', 'yard-ledger']) assert.ok(oldWall.includes(action));
const html = missionBoardMarkup(kept, flags, esc);
for (const row of missionBoardList(boardForYard(kept, flags), 'pinned')) assert.ok(html.includes(`data-mission-note="${row.id}"`));
for (const action of ['story-open-flatbed', 'story-open-timber', 'story-open-drill', 'story-open-digger', 'yard-ledger'])
  assert.ok(MISSION_NOTES.some(row => row.action === action), 'old destination stays reachable: ' + action);

let world = worldForProfile(profile, 3);
const start = structuredClone(world);
const view = {openRoam: true, missionBoard: true, onFoot: true, fighter: {position: BOARD_PLACE}, interact: false, homeGround: true, ironLine: true};
const tick = (state, extra, seconds) => missionBoardPart.step(state, {world, view: {...view, ...extra}, seconds});
let step = tick({}, {}, 1);
for (const choice of step.choices) world = applyEffects(world, choice).world;
assert.ok(world.missionBoardActive);
assert.ok(step.events.some(event => event.cue === BOARD_CUES.new));
const boardGrid = createJobSolidGrid();
installWalkingTown(boardGrid, {open: {parts: {missionBoard: {on: true}}}});
const boardUse = offset => ({interact: true, walkingGrid: boardGrid.walking, fighter: {position: {
  x: BOARD_PLACE.x, y: scablandsSurfaceHeightAt(BOARD_PLACE.x, BOARD_PLACE.z), z: BOARD_PLACE.z + offset}}});
const behindBoard = tick(step.state, boardUse(-1.5), 2);
assert.ok(!behindBoard.requests.some(request => request.scene) && !behindBoard.state.prompt,
  'the board blocks reading from its back');
step = tick(step.state, boardUse(1.5), 2);
assert.ok(step.requests.some(request => request.scene?.title === 'The board in Tin Town'));
const id = missionBoardList(world.missionBoard, 'pinned')[0].id;
step = tick(step.state, {jobEvents: [{type: 'talkChoice', scene: 'mission-board/read', id: 'take/' + id}]}, 3);
for (const choice of step.choices) world = applyEffects(world, choice).world;
assert.equal(world.missionBoard.entries[id].status, 'carried');
assert.ok(step.requests.some(request => request.type === 'marker'));
assert.ok(openMapMarks(world, () => null).sites.some(row => row.id === 'mission-board/' + id));
assert.equal(openMapMarks({...world, missionBoardActive: false}, () => null).sites.length, 0);
const settled = settleOpenWorld(profile, world, {atStart: start});
assert.equal(settled.ok, true);
assert.deepEqual(savedMissionBoard(settled.profile), world.missionBoard);
assert.equal(settleOpenWorld(settled.profile, world, {atStart: start}).ok, false, 'stale board writes refuse all settlement');
assert.equal(missionBoardPart.step({}, {world, view: {...view, missionBoard: false}, seconds: 0}), undefined);
const app = {profile, _switches: () => off, isYardHomeActive: () => true, wastelandUnlocked: () => true};
assert.equal(useYardMissionBoard(app, 'take', 'night-1'), false);
const homeSource = readFileSync(new URL('../src/world/open/parts/home.js', import.meta.url), 'utf8');
assert.ok(homeSource.includes('view.missionBoard ? [BOARD_POINTER]'));
assert.ok(BOARD_POINTER.includes('board in Tin Town'));
// Reloading a reconciled board still activates its map pins, only under the switch.
const reload = worldForProfile(settled.profile, 3);
for (const row of Object.values(reload.missionBoard.entries)) { row.seen = true; row.announced = true; }
const activated = missionBoardPart.step({}, {world: reload, view, seconds: 4});
assert.ok(activated.choices.length);
const activeReload = activated.choices.reduce((w, choice) => applyEffects(w, choice).world, reload);
// The open land's clock runs in fractions of a second; the board's choice must still be a valid id (drive of 30 November).
const fractional = missionBoardPart.step({}, {world: reload, view, seconds: 4.25});
assert.ok(fractional.choices.length);
for (const choice of fractional.choices) assert.doesNotThrow(() => applyEffects(reload, choice));
assert.ok(openMapMarks(activeReload, () => null).sites.some(row => row.id === 'mission-board/' + id));

// Full notes retain the original letters and current progress at either entrance.
import {missionBriefing} from '../src/story/mission-board-briefing.js';
import {VANE_WORDS} from '../src/world/open/content/home-vane.js';
const briefHome = ground(); briefHome.vane.note.posted = 0;
const briefFacts = {...facts, open: {home: briefHome}};
assert.ok(missionBriefing(missionNote('kiosk'), briefFacts).includes(VANE_WORDS.note));
const briefBoard = refreshMissionBoard(null, briefFacts);
const briefWorld = {...worldForProfile(profile, 4), open: {...worldForProfile(profile, 4).open, home: briefHome}, missionBoard: briefBoard};
const briefStep = missionBoardPart.step({}, {world: briefWorld, view: {...view, interact: true}, seconds: 5});
const scene = briefStep.requests.find(request => request.scene)?.scene;
validateTalkScene(scene);
assert.ok(scene.choices.find(row => row.id === 'take/kiosk').detail.includes(VANE_WORDS.note));
const noticeWorld = {...briefWorld, missionBoard: {...briefBoard, notices: Array(6).fill('The note for Tin Town work has been taken down.')}};
const noticeScene = missionBoardPart.step({}, {world: noticeWorld, view: {...view, interact: true}, seconds: 7}).requests.find(request => request.scene).scene;
validateTalkScene(noticeScene);
const carriedBrief = {...briefWorld, missionBoard: changeMissionNote(briefBoard, 'kiosk', 'take')};
const carriedStep = missionBoardPart.step({}, {world: carriedBrief, view: {...view, interact: true}, seconds: 6});
assert.ok(carriedStep.requests.find(request => request.scene).scene.choices.find(row => row.id === 'return/kiosk').detail.includes(VANE_WORDS.note));

// A failed save restores the in-memory player and produces no success sound.
const failedApp = {profile, players: {before: true}, player: {id: 'test'}, _switches: () => flags,
  isYardHomeActive: () => true, wastelandUnlocked: () => true, _refreshPlayer() {},
  _saveProfile() { this.players = {candidate: true}; this.player = {candidate: true}; return false; },
  duel: {emit() { throw new Error('An unsaved note must not sound successful.'); }}};
const failedPlayers = failedApp.players, failedPlayer = failedApp.player;
assert.equal(useYardMissionBoard(failedApp, 'take', 'night-1'), false);
assert.equal(failedApp.profile, profile); assert.equal(failedApp.players, failedPlayers); assert.equal(failedApp.player, failedPlayer);

// The Tin Town board stands independently of owning Home Ground.
import {createMissionBoardView} from '../src/world/open/mission-board-view.js';
const boardView = createMissionBoardView();
boardView.update({open: {parts: {missionBoard: {on: true}}}}, {}, 0, () => .25);
assert.equal(boardView.group.visible, true);
assert.equal(boardView.group.position.x, BOARD_PLACE.x);
assert.equal(boardView.group.children.length, 3);
boardView.update({open: {parts: {}}}, {}, 0);
assert.equal(boardView.group.visible, false); boardView.dispose();

// The look reads a record without taking a note, changing freshness or paying for wind.
import {pocketMarkup} from '../src/story/mission-board-look.js';
import {worldHudModel} from '../src/world/world-hud.js';
const lookRecord = refreshMissionBoard(null, {gate: true, storyChoices: true});
const lookJob = {open: {parts: {missionBoard: {on: true}}, world: {missionBoard: lookRecord}}};
const lookBefore = JSON.stringify(lookRecord), lookView = createMissionBoardView();
lookView.update(lookJob, {}, 0);
assert.equal(lookView.group.getObjectByName('pinned-mission-notes').children.filter(row => row.visible).length, 3);
lookView.update(lookJob, {}, 65);
assert.equal(lookView.group.getObjectByName('loose-note-presentation').visible, true);
assert.equal(JSON.stringify(lookRecord), lookBefore);
lookJob.open.world.missionBoard = changeMissionNote(lookRecord, 'night-1', 'take');
lookView.update(lookJob, {}, 66);
assert.equal(lookView.group.getObjectByName('pinned-mission-notes').children.filter(row => row.visible).length, 2);
const pocketModel = worldHudModel({worldJob: lookJob});
assert.deepEqual(pocketModel.pocket.map(row => row.id), ['night-1']);
assert.ok(pocketMarkup(pocketModel.pocket).includes('Night 1, Carry it in'));
lookJob.open.parts.missionBoard.on = false;
assert.deepEqual(worldHudModel({worldJob: lookJob}).pocket, []);
lookView.update(lookJob, {}, 67); assert.equal(lookView.group.visible, false); lookView.dispose();
console.log('Mission board: conditions, limits, return, tear-down, Yard/town, save and switch isolation passed.');

// Description and each fact retain the authored words and have their own line.
for (const note of MISSION_NOTES) {
  const words = missionNoteWords(note);
  assert.equal(words[0], note.text);
  for (const label of ['Where:', 'Mission time:', 'Danger:', 'What it changes:']) assert.equal(words.filter(line => line.startsWith(label)).length, 1);
  assert(!words.some(line => line.includes('☠')), 'skulls use vector icons instead of font glyphs');
}
const labelled = missionBoardMarkup(profile, flags, esc);
assert(labelled.includes('Where:') && labelled.includes('Mission time:') && labelled.includes('What it changes:'));
assert(labelled.includes('<svg'), 'the Yard notes use skull icons');
const townNote = scene.choices.find(choice => choice.id.startsWith('take/'));
assert(townNote, 'the fixture offers a pinned note');
assert(townNote.detail.includes('\nWhere:') && townNote.detail.includes('\nDanger:'), 'town notes retain separate fact lines');
assert.equal(townNote.danger, missionNote(townNote.id.slice(5)).danger);
