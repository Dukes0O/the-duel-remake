import {homePointInside} from './home-bounds.js';
import {LAND} from '../../scablands-names.js';

export const FILTER_CUES = Object.freeze({build: 'home.filter.build', sand: 'home.filter.sand', spill: 'home.filter.spill',
  pipe: 'home.filter.pipe', crank: 'home.filter.crank', scrape: 'home.filter.scrape', clean: 'home.filter.clean', closed: 'home.vane.closed'});
export const FILTER_STAGES = Object.freeze(['frame', 'settling tank', 'sand box', 'roof']);
export const FILTER_PLACES = Object.freeze({shore: LAND.at('ships-in-sand', 180, -220),
  wash: LAND.at('the-wash', 0, 65), penny: LAND.at('dead-mall', 42, 10), auntie: LAND.at('tin-town', 26.25, 8.375)});
export const FILTER_WORDS = Object.freeze({
  plan: 'Three steps, and nothing clever. First, let the mud settle out in a tank. Then run the water slowly down through a metre of clean sand. Then add a pinch of chlorine, so that it stays clean in the pipes. It has worked for two hundred years.',
  sources: 'Clean sand comes from the old shore past Ships in the Sand, where the sea washed it for ten thousand years. The Wash is closer, but its sand is full of mud. Deck Town has salt for the chlorine. Ask Mr Penny for pipe.',
  torn: "Tearing it down hasn't made your water any cleaner. Come and see me.",
  forbid: 'Telling them not to buy is fine. Giving them something better to drink is finer. Come and see me.',
  standing: 'Auntie Solder wants to see you. She says bring your ears.',
  imre: "This is Deck Town's afternoon watch. There is a vehicle on the beach, and I'm told you want the sand. There are shells in it. Do mind those, because they're ours.",
  favour: 'Deck Town is short of water. Bring ten twenty-litre cans from your tank, or put four scrap in this tin.',
  spill: "That's your load all over the road. The sand's not going anywhere. That's rather the whole trouble with it.",
  dirty: "That'll work, but it's dirty. The mud clogs the top, and you'll have to scrape it.",
  penny: "Pipe is easy. It's the hole that's the work, and you've done the hole.",
  store: "I've written you down as supplies required. Bring them back if you don't use them.",
  salt: 'Twenty kilos would be greedy. Five will see you through two years. Nothing to report.',
  chlorine: 'That smell is chlorine. A pinch keeps the pipes clean, but too much tastes like a swimming bath.',
  fact: 'This is a true story. In 1829 a man in London ran a town\'s river water through sand, and it came out clean. People thought the sand was only catching mud. It took years to find out the sand was eating the germs.',
  clean: "Wren says, \"I didn't know water was that colour.\"",
  closed: 'The kiosk is locked and left, very tidy. Your people no longer queue there.',
  letter: 'Congratulations on your water. I do so admire people who make things. I shall have to think of something else. V.',
});
export const newFilter = () => ({invited: null, reason: null, plan: false, refused: null, load: 'stack', source: null,
  bags: 0, cargo: [], shoreTaken: 0, favour: false, cans: 0, route: [], pipe: 0, pipeBegan: null, pipeDone: null, sandReady: null, lengths: false,
  salt: false, crank: false, skin: null, scraped: null, clean: null, letter: null});
// Pipe completion covers only its own trench. The original dug cells remain saved.
export function openHomeDitches(home) {
  const covered = home?.filter?.pipe === 6 ? home.filter.route : [];
  return (home?.ditch ?? []).filter(p => !covered.some(q => p.i === q.i && p.j === q.j));
}
const count = n => Number.isSafeInteger(n) && n >= 0;
const moment = n => n === null || Number.isFinite(n) && n >= 0;
export function readableFilter(home) {
  const f = home.filter;
  return !!f && Object.keys(f).length === Object.keys(newFilter()).length &&
    ['invited', 'refused', 'clean', 'letter'].every(key => f[key] === null || count(f[key]) && f[key] <= home.raids.sittings) &&
    [null, 'bottle', 'torn', 'forbid', 'standing'].includes(f.reason) && (f.invited === null) === (f.reason === null) &&
    ['plan', 'favour', 'lengths', 'salt', 'crank'].every(key => typeof f[key] === 'boolean') && (!f.plan || f.invited !== null) &&
    (['stack', 'bed', 'used'].includes(f.load) || f.load && Object.keys(f.load).length === 2 &&
      homePointInside(home, f.load, true)) &&
    [null, 'shore', 'wash'].includes(f.source) && count(f.bags) && f.bags <= 4 && (f.bags === 0 || f.source !== null) &&
    Array.isArray(f.cargo) && f.cargo.length <= 2 && f.cargo.every(s => ['shore', 'wash'].includes(s)) && f.bags + f.cargo.length <= 4 &&
    count(f.shoreTaken) && count(f.cans) && f.cans <= 10 && count(f.pipe) && f.pipe <= 6 &&
    Array.isArray(f.route) && f.route.length <= 9 && f.route.every(p => p && Object.keys(p).length === 2 &&
      homePointInside(home, p)) &&
    ['pipeBegan', 'pipeDone', 'sandReady', 'skin', 'scraped'].every(key => moment(f[key])) && (!f.crank || f.salt) &&
    (f.pipeDone === null || f.pipe === 6) && (f.sandReady === null || f.bags === 4) &&
    (f.skin === null || f.bags === 4 && f.pipe === 6) && (f.scraped === null || f.skin !== null) &&
    (f.clean === null || f.skin !== null && f.crank) && (f.letter === null || f.clean !== null && f.letter > f.clean);
}
