import * as THREE from 'three';
import {FLAG_DELIVERY_MS} from '../../multiplayer/protocol.ts';
import type {GameState} from './BaiChoiGameEngine.ts';
import type {ArticulatedCrowdNPC} from './HoiAnWorld.ts';
export type FestivalRecipient={key:string;position:THREE.Vector3;count:number};
type Job={key:string;position:THREE.Vector3;count:number};
export class FestivalPresentation {
 private counts=new Map<string,number>();private jobs:Job[]=[];private active:Job|null=null;private path:THREE.Vector3[]=[];private host:ArticulatedCrowdNPC|null=null;private phase='';private pause=0;
 private timed=false;
 private marks=new THREE.Group();private nextHost=0;private speed=5;
 constructor(private scene:THREE.Scene,private crowd:ArticulatedCrowdNPC[],private ground:(x:number,z:number)=>number){this.marks.name='festival-hit-marks';scene.add(this.marks);}
 get busy(){return !!this.active||this.jobs.length>0;}
 clear(){
  if(this.host){this.host.group.position.copy(this.host.basePos);this.host.group.rotation.y=this.host.yaw;}
  this.timed=false;this.jobs=[];this.active=null;this.host=null;this.counts.clear();
  for(const c of [...this.marks.children]){c.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});c.removeFromParent();}
  for(const npc of this.crowd)if(npc.role==='seated')npc.rig.setHeldPlaque();
 }
 sync(state:GameState,player:THREE.Vector3){
  const seated=this.crowd.filter(n=>n.role==='seated'&&n.group.visible);
  if(!state.drawnCardsHistory.length){this.clear();seated.forEach((npc,i)=>{const hand=state.npcChòiPlaques[i%state.npcChòiPlaques.length];if(hand.imageUrl)npc.rig.setHeldPlaque(hand.imageUrl);else npc.rig.setHeldCards((hand.cards||[]).flatMap(c=>c.handImageUrl?[c.handImageUrl]:[]));});}
  this.syncRecipients([{key:'player',position:player,count:state.playerPlaque.cards.filter(c=>c.matched).length},...state.npcChòiPlaques.flatMap((npc,i)=>seated[i]?[{key:`npc-${i}`,position:seated[i].basePos,count:npc.matchedCount}]:[])]);
 }
 syncRecipients(recipients:FestivalRecipient[]){
  for(const {key,position,count} of recipients){const old=this.counts.get(key)||0;for(let next=old+1;next<=Math.min(3,count);next++)this.jobs.push({key,position:position.clone(),count:next});this.counts.set(key,count);}
 }

 syncTimeline(awards:{memberId:string;count:number;at:number}[],recipients:FestivalRecipient[],now:number){
  this.timed=true;const hosts=this.crowd.filter(n=>n.role==='performer');
  for(const host of hosts){host.group.position.copy(host.basePos);host.group.rotation.y=host.yaw;}
  awards.forEach((award,index)=>{
   const recipient=recipients.find(r=>r.key==='online-'+award.memberId);if(!recipient||!hosts.length)return;
   const elapsed=(now-award.at)/1000;if(elapsed<0)return;
   const host=hosts[index%hosts.length],middle=new THREE.Vector3(0,0,-1.5),target=recipient.position.clone();target.addScaledVector(new THREE.Vector3(-target.x,0,-target.z).normalize(),1.9);target.y=this.ground(target.x,target.z);
   const points=[host.basePos,middle,target,middle,host.basePos];
   const lengths=points.slice(1).map((p,i)=>p.distanceTo(points[i])),total=lengths.reduce((a,b)=>a+b,0),duration=FLAG_DELIVERY_MS/1000;
   if(elapsed<duration){let distance=Math.min(1,elapsed/(duration-.3))*total;for(let i=0;i<lengths.length;i++){if(distance<=lengths[i]){host.group.position.copy(points[i]).lerp(points[i+1],distance/Math.max(.001,lengths[i]));const direction=points[i+1].clone().sub(points[i]);host.group.rotation.y=Math.atan2(direction.x,direction.z);host.rig.applyPose('walk',elapsed*5,true);break;}distance-=lengths[i];}}
   if(elapsed>=duration*.45){const key=`hit-${recipient.key}-${award.count}`;if(!this.marks.getObjectByName(key))this.addMark({key:recipient.key,position:recipient.position,count:award.count});}
  });
 }
 private addMark(job:Job){
  const material=new THREE.MeshStandardMaterial({color:0xe6bf43,side:THREE.DoubleSide}),group=new THREE.Group();group.name=`hit-${job.key}-${job.count}`;group.position.copy(job.position).add(new THREE.Vector3(.8+(job.count-1)*.24,.03,.3));
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.65,6),material);pole.position.y=.325;group.add(pole);
  const shape=new THREE.Shape();shape.moveTo(0,0);shape.lineTo(.26,-.1);shape.lineTo(0,-.2);shape.closePath();const flag=new THREE.Mesh(new THREE.ShapeGeometry(shape),material);flag.position.y=.62;group.add(flag);this.marks.add(group);
 }
 update(dt:number){
  if(this.timed)return;
  if(!this.active&&this.jobs.length){this.active=this.jobs.shift()!;const hosts=this.crowd.filter(n=>n.role==='performer');this.host=hosts[this.nextHost++%hosts.length];const target=this.active.position.clone();const toward=new THREE.Vector3(-target.x,0,-target.z).normalize();target.addScaledVector(toward,1.9);target.y=this.ground(target.x,target.z);const middle=new THREE.Vector3(0,0,-1.5);this.speed=(this.host.group.position.distanceTo(middle)+2*middle.distanceTo(target)+middle.distanceTo(this.host.basePos))/(FLAG_DELIVERY_MS/1000-1.5);this.path=[middle,target];this.phase='out';}
  if(!this.host||!this.active)return;
  const npc=this.host;
  if(this.pause>0){this.pause-=dt;npc.rig.applyPose('wave',0,true);return;}
  const target=this.path[0];
  if(target){const diff=target.clone().sub(npc.group.position);const distance=diff.length();if(distance<.12){npc.group.position.copy(target);this.path.shift();}else{npc.group.position.addScaledVector(diff.normalize(),Math.min(distance,dt*this.speed));npc.group.rotation.y=Math.atan2(diff.x,diff.z);npc.animTime+=dt*this.speed;npc.rig.applyPose('walk',npc.animTime,true);npc.rig.leftUpperArm.rotation.x=-.9;npc.rig.leftForearm.rotation.x=-.7;}return;}
  if(this.phase==='out'){
   this.addMark(this.active);
   this.path=[new THREE.Vector3(0,0,-1.5),npc.basePos.clone()];this.phase='return';this.pause=.6;
  }else{npc.group.position.copy(npc.basePos);npc.group.rotation.y=npc.yaw;this.host=null;this.active=null;}
 }
}
