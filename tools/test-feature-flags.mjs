import {CIRCUIT_MANIFESTS} from '../src/circuit-manifests.js';
import assert from 'node:assert/strict';
import { createFeatureFlags, EXPERIMENTAL_KEY, FEATURE_STATES } from '../src/feature-flags.js';

const catalog = { photo: 'dev', crew: 'beta', arena: 'on' };
const data = new Map();
const storage = {
  getItem: key => data.get(key) ?? null,
  setItem: (key, value) => data.set(key, value),
};
let checks = 0;
const check = (condition, message) => { assert.ok(condition, message); checks++; };

check(FEATURE_STATES['career-backup'] === 'dev' && !Object.hasOwn(FEATURE_STATES, 'wasteland2')
  && FEATURE_STATES['hidden-road'] === 'on' && !Object.hasOwn(FEATURE_STATES, 'roadside-destruction')
  && !Object.hasOwn(FEATURE_STATES, 'scrapdome') && !Object.hasOwn(FEATURE_STATES, 'crash-physics')
  && !Object.hasOwn(FEATURE_STATES, 'crash-effects')
  && !Object.hasOwn(FEATURE_STATES, 'titan-climb') && !Object.hasOwn(FEATURE_STATES, 'muddy-hollow')
  && !Object.hasOwn(FEATURE_STATES, 'warlords') && FEATURE_STATES['fuel-run'] === 'on'
  && FEATURE_STATES.arsenal === 'on' && FEATURE_STATES['salt-flats'] === 'on'
  && FEATURE_STATES['bounty-hunt'] === 'on' && FEATURE_STATES['crew-gear'] === 'on'
  && ['fight-voices', 'arsenal-wave3', 'convoy-raid', 'tollkeeper', 'cpu-crews', 'ambush-alley', 'gunn', 'blackiron',
    'warlord-cards', 'raider-flight'].every(name => FEATURE_STATES[name] === 'on') && FEATURE_STATES['seeker-rockets'] === 'on' && Object.keys(FEATURE_STATES).length === 90 + new Set(CIRCUIT_MANIFESTS.map(manifest => manifest.flag)).size
    && FEATURE_STATES['gear-find'] === 'on'
    && FEATURE_STATES['titan-bowl'] === 'on'
    && FEATURE_STATES['show-night-challenge'] === 'dev'
    && ['fight-hit-feel', 'raider-flight-seen', 'arena-tricks', 'snow-world', 'rival-voices', 'engine-curve', 'tyre-slip', 'story-choices', 'story-day-3', 'story-day-4', 'story-night-5', 'mission-board', 'save-points', 'people-harm', 'road-riders', 'scablands-runs', 'scablands-realism', 'wasteland-town', 'wasteland-paints', 'wasteland-cars', 'ash-vehicles', 'water-cannon', 'the-dig', 'deep-vasca', 'wildlife-hits', 'wildlife-plenty', 'far-rain', 'far-jobs', 'far-side-open', 'bowl-rex-3', 'bowl-insane', 'home-ground', 'iron-line', 'deck-town', 'tin-town-arcade', 'arcade-preview', 'scablands-radio'].every(name => FEATURE_STATES[name] === 'dev')
    && ['wildlife', 'heli-skins'].every(name => FEATURE_STATES[name] === 'on')
    && ['lap-choice', 'snowmen', 'the-deep', 'cpu-racecraft', 'lab', 'lab-tuning', 'lab-2', 'rescue', 'heli-logbook', 'heli-skiing', 'driving-lessons', 'pilot-map', 'nissan-skyline', 'kogane-invitation', 'lab-classroom', 'water-road', 'warlord-nine', 'earned-cars'].every(name => FEATURE_STATES[name] === 'on')
    && FEATURE_STATES['grand-prix-career'] === 'on' && FEATURE_STATES['grand-prix'] === 'on' && FEATURE_STATES.yeti === 'on'
    && CIRCUIT_MANIFESTS.every(manifest => FEATURE_STATES[manifest.flag] === manifest.state),
  'the Wasteland features and seekers are released (on, 10 October 2026); Grand Prix and its career are released; lap choice and snowmen are released (on, 13 October 2026); career backup, Snow, rival voices, engine curve, tyre slip, Wasteland Town, the Wasteland paints, the water cannon, hitting animals, more animals and their crossings, the Far Side rain, jobs and region, the home ground, the Tin Town arcade, the loads of the radio, the beam and bombs of the Scrapasaurus, and the insane mode of Show Night stay dev; the Everburn story and the gas runs are off again for players (14 November 2026, after Kyle played them); wildlife and helicopter skins are released (3 November 2026); the Water Road is released (1 November 2026); earned cars and medal sheets are released (3 November 2026); the Lab classroom is released (31 October 2026); driving lessons, logbook, heli-skiing and rescue are released (26 October 2026); the pilot map is released (28 October 2026); the Nissan Skyline and the Kogane Invitation are released (29 October 2026); The walking Lab, Lab tuning, The Deep and CPU racecraft are released (25 October 2026); the accepted Yeti is on; registered course switches follow their manifests; retired switches stay absent');
