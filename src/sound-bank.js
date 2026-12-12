// Cue data is the single home for assets, routing and authored sound recipes.
import {NIGHT_1_RIDER_WARNING_SECONDS} from './world/jobs/rider-rule.js';
import {BRAND_RULE} from './world/jobs/brand-rule.js';
import {FIGHT_VOICE_LINES} from './fight-voices.js';
import {HELI_CUES} from './heli/heli-audio.js';
import {DRIVE_LESSON_CUES} from './lessons/drive-radio-lines.js';
import {DEEP_PHONE_CUES} from './deep/deep-phone-lines.js';
import {SKI_CUES} from './ski/ski-lines.js';
import {LAB_CUES} from './lab/lab-lines.js';
import * as RADIO_SOUNDS from './world/radio/sounds/index.js';
export const BUS_NAMES = Object.freeze([
  'engine',
  'vehicle',
  'weapons',
  'impacts',
  'ambience',
  'music',
  'voice',
  'interface',
]);
const cue = (bus, data = {}) => ({
  bus,
  volume: 1,
  pitchRange: [1, 1],
  volumeRange: [1, 1],
  priority: 50,
  limit: 12,
  spatial: null,
  duck: null,
  ...data,
});
const tone = (
  frequency,
  duration,
  volume,
  type = 'sine',
  delay = 0,
  endFrequency = null,
) => ({ kind: 'tone', frequency, duration, volume, type, delay, endFrequency });
const noise = (frequency, duration, volume, type = 'bandpass') => ({
  kind: 'noise',
  frequency,
  duration,
  volume,
  type,
});
// The Dig's short machine sounds share their recipes with the players that synthesize them.
export const DIG_MACHINE_TONES = Object.freeze({
  'drill-engine':[75, 'sawtooth', 0.18], 'drill-feed':[135, 'sawtooth', 0.12],
  'drill-clay':[190, 'triangle', 0.1], 'drill-gravel':[310, 'square', 0.07],
  'drill-rock':[490, 'square', 0.09], 'drill-jam':[95, 'square', 0.35],
  'drill-reverse':[220, 'triangle', 0.22], 'drill-water':[620, 'sine', 0.4],
  'dozer-blade':[110, 'sawtooth', 0.18], 'roller-ground':[75, 'triangle', 0.18],
  'paver-surface':[165, 'square', 0.18], 'machine-contact':[58, 'square', 0.3],
  'borer.stall':[85, 'square', 0.4], 'borer.call':[260, 'triangle', 0.6],
  'borer.refuse':[180, 'triangle', 0.25], 'borer.breakthrough':[460, 'triangle', 0.45],
  'borer.daylight':[360, 'triangle', 0.8],
});

// The story's own instruments (docs/audio/cue-sheet.md, section 3.3). One stroke of the town's bell is the gate bell's
// three partials at any pitch; `ring` stretches or damps it, `level` sets it against the cue's other strokes.
const BELL = 496;
const bell = (frequency, delay = 0, {ring = 1, level = 1} = {}) => [
  tone(frequency, 1.2 * ring, .6 * level, 'sine', delay),
  tone(frequency * 2.413, .56 * ring, .22 * level, 'triangle', delay),
  tone(frequency * 3.52, .26 * ring, .14 * level, 'sine', delay),
];
// The forge's iron: a struck bar, whose partials do not agree as a bell's do.
const iron = (frequency, delay = 0) => [
  tone(frequency, .5, .5, 'triangle', delay), tone(frequency * 2.76, .28, .3, 'sine', delay),
  tone(frequency * 5.4, .12, .16, 'sine', delay), {...noise(4200, .04, .3, 'highpass'), delay},
];
// The three rising notes that mean the fire held, and the low bell that means it did not.
const HELD = [BELL * .75, BELL * .9375, BELL * 1.125], LOW_BELL = BELL / 2;
const held = (delay = 0, {apart = .45, level = 1, ring = 1} = {}) =>
  HELD.flatMap((note, index) => bell(note, delay + index * apart, {level, ring}));
// A story cue takes its level from its seat (section 3.2): `volume` is set so that the cue alone measures the seat's
// level at the game's master, and tools/test-story-sound.mjs holds each one to it. Alarms and turns lower the air
// and the music while they sound.
const story = (bus, seat, data) => cue(bus, {flag: 'story-choices', limit: 1, priority: {alarm: 88, turn: 86}[seat] ?? 60,
  seat, ...(['alarm', 'turn'].includes(seat) && {duck: seat}), ...data});

