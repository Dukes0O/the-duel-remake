// DEEP-EXPLORER: Ana's checklist reads the save, never pays or changes it.
import {normalizeDeep} from './deep-discovery.js';
import {DEEP_LOG_PAGES} from './deep-log.js';
import {SIRENA_FINDS} from './deep-sirena.js';
import {helpBindingName} from '../controls-help.js';
// FINISH-DEEP (Claude, 3 November 2026): each lifted piece with its name and where it lies
// (THE_DEEP 6.2), so the list can say where the parts still down there are.
export const SIRENA_PARTS = Object.freeze({
  'sirena-steering-wheel': {name: 'Steering wheel', at: 'in the Kelp Forest'},
  'sirena-wheel': {name: 'Front wheel', at: 'in the Kelp Forest'},
  'sirena-bonnet': {name: 'Bonnet', at: 'at the forest’s edge'},
  'sirena-door': {name: 'Door', at: 'on the Drop-off lip'},
  'sirena-car': {name: 'The Sirena', at: 'below the Drop-off lip'},
  'falcone-vasca': {name: 'The duck', at: 'in the Ramp Shallows'},
});
const words = list => list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;
// Deep actions share the car table. Surface always has a button on the chart.
export function deepControlPrompts(options) {
  const name = action => helpBindingName('car', [action], options);
  const press = action => helpBindingName('car', [action], {...options, form: 'sentence', gesture: 'press'});
  return {sonar: name('deep-ping'), surface: name('deep-surface'),
    ping: press('deep-ping'), lift: press('interact')};
}

const capitalized = text => text[0].toUpperCase() + text.slice(1);

// Keep the recorded transcript and timing. Only the control phrase in the
// on-screen caption follows the active set.
export function deepPhoneCaption(line, {ping, lift}) {
  switch (line.id) {
    case 'deep.ana.sonar':
      return line.text.replace(/^Press R to ping/, ping ? capitalized(ping) + ' to ping' : 'Use the sonar to ping');
    case 'deep.ana.squeak':
      return line.text.replace(/Press R and tell me/, (ping ? capitalized(ping) : 'Ping the sonar') + ' and tell me');
    case 'deep.ana.bag':
    case 'deep.ana.duck':
      return line.text.replace(/beside it and press F/, lift ? 'beside it and ' + lift : 'beside it to fit a lift bag');
    default:
      return line.text;
  }
}

export function deepObjectives(save, percent = 0, restored = false, {duck = false, controls = deepControlPrompts()} = {}) {
  const deep = normalizeDeep(save), raised = deep.raised || [], page = DEEP_LOG_PAGES[0];
  const count = (ids, list) => ids.filter(id => (list || []).includes(id)).length;
  const parts = count(SIRENA_FINDS.filter(id => id !== 'sirena-car'), raised);
  const life = count(page.creatures, deep.logged), pearls = count(page.pearls, deep.pearls);
  // The parts still down there, grouped by place: "steering wheel and front wheel in the Kelp Forest".
  const places = new Map();
  for (const id of Object.keys(SIRENA_PARTS)) if (id !== 'sirena-car' && id !== 'falcone-vasca' && !raised.includes(id))
    places.set(SIRENA_PARTS[id].at, [...(places.get(SIRENA_PARTS[id].at) || []), SIRENA_PARTS[id].name.toLowerCase()]);
  const left = [...places].map(([at, names]) => `${words(names)} ${at}`).join('; ');
  const ping = controls.ping ? capitalized(controls.ping) : '';
  const lift = controls.lift ? 'stop beside a part, ' + controls.lift : 'stop beside a part to fit a lift bag';
  const row = (id, text, done, hint, tick) => ({id, text, done, hint, tick});
  const rows = [
    row('badge', 'Find the Falcone badge', raised.includes('sirena-badge'),
      'Stop beside the glint near the ramp. The badge unlocks sonar.', 'Badge found'),
    row('parts', `Raise the Sirena’s parts: ${parts} of 5`, parts === 5,
      raised.includes('sirena-badge')
        ? `Still down there: ${left}. ${ping ? ping + ' to ping, ' + lift : capitalized(lift)}.`
        : 'Find the badge first: it gives you the sonar.', 'Five parts raised'),
    row('sirena', 'Raise the Sirena herself', raised.includes('sirena-car'),
      parts < 5 ? 'Raise all five parts first.' : 'Ping near the Drop-off. The Sirena needs four lift bags.', 'Sirena raised'),
    ...(duck ? [row('duck', 'Find out why the sonar squeaks', raised.includes('falcone-vasca'),
      `It's close to the ramp, in the Ramp Shallows. ${ping ? ping + ' and follow the squeak.' : 'Follow the squeak.'}`, 'It was a bath')] : []),
    row('life', `Log the sea life: ${life} of 7`, life === 7,
      'Drive slowly and close to each creature for one second.', 'Sea-life log complete'),
    row('pearls', `Find the pearls: ${pearls} of 3`, pearls === 3,
      'Look for glints near the reef rocks. Drive close and slowly.', 'All pearls found: Pearl White is in the garage'),
    row('chart', `Chart the Kelp Coast: ${percent}%`, percent === 100,
      'Explore the dark areas. Your chart reaches 25 m around your path.', 'Kelp Coast charted'),
    row('cup', 'Race the Coast Cup', deep.coastCup === true,
      restored ? 'Finish a Pacific Canyon race in the Sirena.'
        : raised.includes('sirena-car') ? `${controls.surface ? 'Surface with ' + controls.surface : 'Choose Surface'}, then restore her at the Lab.` : 'Raise the Sirena, then restore her at the Lab.',
      'Coast Cup finished'),
  ];
  return rows;
}
// FINISH-DEEP: the one thing to do next, shown even with the map folded away. The story
// comes first (badge, parts, the Sirena, the Coast Cup), then the log, the pearls and the chart.
export function deepNextStep(rows) {
  const order = ['badge', 'parts', 'sirena', 'duck', 'cup', 'life', 'pearls', 'chart'];
  const next = order.map(id => rows.find(row => row.id === id)).find(row => row && !row.done);
  return next ? {text: next.text, hint: next.hint}
    : {text: 'Ana’s list is done', hint: 'Drive where you like. The turtles are not going anywhere.'};
}
