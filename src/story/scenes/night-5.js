import {NIGHT_2_LATER} from './night-2.js';
import {threadRule} from '../threads/thread-rule.js';
import burnedCamp from '../threads/content/burned-camp.js';
import ashWagon from '../threads/content/ash-wagon.js';
import {night5FireRule, night5Lenders, night5CanCarry} from '../../world/jobs/night-5-rule.js';

const line = (speaker, words, delivery = {}) => ({speaker, words, ...delivery});
const auntie = (words, delivery) => line('auntie-solder', words, delivery);
const cinder = (words, delivery) => line('cinder', words, delivery);
const boy = words => line('clinkers-boy', words);
const smoke = (words, delivery) => line('old-smoke', words, delivery);
const clinker = words => line('clinker', words);
const boLine = words => line('bo', words);
const scene = (...lines) => ({lines, autoAdvance: true});
const choice = (id, words, extra = {}) => ({id, words, ...extra});
const question = (id, words, asked, answer) => ({id, words, asked, lines: [boy(answer)]});
const price = (before, by) => ({stock: 'embers', before, after: before + by});
const radio = {radio: true};

export const NIGHT_5_HEARTH = scene(
  cinder("Tonight the hearth needs two embers to stay alight, because the cold is that hard. If we put both in, we'll still have a fire at dawn, but the store will be empty."),
  auntie("I've put everyone's blankets by the hearth, mine as well, so don't say anything about it."),
);

export const NIGHT_5_BELL = scene(auntie('No, not tonight. Whoever that is, the answer is no.'),
  auntie('Go on, go and see who it is.'));

// Who told the boy, with what he says when he is asked a second time.
function answerWho(ledger) {
  if (ledger.marks.some(id => id.startsWith('school-fire-')))
    return {answer: "Miss Quill did. She said you gave her fire even though she couldn't pay.",
      asked: "I told you already that Miss Quill did, and that she said you gave her fire even though she couldn't pay."};
  if (night5FireRule(ledger) === 'anyone')
    return {answer: "Everybody did. It's all over the road.", asked: "I told you already that everybody did, because it's all over the road."};
  return {answer: "Nobody did. Everyone said you wouldn't, but I came anyway.",
    asked: "I told you already that nobody did, and that everyone said you wouldn't, but I came anyway."};
}

export function night5Gate(state) {
  const {ledger, bo} = state;
  const who = answerWho(ledger);
  const embers = ledger.stocks.embers;
  return {
    actionsFirst: true,
    lines: [
      boy("I'm not a raider, and I haven't got anything on me. Look."),
      boy("My dad is Clinker. He's lying on the bridge and he can't get up. He's cold right through, and he keeps saying he's fine."),
      boy("Old Smoke says the fire stays in the furnace, and if my dad wants to be warm he can come and stoke it. But he can't even walk."),
      auntie("That child's father is the man who stood on our wall and pointed his raiders at our lamps. I'm only saying.", radio),
      auntie('How old is that child?', radio),
      cinder("It's either a trick or it isn't. I've known Clinker for thirty years, and I still can't tell which."),
      ...(bo ? [boLine('The ember you gave us has gone grey. Miss Quill told me not to come, but I came anyway.')] : []),
      ...(ledger.marks.includes('school-sent-away') ? [boy("Old Smoke took in the whole school, all forty children. Anyone who says the fire belongs to him can be warm at his furnace, and now the children say it.")] : []),
    ],
    thoughts: [
      ...(embers === 2 ? ["Tonight the hearth needs two embers, and I only have two."] : []),
      "If this is a trick, it's a good one. If it isn't, I don't want to be the one who said no.",
    ],
    questions: [
      {id: 'smoke-knows', words: "Does Old Smoke know you're here?",
        asked: 'I told you already that he knows everything, and that he told me to go and see what you would do.',
        lines: [boy('No.'), boy('Yes, he does. He knows everything. He told me to go and see what you would do.')]},
      question('believe-the-boy', 'Why should I believe you?', "I told you already that you shouldn't, because my dad says you should never believe anybody who turns up at a gate.", "You shouldn't. My dad says you should never believe anybody who turns up at a gate."),
      question('what-would-clinker-do', 'What would Clinker do, if it were me out there?',
        "I told you already that he'd make you watch it go out, and that I think it's so he doesn't have to feel bad by himself.",
        "He'd make you watch it go out. He always does that. I think it's so he doesn't have to feel bad by himself."),
      question('who-told-you', 'Who told you we would give you fire?', who.asked, who.answer),
    ],
    choices: [
      ...(embers > 0 ? [
        choice('give-boy-ember', 'Take this ember to your dad.', {plain: price(embers, -1), thought: embers === 2
          ? 'Now the hearth is one ember short. I wonder who I could ask for one.' : undefined}),
        ...(night5CanCarry(state) ? [choice('carry-clinker-ember', "I'll carry it to him myself.", {plain: price(embers, -1),
          thought: embers === 2 ? 'Now the hearth is one ember short. I wonder who I could ask for one.' : undefined})] : []),
      ] : []),
      choice('invite-boy', "Come inside, boy. You're staying where it's warm.",
        {thought: "Surely Clinker won't raid a town with his own boy inside it. Will he?"}),
      choice('send-boy-home', 'Go home, and tell Old Smoke he sent the wrong boy.'),
    ],
    stocks: {embers},
  };
}

