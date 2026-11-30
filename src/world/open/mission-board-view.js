// Drawing only. Pins and pockets read the rules' record; wind never takes a job or pays a reward.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {missionBoardList} from '../../story/mission-board.js';
import {noteStock} from '../../story/mission-board-look.js';
import {BOARD_PLACE} from '../../story/mission-board-places.js';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';

const grain = n => Math.abs(Math.sin(n * 127.1 + 31.7) * 43758.5453) % 1;
const STOCK = ['#c7b998', '#ac9064', '#9e987b', '#a3a7a4'];
const INK = '#25251f';

function canvasTexture(width, height, draw) {
  const canvas = globalThis.document?.createElement('canvas');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return null; // Headless rule suites still construct and dispose the geometry.
  canvas.width = width; canvas.height = height;
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  return texture;
}

function skull(ctx, x, y, size) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 30, size / 30);
  ctx.fillStyle = '#812f26';
  ctx.beginPath(); ctx.ellipse(0, 0, 12, 11, -.08, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-7, 6, 14, 9);
  ctx.fillStyle = '#c5b48e';
  for (const eye of [-5, 5]) { ctx.beginPath(); ctx.ellipse(eye, 0, 3, 4, .2, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillRect(-1, 7, 2, 8); ctx.fillRect(-5, 10, 2, 5); ctx.fillRect(3, 10, 2, 5);
  ctx.restore();
}

function wrap(ctx, words, x, y, width, leading) {
  let line = '';
  for (const word of words.split(' ')) {
    if (line && ctx.measureText(line + ' ' + word).width > width) {
      ctx.fillText(line, x, y); y += leading; line = word;
    } else line += (line ? ' ' : '') + word;
  }
  ctx.fillText(line, x, y); return y + leading;
}

function noteTexture(row) {
  const stock = noteStock(row.id);
  return canvasTexture(384, 480, (ctx, w, h) => {
    ctx.fillStyle = STOCK[stock]; ctx.fillRect(0, 0, w, h);
    // Fibres and scratches stay faint behind the words. Sacking has a woven edge.
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = i % 2 ? '#fff1' : '#241a1210';
      ctx.fillRect(grain(i) * w, grain(i + 2000) * h, stock === 3 ? 22 : 2, 1);
    }
    if (stock === 2) {
      ctx.strokeStyle = '#4b483d50'; ctx.lineWidth = 1;
      for (let n = 0; n < h; n += 5) { ctx.beginPath(); ctx.moveTo(0, n); ctx.lineTo(w, n + 2); ctx.stroke(); }
      ctx.fillStyle = '#c6bda2'; ctx.fillRect(22, 28, w - 44, h - 52);
    }
    ctx.strokeStyle = '#4b3c282c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(186, 0); ctx.lineTo(191, h); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = 'bold 26px monospace';
    let y = wrap(ctx, row.title.toUpperCase(), 28, 65, 328, 31) + 14;
    ctx.font = '21px monospace'; y = wrap(ctx, row.what, 28, y, 328, 27) + 12;
    ctx.font = 'bold 19px monospace'; y = wrap(ctx, row.asker, 28, y, 328, 25) + 7;
    ctx.font = '18px monospace'; wrap(ctx, row.worth, 28, y, 328, 24);
    for (let i = 0; i < row.danger; i++) skull(ctx, 43 + i * 33, 438, 27);
    ctx.fillStyle = '#702f24'; ctx.font = 'bold 18px monospace';
    ctx.fillText(['', 'QUIET', 'RISKY', 'DANGEROUS'][row.danger], 150, 444);
    // Torn fibres, without covering the live copy.
    ctx.fillStyle = '#554a3938';
    for (let i = 0; i < 65; i++) ctx.fillRect(grain(i + 90) * w, h - grain(i + 160) * 9, 2, 9);
  });
}

function steelTexture() {
  return canvasTexture(1024, 640, (ctx, w, h) => {
    ctx.fillStyle = '#737b7d'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 23000; i++) {
      ctx.fillStyle = i % 2 ? '#d8d5c01b' : '#111c2118';
      ctx.fillRect(grain(i) * w, grain(i + 50000) * h, 1 + grain(i + 3) * 7, 1);
    }
    for (let i = 0; i < 90; i++) {
      const x = grain(i + 99) * w, y = grain(i + 201) * h;
      const length = 30 + grain(i + 37) * 140;
      for (let j = 0; j < length; j += 2) {
        const fade = 1 - j / length;
        ctx.fillStyle = `rgba(87,46,27,${fade * (.15 + grain(i * 211 + j) * .3)})`;
        ctx.fillRect(x + grain(i + j) * 2, y + j, (.5 + grain(i + 9) * 6) * fade, 2);
      }
    }
    ctx.fillStyle = '#232a2b'; ctx.fillRect(0, 0, w, 94);
    ctx.fillStyle = '#c4b88e'; ctx.font = 'bold 55px monospace'; ctx.textAlign = 'center';
    ctx.fillText('WORK IN TIN TOWN', w / 2, 65);
    ctx.fillStyle = '#b99b51'; ctx.fillRect(0, h - 30, w, 30);
    ctx.fillStyle = '#292d2b';
    for (let x = -30; x < w; x += 58) {
      ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + 30, h - 30);
      ctx.lineTo(x + 58, h - 30); ctx.lineTo(x + 28, h); ctx.fill();
    }
  });
}

