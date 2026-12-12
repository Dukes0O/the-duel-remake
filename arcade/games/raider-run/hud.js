// Raider Run's words and bars over the 3D picture (docs/board/cards/ARCADE-RAIDER-RUN.md, "The picture"): each car's
// score, health and special charges, the high score and the stars, the stage's banner, a boss's name and health, the
// garage, the medal count at a stage's end and GAME OVER. Drawn on a 2D canvas at the window's own resolution, so the
// letters are sharp at any size.
import {CARD_NAMES, CARD_PIECES, MEDAL_BITS, MOST_LEVEL, POWER, POWER_COLOURS, POWER_KINDS, POWER_NAMES, STAGES, UPGRADES, UPGRADE_NAMES, SPECIAL, hardOpen, medalsOf,
  driverProgress, stageOpen, upgradeCost, EQUIPMENT, SLOTS, SYSTEMS, STANDARD_NAMES, STANDARD_EFFECTS, SLOT_NAMES, systemCost} from './rules.js';

const FONT = '"Arial Black", "Helvetica Neue", "DejaVu Sans", Arial, sans-serif';
const COLOURS = Object.freeze({bone: '#f4ead2', ember: '#ff6a2a', flame: '#ffb02e', gold: '#ffd040', steel: '#a8b4bc',
  mint: '#7affc8', sky: '#3ad0ff', dim: '#8a8478', night: 'rgba(14,10,18,.74)'});
const PLAYER = ['#ff8a2a', '#3ad0ff'];
const pad = score => String(Math.max(0, Math.floor(score))).padStart(6, '0');
// The four medals, as the medal count names them.
export const MEDALS = Object.freeze([
  {bit: MEDAL_BITS.most, name: 'DOWN 70 PER CENT'},
  {bit: MEDAL_BITS.all, name: 'DOWN EVERY RAIDER'},
  {bit: MEDAL_BITS.clean, name: 'NO DAMAGE TAKEN'},
  {bit: MEDAL_BITS.people, name: 'EVERYONE RESCUED'},
]);
// The garage's rows: where to ride, how hard, then the eight upgrades.
export const GARAGE_ROWS = 2 + UPGRADES.length + SLOTS.length;

