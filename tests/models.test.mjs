import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3, Vector3, Raycaster } from 'three';
import { modules, reservedZones, getModule } from '../lib/modules.ts';
import { walkable, findPath } from '../lib/navigation.ts';
import { cloneMeshMaterials } from '../lib/model-materials.ts';
async function load(name){const buffer=await readFile(new URL(`../public/models/${name}.glb`,import.meta.url));return (await new GLTFLoader().parseAsync(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength),'')).scene;}
test('Blender export is correctly oriented, bounded, and includes all clickable stations',async()=>{
  const scene=await load('workshop');scene.updateMatrixWorld(true);const box=new Box3().setFromObject(scene,true);
  assert.ok(box.min.y>-.7 && box.max.y<6.2,'Y-up scene height');
  assert.ok(box.min.x>=-11.1 && box.max.x<=11.1,'workshop width');
  assert.ok(box.min.z>=-8.7 && box.max.z<=15.7,'workshop depth');
  for(const module of modules){const matches=[];scene.traverse(o=>{if(o.isMesh&&o.userData.module===module.id)matches.push(o);});assert.ok(matches.length>2,`${module.id} has raycastable meshes`);}
});
test('Engineer has usable limb pivots, stays upright, and faces local +Z',async()=>{
  const model=await load('engineer');model.updateMatrixWorld(true);const box=new Box3().setFromObject(model,true);const size=box.getSize(new Vector3());
  assert.ok(size.y>1.8 && size.y<2.1);assert.ok(size.x<1);assert.ok(size.z<.7);
  for(const name of ['LeftLeg','RightLeg','LeftArm','RightArm']){const limb=model.getObjectByName(name);assert.ok(limb,name);assert.ok(limb.children.length>1);assert.ok(Math.abs(limb.rotation.x)<.001);limb.rotation.x=.5;}
  model.updateMatrixWorld(true);const walking=new Box3().setFromObject(model,true);assert.ok(walking.max.y<2.1);assert.ok(walking.min.y>-.05);
  const nose=model.getObjectByName('Nose');assert.ok(nose.getWorldPosition(new Vector3()).z>0,'visual forward matches steering direction');
});
test('All eight active stations remain drawable and raycastable after highlight material setup',async()=>{
  const scene=await load('workshop');scene.updateMatrixWorld(true);
  for(const module of modules){
    const meshes=[];
    scene.traverse(o=>{
      if(o.isMesh&&o.userData.module===module.id){
        cloneMeshMaterials(o);meshes.push(o);
        // The renderer only draws grouped geometry when material is an array.
        assert.ok(!Array.isArray(o.material)||o.geometry.groups.length>0,`${o.name} must have a drawable material/group combination`);
      }
    });
    const ray=new Raycaster(new Vector3(module.position[0],10,module.position[1]),new Vector3(0,-1,0));
    assert.ok(ray.intersectObjects(meshes,false).length>0,`${module.title} must still respond to a click ray`);
  }
});
test('Only the eight requested workspaces are destinations; reserved cells cannot be entered',()=>{
  assert.deepEqual(modules.map(m=>m.id),['products','knowledge','toolbox','winding','decision','electromagnetic','direct-drive','textile']);
  for(const id of ['testing','quality','assembly','future_north',...reservedZones.map(z=>z.id)])assert.equal(getModule(id),undefined);
  for(const zone of reservedZones){
    assert.equal('href' in zone,false);assert.equal('arrival' in zone,false);
    assert.equal(walkable(zone.position),false);
    assert.deepEqual(findPath([0,6.6],zone.position),[]);
  }
});
test('Reserved Blender cells have opaque walls and roofs that intercept clicks from above and from every side',async()=>{
  const scene=await load('workshop');scene.updateMatrixWorld(true);
  const allMeshes=[];scene.traverse(o=>{if(o.isMesh)allMeshes.push(o);});
  for(const zone of reservedZones){
    const root=scene.getObjectByName(`station_${zone.id}`);assert.ok(root);
    assert.equal(root.userData.availability,'coming_soon');
    const meshes=[];root.traverse(o=>{if(o.isMesh){meshes.push(o);for(const m of Array.isArray(o.material)?o.material:[o.material]){assert.equal(m.transparent,false);assert.equal(m.opacity,1);}}});
    const [x,z]=zone.position;
    // Nine distributed samples check that the entire central roof blocks an overhead view.
    for(const dx of [-1,0,1])for(const dz of [-.8,0,.8]){
      const hit=new Raycaster(new Vector3(x+dx,3.2,z+dz),new Vector3(0,-1,0)).intersectObjects(allMeshes,false)[0];
      assert.ok(hit,`${zone.id} roof sample ${dx},${dz}`);
      assert.equal(hit.object.userData.module,zone.id);
      assert.ok(hit.point.y>2.25,`${zone.id} roof must be above the interior`);
      assert.equal(getModule(hit.object.userData.module),undefined,'opaque cells must not activate a station behind them');
    }
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const ray=new Raycaster(new Vector3(x+dx*5,1.2,z+dz*5),new Vector3(-dx,0,-dz));
      assert.ok(ray.intersectObjects(meshes,false).length>0,`${zone.id} must close its ${dx},${dz} side`);
    }
  }
});