export function createMissionBoardView({course} = {}) {
  if (course && !course.def?.scablands) return null;
  const geometries = [], materials = [], textures = [];
  const keep = geometry => (geometries.push(geometry), geometry);
  const material = options => {
    if (options.map) textures.push(options.map);
    const value = new THREE.MeshStandardMaterial(options); materials.push(value); return value;
  };
  const iron = material({color: 0x45494a, roughness: .83, metalness: .55});
  const zinc = material({color: 0x707877, roughness: .88, metalness: .25, side: THREE.DoubleSide});
  const oldPin = material({color: 0x655246, roughness: .8, metalness: .6});
  const freshPin = material({color: 0xc9cbbe, roughness: .35, metalness: .8});
  const twine = material({color: 0x776c50, roughness: 1});
  const face = material({color: 0xb5bdc0, map: steelTexture(), roughness: .86, metalness: .28});
  const group = new THREE.Group(); group.name = 'tin-town-mission-board'; group.visible = false;
  const frame = new THREE.Group(), notes = new THREE.Group(), wind = new THREE.Group();
  frame.name = 'riveted-board-and-lamp'; notes.name = 'pinned-mission-notes'; wind.name = 'loose-note-presentation';
  group.add(frame, notes, wind);
  function mesh(geometry, finish, parent, x = 0, y = 0, z = 0) {
    const value = new THREE.Mesh(keep(geometry), finish); value.position.set(x, y, z);
    value.castShadow = true; value.receiveShadow = true; parent.add(value); return value;
  }
  // Angle-iron legs, with open returns and bolted feet rather than square timber stakes.
  for (const x of [-1.12, 1.12]) {
    mesh(new THREE.BoxGeometry(.085, 2.85, .025), iron, frame, x, 1.4, -.07);
    mesh(new THREE.BoxGeometry(.025, 2.85, .1), iron, frame, x - .03, 1.4, -.1);
    mesh(new THREE.BoxGeometry(.23, .035, .24), iron, frame, x, .025, -.06);
  }
  mesh(new THREE.BoxGeometry(2.55, 1.82, .055), iron, frame, 0, 1.78, -.03);
  mesh(new THREE.PlaneGeometry(2.49, 1.76), face, frame, 0, 1.78, .001);
  // Merge rivets: every head is proud of the skin, with rust runs in the texture below.
  const rivets = [];
  for (const y of [.93, 2.63]) for (let x = -1.18; x <= 1.2; x += .295)
    rivets.push(new THREE.SphereGeometry(.018, 6, 4).translate(x, y, .025));
  for (const x of [-1.21, 1.21]) for (const y of [1.25, 1.6, 1.95, 2.3])
    rivets.push(new THREE.SphereGeometry(.018, 6, 4).translate(x, y, .025));
  mesh(mergeGeometries(rivets), oldPin, frame); rivets.forEach(g => g.dispose());
  // A pitched rain hood with real 76 mm rounded corrugations and a folded drip edge.
  const hood = new THREE.PlaneGeometry(2.85, .8, 150, 2), pos = hood.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) / .076 * Math.PI * 2) * .012);
  hood.computeVertexNormals();
  const roof = mesh(hood, zinc, frame, 0, 2.87, .17); roof.rotation.x = -Math.PI / 2 - .16;
  mesh(new THREE.BoxGeometry(2.85, .065, .025), iron, frame, 0, 2.78, .565);
  for (const x of [-1.08, 1.08]) mesh(new THREE.BoxGeometry(.035, .035, .69), iron, frame, x, 2.76, .17);
  mesh(new THREE.BoxGeometry(.035, .12, .035), iron, frame, 0, 2.8, .36);
  mesh(new THREE.ConeGeometry(.16, .095, 12, 1, true), iron, frame, 0, 2.73, .36);
  const bulb = material({color: 0xf2d9a3, emissive: 0xffbd67, emissiveIntensity: 1.3, roughness: .3});
  mesh(new THREE.SphereGeometry(.038, 8, 6), bulb, frame, 0, 2.68, .36);
  const lamp = new THREE.PointLight(0xffd49a, 1.2, 4, 2); lamp.position.set(0, 2.65, .42); frame.add(lamp);
  const sheetGeometry = keep(new THREE.PlaneGeometry(.64, .66, 8, 10));
  const sheetPos = sheetGeometry.attributes.position;
  for (let i = 0; i < sheetPos.count; i++) {
    const y = sheetPos.getY(i), x = sheetPos.getX(i);
    sheetPos.setZ(i, .016 * Math.sin(x * 13 + y * 5) + .035 * Math.pow(Math.max(0, -y * 2), 3));
  }
  sheetGeometry.computeVertexNormals();
  const pinGeometry = keep(new THREE.CylinderGeometry(.016, .016, .014, 6)); pinGeometry.rotateX(Math.PI / 2);
  const slotPositions = [[-.82, 2.04, -.045], [0, 2.02, .025], [.82, 2.04, -.02], [-.8, 1.34, .04], [.02, 1.33, -.03], [.83, 1.34, .05]];
  const cache = new Map();
  function paper(row) {
    if (!cache.has(row.id)) cache.set(row.id, material({map: noteTexture(row), color: 0xffffff,
      side: THREE.DoubleSide, roughness: noteStock(row.id) === 3 ? .65 : 1, metalness: noteStock(row.id) === 3 ? .3 : 0}));
    return cache.get(row.id);
  }
  const slots = slotPositions.map(([x, y, turn], index) => {
    const slot = new THREE.Group(); slot.position.set(x, y, .045 + index * .002); slot.rotation.z = turn; notes.add(slot);
    const sheet = new THREE.Mesh(sheetGeometry, iron); sheet.receiveShadow = true; slot.add(sheet);
    const pin = new THREE.Mesh(pinGeometry, oldPin); pin.position.set(0, .29, .033); slot.add(pin);
    // Two kinds of fastener: a bent bolt or a loop of coarse string over the nail.
    if (index % 3 === 1) mesh(new THREE.TorusGeometry(.027, .004, 4, 10, Math.PI * 1.6), oldPin, slot, 0, .28, .035);
    if (index % 3 === 2) {
      const loop = mesh(new THREE.TorusGeometry(.1, .004, 4, 16), twine, slot, 0, .26, .04); loop.scale.y = .4;
    }
    return {slot, sheet, pin};
  });
  const loose = new THREE.Mesh(sheetGeometry, iron); wind.add(loose); wind.visible = false;
  let signature = '', eligible = null, started = null;
  return {group, update(worldJob, here, seconds, drawnShift) {
    group.visible = worldJob?.open?.parts.missionBoard?.on === true;
    if (!group.visible) { started = null; return; }
    const height = (x, z) => scablandsSurfaceHeightAt(x, z) + (drawnShift?.(x, z) ?? 0);
    group.position.set(BOARD_PLACE.x, height(BOARD_PLACE.x, BOARD_PLACE.z), BOARD_PLACE.z);
    const record = worldJob.open.world?.missionBoard, rows = missionBoardList(record, 'pinned');
    const next = rows.map(row => row.id + ':' + record.entries[row.id].seen).join('|');
    if (next !== signature) {
      signature = next; started = seconds;
      rows.forEach((row, index) => { slots[index].sheet.material = paper(row); slots[index].pin.material = record.entries[row.id].seen ? oldPin : freshPin; });
      eligible = rows.find(row => !record.entries[row.id].seen) ?? null;
      if (eligible) loose.material = paper(eligible);
    }
    started ??= seconds;
    // After a minute of being ignored in this visit, an unseen note flutters across the road.
    // This is a presentation loop, not a deadline: the actual note stays available in the rules.
    const elapsed = Math.max(0, seconds - started), phase = (elapsed - 60) % 36;
    wind.visible = !!eligible && elapsed >= 60 && phase < 16;
    slots.forEach(({slot}, index) => { slot.visible = !!rows[index] && !(wind.visible && rows[index].id === eligible.id); });
    if (wind.visible) {
      const origin = slots[rows.findIndex(row => row.id === eligible.id)].slot.position;
      const lift = Math.min(1, phase / 1.2), x = origin.x - phase * .95, z = origin.z + phase * .52;
      const low = height(BOARD_PLACE.x + x, BOARD_PLACE.z + z) - group.position.y + .55 + Math.sin(phase * .8) * .3;
      wind.position.set(x, origin.y * (1 - lift) + low * lift, z);
      loose.rotation.set(-.7 + Math.sin(phase * 3) * .5, phase * 1.3, Math.sin(phase * 2) * .8);
    }
  }, dispose() {
    geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
  }};
}