export const SOUND_BANK = {
  'story.ledger.open': cue('interface', {flag: 'story-choices', volume: .18, limit: 1,
    layers: [{...noise(2000, .18, .35), endFrequency: 650, attack: .03}, noise(780, .06, .15, 'highpass')]}),
  'story.ledger.choose': cue('interface', {flag: 'story-choices', volume: .16, limit: 1,
    layers: [noise(970, .09, .22), tone(180, .075, .08)]}),
  // STORY-NIGHT-2-FLOW: the one-line "Remembered" notice at the end of a night. A short pencil stroke and one soft note.
  'story.journal.note': cue('interface', {flag: 'story-choices', volume: .17, limit: 1,
    layers: [{...noise(2400, .14, .22, 'highpass'), endFrequency: 1300, attack: .02}, tone(523, .32, .2, 'sine', .07, 494)]}),
  ...Object.fromEntries(Object.entries(DIG_MACHINE_TONES).map(([name, [frequency, type, duration]]) =>
    [name, cue('vehicle', {flag: 'the-dig', layers: [tone(frequency, duration, 0.06, type)]})])),
  // HOME-GROUND-5 borrows the rig's existing sounds with its own switch and event names.
  ...Object.fromEntries(Object.entries({
    'home.drill.lower': 'drill-feed', 'home.drill.grind': 'drill-gravel', 'home.drill.rock': 'drill-rock',
    'home.drill.jam': 'drill-jam', 'home.drill.water': 'drill-water',
  }).map(([name, source]) => {
    const [frequency, type, duration] = DIG_MACHINE_TONES[source];
    return [name, cue('vehicle', {flag: 'home-ground', limit: 1, layers: [tone(frequency, duration, 0.06, type)]})];
  })),
  // The Deep adapter lazy-loads these only during a submerged visit.
  // The helicopter (docs/HELICOPTER.md): radio lines, rotor and cable sounds, behind its switch.
  ...HELI_CUES,
  ...DRIVE_LESSON_CUES,
  ...DEEP_PHONE_CUES,
  ...LAB_CUES,
  ...SKI_CUES,
  'deep.splash': cue('vehicle', {flag: 'the-deep', file: 'deep/splash.ogg', volume: .9, priority: 60, limit: 1}),
  'deep.engine-muffle': cue('engine', {flag: 'the-deep', file: 'deep/engine-muffle.ogg', volume: .65, priority: 50, limit: 1}),
  'deep.bubbles': cue('ambience', {flag: 'the-deep', file: 'deep/bubbles.ogg', volume: .6, loop: true, priority: 30, limit: 1}),
  'deep.sand-land': cue('vehicle', {flag: 'the-deep', file: 'deep/sand-land.ogg', volume: .7, priority: 50, limit: 2}),
  'deep.logged': cue('interface', {flag: 'the-deep', file: 'deep/logged.ogg', volume: .75, priority: 65, limit: 1}),
  'deep.pearl': cue('interface', {flag: 'the-deep', file: 'deep/pearl.ogg', volume: .75, priority: 65, limit: 1}),
  'deep.whale': cue('ambience', {flag: 'the-deep', file: 'deep/whale.ogg', volume: .45, priority: 35, limit: 1}),
  'deep.cave': cue('ambience', {flag: 'the-deep', file: 'deep/cave.ogg', volume: .4, loop: true, priority: 30, limit: 1}),
  // DEEP-GO-LIVE: quiet story sounds, synthesized by the Deep adapter.
  // MACHINE-VIEW: machines reuse the bank's own recipes: a low diesel, a hiss of oil, earth and a load sliding.
  'machine.engine': cue('vehicle', {flag: 'the-dig', volume: .3, limit: 1,
    layers: [noise(150, .75, .5, 'lowpass'), tone(52, .75, .35, 'sawtooth')]}),
  'machine.hydraulic': cue('vehicle', {flag: 'the-dig', volume: .14, limit: 1,
    layers: [{...noise(1500, .7, .4), endFrequency: 1900, attack: .08}, tone(115, .7, .18, 'triangle', 0, 135)]}),
  'machine.dig': cue('impacts', {flag: 'the-dig', volume: .28, limit: 2,
    layers: [noise(340, .24, .5, 'lowpass'), tone(70, .16, .3, 'triangle', 0, 42)]}),
  'machine.tip': cue('impacts', {flag: 'the-dig', volume: .32, limit: 1,
    layers: [{...noise(380, 1.5, .7, 'lowpass'), endFrequency: 110, attack: .15}]}),
  'deep.sonar': cue('vehicle', {flag: 'the-deep', volume: .22, limit: 1,
    layers: [tone(960, .4, .6), tone(960, .55, .18, 'sine', .28)]}),
  'deep.squeak': cue('vehicle', {flag: 'deep-vasca', volume: .28, limit: 1,
    layers: [tone(720, .13, .58, 'triangle', 0, 980), tone(1080, .12, .5, 'triangle', .12, 540)]}),
  'deep.liftbag': cue('vehicle', {flag: 'the-deep', volume: .22, limit: 1,
    layers: [{...noise(1100, 3, .6), endFrequency: 2600, attack: 2.6}]}),
  'deep.lift-cancel': cue('vehicle', {flag: 'the-deep', volume: .16, limit: 1,
    layers: [{...noise(1400, .18, .4), endFrequency: 450, attack: .01}]}),
  'deep.raised': cue('vehicle', {flag: 'the-deep', volume: .26, limit: 1,
    layers: [{...noise(320, 1.8, .7, 'lowpass'), endFrequency: 90, attack: .3},
      tone(72, 1.5, .22, 'sine', 0, 42)]}),
  // P4 assets remain dormant until their owning race events land.
  'race.start.light': cue('interface', {flag: 'grand-prix', file: 'p4/race-start-light.ogg',
    volume: 1, priority: 80, limit: 2}),
  'race.start.go': cue('interface', {flag: 'grand-prix', file: 'p4/race-start-go.ogg',
    volume: 1, priority: 80, limit: 2}),
  'race.position.gain': cue('interface', {flag: 'grand-prix', file: 'p4/race-position-gain.ogg',
    volume: 1, priority: 80, limit: 2}),
  'race.lap.final': cue('interface', {flag: 'grand-prix', file: 'p4/race-lap-final.ogg',
    volume: 1, priority: 80, limit: 2}),
  'race.finish.flag': cue('interface', {flag: 'grand-prix', file: 'p4/race-finish-flag.ogg',
    volume: 1, priority: 80, limit: 2}),
  'pit.limiter': cue('vehicle', {flag: 'grand-prix', file: 'p4/pit-limiter.ogg',
    volume: 1, priority: 50, limit: 1, loop: true}),
  'pit.wrench': cue('vehicle', {flag: 'grand-prix', file: 'p4/pit-wrench.ogg',
    volume: 1, priority: 50, limit: 2}),
  'pit.go': cue('interface', {flag: 'grand-prix', file: 'p4/pit-go.ogg',
    volume: 1, priority: 80, limit: 2}),
  'surface.gravel': cue('vehicle', {flag: 'grand-prix', file: 'p4/surface-gravel.ogg',
    volume: 1, priority: 50, limit: 1, loop: true}),
  'surface.snow': cue('vehicle', {flag: 'grand-prix', file: 'p4/surface-snow.ogg',
    volume: 1, priority: 50, limit: 1, loop: true}),
  'surface.ice': cue('vehicle', {flag: 'grand-prix', file: 'p4/surface-ice.ogg',
    volume: 1, priority: 50, limit: 1, loop: true}),
  'avalanche.rumble': cue('impacts', {flag: 'grand-prix', file: 'p4/avalanche-rumble.ogg',
    volume: 1, priority: 50, limit: 2}),
  'avalanche.slide': cue('impacts', {flag: 'grand-prix', file: 'p4/avalanche-slide.ogg',
    volume: 1, priority: 50, limit: 2}),
  'yeti.roar': cue('impacts', {flag: 'grand-prix', file: 'p4/yeti-roar.ogg',
    volume: 1, priority: 50, limit: 2}),
  'snowman.burst': cue('impacts', {flag: 'grand-prix', file: 'p4/snowman-burst.ogg',
    volume: 1, priority: 50, limit: 2}),
  'crowd.cheer': cue('ambience', {flag: 'grand-prix', file: 'p4/crowd-cheer.ogg',
    volume: 1, priority: 25, limit: 2}),
  'wind.summit': cue('ambience', {flag: 'grand-prix', file: 'p4/wind-summit.ogg',
    volume: 1, priority: 25, limit: 2}),
  'ambient.harbour-night': cue('ambience', {flag: 'grand-prix', file: 'p4/ambient-harbour-night.ogg',
    volume: 1, priority: 25, limit: 1, loop: true}),
  'ambient.forest-morning': cue('ambience', {flag: 'grand-prix', file: 'p4/ambient-forest-morning.ogg',
    volume: 1, priority: 25, limit: 1, loop: true}),
  'ambient.mountain-wind': cue('ambience', {flag: 'grand-prix', file: 'p4/ambient-mountain-wind.ogg',
    volume: 1, priority: 25, limit: 1, loop: true}),
  ...Object.fromEntries(Object.entries(FIGHT_VOICE_LINES).map(([id, line]) =>
    [id, cue('voice', {file: `voices/${line.file}`, flag: 'fight-voices',
      volume: line.gain || 1, priority: 90, limit: 1, duck: 'voice'})])),
  'crew.sticky.arm': cue('weapons', {flag: 'crew-gear', layers: [tone(105, .18, .11, 'triangle', 0, 65)]}),
  'crew.sticky.throw': cue('weapons', {flag: 'crew-gear', layers: [noise(620, .11, .1), tone(220, .12, .08, 'triangle', 0, 110)]}),
  'crew.sticky.beep': cue('weapons', {flag: 'crew-gear', layers: [tone(1180, .07, .07, 'square')]}),
  'crew.sticky.explode': cue('impacts', {flag: 'crew-gear', layers: [noise(190, .24, .24), tone(68, .3, .18, 'triangle', 0, 28)]}),
  'crew.grapple.launch': cue('weapons', {flag: 'crew-gear', layers: [tone(190, .14, .13, 'sawtooth', 0, 520)]}),
  'crew.turret.deploy': cue('weapons', {flag: 'crew-gear', layers: [tone(130, .22, .14, 'triangle', 0, 52)]}),
  'crew.turret.fire': cue('weapons', {flag: 'crew-gear', layers: [noise(760, .09, .09), tone(90, .08, .12, 'triangle', 0, 40)]}),
  'crew.turret.retire': cue('weapons', {flag: 'crew-gear', layers: [tone(210, .18, .1, 'triangle', 0, 70)]}),
  'crew.flamer.start': cue('weapons', {flag: 'crew-gear', layers: [noise(1100, .3, .11, 'lowpass'), tone(74, .3, .14, 'sawtooth')]}),
  'crew.flamer.stop': cue('weapons', {flag: 'crew-gear', layers: [noise(700, .18, .07, 'lowpass')]}),
  'crew.marksman.fire': cue('weapons', {flag: 'crew-gear', layers: [noise(1250, .1, .15), tone(180, .12, .1, 'triangle', 0, 48)]}),
  'crew.scrap-cannon.fire': cue('weapons', {flag: 'crew-gear', layers: [noise(360, .2, .21), tone(62, .24, .2, 'triangle', 0, 25)]}),
  'weapon.harpoon.fire': cue('weapons', {
    flag: 'arsenal',
    files: ['arsenal-wave1/harpoon-fire-a.ogg', 'arsenal-wave1/harpoon-fire-b.ogg',
      'arsenal-wave1/harpoon-fire-c.ogg'],
    volume: 1.8, priority: 60, limit: 6,
  }),
  'weapon.harpoon.flight': cue('weapons', {
    flag: 'arsenal',
    files: ['arsenal-wave1/harpoon-flight-a.ogg', 'arsenal-wave1/harpoon-flight-b.ogg',
      'arsenal-wave1/harpoon-flight-c.ogg'],
    volume: 1.4, priority: 55, limit: 4, loop: true,
    spatial: {refDistance: 12, maxDistance: 600, rolloff: 1},
  }),
  'weapon.harpoon.hit': cue('weapons', {
    flag: 'arsenal',
    files: ['arsenal-wave1/harpoon-hit-a.ogg', 'arsenal-wave1/harpoon-hit-b.ogg',
      'arsenal-wave1/harpoon-hit-c.ogg'],
    volume: 1.8, priority: 75, limit: 6,
  }),
  'weapon.harpoon.break': cue('weapons', {
    flag: 'arsenal',
    files: ['arsenal-wave1/harpoon-break-a.ogg', 'arsenal-wave1/harpoon-break-b.ogg',
      'arsenal-wave1/harpoon-break-c.ogg'],
    volume: 1.8, priority: 65, limit: 6,
  }),
  'weapon.caltrops.deploy': cue('weapons', {
    flag: 'arsenal',
    files: ['arsenal-wave1/caltrops-deploy-a.ogg', 'arsenal-wave1/caltrops-deploy-b.ogg',
      'arsenal-wave1/caltrops-deploy-c.ogg'],
    volume: 1.8, priority: 60, limit: 6,
  }),
  'weapon.caltrops.hit': cue('weapons', {
    flag: 'arsenal',
    files: ['arsenal-wave1/caltrops-hit-a.ogg', 'arsenal-wave1/caltrops-hit-b.ogg',
      'arsenal-wave1/caltrops-hit-c.ogg'],
    volume: 1.8, priority: 75, limit: 6,
  }),
  'weapon.oil.deploy': cue('weapons', {
    flag: 'arsenal', files: ['arsenal-core/oil-deploy.ogg',
      'arsenal-core/oil-deploy-b.ogg', 'arsenal-core/oil-deploy-c.ogg'], volume: 3.375, priority: 60, limit: 6,
  }),
  'weapon.oil.slip': cue('weapons', {
    flag: 'arsenal', files: ['arsenal-core/oil-slip.ogg',
      'arsenal-core/oil-slip-b.ogg', 'arsenal-core/oil-slip-c.ogg'], volume: 3.9, priority: 65, limit: 6,
  }),
  'weapon.smoke.deploy': cue('weapons', {
    flag: 'arsenal', files: ['arsenal-core/smoke-deploy.ogg',
      'arsenal-core/smoke-deploy-b.ogg', 'arsenal-core/smoke-deploy-c.ogg'], volume: 3.915, priority: 60, limit: 6,
  }),
  'weapon.rockets.lock': cue('weapons', {
    flag: 'seeker-rockets', priority: 70, limit: 2,
    layers: [tone(880, .09, .1, 'sine'), tone(1320, .09, .08, 'sine', .07)],
  }),
  'weapon.rockets.fire': cue('weapons', {
    flag: 'arsenal', files: ['arsenal-wave2/rocket-fire-a.ogg',
      'arsenal-wave2/rocket-fire-b.ogg', 'arsenal-wave2/rocket-fire-c.ogg'],
    volume: 2.8, priority: 60, limit: 6,
  }),
  'weapon.rockets.flight': cue('weapons', {
    flag: 'arsenal', files: ['arsenal-wave2/rocket-flight-a.ogg',
      'arsenal-wave2/rocket-flight-b.ogg', 'arsenal-wave2/rocket-flight-c.ogg'],
    volume: 2.25, priority: 55, limit: 4, loop: true,
    spatial: {refDistance: 12, maxDistance: 600, rolloff: 1},
  }),
  'weapon.rockets.hit': cue('weapons', {
    flag: 'arsenal', files: ['arsenal-wave2/rocket-hit-a.ogg',
      'arsenal-wave2/rocket-hit-b.ogg', 'arsenal-wave2/rocket-hit-c.ogg'],
    volume: 3, priority: 75, limit: 6,
  }),
  'weapon.flame.start': cue('weapons', {
    flag: 'arsenal', files: ['arsenal-wave2/flame-start-a.ogg',
      'arsenal-wave2/flame-start-b.ogg', 'arsenal-wave2/flame-start-c.ogg'],
    volume: 4.2, priority: 60, limit: 6,
  }),
  'weapon.flame.loop': cue('weapons', {
    flag: 'arsenal', files: ['arsenal-wave2/flame-loop-a.ogg',
      'arsenal-wave2/flame-loop-b.ogg', 'arsenal-wave2/flame-loop-c.ogg'],
    volume: 2.5, priority: 55, limit: 4, loop: true,
    spatial: {refDistance: 12, maxDistance: 600, rolloff: 1},
  }),
  'weapon.flame.end': cue('weapons', {
    flag: 'arsenal', files: ['arsenal-wave2/flame-end-a.ogg',
      'arsenal-wave2/flame-end-b.ogg', 'arsenal-wave2/flame-end-c.ogg'],
    volume: 2.5, priority: 55, limit: 6,
  }),
  'weapon.magnet.hum': cue('weapons', {
    flag: 'arsenal', files: ['arsenal-wave2/magnet-hum-a.ogg',
      'arsenal-wave2/magnet-hum-b.ogg', 'arsenal-wave2/magnet-hum-c.ogg'],
    volume: 1.8, priority: 55, limit: 4, loop: true,
    spatial: {refDistance: 12, maxDistance: 600, rolloff: 1},
  }),
  'weapon.mortar.fire': cue('weapons', {
    flag: 'arsenal-wave3', files: ['arsenal-wave3/mortar-fire-a.ogg',
      'arsenal-wave3/mortar-fire-b.ogg', 'arsenal-wave3/mortar-fire-c.ogg'],
    volume: 3, priority: 60, limit: 6,
  }),
  'weapon.mortar.whistle': cue('weapons', {
    flag: 'arsenal-wave3', files: ['arsenal-wave3/mortar-whistle-a.ogg',
      'arsenal-wave3/mortar-whistle-b.ogg', 'arsenal-wave3/mortar-whistle-c.ogg'],
    volume: 2.5, priority: 55, limit: 4, loop: true,
    spatial: {refDistance: 12, maxDistance: 600, rolloff: 1},
  }),
  'weapon.mortar.hit': cue('weapons', {
    flag: 'arsenal-wave3', files: ['arsenal-wave3/mortar-hit-a.ogg',
      'arsenal-wave3/mortar-hit-b.ogg', 'arsenal-wave3/mortar-hit-c.ogg'],
    volume: 3, priority: 75, limit: 6,
  }),
  'weapon.tesla.charge': cue('weapons', {
    flag: 'arsenal-wave3', files: ['arsenal-wave3/tesla-charge-a.ogg',
      'arsenal-wave3/tesla-charge-b.ogg', 'arsenal-wave3/tesla-charge-c.ogg'],
    volume: 3.5, priority: 60, limit: 6,
  }),
  'weapon.tesla.pulse': cue('weapons', {
    flag: 'arsenal-wave3', files: ['arsenal-wave3/tesla-pulse-a.ogg',
      'arsenal-wave3/tesla-pulse-b.ogg', 'arsenal-wave3/tesla-pulse-c.ogg'],
    volume: 5.5, priority: 70, limit: 6,
  }),
  'weapon.decoy.deploy': cue('weapons', {
    flag: 'arsenal-wave3', files: ['arsenal-wave3/decoy-deploy-a.ogg',
      'arsenal-wave3/decoy-deploy-b.ogg', 'arsenal-wave3/decoy-deploy-c.ogg'],
    volume: 4, priority: 60, limit: 6,
  }),
  'weapon.decoy.burst': cue('weapons', {
    flag: 'arsenal-wave3', files: ['arsenal-wave3/decoy-burst-a.ogg',
      'arsenal-wave3/decoy-burst-b.ogg', 'arsenal-wave3/decoy-burst-c.ogg'],
    volume: 3, priority: 65, limit: 6,
  }),
  'weapon.nitro.start': cue('weapons', {
    flag: 'arsenal-wave3', files: ['arsenal-wave3/nitro-start-a.ogg',
      'arsenal-wave3/nitro-start-b.ogg', 'arsenal-wave3/nitro-start-c.ogg'],
    volume: 6.5, priority: 60, limit: 6,
  }),
  'weapon.nitro.loop': cue('weapons', {
    flag: 'arsenal-wave3', files: ['arsenal-wave3/nitro-loop-a.ogg',
      'arsenal-wave3/nitro-loop-b.ogg', 'arsenal-wave3/nitro-loop-c.ogg'],
    volume: 3, priority: 55, limit: 4, loop: true,
    spatial: {refDistance: 12, maxDistance: 600, rolloff: 1},
  }),
  'gatekeeper.welcome': cue('voice', {
    file: 'gatekeeper-welcome.mp3',
    volume: 2.2,
    limit: 1,
    priority: 100,
    duck: 'voice',
    flag: 'hidden-road',
  }),
  'vehicle.turbo-whistle': cue('engine', {
    flag: 'nissan-skyline', volume: .012, limit: 1, loop: true,
    oscillator: {type: 'sine', lowHz: 4000, highHz: 7000},
  }),
  'vehicle.blowoff': cue('engine', {
    flag: 'nissan-skyline', volume: .08, limit: 1,
    layers: [noise(5000, .34, .7, 'highpass'),
      {...noise(3200, .1, .45, 'bandpass'), delay: .12},
      {...noise(2500, .08, .35, 'bandpass'), delay: .24}],
  }),
  'vehicle.rival-engine': cue('engine', {
    flag: 'rival-voices', donor: 'loadHigh', toneHz: 86,
    volume: .35, priority: 40, limit: 3, loop: true,
    spatial: {refDistance: 15, maxDistance: 250, rolloff: 1},
  }),
  'vehicle.traffic-engine': cue('engine', {
    flag: 'rival-voices', donor: 'engine', toneHz: 86,
    volume: .25, priority: 30, limit: 4, loop: true,
    spatial: {refDistance: 15, maxDistance: 250, rolloff: 1},
  }),
  'engine.fallback': cue('engine', {
    sample: 'engine',
    file: 'engine-loop.flac',
    loop: true,
  }),
  'engine.idle': cue('engine', {
    sample: 'idle',
    file: 'engine-idle.flac',
    loop: true,
    rpm: 0.18,
    toneHz: 75.73,
  }),
  'engine.low': cue('engine', {
    sample: 'loadLow',
    file: 'engine-load-low.flac',
    loop: true,
    rpm: 0.44,
    toneHz: 81,
  }),
  'engine.mid': cue('engine', {
    sample: 'loadMid',
    file: 'engine-load-mid.flac',
    loop: true,
    rpm: 0.65,
    toneHz: 81,
  }),
  'engine.high': cue('engine', {
    sample: 'loadHigh',
    file: 'engine-load-high.flac',
    loop: true,
    rpm: 0.82,
    toneHz: 86,
  }),
  'engine.coast': cue('engine', {
    sample: 'coast',
    file: 'engine-coast.flac',
    loop: true,
  }),
  'engine.throttle': cue('engine', {
    sample: 'throttle',
    file: 'engine-throttle.flac',
    limit: 1,
  }),
  'engine.lift': cue('engine', {
    sample: 'lift',
    file: 'engine-lift.flac',
    limit: 1,
  }),
  'engine.shift': cue('engine', {
    sample: 'shift',
    file: 'engine-shift.flac',
    limit: 1,
  }),
  'engine.shift-fallback': cue('engine', {
    dry: true,
    layers: [tone(95, 0.085, 0.075, 'triangle')],
  }),
  'vehicle.tires': cue('vehicle', {
    sample: 'squeal',
    file: 'tire-loop.flac',
    loop: true,
  }),
  'vehicle.wind': cue('vehicle', { filter: ['lowpass', 1600], loop: true }),
  'vehicle.road': cue('vehicle', { filter: ['bandpass', 950], loop: true }),
  'vehicle.gravel': cue('vehicle', { filter: ['lowpass', 1600], loop: true }),
  'vehicle.boost': cue('vehicle', { filter: ['highpass', 2400], loop: true }),
  'vehicle.siren': cue('vehicle', {
    loop: true,
    harmonic: 1.5,
    harmonicGain: 0.22,
  }),
  'ambience.coast': cue('ambience', {
    biome: 'coast',
    file: 'ambience-coast.flac',
    gain: 0.18,
    cutoff: 3500,
    loop: true,
  }),
  'ambience.forest': cue('ambience', {
    biome: 'alpine',
    file: 'ambience-forest.flac',
    gain: 0.15,
    cutoff: 6000,
    loop: true,
  }),
  'ambience.stadium': cue('ambience', {
    biome: 'arena',
    file: 'ambience-stadium.flac',
    gain: 0.2,
    cutoff: 4200,
    loop: true,
  }),
  'ambience.scablands': cue('ambience', {
    flag: 'scablands-runs', biome: 'scablands', gain: .2, loop: true,
    layers: [noise(330, 2, .65, 'lowpass'), noise(1700, 2, .18, 'bandpass')],
  }),
  'ambience.kogane': cue('ambience', {flag: 'kogane-pass', biome: 'kogane',
    file: 'ambience-kogane.flac', gain: .14, cutoff: 7000, loop: true,
    nightBiome: 'kogane-night', nightFrom: .55}),
  'ambience.kogane-night': cue('ambience', {flag: 'kogane-pass', biome: 'kogane-night',
    file: 'ambience-kogane-night.flac', gain: .14, cutoff: 7000, loop: true}),
  'landmark.shrine-bell': cue('ambience', {flag: 'kogane-pass',
    file: 'landmark-shrine-bell.flac', volume: .16, priority: 30, limit: 1}),
  // EIFEL-CROWN-C5: the damp forest and its birds, and one church bell heard from the village.
  'ambience.eifel': cue('ambience', {flag: 'eifel-crown', biome: 'eifel',
    file: 'ambience-eifel.flac', gain: .15, cutoff: 6500, loop: true}),
  'landmark.village-bell': cue('ambience', {flag: 'eifel-crown',
    file: 'landmark-village-bell.flac', volume: .13, priority: 30, limit: 1}),
  'combat.blast': cue('impacts', {
    sample: 'explosion',
    file: 'catastrophic-blast.flac',
    volume: 2.45,
    priority: 80,
    limit: 12,
    duck: 'blast',
    cutoff: 2600,
    variants: [
      { rate: 0.8, attack: 0.009 },
      { rate: 1.2, attack: 0.018 },
      { rate: 1.08, attack: 0.028 },
    ],
    fallback: tone(65, 0.45, 0.4, 'sine', 0, 22),
  }),
  'combat.hit': cue('impacts', {
    layers: [noise(1050, 0.18, 2.15), tone(150, 0.18, 2.5, 'triangle', 0, 45)],
  }),
  'combat.explosion': cue('impacts', {
    volume: 1.15,
    sampleRef: 'explosion',
    duck: 'blast',
  }),
  'combat.rpg-direct': cue('impacts', {
    layers: [
      noise(620, 0.2, 0.17, 'lowpass'),
      tone(128, 0.24, 0.16, 'triangle', 0, 46),
    ],
  }),
  'combat.rpg-splash': cue('impacts', {
    layers: [
      noise(420, 0.2, 0.13, 'lowpass'),
      tone(96, 0.24, 0.12, 'triangle', 0, 35),
    ],
  }),
  'raider.shot': cue('weapons', {
    files: [
      'raider-arcade-a.ogg',
      'raider-arcade-b.ogg',
      'raider-arcade-c.ogg',
    ],
    volume: 1.8,
    layers: [
      noise(2250, 0.085, 0.115),
      tone(470, 0.13, 0.065, 'triangle', 0, 205),
    ],
  }),
  'raider.warning': cue('interface', {
    layers: [tone(630, 0.11, 0.055), tone(475, 0.15, 0.06, 'sine', 0.11)],
  }),
  'repair.start': cue('vehicle', {
    dry: true,
    layers: [
      noise(1650, 0.075, 0.075),
      tone(410, 0.13, 0.075, 'triangle', 0, 220),
    ],
  }),
  'repair.complete': cue('vehicle', {
    dry: true,
    layers: [
      tone(530, 0.16, 0.09, 'triangle', 0, 760),
      tone(820, 0.14, 0.055, 'sine', 0.065, 1040),
    ],
  }),
  'repair.interrupted': cue('vehicle', {
    dry: true,
    layers: [tone(240, 0.15, 0.055, 'triangle', 0, 110)],
  }),
  'weapon.ufo.fire': cue('weapons', {
    files: ['ufo-arcade-a.ogg', 'ufo-arcade-b.ogg', 'ufo-arcade-c.ogg'],
    volume: 2.1,
    layers: [
      tone(210, 0.32, 0.075, 'triangle', 0, 390),
      ...Array.from({ length: 4 }, (_, i) =>
        tone(520 + i * 95, 0.12, 0.085, 'sine', i * 0.057, 700 + i * 125),
      ),
    ],
  }),
  'weapon.bomb.fire': cue('weapons', {
    files: ['bomb-arcade-a.ogg', 'bomb-arcade-b.ogg', 'bomb-arcade-c.ogg'],
    volume: 1.8,
    layers: [
      noise(460, 0.17, 0.16, 'lowpass'),
      tone(138, 0.22, 0.19, 'triangle', 0, 52),
    ],
  }),
  'weapon.crossbow.fire': cue('weapons', {
    files: ['crossbow-pew-a.ogg', 'crossbow-pew-b.ogg', 'crossbow-pew-c.ogg'],
    volume: 1.8,
    layers: [
      noise(2450, 0.075, 0.17),
      tone(1050, 0.16, 0.12, 'triangle', 0, 260),
      tone(340, 0.11, 0.045, 'sine', 0.016, 175),
    ],
  }),
  'weapon.star.fire': cue('weapons', {
    files: ['star-arcade-a.ogg', 'star-arcade-b.ogg', 'star-arcade-c.ogg'],
    volume: 1.8,
    layers: [
      ...[
        [392, 0],
        [587.33, 0.055],
        [783.99, 0.11],
      ].map(([note, delay]) =>
        tone(note, 0.34, 0.105, 'sine', delay, note * 1.18),
      ),
      tone(1320, 0.38, 0.045, 'sine', 0, 1680),
    ],
  }),
  'weapon.rpg.fire': cue('weapons', {
    files: [
      'rocket-launch-a.ogg',
      'rocket-launch-b.ogg',
      'rocket-launch-c.ogg',
    ],
    volume: 2,
    layers: [
      noise(820, 0.14, 0.14, 'lowpass'),
      tone(100, 0.22, 0.14, 'triangle', 0, 54),
      tone(280, 0.2, 0.045, 'sawtooth', 0.018, 480),
    ],
  }),
  'weapon.bomb.flight': cue('weapons', {
    files: ['bomb-flight-a.ogg', 'bomb-flight-b.ogg', 'bomb-flight-c.ogg'],
    volume: 0.6,
    limit: 12,
    spatial: { refDistance: 12, maxDistance: 600, rolloff: 1 },
  }),
  'weapon.rpg.flight': cue('weapons', {
    files: ['rpg-flight-a.ogg', 'rpg-flight-b.ogg', 'rpg-flight-c.ogg'],
    volume: 0.6,
    limit: 12,
    spatial: { refDistance: 12, maxDistance: 600, rolloff: 1 },
  }),
  'weapon.crossbow.flight': cue('weapons', {
    files: [
      'crossbow-whistle-a.ogg',
      'crossbow-whistle-b.ogg',
      'crossbow-whistle-c.ogg',
    ],
    volume: 1.4,
    limit: 16,
    spatial: { refDistance: 12, maxDistance: 600, rolloff: 1 },
  }),
  'combat.hit-confirm': cue('impacts', {
    files: ['hit-confirm-a.ogg', 'hit-confirm-b.ogg', 'hit-confirm-c.ogg'],
    volume: 1.8,
    priority: 75,
  }),
  'combat.blast.recorded': cue('impacts', {
    files: ['blast-a.ogg', 'blast-b.ogg', 'blast-c.ogg'],
    volume: 3.7,
    priority: 80,
    limit: 8,
    duck: 'blast',
    farCutoff: 1600,
  }),
  'vehicle.crash.recorded': cue('impacts', {
    files: ['crash-a.ogg', 'crash-b.ogg', 'crash-c.ogg'],
    volume: 4.2,
    priority: 75,
    limit: 4,
    farCutoff: 2400,
  }),
  // CRASH-02 audio: a smash reuses the recorded crashes, scaled by the change
  // in velocity and placed at the hit; the thump covers them while loading.
  'vehicle.crash-impact': cue('impacts', {
    buffersFrom: 'vehicle.crash.recorded',
    volume: 3.4,
    priority: 72,
    limit: 4,
    farCutoff: 2400,
    layers: [tone(62, 0.35, 0.22, 'sine', 0, 30)],
  }),
  // EGG-03 audio (tools/audio/build-hollow.mjs): pond entry and mud.
  'world.muddy-hollow-splash': cue('vehicle', {
    files: ['hollow-splash-a.ogg', 'hollow-splash-b.ogg', 'hollow-splash-c.ogg'],
    volume: 2.6,
    priority: 70,
    limit: 3,
  }),
  'world.muddy-hollow-mud': cue('vehicle', {
    files: ['hollow-mud-a.ogg', 'hollow-mud-b.ogg'],
    volume: 2.2,
    priority: 55,
    limit: 3,
  }),
  'world.muddy-hollow-churn': cue('vehicle', {
    filter: ['bandpass', 420],
    loop: true,
  }),
  // ARENA-FEEL: a computer car's charge tell (an engine roar rising), a
  // respawn shimmer, and the player's wreck credit.
  'arena.tell': cue('impacts', {
    priority: 68,
    limit: 3,
    layers: [
      tone(92, 0.7, 0.15, 'sawtooth', 0, 185),
      tone(184, 0.55, 0.06, 'square', 0.06, 370),
    ],
  }),
  'town.gate.bell': cue('interface', {flag: 'story-choices', volume: .47, limit: 1,
    layers: [tone(496, 1.2, .6, 'sine'), tone(1197, .56, .22, 'triangle'), tone(1746, .26, .14, 'sine')]}),
  'wall.bell': cue('impacts', {flag: 'story-choices', volume: .57, limit: 1,
    layers: [tone(272, .93, .6, 'sine'), tone(631, .62, .26, 'sine'),
      tone(1190, .32, .16, 'triangle'), tone(1930, .09, .17, 'triangle')]}),
  'night.whistle': cue('interface', {flag: 'story-choices', volume: .33, limit: 1,
    layers: [tone(1870, .27, .64, 'sine', 0, 1490), tone(1510, .21, .46, 'sine', .29, 1850)]}),
  'luck.kind': cue('interface', {flag: 'story-choices', volume: .13, limit: 1,
    layers: [tone(392, .16, .54, 'triangle'), tone(523, .2, .56, 'sine', .10)]}),
  'luck.unkind': cue('interface', {flag: 'story-choices', volume: .13, limit: 1,
    layers: [tone(392, .16, .54, 'triangle'), tone(277, .2, .56, 'sine', .10)]}),
  'story.talk.line': cue('interface', {flag: 'story-choices', volume: .32, limit: 1,
    layers: [tone(760, .035, .22, 'triangle', 0, 500)]}),
  'story.thought': cue('interface', {flag: 'story-choices', volume: .22, limit: 1,
    layers: [tone(590, .065, .18, 'sine', 0, 460)]}),
  'story.talk.choose': cue('interface', {flag: 'story-choices', volume: .42, limit: 1,
    layers: [noise(2800, .12, .36, 'highpass'), tone(780, .075, .1, 'triangle', .015, 290)]}),
  // EVERBURN-REMAKE: Cinder's open pot. A spark thrown off by a jolt, the ember going out, a fresh scoop at a brazier.
  // Made in code like the machine cues; the world job plays them through the arena tell event.
  'world.ember.spark': cue('impacts', {priority: 60, limit: 2, volume: .5,
    layers: [noise(2600, .16, .5, 'highpass'), tone(1400, .1, .15, 'triangle', 0, 900)]}),
  'world.ember.out': cue('impacts', {priority: 78, limit: 1, volume: .6,
    layers: [{...noise(900, .9, .6, 'lowpass'), endFrequency: 200, attack: .02}, tone(180, .7, .25, 'sine', 0, 70)]}),
  // SCABLANDS-LAND round 4, slice 2a: the sound of driving on to a new ground in the Scablands (src/world/scablands-regions.js names one
  // cue for each ground; src/audio.js plays it when the car's ground changes, scaled by its speed). Nothing new is recorded: the rough
  // grounds reuse the recorded crashes and the muddy hollow's mud, and the others are the same kind of filtered noise the crush and the
  // landing are made of.
  'world.ground.road': cue('vehicle', {filter: ['lowpass', 900], duration: .2, tail: .25, noiseVolume: .14, priority: 40, limit: 2, layers: [tone(82, .2, .05, 'sine', 0, 60)]}),
  'world.ground.flats': cue('vehicle', {filter: ['bandpass', 720], duration: .22, tail: .26, noiseVolume: .18, priority: 40, limit: 2, layers: [tone(145, .18, .04, 'triangle', 0, 80)]}),
  'world.ground.salt-pan': cue('vehicle', {filter: ['highpass', 1800], duration: .3, tail: .3, noiseVolume: .12, priority: 40, limit: 2, layers: [tone(1400, .12, .02, 'triangle', 0, 900)]}),
  'world.fence.snap': cue('impacts', {buffersFrom: 'vehicle.crash.recorded', volume: .45, priority: 40, limit: 2, farCutoff: 300, layers: [tone(180, .12, .08, 'triangle', 0, 80)]}),
  'world.ground.river-bed': cue('vehicle', {buffersFrom: 'world.muddy-hollow-mud', volume: 1.1, priority: 52, limit: 2, layers: [tone(110, .2, .05, 'sine', 0, 70)]}),
  'world.ground.river-soft': cue('vehicle', {buffersFrom: 'world.muddy-hollow-mud', volume: 2, priority: 60, limit: 2, layers: [tone(90, .3, .08, 'sine', 0, 45)]}),
  'world.ground.sand': cue('vehicle', {buffersFrom: 'world.muddy-hollow-mud', volume: 1.3, priority: 52, limit: 2, layers: [tone(100, .25, .06, 'sine', 0, 60)]}),
  'world.ground.wreck-fields': cue('vehicle', {filter: ['bandpass', 2400], duration: .18, tail: .2, noiseVolume: .2, priority: 45, limit: 2, layers: [tone(1100, .1, .04, 'square', 0, 500)]}),
  'world.ground.burn': cue('vehicle', {filter: ['lowpass', 500], duration: .3, tail: .35, noiseVolume: .2, priority: 45, limit: 2, layers: [tone(60, .3, .08, 'sine', 0, 40)]}),
  'world.ember.scoop': cue('interface', {priority: 70, limit: 1, volume: .5,
    layers: [{...noise(500, .5, .5, 'lowpass'), endFrequency: 1800, attack: .3}, tone(220, .5, .2, 'triangle', .05, 440)]}),
  'world.ashmen.horn': cue('impacts', {flag: 'scablands-runs', priority: 85, limit: 1, volume: .6,
    layers: [tone(165, .7, .35, 'sawtooth', 0, 158), tone(247, .7, .2, 'triangle', 0, 237)]}),
  'night.one.rider.warning': cue('impacts', {flag: 'story-choices', priority: 85, limit: 2, volume: .6,
    layers: [tone(165, NIGHT_1_RIDER_WARNING_SECONDS, .35, 'sawtooth', 0, 158),
      tone(247, NIGHT_1_RIDER_WARNING_SECONDS, .2, 'triangle', 0, 237)]}),
  'world.furnace.horn': cue('impacts', {priority: 85, limit: 1, volume: .6,
    layers: [tone(110, 1.4, .35, 'sawtooth', 0, 105), tone(165, 1.4, .2, 'triangle', 0, 158)]}),
  'world.salt.horn': cue('impacts', {flag:'scablands-runs', priority:85, limit:1, volume:.6,
    layers:[tone(145, .9, .35, 'sawtooth', 0, 138), tone(217, .9, .2, 'triangle', 0, 207)]}),
  'world.bridge.ash': cue('impacts', {flag:'scablands-runs', priority:70, limit:1, volume:.5,
    layers:[noise(800, 1.8, .3, 'lowpass'), tone(70, .4, .1, 'triangle', 0, 40)]}),
  'world.gas.flash': cue('impacts', {flag:'scablands-runs', priority:80, limit:1, volume:.6,
    layers:[noise(900, .35, .5, 'lowpass'), tone(80, .2, .2, 'sawtooth', 0, 40)]}),
  'world.bess.plug': cue('impacts', {flag:'scablands-runs', priority:70, limit:1, volume:.5,
    layers:[noise(700, .22, .3, 'lowpass'), tone(180, .12, .2, 'triangle', 0, 90)]}),
  'world.bess.leak': cue('impacts', {flag:'scablands-runs', priority:70, limit:3, volume:.5,
    layers:[noise(2400, .6, .35, 'highpass'), tone(160, .12, .15, 'triangle', 0, 80)]}),
  'world.tintown.gate': cue('impacts', {priority: 70, limit: 1, volume: .5,
    layers: [{...noise(400, 1, .3, 'lowpass'), endFrequency:180}, tone(90, 1, .15, 'triangle', 0, 55)]}),
  'world.forge.catch': cue('impacts', {priority: 75, limit: 1, volume: .5,
    layers: [{...noise(600, 1.2, .4, 'lowpass'), endFrequency:1800, attack:.25}, tone(180, .9, .12, 'triangle', .1, 300)]}),
  // Light the Town reuses the bank's filtered-noise and oscillator recipes.
  'world.lamp.lighting': cue('impacts', {priority: 60, limit: 1, volume: .18,
    layers: [{...noise(450, BRAND_RULE.lampSeconds, .25, 'lowpass'),
      rise: {endFrequency: 1800, seconds: BRAND_RULE.lampSeconds * .9}}]}),
  'world.brand.catch': cue('impacts', {priority: 70, limit: 2, volume: .5,
    layers: [{...noise(600, .5, .4, 'lowpass'), endFrequency: 1800, attack: .12}, tone(220, .4, .12, 'triangle', .05, 440)]}),
  'world.brand.swing': cue('impacts', {flag: 'story-choices', priority: 70, limit: 2, volume: .45,
    layers: [{...noise(1450, .24, .5, 'bandpass'), endFrequency: 600, attack: .035}]}),
  'taser.spark': cue('weapons', {flag:'belt', priority:72, volume:.30, layers:[
    {...noise(2450,.072,.52,'bandpass'),endFrequency:970}, tone(540,.055,.22,'triangle',.018,180)]}),
  'bop.shot': cue('weapons', {flag:'belt', priority:71, volume:.57, layers:[tone(380,.095,.52,'triangle',0,110),noise(1040,.08,.44)]}),
  'bop.hit': cue('impacts', {flag:'belt', priority:85, volume:.70, layers:[tone(132,.14,.62,'sine',0,53),noise(540,.13,.48,'lowpass')]}),
  'bop.reel': cue('weapons', {flag:'belt', priority:70, volume:.40, layers:[tone(158,.29,.22,'triangle',0,380),{...noise(960,.46,.38),rise:{endFrequency:1520,seconds:.14}}]}),
  'fight.boof': cue('impacts', {priority: 87, limit: 2, volume: .73,
    layers: [tone(148, .14, .82, 'sine', 0, 48), tone(217, .07, .28, 'triangle', 0, 83),
      noise(640, .085, .38, 'lowpass')]}),
  'night.ash-man.poof': cue('impacts', {flag: 'story-choices', priority: 78, limit: 3, volume: .62,
    layers: [{...noise(1700, .48, .82, 'bandpass'), delay: .025, rise: {endFrequency: 1050, seconds: .105}},
      {...noise(900, .26, .48, 'lowpass'), delay: .012, rise: {endFrequency: 480, seconds: .035}}]}),
  'night.lamp.strike': cue('impacts', {flag: 'story-choices', priority: 74, limit: 2, volume: .48,
    layers: [noise(760, .09, .48, 'lowpass'), tone(145, .11, .23, 'triangle', 0, 68)]}),
  'night.lamp.sack': cue('impacts', {flag: 'story-choices', priority: 72, limit: 2, volume: .5,
    layers: [tone(100, .11, .28, 'sine', 0, 52), {...noise(1750, .34, .53, 'lowpass'), endFrequency: 350}]}),
  'night.lamp.gutter': cue('impacts', {flag: 'story-choices', priority: 72, limit: 1, volume: .48,
    layers: [noise(1650, .13, .48, 'bandpass'), {...noise(1300, .42, .52, 'lowpass'), delay: .14, endFrequency: 210}]}),
  'story.store.robbed': cue('impacts', {flag: 'story-choices', volume: .43, limit: 1,
    layers: [tone(1170, .14, .25, 'triangle', 0, 660), tone(730, .09, .19, 'triangle', .08, 580),
      {...noise(720, .13, .55, 'lowpass'), delay: .23}, {...noise(480, .14, .42, 'lowpass'), delay: .42},
      {...noise(390, .15, .27, 'lowpass'), delay: .63}]}),
  'story.tower.raised': cue('impacts', {flag: 'story-choices', volume: .47, limit: 1,
    layers: [{...noise(285, .94, .5, 'bandpass'), attack: .19, endFrequency: 480},
      tone(123, .71, .18, 'triangle', .1, 170), tone(620, .22, .31, 'triangle', .88, 370),
      tone(460, .24, .32, 'triangle', 1.13, 290)]}),
  'story.rule.shouted': cue('interface', {flag: 'story-choices', volume: .41, limit: 1,
    layers: [{...noise(750, .39, .44, 'bandpass'), attack: .07, endFrequency: 500},
      tone(232, .39, .22, 'triangle', .035, 181),
      {...noise(935, .33, .33, 'bandpass'), delay: .49, attack: .06, endFrequency: 470},
      tone(256, .28, .17, 'triangle', .52, 173)]}),
  'story.furnace.doors': cue('impacts', {flag: 'story-choices', volume: .57, limit: 1,
    layers: [{...noise(340, .63, .61, 'bandpass'), attack: .04, endFrequency: 230},
      tone(115, .68, .22, 'sawtooth', .07, 66), tone(211, .38, .44, 'triangle', .63, 95),
      {...noise(520, .29, .42, 'lowpass'), delay: .65}]}),
  'story.lights.far': cue('ambience', {flag: 'story-choices', volume: .29, limit: 1,
    layers: [{...noise(320, 1.29, .61, 'lowpass'), attack: .33, endFrequency: 610},
      {...noise(1180, .89, .21, 'bandpass'), delay: .4, attack: .22, endFrequency: 520}]}),
  // SOUND-STORY-FIRE (docs/audio/cue-sheet.md section 3.3): a recorded fire for the hearth, the kiln, the forge and the
  // braziers, in the Bed seat (16 dB under an alarm at the fire itself). The nearest two lit fires are heard.
  'story.fire.hearth': cue('ambience', {flag: 'story-choices', file: 'story/fire-hearth.ogg', volume: .77, loop: true, priority: 30, limit: 2,
    seat: 'bed', spatial: {refDistance: 4, maxDistance: 60, rolloff: 1.5}}),
  // SOUND-CUE-SHEET part 4 (cue sheet, section 3.3): the start and the end of a night or a day, midnight and the five
  // endings, made from the town's bell, the Ash Men's horn and the forge's iron. src/story-sound.js plays them from
  // what the story's state shows; no scene names them.
  ...Object.fromEntries([1, 2, 3, 4, 5].map(night => ['story.night.begins.' + night, story('interface', 'turn', {volume: .42,
    layers: Array.from({length: night}, (_, toll) => bell(BELL, toll * .9)).flat()})])),
  'story.day.begins': story('interface', 'turn', {volume: .46, layers: [...iron(880), ...iron(1320, .32)]}),
  'story.night.held': story('interface', 'turn', {volume: .42, layers: held()}),
  'story.night.lost': story('interface', 'turn', {volume: .63, layers: bell(LOW_BELL, .7, {ring: .45})}),
  'story.midnight': story('interface', 'turn', {volume: .34,
    layers: [tone(LOW_BELL, 2.4, .6, 'sine'), tone(LOW_BELL * 2.413, .7, .08, 'triangle')]}),
  'story.ending.friends': story('interface', 'turn', {volume: .33,
    layers: [...held(), ...bell(HELD[2] * 1.25, 1.5), ...bell(HELD[2] * 1.5, 1.95, {ring: 1.6})]}),
  'story.ending.alone': story('interface', 'turn', {volume: .35, layers: held(0, {apart: .7, ring: 1.5})}),
  // The bell and the horn together: the bell's note is three times the horn's, so the two agree.
  'story.ending.shared': story('interface', 'turn', {volume: .35,
    layers: [tone(BELL / 3, 2.6, .3, 'sawtooth'), tone(BELL / 2, 2.6, .18, 'triangle'),
      ...bell(BELL, .25), ...bell(BELL, 1.15, {ring: 1.6})]}),
  // `story.hearth.out` comes first, from the scene; the bell follows it.
  'story.ending.cold-town': story('interface', 'turn', {volume: .36, layers: bell(LOW_BELL, 1.1, {ring: 1.5})}),
  'story.ending.cold-night': story('interface', 'turn', {volume: .39,
    layers: [...bell(LOW_BELL, 0, {ring: 1.3}), ...held(2.3, {level: .55})]}),
  // Old Smoke's furnace (cue sheet, section 3.9). The furnace's fight asks for five borrowed sounds by name; when
  // the story's switch is on, src/story-sound.js plays these in their place.
  'story.furnace.stoke': story('impacts', 'alarm', {volume: 1.02, gap: 1,
    layers: [{...noise(300, 1, .7, 'bandpass'), rise: {endFrequency: 1100, seconds: .8}},
      tone(82, .95, .3, 'sawtooth', 0, 123)]}),
  'story.furnace.door-open': story('impacts', 'reward', {volume: .63, gap: .3,
    layers: [tone(196, .26, .5, 'triangle', 0, 294), tone(588, .32, .3, 'sine', .05), noise(1800, .08, .4)]}),
  'story.furnace.door-slam': story('impacts', 'world', {volume: .29, gap: .3,
    layers: [noise(300, .26, .7, 'lowpass'), tone(90, .32, .5, 'sine', 0, 50)]}),
  'story.furnace.hit': story('impacts', 'reward', {volume: .56, gap: .2,
    layers: [tone(660, .36, .5, 'triangle'), tone(1320, .2, .3, 'sine'), noise(2500, .05, .4)]}),
  'story.furnace.cinders': story('impacts', 'alarm-low', {volume: .62, gap: .5,
    layers: [noise(3000, .5, .6), {...noise(900, .36, .4, 'lowpass'), delay: .05}, tone(140, .3, .3, 'triangle', 0, 70)]}),
  // The furnace dies: the doors fall, and the fire in it goes out in one long hiss.
  'story.furnace.dead': story('impacts', 'turn', {volume: .65,
    layers: [tone(115, 1.1, .45, 'sawtooth', 0, 40), {...noise(400, .5, .6, 'lowpass'), delay: .3},
      {...noise(2400, 2.4, .5), delay: .5}, tone(62, 1.6, .3, 'sine', .3)]}),
  // The furnace on the road: a low roll, made in code by src/story-sound.js (the recorded fire in it is SOUND-STORY-FURNACE).
  'story.furnace.roll': story('ambience', 'bed', {volume: .16, loop: true, priority: 40,
    spatial: {refDistance: 20, maxDistance: 400, rolloff: 1}}),
  'story.hearth.out': cue('impacts', {flag: 'story-choices', volume: .48, limit: 1,
    layers: [{...noise(2200, .96, .55, 'bandpass'), attack: .015, endFrequency: 250},
      tone(109, .75, .18, 'sine', .17, 42), {...noise(390, .34, .27, 'lowpass'), delay: .71}]}),
  'world.brand.out': cue('impacts', {priority: 78, limit: 1, volume: .6,
    layers: [{...noise(900, .6, .6, 'lowpass'), endFrequency: 200, attack: .02}, tone(180, .5, .2, 'sine', 0, 70)]}),
  'rider.breaks-off': cue('vehicle', {flag:'road-riders', priority: 60, limit: 2, volume: .5,
    layers: [tone(118, .55, .24, 'sawtooth', 0, 48), tone(62, .68, .17, 'triangle', .04, 32)]}),
  'rider.crew-bail': cue('vehicle', {flag:'road-riders', priority: 65, limit: 2, volume: .44,
    layers: [noise(850, .17, .35, 'bandpass'), tone(100, .16, .2, 'triangle', .08, 48)]}),
  // STORY-NIGHT-2-FLOW: an Ash Man on foot knocked flat by the player's car (no gore), and the Walkers' camp taken by the crews.
  'night.ash-man.down': cue('impacts', {flag:'story-choices', priority: 70, limit: 2, volume: .46,
    layers: [{...noise(420, .22, .5, 'lowpass'), endFrequency: 160, attack: .005}, tone(74, .2, .26, 'sine', 0, 44)]}),
  'night.camp.taken': cue('interface', {flag:'story-choices', priority: 80, limit: 1, volume: .42,
    layers: [tone(147, .7, .26, 'triangle', 0, 110), tone(208, .55, .16, 'sine', .14, 156)]}),
  'rider.won': cue('interface', {flag:'road-riders', priority: 75, limit: 1, volume: .42,
    layers: [tone(196, .27, .25, 'triangle'), tone(294, .48, .23, 'triangle', .17)]}),
  'rider.surrounded': cue('interface', {flag:'road-riders', priority: 80, limit: 1, volume: .5,
    layers: [tone(123, .5, .28, 'triangle', 0, 72), tone(59, .67, .25, 'sine', .11, 46)]}),
  'world.ash.throw': cue('impacts', {priority: 70, limit: 2, volume: .5,
    layers: [{...noise(1800, .6, .45, 'bandpass'), endFrequency: 500, attack: .05}]}),
  'world.town.wake': cue('impacts', {priority: 75, limit: 1, volume: .5,
    layers: [{...noise(600, 1.2, .4, 'lowpass'), endFrequency: 1800, attack: .25}, tone(180, .9, .12, 'triangle', .1, 300)]}),
  'world.thief.ash': cue('impacts', {priority: 70, limit: 2, volume: .5,
    layers: [{...noise(1800, .8, .45, 'bandpass'), endFrequency: 350, attack: .05}]}),
  'world.bellows.load': cue('impacts', {priority: 75, limit: 1, volume: .5,
    layers: [noise(450, .2, .35, 'lowpass'), tone(110, .25, .2, 'triangle', .05, 75)]}),
  'arena.toll-gate': cue('impacts', {
    priority: 85,
    limit: 1,
    files: ['tollkeeper/gate-klaxon.ogg'],
    volume: .5,
  }),
  'arena.gunn-barrage': cue('impacts', {
    flag: 'gunn', priority: 70, limit: 1,
    // The oscillator tail also fits Gunn's shortest (phase-two Hard) tell.
    layers: [
      tone(420, .36, .12, 'triangle', 0, 1500),
      tone(840, .34, .045, 'sine', .02, 2300),
    ],
  }),
  'warlord.nitroSpent': cue('weapons', {
    flag: 'blackiron', files: ['blackiron/nitro-spent.ogg'],
    volume: .65, priority: 75, limit: 1,
  }),
  'arena.respawn': cue('interface', {
    layers: [
      tone(330, 0.35, 0.05, 'sine', 0, 990),
      tone(660, 0.3, 0.03, 'triangle', 0.08, 1320),
    ],
  }),
  'arena.bounty-mark': cue('interface', {
    flag: 'bounty-hunt',
    priority: 72,
    limit: 1,
    layers: [
      tone(520, 0.14, 0.12, 'triangle', 0, 780),
      tone(780, 0.22, 0.09, 'sine', 0.11, 1040),
    ],
  }),
  'arena.wreck-credit': cue('impacts', {
    buffersFrom: 'combat.hit-confirm',
    volume: 2.2,
    priority: 78,
    layers: [tone(70, 0.4, 0.2, 'sine', 0, 35)],
  }),
  'arena.sal-saw': cue('impacts', {
    file: 'sal-saw-scream.ogg',
    volume: 1.65,
    priority: 82,
    limit: 1,
    spatial: true,
  }),
  'weapon.default.fire': cue('weapons', {
    layers: [tone(220, 0.22, 0.12, 'triangle', 0, 88)],
  }),
  ...Object.fromEntries(
    Object.entries({
      ufo: 760,
      bomb: 130,
      crossbow: 440,
      star: 980,
      default: 220,
    }).map(([id, note]) => [
      `weapon.${id}.legacy`,
      cue('weapons', {
        layers: [tone(note, 0.22, 0.12, 'triangle', 0, note * 0.4)],
      }),
    ]),
  ),
  'interface.countdown': cue('interface', { layers: [tone(440, 0.12, 0.16)] }),
  'interface.go': cue('interface', {
    layers: [tone(880, 0.32, 0.16), tone(1320, 0.22, 0.055)],
  }),
  'interface.bonus': cue('interface', {
    layers: [523.25, 783.99, 1046.5].map((f, i) =>
      tone(f, 0.13, 0.075, 'sine', i * 0.07),
    ),
  }),
  'interface.near-miss': cue('interface', {
    layers: [659.25, 880, 1318.51].map((f, i) =>
      tone(f, 0.15, 0.06, 'sine', i * 0.055),
    ),
  }),
  'interface.win': cue('interface', {
    layers: [440, 554.37, 659.25, 880].map((f, i) =>
      tone(f, 0.35, 0.08, 'triangle', i * 0.08),
    ),
  }),
  'interface.lose': cue('interface', {
    layers: [tone(110, 0.65, 0.1, 'triangle', 0, 65)],
  }),
  'interface.radar': cue('interface', { layers: [tone(1200, 0.045, 0.025)] }),
  'vehicle.boost-start': cue('vehicle', {
    dry: true,
    layers: [tone(180, 0.25, 0.065, 'sine', 0, 650)],
  }),
  'vehicle.landing': cue('vehicle', {
    layers: [tone(82, 0.2, 0.1, 'sine', 0, 35)],
  }),
  'vehicle.crash': cue('impacts', {
    filter: ['lowpass', 1400],
    duration: 0.45,
    tail: 0.5,
    noiseVolume: 0.56,
    layers: [tone(70, 0.4, 0.24, 'sine', 0, 28)],
  }),
  'vehicle.crush': cue('vehicle', {
    filter: ['bandpass', 720],
    duration: 0.22,
    tail: 0.26,
    noiseVolume: 0.18,
    rate: 0.72,
    layers: [tone(145, 0.18, 0.045, 'triangle', 0, 80)],
  }),
  // WILDLIFE-HITS-2: the player's car hits an animal (switch wildlife-hits, src/wildlife-view.js). The splat is one of
  // the recorded crash takes at the car-to-car crash's own gain (4.2), played lower and duller so it lands as a wet
  // smack rather than metal, with a made-in-code splat on top that is at least as loud as the made-in-code crash
  // (noise .62 against .56, thud .3 against .24) and stands in alone while the takes load. A small animal plays it a
  // little higher; a large one a little lower, with the heavy thump under it.
  'wildlife.hit': cue('impacts', {
    buffersFrom: 'vehicle.crash.recorded',
    volume: 4.2,
    rate: .72,
    priority: 74,
    limit: 3,
    farCutoff: 1800,
    layers: [noise(650, .3, .62, 'lowpass'), noise(1500, .12, .3, 'bandpass'), tone(95, .25, .3, 'sine', 0, 40)],
  }),
  'wildlife.hit.heavy': cue('impacts', {
    priority: 76,
    limit: 2,
    layers: [tone(46, .6, .55, 'sine', 0, 24), tone(70, .35, .25, 'triangle', .02, 30), noise(220, .45, .4, 'lowpass')],
  }),
  // BOWL-SOUND-CRUSH: the Bowl's crush set, built by tools/audio/build-bowl-crush.mjs from CC0 recordings. Every
  // take plays at the car-to-car crash's gain (4.2); each file's own loudness sets the balance: the bite -16 LUFS
  // (the crash files are about -17.5), a bus -15, a stack -14.5, a pancake -14, and the glass, clank, crowd and a
  // second run over a flat wreck about -21, the held groan -22. A cue with several takes plays them in turn, so two
  // crushes in a row never play the same one (EngineAudio._cueBuffer). Only on the Bowl (src/audio.js _bowlCrush).
  ...Object.fromEntries([
    ['car', 4, 74, 3], ['bus', 2, 76, 2], ['stack', 1, 78, 2], ['glass', 2, 60, 2], ['groan', 1, 55, 1],
    ['off', 2, 58, 2], ['flat', 2, 56, 2], ['pancake', 2, 78, 2], ['ooh', 2, 62, 1],
  ].map(([name, takes, priority, limit]) => [`bowl.crush.${name}`, cue('impacts', {flag: 'titan-bowl', priority, limit, volume: 4.2,
    files: takes === 1 ? [`bowl/crush-${name}.ogg`] : Array.from({length: takes}, (_, i) => `bowl/crush-${name}-${'abcd'[i]}.ogg`)})])),
  // BOWL-SOUND: every other Show Night cue, one recorded take each, built by tools/audio/build-bowl-sound.mjs from
  // CC0 recordings (bowl.saw.spin plays bowl/saw-spin.ogg). Like the crush set, each plays at the car-to-car crash's
  // gain (4.2) and its file's loudness sets the balance (the recipe file lists them). Only with titan-bowl.
  ...Object.fromEntries(Object.entries({
    weapons: ['hammer.rise', 'hammer.hit', 'hammer.miss', 'saw.spin', 'saw.cut', 'saw.hot', 'launcher.tell', 'launcher.fire',
      'launcher.fill', 'rhino.horn', 'dragon.fire', 'weapon.pick', 'hook.fire', 'hook.bite', 'hook.clang', 'hook.tight',
      'hook.jerk', 'hook.letgo', 'tow.fire', 'tow.bite', 'tow.snap', 'tow.letgo', 'missile.fire', 'missile.fly'],
    impacts: ['knockout', 'wall.bounce', 'wall.hard', 'wall.big', 'wall.scrape', 'trick.land', 'trick.slam', 'rival.jump',
      'rival.jump.fallback', 'best.rival.slam', 'health.hit', 'rex.scorch', 'rex.bump', 'rex.throw.land', 'rex.fall',
      'rex.box.out', 'rex.box.drag', 'out.stands', 'gate.shut', 'gate.open', 'tow.drag', 'missile.hit', 'missile.miss',
      'rex.bomb.land', 'rex.bomb.burst', 'rex.stagger'],
    vehicle: ['trick.wheelie', 'trick.go', 'best.rival', 'rex.throw'],
    // The beast's own voice and fire: the tells a driver must hear over the engine.
    weapons_: ['rex.roar', 'rex.fire', 'rex.fire.end', 'rex.box.open', 'rex.lift', 'rex.burst', 'rex.sag', 'rex.rise',
      'rex.sweep', 'rex.brace', 'rex.gate', 'rex.eyes.aim', 'rex.eyes.lock', 'rex.beam', 'rex.beam.over', 'rex.bomb.hatch',
      'rex.bomb.launch', 'rex.bomb.whistle', 'rex.bomb.tick'],
    interface: ['out.of.the.bowl', 'trick.new', 'trick.cyclone', 'trick.late', 'secret.start', 'secret.found', 'secret.cheer',
      'secret.armed', 'secret.hint', 'health.danger', 'card.open', 'school.tick', 'school.next', 'school.why', 'school.done',
      'crush.chain', 'crush.hint', 'crush.fullhouse', 'free.rival', 'free.lead', 'free.behind', 'free.beaten', 'free.bar',
      'out.over', 'out.leap', 'out.gate', 'out.back', 'race.lights', 'race.finish',
      'go.ready', 'long.clear', 'high.clear', 'high.fail', 'best.round.won', 'best.round.lost', 'night.open', 'night.new',
      'mo', 'crowd.rise', 'event.won', 'event.lost', 'purse', 'turn.up', 'turn.winner', 'tow.bonus', 'crowd.delivered',
      'missile.sight', 'missile.seek', 'missile.lock', 'missile.loaded', 'replay.start', 'replay.end', 'firework.burst',
      'firework.crowd'],
  }).flatMap(([bus, names]) => names.map(name => [`bowl.${name}`, cue(bus.replace('_', ''), {flag: 'titan-bowl', volume: 4.2,
    priority: bus === 'interface' ? 62 : 74, limit: 2, files: [`bowl/${name.replaceAll('.', '-')}.ogg`]})]))),
  'combat.explosion-fallback': cue('impacts', {
    layers: [
      tone(44, 2, 0.6, 'sine', 0, 20),
      tone(90, 1.2, 0.2, 'triangle', 0.03, 22),
    ],
  }),
  'vehicle.flutter': cue('vehicle', {
    dry: true,
    filter: ['bandpass', 1250],
    q: 0.55,
    pulses: 5,
    interval: 0.075,
    peak: 0.13,
    decay: 0.13,
    attack: 0.018,
    release: 0.062,
    duration: 0.42,
  }),
  'music.sequence': cue('music', {
    pattern: [110, 164.81, 220, 261.63, 98, 146.83, 196, 246.94],
    lead: { type: 'triangle', duration: [0.5, 0.18], volume: [0.033, 0.006] },
    bass: { type: 'sine', duration: [0.9, 0.25], volume: [0.028, 0.009] },
  }),
  'gate.drum': cue('ambience', {
    duration: 0.55,
    gain: 0.34,
    tones: [70, 108],
    pitchEnd: 0.42,
  }),
  'gate.latch': cue('ambience', {
    duration: 0.35,
    gain: 0.23,
    tones: [155, 463, 917],
    pitchEnd: 0.86,
    noise: true,
  }),
  'gate.chain': cue('ambience', {
    duration: 0.14,
    gain: 0.16,
    tones: [510, 1130],
    toneStep: [37, 81],
    tonePeriod: [3, 4],
    pitchEnd: 0.86,
    noise: true,
  }),
  // TOWN-VEHICLES: the fire truck's brass bell, one clang a press (B). Made like town.gate.bell, smaller and brighter.
  'town.bell': cue('interface', {flag: 'wasteland-town', volume: .42, limit: 2,
    layers: [tone(880, .9, .55, 'sine'), tone(2093, .5, .22, 'triangle'), tone(3270, .25, .12, 'sine')]}),
};
// TOWN-FIRE-JOB: a fire call's sounds, made from the helicopter's fire recordings (src/heli/heli-audio.js) so that fire and water
// sound the same from the truck as from Kestrel One: a building catching crackles, the cannon opening pours, a fire put out hisses,
// and filling at a tap is the bucket filling.
// Race camps reuse the existing person knockdown thud without requiring story mode.
for (const [id, source] of [['world.everburn.brand.swing', 'world.brand.swing'],
  ['world.everburn.ash-man.poof', 'night.ash-man.poof']]) {
  SOUND_BANK[id] = {...SOUND_BANK[source], aliasOf: source, flag: 'scablands-runs'};
}

