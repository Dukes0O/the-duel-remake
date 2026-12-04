// Self-contained so the private browser harness can install the same devices
// before the first page frame. The wheel and joystick use their own button indexes.
export function createPretendPads() {
  const devices = [
    {id: 'Pretend Standard Pad', index: 0, axes: [0, 0, 0, 0], buttonCount: 17, mapping: 'standard'},
    {id: 'Pretend T128P Wheel', index: 1, axes: [0, 1, 1], buttonCount: 13, hatStart: 13},
    {id: 'Pretend T.16000M Joystick', index: 3, axes: [0, 0, 0, -1], buttonCount: 16, hatStart: 16},
  ].map(device => ({
    ...device, connected: false, mapping: device.mapping ?? '',
    buttons: Array.from({length: device.buttonCount + (device.hatStart == null ? 0 : 4)}, () => ({pressed: false, touched: false, value: 0})),
  }));
  const deviceFor = kind => {
    if (kind === 'standard') return devices[0];
    if (kind === 'wheel') return devices[1];
    if (kind === 'joystick') return devices[2];
    throw new Error('Unknown pretend controller: ' + kind);
  };
  const press = (device, index, pressed) => {
    if (!device.buttons[index]) throw new Error('No button at this index: ' + index);
    device.buttons[index] = {pressed, touched: pressed, value: Number(pressed)};
  };
  return {
    connect(kind) { deviceFor(kind).connected = true; },
    disconnect(kind) { deviceFor(kind).connected = false; },
    button(kind, index, pressed) { press(deviceFor(kind), index, pressed); },
    axis(kind, index, value) {
      const device = deviceFor(kind);
      if (device.axes[index] == null || !Number.isFinite(value) || Math.abs(value) > 1)
        throw new Error('Invalid pretend axis index or value: ' + index + ', ' + value);
      device.axes[index] = value;
    },
    hat(kind, direction, pressed) {
      const device = deviceFor(kind);
      const offset = ['up', 'right', 'down', 'left'].indexOf(direction);
      if (offset < 0) throw new Error('Unknown hat direction: ' + direction);
      press(device, device.hatStart + offset, pressed);
    },
    getGamepads() {
      const pads = [null, null, null, null];
      for (const device of devices) {
        if (!device.connected) continue;
        const {id, index, axes, buttons, mapping, connected} = device;
        pads[index] = {id, index, axes: [...axes], buttons: [...buttons], mapping, connected};
      }
      return pads;
    },
  };
}
