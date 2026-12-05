import assert from 'node:assert/strict';
import {BoxGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, Raycaster, Vector3} from 'three';
import {Duel} from '../src/game.js';
import {featureFlags} from '../src/feature-flags.js';
import {sweepObstacle} from '../src/collision.js';
import {scablandsSurfaceHeightAt as ground} from '../src/world/scablands-ground.js';
import {LAND} from '../src/world/scablands-names.js';
import {createScablandsScene, SCABLANDS_ASSETS} from '../src/world/scablands-scene.js';
import {pushOutOfSolids} from '../src/world/scablands-solids.js';
import {FOOT_GRADE, stepMover} from '../src/world/scablands-movers.js';
import {createNight1Look} from '../src/world/night-1-look.js';
import {createNight2Look} from '../src/world/night-2-look.js';
import {night1Job} from '../src/world/jobs/night-1.js';
import {enterNight2Step, night2Job} from '../src/world/jobs/night-2.js';
import {loadGeometry} from './world-outlines.mjs';

function start(job) {
  const duel = new Duel({featureFlags:{'hidden-road':true,'story-choices':true}});
  duel.state.wastelandGateDiscovered = true;
  assert(duel.startArenaEvent({venueId:'scablands',mode:'world-job',opponents:[],job:job(29)}));
  return duel;
}

async function loadLandmark(path) {
  if (path === SCABLANDS_ASSETS.mall || path === SCABLANDS_ASSETS.tintown) return loadGeometry(path);
  const scene = new Group(), part = new Group();
  if (path === SCABLANDS_ASSETS.bess) part.name = 'Big Bess gas truck';
  if (path === SCABLANDS_ASSETS.furnace) part.name = "Old Smoke's rolling furnace";
  if (path === SCABLANDS_ASSETS.folk) part.name = 'auntie-solder_root';
  if (path === SCABLANDS_ASSETS.auntie) part.add(new Mesh(new BoxGeometry(),new MeshStandardMaterial()));
  scene.add(part);
  return {scene};
}

function underside(root, name, [x,z], [low,high]) {
  root.updateMatrixWorld(true);
  const pieces = [];
  root.traverse(node => {
    if (node.isMesh && (node.name === name || node.parent.name === name)) {
      for (const material of [node.material].flat()) material.side = DoubleSide;
      pieces.push(node);
    }
  });
  const floor = ground(x,z);
  const ray = new Raycaster(new Vector3(x,floor+.02,z),new Vector3(0,1,0));
  const hit = ray.intersectObjects(pieces,false).find(row => row.point.y-floor >= low && row.point.y-floor <= high);
  assert.ok(hit, name+' has a measured face '+low+' to '+high+' m over '+[x,z]);
  return hit.point;
}

function approach(label, root, name, grid, walkState, start, target, heights, blocked) {
  const point = underside(root,name,target,heights);
  const at = ([x,z]) => ({x,z,y:ground(x,z)});
  const from = at(start), end = at(target), radius = .34;
  assert.equal(pushOutOfSolids(from.x,from.z,radius,grid.walking,from.y).hit,null,label+' approach is free');
  const stop = pushOutOfSolids(end.x,end.z,radius,grid.walking,end.y).hit;
  assert.equal(!!stop,blocked,label+' pushed mover at the measured underside');
  if (blocked) {
    assert.equal(stop.walkState,walkState,label+' active stage');
    assert.ok(grid.walking.near(point.x,point.z,point.x,point.z,.01).some(solid =>
      solid.walkState === walkState && sweepObstacle(point,point,solid,0,{halfWidth:.002,halfLength:.002,height:.002})),
    label+' installed solid covers the independently measured surface');
  }
  let feet = from, obstruction = false;
  const steps = Math.ceil(Math.hypot(end.x-from.x,end.z-from.z)/.04);
  for (let n=1; n<=steps; n++) {
    const aim = {x:from.x+(end.x-from.x)*n/steps,z:from.z+(end.z-from.z)*n/steps};
    const moved = stepMover(feet,aim,{grid:grid.movers,grade:FOOT_GRADE,radius});
    if (moved.blocked) {
      assert.equal(moved.blocked,'solid',label+' meets drawing on level approach');
      obstruction = true;
      break;
    }
    feet = moved;
  }
  assert.equal(obstruction,blocked,label+' continuous walking approach');
  console.log(label+' at '+target.join(', ')+': '+(point.y-end.y).toFixed(3)+' m, '+(blocked?'blocked':'clear'));
}

