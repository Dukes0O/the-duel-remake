import {controlCaption as line, controlKey} from '../control-text.js';
// The Everburn's words (docs/WASTELAND_WORLD.md section 5). Captions use the
// radio click; no voice file or new sound cue. Hollis's opening note is never
// spoken. Words only: nothing here changes a race, a fight or a save.
import {registerStoryLines} from './story-lines.js';

const note = (id, who, where, text) => Object.freeze({id, who, where, spoken: false, text});

export const EMBER_NOTE_ID = 'story.ember.hollis.note';
export const EMBER_NOTE = note(EMBER_NOTE_ID, 'Hollis (a note, never spoken)', 'The Story Wall, opening note',
  "Driver, Tin Town's forge has gone cold, and without a forge nobody can make boiler parts. A woman named Cinder is waiting at the back gate of our yard with a pot of fire. She has a bad attitude, and I like her. Go and talk to her. Hollis");

export const EMBER_CAPTIONS = Object.freeze({
  'story.ember.cinder.pickup.1': line('Cinder', 'Job 1 pickup', 'Tin Town needs fire for its forge, so it can mend its pump.'),
  'story.ember.cinder.pickup.2': line('Cinder', 'Job 1 pickup', 'This is the last fire we have. Old Smoke says all fire belongs to his furnace.'),
  'story.ember.cinder.pickup.3': line('Cinder', 'Job 1 pickup', 'Take the East Road. The Ash Men hold the Girder Bridge. Burn their barricades.'),
  'story.ember.cinder.1': line('Cinder', 'Job 1 start', 'This pot holds the last of the Everburn. Don\'t drop it. I mean it.'),
  'story.ember.cinder.2': line('Cinder', 'Job 1 start', 'I\'ve bolted a flamethrower to your car. Press its number and burn anything in the way.'),
  'story.ember.cinder.3': line('Cinder', 'First barricade', 'Ash Men\'s fence. Get close, and burn it.'),
  'story.ember.cinder.4': line('Cinder', 'Crash, pot spills', 'You dropped my fire! Go back, I\'ve got more. Slower this time.'),
  'story.ember.cinder.24': line('Cinder', 'Job 1 sighting', 'See the smoke with wheels under it? That is Old Smoke\'s furnace. Keep the pot out of its sight.'),
  'story.ember.auntie-solder.retreat': line('Auntie Solder', 'Ash Men turn back', 'Our guns cover the road. The Ash Men will not come any closer.'),
  'story.ember.auntie-solder.1': line('Auntie Solder', 'Tin Town in sight', 'Is that smoke coming from your roof, or are you just pleased to see us?'),
  'story.ember.auntie-solder.2': line('Auntie Solder', 'Job 1 won', 'A live ember. I haven\'t seen one in a year. Bring it in.'),
  'story.ember.auntie-solder.3': line('Auntie Solder', 'Job 2 start', 'You can\'t get that car down my alleys. You\'ve legs, haven\'t you?'),
  'story.ember.cinder.5': line('Cinder', 'Job 2 start', `Hold ${controlKey('car', 'interact')} to step out. Take my Hand Flamer. It only reaches six metres, so get close.`),
  'story.ember.cinder.6': line('Cinder', 'First lamp', 'One lit. Two more. Watch your eyebrows.'),
  'story.ember.cinder.7': line('Cinder', 'Raiders', 'Ash Men on the walkway. Fire works on them too.'),
  'story.ember.auntie-solder.4': line('Auntie Solder', 'Job 2 won', 'Three lamps. Now we can see how bad it is. The board\'s by the door if you want work.'),
  'story.ember.auntie-solder.5': line('Auntie Solder', 'Job 3 start', 'Thief! He\'s got my bellows! Heading for the Boneyard!'),
  'story.ember.cinder.8': line('Cinder', 'In the Boneyard', 'He\'s going through the planes. So are you.'),
  'story.ember.cinder.9': line('Cinder', 'Falling behind', 'Closer! You\'re losing him!'),
  'story.ember.cinder.10': line('Cinder', 'Job 3 won', 'Those are good bellows. Keep the flamethrower. You\'ve earned it.'),
  'story.ember.cinder.22': line('Cinder', 'Job 3 sighting', 'He was taking the bellows to the furnace. There it goes, out the far end.'),
  'story.ember.moss.1': line('Big Bess\'s driver, Moss', 'Job 4 start', 'Bess does twenty miles an hour, downhill, with a tailwind. Keep them off us.'),
  'story.ember.moss.2': line('Moss', 'Bess hit', 'That one hurt her feelings.'),
  'story.ember.moss.3': line('Moss', 'Bess resting', 'She needs a minute. Hold on.'),
  'story.ember.moss.4': line('Moss', 'Job 4 sighting', 'Furnace on the ridge, keeping pace with us. Bess does not like being watched.'),
  'story.ember.auntie-solder.6': line('Auntie Solder', 'Job 4 won', 'Listen to that. That\'s a forge. That is a forge, you lovely thing.'),
  'story.ember.cinder.11': line('Cinder', 'Job 5 start', 'Old Smoke keeps the well key in the old mall. Leave the car outside. Too loud.'),
  'story.ember.cinder.12': line('Cinder', 'Inside the mall', 'Stay out of their lamps. If they see you, run. Nobody\'s cross with you for running.'),
  'story.ember.cinder.13': line('Cinder', 'Key taken', 'Got it? You\'ll walk slow with that. Mind the way back.'),
  'story.ember.cinder.14': line('Cinder', 'Alarm', 'They\'ve seen you! Run for the car!'),
  'story.ember.old-smoke.1': line('Old Smoke', 'Job 5 won', 'Little driver. You took my key. Come and give it back, up at the well.'),
  'story.ember.cinder.15': line('Cinder', 'Job 6 start', 'Hold them off while I work the valve. Three lots, I\'d guess.'),
  'story.ember.cinder.16': line('Cinder', 'Waves over', 'Valve\'s free. Hang on, what\'s that noise?'),
  'story.ember.old-smoke.2': line('Old Smoke', 'Old Smoke appears', 'Fire is mine. Everything goes grey in the end.'),
  'story.ember.old-smoke.4': line('Old Smoke', 'Chase starts, after his first line', 'If I cannot have the fire, nobody has it. I am going to put out your forge.'),
  'story.ember.cinder.23': line('Cinder', 'Chase starts', 'He is heading for Tin Town! When a door glows, hit it!'),
  'story.ember.cinder.18': line('Cinder', 'First vent', 'One down. Stay on him!'),
  'story.ember.old-smoke.3': line('Old Smoke', 'Second vent', 'My beautiful furnace! Stop that!'),
  'story.ember.cinder.19': line('Cinder', 'Third vent', 'That\'s it! Get clear! GET CLEAR!'),
  'story.ember.auntie-solder.7': line('Auntie Solder', 'The gate burns', 'He has set the gate alight! We will mend it. You stop that furnace.'),
  'story.ember.auntie-solder.8': line('Auntie Solder', 'The furnace reaches the gate with the right door broken', 'That is close enough, Smoke. Look at the state of you. Go home.'),
  'story.ember.cinder.20': line('Cinder', 'Job 6 won', 'Well, look at that. A hundred years old and still showing off.'),
  'story.ember.cinder.21': line('Cinder', 'Job 6 won', 'I\'m with you now, if you\'ll have me. Nobody else lets me bring the pot.'),
  'story.ember.hollis.1': line('Hollis', 'Job 6 won', 'I can see that fire from the gate. Good work, driver. The boiler has its parts.'),
  'story.ember.cinder.26': line('Cinder', "The well's defence fails and the wave starts again", 'They reached the valve! I have shut it again. Same lot, once more.'),
  'story.ember.auntie-solder.12': line('Auntie Solder', 'The soup spills', 'That was my good soup! Come back. There is more in the pot, and less in my patience.'),
  // RUN-GAS (docs/board/cards/RUN-GAS.md): the gas run, once the six jobs are won.
  'story.ember.moss.5': line('Moss', 'A long road run starts', 'The long way round, then. Bess likes a quiet road.'),
  'story.ember.moss.6': line('Moss', 'A Boneyard road run starts', 'Through the Boneyard. Keep your eyes on the planes; that is where they wait.'),
  'story.ember.moss.7': line('Moss', 'The first raid of a run appears', 'Here they come. Keep them off the tank.'),
  'story.ember.moss.8': line('Moss', 'A run arrives with Bess at 70 health or more', 'Every drop delivered. Bess thanks you, in her way.'),
  'story.ember.moss.9': line('Moss', 'A run arrives with Bess under 70 health', 'We are here, and most of the gas is too. That will do.'),
  'story.ember.moss.10': line('Moss', 'An ambush gives up', 'They have had enough of waiting. Go, go, go.'),
  'story.ember.auntie-solder.9': line('Auntie Solder', 'The feud reaches War party', 'They have stopped raiding and started gathering. That is a war party, driver. Mind how you go.'),
  // FIELD-BATTLE-ASH (docs/board/cards/FIELD-BATTLE-ASH.md): the battle on the Boneyard road at War party. Clinker is Old Smoke's
  // stoker, who drives the patched furnace.
  'story.ember.moss.11': line('Moss', 'The battle starts', 'That is his furnace on the road behind us. Somebody pulled it out of the well.'),
  'story.ember.clinker.1': line('Clinker', 'The furnace comes out', 'You put him in the well. I am putting you in the ground.'),
  'story.ember.clinker.2': line('Clinker', 'A door breaks', 'That door was the last thing he made. You will pay for that door.'),
  'story.ember.moss.12': line('Moss', 'Cinders land on Big Bess', 'It is throwing fire on the tank! Get it off us!'),
  'story.ember.cinder.25': line('Cinder', 'The furnace dies', 'That is the last of his fire, and it went out on a road. Bring the gas home.'),
  'story.ember.auntie-solder.10': line('Auntie Solder', 'Big Bess arrives with the furnace still rolling', 'The gas is in and the gate is shut. That thing will be back. Next time, finish it.'),
  'story.ember.auntie-solder.11': line('Auntie Solder', 'The battle is won', 'No more toll on the Boneyard road. Tin Town owes you a supper.'),
});

export const EMBER_LINE_IDS = Object.freeze([...Object.keys(EMBER_CAPTIONS), EMBER_NOTE_ID]);

registerStoryLines('ember', {captions: EMBER_CAPTIONS, letter: EMBER_NOTE});
