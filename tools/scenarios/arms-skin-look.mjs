// PEOPLE-ARMS-SKIN: photographs each crew member's first-person hands at the game's own size (1280 by 720),
// round the hammer and round the ember pot, with the game's lights, sky and camera. It also records where the
// right hand lies in each frame, so a close crop of the back of the hand can be cut from the same picture.
// ARMS_SKIN_CREW=rook,nell (default: all eight). ARMS_SKIN_LABEL names the set (default: rebuilt).
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {night1Job, NIGHT_1_SITES} from '../../src/world/jobs/night-1.js';
import {newWorld} from '../../src/world/open/open-record.js';
import {beginOpenLand} from '../../src/world/open/open-land.js';
import {pageFunctions as yard} from './everburn-job2.mjs';
import {crewBody, registration} from '../blender/people-arm-skin.mjs';

const CREW = ['rook', 'cinder', 'dune', 'tusk', 'wren', 'jax', 'nell', 'odessa'];
const ITEMS = ['hammer', 'ember-pot'];
const first = NIGHT_1_SITES.home.position;
const at = {x:first.x, y:first.y, z:first.z - 6};
const script = (fn, ...args) => '('+fn.toString()+')(...'+JSON.stringify(args)+')';

function prepareCamera(at, open) {
  const app = window.__qaApp, s = app.duel.state;
  if (!window.name.startsWith('__duel_qa_tab_v2:') || !Object.getOwnPropertyDescriptor(window,'localStorage')?.value)
    throw Error('Memory-only tab required');
  app.stop();
  const w = s.arena.worldJob;
  window.armsLook = {at, night1:w.night1, open, w, app, s, api:window.__render};
  app.setFootCamera('first-person');
  Object.assign(s, {onFoot:true, paused:false});
  w.job.stepState = {};
  w.night1.route = 'boneyard';
  w.night1.camera = null;
}

// The same released poses the hand stand uses for these two items, belt off.
function setPose(crewId, item) {
  const q = window.armsLook, {w, s, app, at} = q, f = s.fighter;
  w.night1 = q.night1; w.night2 = null; w.open = null; w.storyPeople = [];
  w.night1.camera = null; w.storySpeaker = null;
  s.onFoot = true; s.stageTimeSec = 12.25;
  Object.assign(f, at, {groundY:at.y, yaw:0, pitch:-.17, speed:0, crewId, knockedDown:false, knockdownDuration:1,
    knockdownRemaining:1, verticalSpeed:0, airHeight:0, locomotion:'idle', presentation:null});
  Object.assign(s.footWeapons, {selected:'rpg', ammo:3, serial:0, repairing:false, nextFireAt:0, lastFireAt:undefined});
  s.fighterInput = {};
  app.inspectionCamera = null;
  if (item === 'ember-pot') {
    w.job.stepIndex = w.job.steps.findIndex(row => row.id === 'walk-hearth');
    w.job.stepState = {brandsUsed:1, brandSeconds:30};
  } else {
    w.night1 = null;
    w.job.stepIndex = w.job.steps.findIndex(row => row.id === 'wash-home');
    w.job.stepState = {};
    f.x += 10;
    w.open = q.open; w.open.parts.home = {on:true, tool:'hammer', strike:.25};
    s.footWeapons.selected = 'hammer';
  }
  q.item = item;
}

function ready(crewId) {
  const q = window.armsLook, {api, item} = q;
  api.renderFrame();
  const group = api.scene.getObjectByName('First-person hands and gear');
  if (group?.userData.loadError || group?.userData.loadErrors?.length)
    throw Error(JSON.stringify(group.userData.loadError || group.userData.loadErrors));
  return !!group && group.visible && group.userData.assetStatus === 'ready' &&
    group.userData.presentation.weapon === item && group.userData.presentation.crewId === crewId;
}

