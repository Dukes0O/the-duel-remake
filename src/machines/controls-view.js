import {missingControlName, unassignedControlText} from '../control-text.js';
import {helpBindingName} from '../controls-help.js';
import {machineHelpGroups} from './input.js';

export const DIG_MACHINE_HELP = 'Open Controls for the active machine’s layout.';
const names = {excavator:'EXCAVATOR', dumpTruck:'DUMP TRUCK', trencher:'TRENCHER', drill:'DRILL RIG',
  dozer:'DOZER', roller:'ROAD ROLLER', paver:'PAVER', loader:'LOADER', mixer:'MIXER TRUCK', borer:'MABEL'};

export function machineControlName(name, options = {}) {
  return helpBindingName('machine', Array.isArray(name) ? name : [name], options);
}

const machineTasks = {
  'machine-switch': 'Change machine', 'camera-cycle': 'Change view', 'machine-mode-toggle': 'Change work mode',
  'machine-home-job': 'Choose the job', 'machine-lever': 'Work the lever',
  pause: 'Return to the yard', work: 'Work the machine', unload: 'Unload',
  driveForward: 'Drive forward', driveBack: 'Reverse', driveLeft: 'Steer left',
  swingLeft: 'Swing', boomUp: 'Move the boom', armIn: 'Move the arm', bucketCurl: 'Curl the bucket',
  drillReverse: 'Reverse the drill', drillFast: 'Feed the drill faster', chuteLeft: 'Swing the chute',
  slow: 'Slow down',
};

export function machineInstructionName(action) {
  const first = Array.isArray(action) ? action[0] : action;
  const task = machineTasks[first] ?? first.replace(/-/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
  return missingControlName(task[0].toUpperCase() + task.slice(1));
}

const escape = text => text.replace(/[&<>]/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'})[char]);

export function digMachineControls(id, options = {}, labelFor = name => machineControlName(name, options)) {
  const groups = [['Show or hide controls', 'help'], ...machineHelpGroups(id, options), ['Return to the yard', 'pause']];
  return `<h2>${names[id]} CONTROLS</h2><p>Machines use their own driving and working controls.</p><dl>${
    groups.map(([label, ...actions]) => {
      const binding = labelFor(actions);
      return binding ? `<div><dt>${escape(binding)}</dt><dd>${label}</dd></div>`
        : `<div><dt>${label}</dt><dd>${escape(unassignedControlText(label))}</dd></div>`;
    }).join('')}</dl>`;
}

// MACHINE-ROADS removes this restriction when its models are ready.
export function digMachineIds(town = false) {
  // The plant's machines come after Mabel, so the earlier machines keep their places in the list.
  return ['excavator', 'dumpTruck', 'trencher', 'drill', 'dozer', ...(town ? ['roller', 'paver'] : []), 'borer', ...(town ? ['loader', 'mixer'] : [])];
}

export function digMachineNames(town = false) {
  const names = {excavator:'excavator', dumpTruck:'dump truck', trencher:'trencher', drill:'drill rig',
    dozer:'dozer', roller:'road roller', paver:'paver', borer:'Mabel the boring machine', loader:'loader', mixer:'mixer truck'};
  const list = digMachineIds(town).map(id => names[id]);
  return `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;
}
