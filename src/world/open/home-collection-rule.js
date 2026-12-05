import {controlKey} from '../../control-text.js';
import {collectionRecoveryTarget, stepCollectionRecovery} from './home-collection-recovery.js';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';
import {COLLECTION as R, COLLECTION_CUES as C, COLLECTION_WORDS as W} from './content/home-collection.js';
import {MULE_HALT} from './content/home-mule.js';
import {FILTER_PLACES} from './content/home-filter.js';
import {makeRng} from '../../rng.js';
import {buildingDoor, groundCentre, homeSolids, outsideGarlic, powerStrength} from './home-rule.js';
import {startHomeRaid, stepHomeRaid, ditchRoute, fireHomeTower} from './home-raid-rule.js';
import {sweepObstacle} from '../../collision.js';
import {waterStreamReach} from '../../arsenal/water-stream-rule.js';

const gap = (a, b) => a && b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity;
const cue = key => ({type: 'homeCue', cue: C[key]});
export {COLLECTION_DEPOT, recoverCollection} from './home-collection-recovery.js';
export function collectionPoint(home) {
  if (home.collection?.target === 'mule') return MULE_HALT.position;
  const filter = home.builds.find(b => b.kind === 'filter' && b.stage === 4);
  return filter ? buildingDoor(filter) : groundCentre(home);
}
export function collectionStations(home) {
  const p = collectionPoint(home);
  return {crisp: {x: p.x - 8, z: p.z + 5}, pay: {x: p.x - 5, z: p.z + 5},
    cannon: {x: p.x + 5, z: p.z + 4}, thrower: {x: p.x + 8, z: p.z + 4}};
}
export function openCollectionSitting(home, marks = []) {
  const sitting = home.raids.sittings, c = home.collection;
  if (c?.ending !== 'voided' && c) return home;
  const target = marks.includes('iron/mule-owned') || home.mule?.owned != null ? 'mule' :
    marks.includes('home/water-clean') || home.filter?.clean != null ? 'filter' : null;
  if (!target || home.deeds?.letter == null) return home;
  const due = c ? c.holdUntil : Math.max(4, home.deeds.letter + 2);
  if (sitting < due - 1) return home;
  return {...home, collection: {target, notice: sitting, sitting: Math.max(due, sitting + 1), forms: 0,
    ending: null, where: 'home', order: 'none', holdUntil: 0, seconds: 0, arrived: false, recovery: null}};
}
export function finishCollection(home, ending) {
  const c = home.collection;
  if (!c || c.ending) return home;
  return {...home, collection: {...c, ending, where: ending === 'taken' ? 'depot' : 'home',
    ...(ending === 'voided' ? {order: 'read', holdUntil: home.raids.sittings + 3} : {})}};
}
export function dropCollectionForm(home) {
  if (!home.collection || home.collection.ending) return home;
  home = {...home, collection: {...home.collection, forms: Math.min(3, home.collection.forms + 1)}};
  return home.collection.forms === 3 ? finishCollection(home, 'stopped') : home;
}
export function collectionMarks(home) {
  const c = home.collection;
  return c?.ending ? ['vane/collection-' + c.ending] : [];
}
export function collectionNews(home) {
  const c = home.collection;
  if (!c) return [];
  if (c.ending) return [W[c.ending], ...(['depot', 'returning'].includes(c.where) ? [
    `Your ${c.target === 'mule' ? 'tank wagons' : 'settling tank'} stand in Mrs Vane's depot beside the Dry Dam rail gate. Your map marks the load. Pay sixty scrap at its gate, or hook it yourself and bring it home under pursuit.`,
    c.target === 'mule' ? 'The Milk Run pays nothing until the wagons are home.' : 'Your water runs brown. Order pay is four fifths until the settling tank is home.'] :
    c.ending === 'taken' ? ['Your collected load is home again.'] : []),
    ...(c.ending === 'voided' ? [`They cannot return before sitting ${c.holdUntil}.`] : [])];
  return [W.notice, W[c.target], `The appointment is sitting ${c.sitting}. Mr Crisp waits there from dawn with the order.`,
    `Press ${controlKey('play', 'interact')} at Mr Crisp for the order. Mr Pell can read it at his desk. Auntie Solder can read it before noon.`,
    'His payment tray accepts sixty scrap. The cannon uses stored water. The thrower uses an egg. Three dropped forms send them home.'];
}
export function collectionTarget(home, view) {
  const c = home?.collection;
  if (c?.ending === 'taken') return collectionRecoveryTarget(home, view);
  if (!view.homeGround || !c || view.homeTalking || view.fighter?.knockedDown || !view.onFoot || Math.abs(view.speedKmh ?? 0) >= 1.5) return null;
  const p = view.fighter?.position;
  if (c.ending === 'taken') return collectionRecoveryTarget(home, view);
  if (c.ending || home.raids.sittings < c.sitting) return null;
  const s = collectionStations(home);
  if (c.order === 'carried') {
    const pell = view.people?.find(r => r.id === 'mr-pell');
    const auntie = view.people?.find(r => r.id === 'auntie-solder');
    if (home.mule?.pell === 'home' && gap(p, pell?.position) <= 3) return 'pell';
    if ((view.homeDaySeconds ?? 0) < R.noon && gap(p, auntie?.position ?? FILTER_PLACES.auntie) <= 3) return 'auntie';
  }
  if (gap(p, s.crisp) <= 2) return 'order';
  if (gap(p, s.pay) <= 1.4) return 'pay';
  if (c.arrived && gap(p, s.cannon) <= 1.5) return 'cannon';
  if (c.arrived && gap(p, s.thrower) <= 1.5) return 'thrower';
  return null;
}
export function startCollection(home, seed, difficulty) {
  const p = collectionPoint(home), s = collectionStations(home), c = home.collection;
  const rng = makeRng(seed ^ Math.imul(c.sitting, 0x706f6c69));
  const escort = home.vane?.torn !== null && home.vane?.torn !== undefined ||
    ['north', 'west', 'south'].some(side => home.deeds?.[side]?.holder === 'player');
  let raid = escort ? startHomeRaid(home, seed, false, difficulty) : null;
  if (raid) raid = {...raid, id: 'collection-escort/' + c.sitting, collectionTarget: p,
    entry: {x: p.x, z: p.z + 28}, normal: {x: 0, z: 1}, riders: raid.riders.slice(0, 2).map((r, n) =>
      ({...r, id: `collection-escort/${c.sitting}/${n}`, kind: 'bike', position: {x: p.x + (n ? 4 : -4), z: p.z + 30}}))};
  const clerks = [0, 1].map(n => ({id: `collection-clerk/${c.sitting}/${n}`, kind: 'clerk', health: 100,
    position: {x: p.x + (n ? 2 : -2), z: p.z + 23 + rng.range(0, 4)}, yaw: Math.PI, down: 0, blocked: 0, travel: 0}));
  return {id: 'collection/' + c.sitting, seconds: c.seconds, played: c.seconds, clerks, escort: raid, forms: Array.from({length: c.forms}, (_, n) => ({x: p.x + n, z: p.z + 3})),
    truck: {id: 'collection-truck/' + c.sitting, kind: 'truck', health: 100, position: {x: p.x, z: p.z + 30},
      yaw: Math.PI, travel: 0}, crisp: s.crisp, rammed: false, blinded: 0, shot: 0, comedy: null};
}
function moveTowards(from, to, metres) {
  const d = gap(from, to), t = d > 0 ? Math.min(1, metres / d) : 0;
  return {x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t};
}
function clerkStep(home, row, view, dt, point, solids) {
  if (row.down > 0) return {row: {...row, down: Math.max(0, row.down - dt),
    ...(row.down <= dt ? {id: row.id + '/up', launch: 0} : {})}, drop: false};
  const body = view.actors?.find(a => a.id === row.id), player = view.onFoot && !view.fighter?.knockedDown && view.fighter?.position;
  const strength = powerStrength(view.homePowers?.stinkGarlic);
  const garlic = player && strength > 0 && gap(row.position, player) <= 5 * strength + R.clerkMps * dt;
  const desired = moveTowards(row.position, point, R.clerkMps * dt);
  const aimed = outsideGarlic(row.position, desired, garlic ? player : null, strength, R.clerkMps, dt);
  const hit = solids.some(s => sweepObstacle(row.position, aimed, s, Math.atan2(aimed.x - row.position.x, aimed.z - row.position.z),
    {halfWidth: .3, halfLength: .3}));
  const blocked = hit || garlic ? row.blocked + dt : 0;
  const hurt = body && (body.health < row.health || body.knockedDown);
  if (hurt || blocked >= R.retrySeconds) return {drop: true, garlic, row: {...row, id: row.id + '/back', down: 3,
    blocked: 0, position: moveTowards(row.position, {x: point.x, z: point.z + 32}, 4), launch: hurt ? 6 : 0}};
  return {drop: false, row: {...row, blocked, position: hit ? row.position : aimed,
    yaw: Math.atan2(point.x - row.position.x, point.z - row.position.z), travel: row.travel + (hit ? 0 : gap(row.position, aimed))}};
}
export function ramCollection(home, state, speedKmh) {
  if (!state || state.rammed || home.collection?.ending || home.collection?.where !== 'truck' || speedKmh < R.ramKmh)
    return {home, state, hit: false};
  const roll = speedKmh >= R.rollKmh;
  let next = home;
  while (!next.collection.ending) next = dropCollectionForm(next);
  return {home: next, hit: true, state: {...state, rammed: true,
    forms: [...state.forms, ...Array.from({length: 3 - home.collection.forms}, () => ({...state.truck.position, flying: true}))],
    comedy: {kind: roll ? 'roll' : 'spin', seconds: 0}, clerks: state.clerks.map((r, n) => ({...r, down: 3, launch: roll ? 15 : 6, flightFrom: r.position,
      position: {x: r.position.x + (n ? 1 : -1) * (roll ? 20 : 6), z: r.position.z + 8}}))}};
}

