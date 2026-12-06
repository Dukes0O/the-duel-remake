export function closedParts(geometry) {
  // glTF splits vertices at UV/colour seams. Weld equal positions before
  // checking surface edges and connected parts; never weld nearby surfaces.
  const positions = geometry.attributes.position, keys = new Map(), welded = [];
  for (let i = 0; i < positions.count; i++) {
    const key = [positions.getX(i), positions.getY(i), positions.getZ(i)].map(n => n.toFixed(6)).join(',');
    if (!keys.has(key)) keys.set(key, keys.size);
    welded.push(keys.get(key));
  }
  const parents = Array.from({length: keys.size}, (_, i) => i), edges = new Map();
  const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
  const indices = geometry.index.array;
  for (let i = 0; i < indices.length; i += 3) for (let j = 0; j < 3; j++) {
    const a = welded[indices[i + j]], b = welded[indices[i + (j + 1) % 3]];
    parents[root(a)] = root(b);
    const key = a < b ? `${a}/${b}` : `${b}/${a}`;
    edges.set(key, (edges.get(key) || 0) + 1);
  }
  return {parts: new Set(parents.map((_, i) => root(i))).size,
    openEdges: [...edges.values()].filter(count => count !== 2).length};
}
