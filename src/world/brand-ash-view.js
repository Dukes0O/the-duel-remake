// The town's opponents use the existing foot figures. This view reads their
// rule positions and ash countdown; it never moves or attacks for them.
import * as THREE from 'three';
import {createSmokeMaterial} from './scrap-look.js';
import {createAshFigures} from './ash-bodies.js';
import {BRAND_RULE as R} from './jobs/brand-rule.js';
import {FOOT_FIGHT_RULE as F, footFightGap, footFallProgress} from './jobs/foot-fight-rule.js';
import {RIDER_RULE} from './jobs/rider-rule.js';

function footFightPose(actor, man, state, now, burner) {
  const age = now - actor.walkedAt;
  const gait = age >= 0 && age < .12
    ? Math.sin((actor.walkedMetres ?? 0) * Math.PI / .72) * .30 * (1 - age / .12) : 0;
  const fall = footFallProgress(actor, now);
  const strike = man?.strike != null ? .25 + .75 * (1 - man.strike / F.strikeWindup) : 0;
  return {gait: actor.knockedDown ? 0 : gait, fall, strike, throwing: !!man?.ash,
    stunned: !actor.knockedDown && actor.taserUntil > now,
    burner: actor.footFightKind === 'ash-smotherer' && (state.smothering || actor.fellFromLamp) ? burner : null,
    climb: THREE.MathUtils.smoothstep(actor.fellFromLamp || state.smotherSeconds || 0, 0, .35) * (1 - fall)};
}

function createFightStains(capacity) {
  const group = new THREE.Group();
  const stainShape = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2);
  const stainMat = new THREE.MeshBasicMaterial({color: 0x6e0a0a, transparent: true, opacity: .85,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2});
  const stains = Array.from({length: capacity}, (_, i) => {
    const stain = new THREE.Mesh(stainShape, stainMat);
    stain.name = 'Small ground stain ' + (i + 1); stain.renderOrder = 2; stain.visible = false; group.add(stain);
    return stain;
  });
  return {group,
    update(actors, now, figures) {
      for (const [i, stain] of stains.entries()) {
        const actor = actors[i], age = now - actor?.fellAt;
        // A plain true or false: the renderer draws anything whose flag is not exactly false, and a man who has not
        // been hit yet has no knockedDown at all.
        stain.visible = Boolean(actor?.footFightKind && actor.knockedDown && !actor.launch && !actor.flameAsh && (age >= .2 || actor.fellAt == null));
        if (!stain.visible) continue;
        const amount = actor.fellAt == null ? 1 : THREE.MathUtils.smoothstep(age, .18, .55);
        stain.scale.set(.48 * amount, 1, .55 * amount);
        // A man drawn in an Ash body falls backwards, away from the player; a block figure falls along his heading.
        const yaw = figures.drawnFallYawAt?.(i) ?? actor.yaw;
        stain.rotation.y = yaw;
        // Above the road strip laid 6 cm over the terrain at the gate.
        const behind = actor.fellFromLamp ? 0 : .92;
        stain.position.set(actor.x - behind * Math.sin(yaw), actor.y + figures.drawnShiftAt(i) + .085,
          actor.z - behind * Math.cos(yaw));
      }
    },
    dispose() { stainShape.dispose(); stainMat.dispose(); },
  };
}

