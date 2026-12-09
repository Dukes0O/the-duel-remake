// RADIO-HOLDOUT-HOME: the screen for a Home Ground raid in waves. A row of pennants at the top, one for each wave, falls
// as each wave is broken; from wave 2 the heart's bar (the coop and the shed) stands with the car's armour and the
// fighter's health. Nothing shows for a raid of one wave, so the raid as built keeps its screen.
import {raidWavesStatus} from './home-raid-rule.js';

export function holdoutHudPresentation(state) {
  const status = raidWavesStatus(state?.arena?.worldJob?.open?.parts?.home?.raid);
  if (!status || status.outcome) return null;
  const label = status.breath && status.nextHornIn !== null ? `WAVE ${status.wave + 1} IN ${Math.ceil(status.nextHornIn)} S` :
    `WAVE ${Math.min(status.wave, status.waves)} OF ${status.waves}`;
  return {label, pennants: status.broken.map((broken, index) => ({broken, current: index + 1 === status.wave && !broken})),
    heart: status.heart === null ? null : {value: Math.round(status.heart), share: status.bar > 0 ? status.heart / status.bar : 0}};
}

export function createHoldoutHud(host, health) {
  const banner = document.createElement('div');
  banner.className = 'combat-holdout-waves';
  banner.hidden = true;
  banner.setAttribute('role', 'status');
  banner.innerHTML = '<div class="combat-holdout-pennants" aria-hidden="true"></div><b></b>';
  host.append(banner);
  const heart = document.createElement('div');
  heart.className = 'combat-holdout-heart';
  heart.hidden = true;
  heart.innerHTML = '<span><b>COOP AND SHED</b><strong></strong></span><div class="combat-armor-track"><i></i></div>';
  health.append(heart);
  const row = banner.querySelector('.combat-holdout-pennants'), label = banner.querySelector('b');
  const value = heart.querySelector('strong'), fill = heart.querySelector('i');
  let drawn = '';
  return {
    update(state, visible = true) {
      const view = visible ? holdoutHudPresentation(state) : null;
      banner.hidden = !view;
      heart.hidden = !view?.heart;
      if (!view) return;
      const key = view.pennants.map(p => (p.broken ? 'b' : '') + (p.current ? 'c' : '')).join('/');
      if (key !== drawn) {
        drawn = key;
        row.replaceChildren(...view.pennants.map(p => {
          const flag = document.createElement('i');
          flag.classList.toggle('is-broken', p.broken);
          flag.classList.toggle('is-current', p.current);
          return flag;
        }));
      }
      if (label.textContent !== view.label) label.textContent = view.label;
      if (view.heart) {
        const text = String(view.heart.value);
        if (value.textContent !== text) value.textContent = text;
        fill.style.transform = `scaleX(${Math.max(0, Math.min(1, view.heart.share))})`;
        heart.classList.toggle('is-critical', view.heart.share < .25);
      }
    },
    dispose() { banner.remove(); heart.remove(); },
  };
}
