import {controlKey} from '../../../control-text.js';
import {apprenticeAway} from '../home-offers.js';
export {apprenticeAway};
import {homeBounds} from './home-bounds.js';
// HOME-GROUND-9. Only the player's Timber Road outing uses these places and numbers.
import {HOME_CORNER, HOME_CROPS, HOME_STEP} from './home-ground.js';
import {makeRng} from '../../../rng.js';

export const TIMBER = Object.freeze({
  maxCrates: 10, crateKg: 80, bundleKg: 40, eggs: 12, vegetables: 6, foods: 3,
  fadeSeconds: 1.5, // The helicopter's fade timing, without importing its mode controller into home saves.
  fordKmh: 12, towPay: 10, warningMetres: 150, fightMetres: 65,
  // About 2.4 km on the ground, roughly two minutes in the loaded flatbed.
  edge: Object.freeze({x: 5870, z: -2300}),
  // The long road folds into this otherwise unused, gently sloped scene pocket.
  // It exists only during the visit; none of the Scablands' places move or change.
  sawpit: Object.freeze({x: 6500, z: 200}),
  arrival: Object.freeze({x: 6500, z: 222}),
  exit: Object.freeze({x: 6500, z: 245}),
  agnes: Object.freeze({x: 6496, z: 202}),
  home: Object.freeze(timberHome()),
  bend: Object.freeze({x: 5870, z: HOME_CORNER.z - 8}),
  events: Object.freeze(['clear', 'ambush', 'ford', 'trader', 'toll']),
  // Probability weights are drawn once per stretch. Combat still uses real shots and health.
  weights: Object.freeze([.15, .55, .12, .08, .10]),
  easy: Object.freeze({hit: .38, damage: 8.5, footDamage: 12}),
  medium: Object.freeze({hit: .55, damage: 16}),
  hard: Object.freeze({hit: .7, damage: 20}),
});

// Save shape stays in this leaf module; loading a home must not register an outing or story.
export const newTimberStore = () => ({timber: 0, timberRuns: {done: 0, lost: 0, turned: 0}});
export function readableTimber(home) {
  const count = n => Number.isSafeInteger(n) && n >= 0;
  return count(home.timber) && !!home.timberRuns && Object.keys(home.timberRuns).length === 3 &&
    ['done', 'lost', 'turned'].every(key => count(home.timberRuns[key]));
}

export const APPRENTICE_SECONDS = 2 * 86400;
export const newApprenticeStore = () => ({apprentice: null, timberTrips: 0});
export const timberBundlesFor = crate => crate.store === 'foods' ? 2 : 1;
export const apprenticeBundles = (crates, lost) => Math.floor(crates.slice(lost).reduce((sum, crate) => sum + timberBundlesFor(crate), 0) / 2);
export function readableApprentice(home) {
  if (!Number.isSafeInteger(home.timberTrips) || home.timberTrips < 0) return false;
  const job = home.apprentice;
  if (job === null) return true;
  if (!job || Object.keys(job).length !== 4 || job.who !== 'wren' || !Number.isFinite(job.began) || job.began < 0 ||
      !Number.isFinite(home.lastSeen) || job.began > home.lastSeen || home.timberTrips < 2 ||
      !Array.isArray(job.crates) || !job.crates.length || job.crates.length > TIMBER.maxCrates) return false;
  if (!job.crates.every(row => row && Object.keys(row).length === 5 && row.kind === 'food' &&
      (row.store === 'eggs' ? row.food === 'eggs' && row.count === TIMBER.eggs && row.name === 'eggs' :
        ['vegetables', 'foods'].includes(row.store) && Object.hasOwn(HOME_CROPS, row.food) &&
        !!HOME_CROPS[row.food].power === (row.store === 'foods') &&
        row.count === TIMBER[row.store] && row.name === HOME_CROPS[row.food].name))) return false;
  const outcome = job.outcome;
  return !!outcome && Object.keys(outcome).length === 3 && typeof outcome.returned === 'boolean' &&
    [0, Math.ceil(job.crates.length / 3)].includes(outcome.lost) &&
    outcome.bundles === apprenticeBundles(job.crates, outcome.lost) &&
    (!outcome.returned || home.lastSeen >= job.began + APPRENTICE_SECONDS);
}

