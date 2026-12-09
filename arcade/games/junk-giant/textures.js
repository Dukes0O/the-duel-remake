// The pictures Junk Giant makes in code for its 3D scene (docs/board/cards/ARCADE-JUNK-GIANT.md, "The look"): the rooms
// seen through the windows, glass whole and smashed, cracks, dust, sparks, feathers and the sky. Each is drawn once on a
// canvas and kept.
import * as THREE from 'three';

const made = new Map();
function canvasTexture(key, width, height, paint, {repeat = false, colour = true} = {}) {
  if (made.has(key)) return made.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  if (colour) texture.colorSpace = THREE.SRGBColorSpace;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  made.set(key, texture);
  return texture;
}

// A small seeded generator for the pictures, so every go draws the same rooms.
function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 1 >>> 0) / 4294967296);
}

// Four by four rooms, one to a window: walls in tired paint, a lamp, a shelf or a bed, a poster; some dark.
export function roomsTexture(place) {
  return canvasTexture('rooms-' + place, 512, 512, (ctx, w, h) => {
    const rand = seeded(place.length * 977 + 13), cell = w / 4;
    const walls = ['#6b5a48', '#5a6470', '#7a6a50', '#4c5a4a', '#80604a', '#5e5060', '#6e6e5a'];
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      const x = col * cell, y = row * cell, lit = rand() > .28;
      ctx.fillStyle = walls[Math.floor(rand() * walls.length)];
      ctx.fillRect(x, y, cell, cell);
      // The far wall darker at the edges: depth.
      const shade = ctx.createRadialGradient(x + cell / 2, y + cell * .45, cell * .1, x + cell / 2, y + cell / 2, cell * .75);
      shade.addColorStop(0, lit ? 'rgba(255,214,150,.55)' : 'rgba(0,0,0,.2)');
      shade.addColorStop(1, 'rgba(0,0,0,.75)');
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, cell, cell);
      // Floor.
      ctx.fillStyle = 'rgba(30,22,16,.85)';
      ctx.fillRect(x, y + cell * .8, cell, cell * .2);
      // Furniture: a shelf, a bed, a table, a stove.
      ctx.fillStyle = 'rgba(25,18,14,.9)';
      const kind = Math.floor(rand() * 4);
      if (kind === 0) { ctx.fillRect(x + cell * .12, y + cell * .35, cell * .3, cell * .45); ctx.fillStyle = 'rgba(140,90,50,.8)'; for (let k = 0; k < 3; k++) ctx.fillRect(x + cell * .14, y + cell * (.4 + k * .13), cell * .26, cell * .03); }
      else if (kind === 1) { ctx.fillRect(x + cell * .45, y + cell * .62, cell * .45, cell * .18); ctx.fillStyle = 'rgba(160,150,120,.7)'; ctx.fillRect(x + cell * .47, y + cell * .6, cell * .2, cell * .05); }
      else if (kind === 2) { ctx.fillRect(x + cell * .3, y + cell * .58, cell * .4, cell * .05); ctx.fillRect(x + cell * .33, y + cell * .6, cell * .03, cell * .2); ctx.fillRect(x + cell * .64, y + cell * .6, cell * .03, cell * .2); }
      else { ctx.fillRect(x + cell * .6, y + cell * .45, cell * .22, cell * .35); ctx.fillStyle = 'rgba(255,120,40,.7)'; ctx.fillRect(x + cell * .64, y + cell * .62, cell * .14, cell * .06); }
      // A poster or a hanging cloth.
      if (rand() > .5) { ctx.fillStyle = ['#a33a2a', '#2a5a8a', '#c49a3a', '#3a7a4a'][Math.floor(rand() * 4)]; ctx.fillRect(x + cell * (.15 + rand() * .55), y + cell * .18, cell * .14, cell * .2); }
      // The lamp.
      if (lit) {
        const lx = x + cell * (.3 + rand() * .4), ly = y + cell * .16;
        ctx.fillStyle = 'rgba(40,30,20,.9)';
        ctx.fillRect(lx - 1, y, 2, cell * .14);
        const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, cell * .3);
        glow.addColorStop(0, 'rgba(255,236,170,1)');
        glow.addColorStop(.15, 'rgba(255,200,110,.7)');
        glow.addColorStop(1, 'rgba(255,170,80,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(x, y, cell, cell);
      }
    }
  }, {repeat: true});
}

