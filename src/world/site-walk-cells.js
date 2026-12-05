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
