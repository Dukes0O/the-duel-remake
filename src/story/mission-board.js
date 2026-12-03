// Rules only. Conditions reuse the gates in the Yard and Home Ground; no clock is read here.
import {canBorrowDrill, canBorrowDigger, canRunTimber, canPlanHomeRaid, apprenticeAway} from '../world/open/home-offers.js';

export const BOARD_CUES = Object.freeze({pin: 'board.pin', take: 'board.take', new: 'board.new'});
export const BOARD_THIN = 'More notes will come as people notice what you do.';
export const BOARD_POINTER = "There's something for you on the board in Tin Town.";
const home = facts => facts.homeGround ? facts.open?.home : null;
const atTown = 'tin-town';
const atHome = 'home';
const has = value => value !== null && value !== undefined;
// `what` is the one sentence written on the paper note in the world; `text` is the full description read on the board.
// The other fields are short facts (Kyle, 1 December 2026: "Mission time: about 15 minutes", "Danger: Risky").
const note = (id, title, what, text, asker, voice, where, worth, lead, danger, condition, extra = {}) => Object.freeze({
  id, title, what, text, asker, voice, where, worth, lead, danger, duration: 'About 15 minutes.',
  story: true, action: 'story-open-roam', place: atTown, condition, ...extra,
});

export const MISSION_NOTES = Object.freeze([
  note('night-1', 'Night 1, Carry it in', 'Carry the last fire from the yard to Tin Town before it goes out.',
    "Tin Town's hearth has been cold for eleven days. Cinder has the last of the Everburn's fire in a pot at the back gate of the Scrapdome yard. Drive the pot to Tin Town before the fire goes out. Each lump of fire that arrives still hot keeps the town warm for one more night.",
    'Cinder', 'Keep the fire hot for me. A whole town is waiting for that pot.', 'The back gate of the Scrapdome yard, where Cinder is waiting.',
    "Tin Town's hearth will burn again.", 'Old Smoke will hear that someone carried fire to Tin Town.', 2, f => f.gate,
    {action: 'story-night-1', place: 'scrapdome', done: f => (f.ledger?.night ?? 0) >= 2,
      dangerText: 'Risky on the East Road, rough in the Wash, scavengers on the Boneyard road.'}),
  note('night-2', 'Night 2, Strangers at the gate', "Meet the strangers waiting outside Tin Town's gate.",
    "A group of strangers is waiting in the cold outside Tin Town's gate. Go and talk to them, then decide whether to share the town's fire with them.",
    'Auntie Solder', 'Someone is ringing the gate bell. Come and see who it is. We may be able to spare a little warmth.', "Tin Town's gate.",
    "You will decide who shares Tin Town's fire.", 'People will remember what you decide.', 2, f => f.gate,
    {action: 'story-night-2', place: 'gate', duration: 'About 5 minutes.', done: f => (f.ledger?.night ?? 0) > 2,
      detail: 'You can take this note before you play Night 1, and Night 1 will stay on the board.'}),
  note('scablands', 'Go out into the Scablands', 'Leave Tin Town and find your own way across the open land.',
    'There is no race today. Drive out of Tin Town into the open land of the Scablands, look around, and find your own way home.',
    'Moss', 'No race today. Have a look around, and bring yourself home in one piece.', 'Tin Town.',
    'You can explore the open land.', 'You may meet someone who needs help.', 2, f => f.gate,
    {done: f => !!f.open}),
  note('ground', 'A piece of ground of your own', 'Ask Auntie Solder about a patch of ground beside Tin Town.',
    'Ask Auntie Solder about a patch of ground beside Tin Town. It could become a home of your own, with a fence and a few hens.',
    'Moss', 'A fence and a few hens would give you somewhere to come home to.', 'Tin Town.',
    'You can have ground of your own.', 'Your neighbours will notice what you build.', 1, f => f.homeGround && !!f.open,
    {duration: 'About 15 minutes to get started.', place: atHome, done: f => !!home(f)}),
  note('timber', 'The Timber Road', 'Take food down the Timber Road and bring timber home.',
    'The sawpit on the Timber Road has wood to trade. Drive food down the Timber Road, trade it at the sawpit, and bring the timber home.',
    'Auntie Solder', 'The sawpit has wood, and we have food and other things to trade for it.', 'The sawpit on the Timber Road.',
    'Your trade brings timber home.', 'Someone may learn to make this trip for you.', 2, f => canRunTimber(home(f)),
    {story: false, action: 'story-open-timber', place: 'timber'}),
  note('rats', "The Rats' Nest", "Plan a raid on the Rats' Nest at your news board.",
    "The Rats keep everything they steal in their nest. Plan a raid at your news board, then go to the Rats' Nest and take the loot back.",
    'Finch', 'They keep what they steal in there. Bring friends, and leave room in the truck for the loot.', "Your news board, then the Rats' Nest.",
    'You can bring their loot home.', 'The Rats may come looking for it.', 3, f => !!home(f)?.raids && canPlanHomeRaid(home(f)),
    {story: false, place: atHome}),
  note('kiosk', 'The white kiosk', 'Read the cream card and find out who is selling water at your gate.',
    'Someone has put up a white kiosk at your gate and is selling water from it. Read the cream card on the kiosk to find out who is selling it.',
    'Auntie Solder', 'That water looks very clean. I would like to know where it came from.', 'Your gate.',
    'You will learn what Mrs Vane is offering.', 'Mrs Vane may want something in return for her water.', 1, f => has(home(f)?.vane?.note?.posted),
    {place: atHome, done: f => has(home(f)?.filter?.invited)}),
  note('water', 'Clean water', 'Read the Filter House plan and make clean water for your people.',
    'Auntie Solder has a plan for a Filter House. Read the plan with her, then build the Filter House to make clean water for your people.',
    'Auntie Solder', 'We can clean our own water. Come and look at this plan with me.', 'Your ground.',
    'Your people will have a Filter House.', 'Clean water will give your neighbours something to talk about.', 1, f => has(home(f)?.filter?.invited),
    {duration: 'Several sittings to build it and make clean water.', place: atHome, done: f => has(home(f)?.filter?.clean)}),
  note('deeds', 'The deeds', 'Read the deeds and settle who holds the sides of your ground.',
    'The deeds are the papers that say who owns each side of your ground. Read them, and make sure the sides of your ground stay yours.',
    'The Tollkeeper', "Read the small print, because that's where people hide the words that take your land.", 'The deed cabinet by your gate.',
    'You can make the sides of your ground safe.', 'Mrs Vane reads the same papers.', 2, f => !!home(f)?.deeds,
    {place: atHome, done: f => has(home(f)?.deeds?.letter)}),
  note('train', 'A train with no lights', 'Meet Pim at the Halt and find out about the train that passes in the dark.',
    'A train with no lights runs past the Halt at night. Meet Pim at the Halt, and find out what the train is and where it goes.',
    'Auntie Solder', 'Pim has seen something on the line. He will tell you if you ask.', 'The Halt.',
    'You can work towards an Iron Mule of your own.', 'That train carries more than freight.', 3,
    f => f.ironLine && has(home(f)?.mule?.opened),
    {duration: 'Several sittings. Some repairs take two days.', place: 'halt', done: f => has(home(f)?.mule?.owned)}),
  note('collection', 'Notice of collection', 'Read the collection order and protect what your people have built.',
    'Mrs Vane has sent an order to collect goods from your ground. Read the order, then protect what your people have built.',
    'Mrs Vane', 'Your appointment is confirmed. Please have the goods ready for collection.', 'Mr Crisp, at the marked load.',
    'You may keep your tank or your wagons.', 'A polite visitor can still take a great deal.', 3, f => !!home(f)?.collection,
    {place: atHome, done: f => !!home(f)?.collection?.ending && home(f).collection.where === 'home'}),
  note('milk', 'The Milk Run', 'Drive the Iron Mule with water for Tin Town or Deck Town.',
    'Drive the Iron Mule along the line, and deliver water to Tin Town or Deck Town.',
    'Pim', "Don't forget the token. I like a train that comes home when it should.", 'The Halt.',
    'Each run you drive yourself pays twelve scrap.', 'Someone else may learn to drive the run.', 2, f => f.ironLine && has(home(f)?.mule?.owned),
    {story: false, place: 'halt'}),
  note('flatbed', "Tin Town's flatbed", 'Borrow the flatbed and take a load out from Tin Town.',
    "Borrow Tin Town's flatbed truck, and use it to carry a building load out of Tin Town.",
    'Moss', 'Bring her back with all four wheels. I count them.', 'Tin Town.',
    'You can carry building loads.', 'With a truck, you can take on more work.', 1, f => !!home(f) && !apprenticeAway(home(f)),
    {story: false, action: 'story-open-flatbed'}),
  note('drill', "Tin Town's drill rig", 'Borrow the drill rig to look for water on your ground.',
    "Borrow Tin Town's drill rig, and use it to look for water under your ground.",
    'Moss', 'Let the drill do the work, and listen to what it tells you.', 'Your ground.',
    'You can drill your own well.', 'A well can fill a tank.', 1, f => canBorrowDrill(home(f)),
    {story: false, action: 'story-open-drill', place: atHome}),
  note('digger', "Tin Town's digger", 'Borrow the digger for the heavy digging on your ground.',
    "Borrow Tin Town's digger, and use it for the heavy digging on your ground.",
    'Moss', 'A bucket beats a shovel. Keep it away from the hens.', 'Your ground.',
    'You can dig a pond, ditches or a cellar.', 'There is room to build more.', 1, f => canBorrowDigger(home(f)),
    {story: false, action: 'story-open-digger', place: atHome}),
  note('memories', 'What people remember', 'Read what people remember about your choices.',
    'Read what people remember about the choices you have made so far.',
    'Auntie Solder', 'Sit down for a moment. Some things are worth remembering.', 'The Story Wall in the Scrapdome yard.',
    'You can read your story so far.', 'Your old choices can help you choose what comes next.', 1, f => f.gate,
    {action: 'yard-ledger', filed: true}),
]);
export const missionNote = id => MISSION_NOTES.find(row => row.id === id);
export const newMissionBoard = () => ({version: 1, serial: 0, entries: {}, notices: []});
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const count = n => Number.isSafeInteger(n) && n >= 0;
export function readableMissionBoard(board) {
  if (!object(board) || board.version !== 1 || !count(board.serial) || !object(board.entries) ||
      !Array.isArray(board.notices) || !board.notices.every(line => typeof line === 'string')) return false;
  const entries = Object.values(board.entries);
  return entries.every(row => object(row) && ['waiting', 'pinned', 'carried', 'torn', 'filed'].includes(row.status) &&
    count(row.order) && row.order <= board.serial && count(row.sitting) &&
    typeof row.seen === 'boolean' && typeof row.announced === 'boolean' && typeof row.told === 'boolean') &&
    entries.filter(row => row.status === 'pinned').length <= 6 && entries.filter(row => row.status === 'carried').length <= 3;
}

