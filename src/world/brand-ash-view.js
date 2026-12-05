// The town's opponents use the existing foot figures. This view reads their
// rule positions and ash countdown; it never moves or attacks for them.
import * as THREE from 'three';
import {createSmokeMaterial} from './scrap-look.js';
import {createOnFootFigures} from '../onfoot-figures.js';
import {BRAND_RULE as R} from './jobs/brand-rule.js';
import {FOOT_FIGHT_RULE as F, footFightGap} from './jobs/foot-fight-rule.js';
import {RIDER_RULE} from './jobs/rider-rule.js';

function lampFighterPose(actor, state, now, burner) {
  const man = state.brandAsh?.men?.[actor.id], age = now - actor.walkedAt;
  const gait = age >= 0 && age < .12
    ? Math.sin((actor.walkedMetres ?? 0) * Math.PI / .72) * .30 * (1 - age / .12) : 0;
  const fall = actor.knockedDown
    ? THREE.MathUtils.smoothstep(Number.isFinite(actor.fellAt) ? now - actor.fellAt : 1, 0, .32) : 0;
  const strike = man?.strike != null ? .25 + .75 * (1 - man.strike / F.strikeWindup) : 0;
  return {gait: actor.knockedDown ? 0 : gait, fall, strike, throwing: !!man?.ash,
    burner: actor.footFightKind === 'ash-smotherer' && (state.smothering || actor.fellFromLamp) ? burner : null,
    climb: THREE.MathUtils.smoothstep(actor.fellFromLamp || state.smotherSeconds || 0, 0, .35) * (1 - fall)};
}

// The two ash fighters share a sack, a short-lived landing cloud and two matte ground marks.
function createLampEffects(capacity) {
  const group = new THREE.Group();
  group.name = 'Gate lamp fight';
  const stainShape = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2);
  const stainMat = new THREE.MeshBasicMaterial({color: 0x6e0a0a, transparent: true, opacity: .85,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2});
  const stains = Array.from({length: 2}, (_, i) => {
    const stain = new THREE.Mesh(stainShape, stainMat);
    stain.name = 'Small ground stain ' + (i + 1); stain.renderOrder = 2; stain.visible = false; group.add(stain);
    return stain;
  });
  const cloth = new THREE.MeshStandardMaterial({color: 0x9b9383, roughness: 1, flatShading: true});
  const bagShape = new THREE.DodecahedronGeometry(.20);
  const neckShape = new THREE.ConeGeometry(.086, .14, 7);
  const sacks = Array.from({length: capacity}, () => {
    const sack = new THREE.Group(); sack.name = 'Knotted ash sack';
    const bag = new THREE.Mesh(bagShape, cloth), neck = new THREE.Mesh(neckShape, cloth);
    bag.scale.set(.86, 1.12, .88); neck.position.y = .21; neck.rotation.z = Math.PI;
    sack.add(bag, neck); group.add(sack);
    return sack;
  });
  const ashShape = new THREE.PlaneGeometry(1, 1);
  const dust = createSmokeMaterial(0x6b655d);
  const puff = new THREE.Group(); puff.name = 'Ash sack landing puff';
  for (let i = 0; i < 8; i++) {
    const cloud = new THREE.Mesh(ashShape, dust);
    cloud.renderOrder = 3;
    puff.add(cloud);
  }
  group.add(puff);
  return {group, sacks,
    update(actors, world, drawnShift, figures, gate) {
      const now = world.clockSec;
      for (const [i, stain] of stains.entries()) {
        const actor = actors[i], age = now - actor?.fellAt;
        // A plain true or false: the renderer draws anything whose flag is not exactly false, and a man who has not
        // been hit yet has no knockedDown at all.
        stain.visible = Boolean(gate && actor?.footFightKind && actor.knockedDown && (age >= .2 || actor.fellAt == null));
        if (!stain.visible) continue;
        const amount = actor.fellAt == null ? 1 : THREE.MathUtils.smoothstep(age, .18, .55);
        stain.scale.set(.48 * amount, 1, .55 * amount);
        stain.rotation.y = actor.yaw;
        // Above the road strip laid 6 cm over the terrain at the gate.
        const behind = actor.fellFromLamp ? 0 : .92;
        stain.position.set(actor.x - behind * Math.sin(actor.yaw), actor.y + figures.drawnShiftAt(i) + .085,
          actor.z - behind * Math.cos(actor.yaw));
      }
      const landed = world.sackLanding, age = now - landed?.at;
      puff.visible = age >= 0 && age < .53;
      if (!puff.visible) return;
      const target = landed.position, t = age / .53;
      const shift = drawnShift?.(target.x, target.z, target.y, undefined, puff) ?? 0;
      puff.position.set(target.x, target.y + shift + .12, target.z);
      dust.uniforms.uFade.value = .90 * (1 - t) ** .8;
      dust.uniforms.uSeed.value = t * .13;
      for (const [i, cloud] of puff.children.entries()) {
        const a = i * 2.4, reach = (.23 + .7 * t) * (i % 3 + 1) / 3;
        cloud.position.set(Math.sin(a) * reach, .10 + t * (.65 + (i % 3) * .21), Math.cos(a) * reach);
        cloud.scale.setScalar(.48 + .85 * t + .11 * (i % 3));
      }
    },
    dispose() { for (const item of [stainShape, stainMat, bagShape, neckShape, cloth, ashShape, dust]) item.dispose(); },
  };
}

