// FAR-REGION, slice 2: how the Far Side's ground, water and tunnel mouths look. Drawing only, like far-side-scene.js, which
// builds the meshes and hands them these materials; nothing here decides a rule.
//
// The ground is photographed, the way the Scablands' is (src/world/scablands-ground-look.js): the code still decides what ground
// is where and its broad colour (far-side-scene.js puts both on the mesh's corners), and a photograph gives each ground its grain
// and relief. The photographs are the ones already in the repo (public/assets/textures/CREDITS.md): the Poly Haven CC0 scans
// of mud (Brown Mud 02), river pebbles, scab rock and graded gravel, and for the grass the game's own credited meadow
// (mountain-meadow.png, generated for the game; the repo has no CC0 grass scan, and fetching one is not open to this card).
// On top of that the shader draws what is finer than the mesh's 2 m corners: the track's ruts and its grassy crown, worn
// patches in the grass, the mud's standing water, and how wet each ground is.
import * as THREE from 'three';
import {PHOTO_FUNCTIONS} from '../scablands-ground-look.js';
import {scrapNoise} from '../scrap-look.js';
import {FAR_LAND, FAR_TRACK} from './far-side-land.js';

// Each photograph: its file, the metres one copy covers and its average colour (linear), so that the grain can be laid over
// the code's colour without shifting it. `relief` is the scan's relief picture where it has one; mud and grass have none,
// and their relief is read from the photograph's own light and dark.
export const FAR_GROUND_PHOTOS = Object.freeze({
  grass: Object.freeze({file: 'mountain-meadow.png', size: 2.2, mean: Object.freeze([.1132, .1251, .0366])}),
  mud: Object.freeze({file: 'muddy-hollow-mud.jpg', size: 2.4, mean: Object.freeze([.0788, .0621, .0418])}),
  rock: Object.freeze({file: 'scablands-scab-rock-colour.jpg', relief: 'scablands-scab-rock-relief.jpg', size: 2.6, mean: Object.freeze([.0435, .0345, .0257])}),
  pebbles: Object.freeze({file: 'scablands-river-pebbles-colour.jpg', relief: 'scablands-river-pebbles-relief.jpg', size: 2.2, mean: Object.freeze([.2323, .1953, .1554])}),
  gravel: Object.freeze({file: 'scablands-gravel-road-colour.jpg', relief: 'scablands-gravel-road-relief.jpg', size: 2, mean: Object.freeze([.1926, .0989, .0509])}),
});
const KEYS = Object.keys(FAR_GROUND_PHOTOS);

export function loadFarGroundPhotos(loader = new THREE.TextureLoader()) {
  const textures = [], out = {};
  const load = (file, colour) => {
    const texture = loader.load(`/assets/textures/${file}`); texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 8;
    if (colour) texture.colorSpace = THREE.SRGBColorSpace;
    textures.push(texture); return texture;
  };
  for (const [key, photo] of Object.entries(FAR_GROUND_PHOTOS)) out[key] = {map: load(photo.file, true),
    relief: photo.relief ? load(photo.relief, false) : null, mean: new THREE.Color().setRGB(...photo.mean), size: photo.size};
  out.dispose = () => { for (const texture of textures) texture.dispose(); };
  return out;
}

// The colours the shader lays itself (linear): bare earth where the grass is worn, the track's wet gravel, and the pebbles
// at the water's edge.
const EARTH = new THREE.Color().setRGB(.092, .071, .049), TRACK = new THREE.Color().setRGB(.083, .066, .048);
const PEBBLES = new THREE.Color().setRGB(.105, .094, .08);
const glsl = value => value.toFixed(4);
const colour = c => `vec3(${glsl(c.r)},${glsl(c.g)},${glsl(c.b)})`;

/**
 * The ground's material. The mesh carries `color` (the code's broad colour), `aFarKind` (how much of the corner is mud, rock,
 * bank and the bench's gravel) and `aFarTrack` (the signed metres across the track, the metres along it, and the direction
 * across it). `mouths` are the bore's open mouths in this land, which cut the ground drawn over them.
 */
