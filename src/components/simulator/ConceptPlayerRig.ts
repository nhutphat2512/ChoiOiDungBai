import * as THREE from 'three';
import {HumanoidRig,type HumanoidAction} from './HumanoidRig.ts';

/** Articulated geometry rebuilt from the supplied male/female turnaround images.
 * Shared concept geometry; ConceptNpcRig supplies host/crowd variations.
 * The original HumanoidRig implementation remains unchanged.
 * Materials are solid colors, so there are no texture downloads or atlas seams.
 */
const conceptGeometryCache=new Map<string,THREE.BufferGeometry>();
function sharedConceptGeometry(geometry:THREE.BufferGeometry){
 const key=geometry.userData.conceptKey||JSON.stringify([geometry.type,(geometry as any).parameters]);
 const existing=conceptGeometryCache.get(key);if(existing){geometry.dispose();return existing;}conceptGeometryCache.set(key,geometry);return geometry;
}
export interface ConceptAppearance {shirt?:number;belt?:number;scarf?:number;hair?:number;pants?:number;headscarf?:boolean;hemLength?:number;heightScale?:number;shoulderScale?:number;shorts?:boolean;}
export class ConceptPlayerRig extends HumanoidRig {
 private frontHem!:THREE.Mesh;
 private backHem!:THREE.Mesh;
 constructor(readonly gender:'male'|'female',style:ConceptAppearance={}){
  super({gender,skinHex:0xffca9d,shirtHex:gender==='male'?0xb98350:0xe8aa3e,pantsHex:0x29282c,hairHex:0x232323,shoeHex:0x68432c,outfitStyle:'linen_shirt',hasLinenShirtTexture:false,heightScale:style.heightScale,shoulderScale:style.shoulderScale});
  this.group.name='concept-player-'+gender;
  const skin=new THREE.MeshStandardMaterial({color:0xffca9d,roughness:.85});
  const hair=new THREE.MeshStandardMaterial({color:style.hair??0x232323,roughness:.82});
  const shirt=new THREE.MeshStandardMaterial({color:style.shirt??(gender==='male'?0xb98350:0xe8aa3e),roughness:.85});
  const belt=new THREE.MeshStandardMaterial({color:style.belt??0x704530,roughness:.88});
  const scarf=new THREE.MeshStandardMaterial({color:style.scarf??(gender==='male'?0x8e5749:0xb95d46),roughness:.9});
  const pants=new THREE.MeshStandardMaterial({color:style.pants??0x29282c,roughness:.9});
  const shoe=new THREE.MeshStandardMaterial({color:0x68432c,roughness:.85});
  const mesh=(parent:THREE.Object3D,geometry:THREE.BufferGeometry,material:THREE.Material,x=0,y=0,z=0)=>{
   const item=new THREE.Mesh(sharedConceptGeometry(geometry),material);item.position.set(x,y,z);item.castShadow=true;item.receiveShadow=true;parent.add(item);return item;
  };
  const oval=(parent:THREE.Object3D,material:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>{
   const item=mesh(parent,new THREE.SphereGeometry(1,16,12),material,x,y,z);item.scale.set(sx,sy,sz);return item;
  };
  const lathe=(profile:number[][],depth=.7)=>{const g=new THREE.LatheGeometry(profile.map(([y,r])=>new THREE.Vector2(r,y)),16);g.scale(1,1,depth);g.userData.conceptKey=JSON.stringify([profile,depth]);return g;};
  // The same joints drive movement, seated poses and card attachments as before.
  const clearMeshes=(parent:THREE.Object3D)=>{for(const child of [...parent.children])if(child instanceof THREE.Mesh)parent.remove(child);};
  this.chest.geometry=sharedConceptGeometry(lathe([[0,.145],[.07,gender==='female'?.128:.145],[.25,.155],[.39,.17],[.46,.11]]));
  this.chest.material=shirt;
  for(const child of this.pelvis.children)if(child instanceof THREE.Mesh)child.visible=false;
  for(const arm of [this.leftUpperArm,this.rightUpperArm]){
   clearMeshes(arm);mesh(arm,lathe([[-.265,.049],[-.24,.055],[-.04,.066],[.025,.049]],.88),shirt);
  }
  for(const arm of [this.leftForearm,this.rightForearm]){
   clearMeshes(arm);mesh(arm,lathe([[-.235,.052],[-.02,.05],[.01,.05]],.9),shirt);
   oval(arm,skin,0,-.275,.008,.045,.068,.034);
  }
  for(const leg of [this.leftThigh,this.rightThigh]){
   clearMeshes(leg);mesh(leg,lathe([[-.44,.067],[-.37,.073],[-.06,.082],[.025,.078]],.85),pants);
  }
  for(const leg of [this.leftCalf,this.rightCalf]){
   clearMeshes(leg);mesh(leg,lathe([[-.395,.063],[-.28,.065],[.015,.067]],.85),style.shorts?skin:pants);
   oval(leg,shoe,0,-.405,.035,.073,.054,.115);
  }
  this.neckMesh.material=skin;
  this.headGroup.clear();
  oval(this.headGroup,skin,0,.015,.005,.143,.164,.127);
  for(const x of [-.145,.145])oval(this.headGroup,skin,x,.005,0,.019,.033,.025);
  // Dot eyes and no drawn mouth, matching the supplied concept style.
  for(const x of [-.043,.043])oval(this.headGroup,hair,x,.027,.125,.009,.016,.004);
  const cap=mesh(this.headGroup,new THREE.SphereGeometry(.155,20,14,0,Math.PI*2,0,Math.PI*.43),hair,0,.025,-.003);cap.scale.set(1,1.1,.96);
  if(gender==='female'){
   for(const side of [-1,1]){const lock=oval(this.headGroup,hair,side*.075,.087,.073,.045,.102,.035);lock.rotation.z=side*.65;}
   oval(this.headGroup,hair,0,-.045,-.137,.064,.06,.05);
  }else{
   const fringe=oval(this.headGroup,hair,-.058,.104,.067,.067,.035,.054);fringe.rotation.z=.28;
   oval(this.headGroup,hair,0,.014,-.096,.13,.107,.042);
  }
  if(style.headscarf!==false){
  const band=mesh(this.headGroup,new THREE.TorusGeometry(.135,.022,6,24),scarf,0,.083,-.002);band.rotation.x=Math.PI/2;band.scale.set(1,.88,1);
  const knot=oval(this.headGroup,scarf,.025,.07,-.145,.028,.025,.024);knot.name='headscarf-knot';
  for(const side of [-1,1]){const tail=mesh(this.headGroup,new THREE.BoxGeometry(.037,.115,.013),scarf,side*.027,-.002,-.151);tail.rotation.z=side*.16;}
  }
  const waistband=mesh(this.spine,lathe([[.035,.149],[.085,.149]],.74),belt);waistband.name='waist-sash';
  const sash=mesh(this.spine,new THREE.BoxGeometry(.043,.21,.018),belt,.092,-.026,.119);sash.rotation.z=-.055;
  oval(this.spine,belt,.092,.061,.121,.025,.028,.012);
  // Raised center seam and frog closure use the same muted cloth palette.
  mesh(this.spine,new THREE.BoxGeometry(.006,.34,.004),belt,0,.285,.111);
  mesh(this.spine,new THREE.BoxGeometry(.049,.007,.006),belt,0,.368,.115);
  // Split front/back skirts hinge clear of thighs while sitting.
  this.frontHem=mesh(this.spine,new THREE.CylinderGeometry(.147,.184,style.hemLength??.14,16,1,true,-Math.PI/2,Math.PI),shirt,0,-(style.hemLength??.14)/2,0);this.frontHem.scale.z=.71;
  this.frontHem.name='FrontHem';
  this.backHem=mesh(this.spine,new THREE.CylinderGeometry(.147,.184,style.hemLength??.14,16,1,true,Math.PI/2,Math.PI),shirt,0,-(style.hemLength??.14)/2,0);this.backHem.scale.z=.71;this.backHem.name='BackHem';
  for(const name of ['bodyRoot','pelvis','spine','headGroup','leftUpperArm','leftForearm','rightUpperArm','rightForearm','leftThigh','leftCalf','rightThigh','rightCalf'] as const)this[name].name=name;
 }
 override applyPose(action:HumanoidAction,time:number,grounded=true){
  super.applyPose(action,time,grounded);
  if(this.frontHem){const seated=action==='sit_floor'||action==='sit';this.frontHem.rotation.x=seated?-Math.PI/2:-.04;this.backHem.rotation.x=seated?Math.PI/2:.04;}
 }
}
