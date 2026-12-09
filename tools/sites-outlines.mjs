import {cutOpenLand} from './open-land-outlines.mjs';
import {writeFileSync} from 'node:fs';
import {FIGHTER_RULES} from '../src/onfoot.js';
import {Box3, BoxGeometry, Group, Mesh, Vector3} from 'three';
import {loadGeometry, loadShipsArt, walkingOutline} from './world-outlines.mjs';
import {compactWalkRows} from './tin-town-outlines.mjs';
import {createTownModelKit} from '../src/world/neighbours/view/town-world-models.js';
import {OUTPOSTS_WORLD, OUTPOST_FENCE, OUTPOST_MODEL} from '../src/world/neighbours/content/outposts-world.js';
import {VANE_MODEL, VANE_PIECES} from '../src/town/content/vane-world.js';
import {createCrossings,createStepsWay} from '../src/world/scablands-draw.js';
import {riverDepthAt,riverGorgeDepthAt} from '../src/world/scablands-regions.js';
import {createIronLineScene} from '../src/world/iron-line-scene.js';
import {IRON_BRIDGE, IRON_DAM, ironBridgeDeckAt, ironLineTerrainHeightAt} from '../src/world/iron-line-layout.js';
import {getScablandsIronLine, getScablandsDeckTown, setScablandsIronLine, setScablandsDeckTown,
  scablandsSurfaceHeightAt as surface} from '../src/world/scablands-ground.js';
import {shipsFloorsAt, SHIPS_BOAT_HOME, SHIPS_LADDERS} from '../src/world/ships-layout.js';
import {CAMP_SITES} from '../src/world/open/content/sites.js';
import {siteLook} from '../src/world/open/site-view.js';
import {createEverburnProps} from '../src/world/everburn-props.js';
import {BONEYARD_WRECKS} from '../src/world/boneyard-wrecks.js';
import {arrangeWrecks, radioMast, removeBoneyardGround, SCABLANDS_ASSETS} from '../src/world/scablands-scene.js';
import {LAND} from '../src/world/scablands-names.js';
import {createYard} from '../src/world/scablands-yard-look.js';
import {barricadeShape} from '../src/world/ash-men-look.js';
import {BARRICADE_LENGTH} from '../src/world/jobs/barricade.js';
import {createAshBanks, createNight1Bridge} from '../src/world/night-1-bridge.js';
import {TIN_TOWN_GATE} from '../src/world/tin-town-gate.js';
import {createBraziers} from '../src/world/ember-pot.js';
import {saltLeanToShape} from '../src/world/salt-lean-to-look.js';
import {SALT_RIDERS} from '../src/world/jobs/ember-rule.js';
import {EVERBURN_JOBS} from './fixtures/everburn-parts.mjs';

// Keep each drawing's placement, including rotation, and store millimetres relative to its owner.
// Flat supports are sampled by the ground/deck solver. Thin walls keep their actual face bounds.
function measure(root, origin, floor, fitJamb, jambDivisions) {
  root.updateWorldMatrix(true,true);
  const packed = [], heights = new Map();
  function levels(x,z) {
    const key = x + ',' + z;
    if (!heights.has(key)) heights.set(key, floor(x,z));
    return heights.get(key);
  }
  root.traverseVisible(node => {
    if (!node.isMesh || node.userData.walkThrough) return;
    const part = new Mesh(node.geometry, node.material);
    part.matrixAutoUpdate = false;
    part.matrix.copy(node.matrixWorld);
    part.matrix.elements[12] -= origin.x;
    part.matrix.elements[13] -= origin.y;
    part.matrix.elements[14] -= origin.z;
    const bounds = new Box3().setFromObject(part,true);
    const lo = bounds.min.toArray(), hi = bounds.max.toArray();
    for (const [,x0,y0,z0,x1,y1,z1] of compactWalkRows(walkingOutline(part,levels,{fitJamb,jambDivisions,fillInterior:!node.userData.walkShell}).rows)) {
      const a = [x0,y0,z0].map((v,i)=>Math.floor(1000*Math.max(v/4,lo[i])));
      const b = [x1,y1,z1].map((v,i)=>Math.ceil(1000*Math.min(v/4,hi[i])));
      if (a.every((v,i)=>v<=b[i])) packed.push(...a,...b);
    }
  });
  // The emitted integer table spells zero as 0, including a face rounded up from just below zero.
  return packed.map(millimetres => millimetres + 0);
}
const zero = {x:0,y:0,z:0};
async function ridge(rows) {
  const place = LAND.place('ridge');
  const base = surface(place.x,place.z);
  const model = (await loadGeometry(SCABLANDS_ASSETS.kit)).scene;
  model.rotation.y = LAND.table.indexOf(place) % 4 * Math.PI / 2;
  model.traverse(mesh => {
    if (mesh.name === 'side-job-flag-weathered-cloth' || mesh.name === 'flag-stitch-strip')
      mesh.userData.walkThrough = 'The pennant and its stitched patch are cloth. The pole and bracket are steel.';
  });
  rows.ridge = measure(model,zero,(x,z)=>surface(place.x+x,place.z+z)-base);
}

