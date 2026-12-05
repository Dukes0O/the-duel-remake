import story from '../../../story/threads/content/whose-tools.js';
import {localSitePoint, sitePosition, siteSpot} from '../site-rule.js';

const ring = spot => ['bus-ring', spot];
const glass = spot => ['glasshouse', spot];
const offsets = {
  'bus-ring': {
    'rat-buggy': {x: 1.84574, z: -3.35328}, 'buggy-work': {x: 3.2, z: -3.1}, 'tyre-stack': {x: -7, z: 7},
    'outer-gap': {x: -1.4, z: 11.3}, 'road-gap': {x: 5, z: 8.6},
    'watch-lamp': {x: -2.8, z: 12.8, heading: Math.PI},
    'yard-light': {x: 7, z: 0, heading: -Math.PI / 2},
  },
  glasshouse: {'tools-gate': {x: -6.4, z: 8.1}},
};

export function whoseToolsPlace(place, world) {
  if (!Array.isArray(place)) return Object.hasOwn(offsets, place) ? sitePosition(place, world.open.landSeed) : null;
  const [site, spot] = place;
  if (!offsets[site]) return null;
  const offset = offsets[site][spot];
  return offset ? {...localSitePoint(site, world.open.landSeed, offset), heading: offset.heading} :
    siteSpot(site, world.open.landSeed, spot);
}

const atBench = {at: ring('workbench'), by: 'foot', speaker: 'gasket', within: 5};
const atGate = {at: glass('tools-gate'), by: 'foot', speaker: 'marigold', within: 5};
const keep = (mission, rule) => ({...mission, rule: {...mission.rule, ...rule}});
export const whoseTools = {
  story,
  place: whoseToolsPlace,
  sign: {...story.sign, at: ring('rat-buggy'), targetHeight: 1},
  scenes: {
    blocks: atBench,
    'hold-the-ring': {...atBench, within: 19},
    'at-the-glass': atGate, 'say-it': atGate, 'cold-answer': atGate, 'wary-answer': atGate,
    'ask-gasket': atBench, trade: atGate,
    'night-at-the-ring': {at: ring('gate'), by: 'foot', within: 18},
    'no-more-work': atBench,
  },
  reports: {'bus-ring': ring('workbench'), glasshouse: glass('tools-gate')},
  mission(mission) {
    if (mission.kind !== 'onfoot') return mission;
    return keep(mission, {
      footAction: true, destination: ring('buggy-work'), within: 2.5, success: 'unseen', spotted: 'seen', caught: 'seen',
      seenSeconds: .55, caughtLitSeconds: .55, exposeDestination: true,
      lamps: [{at: ring('watch-lamp'), turnsIn: 18, phase: 0.8}, {at: ring('yard-light'), turnsIn: 23, phase: 0.05}],
      range: 22, coneDegrees: 35,
    });
  },
  people(world, record, {player, onFoot}) {
    const point = player?.position ?? player;
    if (!record.end && record.beat === 'trade' && world.ledger.marks.includes(story.id + '/chose/bring-gasket')) {
      const gate = whoseToolsPlace(glass('tools-gate'), world);
      const close = point && Math.hypot(point.x - gate.x, point.z - gate.z) < 12;
      const position = close ? {...gate, x: gate.x + 2} : onFoot && point ?
        {x: point.x - 2, z: point.z + 2} : whoseToolsPlace(ring('gasket'), world);
      return [{id: 'gasket', figure: 'gasket', position, task: close ? 'stand' : 'walk'}];
    }
    return [];
  },
};
