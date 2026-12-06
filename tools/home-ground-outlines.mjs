// Stage the real Home Ground drawing once, in local coordinates. A home can
// place and rotate these same parts anywhere in its saved plot.
import {writeFileSync} from 'node:fs';
import {Box3, Group, Mesh, Vector3} from 'three';
import {loadGeometry, walkingOutline} from './world-outlines.mjs';
import {createHomeGroundView} from '../src/world/open/looks/home-ground-look.js';
import {newHome} from '../src/world/open/home-rule.js';
import {HOME_BUILDS} from '../src/world/open/content/home-ground.js';

function compact(boxes) {
  for (const axis of [1, 2, 0]) {
    const end = axis+3, others = [0,1,2,3,4,5].filter(i => i !== axis && i !== end);
    boxes.sort((a,b) => {
      for (const i of others) if (a[i] !== b[i]) return a[i]-b[i];
      return a[axis]-b[axis];
    });
    const joined = [];
    for (const box of boxes) {
      const last = joined.at(-1);
      if (last && others.every(i => last[i] === box[i]) && last[end] >= box[axis]) last[end] = Math.max(last[end],box[end]);
      else joined.push(box);
    }
    boxes = joined;
  }
  return boxes;
}

function measure(model, fitJamb) {
  model.updateMatrixWorld(true);
  const boxes = [];
  model.traverseVisible(node => {
    // The chicken run is drawn as wire segments. Measure the wire from its
    // own endpoints, including the ends at either side of its opening.
    if (node.name === 'home-coop-wire') {
      const vertices = node.geometry.attributes.position;
      for (let i = 0; i < vertices.count; i += 2) {
        const a = new Vector3().fromBufferAttribute(vertices,i).applyMatrix4(node.matrixWorld);
        const b = new Vector3().fromBufferAttribute(vertices,i+1).applyMatrix4(node.matrixWorld);
        const endpoints = new Box3().setFromPoints([a,b]);
        boxes.push([...endpoints.min.toArray().map(v => Math.floor(v*1000-.5)),
          ...endpoints.max.toArray().map(v => Math.ceil(v*1000+.5))]);
      }
    }
    if (!node.isMesh || node.userData.walkThrough) return;
    const mesh = new Mesh(node.geometry,node.material);
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(node.matrixWorld); mesh.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(mesh,true);
    // Preserve low floor boards and overhead sheets as such, even while a
    // builder scales a part from the ground to its finished height.
    // A merged roof frame shares a mesh with its posts. Fit its overhead edge
    // vertically too: quantising a lintel down by 25 cm would close a doorway
    // on a gentle slope even when the actual beam clears the walker.
    const cuts = [-.5,.2,1.75,1.9,1.95,2,2.05,2.1,2.15,2.2,2.25,2.5,10];
    for (let k = 1; k < cuts.length; k++) {
      const bottom = cuts[k-1], top = cuts[k];
      const low = Math.max(bottom,bounds.min.y), high = Math.min(top,bounds.max.y);
      if (high <= low) continue;
      const {rows} = walkingOutline(mesh,()=>0,{fitJamb:()=>fitJamb,band:[low,high]});
      for (const [,z,y,x,e,s = z+1,t = y+1] of rows) {
        const b = [Math.max(x/4,bounds.min.x),Math.max(y/4,low),Math.max(z/4,bounds.min.z),
          Math.min(e/4,bounds.max.x),Math.min(t/4,high),Math.min(s/4,bounds.max.z)];
        if (b[3] < b[0] || b[4] <= b[1] || b[5] < b[2]) continue;
        boxes.push(b.map((v,i) => i<3 ? Math.floor(v*1000+1e-6) : Math.ceil(v*1000-1e-6)));
      }
    }
  });
  return compact(boxes).map(box => box.map(mm => mm || 0));
}

