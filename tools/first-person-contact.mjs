// How far a posed hand's fixed skin points sit from a tool's handle, and how far inside it.
// tools/blender/people-arm-contact.mjs measures today's game hands with it.
const EPS = 1e-9;
const sub = (a,b) => a.map((value,index) => value-b[index]);
const add = (a,b) => a.map((value,index) => value+b[index]);
const mul = (a,n) => a.map(value => value*n);
const dot = (a,b) => a.reduce((sum,value,index) => sum+value*b[index],0);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const length = a => Math.sqrt(dot(a,a));
const distance = (a,b) => length(sub(a,b));

function closestPoint(point,triangle) {
  const [a,b,c]=triangle.vertices, ab=sub(b,a), ac=sub(c,a), ap=sub(point,a);
  const d1=dot(ab,ap),d2=dot(ac,ap);
  if(d1<=0&&d2<=0)return a;
  const bp=sub(point,b),d3=dot(ab,bp),d4=dot(ac,bp);
  if(d3>=0&&d4<=d3)return b;
  const vc=d1*d4-d3*d2;
  if(vc<=0&&d1>=0&&d3<=0)return add(a,mul(ab,d1/(d1-d3)));
  const cp=sub(point,c),d5=dot(ab,cp),d6=dot(ac,cp);
  if(d6>=0&&d5<=d6)return c;
  const vb=d5*d2-d1*d6;
  if(vb<=0&&d2>=0&&d6<=0)return add(a,mul(ac,d2/(d2-d6)));
  const va=d3*d6-d5*d4;
  if(va<=0&&(d4-d3)>=0&&(d5-d6)>=0)return add(b,mul(sub(c,b),(d4-d3)/((d4-d3)+(d5-d6))));
  const denom=1/(va+vb+vc);
  return add(a,add(mul(ab,vb*denom),mul(ac,vc*denom)));
}

function nearest(point,triangles) {
  let found=null;
  for(const triangle of triangles) {
    const closest=closestPoint(point,triangle),gap=distance(point,closest);
    if(!found||gap<found.gap)found={triangle,closest,gap};
  }
  if(!found)throw Error('Contact target has no triangles');
  return found;
}

function closedSurface(triangles) {
  if(!Array.isArray(triangles)||triangles.length<4)return false;
  const key=point=>point.map(value=>Math.round(value*1e6)).join(',');
  const edges=new Map();
  for(const triangle of triangles) {
    if(!Array.isArray(triangle.vertices)||triangle.vertices.length!==3)return false;
    const vertices=triangle.vertices.map(key);
    if(new Set(vertices).size!==3)return false;
    for(let index=0;index<3;index++) {
      const a=vertices[index],b=vertices[(index+1)%3],edge=a<b?`${a}|${b}`:`${b}|${a}`;
      edges.set(edge,(edges.get(edge)||0)+1);
    }
  }
  return [...edges.values()].every(count=>count===2);
}

function rayHit(point,direction,triangle) {
  const [a,b,c]=triangle.vertices,ab=sub(b,a),ac=sub(c,a),h=cross(direction,ac),det=dot(ab,h);
  if(Math.abs(det)<EPS)return null;
  const inv=1/det,s=sub(point,a),u=dot(s,h)*inv;
  if(u<-EPS||u>1+EPS)return null;
  const q=cross(s,ab),v=dot(direction,q)*inv;
  if(v<-EPS||u+v>1+EPS)return null;
  const t=dot(ac,q)*inv;
  return t>EPS?t:null;
}

function insideClosed(point,triangles) {
  const direction=[1,.173,.067],hits=[];
  for(const triangle of triangles) {
    const hit=rayHit(point,direction,triangle);
    if(hit!=null&&!hits.some(prior=>Math.abs(prior-hit)<1e-6))hits.push(hit);
  }
  return hits.length%2===1;
}

function validTriangle(triangle) {
  return Number.isInteger(triangle?.id) && Array.isArray(triangle.vertices) &&
    triangle.vertices.length===3 && triangle.vertices.every(point=>
      Array.isArray(point)&&point.length===3&&point.every(Number.isFinite));
}

/** Measure fixed skin IDs against fixed tool faces at one actual posed sample. */
export function measureContactFrame({patch,skinnedVertexPositions,posedHandleTriangles,
  posedClosedHandleFaces,requested,actual,sampleStamp,geometryHash}) {
  if(typeof requested?.clip!=='string'||!requested.clip||
      !Number.isFinite(requested?.progress)||
      typeof actual?.clip!=='string'||!actual.clip||!Number.isFinite(actual?.progress))
    throw Error('Contact phase needs finite requested and actual clip/progress');
  if(requested?.clip!==actual?.clip||Math.abs((requested?.progress??NaN)-(actual?.progress??NaN))>1e-6)
    throw Error('Actual production clip/progress differs from requested contact phase');
  if(!Number.isFinite(sampleStamp))throw Error('Contact sample needs a fresh numeric stamp');
  const target=posedHandleTriangles.filter(triangle=>patch.handleTriangleIds.includes(triangle.id));
  if(target.length!==patch.handleTriangleIds.length||!target.every(validTriangle))
    throw Error('Fixed handle triangle IDs missing in posed frame');
  const closed=closedSurface(posedClosedHandleFaces);
  const gaps=[],penetrations=[];
  for(const id of patch.vertexIds) {
    const point=skinnedVertexPositions[id];
    if(!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite))
      throw Error('Fixed hand vertex missing in posed frame: '+id);
    const gap=nearest(point,target).gap;gaps.push(gap);
    if(closed&&insideClosed(point,posedClosedHandleFaces))
      penetrations.push(nearest(point,posedClosedHandleFaces).gap);
  }
  gaps.sort((a,b)=>a-b);
  return {minGap:gaps[0],p90Gap:gaps[Math.ceil(.9*gaps.length)-1],
    maxPenetration:closed?Math.max(0,...penetrations):null,
    insideCount:closed?penetrations.length:null,closed,unsupported:!closed,
    selectionHash:patch.selectionHash,sampleStamp,geometryHash,
    actual:{...actual},requested:{...requested}};
}
