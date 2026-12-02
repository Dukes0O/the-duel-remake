// WW-LINES: every caption in docs/WASTELAND_WORLD.md section 5 is registered.
import assert from 'node:assert/strict';
import {EMBER_CAPTIONS, EMBER_LINE_IDS, EMBER_NOTE, EMBER_NOTE_ID} from '../src/story/ember-lines.js';
import {EVERBURN_JOBS} from '../src/world/jobs/everburn.js';
import {GAS_RUN_PATHS, gasRunJob, fieldBattleJob} from '../src/world/jobs/gas-run.js';
import {createJob, stepJob} from '../src/world/jobs/job-engine.js';
import {FURNACE_SKYLINE} from '../src/world/jobs/furnace-sightings.js';
import {captionText, storyLetter, storyLineKeys} from '../src/story/story-lines.js';

const EXPECTED = [
  ['Job 1 pickup', 'Cinder', 'Tin Town needs fire for its forge, so it can mend its pump.'],
  ['Job 1 pickup', 'Cinder', 'This is the last fire we have. Old Smoke says all fire belongs to his furnace.'],
  ['Job 1 pickup', 'Cinder', 'Take the East Road. The Ash Men hold the Girder Bridge. Burn their barricades.'],
  ['Job 1 start', 'Cinder', 'This pot holds the last of the Everburn. Don\'t drop it. I mean it.'],
  ['Job 1 start', 'Cinder', 'I\'ve bolted a flamethrower to your car. Press its number and burn anything in the way.'],
  ['First barricade', 'Cinder', 'Ash Men\'s fence. Get close, and burn it.'],
  ['Crash, pot spills', 'Cinder', 'You dropped my fire! Go back, I\'ve got more. Slower this time.'],
  ['Job 1 sighting', 'Cinder', 'See the smoke with wheels under it? That is Old Smoke\'s furnace. Keep the pot out of its sight.'],
  ['Ash Men turn back', 'Auntie Solder', 'Our guns cover the road. The Ash Men will not come any closer.'],
  ['Tin Town in sight', 'Auntie Solder', 'Is that smoke coming from your roof, or are you just pleased to see us?'],
  ['Job 1 won', 'Auntie Solder', 'A live ember. I haven\'t seen one in a year. Bring it in.'],
  ['Job 2 start', 'Auntie Solder', 'You can\'t get that car down my alleys. You\'ve legs, haven\'t you?'],
  ['Job 2 start', 'Cinder', 'Hold F to step out. Take my Hand Flamer. It only reaches six metres, so get close.'],
  ['First lamp', 'Cinder', 'One lit. Two more. Watch your eyebrows.'],
  ['Raiders', 'Cinder', 'Ash Men on the walkway. Fire works on them too.'],
  ['Job 2 won', 'Auntie Solder', 'Three lamps. Now we can see how bad it is. The board\'s by the door if you want work.'],
  ['Job 3 start', 'Auntie Solder', 'Thief! He\'s got my bellows! Heading for the Boneyard!'],
  ['In the Boneyard', 'Cinder', 'He\'s going through the planes. So are you.'],
  ['Falling behind', 'Cinder', 'Closer! You\'re losing him!'],
  ['Job 3 won', 'Cinder', 'Those are good bellows. Keep the flamethrower. You\'ve earned it.'],
  ['Job 3 sighting', 'Cinder', 'He was taking the bellows to the furnace. There it goes, out the far end.'],
  ['Job 4 start', 'Big Bess\'s driver, Moss', 'Bess does twenty miles an hour, downhill, with a tailwind. Keep them off us.'],
  ['Bess hit', 'Moss', 'That one hurt her feelings.'],
  ['Bess resting', 'Moss', 'She needs a minute. Hold on.'],
  ['Job 4 sighting', 'Moss', 'Furnace on the ridge, keeping pace with us. Bess does not like being watched.'],
  ['Job 4 won', 'Auntie Solder', 'Listen to that. That\'s a forge. That is a forge, you lovely thing.'],
  ['Job 5 start', 'Cinder', 'Old Smoke keeps the well key in the old mall. Leave the car outside. Too loud.'],
  ['Inside the mall', 'Cinder', 'Stay out of their lamps. If they see you, run. Nobody\'s cross with you for running.'],
  ['Key taken', 'Cinder', 'Got it? You\'ll walk slow with that. Mind the way back.'],
  ['Alarm', 'Cinder', 'They\'ve seen you! Run for the car!'],
  ['Job 5 won', 'Old Smoke', 'Little driver. You took my key. Come and give it back, up at the well.'],
  ['Job 6 start', 'Cinder', 'Hold them off while I work the valve. Three lots, I\'d guess.'],
  ['Waves over', 'Cinder', 'Valve\'s free. Hang on, what\'s that noise?'],
  ['Old Smoke appears', 'Old Smoke', 'Fire is mine. Everything goes grey in the end.'],
  ['Chase starts, after his first line', 'Old Smoke', 'If I cannot have the fire, nobody has it. I am going to put out your forge.'],
  ['Chase starts', 'Cinder', 'He is heading for Tin Town! When a door glows, hit it!'],
  ['First vent', 'Cinder', 'One down. Stay on him!'],
  ['Second vent', 'Old Smoke', 'My beautiful furnace! Stop that!'],
  ['Third vent', 'Cinder', 'That\'s it! Get clear! GET CLEAR!'],
  ['The gate burns', 'Auntie Solder', 'He has set the gate alight! We will mend it. You stop that furnace.'],
  ['The furnace reaches the gate with the right door broken', 'Auntie Solder', 'That is close enough, Smoke. Look at the state of you. Go home.'],
  ['Job 6 won', 'Cinder', 'Well, look at that. A hundred years old and still showing off.'],
  ['Job 6 won', 'Cinder', 'I\'m with you now, if you\'ll have me. Nobody else lets me bring the pot.'],
  ['Job 6 won', 'Hollis', 'I can see that fire from the gate. Good work, driver. The boiler has its parts.'],
  ["The well's defence fails and the wave starts again", 'Cinder', 'They reached the valve! I have shut it again. Same lot, once more.'],
  ['The soup spills', 'Auntie Solder', 'That was my good soup! Come back. There is more in the pot, and less in my patience.'],
  // RUN-GAS: the six lines of the gas run, word for word from docs/board/cards/RUN-GAS.md.
  ['A long road run starts', 'Moss', 'The long way round, then. Bess likes a quiet road.'],
  ['A Boneyard road run starts', 'Moss', 'Through the Boneyard. Keep your eyes on the planes; that is where they wait.'],
  ['The first raid of a run appears', 'Moss', 'Here they come. Keep them off the tank.'],
  ['A run arrives with Bess at 70 health or more', 'Moss', 'Every drop delivered. Bess thanks you, in her way.'],
  ['A run arrives with Bess under 70 health', 'Moss', 'We are here, and most of the gas is too. That will do.'],
  ['An ambush gives up', 'Moss', 'They have had enough of waiting. Go, go, go.'],
  ['The feud reaches War party', 'Auntie Solder', 'They have stopped raiding and started gathering. That is a war party, driver. Mind how you go.'],
  // FIELD-BATTLE-ASH: the seven lines of the battle on the Boneyard road, word for word from docs/board/cards/FIELD-BATTLE-ASH.md.
  ['The battle starts', 'Moss', 'That is his furnace on the road behind us. Somebody pulled it out of the well.'],
  ['The furnace comes out', 'Clinker', 'You put him in the well. I am putting you in the ground.'],
  ['A door breaks', 'Clinker', 'That door was the last thing he made. You will pay for that door.'],
  ['Cinders land on Big Bess', 'Moss', 'It is throwing fire on the tank! Get it off us!'],
  ['The furnace dies', 'Cinder', 'That is the last of his fire, and it went out on a road. Bring the gas home.'],
  ['Big Bess arrives with the furnace still rolling', 'Auntie Solder', 'The gas is in and the gate is shut. That thing will be back. Next time, finish it.'],
  ['The battle is won', 'Auntie Solder', 'No more toll on the Boneyard road. Tin Town owes you a supper.'],
];

