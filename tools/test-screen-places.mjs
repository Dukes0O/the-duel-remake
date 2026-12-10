// BOXES-ASIDE-ALL (Kyle, 7 December 2026): on every play screen an information box stands at an edge by default, so
// the middle of the view shows the game. Only what asks for the player's attention is centred: the aiming and hit
// marks, spoken and story lines, choices, title and result cards, maps and menus the player opens, and the strips along
// the top and bottom edges. This check reads every stylesheet and fails on a centred box it does not know, so a box
// added later goes to the side unless it is named here with its kind. The places are written in docs/ARCHITECTURE.md,
// "Where things stand on the screen". It reads stylesheets only: code places boxes through classes in a stylesheet,
// never by writing left = '50%' itself.
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const KINDS = Object.freeze({
  aim: 'an aiming, hit or damage mark at the centre of the view',
  spoken: 'a spoken, radio or story line',
  choice: 'a choice, a form or talk the player answers',
  card: 'a title, loading or result card',
  opened: 'a map, menu or card the player opens',
  objective: 'the objective banner the player must act on now',
  callout: 'a brief callout of an event in the race or fight',
  top: 'a strip along the top edge',
  bottom: 'a bar along the bottom edge',
  world: 'a mark that stands beside the thing it measures',
  lesson: 'a lesson panel, placed by the lesson rules',
  mirror: 'the rear-view mirror, a view and not a box',
  'not-play': 'not a play screen (loading, the test page)',
});
// The height of the edge bands, as a share of a 720-pixel-high laptop screen: 15% is 108 pixels.
const EDGE_SHARE = .15, SCREEN_HEIGHT = 720;

// file (from inside src, so that this list names no folder of src in full), selector -> kind. Every centred rule in src
// must be here, and everything here must still be centred.
const PLACES = new Map(Object.entries({
  'bowl/bowl-screens.css|.bowl-hud': 'top',
  'bowl/bowl-screens.css|.bowl-hud-mo': 'bottom',
  'bowl/bowl-screens.css|.bowl-health-hit': 'world',
  'combat-hud.css|.combat-fight-subtitle': 'spoken',
  'combat-hud.css|.combat-upgraded-hud.on-foot .combat-foot-reticle': 'aim',
  'combat-hud.css|.combat-slot-bar': 'bottom',
  'combat-hud.css|.combat-marker-pointer': 'world',
  'combat-hud.css|.combat-hit-marker': 'aim',
  'bowl/bowl-screens.css|.bowl-sight-ring': 'aim', // BOWL-MISSILE: the missile's sight
  'bowl/bowl-screens.css|.bowl-sight-ring i': 'aim',
  'bowl/bowl-screens.css|.bowl-sight-text': 'aim',
  'combat-hud.css|.combat-damage-direction': 'aim',
  'combat-hud.css|.convoy-prompt': 'objective',
  'combat-hud.css|.combat-holdout-waves': 'top',
  'deep/deep-ui.css|.deep-choice': 'choice',
  'deep/sirena-ui.css|.sirena-caption': 'spoken',
  'deep/sirena-ui.css|.sirena-title': 'card',
  'deep/sirena-ui.css|.deep-edge-notice': 'top',
  'heli/heli-ui.css|.heli-notices': 'top',
  'heli/heli-ui.css|.heli-radio': 'spoken',
  'heli/pilot-map.css|.pilot-map-logbook': 'opened',
  'hidden-road-ui.css|.hidden-road-subtitle': 'spoken',
  'lab/lab-ui.css|.lab-gforce-strip': 'bottom',
  'lab/lab-walk.css|.lab-walk-prompt': 'bottom',
  'lab/lab-walk.css|.lab-walk-hover': 'top',
  'lessons/drive-lesson-ui.css|.drive-lesson-panel': 'lesson',
  'lessons/drive-lesson-ui.css|.drive-lesson-watch-caption': 'lesson',
  'lessons/drive-lesson-ui.css|.drive-lesson-corner-lights': 'bottom',
  'screen-hud.css|.drift-panel': 'bottom',
  'screen-hud.css|.weapon-hud': 'bottom',
  'ski/ski-ui.css|.ski-keys': 'bottom',
  'ski/ski-ui.css|.ski-card-host': 'card',
  'story/mission-board-read.css|.story-talk[data-scene="mission-board/read"] .story-board-hand:not([hidden])': 'opened',
  'story/talk-view.css|.story-thoughts, .story-options': 'choice',
  'story/talk-view.css|.story-inner-voice': 'spoken',
  'style.css|.rear-view-frame': 'mirror',
  'style.css|.race-clock': 'top',
  'style.css|.style-score': 'bottom',
  'style.css|.race-callout': 'callout',
  'style.css|.renderer-loading': 'not-play',
  'style.css|.test-driver': 'not-play',
  'style.css|#overlay > .controls-help': 'opened',
  'world/world-hud.css|.world-hud-line': 'top',
  'world/world-hud.css|.world-hud-line.is-long-cold': 'top',
  'world/world-hud.css|.world-hud-map': 'opened',
  'world/world-hud.css|.world-hud-name': 'choice',
  'world/world-hud.css|.mission-pocket': 'top',
  'world/world-hud.css|.world-hud-prompt.night-one-handoff': 'objective',
}));