// Each thrower has a sack in flight. They share the landing puff. The men on the girders throw the same sack
// (src/world/girder-men-look.js).
export function createLampEffects(capacity) {
  const group = new THREE.Group();
  group.name = 'Gate lamp sack';
  const cloth = new THREE.MeshStandardMaterial({color: 0x9b9383, roughness: 1, flatShading: true});
  const bagShape = new THREE.DodecahedronGeometry(.20);
  const neckShape = new THREE.ConeGeometry(.086, .14, 7);
  const sacks = Array.from({length: capacity}, () => {
    const sack = new THREE.Group();
    sack.name = 'Knotted ash sack';
    const bag = new THREE.Mesh(bagShape, cloth), neck = new THREE.Mesh(neckShape, cloth);
    bag.scale.set(.86, 1.12, .88);
    neck.position.y = .21;
    neck.rotation.z = Math.PI;
    sack.add(bag, neck);
    group.add(sack);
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
    update(world, drawnShift) {
      const now = world.clockSec;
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
    dispose() { for (const item of [bagShape, neckShape, cloth, ashShape, dust]) item.dispose(); },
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

// ASH-WAGON-FIXES: the Ash Men who come on foot to a camp at night carry a lamp at the belt, so that a defender sees them
// coming across the dark from where they set out, and Rell's "I can see his lamps coming back" is true. Each lamp is a
// small lantern at the right hip with a soft glow that keeps about the same size on screen from far off and shrinks close
// to, so it never fills the view at arm's length. A man who falls drops his lamp beside him, and it burns lower there.
export const BELT_LAMP = Object.freeze({hip: .92, side: .3, ahead: .1, sway: .05, glowPerMetre: .045,
  glowLeast: .18, glowMost: 2.4, dropped: .55});
function createBeltLamps(capacity) {
  const group = new THREE.Group();
  group.name = 'Ash Men belt lamps';
  const frameShape = new THREE.BoxGeometry(.13, .19, .13), glassShape = new THREE.BoxGeometry(.09, .12, .09);
  const frameMaterial = new THREE.MeshStandardMaterial({color: 0x2b2622, roughness: .8, metalness: .4});
  const glassMaterial = new THREE.MeshBasicMaterial({color: 0xffc070, toneMapped: false});
  const glowMap = (() => {
    const size = 32, data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const away = Math.min(1, Math.hypot((x + .5) / size * 2 - 1, (y + .5) / size * 2 - 1)), index = (y * size + x) * 4;
      data[index] = data[index + 1] = data[index + 2] = Math.round(Math.pow(1 - away, 2.6) * 255); data[index + 3] = 255;
    }
    const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
    return map;
  })();
  const glowMaterial = new THREE.SpriteMaterial({map: glowMap, color: 0xffb060, blending: THREE.AdditiveBlending,
    transparent: true, depthWrite: false, fog: false, toneMapped: false});
  const lamps = Array.from({length: capacity}, (_, index) => {
    const lamp = new THREE.Group(), frame = new THREE.Mesh(frameShape, frameMaterial), glass = new THREE.Mesh(glassShape, glassMaterial);
    const glow = new THREE.Sprite(glowMaterial);
    lamp.name = 'Belt lamp ' + (index + 1);
    glow.renderOrder = 3;
    lamp.add(frame, glass);
    lamp.visible = glow.visible = false;
    group.add(lamp, glow);
    return {lamp, glow};
  });
  return {group,
    update(actors, figures, player) {
      for (const [index, {lamp, glow}] of lamps.entries()) {
        const actor = actors[index];
        lamp.visible = glow.visible = Boolean(actor?.footFightKind === 'ash-searcher');
        if (!lamp.visible) continue;
        const yaw = actor.yaw ?? 0, feet = actor.y + figures.drawnShiftAt(index);
        const down = !!actor.knockedDown;
        const side = down ? BELT_LAMP.dropped : BELT_LAMP.side;
        const ahead = down ? 0 : BELT_LAMP.ahead + Math.sin((actor.walkedMetres ?? 0) * Math.PI / .72) * BELT_LAMP.sway;
        const x = actor.x + Math.cos(yaw) * side + Math.sin(yaw) * ahead;
        const z = actor.z - Math.sin(yaw) * side + Math.cos(yaw) * ahead;
        const y = feet + (down ? .1 : BELT_LAMP.hip);
        lamp.position.set(x, y, z);
        lamp.rotation.set(0, yaw, 0);
        const away = player ? Math.hypot(player.x - x, (player.y ?? y) - y, player.z - z) : 20;
        glow.position.set(x, y, z);
        glow.scale.setScalar(THREE.MathUtils.clamp(away * BELT_LAMP.glowPerMetre, BELT_LAMP.glowLeast, BELT_LAMP.glowMost) *
          (down ? .6 : 1));
      }
    },
    dispose() { for (const item of [frameShape, glassShape, frameMaterial, glassMaterial, glowMap, glowMaterial]) item.dispose(); },
  };
}

export function createBrandAshView({road = false, raidCapacity = 6, loadAsset} = {}) {
  const group = new THREE.Group();
  group.name = road ? 'Road riders and ash sacks' : 'Town Ash Men';
  group.visible = false;
  const capacity = road ? RIDER_RULE.maximumField : raidCapacity;
  const figureCapacity = road ? capacity * RIDER_RULE.crewPerCar : capacity;
  const figures = createAshFigures({capacity:figureCapacity,loadAsset});
  group.add(figures.group);
  // Road riders keep their ash ball. Foot fighters draw the knotted sack.
  const roadAshShape = road ? new THREE.SphereGeometry(.25, 8, 6) : null;
  const roadAshMaterial = road ? new THREE.MeshStandardMaterial({color: 0xaaa291, roughness: 1}) : null;
  const radius = road ? RIDER_RULE.ashRadius : F.kinds['ash-thrower'].throws.radius;
  const markShape = new THREE.RingGeometry(radius - R.ashMarkWidth, radius, 24);
  const markMaterial = new THREE.MeshBasicMaterial({color: 0xc6bfae,
    transparent: true, opacity: .65, side: THREE.DoubleSide, depthWrite: false});
  const warnings = Array.from({length: capacity}, () => {
    const warning = new THREE.Group();
    const roadAsh = road ? new THREE.Mesh(roadAshShape, roadAshMaterial) : null;
    const mark = new THREE.Mesh(markShape, markMaterial);
    mark.rotation.x = -Math.PI / 2;
    if (roadAsh) warning.add(roadAsh);
    warning.add(mark);
    warning.visible = false;
    group.add(warning);
    return {warning, roadAsh, mark};
  });
  let lampEffects, healthBars, groundStains, beltLamps;
  return {group, figures,
    update(worldJob, drawnShift, burner, player) {
      const job = worldJob?.job, step = job?.steps?.[job.stepIndex];
      const fight = worldJob?.riderFight, state = job?.stepState;
      const night2Fight = worldJob?.night2?.footFight;
      const stand = worldJob?.open?.parts.missions?.active;
      const defenceFight = !road && stand?.mission.kind === 'defend' ? stand.state.fight : null;
      const footFight = defenceFight ?? (night2Fight && (step?.id === 'wash-fight') === road ? night2Fight
        : !road && state?.brandAsh?.strikeCues ? state.brandAsh : null);
      // A scout knocked down by the car stays on the ground where he fell for the rest of the night's scenes.
      // OPEN-CHECKPOINTS: use the standing figure rig for the driver even before the road fight view exists.
      const driver = worldJob?.checkpointRoad?.driver;
      const gate = !road && worldJob?.night1 &&
        (step?.kind === 'night-1-carried' || step?.kind === 'night-1-lamp' && step.attacked);
      group.visible = road ? Boolean(fight) :
        Boolean(gate || footFight || driver || worldJob?.threadDefence || worldJob?.actors?.some(actor => actor.missionRetreat)) || step?.brand === true || worldJob?.night2 != null && (step?.id === 'scout' || worldJob.night2.scoutDowned === true);
      const participants = group.visible ? (worldJob.actors ?? []).filter(actor => road
        ? actor.riderCrew && actor.id !== driver : actor.brandAsh || actor.id === driver || footFight?.men[actor.id]) : [];
      const actors = participants.filter(actor => !actor.flameAsh || actor.flameAsh.age === 0);
      const townFight = !road && (step?.townEnding || step?.footFight) && !!footFight;
      const posed = gate || townFight || defenceFight || actors.some(actor => actor.footFightKind === 'ash-searcher') ||
        worldJob?.night2 && actors.some(actor => actor.footFightKind);
      const roster = posed ? actors.map(fighter => fighter.footFightKind ? {fighter,
        fightState: footFight?.men[fighter.id] ?? state?.brandAsh?.men?.[fighter.id],
        lampPose: footFightPose(fighter, footFight?.men[fighter.id] ?? state?.brandAsh?.men?.[fighter.id],
          state, worldJob.clockSec, gate ? burner : null)} : fighter) : actors;
      const checkpoint = worldJob?.checkpointRoad?.external ?? worldJob?.open?.parts?.checkpoints?.encounter;
      figures.update(roster, {active:group.visible, drawnShift, time:worldJob?.clockSec, player,
        raid:step?.kind==='town-raid', keepRoadCrew:checkpoint && checkpoint.group!=='ash-men'});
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
      // The men who come to a camp at night, and the same men walking off again, carry their lamps.
      const lampsLit = !road && Boolean(defenceFight || worldJob?.threadDefence ||
        actors.some(actor => actor.footFightKind === 'ash-searcher' && actor.missionRetreat));
      if (lampsLit && !beltLamps) { beltLamps = createBeltLamps(figureCapacity); group.add(beltLamps.group); }
      if (beltLamps) beltLamps.group.visible = lampsLit;
      if (lampsLit) beltLamps.update(actors, figures, player);
      if (posed && !groundStains) { groundStains = createFightStains(figureCapacity); group.add(groundStains.group); }
      if (groundStains) {
        groundStains.group.name = gate ? 'Gate lamp fight' : townFight ? 'Town fight ground stains' : 'Night 2 ground stains';
        groundStains.group.visible = Boolean(posed);
        groundStains.update(actors, worldJob?.clockSec, figures);
      }
      const showSacks = gate || townFight;
      if (showSacks && !lampEffects) {
        lampEffects = createLampEffects(capacity);
        group.add(lampEffects.group);
      }
      if (lampEffects) {
        lampEffects.group.visible = Boolean(showSacks);
        for (const sack of lampEffects.sacks) sack.visible = false;
      }
      if (showSacks) lampEffects.update(worldJob, drawnShift);
      let flightIndex = 0;
      for (let index = 0; index < capacity; index++) {
        const actor = participants[index], man = footFight?.men[actor?.id];
        const ash = road ? fight?.ash?.[index] : showSacks ? man?.ash : null;
        const {warning, roadAsh, mark} = warnings[index];
        warning.visible = Boolean(group.visible && ash?.from);
        if (!warning.visible) continue;
        const source = ash.from, target = ash.position;
        const flightSeconds = road ? RIDER_RULE.ashFlightSec : ash.flightSeconds;
        const share = THREE.MathUtils.clamp(1 - ash.remaining / flightSeconds, 0, 1);
        const figure = roadAsh ?? lampEffects.sacks[flightIndex++];
        const atRelease = !road && actor.x === source.x && actor.y === source.y && actor.z === source.z;
        const drawIndex = atRelease ? actors.indexOf(actor) : -1;
        const sourceShift = drawIndex >= 0 ? figures.drawnShiftAt(drawIndex)
          : drawnShift?.(source.x, source.z, source.y, undefined, figure) ?? 0;
        const targetShift = drawnShift?.(target.x, target.z, target.y, undefined, mark) ?? 0;
        figure.position.set(THREE.MathUtils.lerp(source.x, target.x, share),
          THREE.MathUtils.lerp(source.y + sourceShift + R.ashReleaseHeight, target.y + targetShift, share) +
            Math.sin(share * Math.PI) * R.ashArcHeight,
          THREE.MathUtils.lerp(source.z, target.z, share));
        mark.position.set(target.x, target.y + targetShift + R.ashMarkLift, target.z);
        const throwRule = F.kinds[man?.kind]?.throws;
        mark.scale.setScalar(!road && throwRule ? throwRule.radius / radius : 1);
        if (showSacks) {
          const yaw = Math.atan2(target.x - source.x, target.z - source.z);
          figure.visible = true;
          figure.position.x += (.45 * Math.cos(yaw) + .35 * Math.sin(yaw)) * (1 - share);
          figure.position.z += (-.45 * Math.sin(yaw) + .35 * Math.cos(yaw)) * (1 - share);
          figure.position.y += (.04 * (1 - share) + .12 * share);
          figure.rotation.set(share * 5, yaw, .3);
        }
      }
    },
    dispose() {
      groundStains?.dispose();
      beltLamps?.dispose();
      lampEffects?.dispose();
      healthBars?.dispose();
      figures.dispose();
      roadAshShape?.dispose(); roadAshMaterial?.dispose(); markShape.dispose(); markMaterial.dispose();
      group.clear(); group.visible = false;
    },
  };
}
