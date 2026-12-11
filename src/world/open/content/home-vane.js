import {collectionMissing} from './home-collection.js';
// HOME-GROUND-11. Save data and words only; loading a home never starts a world job.
export const VANE_CUES = Object.freeze({note: 'home.vane.note', tape: 'home.vane.tape', kiosk: 'home.vane.kiosk',
  bottle: 'home.vane.bottle', break: 'home.vane.bottle.break', letter: 'home.vane.letter'});
export const VANE_WORDS = Object.freeze({
  paper: 'A cream card is pinned to the board. The paper is very good, and the handwriting is neat.',
  note: 'What a capable little ground. I do admire people who make things. I expect we shall be neighbours. V.',
  auntie: 'Nobody out here has paper like that. Nobody out here signs a V, either. Keep your eyes open.',
  wren: 'He measured the gate twice.',
  crisp: "I'm just measuring, sorry. It's a lovely fence. Sorry.",
  seller: "That's two scrap, please. Thank you for choosing Vane. Have a safe day.",
  carry: 'Carry the bottle to Auntie Solder in Tin Town. Take care, because it is glass.',
  broke: 'That was two scrap, and now it is a puddle. Auntie Solder will be delighted. Go back and buy another.',
  tested: "There's nothing left in the pan, no mud and no salt. It tastes of nothing, and water always tastes of something.",
  price: 'One bottle costs what a thousand litres out of your pipe costs. And they are queuing.',
  supply: "There's no well under that kiosk either, so somebody is bringing it.",
  plan: "Build a Filter House and you could have clean water from your own tap. Then who would buy her bottles?",
  cleanPlan: "Clean water out of your own tap and she's selling bottles to nobody.",
  letter: 'How unfortunate about the kiosk. Accidents happen to everybody. V.',
  land: 'Mrs Vane owns the ground on the kiosk side. Your ground cannot grow that way. Her money has paid for one more Rat in their next raid.',
  forbid: 'Tell everyone not to buy her water.',
  slack: 'Slack says, "It is clean, boss. Ours is not."',
  queue: 'Half of your people stop buying her water. The others still queue.',
  dot: 'Dot says, "Everybody is spending their scrap on bottles."',
});
export const newVane = () => ({note: {tank: null, posted: null}, kiosk: false, bottle: 'none', torn: null, noBuying: false, land: null, closed: null});
const count = n => Number.isSafeInteger(n) && n >= 0;
const maybeCount = n => n === null || count(n);
export function readableVane({vane, raids, version}) {
  return !!raids && count(raids.sittings) && !!vane && Object.keys(vane).length === (version >= 18 ? 7 : 6) &&
    (version < 18 || maybeCount(vane.closed) && (vane.closed === null || vane.kiosk &&
      (vane.torn === null || vane.torn >= vane.closed) && vane.closed <= raids.sittings)) && !!vane.note && Object.keys(vane.note).length === 2 &&
    maybeCount(vane.note.tank) && maybeCount(vane.note.posted) &&
    (vane.note.tank === null || vane.note.tank <= raids.sittings) &&
    (vane.note.posted === null || vane.note.tank !== null && vane.note.posted >= vane.note.tank + 2 && vane.note.posted <= raids.sittings) &&
    (vane.kiosk === false || !!vane.kiosk && Object.keys(vane.kiosk).length === 4 &&
      ['x', 'z', 'yaw'].every(key => Number.isFinite(vane.kiosk[key])) && ['north', 'east', 'south', 'west'].includes(vane.kiosk.side)) &&
    (!vane.kiosk || vane.note.posted !== null) &&
    ['none', 'carried', 'tested'].includes(vane.bottle) && (vane.bottle === 'none' || vane.kiosk) &&
    maybeCount(vane.torn) && (vane.torn === null || vane.kiosk && vane.torn <= raids.sittings) &&
    typeof vane.noBuying === 'boolean' && (!vane.noBuying || vane.kiosk) &&
    (vane.land === null || vane.torn !== null && !!vane.land && Object.keys(vane.land).length === 2 &&
      ['north', 'east', 'south', 'west'].includes(vane.land.side) && count(vane.land.raid));
}
export const vaneStanding = home => !!home?.vane?.kiosk && home.vane.torn === null;
// Step 11B will change the water through this ledger mark. A full tank alone is still brown well water.
export const vaneBrown = world => collectionMissing(world?.open?.home, 'filter') || !world?.ledger?.marks?.includes('home/water-clean');
export const vaneDiscount = (home, world) => collectionMissing(home, 'filter') || vaneStanding(home) && vaneBrown(world);
