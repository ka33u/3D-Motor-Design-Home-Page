import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3, Vector3 } from 'three';
import { modules } from '../lib/modules.ts';
async function load(name){const buffer=await readFile(new URL(`../public/models/${name}.glb`,import.meta.url));return (await new GLTFLoader().parseAsync(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength),'')).scene;}
test('Blender export is correctly oriented, bounded, and includes all clickable stations',async()=>{
  const scene=await load('workshop');scene.updateMatrixWorld(true);const box=new Box3().setFromObject(scene,true);
  assert.ok(box.min.y>-.7 && box.max.y<6.2,'Y-up scene height');
  assert.ok(box.min.x>=-11.1 && box.max.x<=11.1,'workshop width');
  assert.ok(box.min.z>=-8.7 && box.max.z<=8.7,'workshop depth');
  for(const module of modules){const matches=[];scene.traverse(o=>{if(o.isMesh&&o.userData.module===module.id)matches.push(o);});assert.ok(matches.length>2,`${module.id} has raycastable meshes`);}
});
test('Engineer has usable limb pivots, stays upright, and faces local +Z',async()=>{
  const model=await load('engineer');model.updateMatrixWorld(true);const box=new Box3().setFromObject(model,true);const size=box.getSize(new Vector3());
  assert.ok(size.y>1.8 && size.y<2.1);assert.ok(size.x<1);assert.ok(size.z<.7);
  for(const name of ['LeftLeg','RightLeg','LeftArm','RightArm']){const limb=model.getObjectByName(name);assert.ok(limb,name);assert.ok(limb.children.length>1);assert.ok(Math.abs(limb.rotation.x)<.001);limb.rotation.x=.5;}
  model.updateMatrixWorld(true);const walking=new Box3().setFromObject(model,true);assert.ok(walking.max.y<2.1);assert.ok(walking.min.y>-.05);
  const nose=model.getObjectByName('Nose');assert.ok(nose.getWorldPosition(new Vector3()).z>0,'visual forward matches steering direction');
});