test('Decision platform replaces the northern enclosure and has an accessible visitor stop',async()=>{
  const scene=await load('workshop');
  assert.equal(scene.getObjectByName('station_future_north'),undefined);
  const station=scene.getObjectByName('station_decision');assert.ok(station);assert.equal(station.userData.availability,'open');
  const module=getModule('decision');assert.equal(module.title,'电机智造数据与决策平台');assert.equal(module.href,'/modules/decision');
  assert.equal(walkable(module.arrival),true);assert.equal(walkable(module.position),false);
  assert.deepEqual(reservedZones.map(z=>z.id),['future_west']);
});

test('Expanded front wing contains the electromagnetic station with a clear visitor stop',async()=>{
  const scene=await load('workshop');scene.updateMatrixWorld(true);
  const bounds=new Box3().setFromObject(scene,true);
  assert.ok(bounds.max.z>=15.4,'front extension must be exported, not only added to the UI');
  const module=getModule('electromagnetic');assert.equal(module.title,'电磁设计工作台');
  assert.equal(module.href,'/modules/electromagnetic');
  const station=scene.getObjectByName('station_electromagnetic');assert.ok(station);
  assert.equal(station.userData.availability,'open');
  assert.ok(station.userData.purpose.includes('磁极剖面'));
  assert.equal(walkable(module.arrival),true);assert.equal(walkable(module.position),false);
  const meshes=[];station.traverse(o=>{if(o.isMesh)meshes.push(o);});
  // A visitor-facing ray at the physical model must hit this station first.
  const hits=new Raycaster(new Vector3(-1.93,2.17,14),new Vector3(0,0,-1)).intersectObjects(meshes,false);
  assert.ok(hits.length);assert.equal(hits[0].object.userData.module,'electromagnetic');
});

test('Direct-drive station replaces the southeast enclosure and keeps its hollow motor bore open',async()=>{
  const scene=await load('workshop');scene.updateMatrixWorld(true);
  assert.equal(scene.getObjectByName('station_future_southeast'),undefined);
  assert.equal(getModule('future_southeast'),undefined);
  const module=getModule('direct-drive');assert.equal(module.title,'直驱电机选型工作台');
  assert.equal(module.href,'/modules/direct-drive');
  const station=scene.getObjectByName('station_direct-drive');assert.ok(station);
  assert.equal(station.userData.availability,'open');
  assert.ok(station.userData.purpose.includes('中空环形'));
  assert.equal(walkable(module.arrival),true);assert.equal(walkable(module.position),false);
  const meshes=[];scene.traverse(o=>{if(o.isMesh)meshes.push(o);});
  const ringRay=new Raycaster(new Vector3(5.65+.94,2.08,13),new Vector3(0,0,-1),0,4);
  const hit=ringRay.intersectObjects(meshes,false)[0];assert.ok(hit);
  assert.equal(hit.object.userData.module,'direct-drive','motor face is directly clickable without an enclosure in front');
  const boreRay=new Raycaster(new Vector3(5.65,2.08,13),new Vector3(0,0,-1),0,4);
  assert.equal(boreRay.intersectObjects(meshes,false).length,0,'center bore must remain physically open');
});

test('Textile equipment replaces the southwest curtain and can be clicked from its visitor stop',async()=>{
  const scene=await load('workshop');scene.updateMatrixWorld(true);
  assert.equal(scene.getObjectByName('station_future_southwest'),undefined);
  assert.equal(getModule('future_southwest'),undefined);
  const module=getModule('textile');assert.equal(module.title,'纺织装备工艺交互系统');
  assert.equal(module.href,'/modules/textile');
  const station=scene.getObjectByName('station_textile');assert.ok(station);
  assert.equal(station.userData.availability,'open');
  assert.ok(station.userData.purpose.includes('织机与布卷'));
  assert.equal(walkable(module.arrival),true);assert.equal(walkable(module.position),false);
  const meshes=[];scene.traverse(o=>{if(o.isMesh)meshes.push(o);});
  // Both the cloth take-up roll and the process HMI must be visible through the former curtain.
  for(const [x,y] of [[-7.96,1.2],[-5.81,2.07]]){
    const hit=new Raycaster(new Vector3(x,y,13.6),new Vector3(0,0,-1),0,4).intersectObjects(meshes,false)[0];
    assert.ok(hit);assert.equal(hit.object.userData.module,'textile');
  }
});
