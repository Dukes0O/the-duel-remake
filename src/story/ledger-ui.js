import {NIGHT_1_MARKS} from './scenes/night-1.js';
import {STORY_PEOPLE} from './people.js';

// The view receives the part of the ledger someone at the hearth can know.
export function playLedgerPageTurn(audio) {
  if (audio?.context?.state === 'running' && !audio.muted) audio._playCue('story.ledger.open');
}

// STORY-NIGHT-2-FLOW: the one-line "Remembered" notice when a night ends.
export function playJournalNote(audio) {
  if (audio?.context?.state === 'running' && !audio.muted) audio._playCue('story.journal.note');
}

export function playLedgerChoice(audio) {
  if (audio?.context?.state === 'running' && !audio.muted) audio._playCue('story.ledger.choose');
}

export function bindLedgerReplayKeys(window, currentPage, signal) {
  const activation = new Set(['Enter', 'NumpadEnter', 'Space', 'Escape']);
  const pressedOn = new Map();
  const capture = {capture: true, signal};
  window.addEventListener('keydown', event => {
    if (!activation.has(event.code)) return;
    const page = currentPage();
    const held = pressedOn.has(event.code);
    if (page && (held || event.repeat)) event.preventDefault();
    // A repeat seen after window focus returns still needs a release.
    if (!held) pressedOn.set(event.code, event.repeat ? null : page);
  }, capture);
  window.addEventListener('keyup', event => {
    if (!activation.has(event.code)) return;
    const page = currentPage();
    // Space activates a button on keyup. Its press must belong to this page.
    if (page && pressedOn.get(event.code) !== page) event.preventDefault();
    pressedOn.delete(event.code);
  }, capture);
  window.addEventListener('blur', () => pressedOn.clear(), {signal});
}

export function handleLedgerMenuAction(action, focused) {
  if (!focused?.matches('.story-replay-comparison, .story-journal .yard-home-content') ||
      !['menu-up', 'menu-down'].includes(action)) return false;
  focused.scrollTop += action === 'menu-up' ? -50 : 50;
  return true;
}

const DAY_3_MARK_LINES = Object.freeze({
  'paid-ash-toll': 'You paid the ash toll.',
  'fought-the-bridge': 'You fought your way across the Girder Bridge.',
  'ships-watch': "The Deck Folk are keeping the ships' watch.",
  'ships-watch-day': 'The Deck Folk kept watch for Bess in daylight.',
  'day-3-player-car-wrecked': "Your car was wrecked and can't answer the night's alarm.",
  'borer-apprentice': 'The apprentice watched you make the first cut under the mesa.',
  'tunnel-open': 'The road under the mesa is open.',
  'ash-men-know-tunnel': 'The Ash Men know the tunnel under the mesa.',
});

// DAY-3-SCREENS: the fight is remembered as a crossing only when one was made. A wrecked car (its mark) or Bess towed in
// at dawn (the day's outcome, when the page is made at the day's end) never crossed, so the line says the fight was
// chosen. The marks in the ledger stay as they are.
export const DAY_3_FOUGHT_NOT_CROSSED = 'You refused the toll and fought at the Girder Bridge.';
export const day3CrossedBridge = (ledger, outcome = null) => !!ledger?.marks.includes('fought-the-bridge') &&
  !ledger.marks.includes('day-3-player-car-wrecked') && !outcome?.wrecked && !outcome?.stopped;

export function day3LedgerMemories(ledger, outcome = null) {
  return Object.entries(DAY_3_MARK_LINES).filter(([id]) => ledger?.marks.includes(id))
    .map(([id, line]) => id === 'fought-the-bridge' && !day3CrossedBridge(ledger, outcome) ? DAY_3_FOUGHT_NOT_CROSSED : line);
}

