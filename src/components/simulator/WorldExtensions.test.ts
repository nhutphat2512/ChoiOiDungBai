import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {HoiAnWorld} from './HoiAnWorld.ts';import {extensionRoutes} from './WorldExtensions.ts';
const ctx=new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true});
(globalThis as any).document={createElement:()=>({width:256,height:256,getContext:()=>ctx})};
test('both extensions have connected unobstructed walking routes and bounded batches',()=>{
 for(const mode of ['hoi_an','binh_dinh'] as const){const w=new HoiAnWorld(new THREE.Scene(),mode);const root=w.scene.getObjectByName('walkable-extension-'+mode)!;assert.ok(root);
  assert.ok(root.children.filter(o=>o.name==='extension-static-batch').length<20);let lights=0;root.traverse(o=>{if(o instanceof THREE.Light)lights++});assert.equal(lights,0);
  for(const route of extensionRoutes(mode))for(let i=1;i<route.length;i++){
   const a=new THREE.Vector2(...route[i-1]),b=new THREE.Vector2(...route[i]);const count=Math.ceil(a.distanceTo(b)/.1);
   for(let j=0;j<=count;j++){const v=a.clone().lerp(b,j/count);assert.equal(w.isColliding(new THREE.Vector3(v.x,w.getGroundHeight(v.x,v.y),v.y)),false,`${mode}: ${v.toArray()}`);}
  }
 }
});
