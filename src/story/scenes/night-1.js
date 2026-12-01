// Five Cold Nights section 13. Authored words; rules live in night-1.js.
// Words follow Kyle's prose standard of 1 December 2026: plain, direct, full sentences.
import {EMBER_NOTE} from '../ember-lines.js';
const line = (speaker, words, delivery = {}) => ({speaker, words, ...delivery});
const cinder = words => line('cinder', words);
const auntie = words => line('auntie-solder', words);
const dot = words => line('dot', words);
const clinker = words => line('clinker', words);
const scene = (...lines) => ({lines});
const choice = (id, words, thought, detail) => ({id, words, ...(thought ? {thought} : {}), ...(detail ? {detail} : {})});
export const COUNT_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
export const countWord = n => COUNT_WORDS[n] ?? String(n);
export const NIGHT_1_CUES = Object.freeze(['night.one.grey', 'night.one.lamp', 'night.one.oven']);
export const NIGHT_1_MARKS = Object.freeze({
  'night-1-reserve': 'Cinder gave you the lump she had kept back.',
  'ash-saw-pot': 'The Ash Men saw you carrying the fire.',
  'ash-took-fire': 'The Ash Men took fire from you at the bridge.',
  'know-wash': 'You know the way through the Wash.',
  'dot-oven-lit': "You lit Dot's oven.",
  'passed-dot-oven': "You didn't give Dot a lump for her oven.",
  'held-town-gate': 'Tin Town saw you defend the gate.',
  'night-1-car-at-dawn': 'Your car will be towed in at dawn.',
});
export const NIGHT_1_SCENES = {
  note: {thoughts: [EMBER_NOTE.text]},
  gate: {
    fixedQuestions: true,
    ...scene(
      cinder("This pot holds the last of the Everburn's fire, so please don't drop it."),
      cinder("There are six lumps of fire in the pot. Tin Town's hearth has been cold for eleven days. Each lump you deliver keeps the town warm for another night."),
      cinder('The embers lose heat the longer you take and the bumpier the road. Tin Town is about eight kilometres away by the East Road, so drive gently, but keep moving.')),
    questions: [
      {id: 'east-question', words: "What's on the East Road?", lines: [cinder("The East Road crosses the Girder Bridge, and Clinker guards that bridge. He keeps Old Smoke's furnace burning, and he throws ash at anything that glows. He will get a good look at you and your car.")]},
      {id: 'wash-question', words: 'What is the Wash like?', lines: [cinder('The Wash is an old riverbed full of soft sand and big stones. Nobody watches it, so nobody will see you, but the rough ground will cost the pot a lot of heat.')]},
      {id: 'boneyard-question', words: 'What about the Boneyard road?', lines: [cinder("The Boneyard road is the long way round, but it is smooth. It goes past Dot's diner, and Dot's oven went out when our fire did. Don't stop there, because you don't have time."), cinder('She does make very good pies, though.')]},
      {id: 'dust-question', words: 'How do I keep the fire hot on the way?', lines: [cinder("Stop at a brazier. There is one at the Halfway Camp on the East Road and one at the Wash camp, each with a tin of kiln dust. A scoop of dust heats the pot up again, but it can't relight a lump that has gone grey.")]},
      {id: 'smoke-question', words: 'Why would Old Smoke stop me?', lines: [cinder("Old Smoke thinks every fire belongs to him. He would rather let a whole town go cold than let a fire burn that he doesn't own.")]},
    ],
    thoughts: ['Six lumps means six nights of fire for Tin Town, if I get them all there hot.', 'If I take the fast road, I\'ll be seen. If I take the slow road, I can stay hidden. The long road is smooth, and it goes past Dot\'s diner, where the oven has gone cold.'],
    choices: [
      choice('east', 'Take the East Road over the Girder Bridge', 'Clinker will see my car on the bridge, and he will remember it.',
        'This is the fastest road, but the Ash Men guard the bridge.'),
      choice('wash', 'Go through the Wash', 'Nobody watches the Wash, so nobody will see me there.',
        'This road is slow and rough, but nobody will see you.'),
      choice('boneyard', "Take the Boneyard road, past the South Ford and Dot's diner", "Dot's oven has gone cold too, and I'll drive right past her door.",
        'This is the longest road, but it is smooth.'),
    ],
  },
  bridge: scene(clinker("I can see a glow in that car from here. Old Smoke doesn't like any glow that he didn't light himself.")),
  surround: {...scene(clinker('Tip half of your fire into my pot. Then you can drive on with the rest, and with all four wheels still on your car.')),
    choices: [choice('tip-half', "Tip half the lumps into Clinker's pot"), choice('break-out', 'Try to break out and get across the bridge')]},
  tracks: {thoughts: ['Some people camped here not long ago. They came on foot, pulling carts.']},
  dot: {...scene(dot("We're closed. My oven went out eleven days ago, and I have flour for forty pies but no fire to bake them."),
    dot("Is that a pot of fire? I'm not asking for any of it. I'm just standing here next to it.")),
    questions: [
      {id: 'oven-question', words: 'What happened to your oven?', lines: [dot("The same thing that happened to everyone's. Every spring I lit my oven from Tin Town's hearth, so when Tin Town's fire went out, mine went out too.")]},
      {id: 'road-question', words: 'Who eats at your diner?', lines: [dot("Everybody does: traders, salt workers, the school. This is the only hot meal between the ships and the wall, and right now there isn't a hot meal here either.")]},
    ],
    thoughts: ["Every lump I give away is one night of fire that Tin Town won't have.", 'If I help Dot, everyone who eats at her diner will hear about it.'],
    choices: [choice('give-dot', 'Take one lump for your oven, Dot.'), choice('promise-dot', "I can't spare one now, Dot, but I promise to bring you one by the fourth night."), choice('pass-dot', "I'm sorry, I can't. Every lump is for Tin Town.")],
  },
  'dot-friend': scene(dot("Oh, it's you. Then I will ask: please give me one lump for my oven. You know how cross I get when I can't bake.")),
  'give-dot': scene(dot("I have plenty of kiln dust to keep this going. What I didn't have was a flame."), dot("Take this pie with you. It's only half baked, but Auntie Solder can finish baking it on Tin Town's hearth tonight.")),
  'promise-dot': scene(dot("Lots of people have made me promises. We'll see if you keep yours.")),
  'pass-dot': scene(dot("I understand. Tin Town comes first, and I would do the same. Be careful at the ford.")),
  reserve: scene(cinder("I kept one lump back for a time like this. Take it, and don't tell Auntie Solder.")),
  'last-ember': scene(auntie("That's our last ember. I'm keeping it right here in the hearth.")),
  hearth: scene(auntie("We've had no fire for eleven days. This soup has been cold the whole time, and I've kept stirring it anyway."),
    line('cinder', "That's Moss beside the hearth. He looks after Big Bess, our tanker.", {radio: true}),
    line('cinder', 'Tip the lumps into the hearth gently, and count them as they go in.', {radio: true})),
  pie: scene(auntie("Is that one of Dot's pies? Sit down, and I'll finish baking it on the hearth. You're welcome to stay.")),
  moss: scene(line('moss', "Bess will be ready to go whenever you are. I won't be, but Bess will.")),
  lamp: scene(cinder('Now that the town has a fire, it should show a light. Take a brand from the hearth, which is a stick with its end on fire, and use it to light the lamp at the town gate.')),
  company: scene(auntie("Some Ash Men followed you here, and I'd have liked a day's warning. They will try to put out the gate lamp, so keep it burning.")),
  walkers: {thoughts: ["About a dozen people are out there with carts and no fire. I wonder where they're going."]},
};
export function night1Arrival(count, reserve = false) {
  if (reserve) return scene(auntie(`That's ${countWord(count)} ${count === 1 ? 'ember' : 'embers'}.`));
  return scene(auntie(`That's ${countWord(count)} ${count === 1 ? 'ember' : 'embers'}. The hearth burns one every night, so by morning we'll have ${count > 1 ? countWord(count - 1) + ' left' : 'none left'}.`));
}
export function night1Closing(count) {
  if (!count) return scene(auntie("I've put tonight's ember on the hearth, and there are no embers left in the store. We need more fire before tomorrow night."));
  return scene(auntie(`I've put tonight's ember on the hearth, so there ${count === 1 ? 'is' : 'are'} ${countWord(count)} ${count === 1 ? 'ember' : 'embers'} left in the store. That's ${countWord(count)} more ${count === 1 ? 'night' : 'nights'} of fire. I'll count them again tomorrow, in case I got it wrong.`));
}
