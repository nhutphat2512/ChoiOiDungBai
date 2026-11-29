import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';import {LanternGlow} from './LanternGlow.ts';
test('lantern halos keep source colors and world position, use one batch and switch day/night without allocating lights',()=>{
 const glow=new LanternGlow();const parent=new THREE.Group();parent.position.set(4,1,2);glow.add(parent,new THREE.Vector3(1,2,3),0xffaa00,.25);
 glow.update(0);assert.equal(glow.points.visible,false);const geometry=glow.points.geometry;const p=geometry.getAttribute('position');assert.deepEqual([p.getX(0),p.getY(0),p.getZ(0)],[5,3,5]);
 glow.update(1);assert.equal(glow.points.visible,true);assert.equal((glow.points.material as THREE.ShaderMaterial).uniforms.night.value,1);assert.equal(glow.points.geometry,geometry);assert.equal((glow.points.material as THREE.Material).depthWrite,false);
 glow.update(0);assert.equal(glow.points.visible,false);assert.equal(glow.points.children.length,0);
 geometry.dispose();(glow.points.material as THREE.Material).dispose();
});

import {HoiAnWorld} from './HoiAnWorld.ts';
test('reward presentation targets the confirmed player or visible seated NPC, never an arbitrary participant',()=>{
 const player=new THREE.Vector3(1,2,3),npcPosition=new THREE.Vector3(4,5,6);const rewards:any[]=[];
 const world:any={realisticCrowd:[{role:'seated',group:{visible:false},basePos:new THREE.Vector3()},{role:'seated',group:{visible:true},basePos:npcPosition,yaw:2}],presentReward:(position:any,yaw:any)=>rewards.push({position,yaw})};
 const state:any={status:'npc_won',winnerName:'NPC winner',npcChòiPlaques:[{name:'NPC winner'}]};
 HoiAnWorld.prototype.presentFestivalReward.call(world,state,player,1);assert.equal(rewards[0].position,npcPosition);assert.equal(rewards[0].yaw,2);
 state.status='player_won';HoiAnWorld.prototype.presentFestivalReward.call(world,state,player,1);assert.equal(rewards[1].position,player);
 state.status='exhausted';HoiAnWorld.prototype.presentFestivalReward.call(world,state,player,1);assert.equal(rewards.length,2);
});
