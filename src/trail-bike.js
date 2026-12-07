import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {scrapNoise} from './world/scrap-look.js';

// TC90 photo cropped from round-1: wheel centres (180,350)/(610,350), radius ~105 px;
// saddle y=200, tank y=150..225, steering head (510,205). +Z is forward.
// Rat repairs change the finish, not those proportions. All parts stay in one body draw.
export function bikeSurface(dark = false) {
  const material = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .84,
    metalness: .12, color: dark ? 0x55504a : 0xffffff, side: THREE.DoubleSide});
  material.onBeforeCompile = shader => {
    shader.uniforms.bikeNoise = {value: scrapNoise()};
    shader.vertexShader = shader.vertexShader.replace('#include <common>',
      '#include <common>\nvarying vec3 bikePoint;').replace('#include <begin_vertex>',
      '#include <begin_vertex>\nbikePoint = position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
      '#include <common>\nuniform sampler2D bikeNoise; varying vec3 bikePoint;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 grain = texture2D(bikeNoise, bikePoint.zy * 3.7 + bikePoint.x * .3).rgb;
        float wearPatch = texture2D(bikeNoise, bikePoint.zy * .8 + bikePoint.x).r;
        // The grey aluminium cases take grime, not the brown rust of painted steel.
        float metal = smoothstep(.025, .075, max(diffuseColor.r, diffuseColor.g) - diffuseColor.b);
        float rust = smoothstep(.53,.65,wearPatch + grain.g * .12) * metal;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12,.048,.018), rust * .78);
        diffuseColor.rgb *= (.72 + .38 * grain.g) * (1.0 - .23 * smoothstep(.52,.68,wearPatch));
        diffuseColor.rgb *= 1.0 - .17 * smoothstep(.60,.72,grain.b);
      `);
  };
  material.customProgramCacheKey = () => 'home-bike-wear-1';
  return material;
}

function bikeTube(a, b, radius, sides = 7) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), along = to.clone().sub(from);
  return new THREE.CylinderGeometry(radius, radius, along.length(), sides, 1)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize()))
    .translate(...from.add(to).multiplyScalar(.5).toArray());
}

// Closed rounded cross-sections: z, bottom, top, half-width. The side dent is in the skin.
function bikeShell(stations, dent = false) {
  const vertices = [], indices = [], sides = 12;
  stations.forEach(([z, bottom, top, width], row) => {
    for (let n = 0; n < sides; n++) {
      const a = n / sides * Math.PI * 2;
      const pinch = dent && row === 3 && n > 6 && n < 10 ? .77 : 1;
      vertices.push(Math.cos(a) * width * pinch, (top + bottom) / 2 + Math.sin(a) * (top - bottom) / 2, z);
      if (row) {
        const i = row * sides + n, j = row * sides + (n + 1) % sides;
        indices.push(i - sides, j, i, i - sides, j - sides, j);
      }
    }
  });
  for (let n = 1; n < sides - 1; n++) {
    indices.push(0, n + 1, n);
    const last = (stations.length - 1) * sides;
    indices.push(last, last + n, last + n + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(vertices.length / 3 * 2), 2));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}

export function drawRaidBike(f, root, wheels, keep, rubber, rim, {jerrycan = true} = {}) {
  const add = (geometry, color) => { f.add(geometry, color); geometry.dispose(); };
  const tube = (a, b, radius = .016, color = 0x343735) => add(bikeTube(a, b, radius), color);
  const round = (r, length, x, y, z, color, axis = 'x') => {
    const piece = new THREE.CylinderGeometry(r, r, length, 12);
    if (axis === 'x') piece.rotateZ(Math.PI / 2);
    if (axis === 'z') piece.rotateX(Math.PI / 2);
    add(piece.translate(x, y, z), color);
  };
  for (const [z, radius, width] of [[-.67, .31, .105], [.68, .33, .085]]) {
    const spin = new THREE.Group(); spin.position.set(0, radius, z); root.add(spin);
    const tyreParts = [new THREE.TorusGeometry(radius - .032, .032, 7, 40).rotateY(Math.PI / 2).scale(width / .064, 1, 1)];
    for (let n = 0; n < 40; n++) for (const side of [-1, 0, 1]) {
      const angle = (n + (side === 0 ? .45 : 0)) * Math.PI / 20;
      tyreParts.push(new THREE.BoxGeometry(width * .36, .017, .027).rotateY(side * .18)
        .translate(side * width * .32, radius - .001, 0).rotateX(angle));
    }
    const metalParts = [new THREE.CylinderGeometry(.061, .061, width * 1.12, 12).rotateZ(Math.PI / 2)];
    for (const side of [-1, 1]) {
      metalParts.push(new THREE.TorusGeometry(radius - .059, .009, 5, 40).rotateY(Math.PI / 2).translate(side * width * .28, 0, 0));
      for (let n = 0; n < 18; n++) {
        const a = (n + (side > 0 ? .5 : 0)) * Math.PI / 9, b = a + side * .32;
        metalParts.push(bikeTube([side * width * .46, Math.cos(a) * .05, Math.sin(a) * .05],
          [side * width * .22, Math.cos(b) * (radius - .06), Math.sin(b) * (radius - .06)], .0028, 4));
      }
    }
    for (const [parts, material] of [[tyreParts, rubber], [metalParts, rim]]) {
      spin.add(new THREE.Mesh(keep(mergeGeometries(parts, false)), material));
      parts.forEach(part => part.dispose());
    }
    wheels.push({spin, radius});
  }
  for (const side of [-1, 1]) {
    const x = side * .085;
    // Cradle, swing arm and seat stays leave daylight round the small motor.
    tube([x,.31,-.67],[x,.34,-.12],.019);
    tube([x,.34,-.12],[x,.78,-.28]); tube([x,.78,-.28],[x,.91,.36]);
    tube([x,.91,.36],[x,.35,.18]); tube([x,.35,.18],[x,.34,-.12]);
    tube([x,.78,-.28],[x,.77,-.68]); tube([x,.77,-.68],[x,.31,-.67]);
    tube([x,.76,-.57],[x,.31,-.67],.024,0x8c8d82);
    // Rear shock springs: separated rings, not a solid support plank.
    for (let n = 0; n < 9; n++) add(new THREE.TorusGeometry(.032,.006,4,9)
      .rotateX(Math.PI / 2 - .22).translate(x,.39+n*.034,-.652+n*.0075),0x555950);
    tube([side*.09,.33,.68],[side*.09,.72,.51],.023,0xa7aaa1);
    tube([side*.09,.70,.52],[side*.09,1.04,.38],.028,0x4a4d46);
    tube([side*.09,1.03,.38],[side*.09,1.12,.35],.014,0xa5aaa5);
    tube([0,1.12,.35],[side*.24,1.18,.29],.012,0x9a9d91);
    tube([side*.24,1.18,.29],[side*.36,1.16,.20],.016,0x252825);
    tube([0,.36,-.08],[side*.26,.36,-.08],.018,0x454943);
    tube([side*.19,.36,-.08],[side*.28,.36,-.08],.025,0x252521);
  }
  // Tank traced along its length, broad shoulders and a narrow rear against the saddle.
  add(bikeShell([[-.23,.79,.88,.045],[-.17,.77,.94,.12],[-.04,.77,1.015,.155],
    [.14,.78,1.055,.16],[.29,.80,1.025,.12],[.36,.83,.94,.045]],true),0x929e8c);
  round(.035,.017,0,1.057,.12,0xa7aaa0,'y');
  add(bikeShell([[-.80,.77,.82,.06],[-.72,.77,.875,.13],[-.59,.775,.845,.145],
    [-.45,.78,.825,.138],[-.32,.78,.84,.13],[-.19,.79,.865,.075]]),0x302b25);
  f.skin([[-.12,.85,-.71],[-.08,.86,-.57],[.09,.865,-.59],[.10,.881,-.72]],0x5b5142);
  // Two faded tape bindings over the worn saddle; their ends fold down its sides.
  for (const z of [-.62,-.37]) {
    f.box(.26,.009,.035,0,.842,z,0x89816a,{lean:.02});
    for (const side of [-1,1]) tube([side*.133,.838,z],[side*.138,.789,z],.012,0x81785f);
  }
  // Crankcase, round cover, inclined air-cooled barrel and separate cooling fins.
  add(new THREE.SphereGeometry(1,14,8).scale(.135,.135,.18).translate(0,.43,-.06),0x6b6b6b);
  round(.092,.035,-.139,.44,-.045,0x898989);
  round(.042,.012,-.163,.44,-.045,0x626262);
  for (let n = 0; n < 5; n++) {
    const a = n * Math.PI * 2 / 5;
    round(.009,.006,-.162,.44+Math.cos(a)*.072,-.045+Math.sin(a)*.072,0x484848);
  }
  tube([0,.51,.025],[0,.70,.07],.073,0x363636);
  for (let n=0;n<7;n++) add(new THREE.CylinderGeometry(.105,.11,.009,10)
    .scale(1.15,1,.95).rotateX(.23).translate(0,.56+n*.022,.04+n*.005),0x525252);
  add(new THREE.CylinderGeometry(.09,.10,.025,10).rotateX(.23).translate(0,.713,.077),0x676767);
  tube([0,.68,.075],[0,.73,.09],.014,0xb8b8a1);
  tube([-.035,.61,-.04],[-.035,.60,-.19],.035,0x3c3c3c);
  tube([-.035,.60,-.19],[-.02,.75,-.24],.025,0x272b25);
  // A salvaged pressed side cover stops short of the open lower cradle.
  for (const side of [-1, 1]) {
    f.skin([[side*.11,.75,-.53],[side*.11,.75,-.20],[side*.12,.55,-.28],[side*.12,.60,-.37]],0x79806d);
    round(.011,.006,side*.125,.67,-.33,0x464b40);
  }
  // Curved header and high muffler, with perforated heat shield.
  const exhaust = [[.11,.62,.11],[.15,.52,.24],[.17,.34,.20],[.18,.31,-.04],[.18,.46,-.34],[.18,.58,-.69]];
  for(let n=1;n<exhaust.length;n++) tube(exhaust[n-1],exhaust[n],n>3?.037:.021,0x554b3f);
  tube([.218,.50,-.37],[.218,.58,-.69],.045,0x828274);
  for(let n=0;n<6;n++) round(.013,.003,.264,.517+n*.01,-.40-n*.044,0x282b27);
  tube([-.16,.31,-.67],[-.16,.34,-.13],.01,0x4c5044);
  tube([-.16,.27,-.65],[-.16,.30,-.13],.009,0x4c5044);
  // Rolled mudguard strips follow the tyre arcs; front is dark replacement steel.
  for(const [z,radius,width,color,start,end] of [[-.67,.365,.135,0x92988c,-1.25,1.35],[.68,.389,.12,0x414a46,-.95,1.02]]) {
    const points=[], uv=[], indices=[];
    for(let n=0;n<=16;n++) for(let side=0;side<3;side++) {
      const a=start+(end-start)*n/16, crown=side===1?.009:0;
      points.push((side-1)*width/2,(z<0?.31:.33)+Math.cos(a)*(radius+crown),z+Math.sin(a)*(radius+crown));
      uv.push(side/2,n/16);
      if(n && side<2){const i=n*3+side;indices.push(i-3,i,i+1,i-3,i+1,i-2);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();add(g,color);
  }
  round(.069,.09,0,1.015,.48,0x3c423c,'z');
  round(.059,.008,0,1.015,.529,0xb9b7a0,'z');
  tube([-.085,.88,.45],[.085,.88,.45],.018,0x777d72);
  // Small battered jerrycan on the rear rack, tied down with wire.
  for(const side of [-1,1]) tube([side*.12,.78,-.61],[side*.12,.81,-.90],.012,0x75796c);
  if (jerrycan) {
  add(bikeShell([[-.94,.80,.99,.07],[-.91,.80,1.025,.105],[-.80,.80,1.02,.10],[-.77,.81,.99,.07]],true),0x625e41);
  for(const x of [-.045,.045]) tube([x,1.018,-.9],[x,1.055,-.85],.008,0x31392e);
  tube([-.045,1.055,-.85],[.045,1.055,-.85],.008,0x31392e);
  round(.018,.012,.055,1.025,-.90,0x424837,'y');
  for (const side of [-1, 1]) {
    tube([side*.104,.85,-.89],[side*.104,.96,-.82],.004,0x454b3c);
    tube([side*.104,.96,-.89],[side*.104,.85,-.82],.004,0x454b3c);
  }
  for(const x of [-.075,.075]) tube([x,.79,-.96],[x,1.03,-.8],.0035,0x8d8975);
  }
  // Brake and throttle cables loop into real fittings, not into the sky.
  const cable = [[-.23,1.17,.29],[-.13,1.04,.37],[-.12,.86,.48],[-.10,.35,.68]];
  for(let n=1;n<cable.length;n++) tube(cable[n-1],cable[n],.004,0x242820);
}

const mountedJoints = new WeakMap();
export function resetBikeRiderLean(root) {
  if (mountedJoints.has(root)) root.rotation.x = 0;
}
// Fit the existing seated Rat to the bike's real grips and pegs. Only the skin moves.
export function fitBikeRider(root, bike, {hand = [.29, 1.18, .245], foot = [.255, .60, -.10], wristTilt = 0} = {}) {
  let joints = mountedJoints.get(root);
  if (!joints) {
    joints = {};
    root.traverse(node => {
      if (!node.isSkinnedMesh) return;
      for (const bone of node.skeleton.bones) joints[bone.name.replace(/_\d+$/, '').replace(/\./g, '')] = bone;
    });
    for (const side of ['L', 'R']) joints['handRest' + side] = joints['hand' + side]?.quaternion.clone();
    mountedJoints.set(root, joints);
  }
  // The shared seated pose resets arms and feet, but does not animate the wrists.
  // Start those from their bind rotations so the fit never accumulates frame to frame.
  for (const side of ['L', 'R']) if (joints['hand' + side]) joints['hand' + side].quaternion.copy(joints['handRest' + side]);
  root.updateMatrixWorld(true); bike.updateMatrixWorld(true);
  const point = bone => bone.getWorldPosition(new THREE.Vector3());
  const aim = (bone, end, target) => {
    const origin = point(bone), parent = bone.parent.getWorldQuaternion(new THREE.Quaternion());
    const turn = new THREE.Quaternion().setFromUnitVectors(point(end).sub(origin).normalize(), target.clone().sub(origin).normalize());
    bone.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
    bone.updateMatrixWorld(true);
  };
  const limb = (first, middle, last, target, bend) => {
    if (!first || !middle || !last) return;
    const a = point(first), b = point(middle), c = point(last);
    const upper = a.distanceTo(b), lower = b.distanceTo(c), ray = target.clone().sub(a);
    const distance = Math.min(ray.length(), upper + lower - .001);
    ray.normalize();
    const along = (upper * upper - lower * lower + distance * distance) / (2 * distance);
    bend.addScaledVector(ray, -bend.dot(ray)).normalize();
    const elbow = a.clone().addScaledVector(ray, along).addScaledVector(bend, Math.sqrt(Math.max(0, upper * upper - along * along)));
    const endRotation = last.getWorldQuaternion(new THREE.Quaternion());
    aim(first, middle, elbow); aim(middle, last, target);
    // Keep the boot sole / palm's seated orientation after moving its joint.
    last.quaternion.copy(last.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(endRotation));
    last.updateMatrixWorld(true);
  };
  for (const [side, sign] of [['L', -1], ['R', 1]]) {
    limb(joints['upper_arm' + side], joints['forearm' + side], joints['hand' + side],
      bike.localToWorld(new THREE.Vector3(sign * hand[0], hand[1], hand[2])),
      new THREE.Vector3(sign * .3, -1, -.2).applyQuaternion(bike.quaternion));
    limb(joints['thigh' + side], joints['shin' + side], joints['foot' + side],
      bike.localToWorld(new THREE.Vector3(sign * foot[0], foot[1], foot[2])),
      new THREE.Vector3(sign * .6, .1, 1).applyQuaternion(bike.quaternion));
    if (wristTilt && joints['hand' + side]) {
      const wrist = joints['hand' + side], frame = bike.getWorldQuaternion(new THREE.Quaternion());
      const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0).applyQuaternion(frame),wristTilt);
      const parent = wrist.parent.getWorldQuaternion(new THREE.Quaternion());
      wrist.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
      wrist.updateMatrixWorld(true);
    }
  }
}