SOUND_BANK['world.harm.warning.radio'] = cue('interface', {flag: 'people-harm', priority: 80, limit: 1,
  volume: .42, loop: false,
  layers: [tone(640, .07, .3, 'triangle', 0, 410), noise(2000, .24, .34, 'bandpass')]});
SOUND_BANK['world.harm.warning.aloud'] = {...SOUND_BANK['story.talk.line'], aliasOf: 'story.talk.line', flag: 'people-harm'};
SOUND_BANK['world.harm.mission-failed'] = cue('interface', {flag: 'people-harm', priority: 84, limit: 1,
  volume: .42, loop: false,
  layers: [tone(146, .62, .52, 'triangle', 0, 55), tone(110, .48, .23, 'sine', .12, 43)]});

// Raiders are part of the released Wasteland race, so this cue waits on no switch (RAIDER-DOWN-SOUND).
{
  const {flag: _storySwitch, ...sound} = SOUND_BANK['night.ash-man.down'];
  SOUND_BANK['raider.down'] = {...sound, aliasOf: 'night.ash-man.down'};
}
SOUND_BANK['raider.thump'] = cue('impacts', {flag: 'raider-flight-seen', priority: 75, limit: 3,
  layers: [tone(100, .16, .7, 'sine', 0, 38), noise(540, .09, .45, 'lowpass')]});
