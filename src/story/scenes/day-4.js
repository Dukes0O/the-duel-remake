import {STORY_PEOPLE} from '../people.js';
import {day4Answers, day4Friends, day4Keepers, day4Outings, day4PiePeople, day4Promise, day4TowerSites, DOT_PROMISE,
  FIRE_RULES, TOWER_NAMES} from '../../world/jobs/day-4-rule.js';

const line = (speaker, words, extra = {}) => ({speaker, words, ...extra});
const auntie = words => line('auntie-solder', words);
const cinder = words => line('cinder', words);
const dot = words => line('dot', words);
const quill = words => line('miss-quill', words);
const bo = words => line('bo', words);
const moss = words => line('moss', words);
const imre = words => line('captain-imre', words, {radio: true});
const choice = (id, words) => ({id, words});
const question = (id, words, asked, ...lines) => ({id, words, asked, lines});
const count = n => n === 1 ? 'one ember' : n === 0 ? 'no embers' : n + ' embers';
const rows = (ids, labels) => ids.map(id => choice(id, labels[id]));
function priced(state, scene, labels) {
  const before = state.ledger.stocks.embers;
  return rows(day4Answers(state, scene), labels).map(row => {
    const cost = {'dot-two': 2, 'dot-school': 1, 'school-two': 2, 'school-one': 1, 'plate-bess': 2}[row.id] ?? 0;
    return {...row, plain: {stock: 'embers', before, after: before - cost}};
  });
}

export function day4Gate(ledger) {
  const embers = ledger.stocks.embers;
  const inStore = embers === 6 ? 'There are six embers' : embers === 1 ? 'There is one ember' : 'There are ' + count(embers);
  const toGive = embers === 6 ? 'three' : String(Math.max(0, embers - 3));
  return {lines: [
    auntie("There's a queue of people at my gate. I haven't seen a queue here since the year we had soap."),
    auntie('They all say the same thing: they saw our smoke, or somebody told them about it. I blame the pie woman.'),
    cinder(inStore + ' in the store. Tonight burns one, and tomorrow the Long Cold comes down and burns two. That leaves you ' +
      toGive + ' to give away, and a line of people who each think one of them is theirs.'),
  ]};
}

const dotChoices = {
  'dot-two': "I'll give you two embers a week for the pies.",
  'dot-school': "I can spare one, if you'll bake for the school as well.",
  'dot-no': "I can't spare any embers this week, Dot.",
};
export function day4Dot(state) {
  const wasLit = state.ledger.marks.includes('dot-oven-lit');
  return {lines: [
    dot("I'm not here to beg like that lot in the queue. I'm here to do business."),
    dot("Give me two embers a week for my oven, and I'll pay you in pies, one a day, hot, at your gate. You'll say that isn't much, but only because you haven't tasted one hot."),
  ], thoughts: ["Pies won't keep the hearth burning, but people who have eaten well treat you differently."], questions: [
    question('pie-worth', "What's a pie worth to a town?", 'Told you, ask Auntie Solder what her people have been eating, and then ask her again with her mouth full of pie.', dot('Ask Auntie Solder what her people have been eating for the last fortnight. Then ask her again with her mouth full of pie.')),
    ...(wasLit ? [question('pie-word', 'Who told the road about us?', 'It was me, as I said, because people kept asking me about the smell.', dot('I did. People kept asking me about the smell.'))] : []),
  ], choices: priced(state, 'dot', dotChoices)};
}
export function day4DotReply(id, ledger) {
  if (id === 'dot-school') return {lines: [dot("Half the fire and twice the baking? You'd do well running a kitchen.")]};
  if (id === 'dot-no' && day4Promise(ledger, DOT_PROMISE))
    return {lines: [dot('You gave me your word, standing on my own doorstep.')]};
  return null;
}