export const APPRENTICE_CUES = Object.freeze({setout: 'home.apprentice.setout', home: 'home.apprentice.home'});
export const APPRENTICE_WORDS = Object.freeze({
  offer: "Wren: You've shown me the road twice. Load the flatbed and I'll take it down to Agnes while you're busy.",
  send: `Press ${controlKey('play', 'interact')} to send Wren down the Timber Road.`,
  load: `Tap ${controlKey('play', 'interact')} at the shed to pack food for Wren. She takes two real days and brings half as much timber as you would.`,
  setout: 'Wren says, "I have the load. Rook will keep things going here. I will be home in two days."',
  unload: `Tap ${controlKey('play', 'interact')} at the shed to unload Wren's timber into your store.`,
});
export function apprenticeNews(home) {
  const job = home.apprentice;
  if (!job) return home.timberTrips >= 2 ? APPRENTICE_WORDS.offer : '';
  const bundles = `${job.outcome.bundles} ${job.outcome.bundles === 1 ? 'bundle' : 'bundles'}`;
  if (job.outcome.returned) return job.outcome.lost
    ? `Wren ran into raiders at the ford and lost ${job.outcome.lost} ${job.outcome.lost === 1 ? 'crate' : 'crates'}, but she is home safe with ${bundles} of timber.`
    : `Wren is home safe with ${bundles} of timber on the flatbed.`;
  const left = job.began + APPRENTICE_SECONDS - home.lastSeen;
  const when = left > 86400 ? 'in two days' : left > 3600 ? 'tomorrow' : 'within an hour';
  return `Wren is on the Timber Road with ${job.crates.length} ${job.crates.length === 1 ? 'crate' : 'crates'} and will be home ${when}.`;
}

export const TIMBER_CUES = Object.freeze({
  setout: 'home.timber.setout', crew: 'home.timber.crew', ford: 'home.timber.ford',
  toll: 'home.timber.toll', trade: 'home.timber.trade', home: 'home.timber.home',
  ambience: 'home.timber.sawpit', // Birds, a hand saw and wind in the leaves. OPEN-SOUND selects the recordings.
});

export const TIMBER_WORDS = Object.freeze({
  offer: "Auntie Solder says, \"Timber's what you want next, and nothing grows out here. There's a forest down the Timber Road. Take them food, not scrap.\"",
  load: `Drive to your shed and tap ${controlKey('play', 'interact')} to pack food. Follow the timber posts when you are ready.`,
  needShed: 'Build a shed to pack food for the woodcutters. You can leave this outing and come back later.',
  many: "Wren says, \"That's too many for us. We could turn round while we still have the load.\"",
  few: "Rook says, \"We've come this far. Let's clear them out and keep going.\"",
  won: "Rook says, \"Timber first, then see what room's left on the truck for their scrap.\"",
  clear: 'Wren says, "The road is clear. Keep going."',
  ford: 'Wren says, "The ford has washed out. Keep below 12 kilometres an hour or we will lose a crate."',
  fordSafe: 'Wren says, "That was steady. The load is still with us."',
  fordLost: 'Rook says, "We lost a crate in the water. The rest is safe."',
  trader: `The trader says, "My engine has stopped. Stop beside me and tap ${controlKey('play', 'interact')} to hitch the tow. I will pay you ten scrap at the next post."`,
  tow: 'The trader says, "Thank you. Keep it slow until the next post."',
  towed: 'The trader says, "That is far enough. Here is your ten scrap. Thank you."',
  toll: `The Rat says, "One food crate gets you through. Stop and tap ${controlKey('play', 'interact')} to pay, or drive on and fight."`,
  paid: 'Wren says, "They have their food. We can go through."',
  sawpit: 'Agnes says, "You found us. Bring the truck beside my bench, then come and see me. We have timber to spare."',
  empty: 'Agnes says, "Bring us eggs or vegetables next time. We will keep some timber for you."',
  traded: 'Agnes says, "Thank you for the {food}. That buys {bundles} for your home."',
  bram: 'Bram says, "I cut these straight. Keep the straps tight on the way home."',
  tolly: 'Tolly says, "I will put the dry wood on top. It is easier to lift."',
  return: 'Your timber is tied down. Drive past the south post to take the long road home.',
  lost: 'Wren says, "They took a third of the load. We can still get the rest home."',
  turned: 'Rook says, "We kept the load. We can try another day."',
  home: 'Wren says, "We are home. The timber is in your store."',
});

