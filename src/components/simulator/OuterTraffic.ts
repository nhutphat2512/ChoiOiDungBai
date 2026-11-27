import * as THREE from 'three';
/** Fictional perimeter approach road, outside the pedestrian festival and historic centre. */
export function outerRoadCurve(){
 const points:THREE.Vector3[]=[];
 // Rounded corners avoid instantaneous reversals; coordinates leave frontage clear.
 for(const [cx,cz,start] of [[66,-38,0],[ -66,-38,Math.PI/2],[-66,-41,Math.PI],[66,-41,Math.PI*1.5]]){
  for(let i=0;i<=8;i++){const a=start+i*Math.PI/16;points.push(new THREE.Vector3(cx+Math.cos(a)*3,0,cz+Math.sin(a)*3));}
 }
 return new THREE.CatmullRomCurve3(points,true,'centripetal');
}
export function advanceTraffic(car:THREE.Object3D,curve:THREE.Curve<THREE.Vector3>,distance:number,obstacles:THREE.Box3[],people:THREE.Vector3[]){
 const length=curve.getLength(),t=((distance%length)+length)%length/length;
 const position=curve.getPointAt(t),direction=curve.getTangentAt(t);
 const yaw=Math.atan2(direction.x,direction.z);
 const box=new THREE.Box3().setFromCenterAndSize(position.clone().add(new THREE.Vector3(0,.8,0)),new THREE.Vector3(4.8,1.6,4.8));
 const own=car.userData.collider as THREE.Box3;
 if(obstacles.some(b=>b!==own&&b.intersectsBox(box))||people.some(p=>p.distanceToSquared(position)<25))return false;
 car.position.copy(position);car.rotation.y=yaw;car.updateMatrixWorld(true);own?.setFromObject(car);return true;
}
