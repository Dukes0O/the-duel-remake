// The page steps the look scenes share to get from the memory-only menu into the Wasteland yard, and to start a world job there.
// All profile changes stay inside the harness's memory-only tab. The job a scene starts is handed in as plain data (the same
// definition the scene imports), so the page needs nothing from the source tree.
export const pageFunctions = {
  ready: () => window.__qaApp?.duel.state.status === 'menu' && !!window.__render,
  prepare: () => {
    if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only storage is missing.');
    const app = window.__qaApp;
    const quality = document.querySelector('#graphics-quality');
    if (!quality) throw Error('The graphics setting is missing.');
    quality.value = 'performance';
    quality.dispatchEvent(new Event('change', {bubbles: true}));
    app.profile = {...app.profile,
      wasteland: {...app.profile.wasteland, version: 1, discoveredGate: true},
      story: {version: 1, ...app.profile.story}};
    app._saveProfile();
    // A job starts only from the yard, so the player goes there first.
    document.querySelector('#wasteland-visit').click();
  },
  yard: () => window.__qaApp?.isYardHomeActive?.() === true,
  start: job => { if (!window.__qaApp._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job})) throw Error(`${job.name} did not start.`); },
  loaded: id => {
    let land;
    window.__render.scene.traverse(node => { if (node.name === 'The Scablands') land = node; });
    return window.__qaApp.duel.state.arena?.worldJob?.definition.id === id &&
      land?.userData.assetStatus === 'ready' &&
      // The job's actors exist only once its own countdown has run out.
      window.__qaApp.duel.state.status === 'racing';
  },
};

// Each expression has its own function scope and is parsed before transmission.
export function pageSource(name, ...args) {
  const source = `(${pageFunctions[name].toString()})(...${JSON.stringify(args)})`;
  new Function(`return ${source}`);
  return source;
}
