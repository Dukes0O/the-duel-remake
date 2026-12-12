import {writeFileSync} from 'node:fs';
import {Group} from 'three';
import {loadGeometry, walkingOutline} from './world-outlines.mjs';
import {SCABLANDS_ASSETS, MALL_FOUNDATION_DEPTH, removeSandDrifts} from '../src/world/scablands-scene.js';
import {scablandsSurfaceHeightAt as floor} from '../src/world/scablands-ground.js';
import {LAND} from '../src/world/scablands-names.js';
import {createTinTownGate, TIN_TOWN_GATE} from '../src/world/tin-town-gate.js';
import {createTinTownShacks, createTinTownWestEnd} from '../src/world/tin-town-shacks.js';
import {createTinTownYards} from '../src/world/tin-town-yards.js';
import {createWestStreet} from '../src/world/tin-town-street-look.js';
import {createBrandLamps} from '../src/world/brand-lamps.js';
import {NIGHT_1_SITES} from '../src/world/jobs/night-1.js';
import {createForge} from '../src/world/forge-look.js';
import {createBuildingView} from '../src/world/open/building-view.js';
import {BUILDINGS} from '../src/world/open/content/buildings.js';
import {SERVICE_LANDMARKS} from '../src/world/open/building-rule.js';
import {makeDryPumpLook} from '../src/world/open/looks/dry-pump-look.js';
import {marketStall, wreckageGate, paintedSign, lookoutHeap} from '../src/world/open/sign-view.js';
import {marketPitchPosition} from '../src/world/open/content/market-day-places.js';
import {tollPlace, TOLL_GATE} from '../src/world/open/content/mall-road-toll-places.js';
import {createMissionBoardView} from '../src/world/open/mission-board-view.js';

// Join equal x spans first in y, then in z. The boxes cover exactly the
// occupied quarter-metre cells; a hole in a panel or furniture stays open.
export function compactWalkRows(rows) {
  function join(boxes, axis) {
    const end = axis + 3;
    const others = [1, 2, 3, 4, 5, 6].filter(i => i !== axis && i !== end);
    const compare = (a, b) => {
      for (const i of others) if (a[i] !== b[i]) return a[i] - b[i];
      return a[axis] - b[axis];
    };
    const result = [];
    for (const box of boxes.sort((a,b) => a[0].localeCompare(b[0]) || compare(a,b))) {
      const prev = result.at(-1);
      if (prev && prev[0] === box[0] && prev[end] === box[axis] && others.every(i => prev[i] === box[i]))
        prev[end] = box[end];
      else result.push(box);
    }
    return result;
  }
  return join(join(rows.map(([state,z,y,west,east,south = z+1,top = y+1]) => [state,west,y,z,east,top,south]), 2), 3);
}

const place = (node, at) => node.position.set(at.x, floor(at.x, at.z), at.z);