const sharedCourseFlags = [...new Set(CIRCUIT_MANIFESTS.map(manifest => manifest.flag))]
  .map(flag => CIRCUIT_MANIFESTS.filter(manifest => manifest.flag === flag))
  .filter(group => group.length > 1);
assert.deepEqual(sharedCourseFlags.map(group => group.map(manifest => manifest.id)),
  [['summit-run', 'summit-time-attack']], 'only the exact Summit solo child shares an existing course switch'); checks++;
for (const manifest of CIRCUIT_MANIFESTS) {
  check(manifest.flag === (manifest.id === 'summit-time-attack' ? 'summit-run' : manifest.id),
    `${manifest.id}: every other course retains its own named switch`);
}
const productionFlags = createFeatureFlags({ storage: null, qa: false });
check(!productionFlags.enabled('story-night-5'), 'Night 5 stays off in production');
check(!createFeatureFlags({storage: null, qa: false, search: '?flags=story-night-5'}).enabled('story-night-5'),
  'a production URL cannot open Night 5');
check(createFeatureFlags({storage: null, qa: true, search: '?flags=story-night-5'}).enabled('story-night-5'),
  'the private QA menu can open Night 5');
check(FEATURE_STATES.belt === 'dev' && !productionFlags.enabled('belt'), 'the belt is disabled in the released game');
check(!createFeatureFlags({storage: null, qa: false, search: '?flags=belt'}).enabled('belt'),
  'a production URL cannot open the belt');
check(createFeatureFlags({storage: null, qa: true, search: '?flags=belt'}).enabled('belt'),
  'Preview can opt into the belt');
check(!createFeatureFlags({storage: null, qa: false, search: '?flags=people-harm'}).enabled('people-harm'),
  'a production URL cannot open the injury rule');
check(createFeatureFlags({storage: null, qa: true, search: '?flags=people-harm'}).enabled('people-harm'),
  'Preview can opt into the injury rule');
check(FEATURE_STATES['control-courses'] === 'dev', 'practice courses start in development');
check(!productionFlags.enabled('control-courses'), 'practice courses stay off in ordinary production');
check(!createFeatureFlags({storage: null, qa: false, search: '?flags=control-courses'}).enabled('control-courses'),
  'a production query cannot open the practice courses');
check(createFeatureFlags({storage: null, qa: true, search: '?flags=control-courses'}).enabled('control-courses'),
  'private Preview can open the practice courses');
check(FEATURE_STATES['controls-setup'] === 'dev', 'controller setup starts in development');
check(!productionFlags.enabled('controls-setup'), 'ordinary production keeps controller setup off');
check(!createFeatureFlags({storage: null, qa: false, search: '?flags=controls-setup'}).enabled('controls-setup'),
  'a production URL keeps controller setup off');
check(createFeatureFlags({storage: null, qa: true, search: '?flags=controls-setup'}).enabled('controls-setup'),
  'an explicit QA request enables controller setup');
check(FEATURE_STATES['heli-real-mode'] === 'dev', 'the Real helicopter mode choice starts in development');
check(!productionFlags.enabled('heli-real-mode'), 'the live Helipad uses the original Assisted entry');
check(!createFeatureFlags({storage: null, qa: false, search: '?flags=heli-real-mode'}).enabled('heli-real-mode'),
  'a production URL keeps the Real mode choice off');
check(createFeatureFlags({storage: null, qa: true, search: '?flags=heli-real-mode'}).enabled('heli-real-mode'),
  'an explicit QA request enables the choice of flight mode');
