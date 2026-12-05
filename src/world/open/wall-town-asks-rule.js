import {townClearLine} from './foot-reach.js';
import {TOWN_ASK_WORDS} from './content/wall-town-asks.js';
import {grantTownKeptAsk, WALL_ASKS_KEPT} from './wall-town-kept-rule.js';
import {inviteHomeFolk, spareHomeHut} from './home-folk-rule.js';
import {FRIEND_WORDS} from './register.js';
import {buildInLand} from './home-rule.js';

const WORK_QUESTIONS = [['tappet-fast', 'How do you build them so fast?'], ['tappet-break', 'What breaks first?']];
const SPANNER_QUESTIONS = [['spanner-box', "What's in the big steel box?"], ['spanner-likes', 'Do you like it here?'],
  ['spanner-seen', 'Have you ever seen a hen?']];
const SUMP_QUESTIONS = [['sump-raid', 'Why do we raid the tin tower?'], ['sump-fireworks', "Why don't we use the fireworks?"],
  ['sump-doors', 'Why is your house made of doors?'], ['sump-nothing', 'Nothing, Sump.']];
const FRIENDLY = ['Friendly', 'Sworn'];
const REFUSE = ['refuse', 'No, thank you.'];
const LEAVE = ['leave', 'Leave.'];
export const FINCH_ON_LUG = "I know that bike. I'll get used to hearing it going the other way.";

// The barn visit will supply its answer here after it has its own saved record.
export function townLugRecognition({world, view}) {
  if ([1, 3].includes(view.wallTownLugEggAnswer)) return 'eggs';
  return world.ledger.marks.includes('market-day/rider-served') ? 'belt' : null;
}

export const townBarnStands = view => view.wallTownBarnStands === true;
export const townCellarDoorStands = view => view.wallTownCellarDoorStands === true;
export const townSpannerHasList = record => !!record?.asks?.questions.includes('spanner-likes');
export function townSpannerSawHen(record) {
  if (record?.asks?.progress.spanner !== 'accepted') return record;
  return {...record, memories: {...record.memories, spanner: {word: 'A friend'}},
    asks: {...record.asks, progress: {...record.asks.progress, spanner: 'done'}}};
}

export function settleDunkDuty(record, night, countedMissing) {
  const duty = record.asks.dunkDuty;
  if (!duty || duty.night >= night) return record;
  const asks = {...record.asks, dunkDuty: null, progress: {...record.asks.progress}};
  if (record.kept.rockets < duty.rockets) asks.dunkPlace = 'broom';
  if (countedMissing) {
    asks.progress.dunk = 'offered';
    asks.dunkFizz = false;
  }
  return {...record, asks};
}

export function townAskBandTime(record, extraSong = 0) {
  return extraSong + (record?.asks?.bonnet === 'band' ? 600 : 0);
}

// Kept and trade offer the same conversation only while its person is in reach.
export function nearbyTownAsk(record, visit, context, person, home) {
  const {view, townPeople = []} = context, town = view.wallTown;
  const feet = view.onFoot && view.fighter?.position;
  if (!record?.asks || !feet) return null;
  const near = at => at ? Math.hypot(feet.x - at.x, feet.z - at.z) : Infinity;
  const inside = visit.notice?.inside;
  if (person === 'desk') {
    const room = inside && town.roomAt(feet);
    if (room?.id !== 'ratchet/sump-shack') return null;
    const desk = {x: town.origin.x + room.at[0], y: room.floor, z: town.origin.z + room.at[1] - 1.55};
    if (near(desk) >= 2.2 || !townClearLine(view, feet, desk, room.id + '/bonnet-desk')) return null;
  } else {
    const actor = [...townPeople, ...(view.people ?? [])].find(row => row.id === person && row.task !== 'sleep');
    const at = actor?.position ?? actor?.target;
    if (!at || Math.abs(feet.y - at.y) >= 2 || near(at) >= 3 || !townClearLine(view, feet, at, person, true)) return null;
    if (person === 'finch') {
      if (inside || !home?.folk?.some(row => row.id === 'finch' && row.arrived) ||
          !home.builds.some(row => row.kind === 'tower' && row.stage === 4 && near(buildInLand(row)) <= 5)) return null;
    } else if (!inside) return null;
  }
  return townAskInteraction(record, visit, context, person, home);
}

