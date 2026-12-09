// HOME-GROUND-4: mounted Road Rats. The cage, exposed motor, staggered wheels and
// colours follow the parked Rats' Nest buggies. The trail bike follows the TC90 photo.
// The existing Road Rat figures sit on them. Every pose comes from the home rule.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {scrapBuilder, yardSurface} from '../../scablands-yard-look.js';
import {createStoryPeople} from '../../jobs/story-people.js';
import {createStoryPeopleView} from '../../story-people-view.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {bikeSurface, drawRaidBike, fitBikeRider, resetBikeRiderLean} from '../../../trail-bike.js';
import {HOME_SNEAK} from '../content/home-ground.js';

// Shared geometry: a bought ride is the same bike or buggy seen at the fence.
export function createHomeRideModel(kind, shared = null) {
  const geometry = [], materials = [];
  const keep = shared?.keep ?? (value => { geometry.push(value); return value; });
  const steel = shared?.steel ?? yardSurface(), bikeSteel = shared?.bikeSteel ?? bikeSurface();
  const rubber = shared?.rubber ?? new THREE.MeshStandardMaterial({color: 0x24221f, roughness: .96});
  const rim = shared?.rim ?? new THREE.MeshStandardMaterial({color: 0x76634e, roughness: .65, metalness: .7});
  const bikeRim = shared?.bikeRim ?? new THREE.MeshStandardMaterial({color: 0x96978b, roughness: .72, metalness: .22});
  if (!shared) materials.push(steel, bikeSteel, rubber, rim, bikeRim);
    const root = new THREE.Group(); root.name = 'home-raid-' + kind;
    const builder = scrapBuilder(), f = builder.frame(0, 0, 0, 0), wheels = [];
    const tube = (a, b, width = .06, color = 0x56463a) => f.strut(a, b, width, color);
    const wheel = (x, z, radius, width) => {
      const spin = new THREE.Group(); spin.position.set(x, radius, z); root.add(spin);
      const tyre = new THREE.Mesh(keep(new THREE.TorusGeometry(radius - width / 2, width / 2, 8, 20).rotateY(Math.PI / 2)), rubber);
      const hub = new THREE.Mesh(keep(new THREE.CylinderGeometry(radius * .45, radius * .45, width * 1.06, 10).rotateZ(Math.PI / 2)), rim);
      spin.add(tyre, hub);
      for (let n = 0; n < 6; n++) {
        const spoke = new THREE.Mesh(keep(new THREE.BoxGeometry(width * .7, radius * 1.6, .035)), rim);
        spoke.rotation.x = n * Math.PI / 3; spin.add(spoke);
      }
      wheels.push({spin, radius});
      const blocks = [];
      for (let n = 0; n < 22; n++) {
        const angle = n * Math.PI / 11;
        blocks.push(new THREE.BoxGeometry(width * 1.08, .055, .09)
          .rotateX(angle).translate(0, Math.cos(angle) * radius, Math.sin(angle) * radius));
      }
      spin.add(new THREE.Mesh(keep(mergeGeometries(blocks, false)), rubber));
      blocks.forEach(block => block.dispose());
    };
    if (kind === 'bike') {
      drawRaidBike(f, root, wheels, keep, rubber, bikeRim);
    } else if (kind === 'crate') {
      f.box(.85, .65, .85, 0, .325, 0, 0x68543b, {ribs: true});
      for (const x of [-.3, .3]) f.box(.07, .68, .89, x, .34, 0, 0x393630);
      f.box(.65, .08, .5, 0, .7, 0, 0x625b4d);
    } else {
      for (const side of [-1, 1]) {
        for (const [z, radius] of [[1.05, .38], [-1.05, .47]]) {
          wheel(side * .89, z, radius, .28);
          tube([side * .41, .41, z + .3], [side * .89, radius, z], .07);
        }
        const rail = [[side * .45, .55, 1.64], [side * .56, .76, .47], [side * .48, 1.52, -.02],
          [side * .47, 1.58, -.67], [side * .6, .68, -1.44]];
        for (let n = 1; n < rail.length; n++) tube(rail[n - 1], rail[n], .09);
        tube([side * .64, .45, .85], [side * .65, .5, -1.4], .08);
        tube([side * .59, .53, .54], [side * .47, 1.58, -.67], .046, 0x87372d);
      }
      for (const [y, z] of [[1.52, -.02], [1.58, -.67], [.53, 1.65]]) tube([-.47, y, z], [.47, y, z]);
      f.box(.95, .09, 1.05, 0, .63, 1.04, 0x87372d, {ribs: true, lean: -.15});
      f.box(1.02, .07, .7, 0, 1.6, -.34, 0x67543e, {ribs: true});
      f.box(.81, .12, 1.22, 0, .39, -.16, 0x302d28);
      f.box(.55, .57, .14, 0, .79, -.55, 0x292722);
      f.box(.67, .44, .56, 0, .61, -1.16, 0x403b33, {ribs: true});
      for (const side of [-1, 1]) {
        tube([side * .25, .66, -1.12], [side * .41, .91, -1.49], .1);
        f.box(.2, .2, .1, side * .38, .69, 1.5, 0xc3b887);
      }
    }
    const body = new THREE.Mesh(keep(mergeGeometries(builder.parts, false)), kind === 'bike' ? bikeSteel : steel);
    builder.parts.forEach(part => part.dispose()); root.add(body);
    root.traverse(node => { if (node.isMesh) node.castShadow = node.receiveShadow = true; });
  return {root, wheels, body, dispose() { geometry.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); }};
}

