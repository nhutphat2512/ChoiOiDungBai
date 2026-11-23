import * as THREE from 'three';
import {ConceptPlayerRig,type ConceptAppearance} from './ConceptPlayerRig.ts';
import type {HumanoidAppearance,HumanoidAction} from './HumanoidRig.ts';
export type ConceptNpcRole='anh_hieu'|'chi_hieu'|'seated'|'spectator'|'tourist'|'elder'|'child'|'helper'|'musician'|'vendor';
/** Same articulated joints/held-card API as the player, with role-specific reference styling. */
export class ConceptNpcRig extends ConceptPlayerRig {
 readonly conceptRole:ConceptNpcRole;
 constructor(appearance:HumanoidAppearance={},role?:ConceptNpcRole){
  const feminine=appearance.gender==='female'||['low_bun','long_wavy','bob_cut','high_ponytail'].includes(appearance.hairStyle||'');
  const selected=role||(appearance.prop==='camera'?'tourist':appearance.hairStyle==='elder_neat'?'elder':'spectator');
  const female=selected==='chi_hieu'||selected==='helper'||(selected!=='anh_hieu'&&feminine);
  const style:ConceptAppearance={shirt:appearance.shirtHex??0xb98350,headscarf:!['seated','elder','child','tourist'].includes(selected),heightScale:appearance.heightScale??1,shoulderScale:appearance.shoulderScale??1};
  if(selected==='anh_hieu')Object.assign(style,{shirt:0xc54b32,scarf:0xc14b38,belt:0x75432d,hemLength:.27});
  if(selected==='chi_hieu')Object.assign(style,{shirt:0xb84037,scarf:0xb94f39,belt:0xeab344,hemLength:.27});
  if(selected==='seated')style.shirt=0xead7b7;
  if(selected==='tourist')Object.assign(style,{shirt:0x7aada3,headscarf:false});
  if(selected==='elder')Object.assign(style,{shirt:0x684b3b,pants:0x503c31,hair:0xa49c8d,headscarf:false});
  if(selected==='child')Object.assign(style,{shirt:0xe8b141,pants:0x714b32,shorts:true,headscarf:false,heightScale:(appearance.heightScale??1)*.72,shoulderScale:.92});
  if(selected==='helper')Object.assign(style,{shirt:0xe0a73c,headscarf:true});
  super(female?'female':'male',style);this.conceptRole=selected;this.group.name='concept-npc-'+selected;
  const material=(color:number)=>new THREE.MeshStandardMaterial({color,roughness:.85});
  const add=(parent:THREE.Object3D,geometry:THREE.BufferGeometry,color:number,name:string,x:number,y:number,z:number)=>{const m=new THREE.Mesh(geometry,material(color));m.name=name;m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;};
  if(selected==='elder'){
   const beard=add(this.headGroup,new THREE.ConeGeometry(.025,.07,10),0xddd6c6,'elder-beard',0,-.105,.107);beard.rotation.z=Math.PI;
   add(this.rightForearm,new THREE.CylinderGeometry(.014,.018,.78,8),0x9c743f,'walking-cane',0,-.60,.035);
  }
  if(selected==='helper')for(let i=0;i<5;i++){
   const card=add(this.rightForearm,new THREE.BoxGeometry(.032,.17,.006),0xe9d4a2,'helper-card-back-'+i,(i-2)*.018,-.27,.045);card.rotation.z=(i-2)*.12;
  }
  if(selected==='tourist'){
   add(this.headGroup,new THREE.CylinderGeometry(.24,.24,.018,20),0xe1bb72,'straw-brim',0,.18,-.006);
   add(this.headGroup,new THREE.CylinderGeometry(.135,.165,.075,16),0xd7b06d,'straw-crown',0,.223,-.006);
   for(const x of [-.105,.105])add(this.spine,new THREE.BoxGeometry(.018,.32,.012),0x4c4939,'camera-strap',x,.28,.117);
   add(this.spine,new THREE.BoxGeometry(.16,.10,.055),0x30383a,'tourist-camera',0,.17,.14);
   const lens=add(this.spine,new THREE.CylinderGeometry(.037,.037,.033,12),0x1a262c,'camera-lens',0,.17,.184);lens.rotation.x=Math.PI/2;
  }
 }
 override applyPose(action:HumanoidAction,time:number,grounded=true){
  super.applyPose(action,time,grounded);
  const cane=this.rightForearm.getObjectByName('walking-cane');
  if(cane){const seated=action==='sit_floor'||action==='sit';cane.rotation.z=seated?Math.PI/2:0;cane.position.set(seated?.25:0,seated?-.29:-.60,.035);}
 }
}
