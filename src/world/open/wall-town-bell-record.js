export const PEN_PEOPLE = ['growers', 'tinker'];
export const PEN_ENDINGS = ['ransom', 'tunnel', 'silence', 'fireworks'];

export const newTownBell = () => ({
  night: null, drawingDress: null, knownDoor: null, held: [],
  prisoner: null, freed: [], debtPaid: false, questions: [], ending: null,
  vehicle: null, countedMissing: false, fireworksBought: 0, pen: null,
});

const id = value => typeof value === 'string' && /^[a-z0-9/-]+$/.test(value);
const list = (value, valid) => Array.isArray(value) && value.every(valid);
const distinct = (value, valid) => list(value, valid) && new Set(value).size === value.length;
const PEN_STAGES = ['opening', 'menu', 'ask/ransom', 'ask/fence', 'ask/tunnel', 'list', 'buying',
  'exit/ransom', 'exit/tunnel', 'exit/fireworks', 'creep/wait', 'creep'];
function readablePen(bell) {
  const pen = bell.pen;
  if (pen === null) return true;
  if (!pen || typeof pen !== 'object' || Array.isArray(pen) ||
      Object.keys(pen).some(key => !['friends', 'pumpkin', 'ransomOnly', 'remaining', 'stage', 'chainTag', 'helper'].includes(key)) ||
      (Object.hasOwn(pen, 'chainTag') && typeof pen.chainTag !== 'boolean') ||
      (Object.hasOwn(pen, 'helper') && (!['creep/wait', 'creep'].includes(pen.stage) || !['finch', 'slack'].includes(pen.helper))) ||
      !PEN_STAGES.includes(pen.stage) || typeof pen.ransomOnly !== 'boolean' ||
      typeof pen.pumpkin !== 'boolean' || !Number.isFinite(pen.remaining) || pen.remaining < 0 || pen.remaining > 300 ||
      !distinct(pen.friends, value => id(value) && value !== 'slack')) return false;
  const ending = pen.stage.startsWith('creep') ? 'silence' : pen.stage.startsWith('exit/') ? pen.stage.slice(5) : null;
  return bell.ending === ending && (!pen.stage.startsWith('ask/') || bell.questions.at(-1) === pen.stage.slice(4)) &&
    (!pen.ransomOnly || ['opening', 'menu', 'exit/ransom'].includes(pen.stage) && bell.questions.length === 0) &&
    (pen.stage !== 'exit/tunnel' || bell.knownDoor !== null && bell.questions.includes('tunnel')) &&
    (pen.stage !== 'exit/fireworks' || bell.fireworksBought > 0);
}

export function readableTownBell(bell) {
  return bell && (bell.night === null || Number.isSafeInteger(bell.night) && bell.night >= 0) &&
    [null, 'own', 'tag', 'jacket', 'apron', 'armband'].includes(bell.drawingDress) &&
    (bell.knownDoor === null || id(bell.knownDoor)) && list(bell.held, id) &&
    [null, ...PEN_PEOPLE].includes(bell.prisoner) &&
    distinct(bell.freed, value => PEN_PEOPLE.includes(value)) &&
    typeof bell.debtPaid === 'boolean' && typeof bell.countedMissing === 'boolean' &&
    Number.isSafeInteger(bell.fireworksBought) && bell.fireworksBought >= 0 && bell.fireworksBought <= 40 &&
    distinct(bell.questions, value => ['ransom', 'fence', 'tunnel'].includes(value)) &&
    [null, ...PEN_ENDINGS].includes(bell.ending) && [null, 'bike', 'buggy'].includes(bell.vehicle) && readablePen(bell);
}
