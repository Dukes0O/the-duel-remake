import {CIRCUIT_MANIFESTS} from './circuit-manifests.js';

// Each new player feature starts here. A switch goes on when Claude decides it,
// after the release gate in docs/HOW_WE_WORK.md section 6.
export const FEATURE_STATES = Object.freeze({
  'fight-hit-feel': 'dev',
  'raider-flight-seen': 'dev',
  'raider-flight': 'on', // RACE-RAIDERS-FLY: Kyle's over-the-top knockdowns.
  // GEAR-FIND: the yard's Things to try, every weapon listed in the Armory, locked modes shown with their rank (Kyle, 5 November 2026, for Gratian).
  'gear-find': 'on',
  'seeker-rockets': 'on',
  'convoy-raid': 'on',
  tollkeeper: 'on',
  blackiron: 'on',
  'warlord-cards': 'on',
  'arsenal-wave3': 'on',
  'career-backup': 'dev', 'hidden-road': 'on',
  'fuel-run': 'on', 'bounty-hunt': 'on', arsenal: 'on', 'salt-flats': 'on',
  'crew-gear': 'on', 'fight-voices': 'on', 'cpu-crews': 'on', 'ambush-alley': 'on', gunn: 'on',
  // Phase 4 (docs/CIRCUITS.md): racing a full field in a Grand Prix.
  'tyre-slip': 'dev',
  // Engines that pull like real ones (docs/DRIVING_LESSONS.md 12.5): the pull follows revs and the gear. Off in the game.
  'engine-curve': 'dev',
  'driving-lessons': 'on',
  'lap-choice': 'on', 'snowmen': 'on', yeti: 'on', 'rival-voices': 'dev',
  'grand-prix': 'on', 'cpu-racecraft': 'on', 'grand-prix-career': 'on', 'snow-world': 'dev',
  // Phase 4 circuits (docs/CIRCUITS.md): road layouts only until Codex finishes each.
  ...Object.fromEntries(CIRCUIT_MANIFESTS.map(manifest => [manifest.flag, manifest.state])),
  // The Deep (docs/THE_DEEP.md): the hidden underwater world. Released 25 October 2026.
  'the-deep': 'on',
  'deep-vasca': 'dev',
  // The helicopter (docs/HELICOPTER.md): Kestrel One, H1 First flight. Released 14 October 2026.
  helicopter: 'on',
  'heli-real-mode': 'dev',
  // H2 Fire (docs/HELI_FIRE.md): forest fires, the bucket and burnt courses. Works only with the helicopter on.
  // Released 15 October 2026.
  'forest-fire': 'on',
  // Earned cars and medal sheets (docs/EARNED_CARS.md). Released 3 November 2026.
  'earned-cars': 'on',
  'nissan-skyline': 'on',
  // H4 Rescue (docs/HELI_RESCUE.md): rescues in the mission engine. Released 26 October 2026; works only with the helicopter on.
  rescue: 'on',
  // H3 Wildlife (docs/HELI_WILDLIFE.md): animals beside the road, and the wildlife count when the helicopter is on. Released 3 November 2026.
  wildlife: 'on',
  // WILD-HIT (docs/HELI_WILDLIFE.md 3.5): cars knock animals down into a heap with a blood stain (Kyle, 19 November 2026). Drawing only.
  'wildlife-hits': 'dev',
  // WILD-PLENTY (docs/HELI_WILDLIFE.md 3.6): more animals beside every course, and now and then a deer or another animal
  // that crosses the road for the driver to dodge or hit (Kyle, 6 December 2026). Off in the game.
  'wildlife-plenty': 'dev',
  // H3 Skins (docs/HELI_WILDLIFE.md): mission skins, gear, dirt and the wash. Released 3 November 2026; works only with the helicopter on.
  // Named heli-skins, not heliSkins as the packet says: switch names are lower case with hyphens.
  'heli-skins': 'on',
  // Pilot ranks, flight log and rank paints. Released 26 October 2026.
  'heli-logbook': 'on',
  // H5 Heli-skiing (docs/HELI_SKIING.md): the ski rules, runs and drops. Released 26 October 2026; works only with the helicopter on and Summit Run owned.
  'heli-skiing': 'on',
  // The Lab (docs/LAB.md): lessons, upgrades and their save field. Off in the game.
  lab: 'on',
  'lab-2': 'on',
  // Lab tuning (docs/LAB.md 5): the Tune page and its physics, a separate switch so the race feel is judged alone.
  'lab-tuning': 'on',
  // LAB-CLASSROOM: lessons rebuilt as a classroom with Brian as tutor (the pendulum first). On in the game (Kyle, 31 October 2026: no Preview step).
  'lab-classroom': 'on',
  // The pilot's map (docs/PILOT_MAP.md): the place table, regions, fuel pads and the new cruise legs. Released 28 October 2026; works only with the helicopter on.
  'pilot-map': 'on',
  // MENU-FRONT-DOOR: the main menu as a front door (Drive card, Next up, eight doors). Off in the game until Kyle has tried it.
  'menu-front-door': 'dev',
  // MENU-NEXT-UP: a Next up line under the masthead of the old menu and NEW tags on buttons that already exist. Moves nothing else on the menu. On in the game since 10 November 2026 (rule 18, no Preview step); the front door keeps its own line.
  'menu-next-up': 'on',
  // STORY-KOGANE-SCREENS: the Kogane Invitation story (docs/story/kogane-invitation.md). Off in the game; also needs Kogane Pass and its Night version, the Nissan Skyline, the helicopter, the pilot's map and driving lessons.
  'kogane-invitation': 'on',
  // WATER-FINISH: The Water Road, the Wasteland story (docs/story/wasteland-water-road.md). On in the game (1 November 2026, no Preview step); also needs the Hidden Road, the Scrapdome and the warlord cards.
  'water-road': 'on',
  // The Dig stays off until its play pass.
  'the-dig': 'dev',
  'controls-setup': 'dev',
  'control-courses': 'dev',
  belt: 'dev',
  // Everburn story screens and Scablands jobs, retired. Off for players since 14 November 2026; on 8 December 2026 Kyle asked for the jobs to be removed (docs/board/cards/RETIRED-EVERBURN-REMOVE.md). The current story is docs/story/five-cold-nights.md.
  'story-everburn': 'dev',
  'road-riders': 'dev',
  // Five Cold Nights and the shared Wasteland ledger.
  'story-choices': 'dev', 'story-day-3': 'dev', 'story-day-4': 'dev', 'story-night-5': 'dev',
  // MISSION-BOARD-RULES: Tin Town notes and the shared Yard list; off for players.
  'mission-board': 'dev',
  'save-points': 'dev',
  'people-harm': 'dev',
  // RUN-GAS (docs/board/cards/RUN-GAS.md): the gas run and the Ash Men's feud. Today it is reached through the retired Everburn and needs story-everburn; the gas run stays when those jobs go. Off for players since 14 November 2026.
  'scablands-runs': 'dev',
  // SCABLANDS-LAND, "Kyle on realism": the realism trial on the Scablands (light and air first, then photographed surfaces, then things at every size). Off in the game.
  'scablands-realism': 'dev',
  // The Iron Line, its train and the Dry Dam in the open Scablands.
  'iron-line': 'dev',
  // SHIPS-SCENE: Deck Town's ships, lighthouse and level ground in the open Scablands.
  'deck-town': 'dev',
  // FAR-RAIN: rain on the far side of The Teeth (docs/story/the-far-side.md), drawing and sound only. One switch per
  // region with rain (src/render/rain-regions.js). Off in the game; no released course ever uses it.
  'far-rain': 'dev',
  // FAR-JOBS-1: the first three Far Side jobs. Pure rules first; story integration follows.
  'far-jobs': 'dev',
  // FAR-REGION: the Far Side as a region through the tunnel under The Teeth (docs/board/cards/FAR-REGION.md), and the dev
  // drive there from the yard. Off in the game; with it off the Scablands and every replay are as they were.
  'far-side-open': 'dev',
  // The stand-alone town screen (docs/WASTELAND_TOWN.md) is gone (TOWN-SCREEN-REMOVE). This switch still gates the parts that
  // had no switch of their own: the lent job vehicle (jobForRun), the outposts and Vane site walks, the town trucks' models and
  // the town's sound cues. It goes when each of them has its own.
  'wasteland-town': 'dev',
  // TOWN-SWITCH-SPLIT: the garage's Wasteland paint finishes, bought with scrap. They had the town's switch before.
  'wasteland-paints': 'dev',
  'wasteland-cars': 'dev',
  'ash-vehicles': 'dev',
  // WEAPON-WATER-CANNON: the water cannon as a car weapon, offered in the Armory once your town has a Fire Station
  // (docs/ARSENAL.md, src/arsenal/water-cannon.js). The fire truck's own cannon comes with wasteland-town. Off in the game.
  'water-cannon': 'dev',
  // Show Night is on for players (Kyle, 21 November 2026: "I'd like to get this monster nights pushed to the main game").
  'titan-bowl': 'on',
  // BOWL-REX-3: the Scrapasaurus's eye beam and bombs the hook can send back. Off, night five's fight is as released.
  'bowl-rex-3': 'dev',
  // BOWL-INSANE-MODE: Show Night's insane mode (round 3: the tow, the missile, the replay of a hit and the fireworks).
  // Off, Show Night plays as released and shows no switch.
  'bowl-insane': 'dev',
  'arena-tricks': 'dev',
  // WARLORD-NINE: Magnus the Magnet, the ninth warlord (docs/SCRAPDOME.md), after Baron Blackiron; chapter 9 of the Water Road. On in the game (2 November 2026, no Preview step).
  'warlord-nine': 'on',
  // HOME-GROUND-1: the player's own ground beside Tin Town, fenced by hand in the open Scablands (docs/HOME_GROUND.md).
  'home-ground': 'dev',
  'under-the-wall': 'dev', // Ratchet's ground; also requires home-ground.
  // ARCADE-CABINET-1: the cabinet in Odessa's forge shed and its game, Hold the Wall, paid in scrap. Needs story-choices
  // for the sheds. Off in the game until Claude has played it.
  'tin-town-arcade': 'dev',
  // ARCADE-CABINET-MENDS: arcade games whose registry line says reach 'preview' (docs/ARCADE.md, "How a new game
  // waits"): on only in Preview, so a new game stands only there until Claude has played it.
  'arcade-preview': 'dev',
  // RADIO-GOODS: the radio's loads (docs/story/the-radio.md): eggs, water, fuel and parts carried in the car and on the
  // flatbed in the open land. Needs story-choices; the shed and tank taps also need home-ground.
  'scablands-radio': 'dev',
});
export const EXPERIMENTAL_KEY = 'duel_experimental_v1';

