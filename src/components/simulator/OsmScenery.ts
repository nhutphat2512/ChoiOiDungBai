import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import hoiAn from '../../../public/maps/hoi_an.json' with {type:'json'};
import binhDinh from '../../../public/maps/binh_dinh.json' with {type:'json'};
import {signTexture} from './Neighbourhood.ts';
/** A bounded scaled backdrop, not a claim that the festival occupies these streets. */
export function addOsmScenery(scene:THREE.Scene,mode:'hoi_an'|'binh_dinh'){
 const data=mode==='hoi_an'?hoiAn:binhDinh;
 const group=new THREE.Group();group.name='osm-reference-neighbourhood';group.position.z=-48;group.userData={source:data.source,license:data.license,scale:data.scale};scene.add(group);
 const buildingMat=new THREE.MeshStandardMaterial({color:mode==='hoi_an'?0xd4b87a:0xd1d5c5,roughness:1});
 const roadMat=new THREE.MeshStandardMaterial({color:0x686d68,roughness:1});
 const parkMat=new THREE.MeshStandardMaterial({color:0x66865d,roughness:1});
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(44,44),new THREE.MeshStandardMaterial({color:0xb8b299,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=.005;group.add(ground);
 const buildings:THREE.BufferGeometry[]=[],roads:THREE.BufferGeometry[]=[],parks:THREE.BufferGeometry[]=[];
 let labels=0;
 for(const feature of data.features){
  const pts=feature.points;
  if(feature.kind==='road'){
   for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[tx,tz]=pts[i];const len=Math.hypot(tx-x,tz-z);if(len<.01)continue;
    const geometry=new THREE.BoxGeometry(.55,.025,len);geometry.rotateY(Math.atan2(tx-x,tz-z));geometry.translate((x+tx)/2,.035,(z+tz)/2);roads.push(geometry.toNonIndexed());geometry.dispose();
   }
  }else if(pts.length>=4){
   const shape=new THREE.Shape(pts.map(([x,z])=>new THREE.Vector2(x,-z)));
   const tags=feature.tags as unknown as Record<string,string>;
   const height=feature.kind==='park'?.04:Math.min(6,Math.max(.7,Number.parseFloat(tags.height||'')*.12||Number.parseFloat(tags['building:levels']||'')*.45||1.3));
   const geometry=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false});geometry.rotateX(-Math.PI/2);
   (feature.kind==='park'?parks:buildings).push(geometry);
  }
  const name=(feature.tags as unknown as Record<string,string>).name;
  if(name&&labels<10){
   const sign=new THREE.Mesh(new THREE.PlaneGeometry(4,.85),new THREE.MeshBasicMaterial({map:signTexture(name,'OpenStreetMap'),side:THREE.DoubleSide}));
   sign.position.set(pts[0][0],3.2,pts[0][1]);group.add(sign);labels++;
  }
 }
 // Merge the backdrop by material so hundreds of OSM footprints do not add hundreds of draw calls.
 for(const [geometries,material] of [[buildings,buildingMat],[roads,roadMat],[parks,parkMat]] as const){
  if(!geometries.length){material.dispose();continue;}
  const merged=mergeGeometries([...geometries],false);geometries.forEach(g=>g.dispose());
  if(merged){const mesh=new THREE.Mesh(merged,material);mesh.name='osm-merged-scenery';group.add(mesh);}
 }
}
