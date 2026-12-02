import * as THREE from 'three';
import {ConceptNpcRig} from './ConceptNpcRig.ts';
import type {GameMode} from '../../types/gameResources.ts';
/** Illustrative offering tableau, not a reconstruction of a complete ritual. */
export function createRewardPresentation(mode:GameMode,position:THREE.Vector3,yaw:number,ground:(x:number,z:number)=>number=()=>0){
 const root=new THREE.Group();root.name=`reward-${mode}`;
 root.position.copy(position).add(new THREE.Vector3(Math.sin(yaw)*1.1+Math.cos(yaw)*.35,0,Math.cos(yaw)*1.1-Math.sin(yaw)*.35));
 root.rotation.y=yaw+Math.PI;
 const host=new ConceptNpcRig({gender:'female'},'chi_hieu');
 host.applyPose('sit_floor',0,true);host.leftUpperArm.rotation.set(-.7,0,.1);host.rightUpperArm.rotation.set(-.7,0,-.1);host.leftForearm.rotation.set(-.9,0,0);host.rightForearm.rotation.set(-.9,0,0);root.add(host.group);
 const gold=new THREE.MeshStandardMaterial({color:0xc59b4e,metalness:.25,roughness:.5});
 const tray=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.04,24),gold);tray.position.set(0,.43,.43);root.add(tray);
 const giftOffset=0;
 if(mode==='binh_dinh'){
  const cup=new THREE.Mesh(new THREE.CylinderGeometry(.07,.045,.1,16),new THREE.MeshStandardMaterial({color:0xf4e9d8}));cup.name='bau-da-ceremonial-cup';cup.position.set(-.14,.5+giftOffset,.43);root.add(cup);
  const liquid=new THREE.Mesh(new THREE.CircleGeometry(.058,16),new THREE.MeshStandardMaterial({color:0xe2cba3,transparent:true,opacity:.7}));liquid.rotation.x=-Math.PI/2;liquid.position.set(-.14,.548+giftOffset,.43);root.add(liquid);
  const envelope=new THREE.Mesh(new THREE.BoxGeometry(.18,.015,.13),new THREE.MeshStandardMaterial({color:0xaf3029}));envelope.position.set(.13,.46+giftOffset,.43);root.add(envelope);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.5,6),gold);pole.position.set(.27,.69+giftOffset,.5);root.add(pole);
  const flag=new THREE.Mesh(new THREE.PlaneGeometry(.2,.14),new THREE.MeshStandardMaterial({color:0xe8c64c,side:THREE.DoubleSide}));flag.position.set(.17,.85+giftOffset,.5);root.add(flag);
 }else{
  const lantern=new THREE.Mesh(new THREE.SphereGeometry(.16,12,8),new THREE.MeshStandardMaterial({color:0xd64f2d,emissive:0xb74519,emissiveIntensity:.3}));lantern.name='hoi-an-souvenir-lantern';lantern.scale.y=1.15;lantern.position.set(0,.64+giftOffset,.43);root.add(lantern);
  const handle=new THREE.Mesh(new THREE.TorusGeometry(.055,.008,6,16),gold);handle.position.set(0,.85+giftOffset,.43);root.add(handle);
 }
 const support=(x:number,z:number)=>position.y>1?position.y:ground(x,z);root.position.y=support(root.position.x,root.position.z);
 const target=root.position.clone();root.position.add(new THREE.Vector3(Math.sin(yaw)*.15,0,Math.cos(yaw)*.15));root.position.y=support(root.position.x,root.position.z);root.userData.approach={target,host,ground:support,time:0};
 return root;
}

/** A short shared approach before offering the souvenir; no drinking animation. */
export function updateRewardPresentation(root:THREE.Group,dt:number){
 const a=root.userData.approach;if(!a)return;
 a.time+=dt;root.position.lerp(a.target,Math.min(1,dt*3));root.position.y=a.ground(root.position.x,root.position.z);
 if(root.position.distanceTo(a.target)>.025){a.host.applyPose('walk',a.time*5,true);return;}
 root.position.copy(a.target);a.host.applyPose('sit_floor',0,true);a.host.leftUpperArm.rotation.set(-.7,0,.1);a.host.rightUpperArm.rotation.set(-.7,0,-.1);a.host.leftForearm.rotation.set(-.9,0,0);a.host.rightForearm.rotation.set(-.9,0,0);delete root.userData.approach;
}