check(!productionFlags.enabled('road-riders'), 'ordinary production keeps road riders off');
check(!createFeatureFlags({storage: null, qa: false, search: '?flags=road-riders'}).enabled('road-riders'),
  'a production URL keeps road riders off');
check(!createFeatureFlags({storage: null, qa: true, search: '?flags=story-choices'}).enabled('road-riders'),
  'opting into the story alone keeps the old riders');
check(createFeatureFlags({storage: null, qa: true, search: '?flags=road-riders'}).enabled('road-riders'),
  'an explicit QA request enables road riders');
// Wasteland switches were released on 9 October 2026, seekers on 10 October,
// and The Deep and CPU racecraft on 25 October. Keep their development-switch
// isolation checks by pinning each one to dev.
const RELEASED_FLAGS = ['blackiron', 'tollkeeper', 'cpu-crews', 'ambush-alley', 'gunn', 'arsenal-wave3',
  'fight-voices', 'convoy-raid', 'warlord-cards', 'seeker-rockets', 'the-deep', 'cpu-racecraft', 'grand-prix-career',
  'driving-lessons', 'heli-logbook', 'heli-skiing', 'rescue'];
check(RELEASED_FLAGS.every(name => productionFlags.enabled(name)), 'production has all newly released features on');
check(RELEASED_FLAGS.every(name => createFeatureFlags({storage: null, qa: false, search: `?flags=${name}`}).enabled(name)),
  'a released switch stays on whatever the URL says');
const devPinned = (name, options) => createFeatureFlags({catalog: {...FEATURE_STATES, [name]: 'dev'}, storage: null, ...options});
for (const name of RELEASED_FLAGS) {
  check(!devPinned(name, {qa: false}).enabled(name), `a dev ${name} is off in production`);
  check(!devPinned(name, {qa: false, search: `?flags=${name}`}).enabled(name), `production URLs cannot enable a dev ${name}`);
  check(!devPinned(name, {qa: true}).enabled(name), `unnamed QA keeps a dev ${name} off`);
  check(devPinned(name, {qa: true, search: `?flags=${name}`}).enabled(name), `private QA admits an explicit ${name} request`);
}
for (const name of ['driving-lessons', 'heli-logbook', 'heli-skiing', 'rescue']) {
  check(!createFeatureFlags({storage: null, qa: false, overrides: {[name]: false}}).enabled(name),
    `an explicit off override still disables released ${name}`);
}
check(!devPinned('tollkeeper', {qa: true, search: '?flags=convoy-raid'}).enabled('tollkeeper'),
  'the normal Convoy switch does not admit a dev Warlord fight');
check(!devPinned('cpu-crews', {qa: true, search: '?flags=crew-gear'}).enabled('cpu-crews'),
  'requesting player gear does not admit dev computer crews');
check(!devPinned('ambush-alley', {qa: true, search: '?flags=cpu-crews'}).enabled('ambush-alley'),
  'requesting computer crews does not admit a dev Ambush Alley');
check(!productionFlags.enabled('roadside-destruction'), 'retired roadside switch is no longer recognized');
check(!productionFlags.enabled('wasteland2') && productionFlags.enabled('hidden-road'),
  'retired Wasteland rules switch is absent and Hidden Road is released');
check(!productionFlags.enabled('tyre-slip'), 'ordinary production races keep the tyre-slip switch off');
check(!createFeatureFlags({storage: null, qa: false, search: '?flags=tyre-slip'}).enabled('tyre-slip'),
  'production URLs cannot enable the development tyre-slip switch');
check(!productionFlags.enabled('career-backup'), 'production keeps career backup off');
check(productionFlags.enabled('fuel-run') && productionFlags.enabled('bounty-hunt') &&
  productionFlags.enabled('arsenal') && productionFlags.enabled('salt-flats') &&
  productionFlags.enabled('crew-gear'), 'production has the five released Wasteland features on');
check(!productionFlags.enabled('warlords'), 'retired Warlord switch is not recognized');
check(!productionFlags.enabled('scrapdome') && !productionFlags.enabled('titan-climb') &&
  !productionFlags.enabled('muddy-hollow'),
  'retired Scrapdome, Titan and Muddy Hollow switches are not recognized');
check(!productionFlags.enabled('crash-physics') && !productionFlags.enabled('crash-effects'),
  'retired crash switches are no longer recognized (CRASH-SWITCH-REMOVE)');
