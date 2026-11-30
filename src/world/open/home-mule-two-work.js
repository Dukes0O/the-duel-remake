import {collectionMissing} from './content/home-collection.js';
import {MULE_WORK_SECONDS, MILK_SECONDS, MILK_PAY, MILK_AUTO_PAY} from './content/home-mule-two.js';

export function advanceMulePoints(home, seconds) {
  const done = Math.min(3600, home.crew.done + seconds), finished = done >= 3600;
  return {home: {...home, mule: {...home.mule, ...(finished ? {points: true, load: 'used'} : {})},
    crew: finished ? {job: null, began: null, done: 0} : {...home.crew, done}},
    finished: finished ? {kind: 'mule-points'} : null};
}

export function startMuleWork(home, key, moment) {
  const m = home.mule;
  if (!m?.freed || home.crew.job || !Number.isFinite(moment) || moment < 0 || !Object.hasOwn(MULE_WORK_SECONDS, key)) return home;
  if (key === 'lookout' ? !m.lookoutTimber || m.lookout === 3600 :
    !m.boiler.towed || m[key].load !== 'site' || m[key].work === MULE_WORK_SECONDS[key]) return home;
  const done = key === 'lookout' ? m.lookout : m[key].work;
  return {...home, crew: {job: {kind: 'mule-' + key, i: 0, j: 0}, began: moment, done}};
}

export function advanceMuleWork(home, seconds) {
  const key = home.crew.job.kind.slice(5), m = home.mule, limit = MULE_WORK_SECONDS[key];
  // Odessa stops at seventy percent until the Halt is held. Extra time never skips the defence.
  const cap = key === 'boiler' && !m.jobs.includes(5) ? Math.round(limit * .7) : limit;
  const done = Math.min(cap, home.crew.done + Math.max(0, seconds)), finished = done === limit;
  const fields = key === 'lookout' ? {lookout: done} : {[key]: {...m[key], work: done, ...(finished ? {load: 'used'} : {})}};
  return {home: {...home, mule: {...m, ...fields}, crew: finished ? {job: null, began: null, done: 0} : {...home.crew, done}},
    finished: finished ? {kind: 'mule-' + key} : null};
}

export function openMuleTwoSitting(home) {
  const m = home.mule;
  if (!m?.charge) return home;
  let next = {...m};
  if (m.charge.ordered !== null && home.raids.sittings > m.charge.ordered) next.charge = {...m.charge, ready: true};
  if (m.owned !== null) {
    next.kiosks = Math.min(3, home.raids.sittings - m.owned);
    next.letter = next.kiosks === 3;
  }
  return {...home, mule: next};
}

export function setMilkRunning(home, driver = 'jax') {
  const m = home.mule;
  if (m?.owned === null || !m || m.milk.manual < 2 || driver !== 'jax' && !home.folk.some(p => p.id === driver && p.arrived)) return home;
  return {...home, mule: {...m, milk: {...m.milk, running: m.milk.driver !== driver || !m.milk.running, driver}}};
}

export function advanceMilkRun(home, seconds) {
  const m = home.mule;
  if (collectionMissing(home, 'mule') || !m?.milk.running || !Number.isFinite(seconds) || seconds <= 0) return home;
  const elapsed = m.milk.seconds + seconds, runs = Math.floor(elapsed / MILK_SECONDS), pay = runs * MILK_AUTO_PAY;
  return {...home, scrap: home.scrap + pay, mule: {...m, milk: {...m.milk,
    seconds: elapsed - runs * MILK_SECONDS, runs: m.milk.runs + runs, scrap: m.milk.scrap + pay}}};
}

export function finishMilkRun(home) {
  if (collectionMissing(home, 'mule')) return home;
  const m = home.mule;
  return {...home, scrap: home.scrap + MILK_PAY, mule: {...m, milk: {...m.milk,
    manual: m.milk.manual + 1, runs: m.milk.runs + 1, scrap: m.milk.scrap + MILK_PAY}}};
}