export function createHud(doc) {
  const canvas = doc.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';
  doc.body.append(canvas);
  const ctx = canvas.getContext('2d');
  let width = 0, height = 0, unit = 1;
  function size(w, h, ratio) {
    const pw = Math.round(w * ratio), ph = Math.round(h * ratio);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    width = pw; height = ph;
    // One unit is a thousandth of the window's height (or of its width in a tall window).
    unit = Math.min(ph, pw * .62) / 1000;
  }
  function text(words, x, y, px, colour, align = 'center', base = 'middle') {
    ctx.font = `${Math.round(px * unit)}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = base;
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, px * unit * .16);
    ctx.strokeStyle = 'rgba(10,6,4,.85)';
    ctx.strokeText(words, x, y);
    ctx.fillStyle = colour;
    ctx.fillText(words, x, y);
  }
  function panel(x, y, w, h, shade = null) {
    ctx.fillStyle = shade ?? COLOURS.night;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18 * unit);
    ctx.fill();
  }
  function bar(x, y, w, h, share, right = false, colours = null) {
    ctx.fillStyle = 'rgba(10,6,4,.8)';
    ctx.beginPath(); ctx.roundRect(x - 3 * unit, y - 3 * unit, w + 6 * unit, h + 6 * unit, h / 2 + 3 * unit); ctx.fill();
    const fill = Math.max(0, Math.min(1, share)) * w;
    if (fill <= 0) return;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    const [a, b] = colours ?? (share > .5 ? ['#7ae05a', '#2e8a2a'] : share > .25 ? ['#ffd24a', '#c07a10'] : ['#ff6a4a', '#a0200a']);
    g.addColorStop(0, a); g.addColorStop(1, b);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(right ? x + w - fill : x, y, fill, h, h / 2); ctx.fill();
  }
  function star(x, y, r, colour = COLOURS.gold) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * .45 : r, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath();
    ctx.fillStyle = colour; ctx.fill();
    ctx.lineWidth = Math.max(1, r * .18); ctx.strokeStyle = 'rgba(10,6,4,.85)'; ctx.stroke();
  }
  function bomb(x, y, r, full) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = full ? '#ff5a2a' : 'rgba(60,40,30,.6)'; ctx.fill();
    ctx.lineWidth = Math.max(1, r * .2); ctx.strokeStyle = 'rgba(10,6,4,.85)'; ctx.stroke();
    if (full) { ctx.beginPath(); ctx.arc(x - r * .3, y - r * .3, r * .3, 0, Math.PI * 2); ctx.fillStyle = '#ffd0a0'; ctx.fill(); }
  }

  // One car's corner: its score, health and special charges.
  function corner(go, index, look) {
    const right = index === 1, edge = right ? width - 40 * unit : 40 * unit, align = right ? 'right' : 'left';
    const car = go.cars.find(item => item.index === index);
    text(index === 0 ? (look.initials ?? '1UP') : '2UP', edge, 44 * unit, 30, PLAYER[index], align);
    text(pad(go.scores[index]), edge, 84 * unit, 44, COLOURS.bone, align);
    if (!car) return;
    const w = 300 * unit, x = right ? edge - w : edge;
    bar(x, 116 * unit, w, 20 * unit, car.health / car.maxHealth, right);
    if (!car.alive) text('WRECKED', x + w / 2, 126 * unit, 22, COLOURS.ember);
    for (let i = 0; i < Math.max(car.charges, 0) && i < 8; i++) bomb(right ? edge - 14 * unit - i * 34 * unit : edge + 14 * unit + i * 34 * unit, 166 * unit, 12 * unit, true);
    if (car.shield > 0) text(`SHIELD ${Math.ceil(car.shield)}`, right ? edge - (car.charges * 34 + 20) * unit : edge + (car.charges * 34 + 20) * unit, 166 * unit, 20, COLOURS.sky, align);
    if (car.blocks > 0) text(`HIT SHIELD ${car.blocks}`, edge, 194 * unit, 20, COLOURS.sky, align);
    text(`LIFE ${car.alive ? 1 : 0}   STARS ${driverProgress(go, index).stars}`, edge, 222 * unit, 23, COLOURS.gold, align);
    if (go.powerUps) POWER_KINDS.forEach((kind, row) => {
      const y = (258 + row * 29) * unit;
      const flash = car.alive && car.powerFlash > 0 && car.powerKind === kind;
      text(POWER_NAMES[kind], right ? edge - 128 * unit : edge, y, 20, flash ? COLOURS.bone : POWER_COLOURS[kind], 'left');
      for (let level = 0; level < POWER.levels; level++) {
        ctx.fillStyle = level < car.power[kind] ? (flash ? COLOURS.bone : POWER_COLOURS[kind]) : 'rgba(20,14,18,.8)';
        ctx.fillRect((right ? edge - 42 * unit : edge + 100 * unit) + level * 17 * unit, y - 7 * unit, 12 * unit, 14 * unit);
      }
    });
  }

  function garage(go, clock, index = 0) {
    const g = go.garage, p = driverProgress(go, index), equipment = go.progress.equipment;
    const w = Math.min(width * .47, 1000 * unit), x = index === 0 ? width - w - 20 * unit : 20 * unit, top = 32 * unit, rowH = 37 * unit;
    const cursor = index === 0 ? g.cursor : g.cursors[1];
    // Two garages cover the car between them, so their plates are near solid and the car does not show through the rows.
    panel(x, top, w, 856 * unit, go.joined ? 'rgba(14,10,18,.97)' : null);
    text(`THE GARAGE  ${index + 1}UP`, x + w / 2, top + 42 * unit, 38, PLAYER[index]);
    star(x + w / 2 - 70 * unit, top + 116 * unit, 22 * unit);
    text(String(p.stars), x + w / 2 - 36 * unit, top + 118 * unit, 40, COLOURS.gold, 'left');
    const rows = [];
    const stage = STAGES[g.stage - 1];
    const open = STAGES.filter(s => stageOpen(go.progress, s.id)).length;
    rows.push({label: 'RIDE OUT', value: `${open > 1 ? '< ' : ''}${g.stage} ${stage.name}${open > 1 ? ' >' : ''}`, colour: COLOURS.mint});
    rows.push({label: 'HOW HARD', value: g.difficulty ? 'HARD' : hardOpen(go.progress, g.stage) ? 'NORMAL  (HARD OPEN)' : 'NORMAL', colour: g.difficulty ? COLOURS.ember : COLOURS.bone});
    for (const name of UPGRADES) {
      const level = p.up[name], full = level >= MOST_LEVEL, cost = full ? 0 : upgradeCost(level);
      rows.push({label: UPGRADE_NAMES[name], level, cost, full, afford: !full && p.stars >= cost});
    }
    // The three choices of what the car carries: each row names its slot, then the item browsed to. The row says only what
    // the driver has (ON, OWNED, or a price, dim when the stars do not cover it); the line under the rows says what fire does.
    const fire = index === 0 ? 'SPACE' : 'FIRE';
    for (const slot of SLOTS) {
      const choice = g.browsing[index][slot] ?? equipment[slot + index], name = EQUIPMENT[slot][choice];
      const level = p.systems[name] || 0, equipped = equipment[slot + index] === choice, owned = choice === 0 || level > 0;
      const price = choice !== 0 && level < MOST_LEVEL ? systemCost(level) : 0;
      const value = equipped ? [level ? 'L' + level : '', 'ON'].filter(Boolean).join('  ') : owned ? [level ? 'L' + level : '', 'OWNED'].filter(Boolean).join('  ') : `${price}`;
      const does = equipped ? (choice === 0 ? '' : level === MOST_LEVEL ? 'FULL' : `${fire}: LEVEL UP FOR ${price}`)
        : owned ? `${fire}: PUT IT ON, FREE` : `${fire}: BUY FOR ${price}`;
      rows.push({label: `${SLOT_NAMES[slot]}  < ${SYSTEMS[name]?.name ?? STANDARD_NAMES[slot]} >`, value, price: !owned,
        colour: !owned ? (p.stars < price ? COLOURS.dim : COLOURS.gold) : equipped ? COLOURS.mint : COLOURS.bone,
        effect: SYSTEMS[name]?.effect ?? STANDARD_EFFECTS[slot], equipped, does});
    }
    // The upgrades and the carried gear each sit under a heading, so ARMOUR the upgrade and ARMOUR PLATE the gear are told apart.
    const HEADINGS = {2: 'UPGRADES: LEVELS BOUGHT WITH STARS, ALWAYS ON', [2 + UPGRADES.length]: 'CARRY INTO THE GO: ONE OF EACH'};
    let rowY = top + 162 * unit;
    rows.forEach((row, i) => {
      if (HEADINGS[i]) {
        rowY += 4 * unit;
        text(HEADINGS[i], x + 24 * unit, rowY, 17, COLOURS.sky, 'left');
        ctx.fillStyle = 'rgba(58,208,255,.35)'; ctx.fillRect(x + 24 * unit, rowY + 13 * unit, w - 48 * unit, 2 * unit);
        rowY += 30 * unit;
      }
      const y = rowY, chosen = cursor === i;
      rowY += rowH;
      if (chosen) {
        ctx.fillStyle = `rgba(255,176,46,${.22 + .08 * Math.sin(clock * 6)})`;
        ctx.beginPath(); ctx.roundRect(x + 16 * unit, y - rowH / 2 + 4 * unit, w - 32 * unit, rowH - 8 * unit, 10 * unit); ctx.fill();
      }
      text(row.label, x + 24 * unit, y, 23, chosen ? COLOURS.flame : COLOURS.bone, 'left');
      if (row.price) { text(row.value, x + w - 70 * unit, y, 26, row.colour, 'right'); star(x + w - 46 * unit, y, 13 * unit, row.colour); return; }
      if (row.value) { text(row.value, x + w - 24 * unit, y, 21, row.colour, 'right'); return; }
      for (let k = 0; k < MOST_LEVEL; k++) {
        ctx.fillStyle = k < row.level ? COLOURS.flame : 'rgba(255,255,255,.14)';
        ctx.fillRect(x + w * .47 + k * 30 * unit, y - 11 * unit, 22 * unit, 22 * unit);
      }
      if (row.full) text('FULL', x + w - 40 * unit, y, 26, COLOURS.mint, 'right');
      else { text(String(row.cost), x + w - 70 * unit, y, 26, row.afford ? COLOURS.gold : COLOURS.dim, 'right'); star(x + w - 46 * unit, y, 13 * unit, row.afford ? COLOURS.gold : COLOURS.dim); }
    });
    // Under the rows: what the chosen gear does, then what fire does to it (or, for a moment after a refused press, why not).
    const foot = rowY + 6 * unit, row = rows[cursor];
    if (row?.effect) text(row.effect, x + w / 2, foot, 22, COLOURS.bone);
    if (g.refused?.[index] > 0) text(g.short[index] ? `NEED ${g.short[index]} MORE STARS` : 'ALREADY FULL', x + w / 2, foot + 34 * unit, 26, COLOURS.ember);
    else if (row?.effect) text(row.does || 'ON THE CAR', x + w / 2, foot + 34 * unit, 23, row.does && !row.equipped ? COLOURS.gold : COLOURS.mint);
    text(index === 0 ? 'UP AND DOWN CHOOSE, LEFT AND RIGHT BROWSE' : 'THE STICK CHOOSES AND BROWSES', x + w / 2, top + 796 * unit, 22, COLOURS.steel);
    text(index === 0 ? 'SPACE BUYS, EQUIPS, LEVELS UP OR RIDES OUT' : 'FIRE BUYS, EQUIPS OR LEVELS UP', x + w / 2, top + 832 * unit, 22, COLOURS.steel);
    if (index === 1) return;
    // The time left, large on its own dark plate, so it reads over the pale salt behind the garage.
    panel(32 * unit, height - 104 * unit, 400 * unit, 80 * unit);
    text(`RIDES OUT IN ${Math.ceil(g.seconds)}`, 56 * unit, height - 64 * unit, 40, COLOURS.flame, 'left');
    // The bonus cards' pieces.
    let cy = height - 230 * unit;
    if (go.joined) return;
    for (const kind of Object.keys(CARD_NAMES)) {
      const pieces = p.cards[kind] % CARD_PIECES, done = p.cards[kind] >= CARD_PIECES;
      text(`${CARD_NAMES[kind]}  ${done ? 'READY' : `${pieces} OF ${CARD_PIECES}`}`, 50 * unit, cy, 24, done ? COLOURS.mint : COLOURS.bone, 'left');
      cy += 44 * unit;
    }
  }

  function medalCount(go) {
    const w = Math.min(width * .5, 760 * unit), x = (width - w) / 2, y = height * .22, h = 470 * unit;
    panel(x, y, w, h);
    text(`STAGE ${go.stage} CLEARED`, width / 2, y + 60 * unit, 52, COLOURS.flame);
    text(STAGES[go.stage - 1].name + (go.difficulty ? '  HARD' : ''), width / 2, y + 116 * unit, 28, COLOURS.bone);
    const s = go.stats, figures = [`${s.downed} OF ${s.spawned}`, `${s.downed} OF ${s.spawned}`, `${s.hits} HITS`, `${s.rescued} OF ${s.people}`];
    MEDALS.forEach((medal, i) => {
      const ry = y + 190 * unit + i * 64 * unit, won = (go.medals & medal.bit) !== 0;
      ctx.beginPath(); ctx.arc(x + 70 * unit, ry, 22 * unit, 0, Math.PI * 2);
      ctx.fillStyle = won ? COLOURS.gold : 'rgba(255,255,255,.12)'; ctx.fill();
      ctx.lineWidth = 3 * unit; ctx.strokeStyle = won ? '#8a5a00' : 'rgba(255,255,255,.3)'; ctx.stroke();
      text(medal.name, x + 110 * unit, ry, 28, won ? COLOURS.bone : COLOURS.dim, 'left');
      text(figures[i], x + w - 40 * unit, ry, 26, won ? COLOURS.mint : COLOURS.dim, 'right');
    });
    const all = medalsOf(go.progress, go.stage, go.difficulty);
    if ((all & 15) === 15 && !go.difficulty) text('YOU HOLD ALL FOUR MEDALS, SO HARD IS OPEN', width / 2, y + h - 40 * unit, 26, COLOURS.mint);
  }

  function draw(go, look, clock) {
    ctx.clearRect(0, 0, width, height);
    if (go.special.flash > 0) {
      ctx.fillStyle = `rgba(255,244,220,${Math.min(.75, go.special.flash / SPECIAL.flashSeconds * .75)})`;
      ctx.fillRect(0, 0, width, height);
    }
    if (look.menu) {
      panel(width * .18, height * .23, width * .64, 490 * unit);
      text('RAIDER RUN', width / 2, height * .23 + 65 * unit, 62, COLOURS.flame);
      text('ONE PLAYER', width / 2, height * .23 + 160 * unit, 42, look.menu.players === 1 ? COLOURS.mint : COLOURS.dim);
      text('TWO PLAYERS', width / 2, height * .23 + 230 * unit, 42, look.menu.players === 2 ? COLOURS.mint : COLOURS.dim);
      text('1: KEYBOARD   2: JOYSTICK', width / 2, height * .23 + 300 * unit, 30, COLOURS.bone);
      text('ARROWS CHOOSE, SPACE STARTS, STICK FIRE PICKS TWO', width / 2, height * .23 + 355 * unit, 24, COLOURS.steel);
      text(`STARTS IN ${Math.ceil(look.menu.seconds)}`, width / 2, height * .23 + 410 * unit, 26, COLOURS.gold);
      return;
    }
    if (go.phase === 'garage') {
      garage(go, clock);
      if (go.joined) garage(go, clock, 1);
      else text('PLAYER 2, PRESS STICK FIRE TO CHOOSE GEAR', 40 * unit, 70 * unit, 24, COLOURS.sky, 'left');
      return;
    }
    corner(go, 0, look);
    if (go.joined) corner(go, 1, look);
    else if (Math.floor(clock * 1.5) % 2 === 0) text('PLAYER 2, PRESS STICK FIRE TO JOIN', width - 40 * unit, 60 * unit, 26, COLOURS.sky, 'right');
    // The high score small at the top, out of the way of the raiders coming in; the stars under the first car's corner.
    text(`HI ${pad(Math.max(look.high ?? 0, go.score))}`, width / 2, 30 * unit, 24, COLOURS.steel);

    const stage = STAGES[go.stage - 1];
    if (go.phase === 'banner' || go.phase === 'wait') {
      panel(width / 2 - 380 * unit, height * .36, 760 * unit, 210 * unit);
      text(`STAGE ${go.stage}`, width / 2, height * .36 + 62 * unit, 52, COLOURS.flame);
      text(stage.name + (go.difficulty ? '  HARD' : ''), width / 2, height * .36 + 124 * unit, 40, COLOURS.bone);
      text('GET READY', width / 2, height * .36 + 176 * unit, 26, COLOURS.steel);
      if (go.powerUps) text('STEER OVER WEAPON CRATES TO LEVEL UP', width / 2, height * .36 + 246 * unit, 24, COLOURS.mint);
    }
    const boss = go.boss;
    if (boss && !boss.down && go.phase === 'play') {
      const total = boss.parts.reduce((sum, part) => sum + part.maxHp, 0), left = boss.parts.reduce((sum, part) => sum + Math.max(0, part.hp), 0);
      // The boss's name and health at the foot of the window, below the car, where the boss itself never is.
      text(boss.def.name, width / 2, height - 70 * unit, 30, COLOURS.ember);
      bar(width / 2 - 300 * unit, height - 44 * unit, 600 * unit, 16 * unit, left / total, false, ['#ff8a4a', '#a0200a']);
    }
    if (go.popup) text(go.popup.text, width / 2, height * .3, 36, COLOURS.mint);
    if (go.phase === 'clear') medalCount(go);
    if (go.over) {
      ctx.fillStyle = 'rgba(7,6,10,.5)';
      ctx.fillRect(0, 0, width, height);
      text('GAME OVER', width / 2, height * .44, 96, COLOURS.ember);
      text(`STAGE ${go.stage}  ${stage.name}`, width / 2, height * .44 + 90 * unit, 32, COLOURS.bone);
      for (const index of go.joined ? [0, 1] : [0]) {
        const y = height * .44 + (155 + index * 90) * unit;
        text(`PLAYER ${index + 1}   SCORE ${pad(go.scores[index])}`, width / 2, y, 32, PLAYER[index]);
        text(`STARS COLLECTED ${go.earnedStars[index]}   WEAPON CRATES ${go.collected[index]}`, width / 2, y + 38 * unit, 24, COLOURS.bone);
      }
    }
  }
  return {canvas, size, draw};
}
