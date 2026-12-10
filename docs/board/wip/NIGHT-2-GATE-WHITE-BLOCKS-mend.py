p='src/world/night-2-look.js'
s=open(p,newline='').read()
nl='\r\n' if '\r\n' in s else '\n'
old_start=s.index("  const saltPile = place('Salt blocks from the Walkers',")
old_end=s.index("  saltPile.userData.walkState = 'salt';")
new = """  // Salt as the Walkers cut it: heavy grey-cream slabs with worn edges, dusty at the foot, a little tipped on the pile, on a
  // skirt of spilled grains. (They were five clean cream boxes, and in the gate lamps they read as toy boxes.)
  const saltPile = place('Salt blocks from the Walkers',
    {...sites.gateOutside.position, x: sites.gate.x - 2.8, z: sites.gate.z + 9.4});
  const grain = value => { const x = Math.sin(value * 12.9898) * 43758.5453; return x - Math.floor(x); };
  const slab = (width, height, depth, seed) => {
    const geometry = new THREE.BoxGeometry(width, height, depth, 4, 3, 4), position = geometry.attributes.position, colours = [];
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      // The same corner moves the same way on every face, so the slab stays closed; the edges round and chip.
      const key = Math.round(x * 400) * 7.31 + Math.round(y * 400) * 3.17 + Math.round(z * 400) * 5.77 + seed;
      const edge = Math.max(Math.abs(x) / (width / 2), Math.abs(y) / (height / 2), Math.abs(z) / (depth / 2));
      const lean = edge > .99 ? .018 : .006;
      position.setXYZ(i, x + (grain(key) - .5) * lean * 2, y + (grain(key + 1) - .5) * lean * 2, z + (grain(key + 2) - .5) * lean * 2);
      const dust = .62 + .2 * grain(Math.floor((x + y * 2 + z * 3) * 9) + seed) + .18 * (y / height + .5);
      colours.push(dust * .94, dust * .9, dust * .82);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    geometry.computeVertexNormals();
    return geometry;
  };
  [[-.32,.14,0,.43,.26,.37,.07], [.26,.13,-.12,.46,.24,.34,-.05], [-.12,.4,-.06,.4,.26,.36,.04],
    [.05,.13,.3,.34,.23,.3,.09], [.3,.39,.03,.38,.25,.33,-.08]].forEach(([x, y, z, w, h, d, tip], i) => {
    const block = mesh(saltPile, slab(w, h, d, i * 3.1), salt, x, y, z);
    block.rotation.set(tip * .5, i * .37, tip);
  });
  const spill = mesh(saltPile, new THREE.CylinderGeometry(.62, .86, .05, 13), dustSalt, 0, .02, .05);
  spill.receiveShadow = true; spill.castShadow = false;
""".replace('\n',nl)
s=s[:old_start]+new+s[old_end:]
s=s.replace("  const salt = material(0xe3d9c8);","  const salt = material(0xffffff, {vertexColors: true, roughness: 1});"+nl+"  const dustSalt = material(0x8f836f, {roughness: 1});")
open(p,'w',newline='').write(s)
