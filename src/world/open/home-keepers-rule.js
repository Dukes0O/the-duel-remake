// RADIO-HOME-KEEPERS: the people who have moved in to Home Ground keep posts in a raid (docs/story/the-radio.md, section
// 8.4; the card's Design). This rule is pure: it reads the home, the raid and the view, and returns the home, the raid and
// the events. Both of the raid's steppers (src/world/open/home-raid-rule.js) call it straight after Finch's crossbow, only
// with `scablands-radio` on. A raid's keepers stand in `raid.keepers` and what the rule saw in `raid.saw`; both are outing
// state and are never saved. The only thing saved is one ledger mark, written by the part when the carry plays.
import {HOME_KEEPERS as K, HOME_CROSSBOW, hasHomeFolk} from './content/home-folk.js';
import {HOME_BRACING, HOME_SNEAK, HOME_TANK, HOME_CUES, HOME_KEEPER_WORDS as WORDS, HOME_RAID_DEFENCE as DEFENCE, homeTowerHeight} from './content/home-ground.js';
import {buildInLand, buildingDoor, groundCentre, groundPoint, gateOf, pieceInLand, standPanel} from './home-rule.js';
import {homeLampPoints} from './home-sneak-rule.js';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';
import {waterStreamReach} from '../../arsenal/water-stream-rule.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const toward = (from, to, metres) => {
  const length = gap(from, to) || 1;
  return {x: from.x + (to.x - from.x) / length * metres, z: from.z + (to.z - from.z) / length * metres};
};
const cue = name => ({type: 'homeCue', cue: name});
export const KEEPER_CUES = Object.freeze({cannon: 'radio.keepers.cannon', egg: 'radio.keepers.egg', cheer: 'radio.keepers.cheer'});

// north, east, south or west: the side of the ground a point lies on, as the raid names its approaches.
export function sideOf(home, at) {
  const centre = groundCentre(home), dx = at.x - centre.x, dz = at.z - centre.z;
  return Math.abs(dz) >= Math.abs(dx) ? dz < 0 ? 'north' : 'south' : dx > 0 ? 'east' : 'west';
}

// The fixed table of posts. A person who has not moved in has no row; a person who has, whose piece does not stand, has a
// row with `empty` set and no place. Rook and Wren are the crew and are always at Home Ground.
export function keeperPosts(home) {
  const towers = home.builds.filter(row => row.kind === 'tower' && row.stage === 4);
  const centre = groundCentre(home), has = id => hasHomeFolk(home, id), posts = [];
  if (has('finch') && towers[0]) posts.push({id: 'finch', kind: 'tower', tower: towers[0], at: buildInLand(towers[0])});
  if (towers[1]) for (const id of ['rook', 'wren']) posts.push({id, kind: 'tower', tower: towers[1], at: buildInLand(towers[1])});
  else posts.push({id: 'wren', kind: 'tower', at: null, empty: 'secondTower'});
  const gate = gateOf(home);
  if (has('slack')) posts.push({id: 'slack', kind: 'gate', at: gate ? toward(pieceInLand(gate), centre, 1.5) : null, ...(gate ? {} : {empty: 'gate'})});
  const tank = home.builds.find(row => row.kind === 'tank' && row.stage === 4);
  if (has('mr-penny')) posts.push({id: 'mr-penny', kind: 'cannon', tank, at: tank ? toward(buildInLand(tank), centre, K.cannon.beside) : null,
    ...(tank ? {} : {empty: 'tank'})});
  const glass = home.builds.find(row => row.kind === 'greenhouse' && row.stage === 4);
  if (has('growers')) posts.push({id: 'growers', kind: 'thrower', at: glass ? toward(buildInLand(glass), centre, K.thrower.beside) : null,
    ...(glass ? {} : {empty: 'greenhouse'})});
  if (has('dace')) posts.push({id: 'dace', kind: 'mender', at: null});
  if (has('hetty')) posts.push({id: 'hetty', kind: 'mast', at: null});
  if (has('lug')) posts.push({id: 'lug', kind: 'buggy', at: null});
  return posts;
}

// RADIO-RAID-MATCHES-DEFENCE: the points of defence standing at a ground, read when a raid starts (content/home-ground.js,
// HOME_RAID_DEFENCE). A keeper counts when his post has something to hold; the fence counts by the share of its panels braced.
export function homeDefencePoints(home) {
  const W = DEFENCE.worth;
  let points = keeperPosts(home).reduce((sum, post) => sum + (post.empty ? 0 : W.posts[post.id] ?? 0), 0);
  const panels = home.pieces.filter(piece => piece.kind === 'panel' && !piece.down);
  if (panels.length) points += W.bracedFence * panels.filter(piece => piece.level === 2).length / panels.length;
  return points + W.bracedTower * home.builds.filter(row => row.kind === 'tower' && row.stage === 4 && row.level === 2).length;
}

