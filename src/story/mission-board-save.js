import {registerStory, writeStory} from './story-save.js';
import {readableMissionBoard} from './mission-board.js';

export const MISSION_BOARD_KEY = 'mission-board';
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
export function savedMissionBoard(profile) {
  const value = profile?.story?.[MISSION_BOARD_KEY];
  return profile?.story?.version === 1 && readableMissionBoard(value) ? value : null;
}
export function missionBoardWritable(profile) {
  return !Object.hasOwn(profile ?? {}, 'story') || object(profile.story) && profile.story.version === 1 &&
    (!Object.hasOwn(profile.story, MISSION_BOARD_KEY) || !!savedMissionBoard(profile));
}
registerStory({key: MISSION_BOARD_KEY, steps: ['keeping'], stepOf: () => 'keeping', writers: {
  keep: (entry, record) => readableMissionBoard(record) ? record : 'That board cannot be read by this game.',
}});
export function writeMissionBoard(profile, record) {
  if (!readableMissionBoard(record)) return {ok: false, changed: false, profile, reason: 'That board cannot be read by this game.'};
  if (!missionBoardWritable(profile)) return {ok: false, changed: false, profile, reason: 'That board belongs to another version of the game.'};
  if (JSON.stringify(savedMissionBoard(profile)) === JSON.stringify(record)) return {ok: true, changed: false, profile, reason: ''};
  return writeStory(profile, MISSION_BOARD_KEY, 'keep', structuredClone(record));
}
