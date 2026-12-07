import {createAshFigures} from './ash-bodies.js';
// The forge and Tin Town each place a copy of Auntie's own dressed body.
import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {shadePhotographedBody} from '../photographed-body.js';
import {disposeFigureAsset} from '../rigged-fighter.js';
import {footFallProgress, friendlyFlinch} from './jobs/foot-fight-rule.js';
import {BRAND_RULE} from './jobs/brand-rule.js';
import {isTownEnemy} from './jobs/night-1-walk.js';

const FOLK = ['auntie-solder', 'moss', 'tin-town-resident-1', 'tin-town-resident-2',
  'tin-town-resident-3', 'ash-man-raider-1', 'ash-man-raider-2'];

// Moss's file rests with his arms held a little out from his sides (his hands 33 cm from his middle at 0.99 m). Standing
// in Tin Town, each upper arm is turned this far in about his front-to-back line so that it hangs at his side.
const MOSS_ARMS_IN = THREE.MathUtils.degToRad(8);
const frontToBack = new THREE.Vector3(0, 0, 1);
function hangArms(root) {
  root.updateMatrixWorld(true);
  for (const side of ['L', 'R']) {
    const upper = root.getObjectByName('upper_arm' + side), elbow = root.getObjectByName('forearm' + side);
    if (!upper || !elbow) throw new Error('Moss has no ' + side + ' arm to rest.');
    const out = elbow.getWorldPosition(new THREE.Vector3()).x - upper.getWorldPosition(new THREE.Vector3()).x;
    const turn = new THREE.Quaternion().setFromAxisAngle(frontToBack, -Math.sign(out) * MOSS_ARMS_IN);
    const parent = upper.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    upper.quaternion.copy(parent.multiply(turn.multiply(upper.getWorldQuaternion(new THREE.Quaternion()))));
    upper.updateMatrixWorld(true);
  }
}

// A copy of Moss's own body standing still, at his height, his boots at its origin and his arms at his sides: among
// Tin Town's folk (below) and beside Big Bess at the Slow Ride's meeting (src/world/gas-load-view.js).
export function standingMoss(body) {
  // A test's stand-in loader may give an empty scene for his file: then there is nobody to stand.
  if (!body?.getObjectByProperty('isSkinnedMesh', true)) return null;
  const copy = clone(body);
  copy.position.set(0, 0, 0);
  copy.visible = true;
  hangArms(copy);
  copy.position.y -= new THREE.Box3().setFromObject(copy).min.y;
  copy.traverse(node => { if (node.isMesh) node.castShadow = node.receiveShadow = true; });
  return copy;
}

