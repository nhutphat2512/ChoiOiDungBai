import fs from 'node:fs';import * as THREE from 'three';import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
import {ConceptPlayerRig} from '../src/components/simulator/ConceptPlayerRig.ts';import type {HumanoidAction} from '../src/components/simulator/HumanoidRig.ts';
const context=new Proxy({}, {get:(_t,key)=>key==='createRadialGradient'?()=>({addColorStop(){}}):()=>{}});
(globalThis as any).document={createElement:()=>({width:0,height:0,getContext:()=>context})};
(globalThis as any).FileReader=class {result:any;onloadend:any;readAsArrayBuffer(blob:Blob){blob.arrayBuffer().then(data=>{this.result=data;this.onloadend?.();});}};
fs.mkdirSync('public/models/players',{recursive:true});
for(const gender of ['male','female'] as const){
 const rig=new ConceptPlayerRig(gender);const clips:THREE.AnimationClip[]=[];
 const nodes=[rig.pelvis,rig.spine,rig.headGroup,rig.leftUpperArm,rig.leftForearm,rig.rightUpperArm,rig.rightForearm,rig.leftThigh,rig.leftCalf,rig.rightThigh,rig.rightCalf,rig.group.getObjectByName('FrontHem')!,rig.group.getObjectByName('BackHem')!];
 for(const action of ['idle','walk','run','sprint','jump','sit_floor','sit','wave'] as HumanoidAction[]){
  const samples=nodes.map(()=>({position:[] as number[],rotation:[] as number[]}));const times:number[]=[];
  const duration=action==='walk'||action==='run'||action==='sprint'?Math.PI*2:2;
  for(let i=0;i<=60;i++){
   const time=i/60*duration;times.push(time);rig.applyPose(action,time,action!=='jump');
   nodes.forEach((node,j)=>{samples[j].position.push(node.position.x,node.position.y,node.position.z);samples[j].rotation.push(node.quaternion.x,node.quaternion.y,node.quaternion.z,node.quaternion.w);});
  }
  const tracks=nodes.flatMap((node,j)=>[new THREE.VectorKeyframeTrack(node.name+'.position',times,samples[j].position),new THREE.QuaternionKeyframeTrack(node.name+'.quaternion',times,samples[j].rotation)]);
  clips.push(new THREE.AnimationClip(action,duration,tracks));
 }
 rig.applyPose('idle',0,true);
 // Contact shadow is runtime-only, not part of the portable model or its textures.
 for(const child of [...rig.group.children])if(child instanceof THREE.Mesh&&child.material instanceof THREE.MeshBasicMaterial)rig.group.remove(child);
 const result=await new GLTFExporter().parseAsync(rig.group,{binary:true,animations:clips,onlyVisible:true});
 if(!(result instanceof ArrayBuffer))throw Error('Expected GLB');
 const target='public/models/players/'+gender+'.glb';fs.writeFileSync(target,Buffer.from(result));console.log(target, result.byteLength);
}
