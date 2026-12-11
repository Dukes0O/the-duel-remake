// RADIO-HOME-KEEPERS: the keepers' three sounds, each an alias of a sound the game already has, in the bank's alias form:
// id: [source, volume, bus]. The water cannon is the pond's splash, the egg the dent a bucket makes, and the cheer the Bowl crowd's rise
// when the keepers carry the player (a Bowl recording, as the open land's market crowd already uses; the Grand Prix's own cheer would be fetched with that switch off). tools/test-radio-home.mjs checks that every source is in the sound bank and that the
// ids are KEEPER_CUES (src/world/open/home-keepers-rule.js).
export const RADIO_HOME_KEEPERS_SOUNDS = Object.freeze({
  'radio.keepers.cannon': ['town.fill', .6, 'vehicle'],
  'radio.keepers.egg': ['heli.bucket.dent', .5, 'impacts'],
  'radio.keepers.cheer': ['bowl.crowd.rise', .35, 'ambience'],
});
