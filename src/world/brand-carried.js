// The brand the player carries in "Light the Town" (EVERBURN-REMAKE, job 2): a stick with a head of rag bound in wire,
// burning. Drawn in code. The fighter owns its place; this view never changes the brand's clock, attacks or movement.
import * as THREE from 'three';
import {BRAND_RULE as R, defenceBrandSeconds} from './jobs/brand-rule.js';
import {heldFootItem} from '../onfoot-weapons.js';
import {createFlameMaterial, createGroundGlowMaterial} from './scrap-look.js';
import {placeHeld} from '../hold-pose.js';

// Whether the player carries the brand now (src/carry-hold.js asks the same, to close the hand on it).
export function brandShown(state) {
  const worldJob = state?.arena?.mode === 'world-job' ? state.arena.worldJob : null;
  const job = worldJob?.job;
  const step = job?.steps?.[job.stepIndex], fighter = state?.fighter;
  const defenceBrand = worldJob?.threadDefence?.weapons.includes('brand');
  const belt = state?.footWeapons?.belt;
  const hasBrand = belt ? heldFootItem(state)?.use === 'swing' : defenceBrand || step?.brand && job?.stepState?.brandsUsed > 0;
  return Boolean(!worldJob?.night1 && hasBrand && state.onFoot && fighter && !fighter.knockedDown);
}

// Where the hand closes on the stick (src/hold-pose.js HOLDS.brand), up from the stick's foot.
const BRAND_GRIP = .14;
const SWING_GRIP = new THREE.Vector3(), SWING_TURN = new THREE.Quaternion(), SWING_EULER = new THREE.Euler();

