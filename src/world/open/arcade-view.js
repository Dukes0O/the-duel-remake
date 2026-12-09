// ARCADE-CABINET-1: the arcade cabinets of Tin Town, drawn in code (docs/board/cards/ARCADE-CABINET-1.md and
// docs/ARCADE.md), one for each game in the registry (arcade/registry.js), where its line says it stands. Each is an
// upright cabinet of painted steel and scrap, with its game's name on its lit marquee and its owner's name under it
// (MADE GOOD BY ODESSA), the price on its coin door, a stick and a fire button on its panel, and a screen that plays
// the attract loop: the game's title, how it plays and the price, then its high-score board. They are drawn only while
// the open land's arcade part is on (its switch, and the sheds' outing). A view only reads: it reads each game's board
// from its own storage key and changes nothing.
import * as THREE from 'three';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';
import {pointInBuilding} from './building-rule.js';
import {BUILDINGS} from './content/buildings.js';
import {CABINETS} from './arcade-place.js';
import {arcadeGame} from '../../../arcade/registry.js';
import {readBoard} from '../../arcade/cabinet-rule.js';
import {COLOURS, SCREEN, drawAttract} from '../../arcade/cabinet-draw.js';
import {drawText} from '../../../arcade/kit/letters.js';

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

// One upright cabinet for `game`, standing where `cabinet` says. Its parts go in `geometries` and `materials` so the
// view can let them go.
function buildCabinet(cabinet, game, geometries, materials) {
  const group = new THREE.Group();
  group.name = 'arcade-cabinet/' + game.id;
  const house = BUILDINGS.find(row => row.id === cabinet.house);
  const centre = pointInBuilding(house);
  const floor = (house.floor ?? scablandsSurfaceHeightAt(centre.x, centre.z)) + .055;
  group.position.set(cabinet.x, floor, cabinet.z);
  group.rotation.y = cabinet.heading;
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
  // Across its screen and front to back, whichever way it faces.
  const sideways = Math.abs(Math.sin(cabinet.heading)) > .5;
  const W = (sideways ? cabinet.room.halfZ : cabinet.room.halfX) * 2;
  const D = (sideways ? cabinet.room.halfX : cabinet.room.halfZ) * 2, H = cabinet.room.height;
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
  // The glass stands flat on the upper body's front: tilted, its top half sank behind that front and only the
  // bottom of the screen showed. Its top edge stays under the marquee's hood.
  const glassHeight = W * .74 * SCREEN.height / SCREEN.width * .82;
  const glass = plane(W * .74, glassHeight, lit(screen));
  glass.position.set(0, H - .24 - .02 - glassHeight / 2, D * .12 + .004);
  const sign = plane(W * .96, .2, lit(marquee));
  sign.position.set(0, H - .12, D * .32 + .002);
  const slot = plane(.2, .2, lit(door));
  slot.position.set(0, .52, D / 2 + .003);
  if (marquee) {
    const {ctx, texture, canvas} = marquee;
    const title = game.title.toUpperCase();
    ctx.fillStyle = '#1c120d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const scale = title.length > 13 ? 2 : 3;
    drawText(ctx, title, canvas.width / 2, 14 + (3 - scale) * 4, COLOURS.flame, scale, 'center');
    drawText(ctx, 'MADE GOOD BY ' + game.owner.toUpperCase(), canvas.width / 2, 46, COLOURS.rust, 1, 'center');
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
  return {cabinet, game, group, screen, textures: [screen, marquee, door], board: null, boardSeconds: -Infinity,
    drawnAt: -Infinity};
}

export function createArcadeView({storage} = {}) {
  const group = new THREE.Group();
  group.name = 'arcade-cabinet';
  group.visible = false;
  const geometries = [], materials = [];
  const cabinets = CABINETS.map(cabinet => buildCabinet(cabinet, arcadeGame(cabinet.game), geometries, materials));
  for (const cabinet of cabinets) group.add(cabinet.group);
  let played = -1;
  return {group, update(worldJob, here, seconds = 0) {
    const part = worldJob?.open?.parts?.arcade;
    group.visible = !!worldJob?.serviceSheds && part?.on === true;
    if (!group.visible) return;
    // The boards are read again now and then, and at once after a go.
    const fresh = part.played !== played;
    played = part.played;
    for (const shown of cabinets) {
      // Only the cabinets the land holds under its switches (ARCADE-CABINET-MENDS).
      shown.group.visible = !!part.cabinets?.includes(shown.game.id) &&
        (!here || Math.hypot(here.x - shown.cabinet.x, here.z - shown.cabinet.z) < NEAR);
      if (!shown.group.visible || !shown.screen) continue;
      if (fresh || seconds - shown.boardSeconds > BOARD_SECONDS) {
        shown.board = readBoard(storage ?? browserStorage(), shown.game);
        shown.boardSeconds = seconds;
      }
      if (seconds - shown.drawnAt < 1 / SCREEN_FPS) continue;
      shown.drawnAt = seconds;
      shown.group.userData.page = drawAttract(shown.screen.ctx, shown.board, seconds, shown.game);
      shown.screen.texture.needsUpdate = true;
    }
  }, dispose() {
    for (const geometry of geometries) geometry.dispose();
    for (const made of materials) made.dispose();
    for (const shown of cabinets) for (const texture of shown.textures) texture?.texture.dispose();
  }};
}
