import {controlKey} from '../../control-text.js';
import {newVane, vaneStanding, vaneDiscount, VANE_WORDS as W} from './content/home-vane.js';
import {homeBounds} from './content/home-bounds.js';
import {gateOf, pieceInLand, groundPoint, newsBoardSpot} from './home-rule.js';
import {LAND} from '../scablands-names.js';
import {haulKnockKg} from '../jobs/steps/haul.js';

export function vanePlace(home) {
  if (home.vane?.kiosk) return home.vane.kiosk;
  const gate = gateOf(home), at = gate ? pieceInLand(gate) : groundPoint(10, 0);
  const b = homeBounds(home), centre = groundPoint((b.i0 + b.i1) / 2, (b.j0 + b.j1) / 2);
  const dx = at.x - centre.x, dz = at.z - centre.z, length = Math.hypot(dx, dz) || 1;
  const normal = {x: dx / length, z: dz / length};
  return {x: at.x + normal.x * 8 + normal.z * 6, z: at.z + normal.z * 8 - normal.x * 6,
    yaw: Math.atan2(-normal.x, -normal.z), side: Math.abs(dx) > Math.abs(dz) ? dx > 0 ? 'east' : 'west' : dz > 0 ? 'south' : 'north'};
}
export function vaneSolids(home, heightAt = () => 0) {
  if (!vaneStanding(home)) return [];
  const at = vanePlace(home);
  return [{id: 'home/vane-kiosk', x: at.x, z: at.z, halfX: 1.6, halfZ: 1.2, heading: at.yaw,
    y: heightAt(at.x, at.z), height: 2.6}];
}
export function watchVaneTank(home) {
  const vane = home.vane ?? newVane();
  return vane.note.tank === null && home.builds.some(row => row.kind === 'tank' && row.stage === 4)
    ? {...home, vane: {...vane, note: {...vane.note, tank: home.raids.sittings}}} : home;
}
// Called only at the same sitting boundary as the earlier Home Ground steps.
export function openVaneSitting(home) {
  let next = watchVaneTank(home), vane = next.vane;
  const sitting = next.raids.sittings;
  const people = next.folk.filter(row => row.arrived).reduce((n, row) => n + (row.id === 'growers' ? 8 : 1), 0);
  if (vane.note.posted === null && vane.note.tank !== null && sitting >= vane.note.tank + 2 && people >= 2 &&
      next.builds.some(row => row.kind === 'tank' && row.stage === 4))
    vane = {...vane, note: {...vane.note, posted: sitting}};
  else if (vane.note.posted !== null && sitting > vane.note.posted && !vane.kiosk) vane = {...vane, kiosk: vanePlace(next)};
  if (vane.torn !== null && sitting > vane.torn && !vane.land && !next.deeds?.[vanePlace(next).side]?.voided)
    vane = {...vane, land: {side: vanePlace(next).side, raid: next.raids.won + next.raids.lost}};
  return vane === next.vane ? next : {...next, vane};
}
export const vaneRaidExtra = home => !!home.vane?.land && home.vane.land.raid === home.raids.won + home.raids.lost;
export const vaneCanGrow = (home, side) => home.vane?.land?.side !== side;
export function tearVaneKiosk(home) {
  return vaneStanding(home) ? {...home, vane: {...home.vane, torn: home.raids.sittings}} : home;
}
export function buyVaneBottle(home) {
  return vaneStanding(home) && home.vane.closed == null && home.scrap >= 2 && home.vane.bottle !== 'carried'
    ? {...home, scrap: home.scrap - 2, vane: {...home.vane, bottle: 'carried'}} : home;
}
export function breakVaneBottle(home, view) {
  return home.vane?.bottle === 'carried' && (view.onFoot ? view.fighter?.knockedDown || view.severeHit :
    view.severeHit || haulKnockKg(1, view.hitKmh, view.difficulty) > 0)
    ? {...home, vane: {...home.vane, bottle: 'none'}} : home;
}
export function testVaneBottle(home) {
  return home.vane?.bottle === 'carried' ? {...home, vane: {...home.vane, bottle: 'tested'}} : home;
}
export function forbidVaneWater(home) {
  return vaneStanding(home) && home.vane.closed == null && !home.vane.noBuying ? {...home, vane: {...home.vane, noBuying: true}} : home;
}
export function vaneMarks(home) {
  const v = home.vane;
  return v ? [v.note.posted !== null && 'vane/note', v.kiosk && 'vane/kiosk', v.bottle === 'tested' && 'vane/bottle-tested',
    v.torn !== null && 'vane/kiosk-torn', v.noBuying && 'vane/no-buying'].filter(Boolean) : [];
}
export function vaneBoardLines(home, world) {
  const v = home.vane;
  if (!v || v.note.posted === null) return [];
  if (v.closed != null && v.torn === null) return ['The kiosk is locked and left, very tidy. Your people no longer queue there.'];
  return v.land ? [W.letter, W.land] : !v.kiosk ? [W.paper, W.note, W.auntie, W.wren] :
    [v.bottle === 'tested' ? 'Auntie Solder has opened the Filter House plan.' : `A white kiosk by your gate sells clear water. Press ${controlKey('play', 'interact')} there to buy a bottle for two scrap.`,
      ...(vaneStanding(home) && !v.noBuying ? [`Press ${controlKey('play', 'interact')} again at this board to tell everyone not to buy her water.`] : []),
      ...(v.noBuying ? [W.queue] : []), ...(vaneDiscount(home, world) ? [W.dot] : [])];
}
export function vaneQueueIds(home, partOfDay) {
  if (!vaneStanding(home) || home.vane.closed != null || partOfDay === 'dark') return [];
  const ids = home.folk.filter(row => row.arrived).flatMap(row => row.id === 'growers' ?
    ['marigold', ...Array.from({length: 7}, (_, n) => 'grower-' + (n + 1))] : [row.id]);
  return home.vane.noBuying ? [...ids.filter(id => id !== 'slack'), ...ids.filter(id => id === 'slack')].slice(Math.ceil(ids.length / 2)) : ids;
}
const townPlace = at => { const town = LAND.at('tin-town'); return ['tin-town', at.x - town.x, at.z - town.z]; };
export function vanePeopleRows(world, view, rows) {
  const home = view.homeGround && world.open.home;
  if (!home?.vane) return rows;
  const at = vanePlace(home), queue = vaneQueueIds(home, view.partOfDay);
  const next = rows.map(row => {
    const index = queue.indexOf(row.id);
    if (index < 0) return row;
    const point = {x: at.x + Math.sin(at.yaw) * (2.5 + index * .9), z: at.z + Math.cos(at.yaw) * (2.5 + index * .9)};
    return {...row, vaneQueue: true, routine: {day: {kind: 'post', at: townPlace(point), task: 'stand'}}};
  });
  if (vaneStanding(home) && home.vane.closed == null) next.push({id: 'vane-attendant', figure: 'walker-3',
    position: {x: at.x - Math.cos(at.yaw) * .6 + Math.sin(at.yaw) * .55,
      z: at.z + Math.sin(at.yaw) * .6 + Math.cos(at.yaw) * .55}, elevation: .18, yaw: at.yaw, talk: 'home-vane/seller'});
  if (home.vane.note.posted === home.raids.sittings) {
    const b = homeBounds(home);
    const corners = [groundPoint(b.i0 - 2, b.j0 - 2), groundPoint(b.i1 + 2, b.j0 - 2), groundPoint(b.i1 + 2, b.j1 + 2), groundPoint(b.i0 - 2, b.j1 + 2),
      groundPoint(b.i0 - 2, b.j0 - 2), LAND.at('tin-town', -30, 70), LAND.at('tin-town', -10, 40)];
    next.push({id: 'mr-crisp', figure: 'walker-3', talk: 'home-vane/crisp', vaneRoute: corners,
      routine: {day: {kind: 'post', at: townPlace(corners[0]), task: 'stand'}}});
  }
  return next;
}
export function vaneTalk(id, world) {
  const home = world.open.home;
  const lines = id === 'home-vane/crisp' ? [W.crisp] : id === 'home-vane/seller' ? [W.seller] :
    id === 'auntie-solder' && home?.vane?.bottle === 'carried' ? [W.tested, W.price, W.supply,
      home.filter.clean !== null ? W.cleanPlan : W.plan] : null;
  if (!lines) return null;
  return {id: 'home-vane/' + id, scene: {id: 'home-vane/' + id, title: id === 'auntie-solder' ? 'Auntie Solder' :
    id.endsWith('crisp') ? 'Mr Crisp' : 'Vane Water', lines: lines.map(words => ({speaker: id === 'auntie-solder' ? id : id.endsWith('crisp') ? 'mr-crisp' : 'vane-attendant', words})),
    choices: [{id: 'leave', words: 'I will be going.'}]}};
}

export function vaneNoticeSpot(home) {
  const at = newsBoardSpot(gateOf(home), home);
  return at && {x: at.x + Math.cos(at.yaw) * .9 + Math.sin(at.yaw), z: at.z - Math.sin(at.yaw) * .9 + Math.cos(at.yaw)};
}