async function everburn(rows) {
  const place = LAND.place('everburn');
  const base = surface(place.x,place.z);
  const groundAt = (x,z) => surface(place.x+x,place.z+z)-base;
  const [well,kit] = await Promise.all([SCABLANDS_ASSETS.everburn,SCABLANDS_ASSETS.kit].map(loadGeometry));
  well.scene.rotation.y = LAND.table.indexOf(place) % 4 * Math.PI / 2;
  well.scene.traverse(node => {
    if (/flame/i.test(node.name)) node.userData.walkThrough = 'The scene removes the model flames and draws fire and smoke as effects.';
  });
  rows['everburn/well'] = measure(well.scene,zero,groundAt);
  const props = createEverburnProps(kit.scene,{groundAt});
  for (const [i,prop] of props.children.entries()) {
    const kind = prop.name.slice('Everburn prop: '.length);
    rows['everburn/'+(i+1)+'-'+kind] = measure(prop,zero,groundAt);
  }
}

async function boneyard(rows) {
  const place = LAND.place('boneyard'), base = surface(place.x,place.z);
  const groundAt = (x,z) => surface(place.x+x,place.z+z)-base;
  const full = new Group(), model = (await loadGeometry(SCABLANDS_ASSETS.boneyard)).scene;
  removeBoneyardGround(model);
  model.rotation.y = LAND.table.indexOf(place) % 4 * Math.PI / 2;
  full.add(model);
  const wrecks = arrangeWrecks(full,model,place,base);
  for (const wreck of BONEYARD_WRECKS) {
    const pivot = wrecks.find(group => group.name === wreck.part+' on the ground');
    if (!pivot) throw Error('Missing Boneyard aircraft '+wreck.part);
    // These GLB groups contain separate bent sheets around open air, including the cabin.
    pivot.traverse(mesh => {
      if (/_fuselage_|_wings_|_tail_/i.test(mesh.name)) mesh.userData.walkShell = true;
    });
    rows['boneyard/'+wreck.id] = measure(pivot,zero,groundAt);
  }
  rows['boneyard/scrap'] = measure(model,zero,groundAt);
}

function mast(rows) {
  const at = LAND.place('iron-line'), pole = radioMast(new Group());
  // The scene fixes the mast at world y=0. Both the plain and graded rail bed meet its foot.
  const groundAt = (dx,dz) => {
    const x = at.x+dx, z = at.z+dz, plain = surface(x,z);
    return [plain,ironLineTerrainHeightAt(x,z,plain)];
  };
  // Resolve the narrow clearance along the eight faces inside the old metre-radius car post.
  rows['iron-line/mast'] = measure(pole,{x:at.x,y:0,z:at.z},groundAt,()=>8);
}

