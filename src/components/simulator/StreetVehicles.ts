import * as THREE from 'three';
export function streetVehicle(kind:'car'|'bicycle',color=0xe5e9df){
 const g=new THREE.Group();g.name=`street-${kind}`;const paint=new THREE.MeshStandardMaterial({color,metalness:.3,roughness:.4}),metal=new THREE.MeshStandardMaterial({color:0x414c51,metalness:.7,roughness:.3}),rubber=new THREE.MeshStandardMaterial({color:0x202327}),glass=new THREE.MeshStandardMaterial({color:0x5a8494,metalness:.4,roughness:.2});
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o;};
 const rod=(a:THREE.Vector3,b:THREE.Vector3,r=.035)=>{const d=b.clone().sub(a),o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),8),metal);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());g.add(o);};
 if(kind==='car'){
  // Compact unbranded electric crossover; no logo or licensed brand asset.
  g.userData.design='unbranded-modern-crossover';
  box(1.7,.55,3.7,0,.65,0,paint);
  box(1.5,.12,3.35,0,.39,0,metal);box(1.5,.55,1.9,0,1.2,-.15,glass);box(1.56,.1,1.95,0,1.52,-.15,paint);
  for(const x of [-.77,.77]){box(.08,.6,.1,x,1.2,-1.05,paint);box(.08,.6,.1,x,1.2,.75,paint);box(.08,.55,.09,x,1.2,-.15,paint);box(.2,.13,.25,x*1.17,1.1,.6,paint);box(.07,.04,.22,x,.89,-.5,metal);}
  for(const x of [-.86,.86])for(const z of [-1.15,1.15]){const tire=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.2,20),rubber);tire.userData.rollingAxis='y';tire.rotation.z=Math.PI/2;tire.position.set(x,.35,z);g.add(tire);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.22,12),metal);hub.userData.rollingAxis='y';hub.rotation.z=Math.PI/2;hub.position.copy(tire.position);g.add(hub);}
  const light=new THREE.MeshStandardMaterial({color:0xffedbd,emissive:0xffda91,emissiveIntensity:.3});for(const x of [-.58,.58]){box(.38,.16,.05,x,.8,1.88,light);box(.38,.14,.05,x,.8,-1.88,new THREE.MeshStandardMaterial({color:0xa52d25}));}box(.7,.16,.06,0,.5,1.89,metal);
  box(1.35,.035,.055,0,.96,1.86,light);
  for(const x of [-.6,.6]){const accent=box(.6,.025,.055,x,.88,1.89,light);accent.rotation.z=x>0?-.16:.16;}
 }else{
  for(const z of [-.65,.65]){const tire=new THREE.Mesh(new THREE.TorusGeometry(.34,.035,8,24),rubber);tire.userData.rollingAxis='z';tire.rotation.y=Math.PI/2;tire.position.set(0,.36,z);g.add(tire);for(let i=0;i<8;i++){const a=i*Math.PI/4;rod(new THREE.Vector3(0,.36,z),new THREE.Vector3(0,.36+Math.sin(a)*.31,z+Math.cos(a)*.31),.006);}}
  const p=(y:number,z:number)=>new THREE.Vector3(0,y,z);for(const [a,b] of [[p(.36,-.65),p(.38,-.1)],[p(.38,-.1),p(.86,-.32)],[p(.86,-.32),p(.36,-.65)],[p(.86,-.32),p(.88,.42)],[p(.88,.42),p(.38,-.1)],[p(.88,.42),p(.36,.65)]])rod(a,b);
  rod(p(.8,-.32),p(1,-.32));box(.22,.07,.3,0,1,-.32,rubber);rod(p(.88,.42),p(1.12,.45));rod(new THREE.Vector3(-.25,1.12,.45),new THREE.Vector3(.25,1.12,.45));rod(new THREE.Vector3(-.18,.38,-.1),new THREE.Vector3(.18,.38,-.1));box(.15,.04,.1,-.2,.38,-.1,rubber);
 }
 return g;
}
