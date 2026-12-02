import packed from './generated/course-landmarks.json' with {type: 'json'};

function decodeGroup({vertices, indices}) {
  const positions = [];
  const normals = [];
  for (const index of indices) {
    const offset = index * 6;
    positions.push(vertices[offset], vertices[offset + 1], vertices[offset + 2]);
    normals.push(vertices[offset + 3], vertices[offset + 4], vertices[offset + 5]);
  }
  return {positions, normals};
}

const assets = {};
for (const [name, materials] of Object.entries(packed.assets)) {
  const groups = {};
  for (const [material, group] of Object.entries(materials)) {
    groups[material] = decodeGroup(group);
  }
  assets[name] = groups;
}

export default {...packed, assets};