export const LEDGER_MARK_LINES = Object.freeze({
  ...DAY_3_MARK_LINES,
  // Comparing two tellings reads the mark alone, which is true of every fought bridge, crossed or not.
  'fought-the-bridge': DAY_3_FOUGHT_NOT_CROSSED,
  ...NIGHT_1_MARKS,
  'know-south-ford': 'The Walkers told you about the South Ford.',
  'dace-knows-the-count': 'You told Dace how many embers the town has left.',
  'gave-rell-an-ember': 'You gave Rell an ember and asked nothing.',
  'walkers-inside': 'You invited the Walkers to the hearth.',
  'dace-runner': 'Dace will carry a burning brand for you when you need it.',
  'dace-secret': 'You and Dace have a secret.',
  'dace-sent-away': 'You sent Dace away.',
  'told-walkers-of-mall': 'You told the Walkers about the Dead Mall.',
  'dace-kept-watch': 'Dace kept a watch nobody asked for.',
  'unseen-night-2-scout': 'An Ash scout got into town without anyone seeing him.',
  'night-2-lamps-counted': "An Ash scout counted Tin Town's lamps.",
  'walkers-refused-clinker': "The Walkers turned down Clinker's offer.",
  'walkers-with-clinker': 'The Walkers went with Clinker to Old Smoke.',
  'ash-men-know-footpaths': "The Ash Men know the Walkers' footpaths.",
  'ash-men-know-south-ford': 'The Ash Men know the South Ford.',
  'changed-mind-in-night': 'You changed your mind in the night.',
  'wash-camp-taken': "The Ash Men took the Walkers' camp at the Wash.",
});
const marks = LEDGER_MARK_LINES;

function tellingLine({slot, key}, value, other) {
  switch (slot) {
    case 'stocks': return value + (key === 'gas' ? ' gas in store.' : value === 1 ? ' ember in store.' : ' embers in store.');
    case 'roadWord': return 'Word on the road: ' + value + ' of 5.';
    case 'feud': return 'The Ash Men: ' + value + '.';
    case 'words': return STORY_PEOPLE[key] + ': ' + (value ?? 'Strangers') + '.';
    case 'encounters': return STORY_PEOPLE[key] + (value ? ': ' + value : ' is absent from this telling.');
    case 'extraHeatFrom': return value === null ? 'The usual hearth burn.' : 'The hearth needs an extra ember every other night.';
    case 'obligations': return value?.text ?? 'No ' + (other?.type ?? 'obligation') + '.';
    case 'made': return key.replaceAll('-', ' ') + (value ? ' was made.' : ' was left unmade.');
    case 'marks': return value ? marks[key] ?? key.replaceAll('-', ' ') : '—';
    default: return '';
  }
}

export function ledgerReplayMarkup({differences, confirming, issue, discoveryPending}, escapeHTML) {
  const button = (action, label) => '<button type="button" data-action="night-2-replay-' + action + '">' + label + '</button>';
  const warning = confirming ? '<p id="ledger-replay-warning" class="story-replay-warning">The first telling will be forgotten.</p>' : '';
  const status = issue ? '<p role="status">' + escapeHTML(issue) + '</p>' : '';
  const rows = differences.map(fact => '<tr><td>' + escapeHTML(tellingLine(fact, fact.kept, fact.played)) +
    '</td><td>' + escapeHTML(tellingLine(fact, fact.played, fact.kept)) + '</td></tr>').join('');
  const content = '<table><thead><tr><th scope="col">As it stands</th><th scope="col">This time</th></tr></thead>' +
    '<tbody>' + (rows || '<tr><td colspan="2">The two tellings leave the same marks.</td></tr>') + '</tbody></table>';
  const controls = discoveryPending ? button('discover', 'Retry save') : confirming ? button('cancel', 'Go back') + button('replace', 'Keep this time')
    : button('keep', 'Keep how it stands') + button('review', 'Keep this time');
  return '<section class="yard-home-panel story-replay story-tin-ledger" role="dialog" aria-modal="true" aria-labelledby="ledger-title"' +
    (confirming ? ' aria-describedby="ledger-replay-warning"' : '') + '>' +
    '<h3 id="ledger-title">What people remember</h3>' +
    '<div class="story-replay-comparison yard-home-intro" role="region" aria-label="Compare tellings" tabindex="0">' +
    content + '</div>' + warning + status + '<footer>' + controls + '</footer></section>';
}

