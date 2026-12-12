// Five Cold Nights section 13. Authored words; rules live in night-1.js.
// Words follow Kyle's prose standard of 1 December 2026: plain, direct, full sentences.
const line = (speaker, words, delivery = {}) => ({speaker, words, ...delivery});
const cinder = words => line('cinder', words);
const auntie = words => line('auntie-solder', words);
const dot = words => line('dot', words);
const clinker = words => line('clinker', words);
const scene = (...lines) => ({lines});
const choice = (id, words, thought, detail) => ({id, words, ...(thought ? {thought} : {}), ...(detail ? {detail} : {})});
export const COUNT_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
export const countWord = n => COUNT_WORDS[n] ?? String(n);
// Hollis's note stands as it is written (five-cold-nights.md section 13). Night 1 keeps its own copy of the words, so that it
// does not read them from the Everburn's lines (STORY-EVERBURN-UNHOOK).
export const NIGHT_1_NOTE = "Driver, Tin Town's forge has gone cold, and without a forge nobody can make boiler parts. A woman named Cinder is waiting at the back gate of our yard with a pot of fire. She has a bad attitude, and I like her. Go and talk to her. Hollis";
export const NIGHT_1_CUES = Object.freeze(['night.one.grey', 'night.one.lamp', 'night.one.oven']);
// GIRDER-SACK-READABLE: Cinder's warning for the Girder Bridge, said on the radio in the bridge talk while the talk holds
// the controls, and carried by the rule's warning as the falls begin (src/world/jobs/night-1.js). Said during the drive,
// its caption lay over the men on the girders for the first 40 m.
export const NIGHT_1_BRIDGE_WARNING =
  'The Ash Men on the girders will throw ash down onto the deck. Cross each dark patch just after its ash has fallen.';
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
  note: {thoughts: [NIGHT_1_NOTE]},
  gate: {
    fixedQuestions: true,
    ...scene(
      cinder("This pot holds the last fire that was lit at the Everburn well, so please don't drop it."),
      cinder("There are six lumps of fire in the pot, and Tin Town's hearth has been cold for eleven days. Every lump that is still red when you reach the town keeps its people warm for one more night."),
      cinder('The lumps lose heat with every minute you take and with every bump in the road. Tin Town is about eight kilometres away by the East Road, so drive gently, but keep moving.')),
    questions: [
      {id: 'east-question', words: "What's on the East Road?", asked: 'Careful, I have said this already: Clinker guards the Girder Bridge for Old Smoke, and two of his riders will follow you if he sees your fire.', lines: [cinder("Clinker works for Old Smoke, and he guards the Girder Bridge. He throws ash at anything that glows, and if he sees your fire, two of his riders will follow you towards Tin Town.")]},
      {id: 'wash-question', words: 'What is the Wash like?', asked: "I'll say it again, and slowly: the Wash is an old riverbed, so keep to the stones and hold a steady pace, or the soft sand can bog the car.", lines: [cinder('The Wash is an old riverbed. Keep to the stones and hold a steady pace, or the soft sand can bog the car. An Ash scout on the rim will see your dust if you drive too fast.')]},
      {id: 'boneyard-question', words: 'What about the Boneyard road?', asked: "Listen, I haven't changed my answer: the long road passes Dot's diner and then a field of wrecks, so drive through the gap the scavengers leave and keep moving.", lines: [cinder("The long road passes Dot's diner and then a field of wrecks, where scavengers drag scrap across the road to stop cars. Drive through the gap they leave and keep moving, so that they can't reach the pot."), cinder('Dot does make very good pies, though.')]},
      {id: 'dust-question', words: 'How do I keep the fire hot on the way?', asked: 'You asked, and I answered: stop at a brazier and feed the pot a scoop of kiln dust, which keeps the fire hot for longer.', lines: [cinder("Stop at a brazier and feed the pot a scoop of kiln dust, which keeps the fire hot for longer. There is one at the Halfway Camp on the East Road and another at the Wash camp. You can stop again for more, but dust can't relight a lump that has gone grey.")]},
      {id: 'smoke-question', words: 'Why would Old Smoke stop me?', asked: "You know what I think of him already: Old Smoke thinks every fire belongs to him, and he would rather let a whole town go cold than let a fire burn that he doesn't own.", lines: [cinder("Old Smoke leads the Ash Men, and he thinks every fire belongs to him. He would rather let a whole town go cold than let a fire burn that he doesn't own.")]},
    ],
    thoughts: ['Six lumps means six nights of fire for Tin Town, if I get them all there hot.', 'Every road has its own danger: Clinker on the bridge, soft sand and a scout in the Wash, and scavengers among the wrecks on the long road.'],
    choices: [
      choice('east', 'Take the East Road over the Girder Bridge', 'Clinker will see my car on the bridge, and he will remember it.',
        'The Ash Men guard the bridge and may follow you as far as Tin Town.'),
      choice('wash', 'Go through the Wash', "If I keep to the stones and drive steadily, the scout won't see any dust from my car.",
        'Soft sand can bog the car, and the scout on the rim can see dust.'),
      choice('boneyard', "Take the Boneyard road, past the South Ford and Dot's diner", "I'll watch for the gap through the wrecks.",
        'Scavengers block part of the road so they can reach the pot.'),
    ],
  },
  bridge: scene(clinker("I can see a glow in that car from here. Old Smoke doesn't like any glow that he didn't light himself."),
    line('cinder', NIGHT_1_BRIDGE_WARNING, {radio: true})),
  surround: {...scene(clinker('Tip half of your fire into my pot. Then you can drive on with the rest, and with all four wheels still on your car.')),
    choices: [choice('tip-half', "Tip half the lumps into Clinker's pot"), choice('break-out', 'Try to break out and get across the bridge')]},
  tracks: {thoughts: ['Some people camped here not long ago. They came on foot, pulling carts.']},
  dot: {...scene(dot("We're closed. My oven went out eleven days ago, and I have flour for forty pies but no fire to bake them."),
    dot("Is that a pot of fire? I'm not asking for any of it. I'm just standing here next to it.")),
    questions: [
      {id: 'oven-question', words: 'What happened to your oven?', asked: "My oven went out when Tin Town's fire did, I told you, because I light it from Tin Town's hearth every spring.", lines: [dot("The same thing that happened to everyone's. Every spring I lit my oven from Tin Town's hearth, so when Tin Town's fire went out, mine went out too.")]},
      {id: 'road-question', words: 'Who eats at your diner?', asked: "Everybody eats here, as I said, and this is the only hot meal between the ships and the wall, though right now there isn't one.", lines: [dot("Everybody does: traders, salt workers, the school. This is the only hot meal between the ships and the wall, and right now there isn't a hot meal here either.")]},
    ],
    thoughts: ["Every lump I give away is one night of fire that Tin Town won't have.", 'If I help Dot, everyone who eats at her diner will hear about it.'],
    choices: [choice('give-dot', 'Take one lump for your oven, Dot.'), choice('promise-dot', "I can't spare one now, Dot, but I promise to bring you one by the fourth night."), choice('pass-dot', "I'm sorry, I can't. Every lump is for Tin Town.")],
  },
  'dot-friend': scene(dot("Oh, it's you. Then I will ask: please give me one lump for my oven. You know how cross I get when I can't bake.")),
  'give-dot': scene(dot("I have plenty of kiln dust to keep this going. What I didn't have was a flame."), dot("Take this pie with you. It's only half baked, but Auntie Solder can finish baking it on Tin Town's hearth tonight.")),
  'promise-dot': scene(dot("Lots of people have made me promises. We'll see if you keep yours.")),
  'pass-dot': scene(dot("I understand. Tin Town comes first, and I would do the same. Be careful at the ford.")),
  reserve: scene(cinder("I kept one lump back for a time like this. Take it, and don't tell Auntie Solder.")),
  'last-ember': scene(auntie("The Ash Men put the gate lamp out. I can't light it again tonight, because our last ember has to stay here in the hearth.")),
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
  if (reserve) return scene(auntie("That's the only lump in the pot, so we have one ember, and the hearth will burn it tonight."));
  return scene(auntie(`That's ${countWord(count)} ${count === 1 ? 'lump' : 'lumps'} still red, so we have ${countWord(count)} ${count === 1 ? 'ember' : 'embers'}. The hearth burns one every night, so by morning we'll have ${count > 1 ? countWord(count - 1) + ' left' : 'none left'}.`));
}
export function night1Closing(count, {held, reserve, carried} = {}) {
  const lines = [];
  if (carried === true)
    lines.push(auntie('Lie still. Our people carried you in from the gate. The lamp is still burning, because you knocked down the man who came to smother it before you fell.'));
  if (carried === false)
    lines.push(auntie("Lie still. Our people carried you in from the gate. Nobody was left to guard the lamp, so the Ash Men put it out, and we'll light it again tomorrow."));
  if (held === true)
    lines.push(auntie('You kept the gate lamp burning with Ash Men at the post, and the whole town watched you do it.'));
  if (held === false) {
    if (reserve) lines.push(...NIGHT_1_SCENES['last-ember'].lines);
    else lines.push(auntie('The Ash Men put the gate lamp out, so I have lit it again with an ember from the store.'));
  }
  const stock = count
    ? `I've put tonight's ember on the hearth, so there ${count === 1 ? 'is' : 'are'} ${countWord(count)} ${count === 1 ? 'ember' : 'embers'} left in the store. That's ${countWord(count)} more ${count === 1 ? 'night' : 'nights'} of fire. I'll count them again tomorrow, in case I got it wrong.`
    : "I've put tonight's ember on the hearth, and there are no embers left in the store. We need more fire before tomorrow night.";
  return scene(...lines, auntie(stock));
}
