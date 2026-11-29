import fs from 'node:fs';import * as THREE from 'three';import {ConceptPlayerRig} from '../src/components/simulator/ConceptPlayerRig.ts';
// Geometry-only preview export; no browser, WebGL or original PNG modification.
const context=new Proxy({}, {get:(_t,key)=>key==='createRadialGradient'?()=>({addColorStop(){}}):()=>{}});
(globalThis as any).document={createElement:()=>({width:0,height:0,getContext:()=>context})};
const views:any[]=[];
for(const gender of ['male','female'] as const)for(const [action,yaw] of [['idle',0],['idle',Math.PI/2],['idle',Math.PI],['sit_floor',0]] as const){
 const rig=new ConceptPlayerRig(gender);rig.applyPose(action,0,true);rig.group.updateMatrixWorld(true);const triangles:any[]=[];
 rig.group.traverseVisible(o=>{if(!(o instanceof THREE.Mesh)||o.material instanceof THREE.MeshBasicMaterial)return;const g=o.geometry,p=g.getAttribute('position'),index=g.index;const material=o.material as THREE.MeshStandardMaterial;const color='#'+material.color.getHexString();
 const points=Array.from({length:p.count},(_,i)=>{const v=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);return [v.x,v.y,v.z];});
 for(let i=0;i<(index?.count||p.count);i+=3){const vertices=[0,1,2].map(j=>points[index?index.getX(i+j):i+j]);triangles.push({v:vertices,color});}
 });views.push({gender,action,yaw,triangles});
}
fs.writeFileSync('data/concept-player-preview.json',JSON.stringify(views));console.log(views.map(v=>({gender:v.gender,action:v.action,triangles:v.triangles.length})));
