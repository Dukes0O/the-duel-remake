// Items carried away during a visit disappear from both the room drawing and its walking grid.
export function missingTownThings(kept, asks) {
  const missing = new Set();
  if (asks && asks.bonnet !== 'desk') missing.add('ratchet/sump-shack/bonnet-desk');
  if (kept) {
    if (kept.dresses.includes('apron')) missing.add('ratchet/buggy-line/apron-1');
    if (kept.keys.includes('loot-store')) missing.add('ratchet/house-of-doors/spare-keys');
    if (kept.taken.includes('whistler')) missing.add('ratchet/house-of-doors/whistler');
    if (kept.taken.includes('book')) missing.add('ratchet/counting-house/account-book');
    if (kept.taken.includes('scrap')) missing.add('ratchet/counting-house/scrap-box');
    if (kept.taken.includes('panels')) missing.add('ratchet/loot-store/own-tin-panels');
    for (const id of kept.taken) if (id.startsWith('camp/')) missing.add('ratchet/loot-store/camp-crate-' + id.slice(5));
    for (let i = kept.rockets; i < 8; i++) missing.add('ratchet/armoury/rocket-crate-' + (i + 1));
    kept.fireworks.forEach((stock, stack) => {
      for (let i = stock; i < 4; i++) missing.add('ratchet/show-night-box/firework-crate-' + (stack * 4 + i + 1));
    });
  }
  return missing;
}