function crossings(rows) {
  const plainAt = (x,z) => surface(x,z)+riverDepthAt(x,z);
  const members = new Map();
  const scene = createCrossings({plainAt,readParts:(id,parts,deckCount)=>members.set(id,{parts,deckCount})});
  try {
    for (const {mesh,crossing} of scene.made) {
      const {id,x,z} = crossing;
      const {parts,deckCount} = members.get(id);
      const deck = new Box3();
      for (const piece of parts.slice(0,deckCount)) {
        piece.computeBoundingBox();
        deck.union(piece.boundingBox);
      }
      // A foot spans the five-centimetre plank seams. Keep the outside edges and pitch of the drawn tops.
      const corner = (x,z) => new Vector3(x,deck.max.y,z).applyMatrix4(mesh.matrixWorld);
      const a = corner(deck.min.x,deck.min.z), b = corner(deck.min.x,deck.max.z);
      const c = corner(deck.max.x,deck.max.z), d = corner(deck.max.x,deck.min.z);
      rows['support/'+id] = [a,b,c,a,c,d].flatMap(v=>[v.x-x,v.y,v.z-z].map(n=>Math.round(n*1000)));
      // Cut in the road axes to preserve long, narrow rails without a staircase of world-axis boxes.
      // The packed support edge a->b restores the same heading when the walking cells are placed.
      const heading = mesh.rotation.y, cs = Math.cos(heading), sn = Math.sin(heading);
      const pitch = mesh.rotation.x;
      const heightAt = along => mesh.position.y+(deck.max.y-along*Math.sin(pitch))/Math.cos(pitch);
      const floor = (across,along) => {
        const wx=x+cs*across+sn*along, wz=z-sn*across+cs*along;
        return [plainAt(wx,wz)-riverGorgeDepthAt(wx,wz),heightAt(along)];
      };
      const group = new Group();
      group.position.y = mesh.position.y;
      group.rotation.x = mesh.rotation.x;
      for (const piece of parts.slice(deckCount)) group.add(new Mesh(piece));
      rows[id] = measure(group,zero,floor);

      // The top is a support plane. At the banks the underside also meets a walker's head.
      // Cap each underside box below the tilted top across the whole footprint of a standing person.
      group.clear();
      for (const piece of parts.slice(0,deckCount)) group.add(new Mesh(piece));
      const slab = measure(group,zero,floor);
      const radius = FIGHTER_RULES.radius*(Math.abs(cs)+Math.abs(sn));
      for (let i=0;i<slab.length;i+=6) {
        const [x0,y0,z0,x1,y1,z1] = slab.slice(i,i+6);
        const cap = Math.floor(1000*Math.min(heightAt(z0/1000-radius),heightAt(z1/1000+radius)))-1;
        if (y0<cap) rows[id].push(x0,y0,z0,x1,Math.min(y1,cap),z1);
      }
    }
  } finally {scene.dispose();}
  const steps = createStepsWay({plainAt,readMarkers:parts=>{
    const at = LAND.at('the-steps'), group = new Group();
    for (const piece of parts) group.add(new Mesh(piece));
    rows['the-steps'] = measure(group,{...at,y:0},(x,z)=>surface(at.x+x,at.z+z));
  }});
  steps.dispose();
}

// The yard is drawn at the land's origin, on the ground's own height, and measured the same way.
function yard(rows) {
  const at = LAND.yard, scene = createYard({heightAt:(x,z)=>surface(at.x+x,at.z+z)});
  scene.position.set(at.x,0,at.z);
  scene.traverse(node => {
    if (node.name === 'Yard name plate') node.userData.walkThrough = 'The plate hangs on the gate truss, well above a person.';
  });
  rows.yard = measure(scene,{x:at.x,y:0,z:at.z},(x,z)=>surface(at.x+x,at.z+z));
}

// The salt riders' lean-to stands level on the ground under its middle, where Hot Delivery's step puts it.
function shelter(rows) {
  const at = EVERBURN_JOBS.find(job => job.id === 'everburn-hot-delivery').steps[0].saltPost.position;
  const base = surface(at.x,at.z);
  const lean = new Mesh(saltLeanToShape({halfX:SALT_RIDERS.shelterHalfX, halfZ:SALT_RIDERS.shelterHalfZ,
    postWidth:SALT_RIDERS.shelterPostWidth, height:SALT_RIDERS.shelterHeight, roofWidth:SALT_RIDERS.shelterRoofWidth,
    roofDepth:SALT_RIDERS.shelterRoofDepth, roofSlope:SALT_RIDERS.shelterRoofSlope}));
  rows.shelter = measure(lean,zero,(x,z)=>surface(at.x+x,at.z+z)-base);
  lean.geometry.dispose();
}