function createAshHealthBars(capacity) {
  const group = new THREE.Group();
  group.name = 'Ash Man health bars';
  const materials = [0xf3d8aa, 0x201915, 0xff9f4d].map(color =>
    new THREE.SpriteMaterial({color, toneMapped: false, fog: false, depthWrite: false}));
  const bars = Array.from({length: capacity}, () => {
    const bar = new THREE.Group();
    const fill = new THREE.Sprite(materials[2]);
    const layers = [new THREE.Sprite(materials[0]), new THREE.Sprite(materials[1]), fill];
    layers[0].scale.set(.72, .12, 1);
    layers[1].scale.set(.68, .088, 1);
    fill.name = 'Health fill';
    layers.forEach((sprite, index) => { sprite.renderOrder = 4 + index; bar.add(sprite); });
    group.add(bar);
    return {bar, fill};
  });
  return {group, bars, dispose() { materials.forEach(material => material.dispose()); }};
}

export function createBrandAshView({road = false} = {}) {
  const group = new THREE.Group();
  group.name = road ? 'Road riders and ash sacks' : 'Town Ash Men';
  group.visible = false;
  const capacity = road ? RIDER_RULE.maximumField : R.ashWaves.reduce((sum, count) => sum + count, 0);
  const figureCapacity = road ? capacity * RIDER_RULE.crewPerCar : capacity;
  const figures = createOnFootFigures({capacity: figureCapacity});
  group.add(figures.group);
  const ashShape = new THREE.SphereGeometry(R.ashDrawingRadius, 8, 6);
  const ashMaterial = new THREE.MeshStandardMaterial({color: 0xaaa291, roughness: 1});
  const radius = road ? RIDER_RULE.ashRadius : R.ashRadius;
  const markShape = new THREE.RingGeometry(radius - R.ashMarkWidth, radius, 24);
  const markMaterial = new THREE.MeshBasicMaterial({color: 0xc6bfae,
    transparent: true, opacity: .65, side: THREE.DoubleSide, depthWrite: false});
  const warnings = Array.from({length: capacity}, () => {
    const warning = new THREE.Group();
    const ash = new THREE.Mesh(ashShape, ashMaterial);
    const mark = new THREE.Mesh(markShape, markMaterial);
    mark.rotation.x = -Math.PI / 2;
    warning.add(ash, mark);
    warning.visible = false;
    group.add(warning);
    return {warning, ash, mark};
  });
  let lampEffects, healthBars;
  return {group, figures,
    update(worldJob, drawnShift, burner, player) {
      const job = worldJob?.job, step = job?.steps?.[job.stepIndex];
      const fight = worldJob?.riderFight, state = job?.stepState;
      const night2Fight = worldJob?.night2?.footFight;
      const footFight = night2Fight && (step?.id === 'wash-fight') === road ? night2Fight
        : !road && state?.brandAsh?.strikeCues ? state.brandAsh : null;
      // A scout knocked down by the car stays on the ground where he fell for the rest of the night's scenes.
      // OPEN-CHECKPOINTS: use the standing figure rig for the driver even before the road fight view exists.
      const driver = worldJob?.checkpointRoad?.driver;
      const gate = !road && worldJob?.night1 &&
        (step?.kind === 'night-1-carried' || step?.kind === 'night-1-lamp' && step.attacked);
      group.visible = road ? Boolean(fight) :
        Boolean(gate || footFight || driver || worldJob?.threadDefence || worldJob?.actors?.some(actor => actor.missionRetreat)) || step?.brand === true || worldJob?.night2 != null && (step?.id === 'scout' || worldJob.night2.scoutDowned === true);
      const actors = group.visible ? (worldJob.actors ?? []).filter(actor => road
        ? actor.riderCrew && actor.id !== driver : actor.brandAsh || actor.id === driver || footFight?.men[actor.id]) : [];
      const townFight = step?.townEnding && !!footFight;
      const showSacks = gate || townFight;
      const roster = showSacks ? actors.map(fighter => ({fighter,
        lampPose: lampFighterPose(fighter, state, worldJob.clockSec, gate ? burner : null)})) : actors;
      figures.update(roster, {active: group.visible, drawnShift});
      if (footFight && !healthBars) {
        healthBars = createAshHealthBars(figureCapacity);
        group.add(healthBars.group);
      }
      if (healthBars) healthBars.group.visible = Boolean(footFight);
      if (footFight) for (const [index, {bar, fill}] of healthBars.bars.entries()) {
        const actor = actors[index], man = footFight.men[actor?.id];
        const full = F.kinds[man?.kind]?.health;
        bar.visible = Boolean(man?.health > 0 && full && !actor.knockedDown &&
          (man.health < full || footFightGap(player, actor) <= 6));
        if (!bar.visible) continue;
        const feet = actor.y + figures.drawnShiftAt(index);
        const pose = roster[index].lampPose;
        const height = pose?.burner ? THREE.MathUtils.lerp(feet, pose.burner.y - 1.57, pose.climb) : feet;
        bar.position.set(actor.x, height + 2, actor.z);
        fill.scale.set(.64 * Math.min(1, man.health / full), .048, 1);
        fill.center.x = .32 / fill.scale.x;
      }
      if (showSacks && !lampEffects) {
        lampEffects = createLampEffects(capacity);
        group.add(lampEffects.group);
      }
      if (lampEffects) {
        lampEffects.group.visible = !!showSacks;
        for (const sack of lampEffects.sacks) sack.visible = false;
      }
      if (showSacks) lampEffects.update(actors, worldJob, drawnShift, figures, gate);
      for (let index = 0; index < capacity; index++) {
        const actor = actors[index], ash = road ? fight?.ash?.[index] : job?.stepState?.brandAsh?.men?.[actor?.id]?.ash;
        const source = road || showSacks ? ash?.from : actor;
        const view = warnings[index];
        view.warning.visible = Boolean(group.visible && source && ash);
        if (!view.warning.visible) continue;
        const flightSeconds = road ? RIDER_RULE.ashFlightSec : ash.flightSeconds ?? R.throwWarningSeconds;
        const share = THREE.MathUtils.clamp(1 - ash.remaining / flightSeconds, 0, 1);
        const target = ash.position;
        const sourceShift=road ? drawnShift?.(source.x,source.z,source.y,undefined,view.ash) ?? 0 : figures.drawnShiftAt(index),targetShift=drawnShift?.(target.x,target.z,target.y,undefined,view.mark)??0;
        view.ash.position.set(THREE.MathUtils.lerp(source.x, target.x, share),
          THREE.MathUtils.lerp(source.y + sourceShift + R.ashReleaseHeight, target.y + targetShift, share) +
            Math.sin(share * Math.PI) * R.ashArcHeight,
          THREE.MathUtils.lerp(source.z, target.z, share));
        view.mark.position.set(target.x, target.y + targetShift + R.ashMarkLift, target.z);
        view.ash.visible = !showSacks;
        const throwRule = F.kinds[footFight?.men[actor?.id]?.kind]?.throws;
        view.mark.scale.setScalar(showSacks && throwRule ? throwRule.radius / radius : 1);
        if (showSacks) {
          const dx = target.x - source.x, dz = target.z - source.z;
          const yaw = Math.atan2(dx, dz);
          const sack = lampEffects.sacks[index];
          sack.visible = true;
          sack.position.copy(view.ash.position);
          sack.position.x += (.45 * Math.cos(yaw) + .35 * Math.sin(yaw)) * (1 - share);
          sack.position.z += (-.45 * Math.sin(yaw) + .35 * Math.cos(yaw)) * (1 - share);
          sack.position.y += (.04 * (1 - share) + .12 * share);
          sack.rotation.set(share * 5, yaw, .3);
        }
      }
    },
    dispose() {
      lampEffects?.dispose();
      healthBars?.dispose();
      figures.dispose();
      ashShape.dispose(); ashMaterial.dispose(); markShape.dispose(); markMaterial.dispose();
      group.clear(); group.visible = false;
    },
  };
}
