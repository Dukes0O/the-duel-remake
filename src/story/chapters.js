const storySwitch = 'story-choices';
const gateHearthLine = "We've still got the Walkers at the gate. Come back here after that night is over.";

// A new chapter adds a row here and never branches on its job ID in world-job.js.
// New running-job behavior belongs in a step kind in the job engine's runners.
// The open-land rules read this table, so it stays separate from the game modules.
// The first two chapters receive their existing handlers from the caller.
export const FIRST_NIGHT = {
  id: 'story-night-1', night: 1, switch: storySwitch, title: 'Carry it in',
  stateKey: 'night1', allowEarlyPlay: true,
  hearthLine: gateHearthLine,
  firstScene: {name: 'The back gate of the Scrapdome yard', place: 'scrapdome'},
  nextUp: 'Read the first note on the mission board, then meet Cinder for Night 1.',
  opening: 'note',
  buildJob: (seed, {ledger, night1Job}) => night1Job(seed, {dotFriend: ['Friendly', 'Sworn'].includes(ledger?.words.dot)}),
  settle: (profile, state, {settleNight1}) => settleNight1(profile, state),
  keepReplay: (profile, state, expected, {keepNight1Replay}) => keepNight1Replay(profile, state, expected),
  page: (ledger, options, {night1Page}) => night1Page(ledger, options),
  remembered: (ledger, night, {night2Remembered}) => night2Remembered(ledger, night),
  retryInPlace: (duel, {retryWorldNight1}) => retryWorldNight1(duel),
  restartJob: (definition, context) => FIRST_NIGHT.buildJob(definition.seed, context),
  resultCards: {unfinished: 'You left Night 1 unfinished.', showDawnPage: true},
  pauseHelp: 'Starting again takes you back to the yard with a fresh pot and the same road choice.',
  setupWorld(duel, worldJob, {createJobSolidGrid, createNight1, enterNight1, NIGHT_1_SITES, NIGHT_2_SITES, installKerbWalking}) {
    const {definition} = worldJob;
    worldJob.solidGrid ??= createJobSolidGrid(duel.course.solidGrid);
    worldJob.night1 = createNight1(definition);
    worldJob.solidGrid.setTownGate(NIGHT_2_SITES.gate, 1);
    worldJob.solidGrid.setBrandLamps([NIGHT_1_SITES.lamp]);
    const crossing = definition.steps.find(step => step.id === 'cross-bridge');
    worldJob.solidGrid.setOpenSolids('night-1-bridge', crossing.rails.map(rail => ({
      id: rail.id, kind: 'barricade', x: rail.position.x, z: rail.position.z, base: rail.position.y,
      halfX: rail.halfWidth, halfZ: rail.halfDepth, height: rail.height, heading: rail.heading, verticalClearance: true})));
    // A walker meets the drawn kerbs, not these boxes.
    installKerbWalking(worldJob.solidGrid, crossing.rails);
    enterNight1(worldJob);
  },
  missionNote: {
    id: 'night-1', title: 'Night 1, Carry it in', place: 'scrapdome',
    what: 'Carry the last fire from the yard to Tin Town before it goes out.',
    text: "Tin Town's hearth has been cold for eleven days. Cinder has the last of the Everburn's fire in a pot at the back gate of the Scrapdome yard. Drive the pot to Tin Town before the fire goes out. Each lump of fire that arrives still hot keeps the town warm for one more night.",
    asker: 'Cinder', voice: 'Keep the fire hot for me. A whole town is waiting for that pot.',
    where: 'The back gate of the Scrapdome yard, where Cinder is waiting.',
    worth: "Tin Town's hearth will burn again.", lead: 'Old Smoke will hear that someone carried fire to Tin Town.',
    dangerText: 'Risky on the East Road, rough in the Wash, scavengers on the Boneyard road.',
  },
};

