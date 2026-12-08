// The Salt Mile (OPEN-T-SALT-MILE): Lug's board, his tin and the marked mile on the hard salt east of the ships.
// The storyline runs on the friends runner (friends-thread-rule.js); this file holds its places, people and the few
// rules of its own: the rounds of the rematch, the outing a race takes, and Lug's parked car.
import story from '../../../story/threads/content/salt-mile.js';
import {firstBeat} from '../../../story/threads/thread-rule.js';
import {isTrue} from '../facts.js';
import {LAND} from '../../scablands-names.js';

const ID = story.id;
const COURSE = 'salt-course';
const course = spot => [COURSE, spot];
const ships = (x, z) => LAND.at('ships-in-sand', x, z);
const middle = (a, b) => ({x: (a.x + b.x) / 2, z: (a.z + b.z) / 2});
const headingOf = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
// Forward along a heading and to its left, as the race kind's own `shift` measures a side.
const off = (p, heading, forward, left) => ({x: p.x + Math.sin(heading) * forward + Math.cos(heading) * left,
  z: p.z + Math.cos(heading) * forward - Math.sin(heading) * left});

// One mile along the hard edge of the Whites, surveyed by land.at('ships-in-sand', ...): 820 m east to the bend, then
// the rest of the mile twenty degrees off it. It keeps 290 m from the nearest buoy and clear of every road and deck.
export const SALT_MILE_METRES = story.beats.mile.mission.rule.metres;
const PULL_UP = story.beats.mile.mission.rule.pullUp;
const START = ships(1780, 900);
const BEND = ships(2600, 900);
const TURN = 20 * Math.PI / 180;
const LAST_LEG = SALT_MILE_METRES - (BEND.x - START.x);
const FINISH = ships(2600 + LAST_LEG * Math.cos(TURN), 900 + LAST_LEG * Math.sin(TURN));
const OUT = headingOf(START, BEND), HOME = headingOf(BEND, FINISH);

const spots = {
  start: {...START, heading: OUT},
  'drum-one': middle(START, BEND),
  'drum-two': BEND,
  'drum-three': middle(BEND, FINISH),
  finish: {...FINISH, heading: HOME},
  // The board stands on the firm shoulder short of the start, facing a car coming out from the ships.
  board: {...off(START, OUT, -28, 12), heading: -Math.PI / 2},
  // Lug's car stands where the race puts the rival, and Lug by its far wing with his tin on the bonnet.
  'lug-car': {...off(START, OUT, -3, 2), heading: OUT},
  lug: {...off(START, OUT, -1, 4.4), heading: OUT + Math.PI / 2},
  // Parrot waits beside the driver's door of the place the race puts the player.
  parrot: {...off(START, OUT, -3, -4.2), heading: OUT - Math.PI / 2},
  sump: {...off(FINISH, HOME, 6, 24), heading: HOME - Math.PI / 2},
  // SALT-MILE-AND-TOLL: after a race Lug's car stands where the race pulls it up past the line, Lug at its door
  // facing the strip, and Parrot waits at its front corner; Sump stays by the line.
  'lug-pulled-up': {...off(FINISH, HOME, PULL_UP.metres, PULL_UP.side), heading: HOME},
  'lug-at-door': {...off(FINISH, HOME, PULL_UP.metres + .6, PULL_UP.side - 2.2), heading: HOME + Math.PI / 2},
  'parrot-at-car': {...off(FINISH, HOME, PULL_UP.metres + 3.2, PULL_UP.side - 2.6), heading: HOME + Math.PI * .4},
};
const dot = LAND.at('tin-town', 16, 19);

export function saltMilePlace(place) {
  if (!Array.isArray(place)) return null;
  if (place[0] === ID && place[1] === 'dot') return dot;
  return place[0] === COURSE && Object.hasOwn(spots, place[1]) ? spots[place[1]] : null;
}

// The oil drums of the look, and of nothing else: a pair outside the strip at each mark and at the line, and a drum
// on each edge every hundred metres between them.
export function saltMileDrums() {
  const marks = [START, spots['drum-one'], BEND, spots['drum-three'], FINISH];
  const drums = [];
  const pair = (p, heading, apart) => drums.push(off(p, heading, 0, apart), off(p, heading, 0, -apart));
  marks.forEach((p, index) => pair(p, index < 3 ? OUT : HOME, 7));
  for (const [a, b] of [[START, BEND], [BEND, FINISH]]) {
    const heading = headingOf(a, b), length = Math.hypot(b.x - a.x, b.z - a.z);
    for (let along = 100; along < length - 50; along += 100) {
      const at = off(a, heading, along, 0);
      if (!marks.some(p => Math.hypot(at.x - p.x, at.z - p.z) < 50)) pair(at, heading, 9);
    }
  }
  return drums;
}