// The riders those points add: `first` to wave 1 and `later` to each wave after it, as lists of kinds.
export function defenceRiders(points) {
  const tiers = DEFENCE.tiers.filter(tier => points >= tier.at);
  return {first: tiers.flatMap(tier => tier.first), later: tiers.flatMap(tier => tier.later)};
}

export const newKeepers = () => ({winded: {}, gotUp: {}, blind: {}, nextCannon: 0, nextThrower: 0, nextMend: 0, basket: K.thrower.basket,
  lugAt: null, lugDone: false, mending: null, dry: false});

// Finch's own rule for who may shoot, copied for the second tower: a rider who is standing, not turning home and, at
// night, near a lit lamp, within the tower's reach; and no shots while the player is up the tower himself.
function crossbow(home, raid, view, posts, seconds, previous, riders, events, keepers, works) {
  const shooters = posts.filter(post => post.kind === 'tower' && post.id !== 'finch' && post.at && works(post.id));
  if (!shooters.length) return riders;
  const tower = shooters[0].tower, at = shooters[0].at, player = view.onFoot && view.fighter?.position;
  const occupied = view.homeTower && view.homeTower.row.i === tower.i && view.homeTower.row.j === tower.j ||
    player && Math.abs(player.x - at.x) <= at.width / 2 && Math.abs(player.z - at.z) <= at.depth / 2 &&
      player.y >= scablandsSurfaceHeightAt(at.x, at.z) + homeTowerHeight(tower) - .3;
  if (occupied) return riders;
  const lamps = homeLampPoints(home, view.partOfDay), night = view.partOfDay === 'dark';
  const reach = tower.level === 2 ? HOME_BRACING.crossbowReach : HOME_CROSSBOW.reach, every = HOME_CROSSBOW.seconds;
  for (const [n, post] of shooters.entries()) {
    const offset = n * every / 2, shots = Math.floor((seconds + offset) / every) - Math.floor((previous + offset) / every);
    for (let shot = 0; shot < shots; shot++) {
      const target = riders.filter(row => row.health > 0 && !row.fled && !row.retreat &&
        (!night || lamps.some(lamp => gap(lamp, row.position) <= HOME_SNEAK.lampReach)) && gap(at, row.position) <= reach)
        .sort((a, b) => gap(at, a.position) - gap(at, b.position) || a.id.localeCompare(b.id))[0];
      if (!target) break;
      riders = riders.map(row => row === target ? {...row, health: Math.max(0, row.health - HOME_CROSSBOW.damage)} : row);
      events.push(cue(HOME_CUES.crossbow));
    }
  }
  return riders;
}

const nearest = from => (a, b) => gap(from, a.position) - gap(from, b.position) || a.id.localeCompare(b.id);
const footOrBike = row => row.kind === 'bike' || row.foot === true;
const carBody = row => row.kind !== 'bike' && row.foot !== true;
const knockDown = (row, seconds) => ({...row, health: 0, toppled: {at: seconds, thrown: true, from: row.position}});