// STORY-NIGHT-2-FLOW: the end of a night in the world. One line of what people remember at the top of the screen and a
// Continue at the foot; the dawn over the hearth stays in view between them.
export function night2DawnMarkup({remembered, issue = '', page, retry = false, night}, escapeHTML) {
  // DAY-3-SCREENS: every dawn that shows the page has its paper panel, as Night 1's always had.
  // NIGHT-5-ENDING-PAGES: on the Long Cold's page the ending's name is the panel's title, in the large type, and "What people
  // remember" is the small label over the count; the other nights keep the name as a note.
  const titled = !!(page && night === 5 && remembered);
  return '<section class="story-dawn' + (page ? ' story-dawn-page' : '') + (page?.night === 1 ? ' night-one-dawn' : '') + (page && night === 5 ? ' night-five-dawn' : '') +
    '" aria-label="Dawn">' +
    (page ? ledgerPageMarkup(page, escapeHTML, titled ? {title: remembered} : {}) : '') +
    (remembered && !titled ? '<p class="story-dawn-note" role="status">' + escapeHTML(remembered) + '</p>' : '') +
    (issue ? '<p class="story-dawn-issue" role="status">' + escapeHTML(issue) + '</p>' : '') +
    '<footer><button type="button" data-action="night-2-continue">' + (retry ? 'Retry save' : 'Continue') + '</button></footer></section>';
}

// The journal from the pause menu: the same page the Story Wall shows, with the way back to the pause card.
export function night2JournalMarkup(page, escapeHTML) {
  return '<section class="yard-home-panel story-journal" role="dialog" aria-modal="true" aria-labelledby="ledger-title">' +
    '<div class="yard-home-content">' + ledgerPageMarkup(page, escapeHTML) + '</div>' +
    '<footer><button type="button" data-action="story-journal-close">Back</button></footer></section>';
}

export function ledgerPageMarkup(page, escapeHTML, {title: named} = {}) {
  const title = named
    ? '<h3 id="ledger-title">' + escapeHTML(named) + '</h3><p class="ledger-label">What people remember</p>'
    : '<h3 id="ledger-title">What people remember</h3>';
  const section = (subtitle, items, tonight = false) => items.length
    ? '<section' + (tonight ? ' class="ledger-tonight"' : '') + '><h4>' + subtitle + '</h4><ul>' + items.map(item => '<li>' + item + '</li>').join('') + '</ul></section>'
    : '';
  let content = '<p>Your story has not started yet.</p>';
  if (page) {
    const supplies = (page.tonight?.supplies ? '<p class="ledger-tonight">' : '<p>') +
      'You have ' + page.embers + (page.embers === 1 ? ' ember' : ' embers') +
      (page.gas == null ? '' : ' and ' + page.gas + ' gas') + ' in store. ' +
      (page.nights === 0 ? 'There are no nights of fire left in store.' :
        'That is enough for ' + page.nights + (page.nights === 1 ? ' night.' : ' nights.')) + '</p>';
    const people = page.people.map(({name, last}) => '<strong>' + escapeHTML(name) + '</strong>: ' + escapeHTML(last));
    const news = page.consequences.map(({text, because}) => escapeHTML(text) + ' ' + escapeHTML(because));
    content = supplies + (page.saltScrap ? '<p class="ledger-tonight">Rell’s salt blocks are worth 10 scrap.</p>' : '') +
      section('Promises and debts', page.obligations.map(escapeHTML), page.tonight?.obligations) +
      section('People you met', people, page.tonight?.people.length > 0) + section('What came of it', news) +
      section('Ratchet', (page.townWords ?? []).map(({name, word}) => escapeHTML(name) + ': ' + escapeHTML(word) + '.')) +
      section('Tonight', (page.memories ?? []).map(escapeHTML), true) +
      (page.toldBeforeChange ?? []).map(night => '<p>Night ' + escapeHTML(night) + ' was told before this changed.</p>').join('');
  }
  return '<article class="yard-home-intro story-ledger" aria-labelledby="ledger-title">' + title + content + '</article>';
}
