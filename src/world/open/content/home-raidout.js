// HOME-GROUND-8. The fight numbers belong to this outing, never to ordinary racing.
export const RAIDOUT_PLAN = 'home-ground/raidout-plan';
export const RAIDOUT_FRIENDS = Object.freeze([
  {id: 'rook', name: 'Rook', figure: 'clinker-folk', words: 'I can keep a buggy busy while you load the truck.'},
  {id: 'wren', name: 'Wren', figure: 'dace', words: 'I can shoot straight, even when Rook is in the way.'},
  {id: 'finch', name: 'Finch', figure: 'finch', words: "I know the inside of the Nest. There's a back way through the wire."},
  {id: 'dace', name: 'Dace', figure: 'dace', words: 'I can keep up with you, and I know when to run.'},
  {id: 'slack', name: 'Slack', figure: 'tin-child', words: "I'll watch your back while you lift the crates. I won't leave you there."},
]);
export const RAIDOUT = Object.freeze({
  guards: ['bike', 'bike', 'bike', 'buggy', 'bike', 'buggy'],
  sightDark: 15, sightDay: 45, shotReach: 30, shotSeconds: 2.5,
  friendSeconds: 4, friendDamage: 12, friendHealth: 100,
  crateScrap: 12, flatbedCrates: 3, carCrates: 1, crateKg: 80,
  easy: {hit: .38, damage: 6.5, footDamage: 12}, medium: {hit: .55, damage: 16}, hard: {hit: .7, damage: 20},
});
