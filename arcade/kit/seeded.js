// A seeded generator for games (docs/ARCADE.md): the same seed gives the same numbers, so the same seed and the same
// keys play the same go. Pure. The same generator as the main game's (mulberry32), written here because a game
// imports nothing from src/.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    float: next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    chance: p => next() < p,
    pick: list => list[Math.floor(next() * list.length)],
    range: (min, max) => min + next() * (max - min),
  };
}