export const SAWPIT_PEOPLE = Object.freeze([
  {id: 'agnes', figure: 'auntie-solder-folk', name: 'Agnes', x: -4, z: 2, yaw: Math.PI, words: TIMBER_WORDS.empty},
  {id: 'bram', figure: 'dace', name: 'Bram', x: 5, z: -4, yaw: .4, words: TIMBER_WORDS.bram},
  {id: 'tolly', figure: 'finch', name: 'Tolly', x: 8, z: 4, yaw: -1.2, words: TIMBER_WORDS.tolly},
]);

// A fixed clearing, independent of both the Scablands world seed and the Far Side's places.
// This distant bowl is scenery beyond the clearing and the south departure post.
export function sawpitRiseAt(x,z) {
  const radius=Math.hypot(x,z), angle=Math.atan2(x,z);
  const shoulder=Math.max(0,Math.min(1,(radius-48)/55));
  const rise=shoulder*shoulder*(3-2*shoulder);
  return rise*(26+5*Math.sin(angle*3+.8)+3*Math.cos(angle*7));
}
const forestRng = makeRng(90317);
const forest = [];
for (let n = 0; n < 84; n++) {
  const angle = n * 2.3999632297, radius = 22 + Math.sqrt(n / 83) * 68;
  const x = Math.sin(angle) * radius, z = Math.cos(angle) * radius;
  if (z > 0 && Math.abs(x) < 7) continue;
  forest.push({kind: n % 3 ? 'conifer-tall' : 'conifer-small', x, z, yaw: forestRng.float() * Math.PI * 2,
    scale: .8 + forestRng.float() * .45});
}
for (let n = 0; n < 240; n++) {
  const x = forestRng.range(-85, 85), z = forestRng.range(-85, 85);
  if (Math.hypot(x, z) < 16 || z > 0 && Math.abs(x) < 5) continue;
  forest.push({kind: 'grass-clump', x, z, yaw: forestRng.float() * Math.PI * 2, scale: .8 + forestRng.float() * .6});
}
for (let n = 0; n < 15; n++) {
  const angle = n * 2.3999632297, radius = 18 + forestRng.float() * 54;
  forest.push({kind: 'wet-rock', x: Math.sin(angle) * radius, z: Math.cos(angle) * radius,
    yaw: forestRng.float() * Math.PI * 2, scale: .45 + forestRng.float() * .5});
}
// Staggered outer rows close every sight line, including beyond the south post where the trip fades out.
for(let ring=0;ring<4;ring++)for(let n=0;n<72;n++){
  const angle=(n+ring*.43)*Math.PI*2/72, radius=58+ring*23+forestRng.range(-4,4);
  forest.push({kind:n%4?'conifer-tall':'conifer-small',x:Math.sin(angle)*radius,z:Math.cos(angle)*radius,
    yaw:forestRng.float()*Math.PI*2,scale:1.05+forestRng.float()*.6});
}
export const SAWPIT_LAYOUT = Object.freeze({radius: 100, forest: Object.freeze(forest.map(Object.freeze)),
  spots: Object.freeze({bench: {x: -4, z: 0}, logs: {x: 7, z: -6}, stove: {x: -9, z: -6},
    arrival: {x: 0, z: 22}, exit: {x: 0, z: 45}})});

export function sawpitSolids(heightAt) {
  const at = TIMBER.sawpit;
  const solid = (id, x, z, halfX, halfZ, height) => ({id: 'sawpit/' + id, kind: 'building', shape: 'box',
    x: at.x + x, z: at.z + z, halfX, halfZ, height, heading: 0, base: heightAt(at.x + x, at.z + z)});
  return [solid('bench', -4, 0, 2.1, .6, 1), solid('logs', 7, -6, 2.5, 1.5, 1.6), solid('stove', -9, -6, .5, .5, 1.3),
    ...forest.filter(row => row.kind !== 'grass-clump').map((row, n) => solid('forest/' + n, row.x, row.z,
      row.kind === 'wet-rock' ? row.scale : .25 * row.scale,
      row.kind === 'wet-rock' ? row.scale : .25 * row.scale, row.kind === 'wet-rock' ? 1.5 * row.scale : 8))];
}

export function timberHome(home) {
  const b = homeBounds(home);
  return {x: HOME_CORNER.x + (b.i0 + b.i1) * HOME_STEP / 2, z: HOME_CORNER.z + b.j0 * HOME_STEP - 8};
}