// Reconcile once per change of facts. Unseen offers queue in catalog order; existing pins keep their age.
export function refreshMissionBoard(record, facts) {
  if (record != null && !readableMissionBoard(record)) return null;
  const board = structuredClone(record ?? newMissionBoard());
  if (!facts.gate || !facts.storyChoices) return board;
  const sitting = facts.open?.home?.raids?.sittings ?? facts.ledger?.night ?? 0;
  for (const row of MISSION_NOTES) {
    const entry = board.entries[row.id];
    if (!entry || ['torn', 'filed'].includes(entry.status)) continue;
    if (row.done?.(facts)) entry.status = 'filed';
    else if (!row.story && !row.condition(facts)) {
      entry.status = 'torn';
      board.notices.push(`The note for ${row.title} has been taken down.`);
    }
  }
  let pins = Object.values(board.entries).filter(row => row.status === 'pinned').length;
  for (const row of MISSION_NOTES) {
    if (board.entries[row.id] || !row.condition(facts)) continue;
    const filed = row.filed || row.done?.(facts);
    board.entries[row.id] = {status: filed ? 'filed' : 'waiting', order: ++board.serial, sitting,
      seen: false, announced: !!filed, told: false};
  }
  // Repeat offers may return when their original gate opens again; no invented time limit.
  for (const row of MISSION_NOTES) if (!row.story && board.entries[row.id]?.status === 'torn' && row.condition(facts)) {
    board.entries[row.id] = {...board.entries[row.id], status: 'waiting', order: ++board.serial, sitting, seen: false, announced: false};
  }
  for (const row of missionBoardList(board, 'waiting')) {
    if (pins >= 6) break;
    board.entries[row.id].status = 'pinned';
    pins++;
  }
  return board;
}