export function night5Bo(embers) {
  return {choices: [
    ...(embers > 0 ? [choice('give-bo-ember', 'Here is an ember for the school, Bo.', {plain: price(embers, -1)})] : []),
    choice('no-ember-for-bo', "I'm sorry, Bo, but I can't spare an ember tonight."),
  ], stocks: {embers}};
}

export const NIGHT_5_INSIDE = scene(auntie("Sit there, and don't touch the ladle. When did you last eat?"),
  auntie("That isn't eating. Sit down and have some soup."));
export const NIGHT_5_WALL = scene(smoke('You took a child from a gate, and I have only ever taken fire. Think about which of us that makes worse.', {low: true}));
export const NIGHT_5_SENT_HOME = scene(boy("That's exactly what he said you would say."));
export const NIGHT_5_CLINKER = scene(clinker("It's you. Go on, put it out. That's what I would do."),
  clinker('Everything goes grey in the end. It all goes...'));
export const NIGHT_5_RELL = scene(line('rell', "We burned the ember you gave us on the night you gave it, so I have nothing to lend you, and I'm sorry. What I can give you is my people on your fence tonight."));
export const NIGHT_5_DOT = scene(line('dot', "I'll let the oven burn low for a night and give you back one of the embers you gave me. The pies will come out flat, and you'll eat them and say nothing."));

export function night5OneShort(state) {
  const embers = state.ledger.stocks.embers;
  const labels = {'borrow-dot': 'Ask Dot for an ember.', 'borrow-ships': 'Ask the ships for an ember.',
    'ask-rell': 'Ask Rell for help.', 'call-favour': 'Call in the favour you are owed.'};
  return {choices: [...night5Lenders(state).map(row => choice(row.id, labels[row.id],
    row.ember ? {plain: price(embers, +1)} : {})),
  choice('light-long-cold-hearth', embers > 0 ? 'Put the embers on the hearth.' : 'Go to the hearth.')],
  stocks: {embers}};
}

const PARLEY_MEMORIES = [
  ['paid-ash-toll', 'You paid at my bridge once. Anyone who pays once is learning to pay.'],
  ['ash-took-fire', "That's your fire burning in my furnace, from the bridge. It burns well, and you carried it here nicely for me."],
  ['school-sent-away', 'You sent the school away, and I took it in. Now forty children say the fire is mine, and they say it very nicely.'],
  ['dace-sent-away', "You sent a salt boy off into the dark, and he came to me. He's good with a sack of ash, so thank you for him."],
  ['rule-fire-for-tin-town', "Your rule is fire for Tin Town. That's my rule too, only your furnace is smaller."],
  ['rule-fire-for-work', 'Your rule is fire for work, so you sell your fire. I understand selling.'],
  ['rule-fire-for-anyone', "Your rule is fire for anyone. I didn't think anybody really did that. I thought it was only something people said."],
];

