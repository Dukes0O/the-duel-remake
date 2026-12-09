// FAR-REGION: how the Far Side's ground drives (docs/story/the-far-side.md, section 6, "Mud"). Pure: no DOM, no Three.js.
//
// Each kind of ground is a record of the shape the Scablands' regions use (src/world/scablands-regions.js, DRIVE), so that the
// arena floor reads it the same way: `top` is a share of the top speed the floor gives a car, `grip` the tyre grip, `scrub` and
// `roughness` the drag and the shake, `safeKmh` the ember's safe speed, `dust` the colour of what a wheel throws and `cue` the sound
// of driving on to it. Two fields are the Far Side's own: `mud` (0 to 1, how much the wheels sink and spin; the mud spray and the
// mud noise read it, src/effects.js and src/audio.js) and `waterDepth` (0 to 1, the splash and the drag of water).
//
// Mud depends on the tyre. A narrow tyre cuts down into it and spins; a wide one stands on more of it, as Odessa says ("Wide
// tyres, and let some air out of them, so that you're standing on more of it", far.8.mud). No car carries a tyre width, so the
// table below holds one for each, in metres, the width of its driven tyre (Claude, 8 December 2026: the widths stay in this file
// until a second ground needs them).
import {farSideWaterAt, farTrackDistance, inLongBottom, onTheTeeth, pondMarginAt, FAR_LAND} from './far-side-land.js';

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const freeze = Object.freeze;

export const TYRE_WIDTH_M = freeze({
  falcone_f42: .335, stuttgart_959s: .275, falcone_heritage: .29, aurora_gt: .305, dusthawk_rally: .215,
  banshee_muscle: .275, viper_proto: .325,
  // A real monster truck runs 66 by 43 inch tyres: 1.09 m across.
  titan_monster: 1.09,
  koenigsegg_jesko: .345, ferrari_enzo: .345, mclaren_f1: .315, bugatti_bolide: .34, falcone_sirena: .325,
  mcmurtry_speirling: .31, nissan_skyline_gtr_r34: .245, rattler: .255, longhaul: .315, scarab: .33, bully: .385,
});
const WIDTH_BY_KIND = freeze({monster: 1.09, truck: .315, rally: .215});
const DEFAULT_WIDTH = .275;

/** The driven tyre's width in metres for a car (its config row, or its id). */
export function tyreWidthFor(car) {
  const id = typeof car === 'string' ? car : car?.id;
  if (Number.isFinite(car?.tyreWidthM)) return car.tyreWidthM;
  if (id && Object.hasOwn(TYRE_WIDTH_M, id)) return TYRE_WIDTH_M[id];
  return WIDTH_BY_KIND[car?.kind] ?? DEFAULT_WIDTH;
}

const record = (id, name, top, grip, scrub, roughness, dust, cue, extra = {}) =>
  freeze({id, name, top, grip, scrub, roughness, safeKmh: Infinity, dust, soft: false, shake: 0, mud: 0, waterDepth: 0, cue, ...extra});

// The cues are the Scablands' own ground sounds until the Far Side has its own (`far.mud` is named in section 6).
export const FAR_DRIVE = freeze({
  track: record('far-track', 'Track', .92, .88, .025, .08, 0x5e5446, 'world.ground.road'),
  // The bore's floor, from the join to the Far Side's mouth: smooth cut rock.
  bore: record('far-bore', 'The tunnel', .92, .88, .025, .06, 0x4a4540, 'world.ground.road'),
  meadow: record('far-meadow', 'Wet meadow', .62, .78, .05, .16, 0x48553a, 'world.ground.flats', {shake: .02}),
  rock: record('far-rock', 'The Teeth', .4, .72, .06, .5, 0x55524d, 'world.ground.river-bed', {shake: .14}),
  ford: record('far-ford', 'The ford', .38, .7, .12, .2, 0x6d7266, 'world.ground.river-bed', {waterDepth: .3, shake: .04}),
  river: record('far-river', 'The river', .2, .5, .3, .25, 0x6d7266, 'world.ground.river-bed', {waterDepth: .85, shake: .05}),
  pond: record('far-pond', 'The Top Pond', .16, .45, .34, .2, 0x6d7266, 'world.ground.river-bed', {waterDepth: 1, shake: .05}),
});

// Mud, for a tyre of `widthM`. `float` is 0 for a 20 cm tyre and 1 for a monster truck's: the share of the mud's hold it escapes.
export const MUD = freeze({narrowM: .2, wideM: 1.09, top: freeze([.2, .6]), grip: freeze([.42, .75]), scrub: freeze([.18, .07]),
  sink: freeze([1, .4]), safeKmh: 40, dust: 0x3b2f22});
const mudCache = new Map();
// `where` names the mud: the Long Bottom's, or the Top Pond's margin (slice 4), which is the same mud.
export function mudDrive(widthM, where = 'The Long Bottom') {
  const width = Number.isFinite(widthM) ? widthM : DEFAULT_WIDTH;
  const key = `${where}:${Math.round(width * 1000)}`;
  if (mudCache.has(key)) return mudCache.get(key);
  const float = clamp((width - MUD.narrowM) / (MUD.wideM - MUD.narrowM)), at = ([narrow, wide]) => narrow + (wide - narrow) * float;
  const drive = record('far-mud', where, at(MUD.top), at(MUD.grip), at(MUD.scrub), .3, MUD.dust, 'world.ground.river-soft',
    {soft: true, mud: at(MUD.sink), safeKmh: MUD.safeKmh, shake: .06, tyreWidthM: width});
  mudCache.set(key, drive);
  return drive;
}

/** What the Far Side's ground is at (x, z) in its own frame: one of the FAR_DRIVE records, or mud for this car's tyres. */
export function farSideDriveAt(x, z, car = null) {
  const water = farSideWaterAt(x, z);
  if (water?.kind === 'pond') return FAR_DRIVE.pond;
  if (water?.kind === 'river') return water.depth < .45 ? FAR_DRIVE.ford : FAR_DRIVE.river;
  if (farTrackDistance(x, z) <= FAR_LAND.trackHalfWidth) return FAR_DRIVE.track;
  if (inLongBottom(x, z)) return mudDrive(tyreWidthFor(car));
  if (pondMarginAt(x, z) > .5) return mudDrive(tyreWidthFor(car), 'The Top Pond’s margin');
  if (onTheTeeth(x, z)) return FAR_DRIVE.rock;
  return FAR_DRIVE.meadow;
}
