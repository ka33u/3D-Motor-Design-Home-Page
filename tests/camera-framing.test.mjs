import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, OrthographicCamera, Vector3, Spherical } from 'three';
import { frameWorkshop } from '../lib/camera-framing.ts';
const bounds=new Box3(new Vector3(-11,-.65,-8.55),new Vector3(11,6,15.55));
const sizes=[{width:1634,height:1047,insets:{top:145,right:80,bottom:82,left:18}},
 {width:1280,height:533,insets:{top:18,right:80,bottom:48,left:360}},
 {width:390,height:545,insets:{top:80,right:58,bottom:18,left:18}}];
for(const viewport of sizes)for(const [polar,azimuth] of [[1,.66],[.45,.05],[1.15,1.5]]){
 test(`Entire workshop fits at ${viewport.width} × ${viewport.height}, orbit ${polar}/${azimuth}`,()=>{
  const camera=new OrthographicCamera(-20,20,13,-13,.1,160);
  const target=new Vector3(0,1.5,3.5);camera.position.setFromSpherical(new Spherical(49,polar,azimuth)).add(target);camera.lookAt(target);
  const {width,height,insets}=viewport;frameWorkshop(camera,bounds,width,height,insets);
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
   const p=new Vector3(x,y,z).project(camera);const px=(p.x/2+.5)*width,py=(-p.y/2+.5)*height;
   assert.ok(px>=insets.left&&px<=width-insets.right,'horizontal clipping');
   assert.ok(py>=insets.top&&py<=height-insets.bottom,'vertical clipping or overlap with heading/status');
   assert.ok(p.z>=-1&&p.z<=1,'near/far clipping');
  }
 });
}
test('Framing preserves deliberate zoom and full view returns at zoom=1',()=>{
 const camera=new OrthographicCamera(-20,20,13,-13,.1,160);camera.position.set(25,27,35.5);camera.lookAt(0,1.5,3.5);camera.zoom=1.6;
 const {width,height,insets}=sizes[0];frameWorkshop(camera,bounds,width,height,insets);assert.equal(camera.zoom,1.6);
 camera.zoom=1;frameWorkshop(camera,bounds,width,height,insets);assert.ok(new Vector3(11,6,15.55).project(camera).y<1);
});
