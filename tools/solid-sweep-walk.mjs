// Sweep walk: real W key, parallel lines across a bounding box, trail sampled every ~70 ms.
// node sweep.mjs <name> <port> <x0> <z0> <x1> <z1> <axis x|z> <spacing> [maxShots]
// Walks along `axis` (the long way is up to you), one line every `spacing` metres across the other axis.
// Records: the trail, every sample inside a tall drawn cell (a pass-through of what is drawn solid), stalls (blocked).
import {writeFileSync, mkdirSync} from 'node:fs';
const S = 'C:/Users/kyleb/AppData/Local/Temp/claude/s/589297366590/scratchpad';
const EVID = 'C:/Users/kyleb/dev/the-duel-remake/.claude/worktrees/play-test/.evidence/hand-drive'; mkdirSync(EVID, {recursive: true});
const [NAME, PORT, X0, Z0, X1, Z1, AXIS, SPACING, MAXSHOTS] = [process.argv[2], process.argv[3], +process.argv[4], +process.argv[5], +process.argv[6], +process.argv[7], process.argv[8], +process.argv[9], +(process.argv[10] ?? 4)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise((d, f) => { ws.onopen = d; ws.onerror = f; });
let id = 0; const waiting = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); const w = waiting.get(m.id); if (w) { waiting.delete(m.id); m.error ? w.f(Error(m.error.message)) : w.d(m.result); } };
const send = (method, params = {}) => new Promise((d, f) => { waiting.set(++id, {d, f}); ws.send(JSON.stringify({id, method, params})); });
const ev = async x => { const r = await send('Runtime.evaluate', {expression: x, awaitPromise: true, returnByValue: true}); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description); return r.result.value; };
const key = type => send('Input.dispatchKeyEvent', {type, code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87, nativeVirtualKeyCode: 87});
const shot = async n => { const {data} = await send('Page.captureScreenshot', {format: 'jpeg', quality: 55}); writeFileSync(`${EVID}/${n}.jpg`, Buffer.from(data, 'base64')); };
const POSE = `(()=>{const s=window.__qaApp.duel.state,f=s.fighter;return [f.x,f.z,f.y,s.paused?1:0]})()`;
// the tall cells in the box (a little bigger than the walk area)
const cells = await ev(`(()=>{const g=window.__qaApp.duel.state.arena.worldJob.solidGrid,k=g.walking??g;
 return k.near(${X0 - 6},${Z0 - 6},${X1 + 6},${Z1 + 6},3).filter(o=>o.kind!=='person'&&(o.height??0)>0.05).map(o=>[o.x,o.z,o.halfX,o.halfZ,o.y??0,(o.maxY??((o.y??0)+o.height)),o.ownerId||o.id||'',o.height,o.heading||0])})()`);
const inside = (x, z, y) => cells.find(c => { if (c[7] <= 0.6) return false; const dx = x - c[0], dz = z - c[1], h = c[8], co = Math.cos(h), si = Math.sin(h);
  const lx = dx * co - dz * si, lz = dx * si + dz * co; return Math.abs(lx) < c[2] - 0.12 && Math.abs(lz) < c[3] - 0.12 && y < c[5] - 0.35; });
if ((await ev(POSE))[3]) await ev('window.__qaApp.togglePause()');
const lines = [], hits = []; let shots = 0;
const alongStart = AXIS === 'x' ? X0 : Z0, alongEnd = AXIS === 'x' ? X1 : Z1, acrossStart = AXIS === 'x' ? Z0 : X0, acrossEnd = AXIS === 'x' ? Z1 : X1;
const MARGIN = +(process.env.MARGIN ?? 4);
for (let across = acrossStart; across <= acrossEnd + 1e-6; across += SPACING) {
  // only the part of the line that meets drawn cells (plus a margin) is walked
  const near = cells.filter(c => Math.abs((AXIS === 'x' ? c[1] : c[0]) - across) < (AXIS === 'x' ? c[3] : c[2]) + 0.75);
  if (!near.length) continue;
  const lo = Math.max(alongStart, Math.min(...near.map(c => (AXIS === 'x' ? c[0] - c[2] : c[1] - c[3])))) , hi = Math.min(alongEnd, Math.max(...near.map(c => (AXIS === 'x' ? c[0] + c[2] : c[1] + c[3]))));
  const walkFrom = lo - MARGIN, walkTo = hi;
  const sx = AXIS === 'x' ? walkFrom : across, sz = AXIS === 'x' ? across : walkFrom;
  const yaw = AXIS === 'x' ? Math.PI / 2 : 0; // facing +x is yaw pi/2 (forward = (sin yaw, cos yaw))
  await ev(`(()=>{const f=window.__qaApp.duel.state.fighter;f.x=${sx};f.z=${sz};f.yaw=${yaw};f.verticalSpeed=0;return import('/src/world/scablands-ground.js').then(m=>{const h=m.scablandsSurfaceHeightAt(${sx},${sz});f.y=h;f.groundY=h;return h})})()`);
  await sleep(350);
  const trail = []; let stall = 0, last = null, blocked = false, firstHit = null, hitCount = 0;
  await key('rawKeyDown');
  const t0 = Date.now();
  while (Date.now() - t0 < 14000) {
    await sleep(60);
    const [x, z, y] = await ev(POSE); trail.push([+x.toFixed(2), +z.toFixed(2), +y.toFixed(2)]);
    const along = AXIS === 'x' ? x : z;
    const c = inside(x, z, y);
    if (c) { hitCount++; if (!firstHit) { firstHit = [x, z, y, c[6]]; if (shots < MAXSHOTS) { shots++; await shot(`${NAME}-hit-${shots}`); } } }
    if (along > walkTo + MARGIN) break;
    if (last && Math.hypot(x - last[0], z - last[1]) < 0.04) { if (Date.now() - t0 > 1200 && ++stall >= 8) { blocked = true; break; } } else stall = 0;
    last = [x, z];
  }
  await key('keyUp'); await sleep(120);
  lines.push({across: +across.toFixed(2), blocked, hitCount, firstHit, end: trail[trail.length - 1], n: trail.length, trail});
  if (firstHit) hits.push({across: +across.toFixed(2), firstHit, hitCount});
}
await ev('(()=>{const a=window.__qaApp;if(!a.duel.state.paused)a.togglePause()})()');
writeFileSync(`${S}/sweep-${NAME}.json`, JSON.stringify({name: NAME, box: [X0, Z0, X1, Z1], axis: AXIS, spacing: SPACING, cells, lines}));
console.log(NAME, 'lines', lines.length, 'blocked', lines.filter(l => l.blocked).length, 'lines with a step inside a tall cell', hits.length);
for (const h of hits.slice(0, 12)) console.log('  across', h.across, 'first at', h.firstHit.map(v => typeof v === 'number' ? +v.toFixed(1) : v).join(' '), 'steps inside', h.hitCount);
ws.close();
