import {featureFlags} from '../feature-flags.js';

export const siteWalkData = {};
const families = [
  ['story-choices','openland',()=>import('./openland-site-walk.js')],
  ['story-choices','camps',()=>import('./camps-site-walk.js')],
  ['wasteland-town','outposts',()=>import('./outposts-site-walk.js')],
  ['wasteland-town','vane',()=>import('./vane-site-walk.js')],
  ['deck-town','ships',()=>import('./ships-site-walk.js')],
  ['iron-line','iron',()=>import('./iron-site-walk.js')],
];
export function prepareSitesWalking(flags = featureFlags) {
  const enabled = families.filter(([flag]) => flags.enabled(flag));
  const loads = enabled.map(async ([,key,load]) => { siteWalkData[key] = (await load()).default; });
  if (enabled.length) loads.push(
    import('./ridge-site-walk.js').then(module => { siteWalkData.ridge = module.default; }),
    import('./crossings-site-walk.js').then(module => { siteWalkData.crossings = module.default; }),
    import('./tin-town-walk-outlines.js').then(module => { siteWalkData.townWalk = module.TIN_TOWN_WALK; }),
    import('./night-site-walk.js').then(module => { siteWalkData.night = module.default; }),
    import('./barricades-site-walk.js').then(module => { siteWalkData.barricades = module.default; }),
    import('./braziers-site-walk.js').then(module => { siteWalkData.braziers = module.default; }),
    import('./shelter-site-walk.js').then(module => { siteWalkData.shelter = module.default; }),
    import('./yard-site-walk.js').then(module => { siteWalkData.yard = module.default; }),
    import('./mast-site-walk.js').then(module => { siteWalkData.mast = module.default; }),
    import('./boneyard-site-walk.js').then(module => { siteWalkData.boneyard = module.default; }),
    import('./everburn-site-walk.js').then(module => { siteWalkData.everburn = module.default; }),
  );
  return Promise.all(loads);
}