export function createHomeRaidersLook(loadAsset) {
  const group = new THREE.Group(); group.name = 'home-road-rats';
  const figures = createStoryPeopleView(loadAsset); group.add(figures.group);
  const friendsView = createStoryPeopleView(loadAsset); group.add(friendsView.group);
  const steel = yardSurface(), rubber = new THREE.MeshStandardMaterial({color: 0x24221f, roughness: .96});
  const rim = new THREE.MeshStandardMaterial({color: 0x76634e, roughness: .65, metalness: .7});
  const bikeRim = new THREE.MeshStandardMaterial({color: 0x96978b, roughness: .72, metalness: .22});
  const wreckBikeRim = bikeRim.clone(); wreckBikeRim.color.setHex(0x41413b);
  const bikeSteel = bikeSurface(), wreckBikeSteel = bikeSurface(true);
  const darkSteel = steel.clone(); darkSteel.color.setHex(0x45413b);
  const darkRim = rim.clone(); darkRim.color.setHex(0x37342f);
  const geometry = [], models = new Map(), riderIds = new WeakMap();
  const keep = value => { geometry.push(value); return value; };
  const wire = new THREE.Group(); wire.name = 'home-raidout-wire'; group.add(wire);
  for (let n = 0; n < 6; n++) {
    const rail = new THREE.Mesh(keep(new THREE.BoxGeometry(.025, .025, 2.2)), rim);
    rail.position.y = .25 + n * .35; wire.add(rail);
  }
  for (const z of [-1.05, 1.05]) {
    const post = new THREE.Mesh(keep(new THREE.BoxGeometry(.06, 2.2, .06)), rim);
    post.position.set(0, 1.1, z); wire.add(post);
  }
  let cast = [], castKey = '', friends = [], friendsKey = '';
  function model(kind, id) {
    if (models.has(id)) return models.get(id);
    const result = createHomeRideModel(kind, {keep, steel, bikeSteel, rubber, rim, bikeRim});
    const {root} = result;
    group.add(root); models.set(id, result); return result;
  }
  return {
    group,
    update(world, here, seconds, shift) {
      const home = world.open?.parts.home, out = home?.raidOut, timber = home?.timberRun;
      const raid = timber?.battle ?? timber?.roadRaid ?? out ?? home?.muleWork?.battle ??
        (home?.collectionWork?.returnChase ?? (home?.collectionWork?.departed ? null : home?.collectionWork?.escort)) ?? home?.raid;
      const rows = [...(raid?.riders ?? [])];
      const dropped = raid?.sneaks?.[0], age = (raid?.seconds ?? 0) - HOME_SNEAK.dropSeconds;
      // This bike only drops off the foot Rat. It pulls away from the house and leaves no hit body or wreck.
      if (dropped && age >= -1e-8 && age < 7) {
        const {x, z} = raid.normal, travel = Math.max(0, age) * 11;
        rows.push({id: raid.id + '/drop-bike', kind: 'bike', health: 1, travel,
          position: {x: dropped.from.x + (travel + 1) * z - travel * x * .25,
            z: dropped.from.z - (travel + 1) * x - travel * z * .25}, yaw: Math.atan2(z - x * .25, -x - z * .25)});
      }
      const record = world.open?.world?.open?.home;
      const friendRows = timber?.battle?.friends ?? out?.friends ?? home?.muleWork?.battle?.friends ?? [];
      wire.visible = !!out && !friendRows.some(row => row.id === 'finch');
      if (wire.visible) { const p = out.nest.insideBack; wire.position.set(p.x, scablandsSurfaceHeightAt(p.x, p.z) + (shift?.(p.x, p.z) ?? 0), p.z); }
      const placements = friendRows.filter(row => !row.riding).map(row => ({id: 'raidout-friend/' + row.id,
        figure: row.figure, position: {...row.position, y: row.position.y ?? scablandsSurfaceHeightAt(row.position.x, row.position.z)},
        yaw: row.yaw, action: row.health <= 0 ? 'sit' : 'walk'}));
      const nextFriendsKey = placements.map(row => row.id + '/' + row.figure).join(',');
      if (nextFriendsKey !== friendsKey) { friendsKey = nextFriendsKey; friends = createStoryPeople(placements); }
      placements.forEach((row, n) => Object.assign(friends[n], {position: row.position, yaw: row.yaw, action: row.action}));
      friends.forEach(person => { person.distance = friendRows.find(row => 'raidout-friend/' + row.id === person.id).walked; });
      friendsView.update({open: world.open, storyPeople: friends}, here, seconds, shift);
      const alive = rows.filter(row => row.health > 0 && !row.fled);
      for (const value of models.values()) value.root.visible = false;
      let bedIndex = 0;
      const loot = (record?.loot ?? []).flatMap((piece, index) => {
        const bed = piece.position === 'bed';
        if (bed && !world.open?.parts.home?.flatbedOuting) return [];
        const truck = record.flatbed, slot = bedIndex;
        if (bed) bedIndex++;
        // Three transverse spaces on the existing flatbed. Wrecks keep their full-size silhouette.
        const behind = -.1 - slot * 1.3, yaw = bed ? truck.yaw + Math.PI / 2 : piece.position.yaw;
        const position = bed ? {x: truck.x + Math.sin(truck.yaw) * behind, z: truck.z + Math.cos(truck.yaw) * behind} : piece.position;
        return [{id: `home-loot/${piece.kind}/${index}`, kind: piece.kind, position, yaw, health: 0, travel: 0, bed}];
      });
      const crates = (out?.crates ?? []).flatMap((row, n) => {
        if (row.loaded && out.vehicle === 'car') return [];
        if (row.carried) return home.standing ? [{...row, position: {x: home.standing.x + Math.sin(home.standing.yaw) * .8,
          y: home.standing.y, z: home.standing.z + Math.cos(home.standing.yaw) * .8}, lift: .8}] : [];
        if (!row.loaded) return [row];
        const truck = record.flatbed, behind = -.1 - out.crates.filter((item, index) => index < n && item.loaded).length * 1.3;
        return [{...row, position: {x: truck.x + Math.sin(truck.yaw) * behind, z: truck.z + Math.cos(truck.yaw) * behind}, bed: true}];
      });
      // RADIO-HOLDOUT-HOME: a later wave's Rat on foot is a walking figure, drawn with the cast below, and has no machine.
      for (const row of [...rows.filter(row => !row.foot), ...loot, ...crates]) {
        const {root, wheels, body} = model(row.kind, row.id), {x, z} = row.position;
        const wreck = row.health <= 0 && row.kind !== 'crate';
        root.visible = !row.fled;
        const groundX = row.bed ? record.flatbed.x : x, groundZ = row.bed ? record.flatbed.z : z;
        root.position.set(x, (row.carried ? row.position.y ?? scablandsSurfaceHeightAt(x, z) : scablandsSurfaceHeightAt(groundX, groundZ)) +
          (shift?.(groundX, groundZ) ?? 0) + (row.bed ? 1.5125 : row.lift ?? 0) + (row.hop ?? 0), z);
        root.rotation.set(0, row.yaw, wreck ? row.kind === 'bike' ? 1.2 : .18 : 0);
        if (row.toppled) {
          const t = Math.max(0, Math.min(1, seconds - row.toppled.at));
          root.rotation.z = t * (row.kind === 'bike' ? 1.5 : 2.6);
          if (row.toppled.thrown) {
            root.position.x = row.toppled.from.x + (row.position.x - row.toppled.from.x) * t;
            root.position.z = row.toppled.from.z + (row.position.z - row.toppled.from.z) * t;
            root.position.y += Math.sin(t * Math.PI) * 2;
          }
        }
        body.material = row.kind === 'bike' ? (wreck ? wreckBikeSteel : bikeSteel) : (wreck ? darkSteel : steel);
        body.scale.set(1, wreck ? .72 : 1, wreck ? .92 : 1);
        for (const {spin} of wheels) spin.traverse(mesh => { if (mesh.isMesh && (mesh.material === rim || mesh.material === darkRim)) mesh.material = wreck ? darkRim : rim; });
        if (row.kind === 'bike') for (const {spin} of wheels) spin.traverse(mesh => {
          if (mesh.isMesh && (mesh.material === bikeRim || mesh.material === wreckBikeRim)) mesh.material = wreck ? wreckBikeRim : bikeRim;
        });
        for (const {spin, radius} of wheels) spin.rotation.x = row.travel / radius;
      }
      const key = alive.map(row => row.id).join('|');
      // A Rat on foot walks, and climbs a tin panel in the sneak's arc.
      const lift = row => row.foot ? (row.climb ? Math.sin(Math.PI * row.climb.elapsed / HOME_SNEAK.climb) * 1.8 : 0) : .15 + (row.hop ?? 0);
      if (key !== castKey) {
        castKey = key;
        // A Rat on foot is made standing and set walking each frame below, as the sneaks' look does: a figure made
        // walking needs a path, and the raid gives him a place, not a path.
        cast = createStoryPeople(alive.map((row, index) => row.foot ? {id: row.id, figure: 'road-rat-lamp', action: 'stand',
          position: {x: row.position.x, y: scablandsSurfaceHeightAt(row.position.x, row.position.z) + lift(row), z: row.position.z},
          yaw: row.yaw} : {id: row.id,
          figure: row.kind === 'bike' || index % 2 ? 'road-rat-lookout' : 'road-rat-lamp', action: 'sit', seat: 'handcart',
          position: {x: row.position.x, y: scablandsSurfaceHeightAt(row.position.x, row.position.z) + lift(row), z: row.position.z}, yaw: row.yaw}));
      }
      cast.forEach((person, index) => {
        const row = alive[index], {x, z} = row.position;
        person.position = {x, z, y: scablandsSurfaceHeightAt(x, z) + lift(row)}; person.yaw = row.yaw;
        if (row.foot) Object.assign(person, {action: row.climb ? 'stand' : 'walk', distance: row.travel ?? 0});
      });
      // The shared pose's ground correction starts upright, never from last frame's lean.
      for (const root of figures.group.children) resetBikeRiderLean(root);
      figures.update({open: world.open, storyPeople: cast}, here, seconds, shift);
      // Lean the existing seated figures into the handlebars, without changing their rule poses.
      const unmatched = new Map(alive.map(row => [row.id, row]));
      figures.group.children.forEach(root => {
        if (!root.visible || !root.name.startsWith('story-person-')) return;
        // Capture identity once after loading. Two riders can reach the same coop door;
        // use heading to tell new roots apart and consume each candidate only once.
        let rider = unmatched.get(riderIds.get(root));
        if (!rider) {
          const angle = row => Math.abs(Math.atan2(Math.sin(row.yaw - root.rotation.y), Math.cos(row.yaw - root.rotation.y)));
          rider = [...unmatched.values()].filter(row => Math.abs(row.position.x - root.position.x) < .0001 &&
            Math.abs(row.position.z - root.position.z) < .0001).sort((a, b) => angle(a) - angle(b))[0];
          if (rider) riderIds.set(root, rider.id);
        }
        if (!rider) return;
        unmatched.delete(rider.id);
        if (rider.foot) return;
        root.rotation.order = 'YXZ';
        root.rotation.x = rider?.kind === 'bike' ? .26 : .08;
        if (rider?.kind === 'bike') {
          root.position.x -= Math.sin(rider.yaw) * .53;
          root.position.z -= Math.cos(rider.yaw) * .53;
          root.position.y += .08;
          fitBikeRider(root, models.get(rider.id).root);
        }
      });
    },
    dispose() { figures.dispose(); friendsView.dispose(); models.forEach(model => model.dispose()); geometry.forEach(part => part.dispose()); steel.dispose(); bikeSteel.dispose(); wreckBikeSteel.dispose(); bikeRim.dispose(); wreckBikeRim.dispose(); darkSteel.dispose(); darkRim.dispose(); rubber.dispose(); rim.dispose(); group.clear(); },
  };
}
