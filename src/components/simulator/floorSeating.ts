import * as THREE from 'three';
const solved=new WeakMap<object,Array<{thigh:THREE.Quaternion;calf:THREE.Quaternion;sole:THREE.Quaternion;position:THREE.Vector3}>>();
/** Two-bone cross-legged pose derived from actual joint lengths, with soles parallel to the seating surface. */
export function applyFloorLegs(rig:{pelvis:THREE.Group;leftThigh:THREE.Group;rightThigh:THREE.Group;leftCalf:THREE.Group;rightCalf:THREE.Group}){
 rig.pelvis.position.y=.14;
 const cached=solved.get(rig);
 if(cached){for(const [i,thigh,calf] of [[0,rig.leftThigh,rig.leftCalf],[1,rig.rightThigh,rig.rightCalf]] as const){const p=cached[i];thigh.quaternion.copy(p.thigh);calf.quaternion.copy(p.calf);const sole=calf.getObjectByName('concept-shoe');if(sole){sole.quaternion.copy(p.sole);sole.position.copy(p.position);}}return;}
 const poses:NonNullable<ReturnType<typeof solved.get>>=[];
 for(const [side,thigh,calf] of [[-1,rig.leftThigh,rig.leftCalf],[1,rig.rightThigh,rig.rightCalf]] as const){
  const hip=thigh.position.clone().add(new THREE.Vector3(0,.14,0)),ankle=new THREE.Vector3(-side*.09,.09,.49+(side===1?.025:0));
  const length1=calf.position.length(),length2=.405,direction=ankle.clone().sub(hip),distance=direction.length();direction.normalize();
  const along=(length1*length1-length2*length2+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,length1*length1-along*along));
  const pole=new THREE.Vector3(side,0,0);pole.addScaledVector(direction,-pole.dot(direction)).normalize();
  const knee=hip.clone().addScaledVector(direction,along).addScaledVector(pole,height);
  const thighQ=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,-1,0),knee.clone().sub(hip).normalize());
  const calfQ=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,-1,0),ankle.clone().sub(knee).normalize());
  thigh.quaternion.copy(thighQ);calf.quaternion.copy(thighQ.clone().invert().multiply(calfQ));
  const sole=calf.getObjectByName('concept-shoe');if(sole){sole.quaternion.copy(calfQ.clone().invert());sole.position.copy(new THREE.Vector3(0,-length2,0)).add(new THREE.Vector3(0,-.036,0).applyQuaternion(calfQ.clone().invert()));}
  const shoe=calf.getObjectByName('concept-shoe');poses.push({thigh:thigh.quaternion.clone(),calf:calf.quaternion.clone(),sole:shoe?.quaternion.clone()||new THREE.Quaternion(),position:shoe?.position.clone()||new THREE.Vector3()});
 }
 solved.set(rig,poses);
}
