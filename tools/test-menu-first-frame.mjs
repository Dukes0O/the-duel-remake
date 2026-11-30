import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {Course} from '../src/course.js';
import {worldAtExtended} from '../src/world-surfaces.js';

// Exercise the renderer's actual menu branch, including Course._frame, without a GPU.
const source=readFileSync(new URL('../src/render3d.js',import.meta.url),'utf8');
const start=source.indexOf('    if (menu) {',source.indexOf('let firstPersonView=false'));
const end=source.indexOf('    } else if(st.onFoot',start);
assert.ok(start>=0&&end>start,'the check targets the menu showcase camera');
const draw=new Function('worldAtExtended','course','menu','distance','lateral','ambientNow',
  'camera','camTarget','lookTarget','tall','host','pp',source.slice(start,end)+'\n}');
const course=Object.assign(Object.create(Course.prototype),{closed:false,length:1000,step:1000,def:{},
  samples:[{s:0,x:0,y:0,z:0,heading:0,curvature:0},{s:1000,x:0,y:0,z:1000,heading:0,curvature:0}]});
for(const closed of [false,true]){
  course.closed=closed;
  for(const invalid of [NaN,Infinity,-Infinity,undefined]){
    for(const field of ['distance','lateral','aspect','time']){
      const input={distance:172,lateral:-2.8,aspect:1.6,time:1000,[field]:invalid};
      const camTarget=new Vector3(1,2,3),lookTarget=new Vector3(4,5,6),camera={aspect:input.aspect,fov:54};
      let reads=0;
      const sample=(...args)=>{reads++;return worldAtExtended(...args);};
      assert.doesNotThrow(()=>draw(sample,course,true,input.distance,input.lateral,input.time,camera,
        camTarget,lookTarget,false,{clientHeight:800},{y:0}),`${field}=${invalid}, closed=${closed}`);
      assert.equal(reads,0,'an invalid camera input never reaches the course samples');
      assert.deepEqual(camTarget.toArray(),[1,2,3]);
      assert.deepEqual(lookTarget.toArray(),[4,5,6]);
      assert.equal(camera.fov,54,'the last camera move is retained');
    }
  }
  for(const distance of [-10,172,1010]){
    const camTarget=new Vector3(),lookTarget=new Vector3(),camera={aspect:1.6,fov:54};
    draw(worldAtExtended,course,true,distance,-2.8,1000,camera,camTarget,lookTarget,false,{clientHeight:800},{y:0});
    const cp=worldAtExtended(course,distance+6.4,-2.8+7.7+Math.sin(1000*.00009)*.6);
    assert.deepEqual(camTarget.toArray(),[cp.x,cp.y+2.85,cp.z],'finite camera placement is unchanged');
    assert.ok(lookTarget.toArray().every(Number.isFinite));
    assert.equal(camera.fov,48,'a finite next frame resumes the showcase');
  }
}
console.log('Menu first frame: invalid inputs skip course reads; finite open/closed course frames resume.');
