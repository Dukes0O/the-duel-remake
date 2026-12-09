// JUNK GIANT's sounds (docs/board/cards/ARCADE-JUNK-GIANT.md): short beeps made in code with the kit's sound maker
// (arcade/kit/beeps.js), and the cue each of the game's events plays.
import {notes, noise, tone} from '../../kit/beeps.js';

// Its sounds: short beeps made in code.
export const SOUNDS = Object.freeze({
  'arcade.punch': [noise(.05, .6), tone(220, 120, .05, 'triangle')],
  'arcade.peck': [tone(1500, 700, .04), tone(1900, 1100, .03)],
  'arcade.squawk': [tone(900, 1500, .07, 'sawtooth', .8), tone(1400, 600, .08, 'sawtooth', .7)],
  'arcade.smash': [noise(.07, .8), tone(600, 300, .05, 'square', .6)],
  'arcade.hole': [noise(.1, 1), tone(200, 60, .12, 'triangle')],
  'arcade.eat': [tone(400, 800, .05, 'triangle'), tone(500, 1000, .05, 'triangle'), tone(660, 1300, .08, 'triangle')],
  'arcade.hurt': [tone(300, 80, .22, 'sawtooth')],
  'arcade.harm': [noise(.15, 1), tone(900, 90, .2, 'sawtooth')],
  'arcade.shot': [tone(1000, 500, .03, 'square', .5)],
  'arcade.knock': [tone(1400, 1800, .04, 'triangle')],
  'arcade.shake': [tone(70, 60, .25, 'sawtooth'), tone(65, 55, .25, 'sawtooth')],
  'arcade.fall': [noise(.5, 1), tone(120, 30, .7, 'triangle')],
  'arcade.heli': [tone(110, 130, .25, 'sawtooth', .6), tone(120, 100, .25, 'sawtooth', .6)],
  'arcade.truck': [tone(90, 70, .2, 'sawtooth', .6)],
  'arcade.shrink': [tone(500, 60, .9)],
  'arcade.join': notes([523, 659, 784, 1046], .06),
  'arcade.continue': notes([392, 523, 659, 784, 1046], .07),
  'arcade.day': notes([392, 523, 659], .1),
  'arcade.done': notes([523, 659, 784, 1046, 784, 1046], .09),
  'arcade.game-over': notes([392, 330, 262, 196], .18),
  'arcade.jump': [tone(300, 600, .08, 'triangle')],
  'arcade.flap': [noise(.06, .5), tone(500, 800, .06, 'triangle', .6)],
  'arcade.smack': [noise(.05, .8), tone(160, 90, .08, 'square')],
});

// The game's events, and the cue each plays. Big Henny's punch is a peck with a squawk.
export function cueFor(event) {
  switch (event.type) {
    case 'punch': return event.player === 1 ? 'arcade.peck' : 'arcade.punch';
    case 'smash': return 'arcade.smash';
    case 'hole': return 'arcade.hole';
    case 'eat': return event.player === 1 ? 'arcade.squawk' : 'arcade.eat';
    case 'hurt': return 'arcade.hurt';
    case 'harm': return 'arcade.harm';
    case 'shot': return 'arcade.shot';
    case 'knock': return 'arcade.knock';
    case 'towerShake': return 'arcade.shake';
    case 'towerDown': return 'arcade.fall';
    case 'heliIn': return 'arcade.heli';
    case 'truckIn': return 'arcade.truck';
    case 'shrink': return 'arcade.shrink';
    case 'join': return 'arcade.join';
    case 'continue': return 'arcade.continue';
    case 'day': return 'arcade.day';
    case 'dayDone': return 'arcade.done';
    case 'gameOver': return 'arcade.game-over';
    case 'jump': return 'arcade.jump';
    case 'flap': return 'arcade.flap';
    case 'smack': return 'arcade.smack';
    default: return null;
  }
}
