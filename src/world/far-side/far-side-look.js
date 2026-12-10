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
import {RAIN_LOOK} from '../../render/rain-look.js';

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
 * The water: under the Far Side's grey, rainy sky it mirrors the sky, so it is a pale grey, a little lighter than its
 * banks and darker than the sky, brighter the lower the eye looks across it (round 3: the director's word on round 2,
 * where dark water nearly disappeared at the ford and the mill). The sky it mirrors is the scene's fog colour, which the
 * rain greys; small moving waves break the sheen, rain rings spread on it near the eye while rain falls, and it darkens
 * in a band where it meets the bank. Its own light from the sun stays small (`specularIntensity` caps how much it mirrors
 * at a low angle, so the low sun cannot glare off a reach of the river).
 *
 * The mesh carries `aDepth`, the water's depth at each corner (negative where the ground stands above it), which shapes
 * the shore. `animate(seconds)` moves the waves and the rings; `rain(level)` is how hard rain falls on it, 0 to 1.
 * Each mesh drawn with it stands at `FAR_WATER.renderOrder`, after rain's wet ground (src/render/rain-view.js, 1.5), so
 * that the wet ground's puddles in the river's bed are not drawn over the water.
 */
export const FAR_WATER = Object.freeze({
  colour: 0x29302f, renderOrder: 2,
  mirror: Object.freeze({facing: .35, low: .6}),          // the share of the sky it mirrors, looked at from above and across
  waves: .22,                                              // how much the waves break the sheen
  rings: Object.freeze({cell: 1.1, seconds: 1.1, width: 12, reach: 40, bright: 1}),
  edge: Object.freeze({from: .03, to: .5, dark: .55}),     // the darker band at the shore, by the water's depth in metres
  alpha: Object.freeze({shallow: .78, deep: .95}),
  sky: Object.freeze([.3, .31, .33]),                      // the sky's grey where a scene has no fog
});
export function createFarWaterMaterial() {
  const material = new THREE.MeshPhysicalMaterial({color: FAR_WATER.colour, roughness: .6, metalness: 0, specularIntensity: .15,
    envMapIntensity: .3, transparent: true, depthWrite: false});
  const uniforms = {uFarNoise: {value: scrapNoise()}, uFarTime: {value: 0}, uFarRain: {value: 0}};
  const {mirror, rings, edge, alpha} = FAR_WATER, f = value => Number(value).toFixed(4);
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aDepth;varying float vFarDepth;varying vec2 vFarWater;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvFarDepth=aDepth;vFarWater=(modelMatrix*vec4(transformed,1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vFarDepth;varying vec2 vFarWater;uniform sampler2D uFarNoise;uniform float uFarTime,uFarRain;
        float farHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float fDeep=smoothstep(0.0,.9,vFarDepth),fEdge=1.0-smoothstep(${f(edge.from)},${f(edge.to)},vFarDepth);
        // At the shore line it gives way to the bank over a few centimetres of depth.
        diffuseColor.a=smoothstep(0.0,.035,vFarDepth)*mix(${f(alpha.shallow)},${f(alpha.deep)},fDeep);
        diffuseColor.rgb*=1.0-${f(edge.dark)}*fEdge;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 fW1=texture2D(uFarNoise,vFarWater/5.0+vec2(uFarTime*.021,uFarTime*.013)).gb-.5;
        vec2 fW2=texture2D(uFarNoise,vFarWater/1.6-vec2(uFarTime*.037,-uFarTime*.029)).gb-.5;
        vec2 fTilt=fW1*.24+fW2*.18;
        // Rain rings: one to a cell, each on its own beat, spreading and fading; only near the eye, where they read.
        float fRing=0.0;vec2 fRingTilt=vec2(0.0);
        if(uFarRain>0.0){
          vec2 rc=vFarWater/${f(rings.cell)},ri=floor(rc),rf=fract(rc)-.5-(vec2(farHash(ri+5.0),farHash(ri+9.0))-.5)*.5;
          float phase=fract(uFarTime/${f(rings.seconds)}+farHash(ri+13.0)),rd=length(rf),ring=(rd-phase*.48)*${f(rings.width)};
          fRing=exp(-ring*ring)*(1.0-phase)*uFarRain*(1.0-smoothstep(${f(rings.reach * .6)},${f(rings.reach)},length(vViewPosition)));
          fRingTilt=normalize(rf+1e-5)*fRing*sin(ring*2.0)*.45;
        }
        normal=normalize((viewMatrix*vec4(normalize(vec3(fTilt.x+fRingTilt.x,1.0,fTilt.y+fRingTilt.y)),0.0)).xyz);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // The sky it mirrors: the fog's grey, which the rain sets.
        #ifdef USE_FOG
          vec3 fSky=fogColor;
        #else
          vec3 fSky=vec3(${FAR_WATER.sky.map(f).join(',')});
        #endif
        float fFacing=clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
        float fMirror=mix(${f(mirror.facing)},${f(mirror.low)},pow(1.0-fFacing,2.0));
        fMirror*=(1.0+${f(FAR_WATER.waves)}*(fTilt.x-fTilt.y)+${f(rings.bright)}*fRing)*(1.0-${f(edge.dark)}*fEdge);
        totalEmissiveRadiance+=fSky*fMirror;`);
  };
  material.customProgramCacheKey = () => 'far-side-water-3';
  return {material, animate: seconds => { uniforms.uFarTime.value = seconds; },
    rain: level => { uniforms.uFarRain.value = Math.max(0, Math.min(1, Number(level) || 0)); return uniforms.uFarRain.value; },
    uniforms};
}

/**
 * Reeds at the Top Pond's edge (slice 4), drawn in code: one clump is two dozen tapering blades, 1.1 to 1.9 m tall, leaning
 * a little every way from a hand's width of ground, dark olive at the foot and a dull olive-straw at the tip, and three seed heads on
 * stalks of their own. `createReeds(transforms)` gives one instanced mesh of every clump (a THREE.Matrix4 each: where it
 * stands, its turn and its size). About 70 triangles a clump.
 */
export const FAR_REEDS = Object.freeze({blades: 24, heads: 3, foot: 0x2f3b1c, tip: 0x77764a, head: 0x3a2a1b,
  // The sway: a blade bends with the square of its height over `reach`; in still air it nods by `calm` at that height, in
  // full rain by `calm + storm`, and leans `lean` with the wind that drives the rain (RAIN_LOOK.fall.wind). Gusts run
  // downwind across the pond, `gust.length` apart and `gust.seconds` apart, so that neighbouring clumps move together.
  sway: Object.freeze({seconds: 2.4, calm: .05, storm: .12, lean: .16, reach: 2.2, gust: Object.freeze({length: 18, seconds: 6}),
    wind: Object.freeze(RAIN_LOOK.fall.wind.map(v => v / Math.hypot(...RAIN_LOOK.fall.wind)))}),
});
/**
 * How far the point of a reed `height` metres above its foot is moved by the sway at `seconds`, with rain falling at
 * `rain` (0 to 1), for the clump whose foot stands at (`x`, `z`) in the Far Side's frame: `{x, z}` across the ground and
 * `drop`, how far the point comes down as the blade bends. The reeds' shader draws the same bend (farReedBend below).
 */
export function reedSwayAt(x, z, height, seconds, rain) {
  const {sway} = FAR_REEDS, [wx, wz] = sway.wind, wet = Math.max(0, Math.min(1, Number(rain) || 0)), turn = Math.PI * 2;
  const h = Math.max(0, height), k = (h / sway.reach) ** 2, phase = x * .37 + z * .53;
  if (k === 0) return {x: 0, z: 0, drop: 0};
  const gust = .5 + .5 * Math.sin((x * wx + z * wz) * turn / sway.gust.length - seconds * turn / sway.gust.seconds);
  const amount = sway.calm + sway.storm * wet;
  const along = sway.lean * wet * (.6 + .4 * gust) + amount * (.45 + .55 * gust) * Math.sin(seconds * turn / sway.seconds + phase);
  const across = amount * .35 * Math.sin(seconds * turn * 1.7 / sway.seconds + phase * 1.3);
  const ox = (wx * along - wz * across) * k, oz = (wz * along + wx * across) * k;
  return {x: ox, z: oz, drop: (ox * ox + oz * oz) / (2 * Math.max(h, .2))};
}
// The same bend in GLSL, for the reeds and for their shadows. `p` is the point after the clump's own placing, `foot` the
// clump's foot, both in the Far Side's frame.
function reedBendShader(shader, uniforms) {
  const {sway} = FAR_REEDS, f = value => Number(value).toFixed(4), turn = f(Math.PI * 2);
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      uniform float uFarReedTime,uFarReedRain;
      vec3 farReedBend(vec3 p,vec3 foot){
        float h=max(p.y-foot.y,0.0),k=h/${f(sway.reach)};k*=k;
        vec2 w=vec2(${f(sway.wind[0])},${f(sway.wind[1])}),q=vec2(-w.y,w.x);
        float phase=foot.x*.37+foot.z*.53;
        float gust=.5+.5*sin(dot(foot.xz,w)*${turn}/${f(sway.gust.length)}-uFarReedTime*${turn}/${f(sway.gust.seconds)});
        float amount=${f(sway.calm)}+${f(sway.storm)}*uFarReedRain;
        float along=${f(sway.lean)}*uFarReedRain*(.6+.4*gust)+amount*(.45+.55*gust)*sin(uFarReedTime*${turn}/${f(sway.seconds)}+phase);
        float across=amount*.35*sin(uFarReedTime*${turn}*1.7/${f(sway.seconds)}+phase*1.3);
        vec2 off=(w*along+q*across)*k;
        return vec3(p.x+off.x,p.y-dot(off,off)/(2.0*max(h,.2)),p.z+off.y);
      }`)
    .replace('#include <project_vertex>', `vec4 mvPosition=vec4(transformed,1.0);
      #ifdef USE_INSTANCING
        mvPosition=instanceMatrix*mvPosition;
        vec3 fReedFoot=instanceMatrix[3].xyz;
      #else
        vec3 fReedFoot=vec3(0.0);
      #endif
      mvPosition.xyz=farReedBend(mvPosition.xyz,fReedFoot);
      mvPosition=modelViewMatrix*mvPosition;
      gl_Position=projectionMatrix*mvPosition;`);
}
export function reedClumpGeometry() {
  let n = 7;
  const next = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
  const positions = [], colours = [], foot = new THREE.Color(FAR_REEDS.foot), tip = new THREE.Color(FAR_REEDS.tip), head = new THREE.Color(FAR_REEDS.head);
  const push = (x, y, z, colour) => { positions.push(x, y, z); colours.push(colour.r, colour.g, colour.b); };
  for (let i = 0; i < FAR_REEDS.blades; i++) {
    const a = next() * Math.PI * 2, r = next() * .22, x = r * Math.cos(a), z = r * Math.sin(a), height = 1.1 + next() * .8;
    const lean = .05 + next() * .2, leanTo = next() * Math.PI * 2, face = next() * Math.PI, w = .018 + next() * .014;
    const topX = x + Math.cos(leanTo) * lean * height, topZ = z + Math.sin(leanTo) * lean * height;
    const sx = Math.cos(face) * w, sz = Math.sin(face) * w, midX = x + (topX - x) * .5, midZ = z + (topZ - z) * .5;
    const mid = foot.clone().lerp(tip, .45), top = foot.clone().lerp(tip, .85 + next() * .15);
    // Two quads up to the middle and a point at the tip.
    push(x - sx, 0, z - sz, foot); push(x + sx, 0, z + sz, foot); push(midX + sx * .7, height * .5, midZ + sz * .7, mid);
    push(x - sx, 0, z - sz, foot); push(midX + sx * .7, height * .5, midZ + sz * .7, mid); push(midX - sx * .7, height * .5, midZ - sz * .7, mid);
    push(midX - sx * .7, height * .5, midZ - sz * .7, mid); push(midX + sx * .7, height * .5, midZ + sz * .7, mid); push(topX, height, topZ, top);
  }
  for (let i = 0; i < FAR_REEDS.heads; i++) {
    const a = next() * Math.PI * 2, r = .05 + next() * .12, x = r * Math.cos(a), z = r * Math.sin(a), height = 1.5 + next() * .4;
    const stalk = foot.clone().lerp(tip, .5), sx = .008, low = height - .26;
    push(x - sx, 0, z, foot); push(x + sx, 0, z, foot); push(x, low, z, stalk);
    // The head: a thin six-sided spindle.
    for (let k = 0; k < 6; k++) {
      const a0 = k / 6 * Math.PI * 2, a1 = (k + 1) / 6 * Math.PI * 2, hr = .028;
      const p0 = [x + Math.cos(a0) * hr, z + Math.sin(a0) * hr], p1 = [x + Math.cos(a1) * hr, z + Math.sin(a1) * hr];
      push(p0[0], low, p0[1], head); push(p1[0], low, p1[1], head); push(p1[0], height, p1[1], head);
      push(p0[0], low, p0[1], head); push(p1[0], height, p1[1], head); push(p0[0], height, p0[1], head);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals(); geometry.computeBoundingSphere();
  return geometry;
}
export function createReeds(transforms) {
  const material = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .85, metalness: 0, side: THREE.DoubleSide});
  const uniforms = {uFarReedTime: {value: 0}, uFarReedRain: {value: 0}};
  material.onBeforeCompile = shader => reedBendShader(shader, uniforms);
  material.customProgramCacheKey = () => 'far-side-reeds-1';
  const depth = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide});
  depth.onBeforeCompile = shader => reedBendShader(shader, uniforms);
  depth.customProgramCacheKey = () => 'far-side-reeds-depth-1';
  const mesh = new THREE.InstancedMesh(reedClumpGeometry(), material, transforms.length);
  transforms.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
  mesh.instanceMatrix.needsUpdate = true; mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = 'Top Pond reeds';
  mesh.customDepthMaterial = depth;
  // The contact shading draws its own depth without the bend, so it leaves the swaying reeds out (src/ambient-shading.js).
  mesh.userData.excludeAmbientOcclusion = true;
  mesh.computeBoundingSphere();
  if (mesh.boundingSphere) mesh.boundingSphere.radius += .6; // the tips sway out of the still clumps' sphere
  mesh.userData.farReeds = {uniforms, animate: seconds => { uniforms.uFarReedTime.value = Number(seconds) || 0; },
    rain: level => { uniforms.uFarReedRain.value = Math.max(0, Math.min(1, Number(level) || 0)); return uniforms.uFarReedRain.value; }};
  return mesh;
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