assert.equal(Object.keys(EMBER_CAPTIONS).length, EXPECTED.length, 'every table caption is included');
assert.equal(EMBER_LINE_IDS.length, EXPECTED.length + 1, 'the note is included in the owned ids');
assert.equal(new Set(EMBER_LINE_IDS).size, EMBER_LINE_IDS.length, 'all ids are unique');
assert.ok(EMBER_LINE_IDS.every(id => id.startsWith('story.ember.')), 'ids use story.ember.*');
const entries = Object.values(EMBER_CAPTIONS);
assert.deepEqual(entries.map(({where, who, text}) => [where, who, text]), EXPECTED, 'captions match the design table word for word');
assert.ok(entries.every(({who, where, text, captionOnly}) => who && where && text && captionOnly === true), 'every caption has a speaker, place and words');
assert.ok(entries.every(({text}) => !text.includes(String.fromCharCode(0x2014))), 'captions contain no em dash');
// EVERBURN-RUN-AT-TOWN: seven new lines, and the old chase line is gone. The ids are the card's, except that the card's
// Job 1 sighting line (cinder.21) would have taken the id of the existing Job 6 line, so it is cinder.24.
const NEW_IDS = {'story.ember.cinder.24': 'Job 1 sighting', 'story.ember.cinder.22': 'Job 3 sighting', 'story.ember.moss.4': 'Job 4 sighting',
  'story.ember.old-smoke.4': 'Chase starts, after his first line', 'story.ember.cinder.23': 'Chase starts',
  'story.ember.auntie-solder.7': 'The gate burns', 'story.ember.auntie-solder.8': 'The furnace reaches the gate with the right door broken'};
