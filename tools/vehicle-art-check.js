import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createVehicleAssets} from '../src/vehicle-assets.js';
import {CARS} from '../src/config.js';
import {applyVehiclePaint} from '../src/vehicle-paint.js';
import {updateVehicleDamage} from '../src/vehicles.js';
import {updateDriver} from '../src/driver.js';

const renderer=new THREE.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x292d2e);scene.fog=new THREE.Fog(0x292d2e,22,65);
const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment(),environment=pmrem.fromScene(room,.035);scene.environment=environment.texture;scene.environmentIntensity=.70;room.dispose();pmrem.dispose();
const floor=new THREE.Mesh(new THREE.PlaneGeometry(120,120).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x404545,roughness:.8}));floor.position.y=-.004;floor.receiveShadow=true;scene.add(floor);
const keyLight=new THREE.DirectionalLight(0xffefdc,3.2);keyLight.position.set(4,7,6);keyLight.castShadow=true;keyLight.shadow.mapSize.set(2048,2048);Object.assign(keyLight.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:24});keyLight.shadow.bias=-.0003;scene.add(keyLight);
const fill=new THREE.DirectionalLight(0xb9d1e4,1.2);fill.position.set(-4,3,-3);scene.add(fill,new THREE.HemisphereLight(0xdde8f0,0x3a3a30,.9));
const camera=new THREE.PerspectiveCamera(38,1,.03,120),controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.minDistance=2.4;controls.maxDistance=22;controls.maxPolarAngle=Math.PI*.493;
const labels=Object.fromEntries(Object.entries(CARS).map(([key,car])=>[key,car.name])),models=new Map(),assets=createVehicleAssets();
let vehicle=null,selected='falcone_f42',pose='front',damaged=false,neutral=false,assetMessage='',showRevision=0;
// CAR-RECIPE (docs/ART_LINE.md, "A car, whole, before any detail"): three views stand where the photographs of a real
// car were taken (the side from about ten metres at chest height, the front and rear three-quarters from about six), and
// two copy the game's own cameras from src/render3d.js: the menu's (beside the front at 7.7 m out, 6.4 m ahead and
// 2.85 m up, looking at a point 2.8 m across and 2.6 m ahead, .95 m up, 48 degrees) and the chase camera's (8.7 m behind
// and 3.65 m up, looking 26 m ahead at 1.05 m, 55 degrees at a standstill). A game camera keeps its line of sight but its
// orbit point moves within the controls' reach, so the picture is the game's.
const GAME_VIEWS={menu:{position:[7.7,2.85,6.4],look:[-2.8,.95,2.6],fov:48},chase:{position:[0,3.65,-8.7],look:[0,1.05,26],fov:55},
  'photo-side':{position:[-10.2,1.5,0],look:[0,.55,0],fov:16},'photo-front':{position:[-4.3,1.35,5.1],look:[.1,.5,.35],fov:31},
  'photo-rear':{position:[-3.7,1.75,-5.4],look:[0,.55,-.4],fov:32}};
function view(next=pose){pose=next;const tall=selected==='titan_monster',height=tall?1.6:.70,d=tall?1.25:1,game=GAME_VIEWS[next];
  if(game){const from=new THREE.Vector3(...game.position),to=new THREE.Vector3(...game.look);
    camera.position.copy(from);controls.target.copy(from).addScaledVector(to.sub(from).normalize(),Math.min(10,controls.maxDistance-1));camera.fov=game.fov;}
  else{controls.target.set(0,height,0);camera.position.set(...({front:[5.9*d,height+2.2*d,7.6*d],rear:[-5.9*d,height+2.2*d,-7.6*d],side:[9.3*d,height+.8*d,.15],detail:[3.3*d,height+.18,3.4*d]}[next]));camera.fov=38;}
  camera.updateProjectionMatrix();camera.lookAt(controls.target);controls.update();
}
async function show(key){const revision=++showRevision;if(vehicle)scene.remove(vehicle);vehicle=null;selected=key;assetMessage='Loading selected model…';
  if(!models.has(key)){const ready=await assets.load(key,{retry:true});if(revision!==showRevision)return;if(!ready){assetMessage='Model unavailable. Select it again to retry.';return;}models.set(key,assets.create(key));}
  if(revision!==showRevision)return;assetMessage='';vehicle=models.get(key);scene.add(vehicle);applyVehiclePaint(vehicle,neutral?{id:'review-neutral',color:0x939d9c,metalness:.3,roughness:.27,clearcoat:.8}:null);damage(damaged);view();for(const button of document.querySelectorAll('#models button'))button.setAttribute('aria-pressed',String(button.dataset.key===key));}
function damage(active){damaged=active;if(vehicle)updateVehicleDamage(vehicle,active?3:0,false,0,active?{front:2,rear:0,left:1,right:0}:{front:0,rear:0,left:0,right:0});}
for(const key of Object.keys(labels)){const button=document.createElement('button');button.textContent=labels[key];button.dataset.key=key;button.onclick=()=>show(key);document.querySelector('#models').append(button);}
for(const [name,callback]of[['Front three-quarter',()=>view('front')],['Rear three-quarter',()=>view('rear')],['Side silhouette',()=>view('side')],['Wheel and nose detail',()=>view('detail')],['Photo side',()=>view('photo-side')],['Photo front',()=>view('photo-front')],['Photo rear',()=>view('photo-rear')],['Menu camera',()=>view('menu')],['Chase camera',()=>view('chase')],['Same neutral paint',()=>{neutral=!neutral;show(selected);}],['Toggle damage',()=>damage(!damaged)],['Steer driver',()=>{if(!vehicle)return;updateDriver(vehicle.userData.driver,.8,.2);vehicle.userData.wheelPivots.filter(p=>p.userData.front).forEach(p=>p.rotation.y=.45);}]] ) {const button=document.createElement('button');button.textContent=name;button.onclick=callback;document.querySelector('#views').append(button);}
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();show(new URLSearchParams(location.search).get('car') in labels?new URLSearchParams(location.search).get('car'):'falcone_f42');
renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera);document.querySelector('#stats').textContent=`${labels[selected]} · ${pose} · ${neutral?'neutral paint':'factory paint'} · ${damaged?'damaged':'undamaged'}\n${assetMessage||`${renderer.info.render.calls} draws · ${renderer.info.render.triangles.toLocaleString()} submitted triangles (includes shadows)`}`;});