// Simulation owns every pose and result. Drawing reads the output and cannot collect or recover anything.
export function stepCollection(home, previous, view, dt, {tap = false, seed = 1, daySeconds = 0} = {}) {
  let state = previous, events = [], lines = [], prompt = '', used = false;
  const target = collectionTarget(home, {...view, homeDaySeconds: daySeconds});
  const c = home.collection;
  if (view.homeGround && c?.ending === 'taken') return stepCollectionRecovery(home, state, view, dt, {tap, seed});
  if (!view.homeGround || !c) return {home, state, events, lines, prompt, used};
  const speak = (speaker, words) => lines.push({speaker, words});
  if (target) {
    prompt = ({pell: `Press ${controlKey('play', 'interact')} to ask Mr Pell to read the collection order.`,
      auntie: `Press ${controlKey('play', 'interact')} to ask Auntie Solder to read the collection order before noon.`,
      order: `Press ${controlKey('play', 'interact')} to take the collection order from Mr Crisp.`, pay: `Press ${controlKey('play', 'interact')} at the tray to pay sixty scrap. You have ${home.scrap} scrap.`,
      cannon: `Press ${controlKey('play', 'interact')} to fire the water cannon at the approaching clerks.`, thrower: `Press ${controlKey('play', 'interact')} to throw an egg at the tow truck windscreen.`})[target];
    if (tap) {
      used = true;
      if (target === 'order') {
        home = {...home, collection: {...c, order: c.order === 'none' ? 'carried' : c.order}};
        events.push(cue('form')); speak('mr-crisp', W[c.target]); speak('mr-crisp', W.crisp);
        speak('mr-crisp', W.pay); speak('you', 'The collection order says next Tuesday. I could ask someone to read it.');
      }
      if (target === 'pell' || target === 'auntie') { home = finishCollection(home, 'voided'); speak(target === 'pell' ? 'mr-pell' : 'auntie-solder', W[target]); events.push(cue('form')); }
      if (target === 'pay') {
        if (home.scrap >= R.price) { home = finishCollection({...home, scrap: home.scrap - R.price}, 'paid'); speak('mr-crisp', 'Thank you. Terribly sorry about the tray.'); events.push(cue('form')); }
        else speak('mr-crisp', 'It needs sixty scrap. I am sorry about that too.');
      }
    }
  }
  if (!home.collection.ending && !view.homeTalking && home.raids.sittings >= c.sitting && daySeconds >= R.noon && !c.arrived) {
    home = {...home, collection: {...home.collection, arrived: true}};
    state = startCollection(home, seed, view.difficulty); events.push(cue('truck')); speak('mr-crisp', W.crisp); speak('collection-clerk', W.clerk);
  }
  if (!home.collection.ending && home.collection.arrived && !state) state = startCollection(home, seed, view.difficulty);
  if (state && !view.homeTalking) {
    dt = Math.max(0, dt);
    state = {...state, forms: [...state.forms], truck: {...state.truck}, clerks: state.clerks.map(r => ({...r})),
      shot: Math.max(0, state.shot - dt), blinded: Math.max(0, state.blinded - dt)};
    if (state.comedy) state.comedy = {...state.comedy, seconds: state.comedy.seconds + dt};
    if (home.collection.ending) {
      // A short, harmless departure remains visible. No player goods change here.
      state.departed = (state.departed ?? 0) + dt;
      state.clerks = state.clerks.map(r => ({...r, down: Math.max(0, r.down - dt), position: moveTowards(r.position,
        {x: collectionPoint(home).x, z: collectionPoint(home).z + 100}, R.clerkMps * dt)}));
      if (!c.ending) { events.push(cue('notice')); speak('you', W[home.collection.ending]); }
      return {home, state, events, lines, prompt, used};
    }
    const point = collectionPoint(home), stations = collectionStations(home);
    if (tap && state.shot === 0 && target === 'cannon') {
      const tank = home.builds.find(b => b.kind === 'tank' && b.stage === 4 && b.litres >= 20);
      if (tank) {
        home = {...home, builds: home.builds.map(b => b === tank ? {...b, litres: b.litres - 20} : b)};
        const victim = state.clerks.filter(r => r.down === 0).sort((a, b) => gap(stations.cannon, a.position) - gap(stations.cannon, b.position))[0];
        if (victim) {
          const start = {...stations.cannon, heading: Math.atan2(victim.position.x - stations.cannon.x, victim.position.z - stations.cannon.z)};
          state.jet = {...start, to: victim.position, seconds: .6};
          if (waterStreamReach(start, victim.position) !== null) {
            state.clerks = state.clerks.map(r => r === victim ? {...r, down: 3, launch: 3, id: r.id + '/wet'} : r);
            home = dropCollectionForm(home); state.forms.push({...victim.position}); events.push(cue('form')); speak('collection-clerk', W.wet);
          }
        }
        events.push({type: 'homeCue', cue: 'home.pond.fill'}); state.shot = 8;
      } else speak('collection-clerk', 'Your cannon needs twenty litres in a finished tank.');
    }
    if (tap && state.shot === 0 && target === 'thrower' && home.eggs > 0) {
      const dark = home.darkEggs === home.eggs;
      home = {...home, eggs: home.eggs - 1, darkEggs: home.darkEggs - (dark ? 1 : 0)};
      state.blinded = 12; state.shot = 8; state.egg = {from: stations.thrower, to: state.truck.position, seconds: 0};
      home = dropCollectionForm(home); state.forms.push({...state.truck.position}); events.push(cue('crash'));
      speak('collection-clerk', 'I cannot see through that. This will need another form.');
    }
    if (state.jet) state.jet = state.jet.seconds > dt ? {...state.jet, seconds: state.jet.seconds - dt} : null;
    if (state.egg) state.egg = {...state.egg, seconds: state.egg.seconds + dt};
    if (state.escort && !state.escort.outcome) {
      const escort = stepHomeRaid(home, state.escort, {...view, leaving: false}, dt, seed);
      home = escort.home; state.escort = escort.raid; events.push(...escort.events);
    }
    const towerFire = fireHomeTower(home, {riders: state.clerks, test: false}, view, state.played + dt, state.played);
    state.played += dt;
    events.push(...towerFire.events);
    state.clerks = state.clerks.map((row, n) => {
      if (row.down || towerFire.raid.riders[n].health === row.health) return row;
      home = dropCollectionForm(home); state.forms.push({...row.position}); events.push(cue('form'));
      return {...row, id: row.id + '/bolt', down: 3, launch: 6};
    });
    const solids = homeSolids(home, {gateOpen: view.gateOpen, heightAt: scablandsSurfaceHeightAt});
    for (let left = dt; left > 1e-8 && !home.collection.ending; left -= Math.min(left, .05)) {
      const slice = Math.min(left, .05);
      state.seconds = Math.min(home.collection.where === 'truck' ? R.hookSeconds + R.towSeconds : R.hookSeconds, state.seconds + slice);
      state.clerks = state.clerks.map(row => {
        const r = clerkStep(home, row, view, slice, point, solids);
        if (r.drop) { home = dropCollectionForm(home); state.forms.push({...row.position}); events.push(cue('form')); if (r.garlic) speak('mr-crisp', W.garlic); }
        return r.row;
      });
      const ready = state.clerks.some(r => r.down === 0 && gap(r.position, point) <= 1.5);
      if (home.collection.where === 'home' && ready && gap(state.truck.position, point) <= 7 && state.seconds >= R.hookSeconds && state.blinded === 0) {
        home = {...home, collection: {...home.collection, where: 'truck'}};
        state.comedy = {kind: c.target === 'mule' ? 'cab' : 'rear', seconds: 0}; events.push(cue('tow'));
      }
      const towing = home.collection.where === 'truck';
      if (towing) state.truck.position = moveTowards(state.truck.position, {x: point.x, z: point.z + 150}, slice * 2);
      else if (!state.blinded) {
        const destination = {x: point.x, z: point.z + 5};
        const path = ditchRoute(home, state.truck.position, destination);
        if (path.length) state.truck.position = moveTowards(state.truck.position, path[0], slice * 2);
      }
      if (towing && !state.rammed && !view.onFoot && gap(view.carPosition, state.truck.position) <= 4) {
        const ram = ramCollection(home, state, Math.abs(view.speedKmh ?? 0));
        if (ram.hit) { home = ram.home; state = ram.state; events.push(cue('crash')); }
      }
      if (!home.collection.ending && state.seconds >= R.hookSeconds + R.towSeconds) {
        home = finishCollection(home, towing ? 'taken' : 'stopped');
        if (!towing) home = {...home, collection: {...home.collection, forms: 3}};
      }
    }
    home = {...home, collection: {...home.collection, seconds: state.seconds}};
    const riders = [...(state.escort?.outcome ? [] : state.escort?.riders ?? []), ...state.clerks.map(r => ({...r, health: r.down > 0 ? 0 : 100})), state.truck];
    state.battle = {id: state.id + '/' + home.collection.forms, seconds: state.seconds, riders};
  }
  if (home.collection.ending && !c.ending) { events.push(cue('notice')); speak('you', W[home.collection.ending]); }
  return {home, state, events, lines, prompt, used};
}
