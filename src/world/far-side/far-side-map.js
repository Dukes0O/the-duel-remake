// FAR-REGION, slice 2: the small map in the Far Side. Drawing only (on the small map's canvas); nothing here changes a job.
//
// The Scablands' small map is drawn from its picture of the Scablands, and the Far Side lies outside that picture, so in the
// Far Side the small map was black (the first look). There the small map draws this instead (src/world/world-hud.js): the
// valley round the car at the Scablands map's own scale, north at the top, from the same data the driving reads (far-side-
// land.js): the Teeth round the valley, the Long Bottom's mud, the river and the Top Pond, the track, the mill's buildings, the
// places by name, the bore back to the Scablands, the job's place if it has one, and the car's arrow.
import {FAR_JOIN} from './far-side-join.js';
import {FAR_PLACES, FAR_RIVER, FAR_TRACK, FAR_LAND, LONG_BOTTOM, onTheTeeth} from './far-side-land.js';
import {FAR_KIT} from './far-side-kit.js';
import {FAR_SIDE_REGION, inFarSide} from './far-side-region.js';
import {SMALL_MAP, drawCarArrow, drawTargetMark, edgeMarker, smallView, toScreen} from '../scablands-map.js';

const ORIGIN = FAR_SIDE_REGION.origin;
const INK = Object.freeze({teeth: '#2a2723', teethEdge: '#4a453c', meadow: '#34452c', mud: '#4a3a29', water: '#6f8f94',
  waterEdge: '#2a3a3c', track: '#d9c9a1', trackEdge: '#17150f', building: '#cfc3a4', tunnel: '#a39877', pale: '#f2e9d0',
  mute: '#cfc3a4', halo: '#15120ed9', gold: '#ffce75'});
const FONT = "'Segoe UI', Arial, sans-serif";
// The names the map writes for the places (the story's, docs/story/the-far-side.md).
export const FAR_MAP_NAMES = Object.freeze({'far-portal': 'THE TUNNEL', 'highwater-mill': 'HIGHWATER MILL',
  'long-bottom': 'THE LONG BOTTOM', 'top-pond': 'THE TOP POND', 'low-road': 'THE LOW ROAD'});
const BUILDINGS = new Set(['highwater-mill', 'highwater-house', 'highwater-barn']);
// The small map's width in metres (the Scablands' shows 2500) and its scale bar.
export const FAR_MAP_METRES = 1000, FAR_MAP_BAR = 200;

/** True when the small map should draw the Far Side: a course with it open, and the car in it. */
export const atFarSide = (course, car) => course?.farSide === true && Number.isFinite(car?.x) && Number.isFinite(car?.z) && inFarSide(car.x, car.z);

// The valley floor's edge, where the Teeth begin: found once, by walking out from the valley's middle in every direction.
let floorEdge = null;
export function farFloorEdge() {
  if (floorEdge) return floorEdge;
  const middle = {x: 40, z: 0}, found = [];
  for (let i = 0; i < 180; i++) {
    const angle = i / 180 * Math.PI * 2, dx = Math.cos(angle), dz = Math.sin(angle);
    let reach = 0;
    while (reach < 1200 && !onTheTeeth(middle.x + dx * reach, middle.z + dz * reach)) reach += 4;
    found.push(Object.freeze({x: middle.x + dx * reach, z: middle.z + dz * reach}));
  }
  return (floorEdge = Object.freeze(found));
}

function text(ctx, string, x, y, {size = 13, colour = INK.pale, align = 'center'} = {}) {
  ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, size / 3.2); ctx.strokeStyle = INK.halo; ctx.strokeText(string, x, y);
  ctx.fillStyle = colour; ctx.fillText(string, x, y);
}

/**
 * Draws the Far Side's small map for `frame` (src/world/world-hud.js worldMapFrame: the car, world metres and heading, and the
 * job's place if any). Returns the job's place as the Scablands' small map does: on the map or on its edge, or null.
 */