// One step of the keepers. `step` is the seconds this tick covers, `seconds` the raid's clock after it and `previous`
// before it. The view carries the warning (`homeWarned`), Dot's van (`homeVan`), the part of day and where the player is.
export function stepKeepers(home, raid, view, step, seconds, previous) {
  const posts = keeperPosts(home), before = raid.keepers ?? newKeepers();
  const keepers = {...before, winded: {...before.winded}, gotUp: {...before.gotUp}, blind: {...before.blind}, dry: false};
  const ready = !!view.homeWarned || seconds >= K.toPostSeconds;
  const works = id => ready && !keepers.winded[id];
  const events = [];
  let riders = raid.riders;
  // Hit and winded: a rider's body at the post sits the keeper down for the raid, and with Dot's van he gets up once.
  const live = riders.filter(row => row.health > 0 && !row.fled);
  for (const post of posts) {
    if (!post.at) continue;
    const down = keepers.winded[post.id];
    if (down) {
      if (down.upAt !== null && seconds >= down.upAt) {
        delete keepers.winded[post.id]; keepers.gotUp[post.id] = true;
        events.push({type: 'homeKeeperUp', id: post.id});
      }
      continue;
    }
    if (!ready) continue;
    const reach = K.hitMetres + (post.kind === 'tower' ? K.towerFoot : 0);
    if (live.some(row => gap(row.position, post.at) <= reach)) {
      // A keeper who has got up once and is hit again sits down for the rest of the raid, and says nothing more.
      keepers.winded[post.id] = {at: seconds, upAt: view.homeVan && !keepers.gotUp[post.id] ? seconds + K.upSeconds : null};
      if (!keepers.gotUp[post.id]) events.push({type: 'homeKeeperWinded', id: post.id, kind: post.kind});
    }
  }
  riders = crossbow(home, raid, view, posts, seconds, previous, riders, events, keepers, works);
  // Mr Penny's cannon: a bike or a Rat on foot in the stream is knocked down, for 20 litres, never taking the tank below a quarter.
  const penny = posts.find(post => post.id === 'mr-penny' && post.at);
  if (penny && works('mr-penny') && seconds >= keepers.nextCannon) {
    const target = riders.filter(row => row.health > 0 && !row.fled && footOrBike(row) && waterStreamReach(
      {x: penny.at.x, z: penny.at.z, heading: Math.atan2(row.position.x - penny.at.x, row.position.z - penny.at.z)}, row.position) !== null)
      .sort(nearest(penny.at))[0];
    if (target) {
      if ((penny.tank.litres ?? 0) - K.cannon.litres >= HOME_TANK.litres * K.cannon.keep) {
        home = {...home, builds: home.builds.map(row => row === penny.tank ? {...row, litres: row.litres - K.cannon.litres} : row)};
        riders = riders.map(row => row === target ? knockDown(row, seconds) : row);
        keepers.nextCannon = seconds + K.cannon.seconds;
        events.push(cue(KEEPER_CUES.cannon));
      } else keepers.dry = true;
    }
  }
  // The growers' thrower: an egg at the nearest buggy blinds it for three seconds, from a basket of twelve of their own.
  const growers = posts.find(post => post.id === 'growers' && post.at);
  if (growers && works('growers') && keepers.basket > 0 && seconds >= keepers.nextThrower) {
    const target = riders.filter(row => row.health > 0 && !row.fled && carBody(row) && !(keepers.blind[row.id]?.until > seconds) &&
      gap(growers.at, row.position) <= K.thrower.reach).sort(nearest(growers.at))[0];
    if (target) {
      keepers.blind[target.id] = {until: seconds + K.thrower.blind, yaw: target.yaw};
      keepers.basket -= 1; keepers.nextThrower = seconds + K.thrower.seconds;
      events.push(cue(KEEPER_CUES.egg));
    }
  }
  // Dace stands a fallen panel up every three seconds between waves, the one nearest the heart first.
  keepers.mending = null;
  if (hasHomeFolk(home, 'dace') && raid.holdout?.breath) {
    const heart = raid.holdout.place?.heart ?? groundCentre(home);
    const fallen = home.pieces.filter(piece => piece.kind === 'panel' && piece.down).map(piece => ({piece, at: pieceInLand(piece)}))
      .sort((a, b) => gap(heart, a.at) - gap(heart, b.at) || `${a.piece.axis}/${a.piece.i}/${a.piece.j}`.localeCompare(`${b.piece.axis}/${b.piece.i}/${b.piece.j}`));
    if (fallen.length) {
      keepers.mending = {x: fallen[0].at.x, z: fallen[0].at.z};
      if (seconds >= keepers.nextMend) {
        home = standPanel(home, fallen[0].piece); keepers.nextMend = seconds + K.mend.seconds;
        events.push(cue(HOME_CUES.fenceUp));
      }
    }
  }
  // Lug rides out in the last wave, 12 s after its horn, and rams the buggy-class rider nearest the heart once.
  if (hasHomeFolk(home, 'lug') && ready && !keepers.lugDone) {
    const h = raid.holdout, last = !raid.waves || h && h.wave === h.waves.length - 1 && !h.breath;
    if (last) {
      keepers.lugAt ??= seconds + K.lug.after;
      if (seconds >= keepers.lugAt) {
        const heart = h?.place?.heart ?? groundCentre(home);
        const target = riders.filter(row => row.health > 0 && !row.fled && carBody(row)).sort(nearest(heart))[0];
        if (target) {
          riders = riders.map(row => row === target ? knockDown(row, seconds) : row);
          keepers.lugDone = true;
          events.push(cue(HOME_CUES.raidRam), {type: 'homeKeeperRam', id: 'lug', at: {x: target.position.x, z: target.position.z}});
        }
      }
    }
  }
  return {home, raid: {...raid, riders, keepers}, events};
}

// What a keeper's figure does: where it stands, whether it sits winded, and Dace at the panel he is standing up.
export function keeperFigures(home, raid, view) {
  const keepers = raid?.keepers, figures = {}, ready = !!view.homeWarned || (raid?.seconds ?? 0) >= K.toPostSeconds;
  if (!raid || raid.test || raid.collectionTarget) return figures;
  for (const post of keeperPosts(home)) if (post.at) figures[post.id] = {at: {x: post.at.x, z: post.at.z}, sit: !!keepers?.winded[post.id], set: ready};
  if (keepers?.mending && hasHomeFolk(home, 'dace')) figures.dace = {at: keepers.mending, sit: false, set: true};
  return figures;
}

