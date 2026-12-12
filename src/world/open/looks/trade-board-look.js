import * as THREE from 'three';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {controlKey} from '../../../control-text.js';

// One set of drawn shapes for the boards and the map. No font-dependent emoji.
export function drawTradeGood(ctx, good, x, y, size = 16) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 16, size / 16);
  ctx.lineWidth = 2; ctx.strokeStyle = ctx.fillStyle = '#e6d6ad';
  ctx.beginPath();
  if (good === 'eggs') { ctx.ellipse(0, 0, 6, 9, -.2, 0, Math.PI * 2); ctx.fill(); }
  if (good === 'water') { ctx.moveTo(0, -10); ctx.bezierCurveTo(-15, 8, -4, 12, 0, 10); ctx.bezierCurveTo(13, 9, 8, 1, 0, -10); ctx.fill(); }
  if (good === 'fuel') { ctx.rect(-7, -9, 14, 18); ctx.stroke(); ctx.moveTo(-7, -4); ctx.lineTo(7, -4); ctx.moveTo(-7, 5); ctx.lineTo(7, 5); ctx.stroke(); }
  if (good === 'parts') {
    for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, r = i % 3 ? 9 : 12; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
export function paintTradeBoard(ctx, board, carried, {large = false, prompt = ''} = {}) {
  ctx.clearRect(0, 0, 900, 720);
  ctx.fillStyle = '#30271e'; ctx.fillRect(0, 0, 900, 720);
  if (board.closed) {
    ctx.strokeStyle = '#584332'; ctx.lineWidth = 3;
    for (let y = 45; y < 720; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(900, y + 8); ctx.stroke(); }
    return;
  }
  ctx.fillStyle = '#111e1d'; ctx.fillRect(16, 16, 868, 688);
  ctx.strokeStyle = '#9c8967'; ctx.lineWidth = 3; ctx.strokeRect(23, 23, 854, 674);
  ctx.textAlign = 'left'; ctx.font = 'bold 39px Georgia'; ctx.fillStyle = '#f6e5bd'; ctx.fillText(board.name, 48, 77);
  let y = 136;
  const heading = text => { ctx.font = 'bold 24px sans-serif'; ctx.fillStyle = '#c8ba98'; ctx.fillText(text, 48, y); y += 52; };
  const row = value => {
    if (value.good === carried) { ctx.fillStyle = '#415442'; ctx.fillRect(32, y - 33, 836, 68); }
    drawTradeGood(ctx, value.good, 66, y - 7, 23);
    ctx.fillStyle = '#f6e5bd'; ctx.font = 'bold 27px sans-serif'; ctx.fillText(value.good.toUpperCase(), 110, y);
    ctx.fillText(String(value.price), 300, y);
    ctx.fillStyle = value.step > 0 ? '#f2a552' : '#77bbdd';
    ctx.fillText((value.step > 0 ? '↑' : '↓').repeat(Math.abs(value.step)), 372, y);
    ctx.fillStyle = '#ddd3b9'; ctx.font = '21px sans-serif';
    ctx.fillText(value.soldOut ? "I'm sold out till tomorrow." : value.reason, 465, y);
    y += 74;
  };
  heading('WE BUY'); board.buys.forEach(row); y += 10; heading('WE SELL'); row(board.sells);
  if (large) { ctx.font = '21px sans-serif'; ctx.fillStyle = '#c8ba98'; ctx.fillText(prompt || `Tap ${controlKey('play', 'interact')} to make the deal. Walk away to leave it.`, 48, 669); }
}
export function createTradeBoardView() {
  if (!globalThis.document?.createElement) return null;
  const group = new THREE.Group(); group.name = 'radio-price-boards';
  const entries = new Map();
  const overlay = document.createElement('canvas'); overlay.width = 900; overlay.height = 720;
  overlay.setAttribute('aria-label', 'Price list');
  Object.assign(overlay.style, {position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
    width: 'min(80vw, 900px)', maxHeight: '86vh', objectFit: 'contain', zIndex: '35', pointerEvents: 'none', display: 'none'});
  document.body?.appendChild(overlay);
  return {group,
    update(job, here, seconds, shift) {
      const part = job?.open?.parts?.trade;
      group.visible = part?.on === true;
      overlay.style.display = 'none';
      if (!group.visible) return;
      const carried = part.loads.findLast(load => load.riding === part.vehicle)?.good;
      const seen = new Set();
      for (const board of [...(part.boards ?? []), ...(part.closedBoards ?? [])]) {
        seen.add(board.place);
        let entry = entries.get(board.place);
        if (!entry) {
          const canvas = document.createElement('canvas'); canvas.width = 900; canvas.height = 720;
          const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
          const material = new THREE.MeshBasicMaterial({map: texture, side: THREE.DoubleSide});
          const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2), material);
          panel.name = 'price-board/' + board.place;
          const stand = new THREE.Group(); stand.name = 'board-stand/' + board.place;
          const wood = new THREE.MeshStandardMaterial({color: 0x67533b, roughness: .95});
          for (const x of [-1.05, 1.05]) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(.09, 2.8, .09), wood);
            post.position.set(x, 1.4, -.08); stand.add(post);
          }
          if (['diner', 'glasshouse', 'bus-ring', 'old-tam'].includes(board.place)) {
            const iron = new THREE.MeshStandardMaterial({color: 0x536a62, metalness: .65, roughness: .7});
            const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.13, .17, .8, 12), iron); barrel.position.set(2, .7, 0); stand.add(barrel);
            const foot = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, .08, 12), iron); foot.position.set(2, .05, 0); stand.add(foot);
            const spout = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .5, 10), iron); spout.rotation.z = Math.PI / 2; spout.position.set(1.8, .95, 0); stand.add(spout);
            const handle = new THREE.Mesh(new THREE.BoxGeometry(.07, .07, .8), iron); handle.position.set(2, 1.25, .25); handle.rotation.x = -.3; stand.add(handle);
          }
          group.add(panel, stand); entry = {canvas, texture, panel, stand}; entries.set(board.place, entry);
        }
        entry.panel.visible = true;
        const signature = JSON.stringify([board, carried]);
        if (entry.signature !== signature) { paintTradeBoard(entry.canvas.getContext('2d'), board, carried); entry.texture.needsUpdate = true; entry.signature = signature; }
        const ground = scablandsSurfaceHeightAt(board.at.x, board.at.z) + (shift?.(board.at.x, board.at.z) ?? 0);
        entry.panel.position.set(board.at.x, ground + 1.8, board.at.z);
        entry.stand.position.set(board.at.x, ground, board.at.z);
        if (part.boardOpen === board.place && !job.openTalk) {
          overlay.style.display = 'block';
          paintTradeBoard(overlay.getContext('2d'), board, carried, {large: true, prompt: part.prompt});
        }
      }
      for (const [id, entry] of entries) { entry.panel.visible = seen.has(id); entry.stand.visible = seen.has(id); }
    },
    dispose() {
      overlay.remove();
      const materials = new Set();
      group.traverse(node => { if (node.isMesh) { node.geometry.dispose(); materials.add(node.material); } });
      for (const material of materials) material.dispose();
      for (const {texture} of entries.values()) texture.dispose();
      entries.clear(); group.clear();
    }};
}
