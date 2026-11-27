import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {outerRoadCurve,advanceTraffic} from './OuterTraffic.ts';
import {streetVehicle} from './StreetVehicles.ts';
test('perimeter traffic loops continuously outside festival, with smooth forward tangents',()=>{
 const curve=outerRoadCurve(),car=streetVehicle('car');car.userData.collider=new THREE.Box3();
 let previous:THREE.Vector3|undefined;
 for(let i=0;i<=2000;i++){
  const t=i/2000,p=curve.getPointAt(t),direction=curve.getTangentAt(t);
  assert.ok(p.z<-31&&p.z>-49&&Math.abs(p.x)<73);
  if(previous)assert.ok(previous.dot(direction)>.95,'no abrupt turn');previous=direction;
  assert.equal(advanceTraffic(car,curve,curve.getLength()*t,[],[]),true);
 }
 assert.ok(car.position.distanceTo(curve.getPointAt(0))<.001);
});
test('traffic stops before people and obstacles without teleporting through them',()=>{
 const curve=outerRoadCurve(),car=streetVehicle('car');car.userData.collider=new THREE.Box3();
 assert.equal(advanceTraffic(car,curve,0,[],[]),true);const old=car.position.clone(),next=curve.getPointAt(.01);
 assert.equal(advanceTraffic(car,curve,curve.getLength()*.01,[],[next]),false);assert.ok(car.position.equals(old));
 const obstacle=new THREE.Box3().setFromCenterAndSize(next,new THREE.Vector3(1,2,1));
 assert.equal(advanceTraffic(car,curve,curve.getLength()*.01,[obstacle],[]),false);assert.ok(car.position.equals(old));
});
