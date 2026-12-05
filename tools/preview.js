// Install the isolated store before importing production startup. The preview
// never keeps a handle to the browser's physical localStorage.
import {createMemoryBackupStore,installIsolatedStorage} from './qa-storage.js';
import {seedPreviewProfile} from './preview-player.js';
import {
  PLAYERS_KEY,
  createPlayerRegistry,
  createProfile,
  savePlayers,
} from '../src/progression.js';

installIsolatedStorage();
globalThis.__duelQaBackupStore=createMemoryBackupStore(window);

// Seed a fresh preview tab once. Reloads keep that tab's temporary playtest
// progress, while closing it discards the isolated store.
if (!localStorage.getItem(PLAYERS_KEY)) {
  const previewPlayers = createPlayerRegistry(seedPreviewProfile(createProfile()));
  if (!savePlayers(previewPlayers, localStorage)) {
    throw new Error('Could not create the temporary preview player.');
  }
}

const {app, refreshRaceSetup} = await import('../src/main.js');
// Only the isolated QA build exposes the production App for repeatable checks.
if (typeof __DUEL_QA__ !== 'undefined' && __DUEL_QA__ === true) {
  window.__qaApp = app;
  window.__qaMountTalkView = async host => {
    const [{mountTalkView}, {promptControlOptions}] = await Promise.all([
      import('../src/story/talk-view.js'), import('../src/controls-help.js'),
    ]);
    return mountTalkView(host, () => {}, () =>
      app.duel.featureFlags?.enabled?.('controls-setup') ? promptControlOptions(app) : {});
  };
}

// This entry is built only for Preview. Keep its shortcut out of game source.
const start = document.createElement('section');
start.setAttribute('data-preview-start', '');
start.setAttribute('aria-label', 'Temporary Preview players');
start.innerHTML = `<div><button type="button" data-action="new-player">New temporary player</button>
  <button type="button" data-preview-story aria-describedby="preview-story-note">Start at the story</button></div>
  <p id="preview-story-note">Skips finding the hidden gate. For trying the story.</p>
  <p data-preview-start-message role="status"></p>`;
document.querySelector('#menu-screen .menu-intro').append(start);
start.querySelector('[data-preview-story]').addEventListener('click', () => {
  if (app.duel.state.status !== 'menu') return;
  let number = 1;
  while (app.players.players.some(player => player.name.toLowerCase() === `story tester ${number}`)) number++;
  const result = app.addPlayer(`Story tester ${number}`);
  const message = start.querySelector('[data-preview-start-message]');
  if (!result.ok) { message.textContent = result.reason; return; }
  app.profile = seedPreviewProfile(app.profile);
  app._saveProfile();
  if (!app.profileSaved) { message.textContent = 'Could not save the temporary story player.'; return; }
  refreshRaceSetup();
  if (!app.visitWasteland({arrived: true})) {
    message.textContent = 'Could not open the Story Wall.';
    return;
  }
  // The router normally draws on the next frame; draw the Yard before its click.
  app.onFrame(app.duel.state);
  document.querySelector('[data-action="yard-cards"]').click();
  document.querySelector('[data-yard-panel="cards"] h3')?.scrollIntoView({block: 'nearest'});
});

// Show when this Preview was built, so it is clear which version is playing.
fetch('/preview-build.json', {cache: 'no-store'})
  .then(response => response.ok ? response.json() : null)
  .then(stamp => {
    const badge = document.querySelector('[data-preview-badge]');
    if (!badge || !stamp?.builtAt) return;
    const built = new Date(stamp.builtAt).toLocaleString([], {
      weekday: 'short', hour: 'numeric', minute: '2-digit'});
    badge.textContent = `PREVIEW · BUILT ${built.toUpperCase()}`;
  })
  .catch(() => {});
