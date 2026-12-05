import {featureFlags} from '../feature-flags.js';

let data, loading;
export let marketDay, marketRules;
const marketReaders = [];
export function onMarketReady(install) {
  if (data) install(marketDay, marketRules);
  else marketReaders.push(install);
}
export function prepareScablandsStory(flags = featureFlags) {
  if (!flags.enabled('story-choices')) return Promise.resolve(false);
  return loading ??= import('./scablands-story-data.js').then(module => {
    data = module;
    ({marketDay, marketRules} = module);
    for (const install of marketReaders.splice(0)) install(marketDay, marketRules);
    return true;
  }).catch(error => { loading = undefined; throw error; });
}

export function installHomeWalking(grid, home, state) { data?.installHomeWalking(grid, home, state); }
export function installWalkingTown(grid, job) { data.installWalkingTown(grid, job); }
export function night2Walking() { return data.night2Walking(); }
