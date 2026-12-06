// Tin Town keeps household deliveries with the open career.
export const AMENDS_KG = 2_000;
export const EXILE_REFUSAL = "Tin Town's gate is shut to you. Make amends to open it.";

const residentId = id => typeof id === 'string' && id.length <= 120 && /^[a-z0-9]+(?:[-/][a-z0-9]+)*$/.test(id);

export function readableTinTownExile(exile) {
  if (exile?.version !== 1 || typeof exile.gateClosed !== 'boolean' ||
      !Array.isArray(exile.amends) || exile.amends.length === 0) return false;
  const people = new Set();
  let outstanding = false;
  for (const row of exile.amends) {
    if (!residentId(row?.personId) || people.has(row.personId) || !Number.isSafeInteger(row.deliveredKg) ||
        row.deliveredKg < 0 || row.deliveredKg > AMENDS_KG || (outstanding && row.deliveredKg !== 0)) return false;
    people.add(row.personId);
    outstanding ||= row.deliveredKg < AMENDS_KG;
  }
  return exile.gateClosed === outstanding;
}

export const tinTownGateShut = (open, flags) =>
  flags?.enabled('people-harm') === true && open?.tinTownExile?.gateClosed === true;

export const EXILE_HEARTH_SAVE = 'tin-town-hearth-amends';
export const returningAfterAmends = (saved, open, flags) =>
  tinTownGateShut(saved, flags) && open?.tinTownExile?.gateClosed === false;

const household = personId => ({personId, deliveredKg: 0});

export function recordTinTownKilling(exile, harm, personId) {
  if (harm.killings < 2) return exile;
  const rows = [...(exile?.amends ?? [])];
  if (harm.killings === 2 && !exile) {
    const first = Object.keys(harm.people).find(id => id !== personId && harm.people[id].health === 0);
    if (first) rows.push(household(first));
  }
  rows.push(household(personId));
  return {version: 1, gateClosed: true, amends: rows};
}

export function currentAmends(exile) {
  if (!exile?.gateClosed) return null;
  const index = exile.amends.findIndex(house => house.deliveredKg < AMENDS_KG);
  return index < 0 ? null : {...exile.amends[index], index, material: index % 2 ? 'timber' : 'steel'};
}

export function deliverAmends(exile, personId, deliveredKg) {
  const current = currentAmends(exile);
  if (!current || current.personId !== personId || !Number.isSafeInteger(deliveredKg) || deliveredKg <= 0)
    return exile;
  const amends = [...exile.amends];
  amends[current.index] = {personId, deliveredKg: Math.min(AMENDS_KG, current.deliveredKg + deliveredKg)};
  return {...exile, amends, gateClosed: amends.some(row => row.deliveredKg < AMENDS_KG)};
}

export function amendsProgress(exile) {
  return exile?.gateClosed ? {delivered: exile.amends.filter(row => row.deliveredKg === AMENDS_KG).length,
    owed: exile.amends.length} : null;
}
