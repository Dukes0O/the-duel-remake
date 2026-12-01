// Five Cold Nights section 13. Authored words; rules live in night-1.js.
import {EMBER_NOTE} from '../ember-lines.js';
const line = (speaker, words, delivery = {}) => ({speaker, words, ...delivery});
const cinder = words => line('cinder', words);
const auntie = words => line('auntie-solder', words);
const dot = words => line('dot', words);
const clinker = words => line('clinker', words);
const scene = (...lines) => ({lines});
const choice = (id, words, thought) => ({id, words, ...(thought ? {thought} : {})});
export const COUNT_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
export const countWord = n => COUNT_WORDS[n] ?? String(n);
export const NIGHT_1_CUES = Object.freeze(['night.one.grey', 'night.one.lamp', 'night.one.oven']);
export const NIGHT_1_MARKS = Object.freeze({
  'night-1-reserve': "Cinder gave you her kept ember.",
  'ash-saw-pot': 'The Ash Men saw whose pot it was.',
  'ash-took-fire': 'The Ash Men took fire from you at the bridge.',
  'know-wash': 'You know the Wash.',
  'dot-oven-lit': "You lit Dot's oven.",
  'passed-dot-oven': "You drove past Dot's cold oven.",
  'held-town-gate': 'Tin Town saw you hold the gate.',
  'night-1-car-at-dawn': 'Your car will be towed in at dawn.',
});
export const NIGHT_1_SCENES = {
  note: {thoughts: [EMBER_NOTE.text]},
  gate: {
    fixedQuestions: true,
    ...scene(
      cinder("This pot holds the last of the Everburn's fire, so please don't drop it. I mean that."),
      cinder("There are six lumps alight in there. Tin Town's hearth has been cold for eleven days, and every lump that's still red when you reach their gate is one more night that the town won't freeze."),
      cinder("Every bump and every knock costs the fire some heat, and so does every minute on the road. It's about eight kilometres by the East Road, so drive gently, but don't take all night about it.")),
    questions: [
      {id: 'east-question', words: "What's on the East Road?", lines: [cinder("There's a bridge on it, and Clinker stands on that bridge. He's Old Smoke's stoker, and he throws ash at anything that glows. He'll also take a good look at whoever is carrying it.")]},
      {id: 'wash-question', words: 'And the Wash?', lines: [cinder('The Wash is soft sand and big stones. Nobody goes that way, which is the whole point, but the rough ground will be hard on the pot.')]},
      {id: 'boneyard-question', words: 'The Boneyard road?', lines: [cinder("That's the long way round, but the road is good. Dot's diner is on it, and her oven went out when ours did. Don't stop there, because you haven't got the time."), cinder('She does make a very good pie, though.')]},
      {id: 'dust-question', words: 'Can the pot be fed?', lines: [cinder("There's a tin of kiln dust at the Halfway Camp and another at the Wash camp. A scoop of dust buys the fire more time, but it won't bring back a lump that has gone grey.")]},
      {id: 'smoke-question', words: 'Why does Old Smoke care?', lines: [cinder("He thinks all fire belongs to him. He would rather see a whole town go dark than see a fire burning that he doesn't own.")]},
    ],
    thoughts: ['I have six lumps of fire. I wonder how many a town needs to get through the cold.', "The fast road gets me seen, and the slow one keeps me hidden. Or there's the long way round, past somebody with a cold oven."],
    choices: [choice('east', 'The East Road and the Girder Bridge', 'Whoever is on that bridge will know my car afterwards.'), choice('wash', 'The Wash', 'Nobody watches a riverbed.'), choice('boneyard', 'The Boneyard road, by the South Ford', "Dot's oven is cold too.")],
  },
  bridge: scene(clinker("There's a glow in that car, and I can see it from here. Old Smoke doesn't like any glow that he didn't light himself.")),
  surround: {...scene(clinker('Tip half of them into my pot. Then you can drive on with the rest, and with all four of your wheels.')),
    choices: [choice('tip-half', 'Tip in half'), choice('break-out', 'Try to break out')]},
  tracks: {thoughts: ['A group of people camped here not long ago. They came on foot, pulling carts.']},
  dot: {...scene(dot("We're closed. My oven has been out for eleven days, and I've got flour for forty pies and nothing but a cold box of bricks to bake them in."),
    dot("Is that a fire pot? Don't look at me like that, I'm not asking for anything. I'm just standing here, near it.")),
    questions: [
      {id: 'oven-question', words: 'What happened to your oven?', lines: [dot("The same thing that happened to everybody's. I used to light it from Tin Town's hearth every spring, so when Tin Town went cold, so did I.")]},
      {id: 'road-question', words: 'Who comes by here?', lines: [dot("Everybody does: traders, salt people, the school. There isn't another hot meal between the ships and the wall, and just now there isn't this one either.")]},
    ],
    thoughts: ["Every lump I give away is one night of fire that Tin Town won't have.", 'I wonder how far the smell of a pie travels.'],
    choices: [choice('give-dot', "Here's one lump for your oven."), choice('promise-dot', "I'll bring you one on my way back, Dot. You have my word."), choice('pass-dot', "I'm sorry, I can't. Every lump is for Tin Town.")],
  },
  'dot-friend': scene(dot("Oh, it's you. Then I am asking: one lump for my oven, please. You know what I'm like when I can't bake.")),
  'give-dot': scene(dot("I've plenty of dust. What I haven't had is a flame."), dot("Well, don't stand there letting the heat out. Take this pie with you. It's only half baked, but Auntie Solder can finish it on your hearth tonight.")),
  'promise-dot': scene(dot("Your word? I've got a drawer full of people's words. We'll see whether yours is any better than theirs.")),
  'pass-dot': scene(dot("No? Well, Tin Town comes first, and I'd say the same in your place. Mind how you go at the ford.")),
  reserve: scene(cinder("I kept one lump back. I always keep one back, so don't tell Auntie.")),
  'last-ember': scene(auntie("That's the last one. I'm not letting that go anywhere.")),
  hearth: scene(auntie("It's been eleven days without a fire. I've been keeping this soup going on nothing but spite."),
    line('cinder', 'Moss looks after Big Bess, our tanker. He is here by the hearth.', {radio: true}),
    line('cinder', 'Tip the lumps into the hearth gently, and count them as they go in.', {radio: true})),
  pie: scene(auntie("Is that one of Dot's pies? Sit down, then, and I'll finish baking it on the hearth. You can stay.")),
  moss: scene(line('moss', "Bess will be ready to go when you are. I won't be, but Bess will.")),
  lamp: scene(cinder('A town with a fire ought to show a light. Take a brand from the hearth and go and light the gate lamp.')),
  company: scene(auntie("You've brought company with you. I'd have liked a day's notice, so I could hide the ladle.")),
  walkers: {thoughts: ["I can count about a dozen people out there, with carts and no fire. I wonder where they're going."]},
};
export function night1Arrival(count, reserve = false) {
  if (reserve) return scene(auntie(`That's ${countWord(count)} ${count === 1 ? 'ember' : 'embers'}.`));
  return scene(auntie(`That's ${countWord(count)} ${count === 1 ? 'ember' : 'embers'}. The hearth burns one every night, so by morning we'll have ${count > 1 ? countWord(count - 1) + ' left' : 'none left'}.`));
}
export function night1Closing(count) {
  if (!count) return scene(auntie("I've banked the hearth for tonight, but there are no embers left in store. We will need more fire before tomorrow night."));
  return scene(auntie(`I've banked the hearth for tonight, so there ${count === 1 ? 'is' : 'are'} ${countWord(count)} ${count === 1 ? 'ember' : 'embers'} left, and that's ${countWord(count)} ${count === 1 ? 'night' : 'nights'} of fire. I'll count them again tomorrow, in case I've got it wrong.`));
}