export function townAskInteraction(record, visit, {world, view}, person, home) {
  const {asks} = record, t = record.trade;
  const part = view.partOfDay ?? 'day';
  const day = ['day', 'dawn'].includes(part);
  const word = record.memories[person]?.word;
  const newLad = visit.notice?.newLad || Object.values(record.memories).some(memory => memory.word === 'The new lad');
  const rows = FRIENDLY.includes(world.ledger.words['ratchet-rows']);
  const allowed = asks.refused[person] !== record.visits;
  const pending = allowed && !['accepted', 'done'].includes(asks.progress[person]);
  const question = list => list.filter(([id]) => !asks.questions.includes(id));
  const options = [];
  let line;
  let ask;
  switch (person) {
    case 'dunk':
      if (asks.dunkPlace === 'broom') line = 'dunk-broom';
      else {
        if (day) line = 'dunk-day';
        if (newLad && !asks.dunkFizz && t.basket.fizz > 0) options.push(['fizz', 'Give Dunk a fizz.']);
        if (newLad && asks.dunkFizz && part === 'dusk' && allowed && !asks.dunkDuty) {
          line = 'dunk-ask'; ask = 'dunk'; options.push(['chair', 'Mind the chair.'], REFUSE);
        }
      }
      break;
    case 'spanner':
      if (word === 'The new lad' || word === 'A friend') {
        options.push(...question(SPANNER_QUESTIONS).filter(([id]) => id !== 'spanner-seen' || asks.questions.includes('spanner-likes')));
        if (pending && asks.questions.includes('spanner-seen')) {
          line = 'spanner-seen'; ask = 'spanner'; options.push(['hen', 'Offer to show her a hen.'], REFUSE);
        }
        if (asks.progress.spanner === 'done') line = 'spanner-hen';
      }
      break;
    case 'bonnet-bill':
      if (visit.bandPlaying) {
        line = 'bill-greet';
        if (pending && asks.songs >= 3) {
          line = 'bill-ask'; ask = 'bonnet-bill'; options.push(['bring', 'Offer to bring the bonnet.'], REFUSE);
        }
        if (asks.bonnet === 'carried' && asks.progress[person] === 'accepted') options.push(['bonnet', 'Hand him the bonnet.']);
      }
      break;
    case 'tappet':
      if (visit.notice?.worn === 'apron') {
        if (!word) line = 'tappet-greet';
        options.push(...question(WORK_QUESTIONS));
        if (pending && WORK_QUESTIONS.every(([id]) => asks.questions.includes(id))) {
          ask = 'tappet'; options.push(['tappet-help', 'Could I help?'], REFUSE);
        }
      }
      if (word !== 'A friend' && day) options.push(['admire', 'Admire the work.']);
      break;
    case 'lug': {
      const recognition = townLugRecognition({world, view});
      if (recognition) {
        line = 'lug-' + recognition;
        if (rows && pending) {
          if (asks.said.includes(line)) line = 'lug-ask';
          ask = 'lug';
          if (home && spareHomeHut(home)) options.push(['work', 'Offer a hut and work on the Timber Road.']);
          options.push(REFUSE);
        }
      }
      break;
    }
    case 'magpie':
      if (t.magpie.panels > 0) line = 'magpie-panels';
      if (townBarnStands(view) && asks.magpieSales >= 3 && allowed && [undefined, 'offered'].includes(asks.progress.magpie)) {
        line = 'magpie-ask'; ask = 'magpie';
        options.push(['water-company', "It's the water company. I've seen their trucks."],
          ['confessed', "It's me."], ['unknown', "I don't know."], REFUSE);
      }
      break;
    case 'nan-sprocket':
      if (!word) line = 'nan-greet';
      if (rows && pending && asks.nanMessage === 'none') {
        line = 'nan-ask'; ask = 'nan-sprocket'; options.push(['message', 'Offer to take the message.'], REFUSE);
      }
      if (asks.nanMessage === 'return') options.push(['reply', "Give Nan Finch's answer."]);
      break;
    case 'ma-clutch':
      if (word === 'A friend' && record.lamps >= 2) line = 'ma-lamps';
      if (townCellarDoorStands(view) && allowed && [undefined, 'offered'].includes(asks.progress[person])) {
        line = 'ma-cellar'; ask = 'ma-clutch'; options.push(['customers', 'Customers.'], ['trouble', 'Trouble.'], ['silence', 'Say nothing.']);
      }
      break;
    case 'sump':
      if (newLad && day) { line = 'sump-greet'; options.push(...question(SUMP_QUESTIONS)); }
      break;
    case 'finch':
      if (asks.nanMessage === 'outbound') options.push(['deliver', "Give Finch Nan's message."]);
      if (asks.progress.lug === 'done' && !asks.said.includes('finch-lug')) line = 'finch-lug';
      break;
    case 'desk':
      if (!record.kept.cargo.length && asks.bonnet === 'desk' && asks.progress['bonnet-bill'] === 'accepted') options.push(['lift-bonnet', 'Carry the bonnet away.']);
      break;
  }
  if (line && !ask && asks.said.includes(line) && !['dunk-day', 'bill-greet'].includes(line)) line = null;
  return line || options.length ? {line, ask, options: [...options, LEAVE].map(([id, words]) => ({id, words}))} : null;
}

