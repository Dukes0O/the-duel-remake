import {finishControlInstructions} from '../../control-text.js';
import {helpBindingName} from '../../controls-help.js';
import {machineKeyboardLabel} from '../../machines/input.js';
import {machineControlName, machineInstructionName} from '../../machines/controls-view.js';
import {HOME_BUILD_KEYS} from './content/home-ground.js';

function keyboardList(...actions) {
  const names = actions.map(machineKeyboardLabel);
  return names.slice(0, -1).join(', ') + ' and ' + names.at(-1);
}

export function homeDiggerControlRows(mode, options) {
  if (!mode) return [];
  const label = (...actions) => machineControlName(actions, options) || machineInstructionName(actions);
  const modeButton = label(options.device ? 'machine-mode-toggle' : 'home-machine-mode');
  if (mode === 'drive') {
    const drive = options.device
      ? `Drive with ${label('driveForward', 'driveBack')}. Steer with ${label('driveLeft', 'driveRight')}.`
      : `Use ${keyboardList('driveForward', 'driveLeft', 'driveBack', 'driveRight')} to drive.`;
    return [drive, `Press ${modeButton} to work the bucket.`].map(finishControlInstructions);
  }
  const pair = (a, b) => options.device ? label(a, b) : keyboardList(a, b);
  return [
    `Use ${pair('swingLeft', 'swingRight')} to swing.`,
    `Use ${pair('boomUp', 'boomDown')} to raise and lower the boom.`,
    `Use ${pair('armIn', 'armOut')} to move the arm.`,
    `Use ${pair('bucketCurl', 'bucketDump')} to curl the bucket.`,
    `Hold ${label('work')} to dig. Press ${label('unload')} to empty.`,
    `Press ${label('machine-home-job')} to choose the job. Press ${modeButton} to drive.`,
  ].map(finishControlInstructions);
}

export function homeOverheadControlWords(options, kind, tool) {
  const keys = HOME_BUILD_KEYS;
  const name = (actions, motion) => helpBindingName('foot', actions, {...options, motion});
  const fire = name(['fire']) || 'your fire control';
  const mark = tool === 'hammer' ? `Press ${fire}` : tool === 'belt'
    ? `Draw the hammer with ${keys.build} on the keyboard, then press ${fire}`
    : `On the keyboard, press ${keys.build}`;
  if (kind === 'clear') return `${mark} to clear this mark.`;
  const directions = (...names) => [...new Set(names.filter(Boolean))].join(' / ');
  const northSouth = directions(name(['forward'], 'up'), name(['back'], 'down')) ||
    `${keys.north} and ${keys.south} on the keyboard`;
  const eastWest = directions(name(['turnLeft', 'left'], 'left'), name(['turnRight', 'right'], 'right')) ||
    `${keys.west} and ${keys.east} on the keyboard`;
  return `Move the outline north or south with ${northSouth} and sideways with ${eastWest}. ${mark} to mark a piece. ` +
    `On the keyboard, press ${keys.turn} to turn it, ${keys.piece} to change it and ${keys.view} to go back down.`;
}
