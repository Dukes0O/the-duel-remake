// Bounds are in local millimetres. Place them in the same coordinate frame as the drawing.
export function placeWalkCells(packed, at, owner, {heading = 0, scaleX = 1} = {}) {
  const cells = [], c = Math.cos(heading), s = Math.sin(heading);
  for (let i = 0; i < packed.length; i += 6) {
    const [x0,y0,z0,x1,y1,z1] = packed.slice(i,i+6);
    const x = (x0+x1)*scaleX/2000, z = (z0+z1)/2000;
    const minY = at.y+y0/1000, maxY = at.y+y1/1000;
    cells.push({id:'site-walk/'+owner+'/'+i/6,ownerId:owner,kind:'walk-cell',shape:'box',heading,
      x:at.x+c*x+s*z,z:at.z-s*x+c*z,halfX:Math.max(.001,(x1-x0)*scaleX/2000),
      halfZ:Math.max(.001,(z1-z0)/2000),y:minY,minY,maxY,height:maxY-minY,verticalClearance:true});
  }
  return cells;
}

// Use a horizontal index to sample the small set of triangles under the feet.
export function supportTriangles(packed, origin, base, heading = 0) {
  const c = Math.cos(heading), s = Math.sin(heading), triangles = [];
  for (let i = 0; i < packed.length; i += 9) {
    const points = [];
    for (let j = i; j < i+9; j += 3) {
      const x = packed[j]/1000, z = packed[j+2]/1000;
      points.push({x:origin.x+c*x+s*z, z:origin.z-s*x+c*z, y:base+packed[j+1]/1000});
    }
    const [a,b,d] = points;
    const west = Math.min(a.x,b.x,d.x), north = Math.min(a.z,b.z,d.z);
    const east = Math.max(a.x,b.x,d.x), south = Math.max(a.z,b.z,d.z);
    triangles.push({heading:0,x:(west+east)/2,z:(north+south)/2,halfX:(east-west)/2,halfZ:(south-north)/2,a,b,d});
  }
  return triangles;
}

export function triangleHeight({a,b,d}, x,z) {
  const det = (b.x-a.x)*(d.z-a.z)-(d.x-a.x)*(b.z-a.z);
  if (Math.abs(det)<1e-8) return null;
  const u = ((x-a.x)*(d.z-a.z)-(d.x-a.x)*(z-a.z))/det;
  const v = ((b.x-a.x)*(z-a.z)-(x-a.x)*(b.z-a.z))/det;
  if (u < -1e-6 || v < -1e-6 || u+v > 1+1e-6) return null;
  return a.y+u*(b.y-a.y)+v*(d.y-a.y);
}