// The raid's riders that are blind now, for the movers: where each is heading and until when.
export const blindOf = (raid, id, seconds) => {
  const blind = raid.keepers?.blind?.[id];
  return blind && seconds < blind.until ? blind : null;
};

// ---- What the rule saw, for the line after a raid ---------------------------------------------------------------------

const downKey = piece => `${piece.axis}/${piece.i}/${piece.j}`;
// Fed with the home before and after one step and that step's events: panels that fell (and their level), the sides the
// riders came from, who was winded and whether the cannon stood dry.
export function noteSaw(raid, before, after, events) {
  const saw = {fell: [], came: [], winded: [], cannonDry: false, ...(raid.saw ?? {})};
  saw.fell = [...saw.fell]; saw.came = [...saw.came]; saw.winded = [...saw.winded];
  const was = new Map(before.pieces.filter(piece => piece.kind === 'panel').map(piece => [downKey(piece), piece]));
  for (const piece of after.pieces) if (piece.kind === 'panel' && piece.down && was.get(downKey(piece)) && !was.get(downKey(piece)).down)
    saw.fell.push({side: sideOf(after, pieceInLand(piece)), level: was.get(downKey(piece)).level ?? 1});
  const came = side => { if (side && !saw.came.includes(side)) saw.came.push(side); };
  if (!raid.saw) came(['north', 'east', 'south', 'west'][raid.side]);
  for (const event of events) {
    if (event.type === 'holdoutHorn') for (const side of event.approaches ?? [event.approach]) came(side);
    if (event.type === 'homeKeeperWinded') saw.winded.push({id: event.id, side: sideOf(after, keeperPosts(after).find(post => post.id === event.id)?.at ?? groundCentre(after))});
  }
  saw.cannonDry = saw.cannonDry || !!raid.keepers?.dry;
  return {...raid, saw};
}

// One line after a raid, from the cause the rule saw first: a tin panel that fell, a keeper winded, a dry tank, a post
// with no piece to hold, a side no tower reached, and else a raid that went well (or, if it was lost, one that needed more timber). `id` is the keeper whose post it is about.
export function afterRaidLine(home, raid) {
  const saw = raid.saw ?? {}, posts = keeperPosts(home);
  const tin = (saw.fell ?? []).find(row => row.level !== 2);
  if (tin) return {id: 'finch', text: WORDS.after.fell.replace('{side}', tin.side)};
  if (saw.winded?.length) return {id: saw.winded[0].id, text: WORDS.after.winded};
  if (saw.cannonDry || posts.some(post => post.empty === 'tank')) return {id: 'mr-penny', text: WORDS.after.noTank};
  if (posts.some(post => post.empty === 'secondTower')) return {id: 'wren', text: WORDS.after.secondTower};
  const towers = posts.filter(post => post.kind === 'tower' && post.at);
  const entryOf = side => side === ['north', 'east', 'south', 'west'][raid.side] ? raid.entry :
    raid.holdout?.place?.approaches?.find(row => row.id === side)?.entry ?? null;
  for (const side of saw.came ?? []) {
    const entry = entryOf(side);
    if (entry && !towers.some(post => gap(post.at, entry) <= (post.tower.level === 2 ? HOME_BRACING.crossbowReach : HOME_CROSSBOW.reach)))
      return {id: 'finch', text: WORDS.after.noTower.replace('{side}', side)};
  }
  return raid.outcome === 'lost' ? {id: 'finch', text: WORDS.after.lost} : {id: 'finch', text: WORDS.after.well};
}

// ---- The carry -----------------------------------------------------------------------------------------------------

// Where the player is at second `t` of the carry: round the coop on a ring, lifted, then dropped in the pond if he has
// dug one, else set down at the coop's door. `lift` is how high he is held.
export function carryAt(home, t) {
  const coop = home.builds.find(row => row.kind === 'coop' && row.stage === 4);
  const centre = coop ? buildInLand(coop) : groundCentre(home), seconds = K.carry.seconds, round = seconds * .85;
  const end = home.pond ? groundPoint(home.pond.i + 1, home.pond.j + 1) : coop ? buildingDoor(coop) : centre;
  if (t < round) {
    const angle = t / round * Math.PI * 2;
    return {x: centre.x + Math.sin(angle) * K.carry.ring, z: centre.z + Math.cos(angle) * K.carry.ring, lift: K.carry.lift, dropped: false};
  }
  const k = Math.min(1, (t - round) / (seconds - round)), start = {x: centre.x, z: centre.z + K.carry.ring};
  return {x: start.x + (end.x - start.x) * k, z: start.z + (end.z - start.z) * k, lift: K.carry.lift * (1 - k), dropped: k >= 1};
}
export const carryOver = t => t >= K.carry.seconds;
