// The cabinet's controls: one table that the keyboard and the joystick both read (docs/board/cards/
// ARCADE-CABINET-1.md, "Controls"). The wheel and joystick come on 25 December; the joystick works through these same
// actions: its stick moves the cart as far as it is pushed, and its trigger or any face button fires.
// Pure: it reads the keys held and the pads it is given, and touches no DOM.
export const CABINET_CONTROLS = Object.freeze({
  left: Object.freeze({keyboard: ['ArrowLeft', 'KeyA'], axis: 0, direction: -1, buttons: [14]}),
  right: Object.freeze({keyboard: ['ArrowRight', 'KeyD'], axis: 0, direction: 1, buttons: [15]}),
  up: Object.freeze({keyboard: ['ArrowUp', 'KeyW'], axis: 1, direction: -1, buttons: [12]}),
  down: Object.freeze({keyboard: ['ArrowDown', 'KeyS'], axis: 1, direction: 1, buttons: [13]}),
  // On a flight stick button 0 is the trigger; on a game pad 0 to 3 are the four face buttons.
  fire: Object.freeze({keyboard: ['Space', 'KeyF', 'Enter', 'NumpadEnter'], buttons: [0, 1, 2, 3, 5, 7]}),
  back: Object.freeze({keyboard: ['KeyB'], buttons: [8]}),
});
// The keys the cabinet keeps from the rest of the game while it is up. Escape (pause), P (pause) and M (sound) pass.
export const PASSED_KEYS = Object.freeze(['Escape', 'KeyP', 'KeyM']);
export const DEAD_ZONE = .2;

const pressed = button => !!(button && (typeof button === 'object' ? button.pressed || button.value > .5 : button > .5));

function axisAmount(pads, control) {
  let best = 0;
  for (const pad of pads) {
    if (!pad?.connected && pad?.connected !== undefined) continue;
    const value = (Number(pad?.axes?.[control.axis]) || 0) * control.direction;
    if (value > DEAD_ZONE) best = Math.max(best, Math.min(1, (value - DEAD_ZONE) / (1 - DEAD_ZONE)));
    if (control.buttons.some(index => pressed(pad?.buttons?.[index]))) best = 1;
  }
  return best;
}

const held = (keys, control) => control.keyboard.some(code => keys.has(code));
const anyButton = (pads, control) => pads.some(pad => (pad?.connected !== false) && control.buttons.some(index => pressed(pad?.buttons?.[index])));

// What the player is asking for right now: {move: -1 to 1, fire, up, down, back}. A key held wins over the stick.
export function cabinetInput(keys = new Set(), pads = []) {
  const list = [...(pads ?? [])].filter(Boolean);
  const c = CABINET_CONTROLS;
  const keyMove = (held(keys, c.right) ? 1 : 0) - (held(keys, c.left) ? 1 : 0);
  const padMove = axisAmount(list, c.right) - axisAmount(list, c.left);
  return {
    move: keyMove || padMove,
    fire: held(keys, c.fire) || anyButton(list, c.fire),
    up: held(keys, c.up) || axisAmount(list, c.up) > .5,
    down: held(keys, c.down) || axisAmount(list, c.down) > .5,
    back: held(keys, c.back) || anyButton(list, c.back),
  };
}

export const cabinetKey = code => Object.values(CABINET_CONTROLS).some(control => control.keyboard.includes(code));
