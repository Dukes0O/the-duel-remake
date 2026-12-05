import {featureFlags} from '../feature-flags.js';

export const siteWalkData = {};
const families = [
  ['story-choices','camps',()=>import('./camps-site-walk.js')],
  ['wasteland-town','outposts',()=>import('./outposts-site-walk.js')],
  ['deck-town','ships',()=>import('./ships-site-walk.js')],
  ['iron-line','iron',()=>import('./iron-site-walk.js')],
];
export function prepareSitesWalking(flags = featureFlags) {
  return Promise.all(families.filter(([flag])=>flags.enabled(flag)).map(async ([,key,load])=>{
    siteWalkData[key] = (await load()).default;
  }));
}
