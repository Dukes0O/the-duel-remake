import {TOWN_ASK_WORDS} from './content/wall-town-asks.js';

const ASK_IDS = ['dunk', 'spanner', 'bonnet-bill', 'tappet', 'lug', 'magpie', 'nan-sprocket', 'ma-clutch'];
const OUTCOMES = ['offered', 'accepted', 'done', 'water-company', 'confessed', 'unknown', 'customers', 'trouble', 'silence'];
export const newTownAsks = () => ({
  progress: {}, refused: {}, said: [], questions: [], songs: 0, magpieSales: 0,
  dunkFizz: false, dunkPlace: 'chair', dunkDuty: null, bonnet: 'desk',
  magpieDue: null, magpieAlly: false, raidDiverted: false, bonnetDue: null, nanMessage: 'none',
});

const count = value => Number.isSafeInteger(value) && value >= 0;
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const entries = (value, check) => object(value) && Object.entries(value).every(([id, state]) => ASK_IDS.includes(id) && check(state));
const lines = value => Array.isArray(value) && new Set(value).size === value.length &&
  value.every(id => Object.hasOwn(TOWN_ASK_WORDS, id) || id === 'finch-lug');

export function readableTownAsks(value) {
  return object(value) && entries(value.progress, state => OUTCOMES.includes(state)) && entries(value.refused, count) &&
    lines(value.said) && lines(value.questions) && count(value.songs) && count(value.magpieSales) &&
    typeof value.dunkFizz === 'boolean' && ['chair', 'broom'].includes(value.dunkPlace) &&
    (value.dunkDuty === null || object(value.dunkDuty) && ['night', 'until', 'rockets'].every(key => count(value.dunkDuty[key]))) &&
    ['desk', 'carried', 'band'].includes(value.bonnet) && (value.magpieDue === null || count(value.magpieDue)) &&
    typeof value.magpieAlly === 'boolean' && typeof value.raidDiverted === 'boolean' &&
    (value.bonnetDue === null || count(value.bonnetDue)) && ['none', 'outbound', 'return', 'delivered'].includes(value.nanMessage);
}
