// TIN-TOWN-ARCADE-BACK-ROOM and BACK-ROOM-LOOK: the two pictures of the lean-to behind Odessa's forge, for the look
// judge. In a memory-only tab, the walker goes into the forge by the street door and is placed at the shut back-room
// door (forge-back-room-doorway, the forge's own camera). The walker is then placed inside the back room
// (forge-back-room-inside, the back room's own camera from above the forge). The door stays shut until
// RADIO-ARCADE-TREAT opens it, so the second picture places the feet inside; nothing here opens the door.
// Both pictures go on one review sheet.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {MAX_REVIEW_BYTES} from './review-sheet.mjs';
import {BUILDINGS} from '../../src/world/open/content/buildings.js';
import {pointInBuilding} from '../../src/world/open/building-rule.js';
import {scablandsSurfaceHeightAt} from '../../src/world/scablands-ground.js';
import {pageSource as forge} from './open-forge-shed.mjs';

const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;
const FORGE = BUILDINGS.find(row => row.id === 'forge-shed');
const BACK = FORGE.id + '/back-room';

// Places the walker's feet on the forge's floor, facing north, and lets the room catch up.
const placeFeet = (point, floor) => {
  const duel = window.__qaApp.duel;
  Object.assign(duel.state.fighter, point, {y: floor, groundY: floor, yaw: Math.PI});
  for (let i = 0; i < 30; i++) duel.step(1/120);
};
// The room the walker is in, with the drawn parts each picture needs.
const roomNow = () => {
  const room = window.__render.scene.getObjectByName('forge-shed');
  const seen = name => room?.getObjectByName(name)?.visible === true;
  return {inside: window.__qaApp.duel.state.arena.worldJob.open.parts.buildings?.inside ?? null,
    door: seen('Back room shut door'), cabinet: seen('Sheet-covered cabinet'), roof: seen('Back room roof'),
    forgeRoof: seen('forge-shed/roof')};
};

export async function run(context) {
  const page = (name, ...args) => context.evaluate(forge(name, ...args));
  const wait = (name, ...args) => context.waitFor(forge(name, ...args), name, 90000);
  const settle = () => new Promise(resolve => setTimeout(resolve, 1500));
  await context.navigate('/tools/menu-check.html?flags=hidden-road,scablands-runs,story-choices&harness=look-forge-back-room');
  await wait('ready');
  await page('enter');
  await wait('yard');
  await page('start');
  await wait('racing');
  const street = pointInBuilding(FORGE, [0, FORGE.size[1] / 2 + 1]);
  await page('park', street, scablandsSurfaceHeightAt(street.x, street.z), pointInBuilding(FORGE, FORGE.carBay.at));
  await page('walk', true);
  await wait('inside', FORGE.id, 'day');
  const floor = await context.evaluate(source(() => window.__qaApp.duel.state.fighter.y));
  const shots = [];

  const atDoor = pointInBuilding(FORGE, [0, -1.25]);
  await context.evaluate(source(placeFeet, {x: atDoor.x, z: atDoor.z}, floor));
  const door = await context.evaluate(source(roomNow));
  if (door.inside !== FORGE.id || !door.door || door.forgeRoof) throw Error('At the shut door: ' + JSON.stringify(door));
  await settle();
  shots.push({label: 'The shut door, from the forge',
    path: await context.screenshot('forge-back-room-doorway')});

  const inBack = pointInBuilding(FORGE, [.95, -2.65]);
  await context.evaluate(source(placeFeet, {x: inBack.x, z: inBack.z}, floor));
  const back = await context.evaluate(source(roomNow));
  if (back.inside !== BACK || !back.cabinet || back.roof || back.forgeRoof) throw Error('Inside the back room: ' + JSON.stringify(back));
  await settle();
  shots.push({label: 'Inside the back room',
    path: await context.screenshot('forge-back-room-inside')});

  const sheet = shots.map(async shot => ({label: shot.label,
    uri: 'data:image/png;base64,' + (await readFile(shot.path)).toString('base64')}));
  const jpeg = await context.evaluate(source(async (shots, maxBytes) => {
    const images = await Promise.all(shots.map(async shot => {
      const image = new Image();
      image.src = shot.uri;
      await image.decode();
      return image;
    }));
    const width = 800, height = Math.round(width * images[0].height / images[0].width);
    const canvas = document.createElement('canvas');
    canvas.width = 2 * width;
    canvas.height = height + 32;
    const brush = canvas.getContext('2d');
    brush.fillStyle = '#201e1a';
    brush.fillRect(0, 0, canvas.width, canvas.height);
    brush.font = '18px sans-serif';
    brush.fillStyle = '#fff5de';
    images.forEach((image, i) => {
      brush.fillText(shots[i].label, i * width + 12, 22);
      brush.drawImage(image, i * width, 32, width, height);
    });
    for (const quality of [.88, .78, .68, .58, .48]) {
      const bytes = canvas.toDataURL('image/jpeg', quality).split(',')[1];
      if (bytes.length * 3 / 4 <= maxBytes) return bytes;
    }
    throw Error('The two views exceed the review sheet budget.');
  }, await Promise.all(sheet), MAX_REVIEW_BYTES));
  await writeFile(join(context.outputDir, 'back-room.jpg'), Buffer.from(jpeg, 'base64'));
}