// A storyline that comes round again names each round, so that the stake and the offer are entered afresh after
// every rematch. Arrivals folded into a summary by the save still count.
export function saltMileRound(world) {
  const rounds = world.open.journal.reduce((sum, row) =>
    row.type === 'thread' && row.key === ID && row.after?.beat === 'rematch' ? sum + 1 :
      row.type === 'summary' && row.kind === 'thread-arrival' && row.thread === ID && row.beat === 'rematch' ?
        sum + row.entries : sum, 0);
  return rounds ? '/' + rounds : '';
}

const atDusk = view => view.partOfDay === 'dusk' || view.partOfDay === 'dark';
const racing = (view, record) => view.threadMission?.thread === ID ||
  record.beat === 'mile' && view.missionActive === true;
// The rest of the night after a race (the rematch waits for the next night): Lug's car is pulled up past the line. A
// driver who left the race left Lug at the start.
const racedTonight = (world, record) => {
  const raced = record.beat === 'rematch' && world.open.journal.findLast(row =>
    row.type === 'thread' && row.key === ID && row.after?.beat === 'rematch');
  return raced?.night === world.ledger.night && !raced.choiceId?.endsWith('/result/left');
};
const pendingReports = world => story.later.filter(row =>
  !world.ledger.marks.includes(ID + '/later/' + row.id) && isTrue(row.when, world));

const atStart = {at: course('start'), within: 18};
export const saltMile = {
  story,
  place: saltMilePlace,
  // The board is read by stopping where it can be seen: in sight within 22 m for three seconds.
  sign: {...story.sign, kind: 'thing', at: course('board'), targetHeight: 1.6},
  scenes: {
    board: {},
    stake: {...atStart, by: 'foot', speaker: 'lug', talkAt: course('lug'), talkWithin: 3, automatic: true},
    // Parrot speaks low beside the driver's door, once the driver comes to her.
    offer: {at: course('parrot'), within: 4, by: 'foot', speaker: 'parrot', talkAt: course('parrot'), talkWithin: 3,
      automatic: true},
    mile: {at: course('start'), by: 'car', within: 60},
    rematch: atStart,
  },
  reports: {'tin-town': [ID, 'dot']},
  reportsBeforeEnd: true,
  visit: saltMileRound,
  // The unvisited board comes down on the third night: three nights without reaching Lug's tin end the storyline.
  expired(record, rule) {
    const ignored = story.ignored;
    if (!['board', 'stake'].includes(record.beat) || rule.ask({fact: 'mark', id: ID + '/entered/stake'}) ||
        !rule.ask({nights: ignored.afterNights, since: firstBeat(story)})) return false;
    return ignored;
  },
  // A race takes the day's outing. Lug's lines can be heard with the outing spent, but his tin waits for a day with
  // one, and a race agreed at dusk is run at dusk or after it.
  before(record, {view}, _staging, rule) {
    const spent = view.outingAvailable === false;
    if (record.beat === 'stake' && spent && rule.has('entered', 'stake')) return {};
    if (record.beat === 'offer' && spent) return {};
    if (record.beat === 'mile' && (spent || !atDusk(view))) return {};
    return null;
  },
  // Lug's car is parked at the start from dusk while the storyline lasts, and after a race where the race pulled it up
  // past the line. The race draws its own rival car. Nobody sits in the parked car (SALT-MILE-AND-TOLL).
  // After a foul the race leaves Lug's car sunk where it left the strip, until day comes (SALT-MILE-FOUL-STUCK).
  stage({view, world}, record, state, _rule, decision) {
    const requests = [];
    if (record.end === 'door-shut' && view.partOfDay === 'day' && !state.stuckGone) {
      state.stuckGone = true;
      requests.push({type: 'missionLookouts', id: ID + '/race', group: 'road-rats', posts: []});
    }
    const show = !record.end && atDusk(view) && !decision.activeMission && !racing(view, record);
    const spot = show ? (racedTonight(world, record) ? 'lug-pulled-up' : 'lug-car') : '';
    if ((state.lugCar || '') === spot) return requests;
    state.lugCar = spot;
    return [...requests, {type: 'missionLookouts', id: ID + '/lug', group: 'road-rats',
      posts: spot ? [{...spots[spot], car: 'falcone_heritage', empty: true}] : []}];
  },
  people(world, record, view) {
    const people = pendingReports(world).length ? [{id: 'dot', figure: 'dot', position: dot, task: 'stand'}] : [];
    if (record.end || !atDusk(view)) return people;
    const stand = (id, figure, at) => people.push({id, figure, position: spots[at], yaw: spots[at].heading, task: 'stand'});
    const after = !racing(view, record) && racedTonight(world, record);
    if (!racing(view, record)) stand('lug', 'road-rat-lamp', after ? 'lug-at-door' : 'lug');
    stand('parrot', 'road-rat-lookout', after ? 'parrot-at-car' : 'parrot');
    stand('sump', 'sump', 'sump');
    return people;
  },
};
