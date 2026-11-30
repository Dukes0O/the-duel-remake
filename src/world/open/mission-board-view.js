// The rules card reuses the news board until MISSION-BOARD-LOOK replaces its look.
import * as THREE from 'three';
import {newsBoardModel, newsTexture} from './looks/home-ground-look.js';
import {BOARD_PLACE} from '../../story/mission-board-places.js';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';
export function createMissionBoardView({course} = {}) {
  if (course && !course.def?.scablands) return null;
  const geometries = [], keep = geometry => { geometries.push(geometry); return geometry; };
  const post = new THREE.MeshStandardMaterial({color: 0x514634, roughness: .85});
  const plate = newsTexture(false, true); plate.write();
  const face = new THREE.MeshStandardMaterial({color: 0xffffff, map: plate.texture, roughness: .7, metalness: .1});
  const stake = keep(new THREE.BoxGeometry(.12, 1.3, .12).translate(0, .65, 0));
  const group = newsBoardModel(stake, post, face, keep); group.name = 'tin-town-mission-board'; group.visible = false;
  return {group, update(worldJob, here, seconds, drawnShift) {
    group.visible = worldJob?.open?.parts.missionBoard?.on === true;
    if (group.visible) group.position.set(BOARD_PLACE.x,
      scablandsSurfaceHeightAt(BOARD_PLACE.x, BOARD_PLACE.z) + (drawnShift?.(BOARD_PLACE.x, BOARD_PLACE.z) ?? 0), BOARD_PLACE.z);
  }, dispose() { for (const geometry of geometries) geometry.dispose(); plate.texture?.dispose(); post.dispose(); face.dispose(); }};
}