// A brazier stands on level ground at each scoop place. The flame, light, sparks and smoke are marked in its own drawing.
function braziers(rows) {
  const set = createBraziers(1);
  try {
    set.group.visible = true;
    rows.brazier = measure(set.group.children[0],zero,()=>0);
  } finally {set.dispose();}
}

// The Ash Men's barricade as the scene hangs it: the standing drawing is fitted to the solid's depth, and the rig is scaled to the
// barrier's own half width, height and half depth (a Hot Delivery or Bess barrier is 6 by 2 by 0.7; Day 3 reuses 4 by 1.5 by 2).
// Cut in the rig's own frame, level; the grid turns it by the barrier's heading plus a half turn.
function barricades(rows) {
  const sizes = {scrap:[6,2,.7], 'scrap-low':[4,1.5,2]};
  for (const [name,[halfWidth,height,halfDepth]] of Object.entries(sizes)) for (const seed of [1,2]) for (const burnt of [false,true]) {
    const geometry = barricadeShape({length:BARRICADE_LENGTH,height:2,depth:1.4,seed,burnt});
    if (!burnt) {
      geometry.computeBoundingBox();
      const box = geometry.boundingBox;
      geometry.translate(0,0,-(box.min.z+box.max.z)/2);
      geometry.scale(1,1,1.4/(box.max.z-box.min.z));
    }
    const rig = new Group(), mesh = new Mesh(geometry);
    rig.add(mesh);
    rig.scale.set(halfWidth/6,height/2,halfDepth/.7);
    rows[(burnt ? 'burnt' : 'standing')+'/'+name+'/'+seed] = measure(rig,zero,()=>0);
    geometry.dispose();
  }
  // Night 1's two ash banks: a heap and a drum at its open side, cut with the bank at the origin and the deck's middle line 4 m to
  // one side (heading 0: the deck runs along z). The bank's own frame: 'toward-x-minus' has the line, and so the drum, on the -x side.
  for (const [name,centreX] of [['bank/toward-x-minus',-4],['bank/toward-x-plus',4]]) {
    const banks = createAshBanks();
    try {
      banks.update([{position:{x:0,z:0},heading:0,halfWidth:4,halfDepth:2,height:1.5}],{x:centreX,z:0},{x:0,z:1},()=>0);
      banks.group.updateWorldMatrix(true,true);
      rows[name] = measure(banks.group,zero,()=>0);
    } finally {banks.dispose();}
  }
}

