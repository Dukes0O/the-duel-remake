// A photographed surface already carries highlights and shadows. Keep the
// light below its studio colour where the scene is dark and limit a second
// bright yellow highlight when the figure stands in the desert sun.
function shadePhotograph(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
    vec3 photographed = min(outgoingLight, diffuseColor.rgb * vec3(0.82, 0.93, 1.06));
    outgoingLight = mix(photographed, outgoingLight, vec3(0.31, 0.35, 0.61));
    #include <opaque_fragment>
  `);
}

export function shadePhotographedBody(root, markedOnly = false) {
  root.traverse(node => {
    if (!node.isMesh || (markedOnly && !node.userData.photographedBody)) return;
    for (const material of [].concat(node.material)) {
      if (!material?.isMeshStandardMaterial || material.onBeforeCompile === shadePhotograph) continue;
      material.onBeforeCompile = shadePhotograph;
      material.needsUpdate = true;
    }
  });
}