SOUND_BANK['raider.launch'] = {...SOUND_BANK['weapon.bomb.flight'],
  aliasOf: 'weapon.bomb.flight', flag: 'raider-flight', volume: .65, limit: 3};
SOUND_BANK['raider.fireworks'] = cue('impacts', {flag: 'raider-flight', priority: 75, limit: 4, volume: .9,
  spatial: {refDistance: 45, maxDistance: 600, rolloff: .7},
  layers: [noise(180, .36, .75, 'lowpass'), tone(62, .45, .32, 'sine', 0, 28),
    ...[.08, .19, .31, .44, .59].map(delay => ({...noise(3600, .09, .25, 'highpass'), delay}))]});
SOUND_BANK['town.fire'] = cue('ambience', {flag: 'wasteland-town', files: ['heli/fire-crackle.ogg'], volume: .5, priority: 55, limit: 2});
SOUND_BANK['town.spray'] = cue('vehicle', {flag: 'wasteland-town', files: ['heli/bucket-pour.ogg'], volume: .6, priority: 55, limit: 1});
SOUND_BANK['town.fire.out'] = cue('ambience', {flag: 'wasteland-town', files: ['heli/fire-hiss.ogg'], volume: .7, priority: 55, limit: 2});
SOUND_BANK['town.fill'] = cue('vehicle', {flag: 'wasteland-town', files: ['heli/bucket-scoop.ogg'], volume: .6, priority: 50, limit: 1});
// WEAPON-WATER-CANNON: the car's water cannon is the fire truck's stream, so it sounds the same: the stream opening is the same
// pour as town.spray, and a fire it puts out is the same hiss as town.fire.out (src/arsenal/water-cannon.js).
SOUND_BANK['weapon.water.spray'] = cue('weapons', {flag: 'water-cannon', files: ['heli/bucket-pour.ogg'], volume: .7, priority: 60, limit: 4});
SOUND_BANK['weapon.water.douse'] = cue('weapons', {flag: 'water-cannon', files: ['heli/fire-hiss.ogg'], volume: .8, priority: 60, limit: 4});
SOUND_BANK['arena.blackiron-barrage'] = cue('impacts', {
  flag: 'blackiron', priority: 70, limit: 1,
  layers: SOUND_BANK['arena.gunn-barrage'].layers,
});
SOUND_BANK['warlord.nitroTell'] = cue('weapons', {
  flag: 'blackiron', files: SOUND_BANK['weapon.nitro.start'].files,
  volume: .7, priority: 75, limit: 1,
});
// HOME-SOUND: short CC0 recordings; the catalog keeps the cuts, mix and credits.
// These are event sounds, including the ten-second Sawpit visit, never unattended loops.
for (const [id, file, bus, volume] of [
  ['home.hen.cluck', 'hen-cluck', 'ambience', .65],
  ['home.hen.lay', 'hen-lay', 'ambience', .7],
  ['home.box.up', 'box-up', 'impacts', .75],
  ['home.shed.door', 'shed-door', 'impacts', .7],
  ['home.eat', 'eat', 'interface', .65],
  ['foot.sprint', 'sprint', 'vehicle', .8],
  ['home.fence.hammer', 'fence-hammer', 'impacts', .8],
  ['home.timber.sawpit', 'sawpit', 'ambience', .55],
]) SOUND_BANK[id] = cue(bus, {flag: 'home-ground', file: `home-ground/${file}.ogg`, volume, limit: 1});
// Small interface gestures suit tones: a ripe pot, a change of view and power fading or pairing.
SOUND_BANK['home.pot.glow'] = cue('interface', {flag: 'home-ground', volume: .22, limit: 1,
  layers: [tone(540, .12, .25, 'sine', 0, 760)]});