export async function checkLowHeadroom() {
  const one = start(night1Job), two = start(night2Job);
  const first = one.state.arena.worldJob, second = two.state.arena.worldJob;
  second.job.stepIndex = second.job.steps.findIndex(step => step.id === 'escaped');
  second.job.stepState = {};
  enterNight2Step(second);
  const diner = createNight1Look(loadGeometry,ground), camp = createNight2Look();
  const enabled = featureFlags.enabled;
  let scene;
  try {
    featureFlags.enabled = name => name === 'story-choices' || enabled(name);
    scene = createScablandsScene(one.course,{loadAsset:loadLandmark});
    assert.equal(await scene.ready,true,scene.group.userData.loadErrors.join(', '));
    await diner.group.userData.ready;
    camp.update(second,0,()=>0,[]);
    const town = first.solidGrid, wash = second.solidGrid;
    // The Mall renders meshes merged by material. Read each original part at
    // the full-detail scene's own transform so the named shop/roof is identifiable.
    scene.group.updateMatrixWorld(true);
    const mallDrawn = scene.group.getObjectByName(LAND.place('dead-mall').name+' full detail').children[0];
    const mall = (await loadGeometry(SCABLANDS_ASSETS.mall)).scene;
    mall.matrixAutoUpdate = false;
    mall.matrix.copy(mallDrawn.matrixWorld);
    // The central raised scaffold's rust diagonal is joined by material in tintown.glb.
    approach('Tin Town scaffold diagonal',scene.group,'tintown-surface-oxide-scale',town,'town',
      [5994.069,-3.606],[5992.9375,-4.7375],[.77,.79],true);
    approach('Dead Mall Last Light shutter',mall,'shop-1-bent-security-shutter-3',town,'mall',
      [1.3125,4306.875],[1.3125,4305.275],[.52,.54],true);
    approach('Dead Mall fascia girder',mall,'welded-fascia-girder--7',town,'mall',
      [6.554,4291.84],[6.55425,4292.029],[6.26,6.36],false);
    approach('Dead Mall collapsed roof',mall,'collapsed-roof-slab-ragged002',town,'mall',
      [5.82684,4290.95],[5.82684,4290.349],[7.49,7.52],false);
    const porch=[3432.57525,2885.73944];
    const awning=underside(diner.group,'dot-dinerporch_1',porch,[3.06,3.11]);
    console.log('Night 1 porch awning above the deck: '+(awning.y-ground(...porch)).toFixed(3)+' m above terrain');
    approach('Night 1 porch deck under awning',diner.group,'dot-dinerporch_2',town,'always',
      [3433.835,2883.01],porch,[.3,.7],true);
    approach('Night 1 diner hull overhang',diner.group,'dot-dinerbody002_5',town,'always',
      [3437.819,2893.131],[3436.6875,2892],[.39,.42],true);
    approach('Night 2 Wash shelter worktable',camp.group,'Walkers’ canvas lean-to',wash,'wash-shelters',
      [5392.2,247.2],[5392.2,245.99],[.38,.48],true);
    // The upright pipe of the front-right roof frame rises from its salt drum.
    // Sample its side at the walker's chest, above the drum and below the rafter.
    const frame = camp.group.getObjectsByProperty('name','Walkers’ canvas lean-to').find(group=>group.position.z===245);
    frame.updateWorldMatrix(true,true);
    const at = new Vector3(5396.2,ground(5395,248)+1.15,248);
    const post = new Raycaster(at,new Vector3(-1,0,0),0,1.6).intersectObject(frame,true)[0]?.point;
    assert.ok(post && post.x>5394.85 && post.x<5395.2,'chest-height Wash frame pipe');
    assert.ok(wash.walking.near(post.x,post.z,post.x,post.z,.05).some(solid => solid.walkState==='wash-shelters' &&
      sweepObstacle(post,post,solid,0,{halfWidth:.005,halfLength:.005,height:.005})), 'installed Wash roof-frame upright');
    approach('Night 2 Wash roof-frame foot',camp.group,'Walkers’ canvas lean-to',wash,'wash-shelters',
      [5396.1,248.7],[5395.16,248.03],[.66,.8],true);
    approach('Night 2 Wash shelter roof lip',camp.group,'Walkers’ canvas lean-to',wash,'wash-shelters',
      [5391.918,258.85],[5391.918,258.4],[2.3,2.4],false);
  } finally {
    featureFlags.enabled = enabled;
    scene?.dispose();
    diner.dispose();
    camp.dispose();
  }
}
