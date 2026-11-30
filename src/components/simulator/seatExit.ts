import * as THREE from 'three';
/** Choose ground beside the hut, never inside the solid floor/rail/ladder. */
export function safeSeatExit(anchor:THREE.Vector3,yaw:number,blocked:(p:THREE.Vector3)=>boolean,ground:(x:number,z:number)=>number){
 for(const distance of [2.2,2.8,3.5])for(const angle of [yaw+Math.PI/2,yaw-Math.PI/2,yaw,yaw+Math.PI]){
  const p=new THREE.Vector3(anchor.x+Math.sin(angle)*distance,0,anchor.z+Math.cos(angle)*distance);p.y=ground(p.x,p.z);
  if(p.y<.3&&!blocked(p))return p;
 }
 return null;
}