SOUND_BANK['home.view.up'] = cue('interface', {flag: 'home-ground', volume: .16, limit: 1,
  layers: [tone(220, .16, .2, 'sine', 0, 440)]});
SOUND_BANK['home.view.down'] = cue('interface', {flag: 'home-ground', volume: .16, limit: 1,
  layers: [tone(440, .16, .2, 'sine', 0, 220)]});
SOUND_BANK['home.power.end'] = cue('interface', {flag: 'home-ground', volume: .2, limit: 1,
  layers: [tone(360, .3, .2, 'sine', 0, 180)]});
SOUND_BANK['home.power.pair'] = cue('interface', {flag: 'home-ground', volume: .22, limit: 1,
  layers: [tone(440, .25, .2), tone(660, .25, .16, 'sine', .08)]});
// Source cue, Home Ground gain, optional bus. Keep sources intact and replace their
// owning switch and repeat limit. A motor or water loop becomes one bounded event.
const HOME_SOUND_ALIASES = Object.freeze({
  'home.raidout.plan': ['story.ledger.open', .18],
  'home.raidout.go': ['machine.engine', .3],
  'home.raidout.seen': ['night.whistle', .33],
  'home.raidout.crate': ['bowl.weapon.pick', .65, 'impacts'],
  'home.raidout.chase': ['rider.breaks-off', .4],
  'home.raidout.home': ['town.gate.bell', .25],
  'home.order.new': ['town.bell', .24],
  'home.order.filled': ['bowl.crush.chain', .65, 'interface'],
  'home.folk.arrive': ['foot.sprint', .55],
  'home.folk.greet': ['story.talk.line', .24],
  'home.hut.stage': ['home.box.up', .65],
  'home.mast.call': ['night.whistle', .4],
  'home.pump.motor': ['machine.engine', .18],
  'home.crossbow': ['weapon.crossbow.fire', .8],
  'home.dig.bite': ['machine.dig', .28],
  'home.dig.dump': ['machine.tip', .32],
  'home.dig.tear': ['bowl.wall.scrape', .7, 'impacts'],
  'home.dig.ditch': ['machine.dig', .24],
  'home.pond.fill': ['town.fill', .35],
  'home.bed.plant': ['world.muddy-hollow-mud', .5],
  'home.bed.harvest': ['home.eat', .45],
  'home.glass.stage': ['home.box.up', .55],
  'home.power.protein': ['home.pot.glow', .22],
  'home.fence.up': ['heli.bucket.dent', .35, 'impacts'],
  'home.piece.lift': ['heli.cable.creak', .35],
  'home.gate.hang': ['bowl.hook.clang', .65, 'impacts'],
  'home.place.refused': ['heli.fuel.low', .25],
  'foot.burst': ['foot.sprint', 1],
  'foot.burst.spent': ['home.power.end', .18],
  'home.mark.set': ['map.pin', .3],
  'home.mark.clear': ['heli.radio.click', .3],
  'home.egg.gather': ['home.box.up', .3, 'interface'],
  'home.box.full': ['town.bell', .18],
  'home.board.read': ['bowl.card.open', .65],
  'home.crate.open': ['bowl.weapon.pick', .65, 'impacts'],
  'home.load.on': ['home.box.up', .8],
  'home.load.off': ['heli.setdown.thud', .65, 'impacts'],
  'home.coop.stage': ['home.box.up', .65],
  'home.shed.stage': ['home.box.up', .75],
  'home.hens.roost': ['home.hen.cluck', .4],
  'home.crew.arrive': ['foot.sprint', .55],
  'home.crew.hammer': ['home.fence.hammer', .55],
  'home.crew.done': ['town.gate.bell', .25],
  'home.sneak.drop': ['rider.breaks-off', .18],
  'home.sneak.climb': ['bowl.hook.clang', .32],
  'home.sneak.latch': ['home.fence.hammer', .58],
  'home.sneak.light': ['rider.breaks-off', .16],
  'home.sneak.take': ['home.eat', .45],
  'home.sneak.sack': ['bowl.weapon.pick', .55],
  'home.sneak.down': ['night.ash-man.down', .7],
  'home.sneak.run': ['foot.sprint', .18],
  'home.sneak.strike': ['night.lamp.strike', .65],
  'home.latch.built': ['home.gate.hang', .65],
  'home.lamp.built': ['home.fence.hammer', .65],
  'home.raid.wake': ['town.gate.bell', .2],
  'home.raid.call': ['night.whistle', .4],
  'home.raid.bike': ['rider.breaks-off', .5],
  'home.raid.ram': ['vehicle.crash.recorded', 1.2],
  'home.fence.fall': ['world.fence.snap', .5],
  'home.tower.climb': ['heli.cable.creak', .4],
  'home.tower.stage': ['home.box.up', .7],
  'home.raid.won': ['rider.won', .35],
  'home.raid.lost': ['rider.surrounded', .35],
  'home.loot.on': ['bowl.weapon.pick', .75, 'impacts'],
  'home.loot.off': ['heli.setdown.thud', .65, 'impacts'],
  'home.carters.go': ['machine.engine', .24],
  'home.carters.back': ['town.gate.bell', .25],
  'home.pump.fit': ['bowl.weapon.pick', .55, 'impacts'],
  'home.tank.fill': ['town.fill', .35],
  // HOME-GROUND-10 (merged after HOME-SOUND): bracing with timber, its finish, and a braced panel holding a ram.
  'home.level.brace': ['home.fence.hammer', .75],
  'home.level.done': ['town.gate.bell', .25],
  'home.fence.hold': ['heli.bucket.dent', .6, 'impacts'],
  // HOME-GROUND-9B: Wren sets off down the Timber Road and comes home.
  'home.apprentice.setout': ['machine.engine', .3],
  'home.vane.notice': ['bowl.card.open', .65],
  'home.collection.truck': ['machine.engine', .5],
  'home.collection.form': ['bowl.card.open', .4],
  'home.collection.tow': ['bowl.hook.clang', .6],
  'home.collection.crash': ['heli.bucket.dent', .8],
  'home.vane.note': ['bowl.card.open', .65],
  'home.vane.tape': ['heli.cable.creak', .3],
  'home.vane.kiosk': ['town.gate.bell', .25],
  'home.vane.bottle': ['bowl.weapon.pick', .35],
  'home.vane.bottle.break': ['bowl.crush.glass', .35],
  'home.vane.letter': ['bowl.card.open', .65],
  'home.mule.pass': ['machine.engine', .45],
  'home.mule.points': ['bowl.hook.clang', .5],
  'home.mule.wagon': ['home.shed.door', .5],
  'home.mule.barricade': ['world.fence.snap', .6],
  'home.pim.whistle': ['night.whistle', .4],
  'home.mule.whistle': ['night.whistle', .55],
  'home.mule.charge': ['world.fence.snap', .7],
  'home.mule.gate': ['heli.bucket.dent', .8],
  'home.mule.platform': ['town.bell', .5],
  'home.deeds.cabinet': ['bowl.card.open', .6],
  'home.deeds.bid': ['town.bell', .6],
  'home.deeds.stone': ['home.mark.set', .6],
  'home.deeds.won': ['town.gate.bell', .6],
  'home.deeds.lost': ['night.whistle', .5],
  'home.deeds.void': ['bowl.card.open', .6],
  'home.vane.letter3': ['bowl.card.open', .6],
  'home.grow.stake': ['home.mark.set', .6],
  'home.grow.rubble': ['machine.dig', .6],
  'home.grow.done': ['town.gate.bell', .6],
  'home.filter.build': ['home.shed.stage', .6],
  'home.filter.sand': ['machine.tip', .4],
  'home.filter.spill': ['machine.tip', .65],
  'home.filter.pipe': ['bowl.weapon.pick', .4],
  'home.filter.crank': ['heli.cable.creak', .4],
  'home.filter.scrape': ['bowl.wall.scrape', .35],
  'home.filter.clean': ['town.fill', .4],
  'home.vane.closed': ['town.gate.bell', .25],
  'home.apprentice.home': ['town.gate.bell', .25],
  'home.power.spinach': ['crew.grapple.launch', .13, 'interface'],
  'home.power.sight': ['deep.sonar', .14, 'interface'],
  'home.power.iron': ['heli.bucket.dent', .28, 'interface'],
  'home.power.stink': ['deep.lift-cancel', .16, 'interface'],
  'home.timber.setout': ['machine.engine', .3],
  'home.timber.crew': ['foot.sprint', .55],
  'home.timber.ford': ['world.muddy-hollow-splash', .4],
  'home.timber.toll': ['night.whistle', .33],
  'home.timber.trade': ['home.box.up', .65],
  'home.timber.home': ['town.gate.bell', .25],
});
for (const [id, [source, volume, bus]] of Object.entries(HOME_SOUND_ALIASES)) {
  const original = SOUND_BANK[source];
  SOUND_BANK[id] = {...original, aliasOf: source, flag: 'home-ground', volume, bus: bus ?? original.bus, limit: 1, loop: false};
}
// OPEN-SOUND: existing recordings and recipes, with their credits in tools/audio/catalog.json.
// Radio and conversation sounds accompany written lines; no unrelated spoken line is borrowed.
// Every event ends on its own and uses the mixer's existing one-voice repeat limit.
const OPEN_SOUND_ALIASES = Object.freeze({
  'open.talk.hail': ['night.whistle', 0.24, 'interface'],
  'open.door': ['home.shed.door', 0.65, 'impacts'],
  'open.wash': ['town.spray', 0.4, 'vehicle'],
  'open.scrap.paid': ['bowl.weapon.pick', 0.6, 'impacts'],
  'open.encounter.near': ['arena.tell', 0.23, 'vehicle'],
  'open.encounter.leave': ['rider.breaks-off', 0.3, 'vehicle'],
  'open.flag.hail': ['night.whistle', 0.33, 'interface'],
  'open.site.found': ['story.thought', 0.18, 'interface'],
  'open.need.mended': ['repair.complete', 0.45, 'vehicle'],
  'open.rumour': ['story.talk.line', 0.22, 'interface'],
  'open.radio.voice': ['heli.radio.hiss', 0.65, 'ambience'],
  'open.smoke.seen': ['world.ember.out', 0.18, 'ambience'],
  'open.clue.found': ['map.pin', 0.25, 'interface'],
  'open.routine.learnt': ['story.journal.note', 0.17, 'interface'],
  'open.routine.home': ['town.gate.bell', 0.25, 'interface'],
  'open.scout.seen': ['story.thought', 0.16, 'interface'],
  'open.lookout.flare': ['weapon.smoke.deploy', 0.65, 'impacts'],
  // The second shelf's storylines and the race (4 December 2026): stand-in sounds until each is built and heard.
  'open.wagon.ruts': ['story.thought', 0.18, 'interface'],
  'open.wagon.approach': ['machine.engine', 0.3, 'vehicle'],
  'open.wagon.turned': ['rider.breaks-off', 0.3, 'vehicle'],
  'open.wagon.answer': ['town.bell', 0.3, 'ambience'],
  'open.wagon.back-road': ['story.journal.note', 0.17, 'interface'],
  'open.wagon.tenth': ['bowl.weapon.pick', 0.6, 'impacts'],
  'open.dog.paws': ['story.thought', 0.18, 'interface'],
  'open.dog.aboard': ['foot.sprint', 0.5, 'vehicle'],
  'open.dog.toll': ['bowl.weapon.pick', 0.65, 'impacts'],
  'open.dog.party': ['foot.sprint', 0.55, 'vehicle'],
  'open.dog.alert': ['night.whistle', 0.24, 'interface'],
  'open.dog.home': ['town.gate.bell', 0.25, 'interface'],
  'open.haul.notice': ['story.ledger.open', 0.18, 'interface'],
  'open.haul.loading': ['home.box.up', 0.4, 'impacts'],
  'open.haul.hail': ['night.whistle', 0.33, 'interface'],
  'open.haul.axle': ['heli.cable.creak', 0.4, 'impacts'],
  'open.haul.repaired': ['repair.complete', 0.45, 'vehicle'],
  'open.haul.home': ['town.gate.bell', 0.25, 'interface'],
  'open.roadblock.cart': ['story.thought', 0.18, 'interface'],
  'open.roadblock.engines': ['arena.tell', 0.27, 'vehicle'],
  'open.roadblock.through': ['rider.breaks-off', 0.35, 'vehicle'],
  'open.roadblock.alarm': ['heli.fire.alert', 0.55, 'interface'],
  'open.salt.board': ['story.thought', 0.18, 'interface'],
  'open.salt.stake': ['bowl.weapon.pick', 0.65, 'impacts'],
  'open.salt.finish': ['bowl.hook.clang', 0.6, 'impacts'],
  'open.salt.crust': ['world.ground.wreck-fields', 0.22, 'vehicle'],
  'open.hangar.lamp': ['story.thought', 0.18, 'interface'],
  'open.hangar.load': ['home.box.up', 0.4, 'impacts'],
  'open.hangar.unload': ['home.box.up', 0.4, 'impacts'],
  'open.hangar.riders': ['arena.tell', 0.27, 'vehicle'],
  'open.buoy.flare': ['weapon.smoke.deploy', 0.55, 'impacts'],
  'open.buoy.lit': ['world.ember.spark', 0.3, 'impacts'],
  'open.buoy.shutter': ['home.shed.door', 0.45, 'impacts'],
  'open.night-mail.answer': ['heli.radio.click', 0.6, 'interface'],
  'open.night-mail.call': ['heli.radio.hiss', 0.65, 'ambience'],
  'open.night-mail.second-voice': ['heli.radio.hiss', 0.85, 'ambience'],
  'open.ring.ratchet': ['bowl.crush.chain', 0.4, 'impacts'],
  'open.ring.spotted': ['bowl.out.stands', 0.4, 'ambience'],
  'open.ring.tool-down': ['bowl.hook.clang', 0.4, 'impacts'],
  // The race's count is an even 440 Hz beat three times, and its start one higher note (OPEN-T-SALT-MILE).
  'open.race.count': ['interface.countdown', 0.5, 'interface'],
  'open.race.go': ['interface.go', 0.6, 'interface'],
  'wall.gate.chain': ['gate.chain', .8, 'impacts'],
  'open.taken': ['bowl.gate.shut', 0.85, 'impacts'],
  'open.ransom.paid': ['bowl.weapon.pick', 0.7, 'impacts'],
  'open.pen.chain': ['bowl.gate.open', 0.65, 'impacts'],
  'open.guard.shout': ['bowl.out.stands', 0.4, 'ambience'],
  'open.party.ride': ['foot.sprint', 0.55, 'vehicle'],
  'open.rescue.home': ['town.gate.bell', 0.3, 'interface'],
  'open.pickup.started': ['machine.engine', 0.3, 'vehicle'],
  'open.pickup.radio': ['heli.radio.hiss', 0.8, 'ambience'],
  'open.pickup.call': ['heli.radio.click', 0.6, 'interface'],
  'open.pickup.gone': ['rider.breaks-off', 0.35, 'vehicle'],
  'open.pickup.home': ['town.gate.bell', 0.25, 'interface'],
  'open.ash.bell': ['town.bell', 0.35, 'ambience'],
  'open.furnace.door': ['bowl.gate.open', 0.8, 'impacts'],
  'open.ash.drawn': ['world.ember.spark', 0.3, 'impacts'],
  'open.basket.lit': ['world.ember.scoop', 0.4, 'impacts'],
  'open.buoy.bell': ['bowl.crush.chain', 0.55, 'ambience'],
  'open.crew.aboard': ['foot.sprint', 0.5, 'vehicle'],
  'open.haze.down': ['world.ember.out', 0.18, 'ambience'],
  'open.lamp.blink': ['heli.radio.click', 0.4, 'interface'],
  'open.lamp.out': ['world.ember.out', 0.24, 'impacts'],
  'open.lamps.seen': ['story.thought', 0.18, 'interface'],
  'open.mall.alarm': ['heli.fire.alert', 0.55, 'interface'],
  'open.mall.bar': ['bowl.hook.clang', 0.6, 'impacts'],
  'open.mall.book': ['story.journal.note', 0.17, 'interface'],
  'open.market.close': ['home.shed.door', 0.55, 'impacts'],
  'open.market.crowd': ['bowl.crowd.rise', 0.22, 'ambience'],
  'open.market.glass': ['bowl.crush.glass', 0.5, 'impacts'],
  'open.market.hush': ['story.thought', 0.13, 'interface'],
  'open.market.open': ['home.shed.door', 0.55, 'impacts'],
  'open.market.stake': ['home.fence.hammer', 0.6, 'impacts'],
  'open.market.voices': ['bowl.crowd.rise', 0.26, 'ambience'],
  'open.news.evening': ['heli.radio.click', 0.4, 'interface'],
  'open.pump.dry': ['machine.hydraulic', 0.13, 'vehicle'],
  'open.pump.water': ['town.fill', 0.4, 'vehicle'],
  'open.radio.cut-in': ['heli.radio.click', 0.7, 'interface'],
  'open.radio.second-voice': ['heli.radio.hiss', 0.85, 'ambience'],
  'open.ramp.edge': ['world.ground.wreck-fields', 0.22, 'vehicle'],
  'open.riders.seen': ['arena.tell', 0.27, 'vehicle'],
  'open.runaway.found': ['story.thought', 0.2, 'interface'],
  'open.search.found': ['night.whistle', 0.24, 'interface'],
  'open.search.lamp': ['heli.radio.click', 0.38, 'interface'],
  'open.set.taken': ['bowl.weapon.pick', 0.55, 'impacts'],
  'open.toll.bucket': ['bowl.weapon.pick', 0.65, 'impacts'],
  'open.toll.gate-down': ['bowl.gate.shut', 0.75, 'impacts'],
  'open.toll.horns': ['bowl.rhino.horn', 0.65, 'vehicle'],
  'open.toll.lookout': ['night.whistle', 0.33, 'interface'],
  'open.toll.pole': ['heli.cable.creak', 0.4, 'impacts'],
  'open.toll.seen': ['story.thought', 0.18, 'interface'],
  'open.toll.tally': ['story.journal.note', 0.17, 'interface'],
  'open.trap.sprung': ['bowl.gate.shut', 0.7, 'impacts'],
  'open.tyres.lost': ['world.ember.out', 0.4, 'vehicle'],
  'open.valve.taken': ['bowl.weapon.pick', 0.6, 'impacts'],
  'open.wheels.off': ['bowl.weapon.pick', 0.65, 'impacts'],
  'open.hauler.horn': ['bowl.rhino.horn', 0.65, 'vehicle'],
  'open.hauler.mended': ['machine.engine', 0.32, 'vehicle'],
  'open.hauler.seen': ['story.thought', 0.18, 'interface'],
  'open.flag.card': ['story.ledger.open', 0.18, 'interface'],
  'open.flag.down': ['heli.cable.creak', 0.35, 'impacts'],
  'open.flag.drill': ['drill-feed', 0.25, 'vehicle'],
  'open.flag.horn': ['bowl.rhino.horn', 0.6, 'vehicle'],
  'open.flag.seen': ['story.thought', 0.18, 'interface'],
  'open.flag.stamp': ['home.box.up', 0.4, 'impacts'],
});
for (const [id, [source, volume, bus]] of Object.entries(OPEN_SOUND_ALIASES)) {
  SOUND_BANK[id] = {...SOUND_BANK[source], aliasOf: source, flag: 'story-choices', volume, bus, limit: 1, loop: false};
}
// RADIO-SOUNDS-WIRE: the radio's own alias files (src/world/radio/sounds/, one per card, each joined by one line in its index.js)
// are joined here once, so every `radio.*` cue plays. Each alias is {id: [source, volume, bus]} and names a sound the bank
// already has; it plays only while `scablands-radio` is on, as the other Home Ground and open-land aliases do for their switch.
for (const table of Object.values(RADIO_SOUNDS)) {
  for (const [id, [source, volume, bus]] of Object.entries(table)) {
    const original = SOUND_BANK[source];
    if (!original) throw new Error(`${id}: the radio's alias names ${source}, which the sound bank does not have`);
    if (SOUND_BANK[id]) throw new Error(`${id}: the radio's alias takes the id of a sound the bank already has`);
    SOUND_BANK[id] = {...original, aliasOf: source, flag: 'scablands-radio', volume, bus: bus ?? original.bus, limit: 1, loop: false};
  }
}
export const ENGINE_BANDS = Object.values(SOUND_BANK)
  .filter((c) => c.rpm != null)
  .map((c) => ({ key: c.sample, rpm: c.rpm, toneHz: c.toneHz }));