function photograph(crewId) {
  const q = window.armsLook, {api} = q, {camera, scene, renderer} = api;
  api.renderFrame();
  const group = api.scene.getObjectByName('First-person hands and gear');
  let hand = null;
  group.traverseVisible(n => { if (n.isSkinnedMesh && n.skeleton.bones.some(b => b.name === 'wrist_R')) hand = n; });
  if (!hand) throw Error(crewId+': no visible bound hand mesh');
  if (hand.userData.crewPhoto !== crewId) throw Error('The game selected '+crewId+' but loaded '+hand.userData.crewPhoto);
  const target = renderer.getRenderTarget();
  renderer.setRenderTarget(null);
  renderer.clear(); renderer.render(scene, camera);
  const view = renderer.domElement;
  const png = view.toDataURL('image/png').split(',')[1];
  // The colour of the bare skin as drawn: a second draw marks which pixels show the skin part of the picture.
  const read = () => {
    const c = document.createElement('canvas'); c.width = view.width; c.height = view.height;
    const g = c.getContext('2d', {willReadFrequently:true}); g.drawImage(view, 0, 0);
    return g.getImageData(0, 0, c.width, c.height).data;
  };
  const actual = read(), original = hand.material, marker = original.clone(), bare = crewId === 'rook';
  marker.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>',
      'bool skin = (vMapUv.x < .75 && vMapUv.y < .625)'+(bare ? ' || (vMapUv.x >= .75 && vMapUv.y < .375)' : '')+
      '; gl_FragColor = skin ? vec4(1., 0., 1., 1.) : vec4(0., 1., 0., 1.);');
  };
  marker.customProgramCacheKey = () => 'arms-skin-marker-'+bare;
  let skin = null;
  try {
    hand.material = marker;
    renderer.clear(); renderer.render(scene, camera);
    const marks = read(), sum = [0, 0, 0]; let count = 0;
    for (let k = 0; k < marks.length; k += 4) if (marks[k] > 250 && marks[k + 1] < 5 && marks[k + 2] > 250) {
      for (let c = 0; c < 3; c++) sum[c] += actual[k + c]; count++;
    }
    if (count) skin = {pixels:count, rgb:sum.map(v => Math.round(v / count))};
  } finally {
    hand.material = original; marker.dispose();
    renderer.setRenderTarget(target);
  }
  // Where the right hand's wrist, knuckles and fingertips fall in the frame.
  const box = [Infinity, Infinity, -Infinity, -Infinity], v = camera.position.clone();
  for (const bone of hand.skeleton.bones) {
    if (!/^(wrist_R|finger_[a-z]+_[0-2]_R)$/.test(bone.name)) continue;
    bone.getWorldPosition(v).project(camera);
    const x = (v.x + 1) / 2 * view.width, y = (1 - v.y) / 2 * view.height;
    box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y);
  }
  return {png, width:view.width, height:view.height, hand:box.map(n => Math.round(n)), skin};
}

// The rebuilt crew body in the same scene and light, seen face on from 0.6 m: the mean colour of the pixels that
// show its face (the `skin` box on the crew photograph), and a picture of the face and arm for the sheet.
async function photographBody(bytes, reg) {
  const q = window.armsLook, {scene, camera, renderer} = q.api, {GLTFLoader} = window.P4KitsQa;
  const array = Uint8Array.from(atob(bytes), value => value.charCodeAt(0));
  const {scene: body} = await new GLTFLoader().parseAsync(array.buffer, '');
  const meshes = [];
  body.traverse(node => { if (node.isSkinnedMesh) { node.visible = node.userData.lod === 'near'; if (node.visible) meshes.push(node); } });
  if (meshes.length !== 1) throw Error('Expected one near crew body');
  const mesh = meshes[0], original = mesh.material, marker = original.clone();
  const scale = reg.height / (reg.sole - reg.crown), [left, top, right, bottom] = reg.regions.skin;
  marker.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 sourcePoint; varying float facing;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nsourcePoint = position; facing = normal.z;');
    shader.fragmentShader = 'varying vec3 sourcePoint; varying float facing;\n'+shader.fragmentShader.replace('#include <dithering_fragment>',
      'vec2 photo = vec2('+reg.center+'. + sourcePoint.x/'+scale+', '+reg.sole+'. - sourcePoint.y/'+scale+');'+
      'bool skin = facing > .10 && photo.x >= '+left+'. && photo.x < '+right+'. && photo.y >= '+top+'. && photo.y < '+bottom+'.;'+
      'gl_FragColor = skin ? vec4(1., 0., 1., 1.) : vec4(0., 1., 0., 1.);');
  };
  marker.customProgramCacheKey = () => 'arms-skin-body-face';
  const saved = {position:camera.position.clone(), rotation:camera.quaternion.clone(), fov:camera.fov};
  const group = scene.getObjectByName('First-person hands and gear'), groupVisible = group?.visible;
  const fighters = scene.getObjectByName('Rigged on-foot fighters'), fightersVisible = fighters?.visible;
  const target = renderer.getRenderTarget(), view = renderer.domElement;
  const read = () => {
    const c = document.createElement('canvas'); c.width = view.width; c.height = view.height;
    const g = c.getContext('2d', {willReadFrequently:true}); g.drawImage(view, 0, 0);
    return {data:g.getImageData(0, 0, c.width, c.height).data, url:c.toDataURL('image/png').split(',')[1]};
  };
  try {
    if (group) group.visible = false;
    if (fighters) fighters.visible = false;
    body.position.set(q.at.x, q.at.y, q.at.z); scene.add(body); body.updateMatrixWorld(true);
    const face = mesh.localToWorld(camera.position.clone().set(0, (reg.sole - (top + bottom) / 2) * scale, 0));
    camera.position.copy(face); camera.position.z += .6; camera.position.y -= .12;
    camera.lookAt(face.x, face.y - .18, face.z); camera.fov = 48; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, camera);
    const shot = read();
    mesh.material = marker; renderer.clear(); renderer.render(scene, camera);
    const marks = read().data, sum = [0, 0, 0]; let count = 0;
    for (let k = 0; k < marks.length; k += 4) if (marks[k] > 250 && marks[k + 1] < 5 && marks[k + 2] > 250) {
      for (let c = 0; c < 3; c++) sum[c] += shot.data[k + c]; count++;
    }
    if (count < 50) throw Error('Too few face pixels on the rebuilt body ('+count+')');
    return {png:shot.url, face:{pixels:count, rgb:sum.map(v => Math.round(v / count))}};
  } finally {
    mesh.material = original; body.removeFromParent(); marker.dispose();
    if (group) group.visible = groupVisible;
    if (fighters) fighters.visible = fightersVisible;
    camera.position.copy(saved.position); camera.quaternion.copy(saved.rotation); camera.fov = saved.fov;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); renderer.setRenderTarget(target);
  }
}