const productionQuery = createFeatureFlags({ storage: null, qa: false, search: '?flags=career-backup' });
check(!productionQuery.enabled('career-backup'), 'production URL flags cannot enable dev');
check(createFeatureFlags({storage: null, qa: false, search: '?flags=fuel-run'}).enabled('fuel-run'),
  'a released switch stays on whatever the URL says');
const release = createFeatureFlags({ catalog, storage, search: '?flags=photo,crew', qa: false });
check(!release.enabled('photo') && !release.enabled('crew'), 'release ignores QA URL switches');
check(release.enabled('arena') && !release.enabled('unknown'), 'only known on switches are active');
check(release.state('crew') === 'beta' && release.state('unknown') === null, 'states are explicit');
check(release.betaFeatures().join(',') === 'crew', 'only beta features count as beta');

const saved = release.setExperimental(true);
check(saved.enabled && saved.saved && data.get(EXPERIMENTAL_KEY) === 'true', 'toggle saves on this computer');
check(release.enabled('crew') && !release.enabled('photo'), 'Experimental enables beta but never dev');
const reopened = createFeatureFlags({ catalog, storage, qa: false });
check(reopened.experimental() && reopened.enabled('crew'), 'beta choice survives a new session');
reopened.setExperimental(false);
check(!createFeatureFlags({ catalog, storage, qa: false }).enabled('crew'), 'turning off persists');

const qa = createFeatureFlags({ catalog, storage, qa: true, search: '?flags=photo,crew,unknown' });
check(qa.enabled('photo') && qa.enabled('crew'), 'QA URL enables requested dev and beta switches');
check(!qa.enabled('unknown') && qa.enabled('arena'), 'unknown URL names are ignored');
const plainQa = createFeatureFlags({ catalog, storage, qa: true });
check(!plainQa.enabled('photo') && !plainQa.enabled('crew'), 'QA switches require an explicit request');

const overridden = createFeatureFlags({ catalog, storage, overrides: { photo: true, arena: false } });
check(overridden.enabled('photo') && !overridden.enabled('arena'), 'tests can override known switches');
check(!overridden.enabled('unknown'), 'test overrides cannot invent switches');
const blocked = createFeatureFlags({ catalog, storage: {
  getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); },
} });
check(!blocked.experimental(), 'blocked storage defaults off');
check(blocked.setExperimental(true).saved === false && blocked.enabled('crew'), 'blocked storage still allows a session preview');
assert.throws(() => createFeatureFlags({ catalog: { 'bad name': 'beta' } }), /Invalid feature switch/); checks++;
assert.throws(() => createFeatureFlags({ catalog: { future: 'released' } }), /Invalid feature switch/); checks++;

// Arsenal is released (on, 4 October 2026). Its development-switch isolation, which
// ARS-CORE proved on the real catalog, is kept by pinning that one switch to dev.
const arsenalDev = options => createFeatureFlags({catalog: {...FEATURE_STATES, arsenal: 'dev'}, storage: null, ...options});
check(!arsenalDev({qa:false, search:''}).enabled('arsenal'), 'a dev Arsenal is off by default');
check(!arsenalDev({qa:false, search:'?flags=arsenal'}).enabled('arsenal'), 'production URL flags cannot enable a dev Arsenal');
check(!arsenalDev({qa:true, search:''}).enabled('arsenal'), 'unnamed QA keeps a dev Arsenal off');
check(!arsenalDev({qa:true, search:'?flags=fuel-run'}).enabled('arsenal'), 'requesting another switch does not enable a dev Arsenal');
check(arsenalDev({qa:true, search:'?flags=arsenal'}).enabled('arsenal'), 'explicit private QA enables a dev Arsenal');
check(createFeatureFlags({storage:null, qa:false, search:''}).enabled('arsenal'), 'the released catalog has Arsenal on');

console.log(`Feature switches: ${checks} state, QA, persistence and override checks passed.`);

assert.equal(FEATURE_STATES['arena-tricks'], 'dev');
assert.equal(createFeatureFlags({storage:null,qa:false,search:'?flags=arena-tricks'}).enabled('arena-tricks'), false);
assert.equal(createFeatureFlags({storage:null,qa:true,overrides:{'arena-tricks':true}}).enabled('arena-tricks'), true);