const SAMPLE_ORDER = [
  'engine',
  'squeal',
  'idle',
  'loadLow',
  'loadMid',
  'loadHigh',
  'coast',
  'throttle',
  'lift',
  'shift',
  'explosion',
];
// A radio alias of a sample cue plays its source's sample, so it adds no sample of its own.
export const SAMPLE_ENTRIES = Object.values(SOUND_BANK)
  .filter((c) => c.sample && c.flag !== 'scablands-radio')
  .sort(
    (a, b) => SAMPLE_ORDER.indexOf(a.sample) - SAMPLE_ORDER.indexOf(b.sample),
  )
  .map((c) => [c.sample, c.file, !c.loop]);
export const AMBIENCE = Object.fromEntries(
  Object.values(SOUND_BANK)
    .filter((c) => c.biome)
    .map((c) => [c.biome, c]),
);
export const DUCKING = {
  voice: { music: 0.32, ambience: 0.4 },
  blast: { music: 0.55, ambience: 0.6 },
  // The story's alarms and turns (docs/audio/cue-sheet.md, section 3.2).
  alarm: { music: 0.25, ambience: 0.35 },
  turn: { music: 0.25, ambience: 0.5 },
};

const FALCONE_VOICE = {
  pitch: 1,
  brightness: 1,
  gain: 1,
  accent: 1,
  exhaust: 0.14,
  intake: 0.09,
};
export const CAR_VOICES = {
  // CAR-DRIVE-WASTE: existing engine bands, shaped from Banshee, Titan and Dusthawk.
  rattler: {pitch: .92, brightness: 1.1, gain: 1.08, accent: 1.08, exhaust: .26, intake: .08},
  longhaul: {pitch: .82, brightness: .70, gain: 1.04, accent: 1.02, exhaust: .25, intake: .04},
  scarab: {pitch: 1.025, brightness: 1.04, gain: .98, accent: 1.05, exhaust: .12, intake: .13},
  bully: {pitch: .84, brightness: .76, gain: 1.04, accent: 1.02, exhaust: .25, intake: .04},
  nissan_skyline_gtr_r34: {
    pitch: .96, brightness: 1.03, gain: .98, accent: 1,
    exhaust: .16, intake: .13, turbo: true,
  },
  falcone_f42: FALCONE_VOICE,
  falcone_heritage: FALCONE_VOICE,
  stuttgart_959s: {
    pitch: 0.93,
    brightness: 0.9,
    gain: 0.97,
    accent: 0.86,
    exhaust: 0.12,
    intake: 0.07,
  },
  aurora_gt: {
    pitch: 0.98,
    brightness: 0.95,
    gain: 0.96,
    accent: 0.9,
    exhaust: 0.1,
    intake: 0.11,
  },
  dusthawk_rally: {
    pitch: 1.035,
    brightness: 1.04,
    gain: 0.98,
    accent: 1.05,
    exhaust: 0.12,
    intake: 0.13,
  },
  banshee_muscle: {
    pitch: 0.89,
    brightness: 0.83,
    gain: 1.035,
    accent: 1.08,
    exhaust: 0.22,
    intake: 0.055,
  },
  viper_proto: {
    pitch: 1.06,
    brightness: 1.08,
    gain: 0.96,
    accent: 0.92,
    exhaust: 0.075,
    intake: 0.16,
  },
  koenigsegg_jesko: {
    pitch: 1.075,
    brightness: 1.12,
    gain: 1,
    accent: 1.08,
    exhaust: 0.17,
    intake: 0.19,
  },
  // Earned car 1: a naturally aspirated V12, so a touch higher and brighter
  // than the muscle car, with a clear intake and a loud exhaust.
  ferrari_enzo: {
    pitch: 1.05,
    brightness: 1.1,
    gain: 1,
    accent: 1.04,
    exhaust: 0.16,
    intake: 0.15,
  },
  // Earned car 2: a smooth road V12 using the existing engine layers.
  mclaren_f1: {
    pitch: 1.04,
    brightness: 1.06,
    gain: 0.98,
    accent: 1.02,
    exhaust: 0.14,
    intake: 0.17,
  },
  // Earned car 3: a big quad-turbo engine, lower and smoother than the
  // Enzo's V12, with a deep intake rush.
  bugatti_bolide: {
    pitch: 0.94,
    brightness: 1.02,
    gain: 1.04,
    accent: 1.02,
    exhaust: 0.17,
    intake: 0.2,
  },
  // The Sirena: a 1960s race V12, higher and rawer than the modern cars, with a loud open exhaust.
  falcone_sirena: {
    pitch: 1.09,
    brightness: 1.08,
    gain: 1.0,
    accent: 1.04,
    exhaust: 0.2,
    intake: 0.1,
  },
  falcone_vasca: {pitch:1.2,brightness:1.12,gain:.9,accent:.88,exhaust:.09,intake:.07},
  // Electric fan car: a higher motor whine and strong fan intake, without
  // petrol exhaust or gear-shift accents, using the same engine layers.
  mcmurtry_speirling: {
    pitch: 1.16,
    brightness: 1.12,
    gain: 0.94,
    accent: 0,
    exhaust: 0,
    intake: 0.24,
  },
  titan_monster: {
    pitch: 0.83,
    brightness: 0.76,
    gain: 1.04,
    accent: 1.02,
    exhaust: 0.25,
    intake: 0.04,
  },
};