// Glass: a soft sky reflection with streaks, a little grime at the edges.
export function glassTexture() {
  return canvasTexture('glass', 128, 128, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, w, h);
    sky.addColorStop(0, '#d8e4ea');
    sky.addColorStop(.45, '#8aa4b4');
    sky.addColorStop(1, '#4a5e6c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = .35;
    ctx.fillStyle = '#ffffff';
    for (const [x, width] of [[18, 14], [44, 5], [80, 22]]) {
      ctx.beginPath();
      ctx.moveTo(x, h); ctx.lineTo(x + width, h); ctx.lineTo(x + width + 50, 0); ctx.lineTo(x + 50, 0); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const grime = ctx.createRadialGradient(w / 2, h / 2, w * .3, w / 2, h / 2, w * .75);
    grime.addColorStop(0, 'rgba(60,50,30,0)');
    grime.addColorStop(1, 'rgba(60,50,30,.55)');
    ctx.fillStyle = grime;
    ctx.fillRect(0, 0, w, h);
  });
}

// What is left of a pane after the first punch: shards round the frame, the middle gone.
export function smashedTexture() {
  return canvasTexture('smashed', 128, 128, (ctx, w, h) => {
    const rand = seeded(91);
    ctx.clearRect(0, 0, w, h);
    const glass = ctx.createLinearGradient(0, 0, w, h);
    glass.addColorStop(0, 'rgba(210,228,236,.85)');
    glass.addColorStop(1, 'rgba(90,110,124,.8)');
    ctx.fillStyle = glass;
    // A ring of teeth: the edge of the hole is a jagged line round the middle.
    const points = [];
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * Math.PI * 2, r = (.22 + rand() * .26) * w;
      points.push([w / 2 + Math.cos(a) * r * 1.05, h / 2 + Math.sin(a) * r]);
    }
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = points.length - 1; i >= 0; i--) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    ctx.fill('evenodd');
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) {
      const [px, py] = points[Math.floor(rand() * points.length)];
      ctx.beginPath(); ctx.moveTo(px, py);
      ctx.lineTo(px + (px - w / 2) * (.6 + rand()), py + (py - h / 2) * (.6 + rand())); ctx.stroke();
    }
  }, {colour: true});
}

// Cracks spreading from a corner: dark branching lines with a pale edge.
export function crackTexture() {
  return canvasTexture('crack', 256, 256, (ctx, w, h) => {
    const rand = seeded(5);
    ctx.clearRect(0, 0, w, h);
    const branch = (x, y, angle, length, width, depth) => {
      let px = x, py = y;
      for (let i = 0; i < 8; i++) {
        const nx = px + Math.cos(angle) * length / 8, ny = py + Math.sin(angle) * length / 8;
        ctx.strokeStyle = 'rgba(225,210,190,.5)';
        ctx.lineWidth = width + 1.5;
        ctx.beginPath(); ctx.moveTo(px + 1, py + 1); ctx.lineTo(nx + 1, ny + 1); ctx.stroke();
        ctx.strokeStyle = 'rgba(12,8,6,.95)';
        ctx.lineWidth = width;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(nx, ny); ctx.stroke();
        px = nx; py = ny;
        angle += (rand() - .5) * .7;
        if (depth < 3 && rand() < .25) branch(px, py, angle + (rand() > .5 ? .8 : -.8), length * .55, width * .6, depth + 1);
      }
    };
    for (let i = 0; i < 5; i++) branch(w * (.3 + rand() * .4), h * (.3 + rand() * .4), rand() * Math.PI * 2, w * (.45 + rand() * .3), 3, 0);
  }, {colour: true});
}

// A soft puff of dust, or of smoke when it is dark.
export function puffTexture() {
  return canvasTexture('puff', 128, 128, (ctx, w, h) => {
    const rand = seeded(17);
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) {
      const x = w * (.3 + rand() * .4), y = h * (.3 + rand() * .4), r = w * (.18 + rand() * .2);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,.5)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  });
}

