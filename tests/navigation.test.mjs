import assert from 'node:assert/strict';
import test from 'node:test';
import { findPath, clearSegment, walkable, entrance } from '../lib/navigation.ts';
import { modules } from '../lib/modules.ts';
const start=entrance;
const origins=[{title:'入口',arrival:start},...modules];
for(const origin of origins)for(const target of modules){
 test(`${origin.title} → ${target.title}: arrival and all route segments avoid equipment`,()=>{
   assert.ok(walkable(origin.arrival));assert.ok(walkable(target.arrival));
   const route=findPath(origin.arrival,target.arrival);assert.ok(route.length,'route must exist');
   assert.deepEqual(route.at(-1),target.arrival);let prev=origin.arrival;
   for(const point of route){assert.ok(clearSegment(prev,point),'route segment intersects equipment');prev=point;}
 });
}
test('changing destinations midway retains a safe route',()=>{
 for(const first of modules){let prev=start;
   for(const p of findPath(start,first.arrival)){
     const mid=[(prev[0]+p[0])/2,(prev[1]+p[1])/2];
     for(const next of modules){const path=findPath(mid,next.arrival);assert.ok(path.length);let q=mid;for(const r of path){assert.ok(clearSegment(q,r));q=r;}}
     prev=p;
   }
 }
});
test('blocked targets and positions outside the workshop do not produce a route',()=>{
 assert.deepEqual(findPath(start,[-1,.1]),[]);assert.deepEqual(findPath(start,[12,10]),[]);
});