function stylesheets(folder) {
  const found = [];
  for (const entry of readdirSync(folder, {withFileTypes: true})) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) found.push(...stylesheets(path));
    else if (entry.name.endsWith('.css')) found.push(path);
  }
  return found;
}

// Innermost rules only: a rule inside @media is read as its own rule.
function centredRules(text) {
  const rules = [];
  const plain = text.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, selector, body] of plain.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const centred = /(^|;|\s)left\s*:\s*(50%|calc\(\s*50%)/.test(body) &&
      (/translate(X|3d)?\(\s*-50%/.test(body) || /(^|;|\s)translate\s*:\s*-50%/.test(body));
    if (centred) rules.push({selector: selector.trim().replace(/\s+/g, ' '), body});
  }
  return rules;
}

// A strip's distance from its edge in pixels: null when the rule sets none (it keeps its base rule's), and NaN when it
// sets one this check cannot read, which fails, so a strip cannot leave its band behind a calc().
const edgeValue = (body, side) => {
  const declared = body.match(new RegExp(`(?:^|;|\\s)${side}\\s*:\\s*([^;]+)`));
  if (!declared) return null;
  const match = declared[1].trim().match(/^(-?[\d.]+)(px|%)(\s*!important)?$/);
  if (!match) return NaN;
  return match[2] === '%' ? Number(match[1]) / 100 * SCREEN_HEIGHT : Number(match[1]);
};

let checks = 0;
const seen = new Set(), unknown = [];
for (const file of stylesheets(join(ROOT, 'src'))) {
  const name = relative(join(ROOT, 'src'), file).replaceAll('\\', '/');
  for (const rule of centredRules(readFileSync(file, 'utf8'))) {
    const key = `${name}|${rule.selector}`;
    const kind = PLACES.get(key);
    if (!kind) { unknown.push(key); continue; }
    seen.add(key);
    assert.ok(KINDS[kind], `${key}: the kind "${kind}" is not one of the kinds this check knows`);
    const band = EDGE_SHARE * SCREEN_HEIGHT;
    if (kind === 'top') {
      const top = edgeValue(rule.body, 'top');
      assert.ok(top === null || top <= band, `${key} is a top strip but stands ${top} px down, past the top band (${band} px)`);
    }
    if (kind === 'bottom') {
      const bottom = edgeValue(rule.body, 'bottom');
      assert.ok(bottom === null || bottom <= band,
        `${key} is a bottom bar but stands ${bottom} px up, past the bottom band (${band} px)`);
    }
    checks++;
  }
}
assert.deepEqual(unknown, [], 'These boxes are centred on a play screen. Move each to an edge (docs/ARCHITECTURE.md, ' +
  '"Where things stand on the screen"), or, if it asks for the player\'s attention, name it in PLACES with its kind:\n' +
  unknown.join('\n'));
const gone = [...PLACES.keys()].filter(key => !seen.has(key));
assert.deepEqual(gone, [], 'These names in PLACES are no longer centred rules; take them off the list:\n' + gone.join('\n'));
console.log(`PASS test-screen-places: ${checks} centred boxes, each with its kind; every other box stands at an edge.`);
