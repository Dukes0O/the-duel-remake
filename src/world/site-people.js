import {advanceCampCast} from './camp-people.js';
import {createStoryPeople} from './jobs/story-people.js';
import {CAMP_SITES} from './open/content/sites.js';
import {campPeople} from './open/content/people-sites.js';
import {flagPeople} from './open/content/somebody-elses-flag-places.js';
import {hasSiteServices, sitePosition} from './open/site-rule.js';
import {stageOf} from './open/open-record.js';
import {advanceOutpostCast} from './neighbours/outpost-people.js';

const nearby = (here, at) => Math.hypot(here.x-at.x,here.z-at.z) < 100;

export function stepSitePeople(job, here, onFoot, dt, {camps, outposts}) {
  if (!camps && !outposts && !job.hadSitePeople) return;
  const actors = [];
  const open = job.open;
  if (camps && open?.parts.sites?.marketSites) {
    const {world} = open;
    for (const site of CAMP_SITES) {
      const origin = sitePosition(site.id,world.open.landSeed);
      if (!nearby(here,origin) || !hasSiteServices(stageOf(world,site.id))) continue;
      const away = new Set(flagPeople(world).map(p=>p.id));
      job.solidGrid.enableWalking();
      const cast=advanceCampCast(job,site.id,origin,campPeople(site.id).filter(p=>!away.has(p.id)),dt);
      if(onFoot)actors.push(...cast);
    }
  }
  if (outposts && job.definition.layout?.outposts) {
    job.siteCast ??= new Map();
    for (const post of job.definition.layout.outposts.outposts) {
      if (!nearby(here,post)) continue;
      let cast = job.siteCast.get(post.id);
      if (!cast) {
        cast = createStoryPeople(post.people.map(p=>({id:p.id,figure:p.figure,position:p.home,yaw:p.yaw})));
        job.siteCast.set(post.id,cast);
      }
      advanceOutpostCast(cast,post,job.solidGrid,onFoot ? null : here,dt);
      if (onFoot) actors.push(...cast);
    }
  }
  if (actors.length || job.hadSitePeople) job.solidGrid.setSitePeople(actors);
  job.hadSitePeople = actors.length > 0;
}
