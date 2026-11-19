import * as THREE from 'three';
export function buildPortraitHead(head:THREE.Group, skin:THREE.Material, hair:THREE.Material, feminine:boolean) {
 const points=[[-.12,.018],[-.105,.049],[-.075,.075],[-.035,.095],[.015,.102],[.065,.099],[.11,.075],[.14,.025],[.145,0]].map(([y,r])=>new THREE.Vector2(r,y));
 const geometry=new THREE.LatheGeometry(points,32);geometry.scale(feminine?.94:1,1,.94);
 const face=new THREE.Mesh(geometry,skin);face.castShadow=true;head.add(face);
 const oval=(parent:THREE.Object3D,material:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>{const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh;};
 const brown=new THREE.MeshStandardMaterial({color:0x30251e,roughness:.7});
 const white=new THREE.MeshStandardMaterial({color:0xe7ded0,roughness:.55});
 for(const side of [-1,1]) {
  oval(head,skin,side*.1,-.005,0,.012,.025,.014);
  oval(head,white,side*.037,.019,.09,.016,.005,.005);
  oval(head,brown,side*.037,.019,.095,.005,.005,.002);
  const brow=oval(head,hair,side*.038,.038,.092,.018,.0023,.002);brow.rotation.z=side*.08;
 }
 oval(head,skin,0,-.006,.095,.011,.019,.017);
 oval(head,new THREE.MeshStandardMaterial({color:feminine?0xa56761:0x91675a,roughness:.8}),0,-.054,.083,.021,.0035,.004);
 const cap=new THREE.Mesh(new THREE.SphereGeometry(.109,28,18,0,Math.PI*2,0,Math.PI*.46),hair);cap.scale.set(1,1.1,1);cap.position.set(0,.031,-.009);head.add(cap);
 // Side-swept layered hair, kept clear of the eyes.
 for(let i=0;i<5;i++){const lock=oval(head,hair,-.035+i*.016,.109-i*.003,.035,.038,.018,.046);lock.rotation.z=.3;}
 if(feminine){oval(head,hair,0,-.007,-.103,.063,.066,.045);oval(head,hair,0,-.048,-.12,.045,.045,.035);}
 else oval(head,hair,0,.025,-.083,.087,.075,.033);
}
