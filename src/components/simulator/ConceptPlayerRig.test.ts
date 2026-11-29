import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {ConceptPlayerRig} from './ConceptPlayerRig.ts';import {PlayerController,type PlayerInput} from './PlayerController.ts';import {HumanoidRig,type HumanoidAction} from './HumanoidRig.ts';
function canvasStub(){const previous=Object.getOwnPropertyDescriptor(globalThis,'document');const context=new Proxy({}, {get:(_t,key)=>key==='createRadialGradient'?()=>({addColorStop(){}}):()=>{}});Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({width:0,height:0,getContext:()=>context})}});return ()=>{if(previous)Object.defineProperty(globalThis,'document',previous);else delete (globalThis as any).document;};}

test('reference characters have separate colors, articulated scarf/head, finite poses and bounded geometry; the base HumanoidRig stays independent',()=>{
 const restore=canvasStub();try{
  const npc=new HumanoidRig();const originalGeometry=npc.chest.geometry;
  for(const gender of ['male','female'] as const){const rig=new ConceptPlayerRig(gender);assert.equal((rig.chest.material as THREE.MeshStandardMaterial).color.getHex(),gender==='male'?0xb98350:0xe8aa3e);assert.ok(rig.headGroup.getObjectByName('headscarf-knot'));assert.ok(rig.spine.getObjectByName('waist-sash'));
   let triangles=0;rig.group.traverseVisible(o=>{if(o instanceof THREE.Mesh){triangles+=(o.geometry.index?.count||o.geometry.getAttribute('position').count)/3;const materials=Array.isArray(o.material)?o.material:[o.material];for(const material of materials)if(material instanceof THREE.MeshStandardMaterial)assert.equal(material.map,null);}});assert.ok(triangles<10000);
   for(const action of ['idle','walk','run','sprint','jump','sit_floor','sit','wave'] as HumanoidAction[])for(const time of [0,.5,1,2]){
    rig.applyPose(action,time,action!=='jump');rig.group.updateMatrixWorld(true);rig.group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
    rig.setFirstPersonVisibility(true);assert.equal(rig.headGroup.visible,false);assert.equal(rig.neckMesh.visible,false);rig.applyPose(action,time);assert.equal(rig.headGroup.visible,false);
    rig.setFirstPersonVisibility(false);assert.equal(rig.headGroup.visible,true);assert.equal(rig.neckMesh.visible,true);
   }
   assert.equal(npc.chest.geometry,originalGeometry);assert.equal(npc.headGroup.visible,true);
  }
 }finally{restore();}
});
test('both player genders walk, sprint, jump, land, sit and stand using existing controller physics',()=>{
 const restore=canvasStub();try{
  const idle:PlayerInput={forward:false,backward:false,left:false,right:false,sprint:false,jump:false,interact:false,sit:false,wave:false};const camera=new THREE.PerspectiveCamera();camera.lookAt(0,0,-1);camera.updateMatrixWorld();
  for(const gender of ['male','female'] as const){
   const player=new PlayerController(gender);assert.ok(player.rig instanceof ConceptPlayerRig);const update=(input:PlayerInput)=>player.update(1/60,input,camera,()=>false,()=>0);
   const start=player.position.clone();for(let i=0;i<30;i++)update({...idle,forward:true});const walk=player.position.distanceTo(start);assert.ok(walk>.1);assert.equal(player.currentAction,'walk');
   const sprintStart=player.position.clone();for(let i=0;i<30;i++)update({...idle,forward:true,sprint:true});assert.ok(player.position.distanceTo(sprintStart)>walk);assert.equal(player.currentAction,'sprint');
   update({...idle,jump:true});for(let i=0;i<5;i++)update(idle);assert.ok(player.position.y>0);for(let i=0;i<150;i++)update(idle);assert.ok(player.isGrounded);
   const standing=player.position.clone();player.toggleSitting(new THREE.Vector3(2,.05,-1),Math.PI);update(idle);assert.equal(player.isSitting,true);assert.equal(player.currentAction,'sit_floor');player.setFirstPersonMode(true);assert.equal(player.rig.headGroup.visible,false);player.setFirstPersonMode(false);assert.equal(player.rig.headGroup.visible,true);
   player.toggleSitting();update(idle);assert.equal(player.isSitting,false);assert.ok(player.position.distanceTo(standing)<.01);
  }
 }finally{restore();}
});
test('exported male/female GLBs load in Three.js with all named animation joints and no missing external textures',async()=>{
 for(const gender of ['male','female']){
  const bytes=fs.readFileSync(new URL(`../../../public/models/players/${gender}.glb`,import.meta.url));assert.equal(bytes.toString('ascii',0,4),'glTF');
  const array=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);const result=await new GLTFLoader().parseAsync(array,'');assert.ok(result.scene.children.length);
  const names=result.animations.map(c=>c.name);for(const name of ['idle','walk','run','sprint','jump','sit_floor','sit','wave'])assert.ok(names.includes(name));
  for(const clip of result.animations)for(const track of clip.tracks){const name=track.name.split('.')[0];assert.ok(result.scene.getObjectByName(name),`Unbound animation ${name}`);assert.ok(Array.from(track.values).every(Number.isFinite));}
  const headerLength=bytes.readUInt32LE(12),json=JSON.parse(bytes.toString('utf8',20,20+headerLength));assert.equal(json.images,undefined);assert.equal(json.textures,undefined);assert.ok(bytes.length<600000);
 }
});
