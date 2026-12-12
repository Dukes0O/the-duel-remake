// Junk Giant's words and bars over the 3D picture (docs/board/cards/ARCADE-JUNK-GIANT.md): each player's score and health,
// the high score, the day's banner and count, a continue's countdown and GAME OVER. Drawn on a 2D canvas at the window's
// own resolution, so the letters are sharp at any size.
import {HEALTH, MONSTERS, SCORE, reachHeight} from './rules.js';

const FONT = '"Arial Black", "Helvetica Neue", "DejaVu Sans", Arial, sans-serif';
const COLOURS = Object.freeze({bone: '#f4ead2', ember: '#ff6a2a', flame: '#ffb02e', steel: '#a8b4bc', night: 'rgba(14,10,18,.72)'});
const pad = score => String(Math.max(0, Math.floor(score))).padStart(6, '0');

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
  function panel(x, y, w, h) {
    ctx.fillStyle = COLOURS.night;
    const r = 18 * unit;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }
  function bar(x, y, w, h, share, left) {
    ctx.fillStyle = 'rgba(10,6,4,.8)';
    ctx.beginPath(); ctx.roundRect(x - 3 * unit, y - 3 * unit, w + 6 * unit, h + 6 * unit, h / 2 + 3 * unit); ctx.fill();
    const fill = Math.max(0, Math.min(1, share)) * w;
    if (fill > 0) {
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      const [a, b] = share > .5 ? ['#7ae05a', '#2e8a2a'] : share > .25 ? ['#ffd24a', '#c07a10'] : ['#ff6a4a', '#a0200a'];
      g.addColorStop(0, a); g.addColorStop(1, b);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.roundRect(left ? x : x + w - fill, y, fill, h, h / 2); ctx.fill();
    }
  }

  // ARCADE-JUNK-GIANT-CLIMB: the first day's banner teaches the keys (Kyle's play-tester found nothing that did). A pad
  // and the joystick play through the same keys (docs/ARCADE.md, "Pads and the joystick").
  function keysCard(cx, y, blink) {
    const w = 1240 * unit, rowGap = 50 * unit;
    panel(cx - w / 2, y, w, 470 * unit);
    const columns = [cx - w * .3, cx - w * .02, cx + w * .26];
    text('PLAYER 1', columns[1], y + 45 * unit, 34, COLOURS.flame);
    text('PLAYER 2', columns[2], y + 45 * unit, 34, '#ffd8a0');
    const lines = [['MOVE', '\u2190 \u2192  or  A D', 'J  L'], ['CLIMB', '\u2191 \u2193  or  W S', 'I  K'], ['PUNCH', 'SPACE', 'U'], ['JUMP', 'F', 'O']];
    lines.forEach(([what, one, two], i) => {
      const ly = y + 100 * unit + i * rowGap;
      text(what, columns[0], ly, 32, COLOURS.steel);
      text(one, columns[1], ly, 32, COLOURS.bone);
      text(two, columns[2], ly, 32, COLOURS.bone);
    });
    text('PAD: STICK MOVES AND CLIMBS, A PUNCHES, X JUMPS.  JOYSTICK: TRIGGER PUNCHES, THUMB JUMPS', cx, y + 315 * unit, 24, COLOURS.steel);
    text('CLIMB A BUILDING AT ITS EDGE, CROSS ON ITS ROOF.  EAT PEOPLE AND FOOD TO HEAL', cx, y + 365 * unit, 28, COLOURS.bone);
    if (blink) text('PUNCH TO START', cx, y + 425 * unit, 32, COLOURS.flame);
  }
  // The first day's hints, each until it is done: take hold at an edge, punch a window in, then step onto a roof.
  function hintFor(go) {
    const giant = go.monsters.find(monster => monster.state === 'walk');
    if (!giant) return null;
    if (go.stats.holds === 0) return ['CLIMB A BUILDING AT ITS EDGE', 'WALK UP BESIDE ITS LEFT OR RIGHT SIDE AND PRESS UP (\u2191 or W)'];
    // ARCADE-JUNK-GIANT-ROOF-BLOW: with player 2 in, the punch hint names both players' punch keys.
    const both = go.monsters.length > 1 && go.monsters[1].state !== 'unjoined';
    if (go.stats.holes === 0) return ['PUNCH THE WINDOWS IN', `PRESS ${both ? 'SPACE OR U' : 'SPACE'}: GLASS TAKES TWO PUNCHES, STEEL THREE`];
    const tower = giant.on === null ? null : go.towers[giant.on];
    if (go.stats.roofs === 0 && tower && !giant.roof && giant.h >= reachHeight(tower) - .5)
      return ['AT THE TOP, PRESS UP AGAIN', 'TO STAND ON THE ROOF, WALK ACROSS IT AND PUNCH DOWN'];
    return null;
  }

  return {
    canvas,
    size,
    // One frame of words over the picture. `look` is {initials, high}.
    draw(go, look, clock) {
      ctx.clearRect(0, 0, width, height);
      const blink = Math.floor(clock * 3) % 2 === 0, m = 28 * unit;
      for (const monster of go.monsters) {
        const left = monster.index === 0, x = left ? m : width - m, align = left ? 'left' : 'right';
        if (monster.state === 'unjoined') {
          if (blink) text(left ? 'PUNCH TO JOIN' : 'PLAYER 2: PRESS U TO JOIN', x, m + 30 * unit, 30, COLOURS.steel, align);
          continue;
        }
        panel(left ? m * .5 : width - m * .5 - 430 * unit, m * .5, 430 * unit, 128 * unit);
        text(MONSTERS[monster.index].name, x, m + 22 * unit, 30, left ? COLOURS.flame : '#ffd8a0', align);
        text((left ? look.initials || 'P1' : 'P2') + '  ' + pad(monster.score), x, m + 62 * unit, 38, COLOURS.bone, align);
        bar(left ? x : x - 380 * unit, m + 94 * unit, 380 * unit, 18 * unit, monster.health / HEALTH.max, left);
      }
      text('HIGH', width / 2, m + 18 * unit, 24, COLOURS.ember);
      text(pad(Math.max(look.high ?? 0, ...go.monsters.map(monster => monster.score))), width / 2, m + 52 * unit, 36, COLOURS.bone);
      const cx = width / 2, cy = height * .36;
      if (go.phase === 'banner') {
        const keys = go.day === 1, top = keys ? height * .2 : cy;
        text(go.plan.bonus ? 'BONUS DAY' : 'DAY ' + go.day, cx, top, 120, COLOURS.flame);
        text(go.plan.place, cx, top + 100 * unit, 52, COLOURS.bone);
        if (keys) keysCard(cx, top + 160 * unit, blink);
        if (go.plan.bonus) text('EAT ALL THE FOOD', cx, cy + 165 * unit, 32, COLOURS.steel);
      } else if (go.phase === 'count') {
        panel(cx - 400 * unit, cy - 110 * unit, 800 * unit, 330 * unit);
        text(go.plan.bonus ? 'BONUS DONE' : 'DAY ' + go.day + ' DONE', cx, cy - 40 * unit, 76, COLOURS.flame);
        text('EATEN ' + go.tally.eaten + '    FOOD ' + go.tally.food, cx, cy + 40 * unit, 38, COLOURS.bone);
        text('BUILDINGS ' + go.tally.towers + '    HELICOPTERS ' + go.tally.helis, cx, cy + 95 * unit, 38, COLOURS.bone);
        text('BONUS ' + (go.plan.bonus ? 0 : SCORE.day * go.day), cx, cy + 160 * unit, 34, COLOURS.steel);
      } else if (go.plan.bonus && go.phase === 'play') {
        text('EAT!  ' + Math.max(0, Math.ceil(go.timers.bonus)), cx, m + 110 * unit, 44, COLOURS.flame);
      } else if (go.phase === 'play' && go.day === 1) {
        const hint = hintFor(go);
        if (hint) {
          const y = height - 120 * unit;
          panel(cx - 560 * unit, y - 60 * unit, 1120 * unit, 120 * unit);
          text(hint[0], cx, y - 18 * unit, 40, COLOURS.flame);
          text(hint[1], cx, y + 30 * unit, 30, COLOURS.bone);
        }
      }
      // A continue's box: beside the middle in play, and below the day's count while the count shows, so it never
      // covers the count.
      for (const monster of go.monsters) {
        if (monster.state !== 'out') continue;
        const x = monster.index === 0 ? width * .25 : width * .75, y = go.phase === 'count' ? cy + 340 * unit : cy;
        panel(x - 230 * unit, y - 90 * unit, 460 * unit, 300 * unit);
        text('CONTINUE?', x, y - 40 * unit, 56, COLOURS.flame);
        text(String(Math.max(0, Math.ceil(monster.ask))), x, y + 60 * unit, 120, COLOURS.bone);
        if (blink) text(monster.waiting ? 'PAYING...' : monster.index === 0 ? 'PRESS SPACE' : 'PRESS U', x, y + 160 * unit, 32, COLOURS.steel);
      }
      if (go.over) {
        panel(cx - 420 * unit, cy - 100 * unit, 840 * unit, 230 * unit);
        text('GAME OVER', cx, cy - 10 * unit, 110, COLOURS.ember);
        text('DAY ' + go.day, cx, cy + 85 * unit, 40, COLOURS.steel);
      }
    },
  };
}
