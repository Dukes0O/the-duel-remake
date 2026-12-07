import * as THREE from 'three';

// The GLB's photographed pot is 0.59 m across. Leave the lip and the day
// photograph exposed; the shallow mound sits just inside the lip at night.
export function fitAshFirepot(vehicle, offset, {position = [0, 1.247, -1.3243], scale = 1} = {}) {
  const fire = new THREE.Group();
  fire.name = 'Ash firepot';
  fire.position.fromArray(position).add(offset);
  fire.scale.setScalar(scale);
  fire.visible = false;
  vehicle.add(fire);

  const coalMesh = new THREE.SphereGeometry(.267, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = coalMesh.attributes.position;
  const shades = [];
  const color = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const grain = Math.sin(84*x + 23*z) * Math.cos(65*z - 28*y);
    const heat = THREE.MathUtils.smoothstep(grain, -.36, .79);
    color.setRGB(.20 + 1.9*heat, .013 + .32*heat*heat, .002 + .025*heat*heat);
    shades.push(color.r, color.g, color.b);
    p.setY(i, y * (.29 + .04*grain));
  }
  coalMesh.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  const bed = new THREE.Mesh(coalMesh, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false,
  }));
  bed.name = 'Glowing coal bed';
  fire.add(bed);

  // An unresolved fire still scatters light across neighbouring pixels. Keep
  // the soft centre legible at road distance and let scenery occlude it.
  const glowGeometry = new THREE.BufferGeometry();
  glowGeometry.setAttribute('position', new THREE.Float32BufferAttribute([
    -.205, .052, .015,  0, .082, 0,  .205, .052, -.015,
    -.13, .068, -.02,  .16, .065, .025,
  ], 3));
  glowGeometry.setAttribute('heat', new THREE.Float32BufferAttribute([.70, .65, .70, 1, 1], 1));
  // Two small cinders lift a handspan above the bed in its updraft. From
  // head-on this is the piece visible above the driver's shoulders.
  glowGeometry.setAttribute('updraft', new THREE.Float32BufferAttribute([0,0,0,.25,.75],1));
  const uniforms = {scale: {value: 500}, strength: {value: 1}, clock: {value: 0}};
  const glow = new THREE.Points(glowGeometry, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float heat;
      attribute float updraft;
      uniform float clock;
      varying float coalHeat;
      uniform float scale;
      void main() {
        coalHeat = heat;
        vec3 at = position;
        float size = scale;
        float minimum = 8.0;
        if (updraft > 0.0) {
          float age = fract(clock * .46 + updraft);
          at.y += .19 + .23 * age;
          at.x += .035 * sin(age * 3.14 + updraft * 7.0);
          coalHeat *= sin(age * 3.14159);
          size *= .18;
          minimum = 3.0;
        }
        vec4 eye = modelViewMatrix * vec4(at, 1.0);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = clamp(size / max(1.0, -eye.z), minimum, 80.0);
      }`,
    fragmentShader: `
      varying float coalHeat;
      uniform float strength;
      void main() {
        vec2 uv = gl_PointCoord * 2.0 - 1.0;
        float r = dot(uv, uv);
        float fade = (1.0 - smoothstep(0.7, 1.0, r)) * exp(-4.0*r);
        vec3 ember = mix(vec3(1.0,.12,.013), vec3(1.0,.47,.065), exp(-12.0*r));
        gl_FragColor = vec4(ember, strength * coalHeat * fade);
        #include <colorspace_fragment>
      }`,
  }));
  glow.name = 'Firepot ember glow';
  glow.onBeforeRender = (renderer, scene, camera) => {
    uniforms.scale.value = .43 * scale * renderer.domElement.height * camera.projectionMatrix.elements[5];
  };
  fire.add(glow);

  // Short reach confines the reflected light to this cage and its occupant.
  const spill = new THREE.PointLight(0xff682b, 0, 2.6, 2);
  spill.position.set(0, .14, .10);
  spill.castShadow = false;
  fire.add(spill);
  const phase = vehicle.id * 2.399963;
  return (night, time) => {
    fire.visible = night > .001;
    if (!fire.visible) return;
    const pulse = .89 + .075*Math.sin(1.42*time + phase) + .035*Math.sin(2.57*time - phase);
    bed.material.opacity = night;
    bed.material.color.setScalar(pulse);
    uniforms.strength.value = night * pulse;
    uniforms.clock.value = time + phase;
    spill.intensity = 1.35 * night * pulse;
  };
}
