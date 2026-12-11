// HOME-GROUND-14: save data only. No controller or drawing imports on the cold load path.
export const COLLECTION_CUES = Object.freeze({notice: 'home.vane.notice', truck: 'home.collection.truck',
  form: 'home.collection.form', tow: 'home.collection.tow', crash: 'home.collection.crash'});
export const COLLECTION = Object.freeze({noon: 540, hookSeconds: 90, towSeconds: 45, price: 60,
  ramKmh: 25, rollKmh: 55, clerkMps: 1.1, retrySeconds: 8});
export const COLLECTION_WORDS = Object.freeze({
  notice: 'This is a notice of collection for tomorrow at noon. Do please have it ready. V.',
  mule: 'Repossession of rolling stock, property of Vane Water.',
  filter: 'Unlicensed water works, to be sealed.',
  crisp: "I'm terribly sorry, but it is all in the form. Sorry.",
  pay: 'I am told that it is a very reasonable figure.',
  clerk: 'We have a form for this. We would rather not fill in another.',
  garlic: 'Is that garlic? It is very strong. Sorry.',
  wet: 'Now the carbon copy is wet. I shall need another form.',
  pell: "This order is dated next Tuesday. It is not valid until then, and by then I will have found three more things wrong with it.",
  auntie: 'It is dated next Tuesday, so they have come early. Take it back. They can practise waiting.',
  stopped: 'You do make it difficult. V.',
  paid: 'Thank you for being sensible. V.',
  taken: 'We have collected what was ours. V.',
  voided: "That was a clerical error, and it won't happen twice. V.",
});
export const collectionMissing = (home, target) => home?.collection?.target === target && home.collection.where !== 'home';
export function readableCollection(home) {
  const c = home.collection;
  if (c === null) return true;
  const sitting = n => Number.isSafeInteger(n) && n >= 0 && n <= home.raids.sittings;
  return !!c && Object.keys(c).length === 11 && ['mule', 'filter'].includes(c.target) && sitting(c.notice) &&
    Number.isSafeInteger(c.sitting) && c.sitting >= c.notice + 1 && c.sitting >= 4 &&
    Number.isSafeInteger(c.forms) && c.forms >= 0 && c.forms <= 3 &&
    [null, 'stopped', 'paid', 'taken', 'voided'].includes(c.ending) && ['home', 'truck', 'depot', 'returning'].includes(c.where) &&
    ['none', 'carried', 'read'].includes(c.order) && Number.isSafeInteger(c.holdUntil) && c.holdUntil >= 0 &&
    Number.isFinite(c.seconds) && c.seconds >= 0 && c.seconds <= COLLECTION.hookSeconds + COLLECTION.towSeconds &&
    typeof c.arrived === 'boolean' && (!c.arrived || c.sitting <= home.raids.sittings) &&
    (c.ending !== 'stopped' || c.forms === 3) && (c.ending !== 'voided' || c.order === 'read' && c.holdUntil >= c.sitting + 3) &&
    (c.recovery === null || c.recovery && Object.keys(c.recovery).length === 2 &&
      Number.isFinite(c.recovery.metres) && c.recovery.metres >= 0 && typeof c.recovery.railDone === 'boolean') &&
    ((c.where === 'returning') === (c.recovery !== null)) &&
    (!['depot', 'returning'].includes(c.where) || c.ending === 'taken') && (c.where !== 'truck' || c.ending === null && c.arrived) &&
    (c.ending !== 'taken' || c.arrived) && (c.ending === null || c.where !== 'truck');
}
