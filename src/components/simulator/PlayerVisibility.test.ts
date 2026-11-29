import test from 'node:test';
import assert from 'node:assert/strict';
import {PlayerController} from './PlayerController.ts';
import {HumanoidRig} from './HumanoidRig.ts';

test('local portrait follows camera mode while seated and standing; NPCs stay independent',()=>{
 const portrait=()=>({headGroup:{visible:true},neckMesh:{visible:true},setFirstPersonVisibility:HumanoidRig.prototype.setFirstPersonVisibility});
 const rig=portrait(),npc=portrait();
 const player=Object.assign(Object.create(PlayerController.prototype),{rig,isSitting:true});
 for(const firstPerson of [true,false,true,false]){
  player.setFirstPersonMode(firstPerson);
  assert.equal(rig.headGroup.visible,!firstPerson);assert.equal(rig.neckMesh.visible,!firstPerson);
  assert.equal(npc.headGroup.visible,true);assert.equal(npc.neckMesh.visible,true);
 }
 player.isSitting=false;player.setFirstPersonMode(false);
 assert.equal(rig.headGroup.visible,true);assert.equal(rig.neckMesh.visible,true);
 player.setFirstPersonMode(true);assert.equal(rig.headGroup.visible,false);
});

import * as THREE from 'three';
test('actual male/female rigs restore every portrait mesh across seated camera switches in either map',()=>{
 // Canvas drawing is stubbed; actual Three.js model hierarchy/poses/visibility are exercised.
 const previous=Object.getOwnPropertyDescriptor(globalThis,'document');
 const context=new Proxy({}, {get:(_target,key)=>key==='createRadialGradient'?()=>({addColorStop(){}}):()=>{}});
 Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({width:0,height:0,getContext:()=>context})}});
 try{
  for(const gender of ['male','female'] as const){
   const player=new PlayerController(gender),npc=new PlayerController(gender);
   player.resetPosition(new THREE.Vector3(3,0,7),.4);
   assert.deepEqual(player.position.toArray(),[3,0,7]);assert.equal(player.group.rotation.y,.4);
   const portraitMeshes=new Set<THREE.Object3D>();player.rig.headGroup.traverse(o=>{if(o instanceof THREE.Mesh)portraitMeshes.add(o);});
   assert.ok(portraitMeshes.size>10,'includes scalp, hair, eyes and face');
   for(const seatY of [.05,1.4]){
    player.toggleSitting(new THREE.Vector3(-2,seatY,3),Math.PI);
    for(const firstPerson of [true,false,true,false]){
     player.setFirstPersonMode(firstPerson);player.rig.applyPose('sit_floor',1,true);
     const visible=new Set<THREE.Object3D>();player.group.traverseVisible(o=>visible.add(o));
     for(const mesh of portraitMeshes)assert.equal(visible.has(mesh),!firstPerson);
     assert.equal(player.group.visible,true);assert.equal(npc.rig.headGroup.visible,true);
    }
    player.toggleSitting();player.setFirstPersonMode(false);
    assert.equal(player.rig.headGroup.visible,true);
   }
  }
 }finally{if(previous)Object.defineProperty(globalThis,'document',previous);else delete (globalThis as any).document;}
});