export const SECOND_NIGHT = {
  id: 'story-night-2', night: 2, switch: storySwitch, title: 'Strangers at the gate',
  stateKey: 'night2', allowEarlyPlay: true,
  hearthLine: gateHearthLine,
  firstScene: {name: "Tin Town's gate", place: 'gate'},
  nextUp: 'There are people at the gate. Meet them for Night 2.',
  opening: 'hearth',
  buildJob: (seed, {ledger, flags, night2Job}) => night2Job(seed, {washFight: flags.enabled('road-riders'), saved: ledger}),
  settle: (profile, state, {settleNight2}) => settleNight2(profile, state),
  keepReplay: (profile, state, expected, {keepNight2Replay}) => keepNight2Replay(profile, state, expected),
  page: (ledger, options, {night2Page}) => night2Page(ledger, options),
  remembered: (ledger, night, {night2Remembered}) => night2Remembered(ledger, night),
  restartJob: (definition, {night2Job}) => night2Job(definition.seed, {saved: definition.openingLedger ?? null,
    washFight: definition.steps.some(step => step.id === 'wash-fight')}),
  managesTownPeople: true, pauseJournal: true, onFootLoans: ['wash-fight'],
  resultCards: {unfinished: 'You left Night 2 unfinished.'},
  setupWorld(duel, worldJob, {createJobSolidGrid, createNight2, enterNight2, NIGHT_2_SITES}) {
    worldJob.solidGrid ??= createJobSolidGrid(duel.course.solidGrid);
    worldJob.solidGrid.setBrandLamps([...NIGHT_2_SITES.lamps, ...NIGHT_2_SITES.chaseLamps]);
    worldJob.tinTownGateProgress = 1;
    worldJob.solidGrid.setTownGate(NIGHT_2_SITES.gate, 1);
    worldJob.night2 = createNight2(worldJob.definition, duel.course.solidGrid);
    enterNight2(duel, worldJob);
  },
  missionNote: {
    id: 'night-2', title: 'Night 2, Strangers at the gate', place: 'gate', duration: 'About 5 minutes.',
    what: "Meet the strangers waiting outside Tin Town's gate.",
    text: "A group of strangers is waiting in the cold outside Tin Town's gate. Go and talk to them, then decide whether to share the town's fire with them.",
    asker: 'Auntie Solder', voice: 'Someone is ringing the gate bell. Come and see who it is. We may be able to spare a little warmth.',
    where: "Tin Town's gate.", worth: "You will decide who shares Tin Town's fire.", lead: 'People will remember what you decide.',
    detail: 'You can take this note before you play Night 1, and Night 1 will stay on the board.',
  },
};

const DAY_3 = {
  id: 'story-day-3', night: 3, switch: 'story-day-3', label: 'Day 3', title: 'Bess goes for gas',
  nextUp: 'Meet Moss and Cinder in the forge yard. Bess is ready to go for gas.',
  opening: 'forge',
  firstScene: {name: 'The forge yard', position: {x: 5980, z: 12}, mapMarker: true, enter: true},
  hearthLine: "Go and see Moss in the forge yard. We'll bank the hearth when you get back.",
  buildJob: (seed, context) => context.day3FromProfile(seed, context.profile),
  restartJob: (definition, context) => context.day3FromProfile(definition.seed, context.profile),
  restartFromPause: true,
  settle: (profile, chapter, {settleDay3}) => settleDay3(profile, chapter),
  keepReplay: (profile, chapter, expected, {keepDay3Replay}) => keepDay3Replay(profile, chapter, expected),
  page: (ledger, options, {day3Page}) => day3Page(ledger),
  remembered: (ledger, night, {day3Remembered}) => day3Remembered(ledger),
  resultCards: {unfinished: 'You left Day 3 unfinished.', showDawnPage: true},
  missionNote: {
    id: 'day-3', title: 'Day 3, Bess goes for gas', duration: 'About 10 minutes.',
    what: 'Escort Big Bess from the well and bring gas back to Tin Town.',
    text: "Meet Moss and Cinder at the forge yard. Bess can bring back enough gas to bake five embers if her tank stays full. Choose a road and keep the Ash Men off her.",
    asker: 'Moss', voice: "Bess is ready. You'll have to keep the riders off us.",
    where: 'The forge yard in Tin Town.', worth: 'Gas bakes embers to keep the town warm.',
    lead: 'The people you meet on the road will remember what you do.',
  },
};

