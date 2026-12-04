import {keyboardAction, MENU_NAVIGATION} from './input-contexts.js';

const scopeOptions = new WeakMap();
const controlsSelector = 'button, a[href], select, input:not([type="hidden"]), summary, [tabindex="0"]';
const textEntry = 'input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"]), textarea, [contenteditable="true"]';
const directions = {'menu-left': [-1, 0], 'menu-right': [1, 0], 'menu-up': [0, -1], 'menu-down': [0, 1]};

export function registerMenuScope(root, options) {
  scopeOptions.set(root, options);
}

function available(element) {
  return element && !element.matches(':disabled') && !element.closest('[inert]') &&
    element.checkVisibility({visibilityProperty: true});
}

function controls(root) {
  return [...root.querySelectorAll(controlsSelector)].filter(element => available(element) &&
    (!element.matches('summary') || element.parentElement.querySelector('summary') === element));
}

function nearest(buttons, from, [dx, dy]) {
  const center = box => [box.left + box.width / 2, box.top + box.height / 2];
  const origin = from.getBoundingClientRect(), [x, y] = center(origin);
  let next, best = Infinity;
  for (const button of buttons) {
    if (button === from) continue;
    const rect = button.getBoundingClientRect(), [otherX, otherY] = center(rect);
    const along = (otherX - x) * dx + (otherY - y) * dy;
    if (along <= 2) continue;
    const across = dx
      ? Math.max(0, origin.top - rect.bottom, rect.top - origin.bottom)
      : Math.max(0, origin.left - rect.right, rect.left - origin.right);
    const score = along + 3 * across + Math.abs(dx ? otherY - y : otherX - x) / 4;
    if (score < best) { best = score; next = button; }
  }
  return next;
}

export function createMenuNavigation(host, getScope, {signal, onKey} = {}) {
  const doc = host.ownerDocument;
  const captured = new Set();
  let scope, highlighted, select;
  const options = () => scopeOptions.get(scope?.root);
  const controlRoot = () => options()?.controls?.() ?? scope.root;

  function editSelect(element) {
    select?.removeAttribute('data-menu-editing');
    select = element;
    select?.setAttribute('data-menu-editing', '');
  }

  function showFocus(element, move = false) {
    if (element === highlighted && (!move || element === doc.activeElement)) return;
    highlighted?.removeAttribute('data-menu-focus');
    highlighted = element;
    if (!element) return;
    element.setAttribute('data-menu-focus', '');
    if (move) {
      element.focus({preventScroll: true});
      element.scrollIntoView({block: 'nearest', inline: 'nearest'});
    }
  }

  function sync() {
    const next = getScope();
    if (next?.root !== scope?.root || next?.key !== scope?.key) {
      editSelect(null);
      showFocus(null);
    }
    scope = next;
    if (!scope) return;
    const root = controlRoot();
    const active = doc.activeElement;
    if (root.contains(active) && active !== root && available(active)) {
      if (select && select !== active) editSelect(null);
      showFocus(active);
      return;
    }
    const preferred = options()?.preferred?.() ?? root.querySelector(scope.preferred ?? '[data-menu-default]');
    const nextFocus = available(preferred) ? preferred : scope.waitForPreferred ? null : controls(root)[0];
    showFocus(nextFocus, true);
  }

  function handle(action, source) {
    if (!scope || !Object.hasOwn(MENU_NAVIGATION, action)) return false;
    sync();
    if (!scope) return false;
    const active = highlighted;
    if (options()?.handle?.(action, active, source)) { sync(); return true; }
    if (select && select !== active) editSelect(null);
    if (action === 'menu-back') {
      if (!select) {
        const handled = scope.back != null && scope.back() !== false;
        sync();
        return handled;
      }
      editSelect(null);
    } else if (action === 'menu-confirm') {
      if (!active?.matches('[aria-disabled="true"]')) {
        if (active?.matches('select')) editSelect(select ? null : active);
        else if (active?.click) active.click();
        else active?.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
      }
    } else if (select && directions[action]) {
      const step = action === 'menu-up' || action === 'menu-left' ? -1 : 1;
      for (let index = select.selectedIndex + step; index >= 0 && index < select.length; index += step) {
        const option = select.options[index];
        if (option.disabled || option.hidden || option.closest('optgroup:disabled')) continue;
        select.selectedIndex = index;
        select.dispatchEvent(new Event('change', {bubbles: true}));
        break;
      }
    } else {
      editSelect(null);
      const list = controls(controlRoot());
      if (action === 'menu-next' || action === 'menu-previous') {
        const index = list.indexOf(active);
        const step = action === 'menu-next' ? 1 : -1;
        const next = index < 0 ? (step > 0 ? list[0] : list.at(-1)) : list[(index + step + list.length) % list.length];
        showFocus(next, true);
      } else if (active) {
        const group = directions[action][0] && options()?.horizontalGroup?.(active);
        const row = group ? list.filter(element => group.contains(element)) : list;
        let next = nearest(row, active, directions[action]);
        if (!next && group) {
          const step = directions[action][0];
          const edge = step < 0 ? row[0] : row.at(-1);
          const adjacent = list[(list.indexOf(edge) + step + list.length) % list.length];
          if (adjacent && !group.contains(adjacent)) next = adjacent;
        }
        if (next) showFocus(next, true);
      } else showFocus(list[0], true);
    }
    sync();
    return true;
  }

  doc.defaultView.addEventListener('keydown', event => {
    if (event.repeat && captured.has(event.code)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || !scope) return;
    const action = keyboardAction('menu', event.code, event.shiftKey);
    if (!Object.hasOwn(MENU_NAVIGATION, action)) return;
    if (event.target?.matches(textEntry) && action !== 'menu-back' && !['menu-next', 'menu-previous'].includes(action)) return;
    if (!directions[action]) captured.add(event.code);
    if (!event.repeat || directions[action]) {
      onKey?.();
      handle(action, 'keyboard');
    }
    event.preventDefault();
    event.stopImmediatePropagation();
  }, {capture: true, signal});
  doc.defaultView.addEventListener('keyup', event => {
    if (captured.delete(event.code)) event.preventDefault();
  }, {capture: true, signal});
  doc.defaultView.addEventListener('blur', () => captured.clear(), {signal});
  function handleControllerFrame(actions) {
    const initial = scope;
    for (const action of actions) {
      const handled = handle(action, 'controller');
      // Back comes first. If it acted, a pending Confirm must not choose on the screen it left behind.
      if ((action === 'menu-back' && handled) || scope?.root !== initial?.root || scope?.key !== initial?.key) break;
    }
  }

  return {get active() { return !!scope; }, handleControllerFrame, sync};
}
