import {Group,Matrix4,Mesh} from 'three';
import {loadGeometry} from './world-outlines.mjs';
import {loadHeroVehicle} from '../src/hero-vehicle.js';
import {createVehicleAssets} from '../src/vehicle-assets.js';
import {SCABLANDS_ASSETS} from '../src/world/scablands-scene.js';
import {scablandsSurfaceHeightAt as surface} from '../src/world/scablands-ground.js';
import {LAND} from '../src/world/scablands-names.js';
import {FLAG_WHERE} from '../src/world/open/content/somebody-elses-flag-places.js';
import {TIMBER} from '../src/world/open/content/home-timber.js';
import {installSiteGround} from '../src/world/open/site-ground.js';
import {raidNestPlaces} from '../src/world/open/home-raidout-rule.js';
import {lookoutHeap} from '../src/world/open/sign-view.js';
import {createFlagSiteView} from '../src/world/open/looks/somebody-elses-flag-look.js';
import {createHaulerLook} from '../src/world/open/looks/stranded-hauler-look.js';
import {buildRatsNest} from '../src/world/open/looks/rats-nest-look.js';
import {createHomeRaidersLook} from '../src/world/open/looks/home-raiders-look.js';
import {createHomeMuleLook} from '../src/world/open/looks/home-mule-look.js';
import {buildSawpit,SAWPIT_KIT} from '../src/world/open/looks/home-timber-look.js';

const zero = {x:0,y:0,z:0};
const level = () => 0;

function cutFlag(rows,measure) {
  const site=createFlagSiteView(), at=LAND.at(...FLAG_WHERE);
  for(const [key,z] of [['flag-drill',0],['flag-table',22]]) {
    const selected=new Group();
    site.group.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const part=key==='flag-drill' ? mesh.name==='White drill tower leg' || mesh.name==='Drill tower crossbar' :
        ['Miss Pell folding table','Forms under a stone','The stone on the forms'].includes(mesh.name);
      if(part)selected.add(mesh.clone());
    });
    const y=surface(at.x,at.z+z);
    rows[key]=measure(selected,{x:0,y,z},(dx,dz)=>surface(at.x+dx,at.z+z+dz)-y);
  }
  site.dispose();
}

function cutHauler(rows,measure) {
  const look=createHaulerLook();
  const {truck,cart,bonnet,shaft,tyres,fresh,tools}=look.parts;
  const cut=(name,scene) => {const result=measure(scene,zero,level);if(result.length)rows[name]=result;};
  for(const part of [cart,bonnet,shaft,...tyres,fresh,tools])part.visible=false;
  cut('hauler/body',truck);
  for(const [key,part] of [['cart',cart],['bonnet',bonnet],['patch',fresh],['tools',tools]]) {
    part.visible=true;
    cut('hauler/'+key,part);
    if(part===bonnet){part.rotation.x=-.9;cut('hauler/raised',part);}
    part.visible=false;
  }
  shaft.visible=true;
  // The shaft moves between 40 and 65 cm. Cut at its lower pose and translate with it.
  shaft.position.y=.4;
  cut('hauler/shaft',shaft);
  tyres.forEach((tyre,i)=>{tyre.visible=true;cut('hauler/tyre/'+i,tyre);});
  look.dispose();
}

async function cutSawpit(rows,measure) {
  const at=TIMBER.sawpit, y=surface(at.x,at.z);
  const heightAt=(x,z)=>surface(at.x+x,at.z+z)-y;
  const site=buildSawpit(await loadGeometry(SAWPIT_KIT),{heightAt});
  const pieces=new Group(), matrix=new Matrix4();
  for(const child of site.children) {
    if(child.isInstancedMesh) {
      if(child.name.startsWith('sawpit-grass-clump-'))continue;
      for(let index=0;index<child.count;index++) {
        const piece=new Mesh(child.geometry,child.material);
        child.getMatrixAt(index,matrix);
        piece.matrixAutoUpdate=false;
        piece.matrix.copy(matrix);
        pieces.add(piece);
      }
    } else if(child.isMesh && child.name!=='sawpit-forest-floor')pieces.add(child.clone());
  }
  // Smoke, grass and the floor itself don't stop a person. Distant trees are drawn on a raised backdrop.
  rows.sawpit=measure(pieces,zero,heightAt);
  site.userData.dispose();
}

async function cutNest(rows,measure) {
  const release=installSiteGround(29,['rats-nest']);
  const at=raidNestPlaces(29).centre, y=surface(at.x,at.z);
  const heightAt=(x,z)=>surface(at.x+x,at.z+z)-y;
  let look;
  try {
    const pieces=new Group();
    look=buildRatsNest({heightAt,inspectWalkingPart(geometry,kind) {
      if(!geometry.userData.walkThrough && !['glow','marks','pools'].includes(kind))pieces.add(new Mesh(geometry));
    }});
    rows.nest=measure(pieces,zero,heightAt);
  } finally {look?.userData.dispose();release();}
}

export async function cutOpenLand(rows,measure) {
  const heap=lookoutHeap(zero);
  heap.position.set(0,0,0);
  heap.traverse(mesh=>{if(mesh.isMesh)mesh.userData.walkShell=true;});
  rows.heap=measure(heap,zero,level);
  const bess=(await loadGeometry(SCABLANDS_ASSETS.bess)).scene.getObjectByName('Big_Bess_gas_truck');
  if(!bess)throw Error('Missing convoy truck');
  rows.bess=measure(bess.clone(true),zero,level);
  const cars=createVehicleAssets({loadHero:()=>loadHeroVehicle(loadGeometry)});
  for(const key of ['falcone_heritage','dusthawk_rally']) {
    if(!await cars.load(key))throw Error('Cannot cut the toll car '+key);
    const car=cars.create(key);
    if(car.userData.contactShadow)car.userData.contactShadow.visible=false;
    rows[key]=measure(car,zero,level);
  }
  cutFlag(rows,measure);
  cutHauler(rows,measure);
  const raiders=createHomeRaidersLook();
  rows.wire=measure(raiders.group.getObjectByName('home-raidout-wire'),zero,level);
  raiders.dispose();
  const mule=createHomeMuleLook(new Group(),null,level);
  rows.cover=measure(mule.group.getObjectByName('mule-halt-cover'),zero,level);
  mule.dispose();
  await cutSawpit(rows,measure);
  await cutNest(rows,measure);
}
