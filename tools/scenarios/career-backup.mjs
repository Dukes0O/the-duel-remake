// The menu QA entry installs memory-only localStorage before production UI loads.
// Chrome itself uses a disposable profile, so IndexedDB never sees a live career.
export async function run(context) {
  await context.navigate('/tools/menu-check.html?flags=career-backup&memory-backups=1');
  await context.waitFor("document.querySelector('#stage.in-menu') && !!Object.getOwnPropertyDescriptor(window, 'localStorage')?.value", 'isolated career menu');
  await context.waitFor("[...document.querySelectorAll('details summary')].some(node=>node.textContent.includes('TEMPORARY SAVES'))", 'temporary QA controls');
  await context.evaluate("for(const panel of document.querySelectorAll('details'))if(panel.querySelector('summary')?.textContent.includes('TEMPORARY SAVES')||panel.querySelector('summary')?.textContent.startsWith('Performance samples'))panel.style.display='none'");
  await context.evaluate('document.querySelector("[data-action=new-player]").click()');
  await context.waitFor('document.querySelector("[data-action=career-export]") && document.querySelector("[data-action=career-import]")', 'career backup controls');
  await context.screenshot('career-backup-panel');
  await context.evaluate('document.querySelector("[data-action=career-export]").click()');
  await context.waitFor("document.querySelector('.player-panel')?.textContent.includes('Career file downloaded')", 'export result');
  await context.evaluate(`(() => {
    const input=document.querySelector('#career-import-file'),transfer=new DataTransfer();
    transfer.items.add(new File(['broken json'],'broken.json',{type:'application/json'}));
    input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));
  })()`);
  await context.waitFor("document.querySelector('.player-panel')?.textContent.includes('Import failed: This is not a valid JSON career file')", 'invalid import rejection');
  await context.screenshot('career-import-rejected');
  await context.reloadAfterAction(`(() => {
    sessionStorage.setItem('career-before-import',localStorage.getItem('the-duel-players-v2'));
    sessionStorage.setItem('career-memory-id',JSON.parse(window.name.slice('__duel_qa_tab_v2:'.length)).id);
    const entries={};
    for(let index=0;index<localStorage.length;index++){
      const key=localStorage.key(index);
      if(key.startsWith('the-duel-')||key.startsWith('duel_'))entries[key]=localStorage.getItem(key);
    }
    const players=JSON.parse(entries['the-duel-players-v2']);
    players.players[0].name='Imported QA';
    entries['the-duel-players-v2']=JSON.stringify(players);
    const archive=JSON.stringify({format:'the-duel-career',version:1,exportedAt:new Date().toISOString(),entries});
    window.confirm=()=>true;
    window.addEventListener('beforeunload',()=>sessionStorage.setItem('career-imported-before-reload',localStorage.getItem('the-duel-players-v2')),{once:true});
    const input=document.querySelector('#career-import-file'),transfer=new DataTransfer();
    transfer.items.add(new File([archive],'valid-career.json',{type:'application/json'}));
    input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));
  })()`);
  await context.waitFor("sessionStorage.getItem('career-imported-before-reload')", 'successful import before reload');
  await context.waitFor("window.__qaApp && document.querySelector('#stage.in-menu') && window.__duelQaBackupStore", 'imported memory career after real reload');
  const result=await context.evaluate(`(async()=>{
    const saved=JSON.parse(window.name.slice('__duel_qa_tab_v2:'.length)),store=window.__duelQaBackupStore;
    const candidates=saved.backups.filter(([id,row])=>row.reason==='before-import'&&row.entries?.['the-duel-players-v2']);
    let backups=0;
    for(const [id,row] of candidates){
      const actual=await store.load(id);
      if(actual?.id!==id||JSON.stringify(actual)!==JSON.stringify(row)||actual.reason!=='before-import'||
        actual.entries['the-duel-players-v2']!==sessionStorage.getItem('career-before-import'))
        throw Error('The actual pre-import memory recovery contents are missing');
      backups++;
    }
    return{imported:JSON.parse(localStorage.getItem('the-duel-players-v2')).players[0].name,
      observed:JSON.parse(sessionStorage.getItem('career-imported-before-reload')).players[0].name,
      backups,sameTab:saved.id===sessionStorage.getItem('career-memory-id'),databases:await indexedDB.databases()};
  })()`);
  if(result.imported!=='Imported QA'||result.observed!=='Imported QA'||result.backups<1||!result.sameTab||result.databases.length)
    throw Error('Valid import, actual memory recovery or isolated reload was missing.');
  // CAREER-IMPORT-MENDS: the Players menu offers the "before import" career, asks, and puts it back.
  await context.evaluate('document.querySelector("[data-action=new-player]").click()');
  await context.waitFor('document.querySelector("[data-action=career-restore]")', 'the way back to the career before the import');
  const offer=await context.evaluate('document.querySelector(".player-panel").textContent');
  if(!/Before the last import this browser saved your career on /.test(offer))throw Error('The restore offer does not say when the backup was saved.');
  await context.screenshot('career-restore-offer');
  // Declining changes nothing.
  await context.evaluate('window.__asked=null;window.confirm=text=>{window.__asked=text;return false;};document.querySelector("[data-action=career-restore]").click()');
  await context.waitFor('window.__asked', 'the restore question');
  const asked=await context.evaluate('window.__asked');
  if(!/Put back the career saved on .* just before the last import\? The career you have now is saved first/.test(asked))throw Error('The restore question is not plain: '+asked);
  if(JSON.parse(await context.evaluate("localStorage.getItem('the-duel-players-v2')")).players[0].name!=='Imported QA')throw Error('Declining the restore changed the career.');
  await context.reloadAfterAction(`(() => {
    window.confirm=()=>true;
    window.addEventListener('beforeunload',()=>sessionStorage.setItem('career-restored-before-reload','yes'),{once:true});
    document.querySelector('[data-action=career-restore]').click();
  })()`);
  await context.waitFor("sessionStorage.getItem('career-restored-before-reload') && window.__qaApp && document.querySelector('#stage.in-menu')", 'restored career after real reload');
  const restored=await context.evaluate("localStorage.getItem('the-duel-players-v2')");
  if(restored!==await context.evaluate("sessionStorage.getItem('career-before-import')"))throw Error('The career before the import did not come back as it was.');
}