const schoolChoices = {
  'school-two': 'Take two embers, one for tonight and one for the Long Cold.',
  'school-one': "I can give you one. It's all I can spare.",
  'school-no': "I'm sorry, Miss Quill, I can't.",
};
export function day4School(state) {
  return {lines: [
    quill("I have forty children and one stove, in an old aeroplane with very thin walls. I'm sorry to ask, but I am asking."),
    quill("I can't pay. I'll say that now, so that nobody is embarrassed later."),
    bo('Can I drive your car?'), quill("Bo, that's enough."), bo("I'd be really careful with it."),
  ], thoughts: ["Miss Quill can't pay, and nobody will ever owe me anything for this.",
    'I wonder what forty children will remember about this winter.'], questions: [
    question('school-cold', 'How cold is it in there?', 'As I mentioned, the ink froze in the pots on Tuesday, and I did not think it was wonderful.', quill('The ink froze in the pots on Tuesday. The children thought that was wonderful, and I did not.')),
    question('school-day', 'What do they do all day?', 'I did say: they learn their letters and their sums, and they draw, and lately all they draw is fires.', quill('They learn their letters and their sums, and they draw. Lately, all they draw is fires.')),
    question('bo-car', 'Bo, what would you do with a car?', "I said I'd go and get the fire myself, so you wouldn't have to decide who gets it.", bo("I'd go and get the fire myself. Then you wouldn't have to decide who gets it.")),
  ], choices: priced(state, 'school', schoolChoices)};
}
export const day4SchoolRefusal = {
  lines: [quill('I thought the answer might be no. Thank you for saying it to my face. Come along, Bo.'), bo("I'd have driven really carefully.")],
};

export function day4Odessa(state) {
  return {lines: [
    line('odessa', "Give me two embers for the forge and one afternoon, and I'll put steel plate on Bess's tank. Then the tank only leaks half as much, and that brings embers back on every run, for good. Mine is the only ask today that's plain arithmetic."),
    moss("Bess has never had plate before. I'm going to be unbearable about it."),
  ], choices: priced(state, 'odessa', {'plate-bess': "Take two embers for the forge, and plate Bess's tank.", 'plate-no': 'Bess will have to stay as she is.'})};
}
export const day4PlateLine = line('moss',
  "The plate is heavy, so Bess only does twenty-eight kilometres an hour now, downhill. The riders get one more go at us on every stretch. You're the one who wanted plate.");

export function day4Woodpile(state) {
  const routes = day4Keepers(state.ledger);
  const candidates = [...(routes.includes('rell') ? ["One of Rell's people could"] : []),
    ...(routes.includes('captain-imre') ? ["the Captain's lookout, who would bring her own chair"] : [])];
  const candidateText = candidates.length === 2 ? candidates.join(', or ') + '.' :
    candidates.length ? candidates[0][0].toUpperCase() + candidates[0].slice(1) + '.' : '';
  const keepers = candidateText
    ? candidateText + ' Or one of ours could, but then the fence is one person short.'
    : 'One of ours could, but then the fence is one person short.';
  return {lines: [
    cinder("The kiln bakes embers out of that woodpile, so every plank you put into a tower is a plank that never becomes an ember. A tower takes about two embers' worth of wood and half a day's work."),
    auntie('But every night we go without a tower, the first we know of the raiders is when a lamp goes out.'),
  ], questions: [
    question('raid-side', 'Which side do they come from?',
      'I have told you already, and I will say it carefully: they come from the bridge side, unless somebody has shown them another way in.',
      cinder('They come from the bridge side, unless somebody has shown them another way in.')),
    question('tower-keeper', 'Who would keep it?',
      "I told you it won't be me, so stop looking at me and choose somebody else.",
      auntie("It won't be me. " + keepers)),
  ], choices: rows(day4Answers(state, 'woodpile'), {'wood-tower': 'Set the wood aside for a tower.', 'wood-kiln': 'Keep the wood for the kiln.'})};
}