export async function cutTinTown() {
  const group = new Group();
  const add = (node, state) => { node.userData.walkState = state; group.add(node); };
  for (const [id, asset, state] of [['tin-town', 'tintown', 'town'], ['dead-mall', 'mall', 'mall']]) {
    const model = (await loadGeometry(SCABLANDS_ASSETS[asset])).scene;
    if (id === 'dead-mall') removeSandDrifts(model);
    model.traverse(node => {
      if (/patched-washing-cloth/.test(node.name)) node.userData.walkThrough = 'washing cloth';
    });
    place(model, LAND.place(id));
    if (id === 'dead-mall') model.position.y -= MALL_FOUNDATION_DEPTH;
    model.rotation.y = (LAND.table.findIndex(p => p.id === id) % 4) * Math.PI / 2;
    add(model, state);
  }
  const shacks = createTinTownShacks(BUILDINGS.map(row => row.shell));
  add(shacks, 'town');
  const westEnd = createTinTownWestEnd();
  add(westEnd, 'town');
  // The yards' scrap is walked round; their trodden paths are paint on the ground.
  const yards = createTinTownYards();
  add(yards, 'town');
  // West Street's market: walked round; the washing on its lines hangs over a person's head.
  const street = createWestStreet();
  add(street, 'town');
  const gate = createTinTownGate({ground: floor(TIN_TOWN_GATE.x, TIN_TOWN_GATE.z)});
  add(gate, 'town');
  const forge = createForge({heightAt: floor});
  add(forge.group, 'town');
  const nightOne = createBrandLamps(), nightTwo = createBrandLamps();
  const step = {id: 'light-gate', places: [NIGHT_1_SITES.lamp]};
  const job = {steps: [step], stepIndex: 0, stepState: {}};
  nightOne.update({job, definition: {steps: [step]}, night1: {lamps: {}}});
  nightTwo.update({job, night2: {lamps: {}}});
  group.add(nightOne.group, nightTwo.group);
  const rooms = createBuildingView();
  rooms.group.visible = true;
  add(rooms.group, 'rooms');
  for (const mark of SERVICE_LANDMARKS) {
    const sign = paintedSign(mark);
    place(sign, mark); sign.position.y += mark.height;
    add(sign, 'room-signs');
  }
  const board = createMissionBoardView();
  board.update({open: {parts: {missionBoard: {on: true}}, world: {}}}, null, 0);
  add(board.group, 'mission-board');

  for (const pitch of ['gate', 'beside-the-gate', 'the-pump', 'the-sunny-wall', 'the-forge-wall', 'bess-shed', 'news']) {
    for (const stake of ['gate', 'news'].includes(pitch) ? [false] : [true, false]) {
      const shop = marketStall(pitch, 0, stake);
      place(shop, marketPitchPosition(pitch));
      add(shop, (stake ? 'stake/' : 'stall/') + pitch);
    }
  }
  const mallProps = makeDryPumpLook(new Group()).roots[0];
  add(mallProps, 'dry-pump');
  const toll = wreckageGate();
  toll.pivot.userData.walkState = 'toll/closed';
  const openPole = toll.pivot.clone(true);
  openPole.rotation.z = 1.38;
  openPole.userData.walkState = 'toll/open';
  toll.pivot.parent.add(openPole);
  add(toll.root, 'toll');
  const buggy = lookoutHeap(tollPlace([TOLL_GATE, 'buggy']));
  buggy.scale.set(.65, .4, .85); buggy.rotation.z = .42;
  add(buggy, 'toll/buggy');

  // A parked crane carries no pot. Its parked hook is above the walking band.
  // Hidden paper copies on the board and glow effects are presentation only.
  forge.group.children.find(node => !node.visible && node.name === "Cinder's ember pot, off the car")?.removeFromParent();
  board.group.getObjectByName('loose-note-presentation')?.removeFromParent();
  const heights = new Map();
  const ground = (x,z) => {
    const key = x + ',' + z;
    if (!heights.has(key)) heights.set(key, floor(x,z));
    return heights.get(key);
  };
  const {rows, exceptions} = walkingOutline(group, ground, {fitJamb: (mesh, state) =>
    mesh.parent?.userData.doorPanel || state === 'forge-shed' &&
      /^(Back room |Sheet-covered cabinet)/.test(mesh.parent?.name ?? '') ||
    state === 'dry-pump' && mesh.name.startsWith('dry-pump/') ||
    state === 'mall' && /half-buried-mall-front-wall|mall-perimeter-pier/.test(mesh.name)});
  nightOne.dispose(); nightTwo.dispose(); rooms.dispose(); board.dispose(); forge.dispose(); gate.userData.dispose(); shacks.userData.dispose(); westEnd.userData.dispose(); yards.userData.dispose(); street.userData.dispose();
  return {boxes: compactWalkRows(rows), exceptions};
}

export async function writeTinTown() {
  const {boxes} = await cutTinTown();
  // Store a name once for every group of cells from the same story state.
  const groups = new Map();
  for (const box of boxes) {
    if (!groups.has(box[0])) groups.set(box[0], []);
    groups.get(box[0]).push(box);
  }
  const source = ['// Generated by node tools/world-outlines.mjs tin-town --write. Quarter metres.',
    '// Each box is west, bottom, north, east, top, south. Upper ends are exclusive.',
    'export const TIN_TOWN_WALK = [];', 'function add(state, cells) {',
    '  for (let i = 0; i < cells.length; i += 6) TIN_TOWN_WALK.push([state, ...cells.slice(i, i + 6)]);', '}'];
  for (const [state, list] of groups) {
    source.push('add(' + JSON.stringify(state) + ', [');
    for (let i = 0; i < list.length; i += 4)
      source.push('  ' + list.slice(i, i + 4).map(b => b.slice(1).join(',')).join(', ') + ',');
    source.push(']);');
  }
  writeFileSync(new URL('../src/world/tin-town-walk-outlines.js', import.meta.url), source.join('\n') + '\n');
  console.log(boxes.length + ' walking boxes in ' + groups.size + ' visibility states.');
}
