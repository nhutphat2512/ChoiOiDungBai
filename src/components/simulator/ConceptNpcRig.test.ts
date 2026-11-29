import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import * as THREE from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {ConceptNpcRig,type ConceptNpcRole} from './ConceptNpcRig.ts';import {HoiAnWorld} from './HoiAnWorld.ts';import {StageCardRoutine} from './StageCardRoutine.ts';import {FestivalPresentation} from './FestivalPresentation.ts';
function stub(){const previous=Object.getOwnPropertyDescriptor(globalThis,'document');const ctx=new Proxy({}, {get:(_t,key)=>key==='createRadialGradient'||key==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}});Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({width:0,height:0,getContext:()=>ctx})}});return ()=>{if(previous)Object.defineProperty(globalThis,'document',previous);else delete (globalThis as any).document;};}
const roles:ConceptNpcRole[]=['anh_hieu','chi_hieu','seated','tourist','elder','child','helper','spectator'];
test('reference host/crowd variants preserve joint API, appearance distinctions and shared geometry',()=>{
 const restore=stub();try{
  for(const role of roles){const rig=new ConceptNpcRig({},role);assert.equal(rig.conceptRole,role);for(const action of ['idle','walk','perform','wave','sit_floor'] as const){rig.applyPose(action,.7,true);rig.group.updateMatrixWorld(true);rig.group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));assert.equal(rig.headGroup.visible,true);}
   if(role==='tourist'){assert.ok(rig.headGroup.getObjectByName('straw-brim'));assert.ok(rig.spine.getObjectByName('tourist-camera'));}
   if(role==='elder'){assert.ok(rig.headGroup.getObjectByName('elder-beard'));assert.ok(rig.rightForearm.getObjectByName('walking-cane'));}
   if(role==='helper')assert.ok(rig.rightForearm.getObjectByName('helper-card-back-0'));
   if(role==='child')assert.ok(rig.bodyRoot.scale.y<.8);
  }
  const man=new ConceptNpcRig({},'anh_hieu'),woman=new ConceptNpcRig({},'chi_hieu');assert.equal(man.gender,'male');assert.equal(woman.gender,'female');assert.equal((man.chest.material as THREE.MeshStandardMaterial).color.getHex(),0xc54b32);assert.equal((woman.chest.material as THREE.MeshStandardMaterial).color.getHex(),0xb84037);
  const second=new ConceptNpcRig({},'anh_hieu');assert.equal(man.chest.geometry,second.chest.geometry);assert.notEqual(man.headGroup,second.headGroup);
 }finally{restore();}
});
test('both maps use concept hosts and crowd while keeping performer/seat/interaction roles',()=>{
 const restore=stub();try{for(const mode of ['hoi_an','binh_dinh'] as const){const world=new HoiAnWorld(new THREE.Scene(),mode);assert.ok(world.realisticCrowd.length>10);assert.ok(world.realisticCrowd.every(n=>n.rig instanceof ConceptNpcRig));const hosts=world.realisticCrowd.filter(n=>n.role==='performer');assert.equal(hosts.length,2);assert.deepEqual(hosts.map(n=>(n.rig as ConceptNpcRig).conceptRole),['anh_hieu','chi_hieu']);assert.ok(world.realisticCrowd.some(n=>n.role==='seated'));assert.ok(world.interactiveSpots.some(s=>s.type==='seat'));}}
 finally{restore();}
});
test('new hosts still draw/hold cards and deliver flags to the same seated recipient',()=>{
 const restore=stub(),old=THREE.TextureLoader.prototype.load;
 THREE.TextureLoader.prototype.load=function(_url,onLoad){const texture=new THREE.Texture<HTMLImageElement>();texture.image={width:200,height:600} as HTMLImageElement;onLoad?.(texture);return texture;};
 try{
  const actor=(role:ConceptNpcRole,x:number,npcRole:string)=>{const rig=new ConceptNpcRig({},role);rig.group.position.set(x,0,-2);return {rig,group:rig.group,basePos:rig.group.position.clone(),targetPos:rig.group.position.clone(),walkSpeed:0,animTime:0,yaw:0,name:role,role:npcRole,idleAction:'idle',pauseTimer:0} as any;};
  const hosts=[actor('anh_hieu',-1,'performer'),actor('chi_hieu',1,'performer')],seated=actor('seated',0,'seated');const scene=new THREE.Scene();hosts.forEach(n=>scene.add(n.group));scene.add(seated.group);
  const routine=new StageCardRoutine(hosts,scene);routine.begin('/test/card.png');routine.update(1.3);assert.ok(hosts[0].rig.leftForearm.getObjectByName('held-festival-plaque'));assert.equal(hosts[0].rig.headGroup.visible,true);
  const presentation=new FestivalPresentation(scene,[...hosts,seated],()=>0);presentation.sync({drawnCardsHistory:[{}],playerPlaque:{cards:[]},npcChòiPlaques:[{matchedCount:1}]} as any,new THREE.Vector3(4,0,4));assert.equal(presentation.busy,true);
  for(let i=0;i<600&&presentation.busy;i++)presentation.update(.1);assert.equal(presentation.busy,false);assert.ok(scene.getObjectByName('hit-npc-0-1'));assert.ok(hosts.every(n=>n.group.position.distanceTo(n.basePos)<.01));routine.reset();assert.equal(hosts[0].rig.leftForearm.getObjectByName('held-festival-plaque'),undefined);
 }finally{THREE.TextureLoader.prototype.load=old;restore();}
});
test('all exported host/NPC GLBs load with perform and walking animations, no external textures',async()=>{
 for(const role of roles){const bytes=fs.readFileSync(new URL(`../../../public/models/npcs/${role}.glb`,import.meta.url));const result=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');assert.ok(result.scene.children.length);for(const name of ['idle','walk','perform','sit_floor','wave'])assert.ok(result.animations.some(c=>c.name===name));for(const clip of result.animations)for(const track of clip.tracks)assert.ok(result.scene.getObjectByName(track.name.split('.')[0]));assert.ok(bytes.length<650000);}
});
