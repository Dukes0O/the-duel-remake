// TALK-READS-WHOLE: a storyline's talk holds its beat's lines, so the question stands above its choices; a beat whose talk
// waits calls the player over with its first line only; and lines handed over together are shown whole.
import assert from 'node:assert/strict';
import {captionSeconds, createCaptionQueue, DROP_AFTER_SECONDS} from '../src/story/caption-queue.js';
import ashWagon from '../src/story/threads/content/ash-wagon.js';
import saltMile from '../src/story/threads/content/salt-mile.js';
import {createThreadsPart} from '../src/world/open/parts/threads.js';
import {missionsPart} from '../src/world/open/parts/missions.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {newWorld} from '../src/world/open/open-record.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {ashWagonSpot} from '../src/world/open/content/ash-wagon-places.js';
import {saltMilePlace} from '../src/world/open/content/salt-mile-places.js';
import {FRIEND_STORIES} from '../src/world/open/content/friends-threads.js';
import {validateTalkScene} from '../src/story/talk.js';

// 1. A speech handed over whole is shown whole and in order; a late line from elsewhere is still dropped.
{
  const speech = ['A', 'B', 'C', 'D', 'E'].map(key => key + ' ' + 'x'.repeat(90));
  const play = queue => {
    const shown = [];
    for (let time = 0; time < 80; time += .05) {
      const text = queue.advance(time);
      if (text && shown.at(-1) !== text) shown.push(text);
    }
    return shown;
  };
  const whole = createCaptionQueue();
  for (const line of speech) whole.add(line, false, 0);
  assert.deepEqual(play(whole), speech, 'every line of a speech is shown, in order');
  assert.ok(speech.length * .6 * captionSeconds(speech[0]) > DROP_AFTER_SECONDS * 2, 'the speech is longer than a late line may wait');
  const crowded = createCaptionQueue();
  for (const line of speech) crowded.add(line, false, 0);
  crowded.add('From somewhere else.', false, 1);
  assert.deepEqual(play(crowded), speech, 'a line handed over later waits behind the speech and is dropped when late');
}

// 2. Rell's count starts as the player reaches her: the talk holds every line of the beat, nothing is captioned, and the
// talk names the reach it opened from.
{
  const id = ashWagon.id;
  const world = applyEffects(newWorld({seed: 1234, night: 13, embers: 8}), {id: 'fixture', effects: [{type: 'thread', id, to: 'count'}]}).world;
  const rell = ashWagonSpot(world, 'rell');
  const open = beginOpenLand({id: 'roam', steps: [{kind: 'roam'}], open: {world}});
  const result = stepOpenLand(open, {openRoam: true, checkpointsEnabled: true, partOfDay: 'day', onFoot: true,
    player: {position: rell}, carPosition: rell, missionHeightAt: () => 0}, .1, [createThreadsPart([ashWagon]), missionsPart]);
  const talk = result.requests.find(row => row.type === 'talk' && row.id === id + '/count/decision');
  assert.ok(talk, "Rell's talk opens");
  validateTalkScene(talk.scene);
  assert.equal(talk.scene.lines.length, 5);
  assert.ok(talk.scene.lines[0].words.startsWith('There are fewer jars'), talk.scene.lines[0].words);
  assert.equal(talk.scene.lines[0].speaker, 'wim');
  assert.deepEqual(result.requests.filter(row => row.type === 'say').map(row => row.text), [], 'nothing of the count is captioned');
  assert.equal(talk.within, 2.5);
  assert.equal(talk.group, id);
}

// 3. Lug's beat is reached at the start, but his talk waits until the player is at his tin: the first line calls the player
// over and gives way when the talk opens; the talk holds all four lines, the last of them above the choices.
{
  const id = saltMile.id;
  const world = applyEffects(newWorld({seed: 1234, night: 3, embers: 8, scrap: 32}), {id: 'fixture',
    effects: [{type: 'thread', id, to: 'stake'}]}).world;
  const spot = name => saltMilePlace(['salt-course', name]);
  const start = spot('start'), lug = spot('lug');
  const parts = [createThreadsPart([saltMile]), missionsPart];
  const frame = (open, at) => stepOpenLand(open, {openRoam: true, checkpointsEnabled: true, partOfDay: 'dusk', onFoot: true,
    player: {position: at}, carPosition: at, missionHeightAt: () => 0}, .1, parts);
  const arrived = frame(beginOpenLand({id: 'roam', steps: [{kind: 'roam'}], open: {world}}), start);
  const said = arrived.requests.filter(row => row.type === 'say');
  assert.ok(Math.hypot(start.x - lug.x, start.z - lug.z) > 3, 'the start is beyond talking reach of Lug');
  assert.equal(said.length, 1, 'one line calls the player over: ' + said.map(row => row.text).join(' | '));
  assert.equal(said[0].text, "Lug: I'm Lug. I'll race anyone who can get to the first drum.");
  assert.equal(said[0].givesWay, true);
  assert.equal(said[0].group, id);
  assert.equal(arrived.requests.some(row => row.type === 'talk'), false);
  const atTin = frame(arrived.open, lug);
  const talk = atTin.requests.find(row => row.type === 'talk');
  assert.ok(talk, "Lug's talk opens at his tin");
  // Before the first race Lug does not welcome the driver back (SALT-MILE-AND-TOLL).
  assert.deepEqual(talk.scene.lines.map(row => row.words), saltMile.beats.stake.lines.map(row => row.words)
    .filter(words => words !== 'Back for another go? Same stake as before.'));
  assert.equal(talk.within, 3);
  assert.equal(atTin.requests.some(row => row.type === 'say'), false, 'the call is not said again');
}

// 4. Every friends' storyline line that a talk holds fits the talk's limit and names its speaker.
for (const story of FRIEND_STORIES) for (const [beatId, beat] of Object.entries(story.beats))
  if (beat.choices?.length) for (const line of beat.lines ?? []) {
    assert.ok(typeof (line.as ?? line.speaker) === 'string' && (line.as ?? line.speaker), story.id + '/' + beatId + ' names a speaker');
    assert.ok(typeof line.words !== 'string' || line.words.length <= 260, story.id + '/' + beatId + ' line fits a talk: ' + line.words);
  }

console.log('TALK-READS-WHOLE: 4 checks passed.');
