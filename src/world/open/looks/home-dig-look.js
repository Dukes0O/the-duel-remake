import {homeBounds} from '../content/home-bounds.js';
// Home Ground's dug water, the cellar hatch and the bucket's working outline. The land's existing edited-ground
// view draws the actual cuts, as it does in the Dig. This view reads the record and never changes it.
import * as THREE from 'three';
import {HOME_DIG, HOME_POND} from '../content/home-ground.js';
import {buildInLand, groundPoint, pondInLand, pondConnected, wellInLand} from '../home-rule.js';
import {scablandsNaturalHeightAt} from '../../scablands-ground.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createGrainWear} from './dace-look-kit.js';
import {makeRng} from '../../../rng.js';
import {openHomeDitches} from '../content/home-filter.js';

export function createHomeDigLook(parent, ground) {
  const group = new THREE.Group(); group.name = 'home-digging'; parent.add(group);
  const geometries = [], keep = shape => (geometries.push(shape), shape);
  const materials = {
    water: new THREE.MeshStandardMaterial({color: 0x547a74, roughness: .26, metalness: .18, transparent: true, opacity: .8}),
    pipe: new THREE.MeshStandardMaterial({color: 0x645d4c, roughness: .82, metalness: .4}),
    rim: new THREE.MeshStandardMaterial({color: 0x756e60, roughness: 1}),
    dark: new THREE.MeshStandardMaterial({color: 0x26241e, roughness: 1}),
    wood: new THREE.MeshStandardMaterial({color: 0x66563e, roughness: 1}),
    outline: new THREE.LineBasicMaterial({color: 0xe8e2cf}),
  };
  const box = keep(new THREE.BoxGeometry(1, 1, 1));
  const water = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), materials.water);
  water.name = 'home-pond-water'; water.receiveShadow = true; group.add(water);
  const pipe = new THREE.Mesh(keep(new THREE.CylinderGeometry(.035, .035, 1, 8)), materials.pipe);
  pipe.name = 'home-pond-pipe'; group.add(pipe);
  const cellar = new THREE.Group(); cellar.name = 'home-cellar-hatch'; group.add(cellar);
  function slab(material, x, y, z, w, h, d) {
    const mesh = new THREE.Mesh(box, material); mesh.position.set(x, y, z); mesh.scale.set(w, h, d);
    mesh.receiveShadow = mesh.castShadow = true; cellar.add(mesh); return mesh;
  }
  slab(materials.dark, 0, .09, 0, 1.25, .05, 1.5);
  for (const x of [-.7, .7]) slab(materials.rim, x, .14, 0, .15, .18, 1.8);
  for (const z of [-.85, .85]) slab(materials.rim, 0, .14, z, 1.55, .18, .15);
  const hatch = slab(materials.wood, .86, .5, 0, 1.25, .1, 1.5); hatch.rotation.z = .65;
  for (const z of [-.55, .55]) slab(materials.pipe, .86, .54, z, 1.15, .04, .08).rotation.z = .65;
  const outline = new THREE.LineSegments(keep(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, .04, 1))), materials.outline);
  outline.name = 'home-bucket-mark'; group.add(outline);
  const up = new THREE.Vector3(0, 1, 0);
  const earthWear = createGrainWear({bleach: .08, blotch: .7, dusty: 0});
  materials.earth = earthWear.apply(new THREE.MeshStandardMaterial({color: 0x443021, roughness: 1,
    vertexColors: true, side: THREE.DoubleSide}));
  const ditch = new THREE.Group();
  ditch.name = 'home-ditch-earth'; group.add(ditch);
  let ditchKey = '', ditchGeometry = null;
  function drawDitches(cells, shift, bounds) {
    const key = JSON.stringify([cells, bounds, shift?.(0, 0)]);
    if (key === ditchKey) return;
    ditchKey = key;
    ditch.clear(); ditchGeometry?.dispose(); ditchGeometry = null;
    if (!cells.length) return;
    const parts = [], positions = [], colours = [];
    const has = (i, j) => cells.some(cell => cell.i === i && cell.j === j);
    const base = (x, z) => scablandsNaturalHeightAt(x, z) + (shift?.(x, z) ?? 0);
    const triangle = (a, b, c, tone) => {
      positions.push(...a, ...b, ...c);
      for (let n = 0; n < 3; n++) colours.push(tone, tone * .92, tone * .8);
    };
    const quad = (a, b, c, d, tone) => { triangle(a, b, c, tone); triangle(a, c, d, tone); };
    for (const cell of cells) {
      const at = groundPoint(cell.i, cell.j), rng = makeRng(971 + cell.i * 53 + cell.j * 103);
      // A pitched, dark floor lies a metre and a half below the uncut rim.
      const p = (x, z, drop) => [x, base(x, z) - drop + .018, z];
      quad(p(at.x, at.z, HOME_DIG.depth), p(at.x + 2, at.z, HOME_DIG.depth),
        p(at.x + 2, at.z + 2, HOME_DIG.depth), p(at.x, at.z + 2, HOME_DIG.depth), .53);
      const sides = [[-1, 0, [0, 0], [0, 2]], [1, 0, [2, 2], [2, 0]], [0, -1, [2, 0], [0, 0]], [0, 1, [0, 2], [2, 2]]];
      for (const [di, dj, a, b] of sides) {
        if (has(cell.i + di, cell.j + dj)) continue;
        for (let n = 0; n < 8; n++) {
          const u = n / 8, v = (n + 1) / 8;
          const x = at.x + a[0] + (b[0] - a[0]) * u, z = at.z + a[1] + (b[1] - a[1]) * u;
          const xx = at.x + a[0] + (b[0] - a[0]) * v, zz = at.z + a[1] + (b[1] - a[1]) * v;
          // Earth bands, torn roots and bucket teeth read down the face.
          for (let band = 0; band < 3; band++) quad(p(x, z, band * .5), p(xx, zz, band * .5),
            p(xx, zz, (band + 1) * .5), p(x, z, (band + 1) * .5), (.70 + band * .12) * (.76 + rng.float() * .34));
        }
      }
      // Deposit outside the saved edge, away from the fence and machine lane.
      const horizontal = cell.j < bounds.j0 || cell.j >= bounds.j1;
      const sign = horizontal ? (cell.j < bounds.j0 ? -1 : 1) : (cell.i < bounds.i0 ? -1 : 1);
      for (let n = 0; n < 7; n++) {
        const along = .12 + n * .29, offset = 2.35 + rng.float() * .35;
        const x = at.x + (horizontal ? along : sign < 0 ? 2 - offset : offset);
        const z = at.z + (horizontal ? sign < 0 ? 2 - offset : offset : along);
        const mound = new THREE.IcosahedronGeometry(1, 1), points = mound.attributes.position, tones = [];
        for (let v = 0; v < points.count; v++) {
          const noise = .8 + rng.float() * .35;
          points.setXYZ(v, points.getX(v) * noise, points.getY(v) * noise, points.getZ(v) * noise);
          const shade = .75 + rng.float() * .45;
          tones.push(shade, shade * .91, shade * .78);
        }
        mound.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3)); mound.deleteAttribute('uv');
        mound.scale(horizontal ? .42 : .70, .34 + rng.float() * .19, horizontal ? .70 : .42);
        mound.translate(x, base(x, z) + .10, z); parts.push(mound);
      }
    }
    const faces = new THREE.BufferGeometry();
    faces.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    faces.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3)); faces.computeVertexNormals(); parts.push(faces);
    ditchGeometry = mergeGeometries(parts); parts.forEach(p => p.dispose());
    const earth = new THREE.Mesh(ditchGeometry, materials.earth);
    earth.name = 'ditch walls floor and spoil'; earth.castShadow = earth.receiveShadow = true; ditch.add(earth);
  }
  return {
    update(record, state, shift) {
      group.visible = !!record;
      if (!record) return;
      drawDitches(openHomeDitches(record), shift, homeBounds(record));
      const pond = record.pond;
      water.visible = !!pond && pond.litres > 0;
      pipe.visible = pondConnected(record);
      if (pond) {
        const at = pondInLand(pond), share = pond.litres / HOME_POND.litres;
        const depth = HOME_DIG.depth * pond.scoops / HOME_DIG.scoops;
        const base = ground(at.x, at.z, shift);
        water.position.set(at.x, base + share * HOME_DIG.depth + .025, at.z);
        const width = Math.min(3.9, 2 + share * 2); water.scale.set(width, 1, width);
        if (pipe.visible) {
          const well = wellInLand(record.well), a = new THREE.Vector3(well.x, ground(well.x, well.z, shift) + .18, well.z);
          const b = new THREE.Vector3(at.x - 1.8, base + depth + .08, at.z);
          pipe.position.copy(a).add(b).multiplyScalar(.5); pipe.scale.y = a.distanceTo(b);
          pipe.quaternion.setFromUnitVectors(up, b.sub(a).normalize());
        }
      }
      const shed = record.builds.find(row => row.kind === 'shed' && row.stage >= 1) ??
        record.piles?.find(pile => pile.building.kind === 'shed')?.building;
      cellar.visible = !!shed && record.cellar?.dug > 0;
      if (cellar.visible) {
        const at = buildInLand(shed);
        cellar.position.set(at.x, ground(at.x, at.z, shift) + .04, at.z); cellar.rotation.y = at.heading;
        cellar.scale.setScalar(.65 + .35 * record.cellar.dug / HOME_DIG.scoops);
        hatch.visible = record.cellar.dug === HOME_DIG.scoops;
      }
      const target = state.digger?.target;
      outline.visible = !!target;
      if (target) {
        const building = ['tear', 'cellar'].includes(target.kind) && target.row;
        const width = target.kind === 'pond' ? 4 : 2;
        const at = building ? buildInLand(building) : groundPoint(target.cell.i + width / 4, target.cell.j + width / 4);
        const depth = target.kind === 'pond' && record.pond ? HOME_DIG.depth * record.pond.scoops / HOME_DIG.scoops : 0;
        outline.position.set(at.x, ground(at.x, at.z, shift) + depth + .08, at.z);
        outline.scale.set(building ? at.width : width, 1, building ? at.depth : width);
        materials.outline.color.setHex(target.reason ? 0xe0442c : 0xe8e2cf);
      }
    },
    dispose() { group.removeFromParent(); ditchGeometry?.dispose(); geometries.forEach(shape => shape.dispose()); Object.values(materials).forEach(material => material.dispose()); },
  };
}
