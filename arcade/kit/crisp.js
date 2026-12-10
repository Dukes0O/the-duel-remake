// A blocky game's screen at the window's full resolution (docs/ARCADE.md: a game fills the window, and may keep an old
// blocky look on purpose, drawn sharp at full size). The game draws in its own points, as on a small screen, with the
// kit's letters and sprites; each block is rounded to whole pixels of the real screen, so the edges stay sharp at any
// size and two blocks that touch share their edge, with no seam and no overlap. Nothing is drawn small and scaled up.
//
// const screen = createCrispScreen(page, {width, height, background});
// screen.begin() each frame: fits the canvas to the window (and its pixel ratio) and fills it with the background, so
//   a window of another shape shows the background round the field rather than black bars.
// screen.ctx: what the kit's drawText and sprite draw on (fillStyle and fillRect, in the game's points).
export function createCrispScreen(page, {width, height, background = '#000'}) {
  const {win, doc} = page;
  const canvas = doc.createElement('canvas');
  canvas.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;display:block';
  doc.body.append(canvas);
  const real = canvas.getContext('2d');
  let scale = 1, left = 0, top = 0;
  function fit() {
    const ratio = win.devicePixelRatio || 1;
    const across = Math.max(1, Math.round(win.innerWidth * ratio)), down = Math.max(1, Math.round(win.innerHeight * ratio));
    if (canvas.width !== across) canvas.width = across;
    if (canvas.height !== down) canvas.height = down;
    scale = Math.min(across / width, down / height);
    left = Math.round((across - width * scale) / 2);
    top = Math.round((down - height * scale) / 2);
  }
  const ctx = {
    get fillStyle() { return real.fillStyle; },
    set fillStyle(value) { real.fillStyle = value; },
    fillRect(x, y, w, h) {
      const x0 = Math.round(left + x * scale), x1 = Math.round(left + (x + w) * scale);
      const y0 = Math.round(top + y * scale), y1 = Math.round(top + (y + h) * scale);
      if (x1 > x0 && y1 > y0) real.fillRect(x0, y0, x1 - x0, y1 - y0);
    },
  };
  return {
    canvas, ctx,
    begin() {
      fit();
      real.fillStyle = background;
      real.fillRect(0, 0, canvas.width, canvas.height);
    },
    // Where the field lies on the real screen, in its pixels: for a picture of it (the look sheet).
    frame: () => ({left, top, scale, width: canvas.width, height: canvas.height}),
  };
}
