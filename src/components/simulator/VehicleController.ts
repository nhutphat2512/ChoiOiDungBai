import * as THREE from 'three';
import type {PlayerController,PlayerInput} from './PlayerController.ts';
import type {HoiAnWorld} from './HoiAnWorld.ts';
export class VehicleController {
 public active:THREE.Object3D|null=null;public speed=0;private yaw=0;private travel=0;private savedVisible=true;
 constructor(private world:HoiAnWorld,private player:PlayerController){}
 mount(vehicle:THREE.Object3D){if(this.active||this.player.isSitting||this.player.position.distanceTo(vehicle.getWorldPosition(new THREE.Vector3()))>4)return false;this.active=vehicle;this.speed=0;this.yaw=vehicle.rotation.y;this.savedVisible=this.player.group.visible;this.sync();return true;}
 private sync(){const v=this.active!;this.player.position.copy(v.position);this.player.position.y+=v.userData.kind==='car'?.15:.1;this.player.group.rotation.y=this.yaw;this.player.group.visible=v.userData.kind!=='car';this.player.currentAction='idle';this.player.currentSpeedKmh=Math.abs(this.speed)*3.6;this.player.rig.applyPose('sit',0,true);if(v.userData.kind!=='car'){this.player.rig.pelvis.position.y=v.userData.kind==='bicycle'?.9:.75;this.player.position.add(new THREE.Vector3(-Math.sin(this.yaw)*.25,0,-Math.cos(this.yaw)*.25));for(const arm of [this.player.rig.leftUpperArm,this.player.rig.rightUpperArm])arm.rotation.x=-.9;for(const arm of [this.player.rig.leftForearm,this.player.rig.rightForearm])arm.rotation.x=-.65;if(v.userData.kind==='bicycle'&&Math.abs(this.speed)>.1){const phase=Math.sin(this.travel*3);this.player.rig.leftThigh.rotation.x=-1.2+phase*.3;this.player.rig.rightThigh.rotation.x=-1.2-phase*.3;this.player.rig.leftCalf.rotation.x=1.5-phase*.4;this.player.rig.rightCalf.rotation.x=1.5+phase*.4;}}}
 update(dt:number,input:PlayerInput){
  const v=this.active;if(!v)return;dt=Math.min(dt,.1);const bicycle=v.userData.kind==='bicycle',max=bicycle?5:9;
  const throttle=Number(input.forward)-Number(input.backward);this.speed=THREE.MathUtils.clamp(this.speed+throttle*(bicycle?2.5:4)*dt,-3,max);
  if(!throttle)this.speed*=Math.exp(-2.2*dt);if(input.jump)this.speed*=Math.exp(-12*dt);
  const steps=Math.max(1,Math.ceil(Math.abs(this.speed)*dt/.18));
  for(let i=0;i<steps;i++){
   const yaw=this.yaw+(Number(input.left)-Number(input.right))*Math.min(Math.abs(this.speed),3)*.45*dt/steps*Math.sign(this.speed);
   const p=v.position.clone().add(new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)).multiplyScalar(this.speed*dt/steps));
   if(this.blocked(p,yaw)){this.speed=0;break;}this.yaw=yaw;v.position.copy(p);v.position.y=this.world.getGroundHeight(p.x,p.z);v.rotation.y=yaw;
  }
  this.travel+=this.speed*dt;v.traverse(o=>{if(o.userData.rollingAxis==='y')o.rotateY(this.speed*dt/.34);if(o.userData.rollingAxis==='z')o.rotateZ(this.speed*dt/.34);});
  v.updateMatrixWorld(true);(v.userData.collider as THREE.Box3)?.setFromObject(v);this.sync();
 }
 private blocked(p:THREE.Vector3,yaw:number){
  const v=this.active!,width=v.userData.kind==='car'?.9:.38,length=v.userData.kind==='car'?1.9:.9;
  for(const npc of this.world.realisticCrowd){if(!npc.group.visible||Math.abs(npc.group.position.y-p.y)>1)continue;const dx=npc.group.position.x-p.x,dz=npc.group.position.z-p.z;if(Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))<width+.45&&Math.abs(dx*Math.sin(yaw)+dz*Math.cos(yaw))<length+.45)return true;}
  if(Math.abs(p.x)<15&&p.z>-11&&p.z<15)return true; // pedestrian festival area
  if(Math.abs(this.world.getGroundHeight(p.x,p.z)-v.position.y)>.45)return true;
  for(const x of [-width,0,width])for(const z of [-length,0,length]){
   const point=new THREE.Vector3(p.x+x*Math.cos(yaw)+z*Math.sin(yaw),p.y,p.z-x*Math.sin(yaw)+z*Math.cos(yaw));
   if(this.world.isColliding(point,v.userData.collider))return true;
  }return false;
 }
 forceExit(){if(this.active)this.active.visible=true;this.active=null;this.speed=0;this.player.group.visible=this.savedVisible;this.player.currentSpeedKmh=0;}
 dismount(){
  const v=this.active;if(!v)return true;this.speed=0;v.visible=true;
  for(const [x,z] of [[2,0],[-2,0],[0,-3],[0,3]]){
   const p=new THREE.Vector3(v.position.x+x*Math.cos(this.yaw)+z*Math.sin(this.yaw),0,v.position.z-x*Math.sin(this.yaw)+z*Math.cos(this.yaw));p.y=this.world.getGroundHeight(p.x,p.z);
   if(this.world.isColliding(p))continue;this.active=null;this.player.group.visible=this.savedVisible;this.player.resetPosition(p);return true;
  }return false;
 }
}
