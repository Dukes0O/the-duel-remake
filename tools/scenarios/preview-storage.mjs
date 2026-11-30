async function snapshot(context){
  return context.evaluate(`(async()=>{
    const players=JSON.parse(localStorage.getItem('the-duel-players-v2'));
    const profile=players.players.find(player=>player.id===players.activePlayerId).profile;
    return {
      before:await window.__previewNativeDatabasesBefore,
      after:(await indexedDB.databases()).map(database=>database.name).sort(),
      opens:JSON.parse(sessionStorage.getItem('preview-native-idb-opens')||'[]'),
      badge:document.querySelector('[data-preview-badge]')?.textContent?.trim(),
      gate:profile.wasteland.discoveredGate,
      salHold:profile.wasteland.territories.sal.hold,
      titan:profile.unlockedCars.includes('titan_monster'),
    };
  })()`);
}

function assertSnapshot(result,label){
  if(JSON.stringify(result.before)!==JSON.stringify(result.after))
    throw Error(`${label}: native IndexedDB inventory changed: ${JSON.stringify(result)}`);
  if(result.opens.length)throw Error(`${label}: native IndexedDB was opened: ${result.opens.join(', ')}`);
  if(!/^PREVIEW( |$)/.test(result.badge||'')||!result.gate||result.salHold!==100||!result.titan)
    throw Error(`${label}: seeded preview player or badge was missing: ${JSON.stringify(result)}`);
}

export async function run(context){
  await context.command('Page.addScriptToEvaluateOnNewDocument',{source:`(() => {
    window.__previewNativeDatabasesBefore=indexedDB.databases().then(rows=>rows.map(row=>row.name).sort());
    const nativeOpen=IDBFactory.prototype.open;
    IDBFactory.prototype.open=function(...args){
      const key='preview-native-idb-opens';
      const calls=JSON.parse(sessionStorage.getItem(key)||'[]');
      calls.push(String(args[0]));sessionStorage.setItem(key,JSON.stringify(calls));
      return nativeOpen.apply(this,args);
    };
  })();`});
  await context.navigate('/tools/preview.html');
  await context.waitFor("document.querySelector('#stage.in-menu')&&document.querySelector('[data-preview-badge]')",'preview menu');
  assertSnapshot(await snapshot(context),'first startup');

  await context.command('Page.reload',{ignoreCache:true});
  await context.waitFor("document.querySelector('#stage.in-menu')&&document.querySelector('[data-preview-badge]')",'preview reload');
  assertSnapshot(await snapshot(context),'same-tab reload');

  // Use the launcher's actual feature list, including its generated course flags.
  const {readFile} = await import('node:fs/promises');
  const {previewCircuitFlags} = await import('../preview-flags.mjs');
  const launcher = await readFile(new URL('../../start-preview.bat', import.meta.url), 'utf8');
  const flags = launcher.match(/set "PREVIEW_FLAGS=([^"\r\n]*)"/)[1] + ',' + previewCircuitFlags().join(',');
  await context.navigate('/tools/preview.html?flags=' + flags);
  await context.waitFor("!!document.querySelector('[data-preview-story]')", 'Preview story start');
  await context.screenshot('preview-start');
  await context.evaluate(`(() => {
    const button = document.querySelector('[data-preview-story]');
    if (!button.checkVisibility()) throw Error('Story start is hidden on the Preview start');
    window.__previewStoryBefore = {id: window.__qaApp.player.id, profile: JSON.stringify(window.__qaApp.profile)};
    button.click();
  })()`);
  // With the mission-board switch on (the Preview's flags), the Story Wall opens on the board in Tin Town (MISSION-BOARD-RULES).
  await context.waitFor(`(() => { const wall = document.querySelector('[data-yard-panel="cards"]');
    return !!wall && (wall.textContent.includes('Five Cold Nights') || !!wall.querySelector('[data-mission-board]')); })()`,
  'Five Cold Nights Story Wall or the board in Tin Town');
  await context.evaluate(`(() => {
    const app = window.__qaApp, before = window.__previewStoryBefore;
    if (app.player.id === before.id || !app.profile.wasteland.discoveredGate)
      throw Error('Story start must create a new player with the gate found');
    const old = app.players.players.find(player => player.id === before.id);
    if (JSON.stringify(old.profile) !== before.profile) throw Error('Story start changed the previous player');
    if (document.querySelector('[data-preview-story]').checkVisibility()) throw Error('Story start is visible outside the menu');
  })()`);
  assertSnapshot(await snapshot(context),'story player');
  await context.screenshot('preview-story-wall');
}