async function camps(rows) {
  for (const site of CAMP_SITES) for (const [index, where] of site.where.entries()) {
    const at = LAND.at(...where.at);
    const heightAt = (x,z)=>surface(at.x+x, at.z+z);
    const stages = site.id === 'glasshouse' ? ['camp','burned'] : site.id === 'radio-hill' ? ['camp','second-set'] : ['camp'];
    for (const stage of stages) {
      const group = siteLook(site.id,stage,{heightAt,walking:true});
      try {
        const cart = group.userData.cart;
        if (cart) {
          if (!rows['glasshouse/cart']) {
            cart.updateWorldMatrix(true,true);
            const centred = cart.clone();
            centred.position.set(0,0,0);
            centred.rotation.y = 0;
            rows['glasshouse/cart'] = measure(centred,zero,()=>0);
          }
          cart.visible = false;
        }
        const y = heightAt(0,0);
        // Preserve both jamb faces of the 90 cm Radio Hill door.
        const fitJamb = site.id==='radio-hill' ? () => (x,z)=>Math.abs(x+7)<.8 && Math.abs(z-6)<.65 : undefined;
        rows[site.id+'/'+index+'/'+stage] = measure(group,{x:0,y,z:0},(x,z)=>heightAt(x,z)-y,fitJamb);
      } finally {group.userData.dispose?.();}
    }
  }
}
// Keep upward-facing support triangles at model precision. Including the actual triangle
// vertices preserves the gangway grade and the irregular edges of the photo-shaped deck.
function supportFaces(mesh, origin = zero) {
  const packed = [], geom = mesh.geometry;
  const pos = geom.attributes.position, indices = geom.index;
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  const ab = new Vector3(), ac = new Vector3();
  const vertex = (v, n) => v.fromBufferAttribute(pos, indices ? indices.getX(n) : n).applyMatrix4(mesh.matrixWorld);
  for (let i = 0; i < (indices?.count ?? pos.count); i += 3) {
    vertex(a,i); vertex(b,i+1); vertex(c,i+2);
    if (ab.subVectors(b,a).cross(ac.subVectors(c,a)).normalize().y < .8) continue;
    for (const v of [a,b,c]) packed.push(Math.round((v.x-origin.x)*1000),Math.round((v.y-origin.y)*1000),Math.round((v.z-origin.z)*1000));
  }
  return packed;
}
async function outposts(rows) {
  const kit = createTownModelKit(loadGeometry);
  try {
    for (const row of OUTPOSTS_WORLD) {
      const root = await kit.part(OUTPOST_MODEL,row.node,{lift:row.lift});
      root.updateWorldMatrix(true,true);
      const floors = [];
      root.traverse(mesh => {
        if (!mesh.isMesh) return;
        const support = mesh.name === 'rail-haltplatform' || mesh.name.startsWith('deck-town-road-') ||
          mesh.name.startsWith('deck-townwalkway-') || mesh.material?.name === 'Photo / deck-town-deck-top';
        if (!support) return;
        floors.push(...supportFaces(mesh));
        mesh.userData.walkThrough = true;
      });
      if (floors.length) rows['support/'+row.id] = floors;
      const levels = [...new Set([0,...row.people.map(p=>p.lift??0)])];
      rows['outpost/'+row.id] = measure(root,zero,()=>levels);
    }
    rows['outpost/fence'] = measure(await kit.part(OUTPOST_FENCE.model,OUTPOST_FENCE.node),zero,()=>0);
  } finally {kit.dispose();}
}
// Mrs Vane's six drawn things, each on its own floor with its lowest point at zero (the scene sets them down the same way).
async function vane(rows) {
  const kit = createTownModelKit(loadGeometry);
  try {
    for (const [name,piece] of Object.entries(VANE_PIECES))
      rows['vane/'+name] = measure(await kit.part(VANE_MODEL,piece.node,{lift:piece.lift}),zero,()=>[0]);
  } finally {kit.dispose();}
}
// Night 1's bridge kerb and the town gate's door leaf, each drawn as one plain box (src/world/night-1-bridge.js, scablands-scene.js).
function night(rows) {
  const bridge = createNight1Bridge([{position:{x:0,y:0,z:0},heading:0,halfWidth:.3,halfDepth:11,height:.8}]);
  try {rows['night-1-kerb'] = measure(bridge.group,zero,()=>[0]);} finally {bridge.dispose();}
  const leaf = new Mesh(new BoxGeometry(TIN_TOWN_GATE.opening,3,.5));
  leaf.position.y = 1.5;
  const holder = new Group(); holder.add(leaf);
  try {rows['town-door'] = measure(holder,zero,()=>[0]);} finally {leaf.geometry.dispose();}
}
async function ships(rows) {
  const art = await loadShipsArt();
  for (const root of art.group.children) {
    if (root.userData.noSolid || root.userData.plate) continue; // F ladders, beam of light and supporting deck faces.
    const at = root.position;
    // Refine only the deck fittings beside these two existing ladder ends.
    // Their drawn clearance is smaller than one coarse walking cell.
    const landing = root.name === 'ship-marigold' ? SHIPS_LADDERS.find(l => l.id === 'whites-marigold-side').top :
      root.name === 'ship-patience' ? SHIPS_LADDERS.find(l => l.id === 'whites-patience-mast').foot : null;
    const fitLanding = landing && (mesh => /galvanised-tin|rusted-steel/.test(mesh.material.name) &&
      ((x,z) => Math.abs(at.x+x-landing.x) < 1 && Math.abs(at.z+z-landing.z) < 1));
    rows[root.name] = measure(root,at,(x,z)=>[surface(at.x+x,at.z+z),...shipsFloorsAt(at.x+x,at.z+z)].map(h=>h-at.y),
      fitLanding || undefined, root.name === 'ship-patience' ? 32 : 8);
    if (root === art.boat) {
      root.position.copy(SHIPS_BOAT_HOME);
      rows['pilot-boat/home'] = measure(root,SHIPS_BOAT_HOME,(x,z)=>
        surface(SHIPS_BOAT_HOME.x+x,SHIPS_BOAT_HOME.z+z)-SHIPS_BOAT_HOME.y);
    }
  }
}
async function dam(rows) {
  const scene = createIronLineScene({loadAsset:loadGeometry});
  try {
    await scene.ready;
    for (const [name,key,at] of [['Dry Dam','dam',IRON_DAM],['Dam foot rail portal','portal',IRON_DAM],
      ['Iron Line bridge','bridge',IRON_BRIDGE],['Iron Line rail gate','gate-whole',IRON_DAM],['Iron Line rail gate','gate-broken',IRON_DAM]]) {
      scene.update({gateBroken:key==='gate-broken'},null,0);
      const root = scene.group.getObjectByName(name);
      const walks = [];
      if (key === 'bridge') {
        root.updateWorldMatrix(true,true);
        const faces = [];
        root.traverse(node => {
          if (!node.isMesh || !(node.userData.walkSupport || node.material?.name === 'Photo / mule-track-top')) return;
          faces.push(...supportFaces(node,at));
          node.userData.walkThrough = true;
        });
        rows['support/bridge'] = faces;
      }
      if (key === 'dam') {
        root.updateWorldMatrix(true,true);
        const faces = [];
        root.traverse(node => {
          if (!node.isMesh || !node.name.startsWith('crest-walk-')) return;
          walks.push(new Box3().setFromObject(node,true));
          faces.push(...supportFaces(node,at));
          node.userData.walkThrough = true;
        });
        rows['support/dam'] = faces;
      }
      rows[key] = measure(root,at,(x,z)=>{
        const wx=at.x+x,wz=at.z+z, levels=[surface(wx,wz)-at.y];
        const deck = key==='bridge' ? ironBridgeDeckAt(wx,wz) : null;
        if (deck!==null) levels.push(deck-at.y);
        for (const {min,max} of walks) {
          if (wx >= min.x-.5 && wx <= max.x+.5 && wz >= min.z-.5 && wz <= max.z+.5)
            levels.push(max.y-at.y);
        }
        return levels;
      });
    }
  } finally {scene.dispose();}
}

