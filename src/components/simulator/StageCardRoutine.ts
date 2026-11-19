import * as THREE from 'three';
import type {ArticulatedCrowdNPC} from './HoiAnWorld.ts';
export const CARD_DRAW_SECONDS=1.2;
export class StageCardRoutine {
 private elapsed=0;private active=-1;private imageUrl:string|undefined;private attached=false;private turn=0;
 constructor(private performers:ArticulatedCrowdNPC[],scene:THREE.Scene){
  for(const host of performers){
   const tube=new THREE.Group();tube.name='stage-card-tube';tube.position.copy(host.basePos).add(new THREE.Vector3(-.185,.8,.35));
   const bamboo=new THREE.MeshStandardMaterial({color:0xa37a40,roughness:.8,side:THREE.DoubleSide});
   const shell=new THREE.Mesh(new THREE.CylinderGeometry(.13,.12,.42,18,1,true),bamboo);tube.add(shell);
   const bottom=new THREE.Mesh(new THREE.CircleGeometry(.12,18),bamboo);bottom.rotation.x=-Math.PI/2;bottom.position.y=-.21;tube.add(bottom);
   const rim=new THREE.Mesh(new THREE.TorusGeometry(.13,.014,6,18),bamboo);rim.rotation.x=Math.PI/2;rim.position.y=.21;tube.add(rim);
   for(let i=0;i<7;i++){const stick=new THREE.Mesh(new THREE.BoxGeometry(.025,.36,.012),bamboo);stick.position.set(Math.cos(i)*.07,.1,Math.sin(i)*.07);stick.rotation.z=Math.sin(i)*.1;tube.add(stick);}
   scene.add(tube);
   const stand=new THREE.Mesh(new THREE.CylinderGeometry(.1,.18,.59,12),bamboo);stand.position.copy(tube.position).add(new THREE.Vector3(0,-.5,0));scene.add(stand);
  }
 }
 begin(imageUrl?:string){this.reset();this.active=this.turn++%this.performers.length;this.imageUrl=imageUrl;this.elapsed=0;}
 reset(){for(const p of this.performers)p.rig.setHeldPlaque();this.active=-1;this.attached=false;}
 update(delta:number){
  if(this.active<0)return;this.elapsed+=delta;
  const host=this.performers[this.active];
  const lift=THREE.MathUtils.smoothstep(this.elapsed,.55,CARD_DRAW_SECONDS);
  if(!this.attached&&this.elapsed>=.55){host.rig.setHeldCards(this.imageUrl?[this.imageUrl]:[],true);this.attached=true;}
  host.rig.leftUpperArm.rotation.set(THREE.MathUtils.lerp(-.5,-.9,lift),0,.02);
  host.rig.leftForearm.rotation.set(THREE.MathUtils.lerp(-.4,-.7,lift),0,0);
  if(this.elapsed<CARD_DRAW_SECONDS)host.rig.headGroup.rotation.x=.15*(1-lift);
 }
}