// A spark or a muzzle's flash: a hot white middle.
export function sparkTexture() {
  return canvasTexture('spark', 64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,240,1)');
    g.addColorStop(.25, 'rgba(255,220,120,.9)');
    g.addColorStop(.6, 'rgba(255,120,30,.35)');
    g.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

// One feather: a quill down the middle and barbs out to a rounded tip, dark at the root. Tinted by its material.
export function featherTexture() {
  return canvasTexture('feather', 64, 128, (ctx, w, h) => {
    const rand = seeded(29);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w / 2, h * .02);
    ctx.bezierCurveTo(w * .98, h * .2, w * .92, h * .8, w / 2, h * .99);
    ctx.bezierCurveTo(w * .08, h * .8, w * .02, h * .2, w / 2, h * .02);
    ctx.clip();
    const body = ctx.createLinearGradient(0, 0, 0, h);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(.7, '#e6e0d8');
    body.addColorStop(1, '#8a8078');
    ctx.fillStyle = body;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(70,50,40,.35)';
    ctx.lineWidth = 1;
    for (let y = 4; y < h; y += 3 + rand() * 2) {
      ctx.beginPath(); ctx.moveTo(w / 2, y); ctx.lineTo(0, y - 10 - rand() * 6); ctx.moveTo(w / 2, y); ctx.lineTo(w, y - 10 - rand() * 6); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(250,240,220,.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(w / 2, h * .05); ctx.lineTo(w / 2, h * .98); ctx.stroke();
  });
}

// The sky of each place: a gradient from high to the haze at the horizon, with a low sun.
export function skyTexture(top, middle, haze) {
  return canvasTexture('sky-' + top + middle + haze, 8, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, top);
    g.addColorStop(.55, middle);
    g.addColorStop(1, haze);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

// Rust and dents for the Junk Giant's own plates, where The Duel's Town textures are not to hand.
export function scrapTexture() {
  return canvasTexture('scrap', 256, 256, (ctx, w, h) => {
    const rand = seeded(73);
    ctx.fillStyle = '#6a4a34';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const r = 1 + rand() * 9;
      ctx.fillStyle = `rgba(${120 + rand() * 80 | 0},${60 + rand() * 50 | 0},${30 + rand() * 30 | 0},${.15 + rand() * .3})`;
      ctx.beginPath(); ctx.arc(rand() * w, rand() * h, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(30,20,14,.5)';
    for (let i = 0; i < 20; i++) { ctx.lineWidth = 1 + rand() * 2; ctx.beginPath(); const x = rand() * w; ctx.moveTo(x, 0); ctx.lineTo(x + (rand() - .5) * 20, h); ctx.stroke(); }
  }, {repeat: true});
}

// Round 5: rock for the far mesas, light so each place's colour tints it: layered bands of sandstone, grain and
// cracks running down.
export function rockTexture() {
  return canvasTexture('rock', 256, 256, (ctx, w, h) => {
    const rand = seeded(311);
    ctx.fillStyle = '#d8d0c4';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h;) {
      const band = 6 + rand() * 22, shade = 150 + rand() * 90 | 0;
      ctx.fillStyle = `rgba(${shade},${shade - 8},${shade - 16},.55)`;
      ctx.fillRect(0, y, w, band);
      ctx.fillStyle = 'rgba(60,44,34,.25)';
      ctx.fillRect(0, y + band - 1.5, w, 1.5);
      y += band;
    }
    for (let i = 0; i < 2600; i++) {
      const v = rand() > .5 ? 255 : 40;
      ctx.fillStyle = `rgba(${v},${v - 10},${v - 20},${.05 + rand() * .12})`;
      ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
    }
    ctx.strokeStyle = 'rgba(50,36,28,.3)';
    for (let i = 0; i < 14; i++) {
      ctx.lineWidth = .8 + rand() * 1.4;
      let x = rand() * w, y = rand() * h * .3;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (rand() - .5) * 10; y += 8 + rand() * 18; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  }, {repeat: true});
}

// Round 5: the dirt beside the street, light so each place's colour tints it: dust, pebbles and two worn tyre tracks
// running along the street, so the tracks join from one tile to the next.
export function dirtTexture() {
  return canvasTexture('dirt', 256, 256, (ctx, w, h) => {
    const rand = seeded(97);
    ctx.fillStyle = '#d4c8b4';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const r = 6 + rand() * 26, v = rand() > .5 ? 236 : 150;
      ctx.fillStyle = `rgba(${v},${v - 8},${v - 20},.12)`;
      ctx.beginPath(); ctx.ellipse(rand() * w, rand() * h, r * 1.8, r * .7, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 1800; i++) {
      const v = rand() > .6 ? 250 : 70;
      ctx.fillStyle = `rgba(${v},${v - 6},${v - 18},${.08 + rand() * .2})`;
      ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2.5, 1 + rand() * 2);
    }
    // Two tyre tracks, each a pair of ruts with tread marks across them.
    for (const y0 of [70, 182]) for (const y of [y0, y0 + 26]) {
      ctx.fillStyle = 'rgba(70,52,38,.22)';
      ctx.fillRect(0, y, w, 9);
      ctx.fillStyle = 'rgba(60,44,32,.18)';
      for (let x = 0; x < w; x += 6) ctx.fillRect(x, y + 1, 2.5, 7);
    }
  }, {repeat: true});
}
