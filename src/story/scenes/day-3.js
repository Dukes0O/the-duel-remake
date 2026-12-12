const line = (speaker, words, extra = {}) => ({speaker, words, ...extra});
const moss = words => line('moss', words);
const cinder = words => line('cinder', words);
const clinker = words => line('clinker', words);
const imre = words => line('captain-imre', words, {radio: true});
const rell = words => line('rell', words);
const choice = (id, words) => ({id, words});
const question = (id, speaker, words, answer, asked) => ({id, words, asked, lines: [line(speaker, answer)]});

export const DAY_3_WAYS = Object.freeze([
  {id: 'bridge', name: 'The Girder Bridge', known: "This is the short road, but it crosses the Ash Men's ground, and they will want a toll or a fight."},
  {id: 'ships', name: 'The long road, by the ships', known: 'This is the long road. There will be riders on it, and somebody lives on the ships beside it.'},
  {id: 'ford', name: 'The South Ford, by night', known: 'The Walkers lead Bess across after dark. There are no riders at the ford, but Bess will leak gas the whole way over the rough ground.'},
  {id: 'mesa', name: 'Under the mesa', known: 'Bess makes no gas run today. You start cutting a tunnel instead, and when it is finished it is a road under the Ash Men for good.'},
]);

const morning = [
  moss('Good morning. Bess is fuelled and watered, and sulking about it, but ready to go.'),
  cinder('A full tank on Bess is a hundred units of gas, which is enough to bake five embers. Every hole the Ash Men put in that tank pours some of it out onto the sand.'),
];
const questions = [
  question('rough-ground', 'moss', 'How does Bess handle rough ground?',
    'Badly. Every bump shakes a cupful of gas out of the tank, and the ford is nothing but bumps.',
    'Badly, as I said: every bump shakes a cupful of gas out of the tank.'),
  question('bridge-price', 'cinder', 'What will they want at the bridge?',
    "Clinker holds the bridge, and he'll want a toll. He won't want scrap, though. He'll want one of our embers, so that he can watch it go out.",
    "Careful with this, because I have said it already: Clinker will want a toll at the bridge, and it will be one of our embers, so that he can watch it go out."),
  question('ford-question', 'rell', 'Can Bess cross your ford?',
    "Bess can cross it, but only at night and only slowly. You drive exactly where Dace's lantern shows you, and nowhere else.",
    "Our answer has not changed: Bess can cross it, but only at night and only slowly, driving exactly where Dace's lantern shows you."),
  question('under-them', 'odessa', 'Could we go under them?',
    "There's a boring machine called Mabel rusting at the Dig, and it still runs, most of the time. Starting the cut takes a whole day with no gas run, but after that the tunnel is your road for good, and never theirs.",
    "I have already told you, and I am rather proud of it: Mabel still runs, most of the time, and once we have made the cut, the tunnel is your road for good."),
];

export function day3Forge(embers, roads) {
  if (!roads.length) return {lines: [
    moss("Bess stays in today. You've already made a run, and we'll need her ready for the morning."),
    line('auntie-solder', "We'll burn what we need at the hearth tonight. Cinder won't have gas to bake with today."),
  ]};
  const count = ['no embers', 'one ember', 'two embers'][embers] ?? `${embers} embers`;
  const hearth = embers === 0
    ? "There are no embers in the store, so the hearth has nothing to burn tonight unless Bess comes home with gas. So please don't dawdle out there."
    : `There ${embers === 1 ? 'is' : 'are'} ${count} in the store, and tonight will burn one of them whatever you do. So please don't dawdle out there.`;
  return {lines: [...morning,
    line('auntie-solder', hearth),
    moss("Bess only does thirty kilometres an hour, and that's downhill with the wind behind us. You'll have to keep the riders off us."),
  ], questions: questions.filter(row => row.id !== 'ford-question' || roads.includes('ford')),
  choices: DAY_3_WAYS.filter(way => roads.includes(way.id)).map(way => choice(way.id, way.name))};
}

export function day3Bridge({canPay, rookAboard}) {
  return {lines: [
    clinker("That's a lot of gas for such a small town. This is Old Smoke's bridge, and crossing it costs something."),
    clinker('The price is one ember. Put it down right here, where I can watch it go out.'),
    line('moss', "He doesn't want the ember, he just wants to watch it die. That isn't a toll, it's a hobby.", {radio: true}),
    ...(rookAboard ? [line('rook', 'The third gap from the left clears every nine seconds. I counted them, because I get bored.')] : []),
  ], choices: [
    ...(canPay ? [choice('pay-toll', 'Pay the toll. Cinder hands down the pot with one ember in it.')] : []),
    choice('fight-bridge', 'Refuse the toll, and fight to get Bess across the bridge.'),
    choice('turn-back', 'Turn back, and take the long road by the ships.'),
  ]};
}