export function createCarriedBrand() {
  const group = new THREE.Group();
  group.name = 'Carried town brand';
  group.visible = false;
  // The stick: a length of old broom handle, thicker toward the head.
  const stickShape = new THREE.CylinderGeometry(R.brandRadius * 1.15, R.brandRadius * .85, R.brandLength, 7);
  const wood = new THREE.MeshStandardMaterial({color: 0x4f3a27, roughness: 1});
  const stick = new THREE.Mesh(stickShape, wood);
  stick.name = 'Brand stick';
  stick.position.y = R.brandLength / 2;
  // The head: rag wound round the top and bound with wire, black where it has burned, glowing while alight.
  const headShape = new THREE.CylinderGeometry(R.brandRadius * 2.5, R.brandRadius * 1.9, R.brandLength * .22, 8);
  const rag = new THREE.MeshStandardMaterial({color: 0x15110d, roughness: 1, emissive: 0x7a2206, emissiveIntensity: 0});
  const head = new THREE.Mesh(headShape, rag);
  head.name = 'Brand head'; head.position.y = R.brandLength * .42;
  const wireShape = new THREE.TorusGeometry(R.brandRadius * 2.4, R.brandRadius * .22, 4, 10);
  const wire = new THREE.MeshStandardMaterial({color: 0x1d1b19, roughness: .95});
  for (const y of [-.06, .05]) { const ring = new THREE.Mesh(wireShape, wire); ring.rotation.x = Math.PI / 2; ring.position.y = y; head.add(ring); }
  stick.add(head);
  // The flame: two tongues that always face the viewer, standing on the head.
  const flameMaterial = createFlameMaterial(), standing = new THREE.PlaneGeometry(1, 1); standing.translate(0, .5, 0);
  const flame = new THREE.Group();
  flame.name = 'Brand flame'; flame.position.y = R.brandLength * .98;
  const tongues = [0, 1].map(index => {
    const tongue = new THREE.Mesh(standing, flameMaterial);
    tongue.renderOrder = 3; tongue.frustumCulled = false; tongue.position.set(index ? .03 : -.02, index ? .03 : 0, 0);
    flame.add(tongue); return tongue;
  });
  const light = new THREE.PointLight(0xffa64a, 0, R.brandLightRadius);
  light.position.y = R.brandLength;
  // A light at nothing that stands in for the brand's own while the brand is not shown (the scene adds this group beside
  // the brand's), so that the number of lights in view does not change (see `update`).
  const stand = new THREE.Group();
  stand.name = 'Light standing in for the carried town brand';
  stand.visible = false;
  stand.add(new THREE.PointLight(0xffa64a, 0, R.brandLightRadius));
  // A pool of its light on the ground under it.
  const glowMaterial = createGroundGlowMaterial(), poolShape = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const pool = new THREE.Mesh(poolShape, glowMaterial);
  pool.name = 'The light of the brand on the ground'; pool.renderOrder = 1; pool.scale.setScalar(5);
  group.add(stick, flame, light, pool);
  let seconds = 0, lit = false;
  return {group, stand,
    update(state, drawnShift) {
      const worldJob = state?.arena?.mode === 'world-job' ? state.arena.worldJob : null;
      const job = worldJob?.job;
      const step = job?.steps?.[job.stepIndex], fighter = state?.fighter;
      const carried = job?.stepState;
      const defenceBrand = worldJob?.threadDefence?.weapons.includes('brand');
      const belt = state?.footWeapons?.belt;
      const brandSeconds = defenceBrand
        ? belt ? defenceBrandSeconds(worldJob.threadDefence, state.stageTimeSec ?? 0) : 15
        : carried?.brandSeconds;
      const shown = brandShown(state);
      // Once a step has used the brand, a light at nothing stands in for the brand's own whenever the brand is not shown.
      // Three compiles every material again whenever the number of visible lights changes, and a knock-down, the walk back
      // from the car or the relight at the hearth would each stand the game still for seconds (DAY-4-RAID-STALLS).
      lit ||= shown || step?.brand === true;
      group.visible = shown;
      stand.visible = lit && !shown;
      const burning = shown && brandSeconds > 0;
      light.intensity = burning ? R.brandLightIntensity : 0;
      flame.visible = burning; pool.visible = burning;
      // The rag itself stays black: only a dull glow shows where it burns.
      rag.emissiveIntensity = burning ? .35 : 0;
      if (!shown) return;
      const age = worldJob?.clockSec - worldJob?.brandSwungAt;
      const swing = step?.townEnding && age >= 0 && age < .43 ? Math.sin(Math.PI * age / .43) : 0;
      // A swing sweeps it across the front, from the left towards the right.
      const yaw = (fighter.yaw || 0) - .85 * swing;
      const lift = drawnShift?.(fighter.x, fighter.z, fighter.groundY ?? fighter.y - (fighter.airHeight || 0), fighter.airHeight > 0 ? fighter.y : undefined, group) ?? 0;
      // In the player's hand when the figure holds it (PEOPLE-MOTION-CREW): placed from the hand each frame, a swing
      // turning it about the grip.
      if (placeHeld(group, 'brand', {x: fighter.x, y: fighter.y + lift, z: fighter.z}, fighter.yaw || 0)) {
        if (swing) {
          const grip = SWING_GRIP.set(0, BRAND_GRIP, 0).applyQuaternion(group.quaternion).add(group.position);
          group.quaternion.multiply(SWING_TURN.setFromEuler(SWING_EULER.set(0, -.85 * swing, 1.1 * swing, 'YXZ')));
          group.position.copy(grip).sub(SWING_GRIP.set(0, BRAND_GRIP, 0).applyQuaternion(group.quaternion));
        }
        pool.position.y = .06 - (group.position.y - fighter.y - lift);
      } else {
        // Held on the left, leaving the Hand Flamer on the right. Facing along (sin yaw, cos yaw), the left is
        // (cos yaw, -sin yaw) (ASH-WAGON-FIXES: it was drawn on the right, and the two covered the men walking in).
        group.position.set(fighter.x + Math.cos(yaw) * R.brandHandSide + Math.sin(yaw) * R.brandHandForward,
          fighter.y + R.brandHandHeight + lift,
          fighter.z - Math.sin(yaw) * R.brandHandSide + Math.cos(yaw) * R.brandHandForward);
        group.rotation.set(fighter.pitch || 0, yaw, 1.1 * swing, 'YXZ');
        pool.position.y = .06 - R.brandHandHeight;
      }
      // A brand in its last fifteen seconds burns low.
      const share = burning ? Math.min(1, brandSeconds / 15) : 0;
      tongues.forEach((tongue, index) => {
        const lick = .8 + .3 * Math.abs(Math.sin(seconds * (5.1 + index) + index * 2.3));
        tongue.scale.set(R.brandFlameHeight * (.75 - .2 * index) * (.6 + .4 * share), R.brandFlameHeight * (1.55 - .4 * index) * lick * (.5 + .5 * share), 1);
      });
    },
    // The scene's own clock, for the flicker only.
    animate(now) { seconds = now; flameMaterial.uniforms.uTime.value = now; glowMaterial.uniforms.uTime.value = now; },
    dispose() {
      stickShape.dispose(); headShape.dispose(); wireShape.dispose(); standing.dispose(); poolShape.dispose();
      wood.dispose(); rag.dispose(); wire.dispose(); flameMaterial.dispose(); glowMaterial.dispose();
      group.clear(); group.visible = false; stand.clear(); stand.visible = false; light.intensity = 0;
    },
  };
}