export function createBrandAuntie(loadAsset) {
  const group = new THREE.Group();
  group.name = 'Auntie Solder at the forge';
  group.visible = false;
  let source = null, model = null, dressedBody = null, mossBody = null, mossCopy = null;
  const villagers = [];
  const ashResidents = createAshFigures({capacity:2,loadAsset,defaultRole:'raider',showBoxes:false});
  const ashActors = new Map();
  const eye = new THREE.Vector3();
  const townMaterials = new Set();
  // Moss's own body stands in his folk place, as Auntie's does in hers (PEOPLE-REBUILD-NIGHT-2), and keeps the place's
  // stepping aside, flinch and fall. His body is built at his own height, so it is not scaled.
  function standMoss(body, tintTown) {
    const resident = villagers.find(v => v.index === 1);
    // The game's kit always holds him; a test's stand-in kit may hold Auntie alone.
    if (!resident) return;
    const folkFigure = resident.node;
    const copy = standingMoss(body);
    if (!copy) return;
    mossBody = body;
    copy.name = 'Moss in Tin Town';
    if (tintTown) {
      tintTown(copy);
      copy.traverse(node => { if (node.isMesh) for (const mat of [].concat(node.material)) townMaterials.add(mat); });
    }
    shadePhotographedBody(copy);
    copy.position.add(folkFigure.position);
    copy.quaternion.copy(folkFigure.quaternion);
    folkFigure.parent.add(copy);
    folkFigure.visible = false;
    resident.node = copy;
    resident.home = copy.position.clone();
    mossCopy = copy;
  }
  return {group,
    install(folk, body, tintTown, moss = null) {
      if (model) return;
      folk.traverse(node => {
        const name = node.name.replace(/_/g, ' ');
        const index = FOLK.findIndex(person => name === person + ' root');
        if (index < 0) return;
        villagers.push({node, index, home: node.position.clone(), roll: node.rotation.z, visible: node.visible});
        if (index === 0) source = node;
      });
      if (!source) throw new Error('The folk kit has no Auntie Solder figure.');
      dressedBody = body;
      const raider = villagers.find(v=>v.index===5);
      if (raider) raider.node.parent.add(ashResidents.group);
      model = clone(body);
      shadePhotographedBody(model);
      model.traverse(node => { if (node.isMesh) node.castShadow = node.receiveShadow = true; });
      model.position.set(0, 0, 0);
      model.visible = true;
      model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model);
      const height = bounds.max.y - bounds.min.y;
      if (!Number.isFinite(height) || height <= 0) throw new Error('Auntie Solder has no visible body.');
      model.scale.multiplyScalar(BRAND_RULE.auntieHeight / height);
      model.updateMatrixWorld(true);
      model.position.y -= new THREE.Box3().setFromObject(model).min.y;
      group.add(model);
      // Keep the town placement and walking offsets from the folk kit, while
      // drawing the same fitted body in both places.
      const town = clone(model);
      town.name = 'Auntie Solder in Tin Town';
      if (tintTown) {
        tintTown(town);
        town.traverse(node => { if (node.isMesh) for (const mat of [].concat(node.material)) townMaterials.add(mat); });
        shadePhotographedBody(town);
      }
      town.position.add(source.position);
      town.quaternion.copy(source.quaternion);
      source.parent.add(town);
      source.visible = false;
      const resident = villagers.find(v => v.node === source);
      resident.node = town;
      resident.home = town.position.clone();
      source = town;
      if (moss) standMoss(moss, tintTown);
    },
    update(worldJob, player) {
      const step = worldJob?.job?.steps?.[worldJob.job.stepIndex];
      // A step that needs the folk's ground (Day 4's crane raises its tower on their row) sends the whole row away.
      const away = step?.townFolkAway === true;
      for (const {node, index, home, roll, visible} of villagers) {
        const id = 'tin-town-folk-' + index;
        const pose = worldJob?.solidGrid?.walkPose?.(id);
        node.position.copy(home);
        node.visible = visible && !away && (!worldJob?.peopleHarmTown || isTownEnemy(id));
        node.position.y -= .22 * friendlyFlinch(worldJob, id);
        node.rotation.z = roll + Math.PI/2 * footFallProgress(worldJob?.fallenPeople?.[id], worldJob?.clockSec);
        if (pose) {
          node.position.x += pose.position.x - pose.home.x;
          node.position.y += pose.position.y - pose.home.y;
          node.position.z += pose.position.z - pose.home.z;
        }
      }
      const inView=[];
      for (const {node,index} of villagers) {
        if (index < 5 || !node.visible) continue;
        const id='tin-town-folk-'+index;
        if (!ashActors.has(id)) ashActors.set(id,{id,ashShade:index===6?'charcoal':'grey'});
        const actor=ashActors.get(id), fallen=worldJob?.fallenPeople?.[id];
        Object.assign(actor,{x:node.position.x,y:node.position.y,z:node.position.z,yaw:node.rotation.y,
          knockedDown:!!fallen,fellAt:fallen?.fellAt});
        inView.push(actor);
      }
      if (player && ashResidents.group.parent) {
        eye.set(player.x,player.y ?? 0,player.z);
        ashResidents.group.worldToLocal(eye);
      }
      ashResidents.update(inView,{active:inView.length>0,time:worldJob?.clockSec,player:player ? eye : null});
      for (const {node,index} of villagers) {
        if (index >= 5 && loadAsset) node.visible = false;
      }
      // When the job places Moss himself, the people view draws him there, so his standing copy is not drawn too.
      if (mossCopy && worldJob?.storyPeople?.some(person => person.id === 'moss')) mossCopy.visible = false;
      const storyAuntie = worldJob?.peopleHarmPlaced === 'auntie-solder';
      group.visible = Boolean(model && step?.brand && step.auntie && !storyAuntie);
      // Authored chapters place Auntie Solder as a story person and hide her standing copy.
      if (source) source.visible = !(group.visible || away || storyAuntie || worldJob?.peopleHarmTown || worldJob?.night1 || worldJob?.night2);
      if (!group.visible) return;
      const at = step.auntie.position, bay = step.meeting.position;
      group.position.set(at.x, at.y, at.z);
      group.position.y -= .22 * friendlyFlinch(worldJob, step.auntie.id);
      group.rotation.y = Math.atan2(bay.x - at.x, bay.z - at.z);
    },
    dispose() {
      ashResidents.group.removeFromParent();
      ashResidents.dispose();
      ashActors.clear();
      if (source) {
        source.traverse(node => { if (node.isSkinnedMesh) node.skeleton.dispose(); });
        source.removeFromParent();
      }
      model?.traverse(node => { if (node.isSkinnedMesh) node.skeleton.dispose(); });
      if (mossCopy) {
        mossCopy.traverse(node => { if (node.isSkinnedMesh) node.skeleton.dispose(); });
        mossCopy.removeFromParent();
      }
      for (const material of townMaterials) material.dispose();
      townMaterials.clear();
      disposeFigureAsset({scene:dressedBody});
      if (mossBody) disposeFigureAsset({scene:mossBody});
      dressedBody = mossBody = mossCopy = null;
      group.clear();
      villagers.length = 0;
      model = null;
      source = null;
      group.visible = false;
    },
  };
}