export async function run(context) {
  const crew = (process.env.ARMS_SKIN_CREW ?? CREW.join(',')).split(',').map(id => id.trim()).filter(Boolean);
  for (const id of crew) if (!CREW.includes(id)) throw Error('Unknown crew member: '+id);
  const label = process.env.ARMS_SKIN_LABEL ?? 'rebuilt';
  if (!/^[a-z]+$/.test(label)) throw Error('ARMS_SKIN_LABEL is one plain word');
  const call = (fn, ...args) => context.evaluate(script(fn, ...args));
  await context.command('Emulation.setDeviceMetricsOverride', {width:1280, height:720, deviceScaleFactor:1, mobile:false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-everburn,story-choices,warlord-cards&harness=story-people&p4-kits-native=1');
  await context.waitFor("window.__qaApp?.visualReady && window.__render && document.querySelector('#graphics-quality') && document.querySelector('#wasteland-visit')", 'memory-only game menu', 90000);
  await call(yard.prepare);
  await context.waitFor(script(yard.yard), 'yard', 60000);
  const job = night1Job(29);
  const start = job.steps.find(s => s.id === 'walk-hearth');
  Object.assign(start, {carStart:{x:at.x+12, z:at.z-10, heading:0}, footStart:{...at, heading:0}});
  job.steps = [start, ...job.steps.filter(s => s !== start)];
  await call(job => { if (!window.__qaApp._startArenaFight({venueId:'scablands', mode:'world-job', opponents:0, job})) throw Error('World job did not start'); }, job);
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.status==='racing' && window.__qaApp.duel.state.fighter && window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus==='ready'", 'on foot in the Scablands', 120000);
  await call(prepareCamera, at, beginOpenLand({open:{world:newWorld({seed:29})}}));
  const report = {label, frames:[]};
  for (const id of crew) for (const item of ITEMS) {
    await call(setPose, id, item);
    await context.waitFor(script(ready, id), id+' / '+item, 30000);
    // Two settled frames, so the hand is drawn with its texture decoded.
    await new Promise(resolve => setTimeout(resolve, 400));
    await call(ready, id);
    const shot = await call(photograph, id);
    if (shot.width !== 1280 || shot.height !== 720) throw Error('The game drew '+shot.width+' by '+shot.height+', not 1280 by 720');
    const path = join(context.outputDir, id+'-'+item+'-'+label+'.png');
    await writeFile(path, Buffer.from(shot.png, 'base64'));
    context.screenshots.push(path);
    report.frames.push({crew:id, item, file:path, hand:shot.hand, skin:shot.skin});
    console.log(id+' / '+item+': hand at '+shot.hand.join(',')+'; skin '+JSON.stringify(shot.skin));
    if (item === ITEMS[ITEMS.length - 1]) {
      const reg = registration(id);
      const body = await call(photographBody, crewBody(id, reg).toString('base64'), reg);
      const bodyPath = join(context.outputDir, id+'-body-'+label+'.png');
      await writeFile(bodyPath, Buffer.from(body.png, 'base64'));
      const hands = report.frames.filter(f => f.crew === id && f.skin);
      const handRgb = [0, 1, 2].map(c => Math.round(hands.reduce((s, f) => s + f.skin.rgb[c] * f.skin.pixels, 0) /
        hands.reduce((s, f) => s + f.skin.pixels, 0)));
      const difference = handRgb.map((v, c) => v - body.face.rgb[c]);
      report.sameLight ??= {};
      report.sameLight[id] = {bodyFace:body.face, handSkin:handRgb, difference};
      console.log(id+': body face '+body.face.rgb.join(',')+', hand skin '+handRgb.join(',')+', difference '+difference.join(','));
    }
  }
  await writeFile(join(context.outputDir, 'frames-'+label+'.json'), JSON.stringify(report, null, 2)+'\n');
}