export async function cutSites(family) {
  const rows = {}, iron=getScablandsIronLine(), deck=getScablandsDeckTown();
  try {
    setScablandsIronLine(family==='iron');
    setScablandsDeckTown(family==='ships');
    await ({openland: rows => cutOpenLand(rows,measure),camps,outposts,ships,iron:dam,ridge,everburn,boneyard,mast,crossings,yard,shelter,braziers,barricades,vane,night})[family](rows);
    return rows;
  } finally {setScablandsIronLine(iron);setScablandsDeckTown(deck);}
}
export async function writeSites(families = ['camps','outposts','ships','iron','ridge','everburn','boneyard','mast','crossings','yard','shelter','braziers','barricades','vane','night','openland']) {
  for (const family of families) {
    const rows = await cutSites(family);
    const lines = ['// Generated by node tools/world-outlines.mjs sites --write. Bounds and support triangles in local millimetres.','export default {'];
    for (const [key,packed] of Object.entries(rows)) {
      if (!packed.length) throw Error('No walking geometry for '+key);
      lines.push('  '+JSON.stringify(key)+': [');
      for (let i=0;i<packed.length;i+=60) lines.push('    '+packed.slice(i,i+60).join(',')+',');
      lines.push('  ],');
    }
    writeFileSync(new URL('../src/world/'+family+'-site-walk.js',import.meta.url),lines.concat('};','').join('\n'));
    const count = Object.entries(rows).reduce((n,[key,data])=>n + data.length/(key.startsWith('support/') ? 9 : 6),0);
    console.log(family, Object.keys(rows).length, 'groups,',count,'boxes and support triangles');
  }
}
