import {nearGroundHeightAt, NEAR_GROUND} from './near-ground.js';
import {scablandsSurfaceHeightAt, scablandsFloorsAt, scablandsGroundEdit,
  scablandsNaturalHeightAt, selectScablandsFloor} from './scablands-ground.js';
import {riverDepthAt,riverGorgeDepthAt} from './scablands-regions.js';

// Drawing only. The shader cuts the near mesh away below distance 80; the
// gorge ribbon continues to 92. Outside the cut, the higher mesh is visible.
export function createScablandsDrawnFeet({near, gorge, riverField, course, roads = null}) {
  const floors = [], tunnelPoint={x:0,y:0,z:0};
  function inTunnel(x,z,y) {
    if(!course?.groundTunnels)return false;
    tunnelPoint.x=x;tunnelPoint.y=y;tunnelPoint.z=z;
    return !!course.groundTunnels.tubeAt(tunnelPoint,y,.1);
  }
  // View-owned geometry only. Rebuilt pieces get fresh indices; no actor or
  // simulation state is cached, and the answer never depends on past queries.
  const indices=new WeakMap();
  function index(geometry) {
    const bins=new Map(), positions=geometry.attributes.position, order=geometry.index;
    // A road's ribbon also carries how far across the road each corner lies (aRoad.x, 1 at the edge).
    const road=geometry.attributes.aRoad;
    // A piece with no index (the Iron Line re-lays the Salt Road's loop piece that way) is read three corners at a time.
    const corners=order?order.count:positions.count,corner=n=>order?order.getX(n):n;
    for(let k=0;k<corners;k+=3) {
      const a=corner(k),b=corner(k+1),c=corner(k+2);
      const ax=positions.getX(a),az=positions.getZ(a),ay=positions.getY(a);
      const bx=positions.getX(b),bz=positions.getZ(b),by=positions.getY(b);
      const cx=positions.getX(c),cz=positions.getZ(c),cy=positions.getY(c);
      const det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
      if(Math.abs(det)<1e-9)continue;
      const triangle={cx,cz,cy,ux:(bz-cz)/det,uz:(cx-bx)/det,vx:(cz-az)/det,vz:(ax-cx)/det,dyA:ay-cy,dyB:by-cy};
      if(road)Object.assign(triangle,{rc:road.getX(c),drA:road.getX(a)-road.getX(c),drB:road.getX(b)-road.getX(c)});
      for(let i=Math.floor(Math.min(ax,bx,cx)/32);i<=Math.floor(Math.max(ax,bx,cx)/32);i++)
        for(let j=Math.floor(Math.min(az,bz,cz)/32);j<=Math.floor(Math.max(az,bz,cz)/32);j++) {
          let column=bins.get(i);if(!column){column=new Map();bins.set(i,column);}
          if(!column.has(j))column.set(j,[]);column.get(j).push(triangle);
        }
    }
    indices.set(geometry,bins);
    return bins;
  }
  function refresh() {
    for(const piece of gorge.pieces??[]) {
      const geometry=piece.mesh?.geometry;
      if(geometry&&!indices.has(geometry))index(geometry);
    }
  }
  // The road's ribbon as drawn under a point: its height, and how much of it shows there. The ribbon's edge wears
  // away into the ground (createRoadLook), between 1.04 and about 1.3 of the half width, so its share falls across
  // that band. Pieces are indexed when first asked about; a piece not yet built is not drawn.
  function roadAt(x,z) {
    let best=null;
    const i=Math.floor(x/32),j=Math.floor(z/32);
    for(const piece of roads?.pieces??[]) {
      const mesh=piece.mesh;
      if(!mesh?.visible||Math.abs(piece.centre.x-x)>520||Math.abs(piece.centre.z-z)>520)continue;
      const bins=indices.get(mesh.geometry)??index(mesh.geometry);
      for(const t of bins.get(i)?.get(j)??[]) {
        const dx=x-t.cx,dz=z-t.cz,u=t.ux*dx+t.uz*dz,v=t.vx*dx+t.vz*dz;
        if(u<-1e-7||v<-1e-7||u+v>1+1e-7)continue;
        const height=t.cy+u*t.dyA+v*t.dyB;
        if(!best||height>best.height)best={height,across:Math.abs(t.rc+u*t.drA+v*t.drB)};
      }
    }
    if(!best)return null;
    const s=Math.max(0,Math.min(1,(best.across-1.04)/.2));
    best.share=1-s*s*(3-2*s);
    return best;
  }
  // The top of what is drawn under a boot or a tyre: the drawn ground, or the road's ribbon where it lies above it.
  function standingAt(x,z) {
    const land=groundAt(x,z), road=roadAt(x,z);
    return road&&road.height>land ? land+(road.height-land)*road.share : land;
  }
  function riverAt(x,z) {
    let height=null;
    const i=Math.floor(x/32),j=Math.floor(z/32);
    for(const piece of gorge.pieces??[])for(const t of indices.get(piece.mesh?.geometry)?.get(i)?.get(j)??[]) {
      const dx=x-t.cx,dz=z-t.cz,u=t.ux*dx+t.uz*dz,v=t.vx*dx+t.vz*dz;
      if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)height=Math.max(height??-Infinity,t.cy+u*t.dyA+v*t.dyB);
    }
    return height??gorge.heightAtDrawn(x,z);
  }
  const plainAt = (x, z) => scablandsSurfaceHeightAt(x, z) + riverDepthAt(x, z);
  function groundAt(x, z) {
    if (scablandsGroundEdit.siteGround?.hasChunkAt(x,z)) return scablandsGroundEdit.heightAt(x,z) + .035;
    const distance = riverField.distanceAt(x, z);
    const land = near.heightAtDrawn(x, z) ?? nearGroundHeightAt(x, z, plainAt);
    const river = distance < 94 ? riverAt(x, z) : null;
    if (river === null) return land;
    const top = Math.max(land, river);
    if (distance <= 77) return river;
    if (distance >= 83) return top;
    // Join the cut edge across six metres. At the edge, the departure from
    // either surface is half their separation; outside the band it is exact.
    return river + (top - river) * (distance - 77) / 6;
  }
  // `footing.standOnDrawnSurface`: a person on foot or a vehicle, whose boots or tyres rest on the drawn surface itself
  // (see standingAt; CARS-ON-THE-ROAD for vehicles). Everything else keeps the answer below, which takes off the plain's
  // drawing lift.
  function rawShift(x, z, support, airborneFeet, footing) {
    const actorFeet=Number.isFinite(airborneFeet)?airborneFeet:support;
    if(Number.isFinite(actorFeet)&&inTunnel(x,z,actorFeet))return null;
    const distance=riverField.distanceAt(x,z);
    // The edit layer already includes the current natural ground. The public
    // surface query cancels and re-adds that same natural height for marks.
    // Ask the floor selector only where a deck actually adds a second floor.
    const layered=distance<100&&riverGorgeDepthAt(x,z)>riverDepthAt(x,z);
    const count=layered?scablandsFloorsAt(x,z,floors):0;
    const own=count?floors[count-1]:scablandsGroundEdit.heightAt(x,z);
    const floor = Number.isFinite(airborneFeet)?(count?selectScablandsFloor(floors,count,airborneFeet):own):
      Number.isFinite(support) ? support : count?floors[0]:own;
    // Unknown supports, decks, edited yards and tunnel floors keep their own drawing.
    if (Math.abs(floor - own) > .1 ||
        (scablandsGroundEdit.chunkCount>0 && !scablandsGroundEdit.siteGround?.hasChunkAt(x,z) &&
          Math.abs(scablandsGroundEdit.heightAt(x,z) - scablandsNaturalHeightAt(x,z)) > 1e-6) ||
        inTunnel(x,z,floor)) return null;
    if (footing?.standOnDrawnSurface) return Math.max(-1.2, Math.min(1.2, standingAt(x,z) - own));
    // The plain already has a small drawing lift. Keep lattice corners fixed,
    // but do not subtract that lift at the river join (which has none).
    const lift=NEAR_GROUND.lift*Math.max(0,Math.min(1,(distance-83)/3));
    return Math.max(-1.2, Math.min(1.2, groundAt(x,z) - own - lift));
  }
  function shift(x,z,support,airborneFeet,footing) {
    return rawShift(x,z,support,airborneFeet,footing)??0;
  }
  function shiftFor(object,seconds,x,z,support,airborneFeet,footing) {
    const raw=rawShift(x,z,support,airborneFeet,footing),blocked=raw===null,target=raw??0;
    const data=object.userData??(object.userData={});
    let ease=data.scablandsFeet;
    if(!ease) {
      data.scablandsFeet={blocked,value:target,offset:0,start:seconds};
      return target;
    }
    if(blocked!==ease.blocked) {
      ease.offset=ease.value-target;ease.start=seconds;ease.blocked=blocked;
    }
    const remaining=Math.max(0,1-Math.max(0,seconds-ease.start)/.4);
    ease.value=target+ease.offset*remaining;
    return ease.value;
  }
  refresh();
  return {groundAt, standingAt, shift, shiftFor, refresh};
}
