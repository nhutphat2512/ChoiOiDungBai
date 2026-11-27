import {outerRoadCurve,advanceTraffic} from './OuterTraffic.ts';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {streetVehicle} from './StreetVehicles.ts';
import * as THREE from 'three';
import {ConceptNpcRig} from './ConceptNpcRig.ts';
import type {ArticulatedCrowdNPC,InteractiveSpot} from './HoiAnWorld.ts';
export function signTexture(title:string,subtitle='',bg='#8c362d',resolution=1024) {
 const c=document.createElement('canvas');c.width=resolution;c.height=resolution*384/1024;const x=c.getContext('2d')!;x.scale(resolution/1024,resolution/1024);
 x.fillStyle=bg;x.fillRect(0,0,1024,384);x.strokeStyle='#e9c77f';x.lineWidth=8;x.strokeRect(18,18,988,348);x.fillStyle='#fff6d5';x.textAlign='center';x.textBaseline='middle';x.font='bold 64px Arial';x.fillText(title,512,150,940);x.font='28px Arial';x.fillText(subtitle,512,258,920);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t;
}
/** Illustrative modern streets around the heritage area, not a surveyed location. */
export function addNeighbourhood(scene:THREE.Scene,mode:'hoi_an'|'binh_dinh',collisions:THREE.Box3[],crowd:ArticulatedCrowdNPC[],spots:InteractiveSpot[]) {
 const root=new THREE.Group();root.name='modern-neighbourhood';scene.add(root);
 const materials=new Map<number,THREE.MeshStandardMaterial>();const mat=(c:number)=>{if(!materials.has(c))materials.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.85}));return materials.get(c)!;};
 const box=(parent:THREE.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,c:number)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
 const registerVehicle=(vehicle:THREE.Object3D,kind:string,collider:THREE.Box3)=>{vehicle.userData={...vehicle.userData,kind,collider};spots.push({id:`vehicle-${vehicle.uuid}`,type:'vehicle',name:kind==='car'?'Ô tô':kind==='bicycle'?'Xe đạp':'Xe máy',position:vehicle.position.clone(),radius:3,prompt:'[E] Lên xe · WASD lái · Space phanh · E xuống',data:{vehicleId:vehicle.uuid}});};
 const bd=mode==='binh_dinh',roadX=bd?21:35;
 box(root,126,.04,bd?77:45,0,-.04,bd?7:-7,0xbcb395);
 box(root,6,.08,bd?52:27,roadX,.025,bd?-2:1,0x4d585d);box(root,2,.12,bd?52:27,roadX-4,.08,bd?-2:1,0xd4cdbd);
 if(bd){box(root,60,.08,6,0,.025,21,0x4d585d);box(root,60,.12,2,0,.08,17,0xd4cdbd);for(let x=-28;x<30;x+=5)box(root,2,.01,.12,x,.072,21,0xf6df9b);}
 for(let z=bd?-25:-11;z<14;z+=5)box(root,.12,.01,2,roadX,.072,z,0xf6df9b);
 for(let i=0;i<6;i++)box(root,5,.015,.4,roadX,.08,3+i*.8,0xf0eee5);
 // Wider northern approach with a closed loop; modern traffic stays outside the hội.
 box(root,152,.04,20,0,-.04,-40,0xbcb395);
 for(const z of [-35,-44])box(root,138,.08,5,0,.025,z,0x4d585d);
 for(const x of [-69,69])box(root,5,.08,9,x,.025,-39.5,0x4d585d);
 for(const x of [-56,49])box(root,5,.08,15,x,.025,-30,0x4d585d);
 for(let x=-62;x<65;x+=7)for(const z of [-35,-44])box(root,2,.01,.1,x,.072,z,0xdacda9);
 // A planted pedestrian edge softens the approach instead of repeated building blocks.
 box(root,140,.1,1.4,0,0,-48.5,0xd4cdbd);
 const trunkGeometry=new THREE.CylinderGeometry(.12,.16,2.5,7),crownGeometry=new THREE.SphereGeometry(1,8,6);
 for(const [i,x] of [-52,-30,-8,14,36,58].entries()){
   const trunk=new THREE.Mesh(trunkGeometry,mat(0x72563b));trunk.position.set(x,1.25,-48.5);root.add(trunk);
   const crown=new THREE.Mesh(crownGeometry,mat(i%2?0x577650:0x426b4a));crown.position.set(x,2.9+i%3*.15,-48.5);crown.scale.set(1.2,.9,1);root.add(crown);
   box(root,1.8,.12,.5,x+3,.5,-48.5,0x79563c);
   for(const dx of [-.65,.65])box(root,.1,.5,.4,x+3+dx,.25,-48.5,0x41534b);
 }
 const names=['TẠP HÓA','CÀ PHÊ','BÁNH MÌ','QUÁN NƯỚC','SỬA XE','TRÁI CÂY'];
 const places=bd?[[-22,-25,0],[-14,-25,0],[-6,-25,0],[2,-25,0],[10,-25,0],[28,-19,-Math.PI/2],[28,-9,-Math.PI/2],[28,2,-Math.PI/2],[28,12,-Math.PI/2]]:[[43,-5,-Math.PI/2],[43,5,-Math.PI/2],[43,15,-Math.PI/2]];
 // More frontage outside the festival lanes; all shop names are fictional.
 if(bd)places.push(...[-22,-14,-6,2,10].map(x=>[x,28,Math.PI]));
 else places.push(...[-31,-24,-17,17,24,31].map(x=>[x,-17,0]));
 places.push(...[-12,0,12].flatMap(z=>[[-62,z,Math.PI/2],[57,z,-Math.PI/2]]));
 for(const x of [-56,49]){box(root,5,.08,42,x,.025,-3,0x4d585d);box(root,1.5,.12,42,x-3.5,.08,-3,0xd4cdbd);for(let z=-20;z<16;z+=5)box(root,.12,.01,2,x,.072,z,0xf6df9b);}
 box(root,120,.08,4,0,.025,-27,0x4d585d);
 if(!bd){box(root,14,.35,4,-42,.2,-27,0xa19a86);for(const z of [-29,-25]){box(root,14,.08,.12,-42,1.15,z,0x6c756e);for(let x=-48;x<=-36;x+=2)box(root,.08,1,.08,x,.7,z,0x6c756e);collisions.push(new THREE.Box3(new THREE.Vector3(-49,0,z-.1),new THREE.Vector3(-35,1.3,z+.1)));}}
 places.forEach(([x,z,yaw],i)=>{
  const house=new THREE.Group();house.position.set(x,0,z);house.rotation.y=yaw;root.add(house);const h=5+i%3;
  box(house,6.5,h,6,0,h/2,0,[0xe5d8b7,0xc0d1c1,0xe3c4af][i%3]);box(house,6.8,.25,6.2,0,h+.13,0,0xa55a44);
  box(house,5.7,2.2,.15,0,1.1,3.05,0x627c7f);for(const wx of [-2,0,2]){box(house,.08,2.2,.2,wx,1.1,3.15,0xd6dbce);box(house,1.3,1.3,.15,wx,h-1.2,3.05,0x557a82);}
  box(house,6.4,.12,1.2,0,2.8,3.5,0x3c786f);
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(5.8,1.05),new THREE.MeshBasicMaterial({map:signTexture(names[i%6],'',i%2?'#2a6055':'#913d31')}));sign.position.set(0,3.5,3.1);house.add(sign);
  const tank=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,1,12),mat(0xa5b2b4));tank.position.set(1,h+.7,-1);house.add(tank);
  house.updateMatrixWorld(true);collisions.push(new THREE.Box3().setFromObject(house));
  if(i%3===1){
   const door=house.localToWorld(new THREE.Vector3(0,0,4.8));
   const rig=new ConceptNpcRig({gender:i%2?'female':'male',hairStyle:i%2?'low_bun':'short_part',shirtHex:0xc8a173,outfitStyle:'ao_ba_ba',prop:'none'});rig.group.position.copy(door);rig.group.rotation.y=yaw;root.add(rig.group);
   crowd.push({rig,group:rig.group,basePos:door.clone(),targetPos:door.clone(),walkSpeed:0,animTime:i,yaw,name:'Chủ cửa hàng',role:'static_vendor',idleAction:'idle',pauseTimer:0});
   spots.push({id:`shop-${i}`,type:'tea_stall',name:names[i%6],position:door.clone().add(new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw))),radius:2,prompt:'[E] Ghé cửa hàng',data:{service:'refreshment'}});
  }
 });
 // Small active stalls remain outside the central festival floor.
 const stalls=bd?[[-18,12],[-18,4],[-18,-4]]:[[-24,11],[24,10],[29,10]];
 stalls.forEach(([x,z],i)=>{
  const stall=new THREE.Group();stall.position.set(x,0,z);root.add(stall);
  box(stall,2.3,.75,1.1,0,.4,0,0x8f6942);box(stall,2.8,.13,1.7,0,2.1,0,[0xad593f,0x3c8071,0xe2b85d][i]);
  for(const sx of [-1.2,1.2])box(stall,.06,2.1,.06,sx,1.05,0,0x675943);
  for(let j=0;j<8;j++){const fruit=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),mat(j%2?0xe3b24e:0x619246));fruit.position.set(-.8+(j%4)*.4,.87,Math.floor(j/4)*.25-.1);stall.add(fruit);}
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.2,.6),new THREE.MeshBasicMaterial({map:signTexture(i===0?'NƯỚC MÁT':i===1?'TRÁI CÂY':'BÁNH MÌ')}));sign.position.set(0,1.7,.1);stall.add(sign);
  stall.updateMatrixWorld(true);collisions.push(new THREE.Box3().setFromObject(stall));
  const rig=new ConceptNpcRig({gender:i%2?'female':'male',hairStyle:i%2?'low_bun':'short_part',shirtHex:[0xc68c70,0x84ad99,0xc1b083][i],outfitStyle:'ao_ba_ba',prop:'none',seed:200+i});rig.group.position.set(x,0,z-.9);root.add(rig.group);
  crowd.push({rig,group:rig.group,basePos:rig.group.position.clone(),targetPos:rig.group.position.clone(),walkSpeed:0,animTime:i,yaw:0,name:'Người bán hàng',role:'static_vendor',idleAction:'idle',pauseTimer:0});
  spots.push({id:`street-stall-${i}`,type:'tea_stall',name:i===0?'Quán nước ven đường':'Gian hàng địa phương',position:new THREE.Vector3(x,0,z+1.5),prompt:'[E] Ghé hàng trò chuyện',radius:2});
 });
 // Seating clusters and potted plants along the shopfronts, off the roads.
 for(let i=0;i<8;i++){
  const x=bd?-25+i*5:-27+i*7,z=bd?25:-12;
  box(root,1.6,.14,.5,x,.55,z,0x79563c);
  for(const dx of [-.6,.6])box(root,.08,.5,.4,x+dx,.25,z,0x41534b);
  const pot=new THREE.Mesh(new THREE.CylinderGeometry(.3,.23,.45,8),mat(0xa56645));pot.position.set(x+1.2,.23,z);root.add(pot);
  const plant=new THREE.Mesh(new THREE.SphereGeometry(.4,8,6),mat(0x477b48));plant.position.set(x+1.2,.8,z);root.add(plant);
 }
 // Parked scooters, with tyres, seats and handlebars, clear of the crossing.
 for(let i=0;i<6;i++){
  const bike=new THREE.Group();bike.position.set(i<3?-55:50,0,-3+(i%3)*6);bike.rotation.y=0;root.add(bike);
  for(const z of [-.5,.5]){const wheel=new THREE.Mesh(new THREE.TorusGeometry(.23,.055,6,12),mat(0x242829));wheel.userData.rollingAxis='z';wheel.rotation.y=Math.PI/2;wheel.position.set(0,.27,z);bike.add(wheel);}
  box(bike,.4,.4,.8,0,.53,0,[0x913c35,0x436a7b,0xddd8c9][i%3]);box(bike,.38,.12,.6,0,.81,-.2,0x242829);box(bike,.2,.6,.1,0,.72,.48,0x738084);box(bike,.65,.05,.1,0,1.05,.48,0x333c3d);
  bike.updateMatrixWorld(true);const collider=new THREE.Box3().setFromObject(bike);collisions.push(collider);registerVehicle(bike,bike.name==='street-bicycle'?'bicycle':'motorcycle',collider);
 }
 const car=streetVehicle('car');car.position.set(49,0,-15);root.add(car);car.updateMatrixWorld(true);const carCollider=new THREE.Box3().setFromObject(car);collisions.push(carCollider);registerVehicle(car,'car',carCollider);
 for(let i=0;i<6;i++){const bike=streetVehicle('bicycle');bike.position.set(i<3?-57:48,0,-3+(i%3)*6);bike.rotation.y=0;root.add(bike);bike.updateMatrixWorld(true);const collider=new THREE.Box3().setFromObject(bike);collisions.push(collider);registerVehicle(bike,bike.name==='street-bicycle'?'bicycle':'motorcycle',collider);}
 const outerCar=streetVehicle('car',0x335a77);outerCar.position.set(-56,0,-12);root.add(outerCar);outerCar.updateMatrixWorld(true);const outerCollider=new THREE.Box3().setFromObject(outerCar);collisions.push(outerCollider);registerVehicle(outerCar,'car',outerCollider);
 const curve=outerRoadCurve(),traffic: Array<{car:THREE.Object3D,distance:number}>=[];
 for(let i=0;i<2;i++){
  const car=streetVehicle('car',i?0x516c73:0xe1ded1);car.userData.kind='car';car.name='perimeter-traffic-car';root.add(car);
  car.position.copy(curve.getPointAt(i*.5));car.updateMatrixWorld(true);const collider=new THREE.Box3().setFromObject(car);car.userData.collider=collider;collisions.push(collider);
  traffic.push({car,distance:curve.getLength()*i*.5});
 }
 // Street lamps and a timed signal at the marked crossing.
 for(let i=0;i<5;i++){const z=-10+i*5;box(root,.1,4.5,.1,roadX-4.5,2.25,z,0x4e605b);box(root,.9,.12,.4,roadX-4.1,4.5,z,0xf5dfa1);}
 box(root,.12,3.7,.12,roadX-3.8,1.85,5,0x4c5b56);box(root,.45,1.1,.3,roadX-3.8,3.4,5,0x202c28);
 const lights=[0xe84e48,0xebbe4c,0x50bf79].map((c,i)=>{const m=new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.1});const light=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),m);light.position.set(roadX-3.8,3.72-i*.3,5.18);root.add(light);return m;});
 for(let i=0;i<8;i++){
  const x=bd?-12+i*4:-28+i*7,z=bd?16:11;
  const rig=new ConceptNpcRig({gender:i%2?'female':'male',shirtHex:[0xb58067,0x8ea998,0xd1c8ad][i%3],hairStyle:i%2?'low_bun':'short_part',outfitStyle:'polo_casual',prop:'none',seed:250+i});rig.group.position.set(x,0,z);root.add(rig.group);
  crowd.push({rig,group:rig.group,basePos:new THREE.Vector3(x,0,z),targetPos:new THREE.Vector3(x+2,0,z),walkSpeed:.45,animTime:i,yaw:0,name:'Người đi phố',role:'walker',idleAction:'idle',pauseTimer:i%3});
 }
 // Bake only stationary boxes. Vehicle and character hierarchies remain articulated.
 root.updateMatrixWorld(true);
 const protectedRoots=new Set<THREE.Object3D>(crowd.map(npc=>npc.group));
 root.children.forEach(child=>{if(child.userData.kind)protectedRoots.add(child);});
 // Record each solid before static batching destroys its individual bounds.
 root.traverse(o=>{
  if(!(o instanceof THREE.Mesh)||!(o.geometry instanceof THREE.BoxGeometry))return;
  for(let p:THREE.Object3D|null=o;p;p=p.parent)if(protectedRoots.has(p))return;
  const b=new THREE.Box3().setFromObject(o),size=b.getSize(new THREE.Vector3());
  if(size.y>=.25&&b.min.y<2.4&&b.max.y>.15&&size.x<20&&size.z<20&&!collisions.some(existing=>existing.containsBox(b)))collisions.push(b);
 });
 const batches=new Map<THREE.Material,THREE.Mesh[]>();
 root.traverse(object=>{
  if(!(object instanceof THREE.Mesh) || !(object.geometry instanceof THREE.BoxGeometry) || Array.isArray(object.material))return;
  for(let parent:THREE.Object3D|null=object;parent;parent=parent.parent)if(protectedRoots.has(parent))return;
  const meshes=batches.get(object.material)||[];meshes.push(object);batches.set(object.material,meshes);
 });
 for(const [material,meshes] of batches){
  if(meshes.length<2)continue;
  const geometries=meshes.map(mesh=>mesh.geometry.clone().applyMatrix4(mesh.matrixWorld));
  const geometry=mergeGeometries(geometries);
  geometries.forEach(item=>item.dispose());
  if(!geometry)continue;
  const merged=new THREE.Mesh(geometry,material);
  merged.name='static-street-batch';merged.castShadow=true;merged.receiveShadow=true;
  scene.add(merged);
  meshes.forEach(mesh=>{mesh.removeFromParent();mesh.geometry.dispose();});
 }
 let lastTime:number|undefined;
 return (time:number,player?:THREE.Vector3)=>{
  const dt=lastTime===undefined?0:Math.min(.1,Math.max(0,time-lastTime));lastTime=time;
  const people=crowd.filter(n=>n.group.visible).map(n=>n.group.position);if(player)people.push(player);
  // Registered vehicle positions are kept current; player-controlled cars remain independent.
  for(const entry of traffic){const next=entry.distance+dt*3.2;if(advanceTraffic(entry.car,curve,next,collisions,people)){
    entry.distance=next;entry.car.traverse(o=>{if(o.userData.rollingAxis==='y')o.rotateY(dt*3.2/.34);});
  }}
  const cycle=time%18;const active=cycle<8?0:cycle<16?2:1;lights.forEach((m,i)=>m.emissiveIntensity=i===active?1.7:.08);};
}