export function missionBoardList(board, status) {
  return MISSION_NOTES.filter(row => board?.entries[row.id]?.status === status)
    .sort((a, b) => board.entries[a.id].order - board.entries[b.id].order);
}
export function changeMissionNote(record, id, operation) {
  if (!readableMissionBoard(record) || !missionNote(id)) return null;
  const entry = record.entries[id];
  if (!entry || operation === 'take' && entry.status !== 'pinned' || operation === 'return' && entry.status !== 'carried') return null;
  if (operation === 'take' && missionBoardList(record, 'carried').length >= 3 || !['take', 'return'].includes(operation)) return null;
  const board = structuredClone(record);
  if (operation === 'return' && missionBoardList(board, 'pinned').length >= 6) {
    const last = missionBoardList(board, 'pinned').at(-1);
    board.entries[last.id].status = 'waiting';
  }
  Object.assign(board.entries[id], {status: operation === 'take' ? 'carried' : 'pinned', seen: true, told: true});
  return board;
}

export function missionNoteWords(row) {
  return [row.text ?? row.what, `${row.asker} asks, "${row.voice}"`, `Where: ${row.where}`, `Mission time: ${row.duration}`,
    `Danger: ${row.dangerText ?? ['', 'Low.', 'Risky.', 'Dangerous.'][row.danger]}`,
    `What it changes: ${row.worth} ${row.lead}`, ...(row.detail ? [row.detail] : [])];
}
