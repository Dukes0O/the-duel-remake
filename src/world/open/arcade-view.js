// ARCADE-CABINET-1: the cabinet in Odessa's forge shed, drawn in code (docs/board/cards/ARCADE-CABINET-1.md).
// An upright cabinet of painted steel and scrap, with its game's name on its lit marquee (HOLD THE WALL now) and
// Odessa's name under it, the price on its coin door, a stick and a fire button on its panel, and a screen that plays
// the attract loop: the game's title page and the price, then its high-score board. It is drawn only while the open
// land's arcade part is on (its switch, and the sheds' outing), and it shows the game that part says it plays.
// A view only reads: it reads the game's board from its own storage key and changes nothing.
import * as THREE from 'three';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';
import {pointInBuilding} from './building-rule.js';
import {BUILDINGS} from './content/buildings.js';
import {CABINET, CABINET_ROOM} from './arcade-place.js';
import {ARCADE_OWNER, FIRST_GAME, arcadeGame} from '../../arcade/arcade-games.js';
import {gameScreen} from '../../arcade/arcade-screens.js';
import {readBoard} from '../../arcade/cabinet-rule.js';
import {COLOURS, SCREEN, drawAttract, drawText} from '../../arcade/cabinet-draw.js';

const SCREEN_FPS = 8, BOARD_SECONDS = 2, NEAR = 25;
const browserStorage = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

function canvasTexture(width, height) {
  const canvas = globalThis.document?.createElement?.('canvas');
  if (!canvas?.getContext) return null;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  return {canvas, ctx, texture};
}

