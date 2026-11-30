// HOME-GROUND-13B. Save defaults have no simulation or renderer imports.
export const MULE_WORK_SECONDS = Object.freeze({lookout: 3600, boiler: 172800, wagons: 172800});
export const MILK_SECONDS = 2400;
export const MILK_PAY = 12;
export const MILK_AUTO_PAY = 8;
export const newMuleTwo = () => ({lookout: 0, lookoutTimber: false, charge: {load: 'stack', ordered: null, ready: false},
  boiler: {load: 'stack', work: 0, towed: false}, wagons: {load: 'boneyard', work: 0},
  jobs: [], men: false, gate: false, owned: null, kiosks: 0, letter: false,
  milk: {manual: 0, runs: 0, running: false, driver: null, seconds: 0, scrap: 0}});

export function readableMuleTwo(home) {
  const m = home.mule, count = n => Number.isSafeInteger(n) && n >= 0;
  const clock = (n, max) => Number.isFinite(n) && n >= 0 && n <= max;
  const sitting = n => count(n) && n <= home.raids.sittings;
  if (!m || Object.keys(m).length !== 28 || !clock(m.lookout, 3600) || typeof m.lookoutTimber !== 'boolean' ||
      !m.charge || Object.keys(m.charge).length !== 3 || !['stack', 'bed', 'forge', 'used'].includes(m.charge.load) ||
      !(m.charge.ordered === null || sitting(m.charge.ordered)) || typeof m.charge.ready !== 'boolean' ||
      !m.boiler || Object.keys(m.boiler).length !== 3 || !['stack', 'longhaul', 'site', 'used'].includes(m.boiler.load) ||
      !clock(m.boiler.work, 172800) || typeof m.boiler.towed !== 'boolean' ||
      !m.wagons || Object.keys(m.wagons).length !== 2 || !['boneyard', 'bed', 'site', 'used'].includes(m.wagons.load) ||
      !clock(m.wagons.work, 172800) || !Array.isArray(m.jobs) || m.jobs.length > 4 ||
      !m.jobs.every((n, i) => n === i + 3) || !['men', 'gate', 'letter'].every(k => typeof m[k] === 'boolean') ||
      !(m.owned === null || sitting(m.owned)) || !count(m.kiosks) || m.kiosks > 3) return false;
  const r = m.milk;
  if (!r || Object.keys(r).length !== 6 || !['manual', 'runs', 'scrap'].every(k => count(r[k])) ||
      !clock(r.seconds, MILK_SECONDS - Number.EPSILON) || r.seconds >= MILK_SECONDS || typeof r.running !== 'boolean' ||
      !(r.driver === null || r.driver === 'jax' || home.folk.some(p => p.id === r.driver && p.arrived)) ||
      r.runs < r.manual || r.scrap !== r.manual * MILK_PAY + (r.runs - r.manual) * MILK_AUTO_PAY) return false;
  return !(m.lookout > 0 && (!m.freed || !m.lookoutTimber) || m.lookoutTimber && !m.freed ||
    m.jobs.length && m.lookout !== 3600 || m.charge.ordered !== null && (m.jobs.length < 1 || !['forge', 'used'].includes(m.charge.load)) ||
    m.charge.ready && m.charge.ordered === null || m.charge.load === 'used' && m.jobs.length < 2 ||
    m.jobs.length >= 2 && (!m.charge.ready || m.charge.load !== 'used') || m.boiler.towed && m.jobs.length < 2 ||
    m.boiler.work > 0 && (!m.boiler.towed || !['site', 'used'].includes(m.boiler.load)) ||
    m.boiler.load === 'used' && m.boiler.work !== 172800 || m.wagons.work > 0 && !['site', 'used'].includes(m.wagons.load) ||
    m.wagons.load === 'used' && m.wagons.work !== 172800 || m.jobs.length >= 3 && m.boiler.work < 120960 ||
    m.men && !home.deeds?.west.word || m.gate && m.jobs.length < 3 ||
    (m.owned !== null) !== (m.jobs.length === 4) || m.owned !== null && (!m.gate || m.boiler.work !== 172800 || m.wagons.work !== 172800) ||
    (m.kiosks > 0 || m.letter || r.runs > 0) && m.owned === null || m.letter && m.kiosks !== 3 ||
    r.running && (r.manual < 2 || r.driver === null) || r.driver !== null && r.manual < 2);
}
