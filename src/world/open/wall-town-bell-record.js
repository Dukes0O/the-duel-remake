export const PEN_PEOPLE = ['growers', 'tinker'];
export const PEN_ENDINGS = ['ransom', 'tunnel', 'silence', 'fireworks'];

export const newTownBell = () => ({
  night: null, drawingDress: null, knownDoor: null, held: [],
  prisoner: null, freed: [], debtPaid: false, questions: [], ending: null,
  vehicle: null, countedMissing: false, fireworksBought: 0,
});

const id = value => typeof value === 'string' && /^[a-z0-9/-]+$/.test(value);
const list = (value, valid) => Array.isArray(value) && value.every(valid);
const distinct = (value, valid) => list(value, valid) && new Set(value).size === value.length;

export function readableTownBell(bell) {
  return bell && (bell.night === null || Number.isSafeInteger(bell.night) && bell.night >= 0) &&
    [null, 'own', 'tag', 'jacket', 'apron', 'armband'].includes(bell.drawingDress) &&
    (bell.knownDoor === null || id(bell.knownDoor)) && list(bell.held, id) &&
    [null, ...PEN_PEOPLE].includes(bell.prisoner) &&
    distinct(bell.freed, value => PEN_PEOPLE.includes(value)) &&
    typeof bell.debtPaid === 'boolean' && typeof bell.countedMissing === 'boolean' &&
    Number.isSafeInteger(bell.fireworksBought) && bell.fireworksBought >= 0 && bell.fireworksBought <= 40 &&
    distinct(bell.questions, value => ['ransom', 'fence', 'tunnel'].includes(value)) &&
    [null, ...PEN_ENDINGS].includes(bell.ending) && [null, 'bike', 'buggy'].includes(bell.vehicle);
}