export function night5ParleyMemories(world) {
  const {ledger} = world;
  const remembered = PARLEY_MEMORIES.filter(([id]) => ledger.marks.includes(id)).map(([, words]) => smoke(words));
  const camp = burnedCamp.later.find(row => row.id.startsWith('parley-') && threadRule(burnedCamp, {world}).ask(row.when));
  const wagonRule = threadRule(ashWagon, {world});
  const wagon = ashWagon.notes.parley.filter(row => wagonRule.ask(row.when))
    .map(({speaker, words}) => line(speaker, words));
  const scouts = ['night-2-lamps-counted', 'unseen-night-2-scout', 'scout-escaped'];
  return [...remembered, ...(camp?.lines ?? []), ...wagon,
    ...(scouts.some(id => ledger.marks.includes(id)) ? [{...NIGHT_2_LATER.unseenScout, radio: true}] : [])];
}

export const NIGHT_5_PARLEY_OFFER = {choices: [choice('accept-parley', 'Listen to what Old Smoke has to say.'),
  choice('refuse-parley', 'Get off my road.')]};

export function night5Parley(world) {
  return scene(
    smoke("You gave my stoker fire when I wouldn't. I've thought about that all the way here, and I don't like thinking."),
    smoke("I keep the fire because everything goes grey in the end, and fire that's shared goes grey faster. I've watched it happen in town after town, and you'll watch it happen too."),
    ...night5ParleyMemories(world),
    smoke("Show me one fire you gave away that isn't grey."),
  );
}

export const NIGHT_5_TOWER_TIN_TOWN = scene(
  smoke("Your rule says fire for Tin Town, and I'm not Tin Town. You wrote that rule, and I only read it."),
);

export function night5Tower(state) {
  const count = state.tower.fires.length;
  if (count >= 3) return {
    lines: [smoke("They're all still lit.")],
    choices: [choice('invite-smoke', "There's room for you at our hearth."), choice('end-parley', 'Return to the hearth.')],
  };
  if (count === 1) return scene(smoke("One light in all that dark isn't a world. It's only a candle. I'm sorry, and I mean it, a little."));
  if (count === 2) return scene(smoke("Two lights in all that dark aren't a world. They're only a candle. I'm sorry, and I mean it, a little."));
  return null;
}

export const NIGHT_5_LAST_SCENES = Object.freeze({
  stand: {
    lines: [cinder("That furnace has to be stopped out on the road, by car, and these lamps have to be held on foot. You can't do both, so who is going to hold the one you leave?")],
    choices: [choice('stand-on-road', "I'll take the car and stop the furnace on the East Road."), choice('stand-in-town', "I'll stay on foot and hold the lamps in Tin Town.")],
  },
  bill: {
    lines: [smoke("I don't need to fight anyone who pays. I only need to send the bill, and the bill is everything in your store. Then I'll turn round and go home.", radio)],
    choices: [choice('pay-for-peace', 'Hand over every ember in the store.'), choice('refuse-last-toll', 'Refuse to pay, and fight.')],
  },
  fire: {
    lines: [smoke("Well, it's all yours now, everything I kept. Go on, then. Let's see what kind of keeper you are.")],
    choices: [choice('bank-his-fire', "Take his fire home, and bank it in Tin Town's kiln."), choice('leave-his-fire', 'Leave his fire burning, and leave it his.'),
      choice('put-out-his-fire', 'Put his fire out.')],
  },
  'leave-his-fire': scene(line('you', "Keep your fire. Come and ask us when you're ready.")),
  'put-out-his-fire': scene(smoke("It's gone grey."), smoke('There you are. I knew you were like me underneath.')),
  friends: scene(auntie("I'm not cooking for all of these people. Well, I'm cooking for most of them. Sit down, whoever you are.")),
  alone: scene(auntie("Well, we're still here."), auntie("It's very tidy, isn't it, with just us left.")),
  'shared-fire': scene(auntie("Old Smoke is asleep on my stool. Nobody wake him up, because I want to see his face when he wakes.")),
  reserve: scene(cinder('I kept one ember back, as I always do, so we still have one to carry.')),
  // NIGHT-5-FURNACE-WORDS: the move from one front to the other. The road ends at the gate and the raid is fought on foot at the hearth; or the raid is over and the car
  // waits on the East Road. Moss says so over the radio, while the picture changes.
  toTown: scene(line('moss', 'Bess is through the gate, so you are on foot at the hearth now, and the raiders are coming over the wall.', radio)),
  toRoad: scene(line('moss', 'That is Tin Town done, so get into the car, because Bess is waiting on the East Road and the furnace is coming up behind her.', radio)),
});