export function createFarGroundMaterial({mouths = [], photos = null} = {}) {
  const material = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .9, metalness: 0});
  const starts = mouths.map(m => new THREE.Vector3(m.start.x, m.start.y, m.start.z));
  const ends = mouths.map(m => new THREE.Vector3(m.end.x, m.end.y, m.end.z));
  while (starts.length < 2) { starts.push(new THREE.Vector3(0, -1e6, 0)); ends.push(new THREE.Vector3(1, -1e6, 0)); }
  const radii = [...mouths.map(m => m.radius), 0, 0].slice(0, 2);
  const uniforms = {uMouthStart: {value: starts.slice(0, 2)}, uMouthEnd: {value: ends.slice(0, 2)}, uMouthRadius: {value: radii},
    uFarNoise: {value: scrapNoise()}};
  if (photos) for (const key of KEYS) {
    uniforms[`uFp_${key}`] = {value: photos[key].map};
    uniforms[`uFm_${key}`] = {value: photos[key].mean};
    if (photos[key].relief) uniforms[`uFr_${key}`] = {value: photos[key].relief};
  }
  const size = key => glsl(FAR_GROUND_PHOTOS[key].size);
  const half = glsl(FAR_LAND.trackHalfWidth), trackEnd = glsl(FAR_TRACK.length);
  // Without photographs (no document to load them in) the same layers are drawn in flat colour.
  const grain = (key, weight) => photos ? `if(${weight}>.002)fGrain+=${weight}*gPhotoCol(uFp_${key},fq,${size(key)},fDx,fDy,fFar)/uFm_${key};` : `fGrain+=${weight};`;
  const relief = (key, weight) => photos ? `if(${weight}>.002)fRel+=${weight}*gPhotoRel(uFr_${key},fq,${size(key)},fDx,fDy,fFar);` : '';
  // Relief read from the mud's photograph's light and dark (the mud and worn grass), darker taken as lower: the slope of its
  // brightness across the screen, turned into metres on the ground. No more reads of the photograph than its colour's.
  const lightRelief = (weight, strength) => photos ? `if(${weight}>.002){
          vec2 dh=fMudSlope;
          float det=fDx.x*fDy.y-fDx.y*fDy.x;
          vec2 g=abs(det)>1e-10?vec2(dh.x*fDy.y-dh.y*fDx.y,dh.y*fDx.x-dh.x*fDy.x)/det:vec2(0.0);
          fRel-=${weight}*clamp(g*${glsl(strength)},-.5,.5)*(1.0-fFar*.7);
        }` : '';
  const photoUniforms = photos ? KEYS.map(key => `uniform sampler2D uFp_${key};uniform vec3 uFm_${key};` +
    (photos[key].relief ? `uniform sampler2D uFr_${key};` : '')).join('') + PHOTO_FUNCTIONS : '';

  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aFarKind;attribute vec4 aFarTrack;
        varying vec3 vFarWorld;varying vec3 vFarNormal;varying vec4 vFarKind;varying vec4 vFarTrack;`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vFarWorld=(modelMatrix*vec4(transformed,1.0)).xyz;vFarNormal=mat3(modelMatrix)*objectNormal;
        vFarKind=aFarKind;vFarTrack=aFarTrack;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vFarWorld;varying vec3 vFarNormal;varying vec4 vFarKind;varying vec4 vFarTrack;
        uniform vec3 uMouthStart[2];uniform vec3 uMouthEnd[2];uniform float uMouthRadius[2];uniform sampler2D uFarNoise;
        float fRough;vec2 fRel;${photoUniforms}`)
      // The bore's open mouth cuts the ground drawn over it: a capsule from the mouth inward.
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        for(int i=0;i<2;i++){
          vec3 a=uMouthStart[i],d=uMouthEnd[i]-a,p=vFarWorld-a;
          float t=dot(p,d)/max(dot(d,d),1e-8);
          if(t<0.0||t>1.0)continue;
          vec3 q=p-d*t;if(dot(q,q)<uMouthRadius[i]*uMouthRadius[i])discard;
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 fq=vFarWorld.xz,fDx=dFdx(fq),fDy=dFdy(fq);
        float fFar=smoothstep(.012,.09,max(fwidth(fq.x),fwidth(fq.y)));
        vec3 fBroad=texture2D(uFarNoise,fq/71.0).rgb,fFine=texture2D(uFarNoise,fq/7.3).rgb;
        // The kinds at this point, their edges made ragged. Each later kind lies over the ones before it.
        float fMud=smoothstep(.3,.7,vFarKind.x+(fFine.r-.5)*.55);
        float fRock=clamp(vFarKind.y+(fFine.b-.5)*.4*vFarKind.y,0.0,1.0);
        float fBank=clamp(vFarKind.z+(fFine.g-.5)*.5*vFarKind.z,0.0,1.0);
        float fApron=smoothstep(.2,.8,vFarKind.w+(fFine.r-.5)*.4);
        float wApron=fApron,wRock=fRock*(1.0-wApron),wMud=fMud*(1.0-fRock)*(1.0-wApron);
        float wBank=fBank*(1.0-fMud)*(1.0-fRock)*(1.0-wApron),wGrass=max(0.0,1.0-wApron-wRock-wMud-wBank);
        // The track, from its exact distance: the bench's gravel runs into it, and it keeps out of the water.
        float fLat=vFarTrack.x,fAbs=abs(fLat),fAlong=vFarTrack.y;
        float fEdge=${half}+(fFine.g-.5)*.9+(fBroad.b-.5)*.7;
        float fTrack=(1.0-smoothstep(fEdge-.5,fEdge+.35,fAbs))*smoothstep(-14.0,-8.0,fAlong)*(1.0-smoothstep(${trackEnd}+20.0,${trackEnd}+60.0,fAlong));
        fTrack*=(1.0-smoothstep(.55,.85,vFarKind.z))*(1.0-wRock);
        // Its ruts: the line the carts and the cars keep to, a little either side of the middle, with a strip of grass between.
        float fRutX=(fAbs-.92-.12*sin(fAlong*.07))/.3,fRut=exp(-fRutX*fRutX)*(.7+.3*fFine.r)*fTrack;
        float fCrown=(1.0-smoothstep(.22,.48,fAbs))*smoothstep(.35,.6,fFine.b+.15*fBroad.g)*fTrack;
        float fRutWater=fRut*smoothstep(.55,.66,fFine.g*.55+fBroad.r*.6);
        // Worn grass: bare patches, more of them along the track's verge.
        float fVerge=exp(-pow((fAbs-${half}-.5)/1.1,2.0));
        float fWorn=wGrass*clamp(smoothstep(.6,.75,fBroad.r*.7+fFine.b*.45)+fVerge*.75*smoothstep(.3,.6,fFine.r),0.0,1.0)*(1.0-fTrack);
        // Standing water in the mud's low places.
        float fPuddle=wMud*smoothstep(.6,.68,fBroad.g*.62+fFine.r*.5);
        // The grain of each ground, over the code's colour.
        vec3 fGrain=vec3(0.0);
        // The mud's photograph is read once: for the mud, for worn grass and for the banks' wet earth.
        ${photos ? `vec3 fMudGrain=wMud+fWorn+wBank>.002?gPhotoCol(uFp_mud,fq,${size('mud')},fDx,fDy,fFar)/uFm_mud:vec3(1.0);
        fGrain+=wMud*fMudGrain;
        // Its brightness's slope across the screen, taken where every pixel of the block takes it (for the relief below).
        float fMudLight=dot(fMudGrain*uFm_mud,vec3(.3,.6,.1));vec2 fMudSlope=vec2(dFdx(fMudLight),dFdy(fMudLight));` : 'fGrain+=wMud;'}
        ${grain('grass', 'wGrass')}${grain('rock', 'wRock')}${grain('pebbles', 'wBank')}${grain('gravel', 'wApron')}
        vec3 fc=diffuseColor.rgb*clamp(mix(vec3(1.0),fGrain,.92),.15,2.6);
        vec3 fEarth=${colour(EARTH)}*(.85+.3*fBroad.b),fGravel=${colour(TRACK)}*(.82+.36*fBroad.r);
        ${photos ? `
        vec3 fGravelGrain=fTrack>.002?gPhotoCol(uFp_gravel,fq,${size('gravel')},fDx,fDy,fFar)/uFm_gravel:vec3(1.0);
        fEarth*=clamp(mix(vec3(1.0),fMudGrain,.92),.2,2.4);fGravel*=clamp(mix(vec3(1.0),fGravelGrain,.92),.2,2.4);` : ''}
        // The banks: wet earth up the slope, pebbles where the water laps.
        fc=mix(fc,fEarth*.8,wBank*(1.0-smoothstep(.55,.9,vFarKind.z))*.7);
        fc=mix(fc,${colour(PEBBLES)}*fGrain,wBank*smoothstep(.6,.95,vFarKind.z)*.5);
        fc=mix(fc,fEarth,fWorn*.85);
        vec3 fTrackColour=mix(fGravel,fc,fCrown*.85);
        fTrackColour*=1.0-.42*fRut;
        fTrackColour=mix(fTrackColour,fTrackColour*.45,fRutWater);
        fc=mix(fc,fTrackColour,fTrack);
        fc=mix(fc,fc*.42,fPuddle);
        diffuseColor.rgb=fc;
        // How rough each ground is: matte. Rain's own wet ground (src/render/rain-view.js) lays the sheen and mirrors the grey
        // sky in its puddles; the sun, low over the valley in the rain, must not glint off the ground itself (round 2's first
        // looks: mud at 0.35 caught it as a sheet of white, standing water at 0.46 as pale patches like snow, and mud at 0.63
        // as a tan glare that read as dry sand).
        fRough=wGrass*(.9-.04*fBroad.g)+wMud*(.84-.04*fFine.g)+wRock*.84+wBank*.82+wApron*.84;
        fRough=mix(fRough,.86,fWorn*.8);
        fRough=mix(fRough,mix(.84,.78,fRut),fTrack*(1.0-fCrown));
        fRough=mix(fRough,.76,max(fPuddle,fRutWater));
        // The relief: each scan's own, the mud's and worn grass's from their light and dark, and the ruts' sides.
        fRel=vec2(0.0);
        ${relief('rock', 'wRock')}${relief('pebbles', 'wBank')}${relief('gravel', 'max(wApron,fTrack*(1.0-fCrown))')}
        ${lightRelief('max(wMud,fWorn)', .6)}
        float fRutSlope=.13*exp(-fRutX*fRutX)*2.0*fRutX/.3*fTrack;
        fRel-=fRutSlope*vFarTrack.zw*sign(fLat);
        fRel*=1.0-max(fPuddle,fRutWater);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=fRough;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal=normalize((viewMatrix*vec4(normalize(normalize(vFarNormal)+vec3(fRel.x,0.0,fRel.y)),0.0)).xyz);`);
  };
  material.customProgramCacheKey = () => photos ? 'far-side-ground-2-photos' : 'far-side-ground-2';
  material.userData.farGround = true;
  return material;
}

/**
 * The water's material: dark and rough under a grey sky, so that it neither mirrors the sky nor catches the sun's glint. The
 * mesh carries `aDepth`, the water's depth at each corner (negative where the ground stands above it), which fades the water
 * out where it meets the bank, so that the shore follows the ground rather than the mesh's edge. `animate(seconds)` moves its
 * small waves.
 */
export function createFarWaterMaterial() {
  // `specularIntensity` also caps how much the water mirrors at a low angle (three.js: the reflectance there is this, not 1),
  // so the low sun over the valley cannot turn a reach of the river into a pale glare (round 2's look at the ford, with 0.45
  // and roughness 0.3).
  const material = new THREE.MeshPhysicalMaterial({color: 0x1b2523, roughness: .5, metalness: 0, specularIntensity: .2,
    envMapIntensity: .5, transparent: true, depthWrite: false});
  const uniforms = {uFarNoise: {value: scrapNoise()}, uFarTime: {value: 0}};
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aDepth;varying float vFarDepth;varying vec2 vFarWater;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvFarDepth=aDepth;vFarWater=(modelMatrix*vec4(transformed,1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vFarDepth;varying vec2 vFarWater;uniform sampler2D uFarNoise;uniform float uFarTime;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float fDeep=smoothstep(0.0,.9,vFarDepth);
        // Shallow water shows the bed through it; at the shore it is gone.
        diffuseColor.a=smoothstep(0.0,.12,vFarDepth)*mix(.6,.94,fDeep);
        diffuseColor.rgb*=mix(1.4,1.0,fDeep);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 fW1=texture2D(uFarNoise,vFarWater/5.0+vec2(uFarTime*.021,uFarTime*.013)).gb-.5;
        vec2 fW2=texture2D(uFarNoise,vFarWater/1.6-vec2(uFarTime*.037,-uFarTime*.029)).gb-.5;
        vec2 fTilt=fW1*.24+fW2*.18;
        normal=normalize((viewMatrix*vec4(normalize(vec3(fTilt.x,1.0,fTilt.y)),0.0)).xyz);`);
  };
  material.customProgramCacheKey = () => 'far-side-water-2';
  return {material, animate: seconds => { uniforms.uFarTime.value = seconds; }};
}

/**
 * A dark disc a few metres inside a mouth of the bore, which hides the daylight beyond it. After the join the mouth the car is
 * driving toward is veiled and the veil clears over `FADE_SECONDS`, so that the daylight comes up rather than popping in.
 */
export const FAR_MOUTH_FADE_SECONDS = 1.5;
export function createMouthVeil(name) {
  const geometry = new THREE.CircleGeometry(3.4, 40);
  const material = new THREE.MeshBasicMaterial({color: 0x090908, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide});
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name; mesh.visible = false; mesh.renderOrder = 2;
  return mesh;
}
/** How dark a veil is `seconds` after the join: 1 at the join, 0 once the fade is over. */
export function mouthVeilOpacity(seconds) {
  if (!(seconds >= 0)) return 0;
  const t = Math.min(1, seconds / FAR_MOUTH_FADE_SECONDS);
  return 1 - t * t * (3 - 2 * t);
}
