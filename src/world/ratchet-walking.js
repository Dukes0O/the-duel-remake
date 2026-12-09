import {createSolidGrid} from './scablands-solids.js';
import {stageOf} from './open/open-record.js';
import {missingTownThings} from './open/wall-town-missing.js';
import {dunkChairPlace} from './open/wall-town-people-rule.js';
import {RATCHET_WALK} from './ratchet-walk-outlines.js';

let measured;
function ratchetGrid() {
  if (measured) return measured;
  const rows = [];
  for (const [walkState, packed] of Object.entries(RATCHET_WALK)) {
    const crate = /^ratchet\/show-night-box\/firework-crate-(\d+)$/.exec(walkState);
    const ownerId = crate ? 'ratchet/show-night-box/firework-stack-' + Math.floor((Number(crate[1]) - 1) / 4) : walkState;
    for (let i=0;i<packed.length;i+=6) {
      const [west,bottom,north,east,top,south] = packed.slice(i,i+6);
      rows.push({id:'ratchet-walk/'+walkState+'/'+i, ownerId, walkState, kind:'walk-cell',
        shape:'box', heading:0, x:(east+west)/2000, z:(south+north)/2000, halfX:(east-west)/2000, halfZ:(south-north)/2000,
        minY:bottom/1000, y:bottom/1000, maxY:top/1000, height:(top-bottom)/1000, verticalClearance:true});
    }
  }
  return measured = createSolidGrid(rows,null,2);
}

export function installRatchetWalking(grid, job, initialClosed) {
  const cells = ratchetGrid();
  const empty = {near:()=>[]}, replaced = ()=>false;
  const seated = dark => {
    const {origin} = job.wallTown ?? job.open?.wallTown ?? {}, at = dunkChairPlace(dark);
    if (!origin) return false;
    const x = origin.x + at.x, z = origin.z + at.z;
    return (grid.walkPeople ?? []).some(person => person.kind === 'person' && Math.hypot(person.x - x, person.z - z) < 1.1);
  };
  let priorKept, priorAsks, missing = new Set();
  const walking = {contains(point) {
    const site = job.wallTown?.clearing;
    return !!site && Math.hypot(point.x - site.x, point.z - site.z) <= site.radius;
  }, near(...args) {
    const nearby = cells.near(...args);
    if (!nearby.length) return nearby;
    const world = job.open?.world ?? job.definition.open.world;
    const visit = job.open?.parts?.people?.townVisit;
    const {kept,asks} = world.open.wallTown ?? {};
    if (kept !== priorKept || asks !== priorAsks) {
      missing = missingTownThings(kept, asks);
      priorKept = kept;
      priorAsks = asks;
    }
    // A kept door held open for a town person passing through it (townDoorHeld in wall-town-people-rule.js).
    const held = job.open?.parts?.people?.doorsHeld;
    const nestPresent = job.open?.parts?.sites?.marketSites !== false && stageOf(world,'rats-nest') === 'den';
    const dark = (job.open?.parts?.sites?.partOfDay ?? 'day') === 'dark';
    return nearby.filter(s => {
      const id = s.walkState;
      if (id === 'gate-latch') return visit?.chainClosed ?? initialClosed;
      if (id === 'pen-chair') return !!visit?.notice?.bell?.inPen;
      if (id === 'nest') return nestPresent;
      // Dunk's chair stands at his post until dark and against the armoury wall in the dark (dunkChairPlace). Whoever
      // sits in it, Dunk or the guard who keeps his post, is solid himself, and the chair gives way to anyone within
      // 1.1 m of its middle, so that he can sit down in it and get up.
      if (id === 'dunk-chair') return !dark && !seated(false);
      if (id === 'dunk-chair/dark') return dark && !seated(true);
      if (id.endsWith('/panel')) return !kept?.openings?.[id.slice(0,-6)] && !held?.includes(id.slice(0,-6));
      return !missing.has(id);
    });
  }};
  grid.setOpenWalking('ratchet',walking,replaced);
  // The car retains its gate, closed sheets, Dunk's chair and lamp and the original Nest hulls.
  for (const id of ['ratchet/kept','ratchet/gate-chain','ratchet/dunk-post','rats-nest']) grid.setOpenWalking(id,empty,replaced);
  return true;
}
