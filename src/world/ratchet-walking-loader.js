import {featureFlags} from '../feature-flags.js';

let loading, install;
export function prepareRatchetWalking(flags = featureFlags) {
  if (!['story-choices','home-ground','under-the-wall'].every(id => flags.enabled(id))) return Promise.resolve(false);
  return loading ??= import('./ratchet-walking.js').then(module => {
    install = module.installRatchetWalking;
    return true;
  }).catch(error => { loading = undefined; throw error; });
}

export function installRatchetWalking(grid, job, closed) {
  if (!install) return false;
  install(grid, job, closed);
  return true;
}
