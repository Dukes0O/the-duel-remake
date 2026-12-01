import {missionBriefing} from '../../../story/mission-board-briefing.js';
import {BOARD_CUES, BOARD_THIN, changeMissionNote, missionBoardList, missionNote, missionNoteWords,
  refreshMissionBoard} from '../../../story/mission-board.js';
import {BOARD_PLACE, missionPlace} from '../../../story/mission-board-places.js';
import {LAND} from '../../scablands-names.js';

const sceneId = 'mission-board/read';
const distance = (a, b) => a && b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity;
const cue = id => ({type: 'homeCue', cue: id});
function boardScene(board, facts) {
  const pinned = missionBoardList(board, 'pinned'), carried = missionBoardList(board, 'carried');
  return {id: sceneId, title: 'The board in Tin Town',
    lines: [...board.notices.map(words => ({speaker: 'you', words})),
      {speaker: 'you', words: (pinned.length < 6 ? BOARD_THIN + ' ' : '') + 'Point to a note and press F to take it or put it back.'}],
    choices: [...carried.map(row => ({id: 'return/' + row.id, words: `Put back ${row.title}.`, danger: row.danger, detail: [...missionNoteWords(row), ...missionBriefing(row, facts)].join('\n')})),
      ...pinned.map(row => ({id: 'take/' + row.id, words: `Take ${row.title}.`, danger: row.danger, detail: [...missionNoteWords(row), ...missionBriefing(row, facts)].join('\n')})),
      {id: 'leave', words: 'Leave the board.'}]};
}
export const missionBoardPart = {
  id: 'missionBoard',
  step(previous, {world, view, seconds}) {
    if (!view.openRoam || !view.missionBoard || world.missionBoardBlocked) return;
    const facts = {gate: true, storyChoices: true, homeGround: view.homeGround === true, ironLine: view.ironLine === true,
      ledger: world.ledger, open: world.open};
    let board = refreshMissionBoard(world.missionBoard, facts);
    if (!board) return;
    const state = {...previous, on: true, held: !!view.interact};
    const choices = [], requests = [], events = [];
    const point = view.onFoot ? view.fighter?.position : view.carPosition;
    if (!previous.on) {
      const carried = missionBoardList(board, 'carried');
      if (carried.length) requests.push({type: 'marker', place: {...missionPlace(carried[0], facts), radius: 6}});
    }
    const near = distance(point, BOARD_PLACE) <= 4;
    const inTown = distance(point, LAND.at('tin-town')) < 120;
    const newPins = missionBoardList(board, 'pinned').filter(row => world.missionBoard?.entries[row.id]?.status !== 'pinned');
    if (newPins.length) events.push(cue(BOARD_CUES.pin));
    if (inTown && !previous.inTown) {
      const fresh = Object.values(board.entries).filter(row => row.status === 'pinned' && !row.announced);
      if (fresh.length) {
        requests.push({type: 'say', lineId: 'mission-board/new/' + board.serial,
          text: 'Auntie Solder says, "There is fresh work on the board. Have a look when you can."'});
        events.push(cue(BOARD_CUES.new));
        for (const row of fresh) row.announced = true;
      }
    }
    state.inTown = inTown;
    for (const event of view.jobEvents ?? []) if (event.scene === sceneId) {
      if (['openTalkClosed', 'openTalkSkipped'].includes(event.type)) state.reading = false;
      if (event.type !== 'talkChoice') continue;
      state.reading = false;
      const [operation, id] = event.id.split('/');
      if (operation === 'leave') { board.notices = []; continue; }
      if (!near || view.missionActive) continue;
      const changed = changeMissionNote(board, id, operation);
      if (!changed) {
        requests.push({type: 'say', lineId: 'mission-board/full/' + seconds, text: 'Your pocket holds three notes. Put one back first.'});
        continue;
      }
      board = changed;
      const row = missionNote(id);
      events.push(cue(operation === 'take' ? BOARD_CUES.take : BOARD_CUES.pin));
      if (operation === 'take') {
        const at = missionPlace(row, facts);
        requests.push({type: 'marker', place: {...at, radius: 6}});
        requests.push({type: 'say', lineId: 'mission-board/told/' + id + '/' + seconds,
          text: `${row.asker} has heard that you took the note. ${row.voice}`});
      } else {
        const remaining = missionBoardList(board, 'carried')[0];
        requests.push({type: 'marker', place: remaining ? {...missionPlace(remaining, facts), radius: 6} : null});
      }
    }
    if (near && !view.missionActive && !view.homeTalking && !state.reading && view.interact && !previous.held) {
      state.reading = true;
      requests.push({type: 'talk', id: sceneId, speaker: 'you', radio: true, threadPriority: true, scene: boardScene(board, facts)});
      for (const entry of Object.values(board.entries)) if (entry.status === 'pinned') entry.seen = true;
    }
    state.prompt = near && !state.reading ? 'Press F to read the board in Tin Town.' : '';
    board = refreshMissionBoard(board, facts);
    if (!world.missionBoardActive || JSON.stringify(board) !== JSON.stringify(world.missionBoard)) choices.push({id: 'mission-board/' + Math.round(seconds * 1000), // whole milliseconds: a choice id takes no decimal point
      effects: [{type: 'missionBoard', record: board}]});
    return {state, choices, requests, events};
  },
};
