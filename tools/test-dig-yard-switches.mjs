import assert from 'node:assert/strict';
import {yardThingsToTry} from '../src/yard-things-to-try.js';
import {createDigSandbox, switchDigMachine} from '../src/machines/dig-sandbox.js';
import {yardHomeScreen} from '../src/screen-yard-home.js';
import {DIG_MACHINE_HELP, digMachineControls, digMachineIds, digMachineNames} from '../src/machines/controls-view.js';

const home = (dig, town) => yardHomeScreen({
  profile: {wasteland: {}}, playerName: 'Test', escapeHTML: String,
  featureFlags: {enabled: name => name === 'the-dig' ? dig : name === 'wasteland-town' ? town : false},
});
for (const [dig, town] of [[false, false], [true, false], [false, true], [true, true]]) {
  const html = home(dig, town);
  assert.equal(html.includes('data-action="yard-the-dig"'), dig);
  assert.equal(html.includes('data-action="yard-the-town"'), false, 'the town screen has no yard button');
  assert.equal(html.includes(DIG_MACHINE_HELP), dig);
  assert.equal(html.includes(digMachineNames(dig)), dig);
  assert.equal(html.includes('FLAMETHROWER'), false);
  if (dig) assert.equal(html.includes('road roller'), true, 'the Dig alone brings the road machines');
}
for (const town of [false, true]) {
  let sim = createDigSandbox({town});
  const seen = [sim.activeMachine];
  do { sim = switchDigMachine(sim); seen.push(sim.activeMachine); } while (sim.activeMachine !== 'excavator');
  assert.equal(seen.includes('roller'), town);
  assert.equal(seen.includes('paver'), town);
  assert.ok(seen.includes('dozer'));
}
const expectedWorkRows = {
  excavator: ['Swing', 'Raise and lower the boom', 'Move the arm', 'Curl and dump the bucket',
    'Dig with the bucket', 'Empty the bucket or load the truck'],
  dumpTruck: ['Tip the load'],
  trencher: ['Lower the chain and cut while driving'],
  drill: ['Feed the drill', 'Feed harder while drilling', 'Reverse the bit'],
  dozer: ['Gather dirt while driving. Release to spread it'],
  roller: ['Compact the fill while driving'],
  paver: ['Pave while driving', 'Drive slowly for a smooth surface'],
  loader: ['Scoop into the bucket', 'Lift and tip the bucket'],
  mixer: ['Swing the chute', 'Fill or pour concrete'],
  borer: ['Push or pull the thrust lever in work mode', 'Raise and lower the bore slope',
    'Send the apprentice', 'Take or hand back the lever'],
};

const button = index => ({kind: 'button', index});
const axis = (index, positive = 1) => ({kind: 'axis', index, center: 0, negative: -positive, positive});
const wheel = {pad: {id: 'Test wheel', index: 0}, bindings: {
  'car.steering': axis(0), 'car.throttle': axis(1), 'car.brake': axis(2), 'car.boost': button(0),
  'car.interact': button(1), 'car.shift-down': button(2), 'car.shift-up': button(3), 'car.camera-cycle': button(4),
  'menu.menu-back': button(5), 'menu.menu-left': button(6), 'menu.menu-right': button(7),
  'menu.menu-up': button(8), 'menu.menu-down': button(9), 'controller.help': button(10),
  'foot.jump': button(11), 'foot.belt:draw': button(12),
}};
const stick = {pad: {id: 'Test joystick', index: 1}, bindings: {
  'machine.swing': axis(0), 'machine.boom': axis(1, -1), 'machine.arm': axis(2), 'machine.bucket': axis(3),
}};
for (const id of digMachineIds(true)) {
  for (const options of [{}, {device: wheel.pad, controllers: [wheel, stick]}]) {
    const card = digMachineControls(id, options);
    assert.match(card, /<h2>[A-Z ]+ CONTROLS<\/h2>/);
    assert.match(card, /Forward and reverse/);
    assert.match(card, /Choose another machine/);
    assert.doesNotMatch(card, /unassigned control/);
    const rows = [...card.matchAll(/<dt>(.*?)<\/dt><dd>(.*?)<\/dd>/g)];
    for (const label of expectedWorkRows[id]) {
      const row = rows.find(([, , title]) => title === label);
      assert.ok(row, id + ' includes ' + label);
      assert.ok(row[1], id + ' names the binding for ' + label);
    }
  }
}
const rows = yardThingsToTry({wasteland:{xp:0}}, String, {dig:true, gear:true});
assert.ok(rows.indexOf('THE DIG') < rows.indexOf('GETTING OUT'));
assert.ok(rows.indexOf('GETTING OUT') < rows.indexOf('FLAMETHROWER'));
console.log('Dig and town yard switches passed.');
