// A small local map for the visit. No Scablands roads, discoveries or town markers belong on it.
import {TIMBER,SAWPIT_LAYOUT,SAWPIT_PEOPLE} from './content/home-timber.js';

export const atSawpit = world => world?.open?.parts?.home?.on === true && world.open.parts.home.timberRun?.atSawpit === true;
export function drawSawpitMap(ctx,frame,{width,height}) {
  const scale=Math.min(width,height)/112, centre={x:width/2,y:height*.46};
  const point=(x,z)=>({x:centre.x+x*scale,y:centre.y+z*scale});
  ctx.save();ctx.clearRect(0,0,width,height);ctx.fillStyle='#26362a';ctx.fillRect(0,0,width,height);
  ctx.strokeStyle='#516044';ctx.lineWidth=3;
  for(const radius of [35,44,52]){
    ctx.beginPath();
    for(let n=0;n<=80;n++){
      const a=n*Math.PI*2/80,r=radius+Math.sin(a*3+.8)*3,p=point(Math.sin(a)*r,Math.cos(a)*r);
      if(n)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);
    }
    ctx.stroke();
  }
  ctx.fillStyle='#77664a';ctx.beginPath();ctx.ellipse(centre.x,centre.y,19*scale,17*scale,0,0,Math.PI*2);ctx.fill();
  const gate=point(0,45);ctx.strokeStyle='#a59770';ctx.lineWidth=5*scale;ctx.beginPath();ctx.moveTo(centre.x,centre.y+8*scale);ctx.lineTo(gate.x,gate.y);ctx.stroke();
  ctx.fillStyle='#9aa075';
  for(const tree of SAWPIT_LAYOUT.forest){
    if(!tree.kind.startsWith('conifer')||Math.hypot(tree.x,tree.z)>60)continue;
    const p=point(tree.x,tree.z);ctx.beginPath();ctx.moveTo(p.x,p.y-3);ctx.lineTo(p.x+2.5,p.y+2);ctx.lineTo(p.x-2.5,p.y+2);ctx.closePath();ctx.fill();
  }
  ctx.fillStyle='#d9c79d';
  for(const [name,{x,z}] of Object.entries(SAWPIT_LAYOUT.spots)){
    if(['arrival','exit'].includes(name))continue;
    const p=point(x,z);ctx.fillRect(p.x-3,p.y-2,6,4);
  }
  ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillStyle='#eee3c6';ctx.fillText('THE SAWPIT',width/2,17);
  ctx.font='9px sans-serif';
  const agnes=point(SAWPIT_PEOPLE[0].x,SAWPIT_PEOPLE[0].z);ctx.fillText('Agnes',agnes.x-13,agnes.y-8);
  ctx.fillText('HOME',gate.x+23,Math.min(height-9,gate.y+4));
  const car=point(frame.car.x-TIMBER.sawpit.x,frame.car.z-TIMBER.sawpit.z);
  ctx.translate(car.x,car.y);ctx.rotate(-(frame.car.heading??frame.car.yaw??0));
  ctx.fillStyle='#f47d48';ctx.beginPath();ctx.moveTo(0,7);ctx.lineTo(-4,-5);ctx.lineTo(0,-2);ctx.lineTo(4,-5);ctx.closePath();ctx.fill();ctx.restore();
  ctx.save();ctx.strokeStyle='#e4d4b2';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(10,height-12);ctx.lineTo(10+20*scale,height-12);ctx.stroke();
  ctx.fillStyle='#e4d4b2';ctx.font='9px sans-serif';ctx.fillText('20 m',13+20*scale,height-9);ctx.fillText('N',width-17,17);ctx.restore();
  return {onMap:true};
}