export function drawFarSideMap(ctx, frame, {width = SMALL_MAP.width, height = SMALL_MAP.height} = {}) {
  const {car, target} = frame, view = smallView(car, {width, height, metresAcross: FAR_MAP_METRES});
  const at = (x, z) => toScreen(view, x + ORIGIN.x, z + ORIGIN.z);
  const line = (points, close = false) => {
    ctx.beginPath();
    points.forEach((point, index) => { const p = at(point.x, point.z); if (index) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
    if (close) ctx.closePath();
  };
  const metres = value => value * view.scale;
  ctx.save();
  // The Teeth all round, and the valley's floor inside them.
  ctx.fillStyle = INK.teeth; ctx.fillRect(0, 0, width, height);
  line(farFloorEdge(), true); ctx.fillStyle = INK.meadow; ctx.fill();
  ctx.strokeStyle = INK.teethEdge; ctx.lineWidth = 2; ctx.stroke();
  // The Long Bottom's mud.
  const bottom = at(LONG_BOTTOM.x, LONG_BOTTOM.z);
  ctx.beginPath(); ctx.ellipse(bottom.x, bottom.y, metres(LONG_BOTTOM.along), metres(LONG_BOTTOM.across), LONG_BOTTOM.angle, 0, Math.PI * 2);
  ctx.fillStyle = INK.mud; ctx.fill();
  // The river and the Top Pond.
  ctx.lineJoin = ctx.lineCap = 'round';
  line(FAR_RIVER.points); ctx.strokeStyle = INK.waterEdge; ctx.lineWidth = Math.max(5, metres(FAR_LAND.riverHalfWidth * 2) + 2); ctx.stroke();
  ctx.strokeStyle = INK.water; ctx.lineWidth = Math.max(3, metres(FAR_LAND.riverHalfWidth * 2)); ctx.stroke();
  const pond = FAR_PLACES.find(place => place.id === 'top-pond'), pondAt = at(pond.x, pond.z);
  ctx.beginPath(); ctx.arc(pondAt.x, pondAt.y, Math.max(5, metres(FAR_LAND.pondBasin)), 0, Math.PI * 2);
  ctx.fillStyle = INK.water; ctx.fill(); ctx.strokeStyle = INK.waterEdge; ctx.lineWidth = 1.5; ctx.stroke();
  // The bore back to the Scablands: dashed, from the mouth into the Teeth.
  const mouth = at(FAR_JOIN.farSide.mouth.x - ORIGIN.x, FAR_JOIN.farSide.mouth.z - ORIGIN.z);
  const end = at(FAR_JOIN.farSide.end.x - ORIGIN.x, FAR_JOIN.farSide.end.z - ORIGIN.z);
  ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(mouth.x, mouth.y); ctx.lineTo(end.x, end.y);
  ctx.strokeStyle = INK.tunnel; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
  // The track.
  line(FAR_TRACK.points); ctx.strokeStyle = INK.trackEdge; ctx.lineWidth = 6.5; ctx.stroke();
  ctx.strokeStyle = INK.track; ctx.lineWidth = 3.2; ctx.stroke();
  // The mill, its house and its barn.
  ctx.fillStyle = INK.building;
  for (const item of FAR_KIT) {
    if (!BUILDINGS.has(item.part)) continue;
    const p = at(item.x, item.z), side = Math.max(4, metres(12));
    ctx.fillRect(p.x - side / 2, p.y - side / 2, side, side);
  }
  // The places by name, clear of the car, the corners' writing and each other: each name takes the first of four spots
  // round its place that is free, or is left out.
  const taken = [{x: width / 2 - 30, y: height / 2 - 24, w: 60, h: 48}, {x: 0, y: 0, w: width, h: 28},
    {x: 0, y: height - 30, w: FAR_MAP_BAR * view.scale + 70, h: 30}, {x: width - 36, y: 8, w: 30, h: 28}];
  const free = box => box.x >= 2 && box.y >= 2 && box.x + box.w <= width - 2 && box.y + box.h <= height - 2 &&
    taken.every(other => box.x + box.w < other.x || other.x + other.w < box.x || box.y + box.h < other.y || other.y + other.h < box.y);
  ctx.font = `bold 12px ${FONT}`;
  for (const [id, name] of Object.entries(FAR_MAP_NAMES)) {
    const place = FAR_PLACES.find(row => row.id === id), p = at(place.x, place.z), w = ctx.measureText(name).width + 6, h = 15;
    const spots = [[p.x - w / 2, p.y + 8], [p.x - w / 2, p.y - 8 - h], [p.x + 9, p.y - h / 2], [p.x - 9 - w, p.y - h / 2]];
    const box = spots.map(([x, y]) => ({x, y, w, h})).find(free);
    if (!box) continue;
    taken.push(box);
    text(ctx, name, box.x + w / 2, box.y + h / 2, {size: 12, colour: id === 'far-portal' ? INK.mute : INK.pale});
  }
  // The job's place, then the car.
  let marker = null;
  if (target && Number.isFinite(target.x) && Number.isFinite(target.z)) {
    marker = edgeMarker(view, target, car);
    if (marker.onMap) drawTargetMark(ctx, marker.x, marker.y, 10);
  }
  const carAt = toScreen(view, car.x, car.z);
  drawCarArrow(ctx, carAt.x, carAt.y, car.heading ?? 0, 13);
  // North and the scale: the valley is small, so the map shows it closer than the Scablands' and its bar is 200 m.
  const bar = FAR_MAP_BAR * view.scale;
  ctx.fillStyle = '#14120ecc'; ctx.fillRect(7, height - 26, bar + 60, 20);
  ctx.strokeStyle = INK.pale; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(14, height - 12); ctx.lineTo(14 + bar, height - 12); ctx.stroke();
  text(ctx, `${FAR_MAP_BAR} m`, 14 + bar + 8, height - 16, {size: 12, align: 'left'});
  text(ctx, 'N', width - 22, 22, {size: 13, colour: INK.mute});
  text(ctx, 'THE FAR SIDE', width / 2, 16, {size: 12, colour: INK.gold});
  ctx.restore();
  return marker;
}
