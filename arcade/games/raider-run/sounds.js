// RAIDER RUN's sounds (docs/board/cards/ARCADE-RAIDER-RUN.md): short beeps made in code with the kit's sound maker
// (arcade/kit/beeps.js), and the cue each of the game's events plays.
import {noise, notes, tone} from '../../kit/beeps.js';

export const SOUNDS = Object.freeze({
  'arcade.gun': [tone(1300, 700, .025, 'square', .35)],
  'arcade.rocket': [noise(.12, .5), tone(300, 900, .12, 'sawtooth', .5)],
  'arcade.hit': [tone(900, 600, .02, 'square', .4)],
  'arcade.ping': [tone(2400, 2200, .03, 'triangle', .5)],
  'arcade.down': [noise(.14, .9), tone(320, 70, .16, 'triangle')],
  'arcade.boom': [noise(.3, 1), tone(160, 40, .3, 'triangle')],
  'arcade.part': [noise(.35, 1), tone(500, 60, .35, 'sawtooth', .7)],
  'arcade.boss-in': [tone(110, 90, .3, 'sawtooth', .7), tone(110, 90, .3, 'sawtooth', .7), tone(82, 70, .5, 'sawtooth', .7)],
  'arcade.boss-down': [noise(.6, 1), tone(220, 30, .9, 'triangle'), ...notes([523, 659, 784, 1046], .08)],
  'arcade.car-hit': [noise(.08, .8), tone(260, 90, .18, 'sawtooth')],
  'arcade.shield': [tone(1800, 1200, .06, 'triangle', .6)],
  'arcade.car-down': [noise(.5, 1), tone(300, 40, .8, 'sawtooth')],
  'arcade.special': [noise(.5, 1), tone(80, 30, .6, 'square'), tone(1600, 200, .4, 'sawtooth', .6)],
  'arcade.star': [tone(1568, 2093, .035, 'triangle', .45)],
  'arcade.card': notes([784, 988, 1175, 1568], .06, 'triangle'),
  'arcade.power-drop': [tone(1800, 1400, .05, 'triangle', .45), tone(2200, 1800, .05, 'triangle', .45)],
  'arcade.power-up': notes([659, 988, 1319, 1976], .055, 'triangle'),
  'arcade.power-full': notes([988, 1319, 1976, 2637], .055, 'triangle'),
  'arcade.power-lost': notes([392, 196], .1, 'triangle'),
  'arcade.rescue': notes([659, 784, 988, 1319], .07, 'triangle'),
  'arcade.stage': notes([392, 523, 659, 784], .1),
  'arcade.go': notes([784, 1046], .08),
  'arcade.clear': notes([523, 659, 784, 1046, 784, 1046, 1319], .09),
  'arcade.buy': notes([659, 988, 1319], .06),
  'arcade.equip': notes([784, 1175], .07),
  'arcade.refused': [tone(160, 140, .14, 'square', .6)],
  'arcade.move': [tone(900, 900, .03, 'square', .4)],
  'arcade.ride': notes([330, 392, 523, 659], .07),
  'arcade.join': notes([523, 659, 784, 1046], .06),
  'arcade.game-over': notes([392, 330, 262, 196], .18),
});

// The game's events, and the cue each plays.
export function cueFor(event) {
  switch (event.type) {
    case 'shot': return 'arcade.gun';
    case 'rocket': return 'arcade.rocket';
    case 'enemyHit': case 'bossHit': return 'arcade.hit';
    case 'ping': return 'arcade.ping';
    case 'enemyDown': return 'arcade.down';
    case 'boom': return 'arcade.boom';
    case 'bossPart': return 'arcade.part';
    case 'bossIn': return 'arcade.boss-in';
    case 'bossDown': return 'arcade.boss-down';
    case 'carHit': return 'arcade.car-hit';
    case 'shieldHit': return 'arcade.shield';
    case 'carDown': return 'arcade.car-down';
    case 'special': return 'arcade.special';
    case 'star': return 'arcade.star';
    case 'card': return 'arcade.card';
    case 'powerDrop': return 'arcade.power-drop';
    case 'powerUp': return 'arcade.power-up';
    case 'powerFull': return 'arcade.power-full';
    case 'powerLost': return 'arcade.power-lost';
    case 'rescue': return 'arcade.rescue';
    case 'stage': return 'arcade.stage';
    case 'go': return 'arcade.go';
    case 'stageClear': return 'arcade.clear';
    case 'buy': return 'arcade.buy';
    case 'equip': return 'arcade.equip';
    case 'move': return 'arcade.move';
    case 'refused': return 'arcade.refused';
    case 'ride': return 'arcade.ride';
    case 'join': return 'arcade.join';
    case 'gameOver': return 'arcade.game-over';
    default: return null;
  }
}
