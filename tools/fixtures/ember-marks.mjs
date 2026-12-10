// Test-only: the saved Everburn marks of an older career, written through the story save's own writers. The game no longer
// writes a job mark, so tests that need a save holding them build it here.
import {EMBER_KEY, EMBER_JOBS} from '../../src/story/ember-save.js';
import {writeStory} from '../../src/story/story-save.js';

export const withEmberRead = profile => writeStory(profile, EMBER_KEY, 'read');
export const withEmberJob = (profile, id) => writeStory(profile, EMBER_KEY, 'job', id);
export const withEmberEnd = profile => writeStory(profile, EMBER_KEY, 'end');
// A career that read the note and won the first `count` jobs (all six by default).
export function withEmberJobs(profile, count = EMBER_JOBS.length) {
  let current = withEmberRead(profile).profile;
  for (const id of EMBER_JOBS.slice(0, count)) current = withEmberJob(current, id).profile;
  return current;
}