export function day3Ships(canGive) {
  return {lines: [
    imre('Ahoy there, tanker. This is the Deck Folk, and we have nothing to report. The sea is still late.'),
    imre("Our galley has been cold since the spring. Give us two embers and the ships' watch is yours. We can see every rider between here and the Ridge, because there's nothing else out here to look at."),
  ], choices: [
    choice('promise-imre', "I'll bring you two embers by the fourth night. You have my word on it."),
    ...(canGive ? [choice('give-imre', "I can give you one now, from the pot. That's all I can spare.")] : []),
    choice('refuse-imre', "Not this trip, Captain, I'm sorry."),
  ]};
}

export function day3FordEnd(hasDebt) {
  return {lines: [
    rell("Put the flamer down, it's only us. We heated these stones in your hearth before we came out, and they're for your driver's feet. He looks frozen through."),
    moss("If they keep bringing me hot stones, I'm marrying into this family."),
  ], ...(hasDebt ? {choices: [
    choice('pay-watch', "Count this crossing as the watch you owe us."),
    choice('keep-watch', "Could we still ask for your watch tonight?"),
  ]} : {})};
}

export function day3Kiln({gas, embers, stopped, spent, extraHeat, walkers, gaveWalkersEmber}) {
  if (spent) return {lines: [cinder(extraHeat
    ? "The kiln stayed cold today. We'll burn two embers tonight and bake none."
    : "The kiln stayed cold today. We'll burn one ember tonight and bake none.")]};
  const lines = [];
  if (stopped) {
    lines.push(cinder("They towed Bess in at dawn, empty. I've got no gas to bake with."));
    if (walkers) {
      if (gaveWalkersEmber)
        lines.push(rell("We burned the ember you gave us on the night you gave it, so I have nothing to lend you, and I'm sorry."));
      lines.push(rell('What I can give you is my people on your fence tonight.'));
    }
  } else if (gas === 100) {
    lines.push(cinder("That's a hundred units of gas, so I'll have five embers baked by dark. Bess came home with a full tank, and I'd stopped believing that could happen."));
  } else {
    const count = embers === 1 ? 'one ember' : `${embers} embers`;
    lines.push(cinder(`Bess brought home ${gas} units of gas. I'll have ${count} baked by dark.`));
  }
  return {lines};
}

// DAY-3-SCOUT: when the well road's scout got home, Moss calls before Bess sets off on the road home, with the sums from
// the gas she carries. Units are in figures and embers in words, as the kiln's count is: Cinder bakes one ember for every
// 20 units, and the plate's six bumps take a unit each but never her last.
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five'];
const unitWords = units => units === 1 ? '1 unit' : `${units} units`;
const emberWords = embers => embers === 0 ? 'no embers' : embers === 1 ? 'one ember' : `${embers} embers`;
const emberCount = embers => embers === 0 ? 'none' : embers === 1 ? 'one' : String(embers);

export function day3HomeRadio({gas, riders, tollPaid, overPlate}) {
  const units = Math.max(0, Math.floor(gas)), after = overPlate(units);
  const embers = Math.floor(units / 20), embersAfter = Math.floor(after / 20);
  const waiting = riders === 1 ? "There's one rider waiting at the bend before the gate."
    : `There are ${NUMBERS[riders] ?? riders} riders waiting at the bend before the gate.`;
  const sum = embersAfter === embers
    ? `Over the open ground, she'll come home with ${unitWords(after)}, and that's still ${emberWords(embers)}.`
    : `Over the open ground, she'll come home with ${unitWords(after)}, which is ${emberWords(embersAfter)} instead of ${emberCount(embers)}.`;
  const moss = words => line('moss', words, {radio: true});
  return {lines: [
    ...(tollPaid ? [moss('Clinker sold us his bridge. He never said a word about the road.')] : []),
    moss(`That scout got home before us. ${waiting}`),
    moss(`She has ${unitWords(units)} in her. The open ground beside the road has six bad bumps on it, and every bump shakes a unit out of her.`),
    moss(sum),
  ], choices: [
    choice('keep-road', "Keep to the road. I'll keep them off her."),
    choice('take-plate', 'Take her over the open ground.'),
  ]};
}

export const DAY_3_SCENES = {
  paid: {lines: [clinker("There, it's gone grey. You see? Everything goes grey in the end.")]},
  fought: {lines: [clinker("You'll want to cross this bridge again one day, and I'll be here waiting. I'm always here.")]},
  refused: {lines: [imre("Understood. I've written it in the log.")]},
  ford: {lines: [line('dace', "Wherever the lantern goes, the ground is hard. Everywhere else is a hole with sand over the top. I'm not joking, so follow the lantern.")]},
  watch: {lines: [rell('You can have it once. My people will come to your fence tonight.')]},
  wrecked: {lines: [line('moss', "Your car can't go any farther. Ride home on Bess's running board.", {radio: true})]},
};
