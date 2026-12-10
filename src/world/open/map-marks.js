import {missionBoardList} from '../../story/mission-board.js';
import {missionPlace} from '../../story/mission-board-places.js';
import {chapterForNight} from '../../story/chapters.js';
// The map reads the open record. Its caller supplies each site's position for this land.
import {namedThrow} from '../../story/ledger.js';
import {isTrue} from './facts.js';
import {isFound, stageOf} from './open-record.js';
import {SITES} from './register.js';
import {TOLL_GATE, TOLL_ID} from './content/mall-road-toll-places.js';
import {flagStory, FLAG_ID} from './content/somebody-elses-flag-places.js';

import {beaconLampLit} from './content/the-beacon-places.js';
import {knownTradeGoods} from './trade-rule.js';
import {TRADE_PLACES, tradePosition} from './content/trade-places.js';

export function openMapMarks(world, positionOf, {partOfDay, storyChoices, featureFlags, beaconTrial} = {}) {
  const sites = [], rumours = [];
  for (const site of SITES) {
    const found = isFound(world, site.id);
    const mark = 'rumour/' + site.id;
    if (!found && !isTrue({fact: 'mark', id: mark}, world)) continue;
    // A site whose place in this land is not known yet (a storyline may tell of one before its row has positions) is left off.
    const at = positionOf(site.id, world.open.landSeed);
    if (!Number.isFinite(at?.x) || !Number.isFinite(at?.z)) continue;
    const {x, z} = at;
    if (found) {
      const drilling = site.id === flagStory.sign.at && isTrue({fact: 'mark', id: FLAG_ID + '/tower-seen'}, world) &&
        !['bought', 'driven-off'].includes(world.open.threads[FLAG_ID]?.end);
      const broken = site.id === TOLL_GATE && isTrue({fact: 'mark', id: TOLL_ID + '/gate-broken'}, world);
      const name = drilling ? flagStory.notes.sign.mapName : broken ? site.name + ' (broken)' :
        stageOf(world, site.id) === 'burned' || site.id === 'glasshouse' && stageOf(world, site.id) === 'empty'
          ? site.name + ' (burned)' : site.name;
      const beaconLit = storyChoices && site.id === 'bell-buoy' && (beaconTrial || beaconLampLit(world, partOfDay));
      const tradeGoods = featureFlags?.enabled?.('scablands-radio') ? knownTradeGoods(world, site.id) : [];
      sites.push({id: site.id, name, x, z, ...(beaconLit && {beaconLit}), ...(tradeGoods.length ? {tradeGoods} : {})});
    } else {
      // Each axis is 70 or 135 metres off, so even the longest diagonal is within 200 m.
      const draw = key => namedThrow(world, mark + '/' + key, .5);
      const offset = axis => (draw(axis + '/far') ? 135 : 70) * (draw(axis + '/positive') ? 1 : -1);
      rumours.push({id: site.id, x: x + offset('east'), z: z + offset('south'), radius: 300, name: site.name + ' is said to be near here.'});
    }
  }
  const current = chapterForNight(world.ledger, featureFlags, storyChoices);
  if (featureFlags?.enabled?.('scablands-radio')) for (const place of TRADE_PLACES.filter(p => !p.site)) {
    const tradeGoods = knownTradeGoods(world, place.id);
    if (!tradeGoods.length) continue;
    sites.push({id: 'trade/' + place.id, name: place.name, ...tradePosition(place, world.open.landSeed), tradeGoods});
  }
  const chapter = current && !current.finished ? current.chapter : null;
  const opening = chapter?.firstScene;
  if (opening?.mapMarker) {
    const {x, z} = opening.position;
    sites.push({id: chapter.id, name: opening.name, x, z});
  }
  for (const row of world.missionBoardActive ? missionBoardList(world.missionBoard, 'carried') : []) {
    if (opening?.mapMarker && row.action === chapter.id) continue;
    const at = missionPlace(row, {open: world.open});
    if (Number.isFinite(at?.x) && Number.isFinite(at?.z)) sites.push({id: 'mission-board/' + row.id, name: row.title, x: at.x, z: at.z});
  }
  return {driven: world.open.driven, sites, rumours};
}