const DAY_4 = {
  id: 'story-day-4', night: 4, switch: 'story-day-4', label: 'Day 4', title: 'Word gets round',
  nextUp: 'Meet Auntie Solder at the gate. People have heard about your fire.',
  opening: 'gate',
  firstScene: {name: 'Tin Town’s gate', position: {x: 5975, z: 76}, mapMarker: true, enter: true},
  hearthLine: "Go and see who's waiting at the gate. We'll bank the hearth when the night is over.",
  buildJob: (seed, context) => context.day4FromProfile(seed, context.profile, context.flags),
  restartJob: (definition, context) => context.day4FromProfile(definition.seed, context.profile, context.flags),
  restartFromPause: true,
  settle: (profile, chapter, {settleDay4}) => settleDay4(profile, chapter),
  keepReplay: (profile, chapter, expected, {keepDay4Replay}) => keepDay4Replay(profile, chapter, expected),
  page: (ledger, options, {day4Page}) => day4Page(ledger),
  remembered: (ledger, night, {day4Remembered}) => day4Remembered(ledger),
  resultCards: {unfinished: 'You left Day 4 unfinished.', showDawnPage: true},
  missionNote: {
    id: 'day-4', title: 'Day 4, Word gets round', duration: 'About 20 minutes.',
    what: "Listen to the people queuing at Tin Town's gate, and decide who shares the fire.",
    text: 'People have heard about the smoke from Tin Town. Meet Auntie Solder at the gate.',
    asker: 'Auntie Solder', voice: "There's a queue of people at my gate.",
    where: 'Tin Town’s gate.', worth: 'The rule you give Auntie Solder decides who gets fire from now on.',
    lead: 'People have queued outside Tin Town at first light.'
  },
};

const NIGHT_5 = {
  id: 'story-night-5', night: 5, switch: 'story-night-5', title: 'The Long Cold',
  firstScene: {name: 'Tin Town’s hearth', position: {x: 6027.25, z: 7.375}, mapMarker: true, enter: true},
  nextUp: 'Meet Cinder and Auntie Solder at the hearth for The Long Cold.',
  opening: 'hearth',
  hearthLine: 'Go to the hearth. Tonight the Long Cold burns two embers.',
  buildJob: (seed, context) => context.night5FromProfile(seed, context.profile, context.ownerId),
  restartJob: (definition, context) => context.night5FromProfile(definition.seed, context.profile, context.ownerId),
  settle: (profile, chapter, {settleNight5, pay, ownerId}) => settleNight5(profile, chapter, {pay, ownerId}),
  keepReplay: (profile, chapter, expected, {keepNight5Replay, ownerId}) => keepNight5Replay(profile, chapter, expected, {ownerId}),
  discoverReplay: (profile, chapter, expected, {discoverNight5Replay, ownerId}) => discoverNight5Replay(profile, chapter, expected, {ownerId}),
  paysCareer: true, replayAtYard: true, retryNightSave: true, restartFromPause: true,
  page: (ledger, options, {night5Page}) => night5Page(ledger),
  remembered: (ledger, night, {night5Remembered}) => night5Remembered(ledger),
  resultCards: {unfinished: 'You left The Long Cold unfinished.', showDawnPage: true},
  missionNote: {
    id: 'night-5', title: 'Night 5, The Long Cold', place: 'tin-town',
    what: 'Tend the hearth and answer the gate bell.',
    text: 'Tonight the hearth needs two embers. Go to the hearth at dusk, before the cold comes in.',
    asker: 'Cinder', voice: 'Tonight the hearth needs two embers to stay alight, because the cold is that hard.',
    where: 'Tin Town’s hearth.', worth: 'Keep the hearth alight through The Long Cold.',
    lead: 'Someone is ringing the gate bell.',
  },
};

export const CHAPTERS = [FIRST_NIGHT, SECOND_NIGHT, DAY_3, DAY_4, NIGHT_5];
export const chapterById = id => CHAPTERS.find(row => row.id === id);
export const chapterForJob = job => chapterById(job?.definition?.id ?? job?.job?.definition?.id ?? job?.job?.id);
export const chapterState = (job, row = chapterForJob(job)) => row && job[row.stateKey ?? 'chapter'];
export const chapterLabel = row => row.label ?? `Night ${row.night}`;
export const chapterTitle = row => `${chapterLabel(row)} · ${row.title}`;
export const chapterFinished = (row, ledger) => row.finished?.(ledger) ?? (ledger?.night ?? 0) > row.night;

export function chapterEnabled(row, flags, storyChoices = flags?.enabled(storySwitch)) {
  return storyChoices === true && (row.switch === storySwitch || flags?.enabled(row.switch) === true);
}

export function chapterForNight(ledger, flags, storyChoices) {
  const chapter = CHAPTERS.find(row => row.night === (ledger?.night ?? 1) && chapterEnabled(row, flags, storyChoices));
  return chapter ? {chapter, finished: chapterFinished(chapter, ledger)} : null;
}

export function chapterOffered(row, ledger, flags, storyChoices) {
  if (row.allowEarlyPlay) return chapterEnabled(row, flags, storyChoices);
  const current = chapterForNight(ledger, flags, storyChoices);
  return current?.chapter === row && !current.finished;
}