// Night 1 reuses shipped sounds; all aliases require story-choices.
for (const [id, source] of Object.entries({'night.one.grey': 'world.ember.out', 'night.one.lamp': 'world.lamp.lighting', 'night.one.oven': 'world.forge.catch'})) {
  SOUND_BANK[id] = {...SOUND_BANK[source], aliasOf: source, flag: 'story-choices', loop: false};
}
for (const source of ['rider.crew-bail', 'world.ash.throw', 'rider.breaks-off', 'rider.won', 'rider.surrounded']) {
  SOUND_BANK['night.one.' + source] = {...SOUND_BANK[source], aliasOf: source, flag: 'story-choices', loop: false};
}

// MISSION-BOARD-RULES: a nail tap, paper from a pin, and the Yard's quiet bell.
for (const [id, source, volume] of [
  ['board.pin', 'home.fence.hammer', .24],
  ['board.take', 'story.ledger.open', .18],
  ['board.new', 'town.gate.bell', .25],
]) SOUND_BANK[id] = {...SOUND_BANK[source], aliasOf: source, flag: 'mission-board', volume, bus: 'interface', limit: 1, loop: false};

// SOUND-CUE-SHEET: the story's own copy of each sound a story job shares with the rest of the game (cue sheet,
// sections 3.4 to 3.9). The copy takes its level from its seat and plays its written sweeps and soft starts; the
// shared cue stays exactly as it was. src/story-sound.js plays the copy while a story job is up (STORY_VOICES).
const storyVoice = (id, source, seat, volume, extra = {}) => {
  const {aliasOf: _alias, duck: _duck, ...sound} = SOUND_BANK[source];
  SOUND_BANK[id] = {...sound, aliasOf: source, flag: 'story-choices', seat, written: true, volume, loop: false,
    duck: null, ...(['alarm', 'turn'].includes(seat) && {duck: seat, priority: seat === 'alarm' ? 88 : 86}), ...extra};
};
storyVoice('story.ember.lost', 'night.one.grey', 'alarm', 1.46);
storyVoice('story.ember.jolt', 'world.ember.spark', 'alarm-low', 0.65);
storyVoice('story.ember.scoop', 'world.ember.scoop', 'reward', 1.33);
storyVoice('story.brand.catch', 'world.brand.catch', 'reward', 2.16);
storyVoice('story.brand.out', 'world.brand.out', 'alarm-low', 1);
storyVoice('story.fire.put-out', 'world.brand.out', 'turn', 1.58);
storyVoice('story.lamp.gutter', 'night.lamp.gutter', 'alarm', 3.13);
storyVoice('story.lamp.arrive', 'night.one.lamp', 'reward', 1.17);
storyVoice('story.ash-man.down', 'night.ash-man.down', 'reward', 1.76);
storyVoice('story.ash.throw', 'world.ash.throw', 'alarm-low', 1.1);
storyVoice('story.luck.kind', 'luck.kind', 'reward', 0.56);
storyVoice('story.luck.unkind', 'luck.unkind', 'alarm-low', 0.56);
storyVoice('story.ledger.page', 'story.ledger.open', 'own', 1.06);
storyVoice('story.ledger.mark', 'story.ledger.choose', 'own', 3.2);
storyVoice('story.journal.kept', 'story.journal.note', 'reward', 1.04);
storyVoice('story.store.emptied', 'story.store.robbed', 'alarm', 3.05);
storyVoice('story.tower.up', 'story.tower.raised', 'reward', 0.95);
storyVoice('story.rule.called', 'story.rule.shouted', 'turn', 2.02);
storyVoice('story.lights.coming', 'story.lights.far', 'world', 0.89);
storyVoice('story.town.wake', 'world.town.wake', 'turn', 2.34);
storyVoice('story.forge.catch', 'world.forge.catch', 'reward', 1.48);
storyVoice('story.bellows.load', 'world.bellows.load', 'own', 1.35);
storyVoice('story.bess.leak', 'world.bess.leak', 'alarm', 0.99, {gap: 1});
storyVoice('story.bess.plug', 'world.bess.plug', 'reward', 1.07,
  {layers: [...SOUND_BANK['world.bess.plug'].layers, tone(440, .22, .3, 'sine', .12, 660)]});
