import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ConceptNpcRig} from './ConceptNpcRig.ts';
import type {ArticulatedCrowdNPC} from './HoiAnWorld.ts';
export type ExtensionMode='hoi_an'|'binh_dinh';
/** Fictional walkable surroundings, not a claim of a surveyed street or heritage building. */
export function extensionRoutes(mode:ExtensionMode):Array<Array<[number,number]>>{
 return mode==='hoi_an'?[[[-56,6],[-68,6],[-68,-27],[-56,-27]],[[-68,-27],[-68,-35]],[[-68,6],[-68,12]]]:[[[40,6],[65,6],[65,-27],[49,-27]],[[65,6],[70,6],[70,10]],[[65,-27],[65,-32]]];
}
export function addWorldExtensions(scene:THREE.Scene,mode:ExtensionMode,colliders:THREE.Box3[],crowd:ArticulatedCrowdNPC[]){
 const root=new THREE.Group();root.name='walkable-extension-'+mode;scene.add(root);
 root.userData.routes=extensionRoutes(mode);root.userData.description=mode==='hoi_an'?'Ngõ nhỏ phía tây, hiên nhà và lối dạo nối qua cầu':'Sân nghỉ phía đông, hiên sinh hoạt và đường nối khu hội';
 const unit=new THREE.BoxGeometry(1,1,1),materials=new Map<number,THREE.MeshStandardMaterial>();
 const mat=(color:number)=>{if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.88}));return materials.get(color)!;};
 const boxes:THREE.Mesh[]=[];
 const box=(parent:THREE.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,color:number,solid=true)=>{const mesh=new THREE.Mesh(unit,mat(color));mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.castShadow=h>.15;mesh.receiveShadow=true;mesh.userData.solid=solid;parent.add(mesh);boxes.push(mesh);return mesh;};
 const west=mode==='hoi_an';
 box(root,12,.08,49,west?-70:70,-.04,-10,west?0xb9b099:0xb7ad8e,false);
 for(const route of extensionRoutes(mode))for(let i=1;i<route.length;i++){const [ax,az]=route[i-1],[bx,bz]=route[i];box(root,Math.abs(bx-ax)+2.6,.018,Math.abs(bz-az)+2.6,(ax+bx)/2,.009,(az+bz)/2,west?0xb4ada0:0xb9ac8e,false);}
 const houses=west?[{x:-73,z:-18,w:4.2,h:3.2,c:0xcdbb8e},{x:-73,z:-7,w:5.4,h:4.1,c:0xd7caa9},{x:-73,z:11,w:4.7,h:3.6,c:0xb6bbaa}]:[{x:72,z:-17,w:6,h:3.2,c:0xc8bfaa},{x:72,z:-7,w:4.8,h:3.6,c:0xc3cbb5}];
 for(const [index,cfg] of houses.entries()){
  const g=new THREE.Group();g.name='extension-house-'+index;g.position.set(cfg.x,0,cfg.z);g.rotation.y=west?Math.PI/2:-Math.PI/2;root.add(g);
  box(g,cfg.w,cfg.h,3.2,0,cfg.h/2,0,cfg.c);
  box(g,cfg.w+.4,.07,1.5,0,.035,2.1,0xa89b7c,false);
  for(const x of [-cfg.w/2+.2,cfg.w/2-.2])box(g,.12,2.7,.12,x,1.35,2.6,0x795b3f);
  box(g,cfg.w+.5,.12,1.6,0,2.7,2.1,0x795b3f,false);
  // Two pitched roof planes, rather than another unarticulated flat box.
  for(const side of [-1,1]){const roof=box(g,cfg.w+.55,.14,2.2,0,cfg.h+.45,side*.9,west?0x765749:0x8a6652,false);roof.rotation.x=side*.4;}
  box(g,1,2,.06,0,1,1.64,0x655342);
  for(const x of [-cfg.w*.32,cfg.w*.32]){box(g,.8,.95,.05,x,1.55,1.64,index%2?0x697e6c:0x756753);for(const dx of [-.2,0,.2])box(g,.035,.9,.065,x+dx,1.55,1.67,0xbcb496,false);}
  if(west){const lantern=new THREE.Mesh(new THREE.SphereGeometry(.16,10,7),new THREE.MeshStandardMaterial({color:0xe9b25e,emissive:0xe9b25e,emissiveIntensity:.25,roughness:.8}));lantern.position.set(0,2.35,2.5);g.add(lantern);}
 }
 if(!west){const g=new THREE.Group();g.name='binh-dinh-open-rest-pavilion';g.position.set(70,0,8);root.add(g);for(const x of [-2,2])for(const z of [-2.8,2.8])box(g,.15,2.8,.15,x,1.4,z,0x7d6a4c);for(const side of [-1,1]){const roof=box(g,4.7,.12,3.05,0,3.13,side*1.3,0x8f6e58,false);roof.rotation.x=side*.3;}box(g,4,.05,5.2,0,.025,0,0xbab097,false);}
 const crownGeometry=new THREE.SphereGeometry(1,8,6);
 for(const [i,z] of [-22,-12,0,14].entries()){
  const x=west?-66:74.5;box(root,.2,2.3,.2,x,1.15,z,0x76634b);
  const crown=new THREE.Mesh(crownGeometry,mat(west?0x58724d:0x677950));crown.position.set(x,2.6+(i%2)*.25,z);crown.scale.set(1.05,.85,1.1);root.add(crown);
  if(i%2===0){const bx=west?-65:73;box(root,.5,.12,1.7,bx,.5,z+2.5,0x83664b);for(const dz of [-.6,.6])box(root,.4,.48,.08,bx,.24,z+2.5+dz,0x5e6252);}
 }
 // One quiet bystander, off the main route; no mission or new interaction prompt.
 const rig=new ConceptNpcRig({gender:west?'female':'male',prop:'none'},'spectator');rig.group.position.set(west?-70:68,0,west?-7:-17);root.add(rig.group);
 crowd.push({rig,group:rig.group,basePos:rig.group.position.clone(),targetPos:rig.group.position.clone(),walkSpeed:0,animTime:0,yaw:0,name:west?'Người nghỉ chân ven phố':'Người dự hội nghỉ chân',role:'static_vendor',idleAction:'idle',pauseTimer:0});
 root.updateMatrixWorld(true);
 const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();
 for(const mesh of boxes){if(mesh.userData.solid){const bounds=new THREE.Box3().setFromObject(mesh);colliders.push(bounds);}const list=batches.get(mesh.material as THREE.Material)||[];list.push(mesh.geometry.clone().applyMatrix4(mesh.matrixWorld));batches.set(mesh.material as THREE.Material,list);mesh.removeFromParent();}
 for(const [material,geometries] of batches){const geometry=mergeGeometries(geometries);geometries.forEach(g=>g.dispose());if(geometry){const mesh=new THREE.Mesh(geometry,material);mesh.name='extension-static-batch';mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);}}
 unit.dispose();
}