export const day4Ships = {lines: [imre("This is the Deck Folk, reporting. Our galley is still cold. We don't go ashore, because it's a rule, though I forget whose rule it is. We'll be here waiting.")]};
// DAY-4-SHIPS: at the ships, before the cut to the kiln, Imre thanks the player in one full sentence.
export const day4PotReturn = text => ({lines: [auntie(text.replace('we drove', 'you drove'))]});
export const day4ShipsThanks = {lines: [imre("This is the Deck Folk, reporting that two embers have come ashore at last, that the galley is warm, and that your name is now in the log in ink.")]};
export const day4ShipsBroken = {lines: [imre("I've logged it: two embers promised and not received. I have underlined it, and I very rarely underline anything.")]};
export const day4ShipsSurround = helper => ({lines: [
  line('clinker', 'Hand the pot down to me. Then you can drive home with all four of your wheels.'),
], choices: [choice('ships-hand-down', 'Hand the pot down.'), choice('ships-break-out', 'Try to break out.'),
  ...(helper ? [choice('ships-hold-on', 'Hold on for ' + (helper.id === 'rell' ? 'the Walkers.' : 'Dace.'))] : [])]});

export function day4OutingScene(state) {
  return {lines: [cinder('There is only time for one outing today, so choose the one that matters most.')], choices: [
    ...rows(day4Outings(state), {ships: 'Take the embers to the ships.', tower: 'Haul girders for a tower.', gas: 'Take Bess out for gas.'}),
    choice('outing-pass', 'Stay in Tin Town.'),
  ]};
}

export function day4FriendScene(state) {
  return {lines: [auntie("A friend who owes you a favour could take the pot to the ships while you're busy.")],
    choices: [...rows(day4Friends(state), {dace: 'Send Dace with the pot.', walkers: 'Ask the Walkers to carry it.'}),
      choice('friend-pass', 'Leave the pot here.')]};
}

export const day4TowerSite = ledger => ({lines: [cinder('Where do you want the tower to stand?')], choices: rows(day4TowerSites(ledger), TOWER_NAMES)});
export const day4TowerKeeper = ledger => ({lines: [auntie('Who is going to keep watch from it?')],
  choices: rows(day4Keepers(ledger), {'captain-imre': "Ask the Captain's lookout.", rell: "Ask one of Rell's people.",
    cinder: 'Take someone off our fence.', unkept: 'Leave the tower without a keeper.'})});

const ruleLabels = {
  [FIRE_RULES[0]]: 'Fire for work: a day on the fence earns a night by the hearth.',
  [FIRE_RULES[1]]: 'Fire for anyone: nobody sleeps cold at this gate.',
  [FIRE_RULES[2]]: "Fire for Tin Town: we can't keep the whole world warm.",
};
export const day4Rule = {lines: [
  auntie("I've answered that gate nineteen times today, and I'm a cook, not a gatekeeper. Give me a rule I can shout through the bars, and I'll shout it."),
], thoughts: ["Whatever I say, she'll shout it at everybody, for the rest of the winter.",
  'I wonder which of these Old Smoke would pick.'], choices: rows(FIRE_RULES, ruleLabels)};
const ruleReplies = {
  [FIRE_RULES[0]]: 'Fire for work is a rule I can shout, and it even sounds fair, which worries me. Things that sound fair usually have a catch.',
  [FIRE_RULES[1]]: "So it's fire for anyone. Then you'd better be very good at fetching gas.",
  [FIRE_RULES[2]]: "Fire for Tin Town is what I would have said myself, and I don't like that it is.",
};
export const day4RuleReply = rule => ({lines: [auntie(ruleReplies[rule])]});
export const day4RaidIntro = {lines: [
  cinder("They'll come tonight, because they always come the night before a hard cold. How many lamps do you want lit?"),
], thoughts: ['A lit lamp shows me the raiders, but it also shows the raiders where to go.']};

export function day4Kiln(gas, heat) {
  if (gas) return {lines: [cinder('Bess brought home ' + gas.gas + " units of gas. I'll have " + count(gas.baked) + ' baked by dark.')]};
  return {lines: [cinder("The kiln stayed cold today. We'll burn " + (heat > 1 ? 'two embers' : 'one ember') + ' tonight and bake none.')]};
}

export function day4Pie(ledger) {
  return {lines: [dot("Here's today's pie, hot, at your gate, just as I promised. Who is going to have it?")], choices: [
    ...day4PiePeople(ledger).map(id => choice('pie/' + id, 'Give the pie to ' + STORY_PEOPLE[id] + '.')),
    choice('pie-pass', 'Leave it for breakfast.'),
  ]};
}