export function applyTownAsk(record, person, id, {world, view}, home) {
  const {asks, trade} = record;
  const result = {home, line: null, done: false, word: 0, cue: null};
  const finish = () => { asks.progress[person] = 'done'; result.done = true; };
  if (id === 'refuse') asks.refused[person] = record.visits;
  else if ([...WORK_QUESTIONS, ...SPANNER_QUESTIONS, ...SUMP_QUESTIONS].some(([key]) => key === id)) {
    asks.questions.push(id); result.line = id;
  } else switch (id) {
    case 'fizz': trade.basket.fizz--; asks.dunkFizz = true; break;
    case 'chair':
      asks.dunkDuty = {night: world.ledger.night, until: Math.floor(view.daySeconds ?? view.clockSec ?? 960) + 600, rockets: record.kept.rockets};
      record.kept = grantTownKeptAsk(record.kept, WALL_ASKS_KEPT.dunkChair); finish(); break;
    case 'hen':
    case 'bring':
      asks.progress[person] = 'accepted'; break;
    case 'lift-bonnet':
      result.cue = 'open.routine.home';
      asks.bonnet = 'carried'; asks.bonnetDue = world.ledger.night + ((view.daySeconds ?? view.clockSec ?? 0) >= 540 ? 1 : 0); break;
    case 'bonnet':
      asks.bonnet = 'band'; result.cue = 'home.fence.hammer'; finish(); break;
    case 'admire':
      record.kept = grantTownKeptAsk(record.kept, WALL_ASKS_KEPT.tappetApron);
      record.memories.tappet = {word: 'A friend'}; break;
    case 'tappet-help':
      asks.questions.push(id); result.line = id;
      record.kept = grantTownKeptAsk(record.kept, WALL_ASKS_KEPT.tappetPin); finish(); break;
    case 'work': {
      const invited = inviteHomeFolk(world, home, 'lug', spareHomeHut(home), {townAsk: true});
      if (home !== invited) { result.home = invited; finish(); }
      break;
    }
    case 'water-company':
      trade.basket.scrap = (trade.basket.scrap ?? 0) + 15;
      asks.progress.magpie = id; asks.raidDiverted = true; result.done = true; break;
    case 'confessed':
      asks.progress.magpie = id;
      if (FRIENDLY.includes(world.ledger.words['ratchet-market'])) { result.line = 'magpie-friendly'; asks.magpieAlly = true; }
      else asks.magpieDue = world.ledger.night + 1;
      result.done = true; break;
    case 'unknown':
      asks.progress.magpie = id; asks.magpieDue = record.visits + 3; result.done = true; break;
    case 'message':
      asks.nanMessage = 'outbound'; asks.progress[person] = 'accepted'; break;
    case 'deliver':
      asks.nanMessage = 'return'; result.line = 'finch-answer'; break;
    case 'reply':
      asks.nanMessage = 'delivered';
      result.word = FRIEND_WORDS.indexOf('Sworn') - FRIEND_WORDS.indexOf(world.ledger.words['ratchet-rows'] ?? 'Strangers');
      finish(); break;
    case 'customers':
    case 'trouble':
    case 'silence':
      asks.progress['ma-clutch'] = id; result.line = id === 'silence' ? null : 'ma-' + id; result.done = true; break;
  }
  return result;
}

export function townAskWords(id) {
  return id === 'finch-lug' ? FINCH_ON_LUG : TOWN_ASK_WORDS[id];
}

export const townDunkOnDuty = (asks, night, elapsed) => !!asks?.dunkDuty && asks.dunkDuty.night === night && elapsed < asks.dunkDuty.until;

export function townAskTomorrow(record, night, daySeconds, inside) {
  const asks = record.asks;
  let lamps = record.lamps;
  if (asks.progress.magpie === 'confessed' && asks.magpieDue !== null && night >= asks.magpieDue) {
    lamps = 3; asks.magpieDue = null;
  }
  if (inside && asks.progress.magpie === 'unknown' && asks.magpieDue !== null && record.visits >= asks.magpieDue) {
    asks.progress.magpie = 'confessed'; asks.magpieDue = night + 1;
  }
  if (asks.bonnetDue !== null && (night > asks.bonnetDue || night === asks.bonnetDue && daySeconds >= 540)) {
    lamps = Math.min(3, lamps + 1); asks.bonnetDue = null;
  }
  return lamps;
}

export const townCellarOutcome = record => record?.asks?.progress['ma-clutch'] ?? null;
export const townHidingLine = (word, bell) => word === 'Sworn' && bell ? TOWN_ASK_WORDS.hiding : null;
