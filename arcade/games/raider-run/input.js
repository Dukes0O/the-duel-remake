// The cabinet forwards the joystick separately; physical IJKL/U never control a second car.
export const KEYS = Object.freeze([
  {left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
    special: ['Space', 'Enter', 'NumpadEnter', 'KeyF']},
  {left: ['GamepadLeft'], right: ['GamepadRight'], up: ['GamepadUp'], down: ['GamepadDown'], special: ['GamepadFire', 'GamepadUse']},
]);
export const any = (keys, codes) => codes.some(code => keys.has(code));

export function inputsFor(go, held, pressed) {
  return KEYS.map((set, index) => {
    const input = {dx: Number(any(held, set.right)) - Number(any(held, set.left)),
      dy: Number(any(held, set.down)) - Number(any(held, set.up)), special: any(pressed, set.special)};
    if (go.phase === 'garage') {
      const fire = any(pressed, set.special), cursor = go.garage.cursors[index];
      Object.assign(input, {special: false, up: any(pressed, set.up), down: any(pressed, set.down), left: any(pressed, set.left),
        right: any(pressed, set.right), buy: fire && cursor !== 0, ride: index === 0 && fire && cursor === 0});
    }
    if (index === 1) {
      input.join = Object.values(set).some(codes => any(pressed, codes));
      input.independent = true;
    }
    return input;
  });
}

// Standalone tabs use the same game-only codes as the cabinet. One pad, never two players on one keyboard.
export function joystickKeys(pad) {
  const keys = new Set();
  if (!pad || pad.connected === false) return keys;
  const button = n => pad.buttons?.[n]?.pressed === true;
  const x = pad.axes?.[0] || 0, y = pad.axes?.[1] || 0;
  if (x < -.35 || button(14)) keys.add('GamepadLeft');
  if (x > .35 || button(15)) keys.add('GamepadRight');
  if (y < -.35 || button(12)) keys.add('GamepadUp');
  if (y > .35 || button(13)) keys.add('GamepadDown');
  if (button(0)) keys.add('GamepadFire');
  if (button(2)) keys.add('GamepadUse');
  return keys;
}
