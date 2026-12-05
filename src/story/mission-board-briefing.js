import {controlKey} from '../control-text.js';
// Keep the existing letters and progress instructions with their mission notes.
import {VANE_WORDS} from '../world/open/content/home-vane.js';
import {vaneBoardLines} from '../world/open/home-vane-rule.js';
import {filterBoardLines} from '../world/open/home-filter-rule.js';
import {deedNews} from '../world/open/home-deeds-rule.js';
import {muleNews} from '../world/open/home-mule-rule.js';
import {collectionNews} from '../world/open/home-collection-rule.js';
export function missionBriefing(row, facts) {
  const home = facts.open?.home;
  if (!home || !facts.homeGround) return [];
  switch (row.id) {
    case 'kiosk': return [VANE_WORDS.note, VANE_WORDS.auntie, VANE_WORDS.wren, ...vaneBoardLines(home, facts).map(line => line.replace(`Press ${controlKey('play', 'interact')} again at this board`, `Press ${controlKey('play', 'interact')} at your home news board`))];
    case 'water': return filterBoardLines(home);
    case 'deeds': return deedNews(home);
    case 'train': case 'milk': return facts.ironLine ? muleNews(home) : [];
    case 'collection': return collectionNews(home);
    default: return [];
  }
}