storyVoice('story.gas.flash', 'world.gas.flash', 'alarm-low', 1.93);
storyVoice('story.bridge.ash', 'world.bridge.ash', 'world', 0.79);
storyVoice('story.riders.horn', 'world.ashmen.horn', 'alarm', 1.23, {gap: 6});
// The tanker's own horn: the same two notes, a tone lower than the riders'.
storyVoice('story.bess.horn', 'world.furnace.horn', 'turn', 0.77, {layers: SOUND_BANK['world.furnace.horn'].layers
  .map(layer => ({...layer, frequency: layer.frequency * 8 / 9, ...(layer.endFrequency && {endFrequency: layer.endFrequency * 8 / 9})}))});

// Sounds the story had none of its own for. Each is made from tones and filtered noise.
Object.assign(SOUND_BANK, {
  'story.ember.cooling': story('interface', 'alarm-low', {volume: 0.97, gap: 2,
    layers: [tone(196, .09, .7, 'triangle', 0, 150), noise(900, .05, .25, 'lowpass')]}),
  'story.ember.taken': story('impacts', 'alarm', {volume: 0.79, gap: .5,
    layers: [{...noise(3200, .1, .5, 'highpass'), attack: .06}, tone(880, .12, .45, 'square', .07, 440),
      tone(330, .35, .6, 'triangle', .2, 165)]}),
  'story.ember.baked': story('interface', 'reward', {volume: 0.44,
    layers: [{...noise(1100, .25, .3, 'bandpass'), endFrequency: 2200, attack: .08}, tone(392, .2, .45, 'sine', .1),
      tone(587, .45, .5, 'sine', .28)]}),
  'story.raid.bell': story('interface', 'alarm', {volume: 0.53,
    layers: [...bell(BELL, 0, {ring: .4}), ...bell(BELL, .28, {ring: .4}), ...bell(BELL, .56, {ring: .8})]}),
  'story.raid.over-wall': story('impacts', 'alarm-low', {volume: 0.62, gap: .3,
    layers: [noise(240, .2, .8, 'lowpass'), tone(92, .22, .7, 'sine', 0, 45), noise(1400, .08, .15, 'bandpass')]}),
  'story.scout.caught': story('interface', 'reward', {volume: 0.52,
    layers: [tone(523, .18, .55, 'triangle'), tone(784, .34, .55, 'triangle', .16)]}),
  'story.toll.paid': story('interface', 'own', {volume: 0.34,
    layers: [{...noise(1800, .22, .3), endFrequency: 600, attack: .03}, tone(587, .18, .5, 'sine', .04, 440),
      tone(392, .3, .4, 'sine', .2)]}),
  // The gate that closes behind the player: a knock of iron and the latch falling.
  'story.gate.latch': story('impacts', 'world', {volume: 0.23, gap: .3,
    layers: [noise(2600, .04, .5, 'highpass'), tone(210, .22, .6, 'triangle', 0, 150),
      {...noise(700, .12, .35), delay: .09}, tone(580, .1, .25, 'square', .09)]}),
  // The west gate opened from inside: iron on iron, twice, and the hinge.
  'story.gate.west': story('impacts', 'alarm', {volume: 0.72,
    layers: [...iron(233), ...iron(175, .3), {...noise(520, .8, .35), endFrequency: 260, attack: .2, delay: .45}]}),
  // One soft low bell after a day's or a night's main decision: it is written, and it will come back.
  'story.ledger.bell': story('interface', 'turn', {volume: 0.39, layers: bell(BELL * .75, 1, {ring: 1.2})}),
  // The Ash Men's horn, far off, answering itself once.
  'story.seen': story('interface', 'turn', {volume: 0.66,
    layers: [tone(174, .55, .6, 'sawtooth', 0, 164), tone(220, .55, .35, 'sawtooth', 0, 208),
      tone(174, .7, .3, 'sawtooth', .85, 158), tone(220, .7, .18, 'sawtooth', .85, 200)]}),
});