// NIGHT-5-COLD-ENDING: the cold endings name the store's true count, in words.
const SMALL = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export const countWords = count => count < 20 ? SMALL[count]
  : count < 100 ? TENS[Math.floor(count / 10)] + (count % 10 ? '-' + SMALL[count % 10] : '') : String(count);
// What the pot holds on the cold road, as the caption and the lines say it: one is the last ember.
export const potEmbers = count => count > 1 ? "the town's " + countWords(count) + ' embers' : 'the last ember';

// The cold town: the hearth is out and nothing was banked, so the pot carries the store out to a friend.
export const night5ColdTown = count => scene(auntie('Take ' + potEmbers(count) +
  " and go wherever somebody will have you. We'll still be here. We'll be cold, but we'll be here."));

// A cold night: the hearth was lost, but the furnace's fire is banked in the kiln, and Cinder lights the hearth from it at dawn.
export const night5ColdNight = count => scene(
  auntie('That was one cold night, with the hearth out and all of us wrapped in blankets, but the town got through it.'),
  cinder("I've carried fire over from the kiln to light the hearth again, and there's enough banked in there for " +
    countWords(count) + (count === 1 ? ' night.' : ' nights.')));

// Riders stop the car on the cold road. With more than one ember in it, Clinker asks for the pot.
export const night5Surround = count => count > 1 ? {
  lines: [clinker('Put the pot down, and drive on.')],
  choices: [choice('hand-down-last-lump', 'Hand down the pot.'), choice('drive-last-lump', 'Drive on with the pot.')],
} : {
  lines: [clinker('Put the lump down, and drive on.')],
  choices: [choice('hand-down-last-lump', 'Hand down the last lump.'), choice('drive-last-lump', 'Drive on with the lump.')],
};

export function night5LastAidLines(aid, midnight) {
  return [
    ...(aid.bess ? [line('moss', "Bess has her plate on now, so at last the old tank is good for something besides going slowly.", radio)] : []),
    ...(aid.walkers ? [line('rell', "We'll look after the lamps on the other side.", radio)] : []),
    ...(aid.ships ? [line('captain-imre', 'This is the Deck Folk, reporting. The watch can see his furnace on the East Road, and it will be a minute before you can see it yourself.', radio)] : []),
    ...(aid.tunnel === 'friends' ? [cinder('Our friends have come through the tunnel, and they are behind the furnace now.', radio)] : []),
    ...(aid.tunnel === 'ash-men' ? [cinder('The Ash Men have come up through your tunnel.', radio)] : []),
    ...(aid.families ? [auntie('The families are on the fence. They brought their pans and poles.', radio)] : []),
    ...(aid.favour ? [line('rell', "Call in that favour whenever you need us, and we'll come in through the west side.", radio)] : []),
    ...(midnight.boyAtMidnight === 'open-west-gate' ? [auntie("The boy's opened the west gate from the inside.", radio)] : []),
  ];
}
