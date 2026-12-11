// The link between a game's page and the cabinet (docs/ARCADE.md, "The contract between cabinet and game").
//
// The cabinet opens the page at index.html?initials=GRA&high=4000&seed=123&muted=0. readAddress reads that, and gives
// a page opened alone in a tab the initials AAA, a high score of 0, the seed 1 and its sound on.
//
// The game tells the cabinet `ready` once, its score as it changes, and `over` once with the final score; the cabinet
// tells the game `pause`, `resume` and `muted`, and a game that keeps progress hears `progress` and sends `keep`.
// Messages go only between this page and the page that opened it, on this server. Opened alone, the page is its own parent: what it sends comes back to itself, which a check can read.
export const MOST_SCORE = 999999;
export const MOST_SEED = 4294967295;

const whole = (text, most) => {
  if (typeof text !== 'string' || !/^\d{1,10}$/.test(text)) return null;
  const value = Number(text);
  return value <= most ? value : null;
};

export function readAddress(search = '') {
  const params = new URLSearchParams(search);
  const initials = params.get('initials') ?? '';
  return {
    initials: /^[A-Z]{1,3}$/.test(initials) ? initials : 'AAA',
    high: whole(params.get('high'), MOST_SCORE) ?? 0,
    seed: whole(params.get('seed'), MOST_SEED) ?? 1,
    muted: params.get('muted') === '1',
  };
}

export const cleanScore = score => Math.max(0, Math.min(MOST_SCORE, Math.floor(Number(score) || 0)));

export function createCabinetLink(win) {
  const parent = win.parent ?? win;
  const origin = win.location.origin;
  const heard = {pause: [], resume: [], muted: [], continued: [], progress: []};
  let started = false, ended = false, last = null;
  const send = message => { try { parent.postMessage(message, origin); } catch {} };
  function listen(event) {
    if (event.origin !== origin || event.source !== parent) return;
    const data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.arcade === 'pause' || data.arcade === 'resume') for (const fn of heard[data.arcade]) fn();
    if (data.arcade === 'muted') for (const fn of heard.muted) fn(data.muted === true);
    if (data.arcade === 'continued') for (const fn of heard.continued) fn(data.player === 1 ? 1 : 0, data.ok === true);
    if (data.arcade === 'progress') for (const fn of heard.progress) fn(data.progress && typeof data.progress === 'object' ? data.progress : null);
  }
  win.addEventListener('message', listen);
  return {
    // Whether a cabinet opened this page; alone in a tab, the page is its own parent.
    inCabinet: parent !== win,
    get ended() { return ended; },
    ready() {
      if (started) return;
      started = true;
      send({arcade: 'ready'});
    },
    // A two-player game gives the second player's score too; it is left out when only one plays.
    score(score, second) {
      const value = cleanScore(score), other = second == null ? null : cleanScore(second);
      const key = other == null ? value : `${value}/${other}`;
      if (ended || key === last) return;
      last = key;
      send(other == null ? {arcade: 'score', score: value} : {arcade: 'score', score: value, second: other});
    },
    over(score, second) {
      if (ended) return;
      ended = true;
      send(second == null ? {arcade: 'over', score: cleanScore(score)} : {arcade: 'over', score: cleanScore(score), second: cleanScore(second)});
    },
    // A monster that is out asks for another go: the cabinet takes the scrap and answers with `continued`.
    askContinue(player) { send({arcade: 'continue', player: player === 1 ? 1 : 0}); },
    // A game that keeps progress between goes hands the cabinet its record to keep (docs/ARCADE.md, "Keeping
    // progress"); the cabinet sends the kept record back as `progress` after `ready`.
    keep(progress) { if (!ended) send({arcade: 'keep', progress}); },
    on(name, fn) { heard[name]?.push(fn); },
    // Alone in a tab, a page may play another go after `over`; in the cabinet it never does.
    again() {
      if (parent !== win) return false;
      ended = false;
      last = null;
      return true;
    },
    dispose() { win.removeEventListener('message', listen); },
  };
}
