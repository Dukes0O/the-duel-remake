import {createStoryPeople, advanceStoryPeople, STORY_FIGURES} from './jobs/story-people.js';
import {CAMP_SITES} from './open/content/sites.js';
import {campPeople} from './open/content/people-sites.js';
import {flagPeople} from './open/content/somebody-elses-flag-places.js';
import {hasSiteServices, residentPose, sitePosition} from './open/site-rule.js';
import {stageOf} from './open/open-record.js';
import {personBrain, thinkPerson} from '../town/outpost-people.js';
import {scablandsSurfaceHeightAt} from './scablands-ground.js';

const nearby = (here, at) => Math.hypot(here.x-at.x,here.z-at.z) < 100;

export function stepSitePeople(job, here, onFoot, dt, {camps, outposts}) {
  const actors = [];
  const open = job.open;
  if (camps && onFoot && open?.parts.sites?.marketSites) {
    const {world} = open;
    for (const site of CAMP_SITES) {
      const origin = sitePosition(site.id,world.open.landSeed);
      if (!nearby(here,origin) || !hasSiteServices(stageOf(world,site.id))) continue;
      const away = new Set(flagPeople(world).map(p=>p.id));
      for (const person of campPeople(site.id)) {
        if (away.has(person.id)) continue;
        const profile = STORY_FIGURES[person.figure];
        const pose = residentPose(person,world,open.parts.sites,profile.pace);
        actors.push({id:person.id,position:pose.position,radius:profile.radius,height:profile.height});
      }
    }
  }
  if (outposts && job.definition.layout?.outposts) {
    job.siteCast ??= new Map();
    for (const post of job.definition.layout.outposts.outposts) {
      if (!nearby(here,post)) continue;
      let cast = job.siteCast.get(post.id);
      if (!cast) {
        cast = createStoryPeople(post.people.map(p=>({id:p.id,figure:p.figure,position:p.home,yaw:p.yaw})));
        cast.forEach((actor,i)=>{actor.brain = personBrain(post.people[i],actor);});
        job.siteCast.set(post.id,cast);
      }
      for (const actor of cast) thinkPerson(actor.brain,onFoot ? null : here,dt);
      advanceStoryPeople(cast,dt,scablandsSurfaceHeightAt);
      if (onFoot) actors.push(...cast);
    }
  }
  if (actors.length || job.hadSitePeople) job.solidGrid.setSitePeople(actors);
  job.hadSitePeople = actors.length > 0;
}
