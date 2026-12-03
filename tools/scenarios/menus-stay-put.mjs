import assert from 'node:assert/strict';

const upgrades = [
  {id: 'ufo', level: 1, scrap: 2850},
  {id: 'bomb', level: 1, scrap: 2700},
  {id: 'star', level: 3, scrap: 2100},
];

export async function run(context) {
  await context.navigate('/tools/menu-check.html?flags=hidden-road');
  await context.waitFor("!!window.__qaApp && !!document.querySelector('#wasteland-visit')", 'menu QA');
  await context.evaluate(`(() => {
    if (!Object.getOwnPropertyDescriptor(window, 'localStorage')?.value ||
        !window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Expected memory-only storage');
    const app = window.__qaApp;
    app.addPlayer('Menu focus QA');
    app.profile = {...app.profile, wasteland: {
      ...app.profile.wasteland, version: 1, discoveredGate: true, scrap: 3000,
      weapons: {version: 1, unlocked: [], levels: {star: 2}},
    }};
    if (!app._saveProfile()) throw Error('Could not seed the temporary player');
    document.querySelector('.qa-temporary-saves')?.setAttribute('hidden', '');
  })()`);
  await context.waitFor("document.querySelector('#wasteland-visit:not([hidden])')?.getClientRects().length", 'Wasteland entry');
  await context.evaluate("document.querySelector('#wasteland-visit').click()");
  await context.waitFor("window.__qaApp.isYardHomeActive() && !!document.querySelector('[data-action=yard-armory]')", 'Scrapdome yard');
  await context.evaluate("document.querySelector('[data-action=yard-armory]').click()");
  await context.waitFor(`(() => {
    const panel = document.querySelector('[data-yard-panel=armory]');
    return !!panel?.querySelector('details.kit-shop') &&
      ${JSON.stringify(upgrades)}.every(({id}) => panel.querySelector('[data-weapon-upgrade=' + id + ']:not(:disabled)'));
  })()`, 'the three upgrades and Armor Kits section');

  await context.evaluate("document.querySelector('details.kit-shop > summary').click()");
  for (const {id, level, scrap} of upgrades) {
    const selector = JSON.stringify(`[data-weapon-upgrade="${id}"]`);
    const point = await context.evaluate(`(() => {
      const button = document.querySelector(${selector});
      button.scrollIntoView({block: 'center', behavior: 'instant'});
      const rect = button.getBoundingClientRect();
      const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
      if (!button.contains(document.elementFromPoint(x, y))) throw Error('The upgrade is covered');
      return {x, y, scroll: document.querySelector('.yard-home-content').scrollTop};
    })()`);
    const {x, y, scroll} = point;
    assert.ok(scroll > 0, `${id} must start in a scrolled list`);

    for (const type of ['mousePressed', 'mouseReleased']) {
      await context.command('Input.dispatchMouseEvent', {type, x, y, button: 'left', clickCount: 1});
    }
    const after = await context.evaluate(`(() => {
      const button = document.querySelector(${selector});
      const profile = window.__qaApp.profile.wasteland;
      return {
        panel: document.querySelector('.yard-home-panel').dataset.yardPanel,
        level: profile.weapons.levels[${JSON.stringify(id)}],
        scrap: profile.scrap,
        scroll: document.querySelector('.yard-home-content').scrollTop,
        focused: document.activeElement === (button.disabled ? button.closest('article') : button),
        disabled: button.disabled,
        upgradesOpen: button.closest('details').open,
        kitsOpen: document.querySelector('details.kit-shop').open,
      };
    })()`);
    assert.deepEqual(after, {
      panel: 'armory', level, scrap, scroll, focused: true, disabled: level === 3,
      upgradesOpen: true, kitsOpen: false,
    }, `${id} purchase preserves the list, section states and focused row`);
  }

  const entry = await context.evaluate(`(() => {
    document.querySelector('[data-action=yard-career]').click();
    return {
      panel: document.querySelector('.yard-home-panel').dataset.yardPanel,
      scroll: document.querySelector('.yard-home-content').scrollTop,
      focus: document.activeElement.dataset.action,
    };
  })()`);
  assert.deepEqual(entry, {panel: 'career', scroll: 0, focus: 'yard-career'});
}