export function createArcadeView({storage} = {}) {
  const group = new THREE.Group();
  group.name = 'arcade-cabinet';
  group.visible = false;
  const house = BUILDINGS.find(row => row.id === CABINET.house);
  const centre = pointInBuilding(house);
  const floor = scablandsSurfaceHeightAt(centre.x, centre.z) + .055;
  group.position.set(CABINET.x, floor, CABINET.z);
  group.rotation.y = CABINET.heading;
  const geometries = [], materials = [];
  const material = (colour, extra = {}) => {
    const made = new THREE.MeshStandardMaterial({color: colour, roughness: .7, metalness: .25, ...extra});
    materials.push(made);
    return made;
  };
  const box = (w, h, d, x, y, z, mat, tilt = 0) => {
    const geometry = new THREE.BoxGeometry(w, h, d);
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.x = tilt;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const W = CABINET_ROOM.halfZ * 2, D = CABINET_ROOM.halfX * 2, H = CABINET_ROOM.height;
  const body = material(0x2a2522), side = material(0x7d3b20), trim = material(0x16120f), steel = material(0x8a8f92, {metalness: .7});
  // The cabinet faces +z in its own frame; the group turns it to face into the room.
  box(W, .92, D, 0, .46, 0, body);                                  // the base
  box(W, .86, D * .62, 0, 1.33, -D * .19, body);                    // the upper body, set back
  box(W + .02, .06, .34, 0, .95, D / 2 - .14, trim, -.32);          // the control panel, sloped
  box(W + .02, .24, D * .78, 0, H - .12, -D * .07, trim);           // the marquee's hood
  for (const x of [-W / 2 - .006, W / 2 + .006]) {
    box(.012, H - .1, D * .96, x, (H - .1) / 2, -D * .01, side);      // rust side panels
    box(.016, H - .1, .03, x, (H - .1) / 2, D * .47 - .015, trim);    // a black edge down the front of each
  }
  // The stick and the fire button on the panel.
  const stick = new THREE.CylinderGeometry(.012, .012, .12, 8);
  const ball = new THREE.SphereGeometry(.032, 12, 8);
  const button = new THREE.CylinderGeometry(.034, .034, .03, 16);
  geometries.push(stick, ball, button);
  const panelTop = (x, z) => new THREE.Vector3(x, .98 + (D / 2 - .14 - z) * Math.tan(.32), z);
  const stickMesh = new THREE.Mesh(stick, steel);
  stickMesh.position.copy(panelTop(-.12, D / 2 - .14)).add(new THREE.Vector3(0, .06, 0));
  const ballMesh = new THREE.Mesh(ball, material(0xe8302a));
  ballMesh.position.copy(stickMesh.position).add(new THREE.Vector3(0, .07, 0));
  const fire = new THREE.Mesh(button, material(0xf5c518, {emissive: 0x6a4a00}));
  fire.position.copy(panelTop(.11, D / 2 - .14)).add(new THREE.Vector3(0, .01, 0));
  fire.rotation.x = -.32;
  group.add(stickMesh, ballMesh, fire);

  // The screen, the marquee and the coin door are drawn in code on canvases and light themselves.
  const screen = canvasTexture(SCREEN.width, SCREEN.height);
  const marquee = canvasTexture(256, 64);
  const door = canvasTexture(64, 64);
  const lit = texture => {
    const made = new THREE.MeshBasicMaterial({map: texture?.texture ?? null, color: texture ? 0xffffff : 0x111111, toneMapped: false});
    materials.push(made);
    return made;
  };
  const plane = (w, h, mat) => {
    const geometry = new THREE.PlaneGeometry(w, h);
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, mat);
    group.add(mesh);
    return mesh;
  };
  const glass = plane(W * .74, W * .74 * SCREEN.height / SCREEN.width * .82, lit(screen));
  glass.position.set(0, 1.36, D * .12 + .004);
  glass.rotation.x = -.12;
  const sign = plane(W * .96, .2, lit(marquee));
  sign.position.set(0, H - .12, D * .32 + .002);
  const slot = plane(.2, .2, lit(door));
  slot.position.set(0, .52, D / 2 + .003);
  // The marquee and the coin door name the game the cabinet plays, and are drawn again if Odessa changes it.
  function drawSigns(game) {
    if (marquee) {
      const {ctx, texture, canvas} = marquee;
      ctx.fillStyle = '#1c120d';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const scale = game.marquee.length > 13 ? 2 : 3;
      drawText(ctx, game.marquee, canvas.width / 2, 14 + (3 - scale) * 4, COLOURS.flame, scale, 'center');
      drawText(ctx, 'MADE GOOD BY ' + ARCADE_OWNER.name.toUpperCase(), canvas.width / 2, 46, COLOURS.rust, 1, 'center');
      texture.needsUpdate = true;
    }
    if (door) {
      const {ctx, texture, canvas} = door;
      ctx.fillStyle = '#2b211c';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = COLOURS.flame;
      ctx.fillRect(28, 6, 8, 18);
      drawText(ctx, String(game.price), 32, 30, COLOURS.bone, 2, 'center');
      drawText(ctx, 'SCRAP', 32, 50, COLOURS.flame, 1, 'center');
      texture.needsUpdate = true;
    }
  }

  let game = null, board = null, boardSeconds = -Infinity, drawnAt = -Infinity, played = -1;
  return {group, update(worldJob, here, seconds = 0) {
    const part = worldJob?.open?.parts?.arcade;
    group.visible = !!worldJob?.serviceSheds && part?.on === true &&
      (!here || Math.hypot(here.x - CABINET.x, here.z - CABINET.z) < NEAR);
    if (!group.visible) return;
    const playing = arcadeGame(part.game) ?? FIRST_GAME;
    if (playing !== game) {
      game = playing;
      drawSigns(game);
      boardSeconds = -Infinity;
    }
    if (!screen) return;
    // The board is read again now and then, and at once after a go.
    if (seconds - boardSeconds > BOARD_SECONDS || part.played !== played) {
      board = readBoard(storage ?? browserStorage(), game);
      boardSeconds = seconds;
      played = part.played;
    }
    if (seconds - drawnAt < 1 / SCREEN_FPS) return;
    drawnAt = seconds;
    drawAttract(screen.ctx, board, seconds, {game, screen: gameScreen(game.id)});
    screen.texture.needsUpdate = true;
  }, dispose() {
    for (const geometry of geometries) geometry.dispose();
    for (const made of materials) made.dispose();
    for (const texture of [screen, marquee, door]) texture?.texture.dispose();
  }};
}