const states = new Set(['dev', 'beta', 'on']);
const validName = name => /^[a-z][a-z0-9-]*$/.test(name);
const browserStorage = () => {
  try { return globalThis.localStorage ?? null; } catch { return null; }
};
const browserSearch = () => {
  try { return globalThis.location?.search ?? ''; } catch { return ''; }
};
const qaBuild = () => Boolean(import.meta.env?.DEV ||
  (typeof __DUEL_QA__ !== 'undefined' && __DUEL_QA__));

export function createFeatureFlags({
  catalog = FEATURE_STATES,
  storage = browserStorage(),
  search = browserSearch(),
  qa = qaBuild(),
  overrides = {},
} = {}) {
  for (const [name, state] of Object.entries(catalog)) {
    if (!validName(name) || !states.has(state)) throw new Error(`Invalid feature switch: ${name}`);
  }
  const names = Object.keys(catalog);
  const requested = new Set();
  if (qa) {
    for (const value of new URLSearchParams(search).getAll('flags')) {
      for (const name of value.split(',')) if (Object.hasOwn(catalog, name.trim())) requested.add(name.trim());
    }
  }
  let experimental = false,initialized=false;
  function readExperimental(){
    if(!initialized){initialized=true;try { experimental = storage?.getItem(EXPERIMENTAL_KEY) === 'true'; } catch {}}
    return experimental;
  }

  return {
    state(name) { return Object.hasOwn(catalog, name) ? catalog[name] : null; },
    enabled(name) {
      if (!Object.hasOwn(catalog, name)) return false;
      if (Object.hasOwn(overrides, name)) return overrides[name] === true;
      const state = catalog[name];
      if (state === 'on') return true;
      if (state === 'beta') return readExperimental() || qa && requested.has(name);
      return qa && requested.has(name);
    },
    experimental() { return readExperimental(); },
    setExperimental(enabled) {
      initialized=true;experimental = enabled === true;
      let saved = false;
      try { storage?.setItem(EXPERIMENTAL_KEY, String(experimental)); saved = !!storage; } catch {}
      return { enabled: experimental, saved };
    },
    betaFeatures() { return names.filter(name => catalog[name] === 'beta'); },
  };
}

// The singleton follows the storage facade installed after migration.
export const featureFlags = createFeatureFlags({storage:{
  getItem:key=>browserStorage()?.getItem(key),
  setItem:(key,value)=>browserStorage()?.setItem(key,value),
}});