for (const [id, where] of Object.entries(NEW_IDS)) assert.equal(EMBER_CAPTIONS[id]?.where, where, `${id} is registered for ${where}`);
assert.equal(EMBER_CAPTIONS['story.ember.cinder.17'], undefined, 'the old chase line cinder.17 is removed');
assert.match(EMBER_CAPTIONS['story.ember.cinder.21'].text, /^I'm with you now/, 'the existing Job 6 line cinder.21 is unchanged');
const chase = EVERBURN_JOBS[5].steps[1];
assert.deepEqual([chase.startLineId, ...[].concat(chase.afterStartLineId)], ['story.ember.old-smoke.2', 'story.ember.cinder.23', 'story.ember.old-smoke.4'],
  'the chase starts with Old Smoke\'s first line, then Cinder\'s instruction, then Old Smoke\'s second line');
assert.equal(chase.what, 'Stop the furnace before it reaches Tin Town. Hit a door while it glows.', 'the job\'s line on screen names Tin Town');
assert.equal(EMBER_NOTE.id, EMBER_NOTE_ID);
assert.equal(EMBER_NOTE.text, "Driver, Tin Town's forge has gone cold, and without a forge nobody can make boiler parts. A woman named Cinder is waiting at the back gate of our yard with a pot of fire. She has a bad attitude, and I like her. Go and talk to her. Hollis");
assert.equal(EMBER_NOTE.spoken, false, 'Hollis\'s note is never spoken');
assert.deepEqual(storyLineKeys().includes('ember'), true, 'the Everburn registers its story');
assert.equal(storyLetter('ember'), EMBER_NOTE, 'the note is available as the story letter');
for (const [id, caption] of Object.entries(EMBER_CAPTIONS)) assert.equal(captionText(id), caption.text, `${id} is registered`);
assert.equal(captionText(EMBER_NOTE_ID), null, 'the note is not a caption');
// The three sightings: each line plays once, through the job's own line player, at the moment the card gives.
function lineIdsHeard(job, viewAt, seconds, dt = 0.1) {
  const heard = [];
  for (let t = 0; t < seconds; t += dt) {
    job = stepJob(job, viewAt(t), dt);
    for (const request of job.requests) if (request.type === 'say' && request.lineId) heard.push(request.lineId);
  }
  return {heard, job};
}
{
  // Job 1: Cinder speaks once, when the player first comes within 260 m of the furnace on the skyline.
  const at = (x, z) => ({player: {position: {x, y: 0, z}}, actors: []});
  const far = lineIdsHeard(createJob(EVERBURN_JOBS[0], 1), () => at(0, 0), 12);
  assert.ok(!far.heard.includes('story.ember.cinder.24'), 'job 1: nothing is said while the furnace is out of sight');
  const near = lineIdsHeard(far.job, () => at(FURNACE_SKYLINE.x - 233, FURNACE_SKYLINE.z), 12);
  assert.equal(near.heard.filter(id => id === 'story.ember.cinder.24').length, 1, 'job 1: Cinder points out the furnace once, 233 m away');
  const again = lineIdsHeard(near.job, () => at(FURNACE_SKYLINE.x, FURNACE_SKYLINE.z + 50), 12);
  assert.ok(!again.heard.includes('story.ember.cinder.24'), 'job 1: she does not say it twice');
  const edge = lineIdsHeard(createJob(EVERBURN_JOBS[0], 1), () => at(FURNACE_SKYLINE.x - 270, FURNACE_SKYLINE.z), 12);
  assert.ok(!edge.heard.includes('story.ember.cinder.24'), 'job 1: 270 m away is still too far');
}
{
  // Job 3: health alone cannot stop him. The third hard meeting stops him,
  // collection plays Cinder's line, and the nine-second hold cannot be skipped.
  const thief = () => ({onFoot:false,speedKmh:0,carPosition:{x:0,z:0},
    player:{position:{x:0,y:0,z:0}},actors:[{id:'ash-man-bellows-thief',position:{x:5,y:0,z:0},health:0}]});
  const start = lineIdsHeard(createJob(EVERBURN_JOBS[2],1),thief,10);
  assert.ok(!start.heard.includes('story.ember.cinder.22') && !start.job.done,
    'job 3: health loss alone cannot collect the bellows');
  start.job.stepState.knocks=2;
  // Stopped among the wrecks (`inBoneyard`), where the furnace is seen going; on the road Cinder has another line.
  const caught=lineIdsHeard(start.job,()=>({...thief(),bellows:{carContact:true,meetingKmh:20,inBoneyard:true}}),1);
  assert.equal(caught.heard.filter(id=>id==='story.ember.cinder.22').length,1,
    'job 3: Cinder says it once at collection after the third knock');
  assert.equal(caught.job.done,false,'job 3: the nine-second hold is still running');
  const beforeNine=lineIdsHeard(caught.job,thief,6);
  assert.equal(beforeNine.job.done,false,'job 3: seven seconds is too early to finish');
  const after=lineIdsHeard(beforeNine.job,thief,5);
  assert.equal(after.job.done,true,'job 3: collected bellows finish after nine seconds');
  assert.ok(![...beforeNine.heard,...after.heard].includes('story.ember.cinder.22'),'job 3: she says it once');
}
{
  // Job 4: Moss speaks once, when Big Bess has gone 30% of her road.
  const bess = share => ({player: {position: {x: 0, y: 0, z: 0}}, actors: [{id: 'big-bess', position: {x: 400, y: 0, z: 300}, health: 100, pathProgress: .5, share}]});
  const early = lineIdsHeard(createJob(EVERBURN_JOBS[3], 1), () => bess(.29), 12);
  assert.ok(!early.heard.includes('story.ember.moss.4'), 'job 4: nothing at 29% of the road');
  const there = lineIdsHeard(early.job, () => bess(.31), 12);
  assert.equal(there.heard.filter(id => id === 'story.ember.moss.4').length, 1, 'job 4: Moss says it at 31%');
  const later = lineIdsHeard(there.job, () => bess(.6), 12);
  assert.ok(!later.heard.includes('story.ember.moss.4'), 'job 4: and does not say it twice');
}

{
  // The meeting now owns the introduction; the shared world hold owns arrival.
  const definition = EVERBURN_JOBS[3], step = definition.steps[0];
  const named = [step.restLineId, ...step.sayAtShare.map(item => item.lineId),
    step.gasArrivalLineId, definition.lineId];
  assert.ok(named.every(id => EMBER_CAPTIONS[id]), `every existing line job 4 names has words: ${named.filter(id => !EMBER_CAPTIONS[id])}`);
  assert.ok(Object.values(definition.captions).every(text => typeof text === 'string' && text.startsWith('Moss: ')),
    "the new meeting, flash and dry captions contain Moss's words");
  assert.ok(!Object.hasOwn(step, 'wonLineId'), 'job 4 has no won line of an id without words');
  const bess = (atDestination, share = 0) => ({player:{position:step.meeting.position},speedKmh:0,
    actors:[{id:'big-bess',position:step.path[0].position,health:100,pathIndex:1,
      pathProgress:share,atDestination,share}]});
  const outside = lineIdsHeard(createJob(definition,1), () => ({...bess(false),player:{position:step.carStart}}),3);
  assert.deepEqual(outside.heard, [], 'Moss waits for the car to stop beside him');
  const began = lineIdsHeard(outside.job, () => bess(false),12);
  assert.deepEqual(began.heard, ['gas.meeting.1','gas.meeting.2','gas.meeting.3','story.ember.moss.1'],
    "the three new lines lead into Moss's existing line, once each");
  const midway = lineIdsHeard(began.job, () => bess(false,.5),12);
  assert.ok(midway.heard.includes('story.ember.moss.4'), 'job 4 passes its furnace sighting on the way');
  const arriving = stepJob(midway.job,bess(true,1),.1);
  assert.equal(arriving.done,true,'the escort hands the arrival to the world hold');
  assert.ok(arriving.events.some(event => event.type === 'gasArrived'));
  assert.deepEqual(step.arrivalHold,{seconds:9,catchAt:5},'arrival uses the shared nine-second hold');
  assert.equal(step.gasArrivalLineId,'story.ember.auntie-solder.6',"the hold says Auntie Solder's existing line");
}
{
  // RUN-GAS: the six lines of the gas run, each at the moment the card gives.
  const road = (id, extra = {}) => ({player: {position: {x: 0, y: 0, z: 0}}, difficulty: 'medium',
    actors: [{id: 'big-bess', position: {x: -424, y: 0, z: 304}, health: 100, pathIndex: 1, pathProgress: .1, atDestination: false, ...extra}]});
  const startOf = job => lineIdsHeard(createJob(job, 1), () => road('x'), 1).heard;
  assert.deepEqual(startOf(gasRunJob({road: 'long'})), ['story.ember.moss.5'], 'a long road run starts with Moss\'s long road line');
  assert.deepEqual(startOf(gasRunJob({road: 'boneyard'})), ['story.ember.moss.6'], 'a Boneyard road run starts with Moss\'s Boneyard line');
  assert.ok(EMBER_CAPTIONS[startOf(gasRunJob({road: 'long'}))[0]].text.startsWith('The long way round'), 'and the id has the card\'s words');

  // The first raid of a run: said once, when the first ambush appears; never again, not even after a rest and restart.
  const raided = gasRunJob({road: 'boneyard', feud: 2, runs: 0});
  // Big Bess standing on her road `metres` from the well, with the index of the place she is heading for.
  const onRoad = metres => {
    const places = GAS_RUN_PATHS.boneyard.map(item => item.position);
    let left = metres;
    for (let i = 1; i < places.length; i++) {
      const length = Math.hypot(places[i].x - places[i - 1].x, places[i].z - places[i - 1].z);
      if (left <= length) return {position: {x: places[i - 1].x + (places[i].x - places[i - 1].x) * left / length, y: 0, z: places[i - 1].z + (places[i].z - places[i - 1].z) * left / length}, pathIndex: i};
      left -= length;
    }
    throw new Error('off the road');
  };
  const raidAt = raided.steps[0].ambushes[0].metres;
  const started = lineIdsHeard(createJob(raided, 1), () => road('x'), 3);
  assert.ok(!started.heard.includes('story.ember.moss.7'), 'no raid line while the first ambush is far away');
  const first = lineIdsHeard(started.job, () => road('x', onRoad(raidAt - 100)), 1);
  assert.equal(first.heard.filter(id => id === 'story.ember.moss.7').length, 1, 'the first raid says "Here they come"');
  const second = lineIdsHeard(first.job, () => road('x', onRoad(raidAt + 5)), 3);
  assert.ok(!second.heard.includes('story.ember.moss.7'), 'and does not say it again');
  const quiet = gasRunJob({road: 'long', feud: 2});
  assert.ok(!lineIdsHeard(createJob(quiet, 1), () => road('x'), 3).heard.includes('story.ember.moss.7'), 'a quiet road has no raid and no raid line');

  // An ambush gives up after two rests on the same stretch: Moss says so once for that stretch (the escort's own state decides).
  assert.equal(raided.steps[0].giveUpLineId, 'story.ember.moss.10', 'a run names the give-up line');
  assert.equal(EVERBURN_JOBS[3].steps[0].giveUpLineId, 'story.ember.moss.10', 'and so does job 4');
  assert.equal(EMBER_CAPTIONS['story.ember.moss.10'].text, 'They have had enough of waiting. Go, go, go.', 'with the card words');

  // Arrival: Moss's line for how Bess comes in, then Auntie Solder's only when this arrival takes the feud to War party.
  const arrival = (job, health) => {
    let state = lineIdsHeard(createJob(job, 1), () => road('x'), 3).job;
    const out = lineIdsHeard(state, () => road('x', {health, atDestination: true, pathProgress: 1, pathIndex: 7}), 12);
    return {heard: out.heard.filter(id => /^story\.ember\.(moss\.[89]|auntie-solder\.9)$/.test(id)), done: out.job.done};
  };
  for (const [health, id] of [[100, 'story.ember.moss.8'], [70, 'story.ember.moss.8'], [69.9, 'story.ember.moss.9'], [1, 'story.ember.moss.9']]) {
    const out = arrival(gasRunJob({road: 'long', feud: 2}), health);
    assert.deepEqual(out.heard, [id], `a long road run arriving with Bess at ${health} health says ${id}`);
    assert.equal(out.done, true, 'and the run finishes after the line');
  }
  assert.deepEqual(arrival(gasRunJob({road: 'boneyard', feud: 3}), 100).heard, ['story.ember.moss.8', 'story.ember.auntie-solder.9'],
    'a Boneyard run that moves the feud from Hunting to War party also says Auntie Solder\'s line, once');
  assert.deepEqual(arrival(gasRunJob({road: 'boneyard', feud: 3}), 50).heard, ['story.ember.moss.9', 'story.ember.auntie-solder.9'], 'with Moss\'s hurt line when Bess is hurt');
  for (const [name, job] of [['Raiding', gasRunJob({road: 'boneyard', feud: 2})], ['War party already', gasRunJob({road: 'boneyard', feud: 4})],
    ['Hunting by the long road', gasRunJob({road: 'long', feud: 3})], ['Watching', gasRunJob({road: 'boneyard', feud: 1})]])
    assert.ok(!arrival(job, 100).heard.includes('story.ember.auntie-solder.9'), `Auntie Solder says nothing on arrival from ${name}`);
}

{
  // FIELD-BATTLE-ASH: the battle starts with Moss's line; it closes on Auntie Solder's line for how it ended, fixed the moment Big Bess
  // arrives. The lines said in play (Clinker's, Moss's about the cinders, Cinder's at the death) come from the furnace's events in the
  // job mode and are checked in tools/test-field-battle.mjs.
  const job = fieldBattleJob({runs: 0, difficulty: 'medium'});
  const view = (extra = {}, furnace = {health: 3}) => ({player: {position: {x: 0, y: 0, z: 0}}, difficulty: 'medium', actors: [
    {id: 'big-bess', position: {x: -424, y: 0, z: 304}, health: 100, pathIndex: 1, pathProgress: .1, atDestination: false, ...extra},
    ...(furnace ? [{id: 'old-smoke-furnace', position: {x: -500, y: 0, z: 300}, ...furnace}] : [])]});
  assert.deepEqual(lineIdsHeard(createJob(job, 1), () => view(), 1).heard, ['story.ember.moss.6'], 'the battle starts with Moss\'s Boneyard line; his line about the furnace is said when it comes out');
  const closing = (furnace, atEnd = {atDestination: true, pathProgress: 1, pathIndex: 7}, later = furnace) => {
    const started = lineIdsHeard(createJob(job, 1), () => view(), 3).job;
    const arrived = lineIdsHeard(started, () => view(atEnd, furnace), 0.5);
    // A door broken while the line plays does not change which line it was.
    const rest = lineIdsHeard(arrived.job, () => view(atEnd, later), 12);
    return {heard: [...arrived.heard, ...rest.heard].filter(id => /auntie-solder|moss\.(8|9)/.test(id)), done: rest.job.done, heldAtFirst: arrived.job.done};
  };
  const won = closing({health: 0});
  assert.deepEqual(won.heard, ['story.ember.auntie-solder.11'], 'arriving with the furnace dead, Auntie Solder says the battle is won, and only that');
  assert.equal(won.heldAtFirst, false, 'and the job holds while the line shows');
  assert.equal(won.done, true, 'then it ends');
  assert.deepEqual(closing({health: 3}).heard, ['story.ember.auntie-solder.10'], 'arriving with the furnace still rolling, Auntie Solder says it will be back');
  assert.deepEqual(closing({health: 3}, undefined, {health: 0}).heard, ['story.ember.auntie-solder.10'], 'a door broken while that line plays does not turn it into a win');
  assert.deepEqual(closing({health: 0}, undefined, {health: 3}).heard, ['story.ember.auntie-solder.11'], 'nor the other way round');
  assert.deepEqual(closing(null).heard, ['story.ember.auntie-solder.10'], 'arriving before the furnace came out counts as the furnace still rolling');
}

console.log(`test-ember-lines: ${EXPECTED.length} captions and note passed`);
