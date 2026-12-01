import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';import {nameplateText,createNameplate,updateNameplate,disposeNameplate} from '../../multiplayer/nameplate.ts';
test('plain name text retains Vietnamese and truncates long/control-character names',()=>{assert.equal(nameplateText('Nguyễn An'.normalize('NFD')),'Nguyễn An');assert.equal(nameplateText('A\nB'),'A B');assert.equal(Array.from(nameplateText('Tên nhân vật quá dài che cả màn hình')).length,20);assert.ok(nameplateText('x'.repeat(50)).endsWith('…'));});
test('nameplate draws only text, keeps 14px glyph height at near/far and zoom, uses real depth and releases resources',()=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'document'),drawn:string[]=[];const context:any={measureText:()=>({width:140}),strokeText:()=>drawn.push('strokeText'),fillText:()=>drawn.push('fillText')};Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({width:0,height:0,getContext:()=>context})}});
 try{const label=createNameplate('Nguyễn An');assert.deepEqual(drawn,['strokeText','fillText']);assert.equal(label.material.sizeAttenuation,false);assert.equal(label.material.depthTest,true);const camera=new THREE.PerspectiveCamera(60,1,0.1,100),height=800;
 const pixels=()=>label.scale.y*height/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)));
 for(const z of [1,3,10]){label.position.z=-z;label.visible=true;updateNameplate(label,camera,height);assert.ok(Math.abs(pixels()-22)<1e-8);assert.ok(Math.abs(pixels()*28/44-14)<1e-8);}
 camera.fov=35;updateNameplate(label,camera,height);assert.ok(Math.abs(pixels()-22)<1e-8);label.position.z=-30;label.visible=true;updateNameplate(label,camera,height);assert.equal(label.visible,false);
 let textureDisposed=false,materialDisposed=false;label.material.map!.addEventListener('dispose',()=>{textureDisposed=true;});label.material.addEventListener('dispose',()=>{materialDisposed=true;});disposeNameplate(label);assert.ok(textureDisposed&&materialDisposed);
 }finally{if(old)Object.defineProperty(globalThis,'document',old);else delete (globalThis as any).document;}
});