export async function homeGroundOutline(inspectDrawing) {
  const pending = [];
  const look = createHomeGroundView({loadAsset(url) { const asset=loadGeometry(url); pending.push(asset); return asset; }});
  const home = newHome('Outlines');
  home.builds = Object.keys(HOME_BUILDS).map((kind,i)=>({kind,i:i*4,j:3,turn:0,stage:4,level:1,litres:0}));
  home.pieces = [{kind:'panel',axis:'x',i:0,j:1,level:2},{kind:'gate',axis:'x',i:4,j:1}];
  home.filter.plan = true;
  home.growth.job = {side:'north',marked:[true,true],cleared:[],fallen:[],seed:29};
  home.boxes = [{i:1,j:1,eggs:0}];
  const state = {on:true};
  const job = {open:{parts:{home:state},world:{seed:29,open:{home},ledger:{marks:[],history:[],obligations:[],words:{}}}}};
  const table = {};
  const record = (name,root,fit = false) => {
    if (!root) throw Error('Missing Home Ground model '+name);
    const model = root.clone(true);
    model.position.set(0,0,0); model.rotation.set(0,0,0); model.scale.set(1,1,1); model.visible=true;
    table[name]=measure(model,fit);
  };
  const meshAtOrigin = node => new Mesh(node.geometry,node.material);
  try {
    look.update(job,null,0);
    await Promise.all(pending);
    const find = name => look.group.getObjectByName(name);
    for (const kind of Object.keys(HOME_BUILDS)) {
      const stages = kind === 'filter' ? find('filter-house').children.slice(0,4) : find('home-'+kind).children.slice(0,4);
      const front = HOME_BUILDS[kind].depth;
      for (const [i,stage] of stages.entries()) record(kind+'/'+(i+1),stage,(x,z) => Math.abs(z-front)<.55);
    }
    inspectDrawing?.(look.group);
    const sand = find('filter-sand'), skin = find('filter-skin');
    // Draw every amount of sand in the same model before measuring it.
    for (let bags=0; bags<=4; bags++) {
      home.filter.bags=bags; home.filter.skin=0; look.update(job,null,0);
      for (const [name,node] of [['sand',sand],['skin',skin]]) {
        const part = new Group(); part.add(node.clone());
        record('filter-'+name+'/'+bags,part);
      }
    }
    const water = new Group(); water.add(find('filter-settlingWater').clone()); record('filter-water',water);
    home.filter.salt=false; look.update(job,null,0);
    const cell = find('salt-cell-and-crank');
    record('filter-cell',cell);
    const salt = new Group(); const sack=find('filter-salt').clone(); sack.visible=true; salt.add(sack);
    record('filter-salt',salt);
    const tap=find('home-filter-tap').clone(true); tap.getObjectByName('filter-stream').visible=false;
    record('filter-tap',tap);
    const tower = home.builds.find(row => row.kind === 'tower');
    tower.level=2; look.update(job,null,0);
    const raised = look.group.children.find(root=>root.name==='home-tower' && root.visible);
    for (const [i,stage] of raised.children.slice(0,4).entries()) record('tower2/'+(i+1),stage);
    const towerBrace = find('home-braced-tower');
    for (const [i,stage] of towerBrace.children.entries()) record('tower-brace/'+(i+1),stage);
    record('panel',meshAtOrigin(find('home-panels')));
    record('panel-post',meshAtOrigin(find('home-panel-posts')));
    const brace = new Group();
    for (const node of look.group.children.filter(n=>n.name==='home-braced-panels')) brace.add(meshAtOrigin(node));
    record('panel-brace',brace);
    const fallen = model => { const pose = new Group(); model.rotation.x = Math.PI/2; model.position.y = .06; pose.add(model); return pose; };
    record('fallen-panel',fallen(meshAtOrigin(find('home-panels'))));
    record('fallen-brace',fallen(brace));
    const gate = find('home-gate'), posts = new Group();
    for (const child of gate.children.filter(node=>node.isMesh)) posts.add(child.clone());
    record('gate-posts',posts,true);
    for (const [i,leaf] of gate.children.filter(node=>node.name==='home-gate-leaf').entries()) record('gate-leaf/'+i,leaf,true);
    record('growth-stake',find('home-grow-weak-fence'));
    record('well',find('home-hand-pump'));
    // Mrs Vane's kiosk beside the gate: its open shape, as the look poses it (the roll-down shutter stands where the counter already does).
    record('vane-kiosk',find('home-vane-kiosk'));
    record('box',find('home-nest-box'));
    record('rising-gate',find('home-rising').children[3]);
    return table;
  } finally { look.dispose(); }
}

export async function writeHomeGround() {
  const table = await homeGroundOutline();
  const text = ['// Generated by node tools/world-outlines.mjs home-ground --write. Local millimetres.',
    '// Each six values give west, bottom, north, east, top, south in the drawing.','export const HOME_WALK = {'];
  for (const [key,boxes] of Object.entries(table)) {
    text.push('  '+JSON.stringify(key)+': [');
    for(let i=0;i<boxes.length;i+=5) text.push('    '+boxes.slice(i,i+5).flat().join(',')+',');
    text.push('  ],');
  }
  text.push('};','');
  writeFileSync(new URL('../src/world/home-walk-outlines.js',import.meta.url),text.join('\n'));
  console.log(Object.values(table).reduce((n,rows)=>n+rows.length,0)+' Home Ground walking boxes');
}
