import * as THREE from 'three';
const mat=(color:number)=>new THREE.MeshStandardMaterial({color,roughness:.88});
function part(parent:THREE.Group,name:string,geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number){const m=new THREE.Mesh(geometry,material);m.name=name;m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;}
export function buildFestivalDrum(){
 const g=new THREE.Group();g.name='festival-drum';const wood=mat(0x91382c),stand=mat(0x62432b),skin=mat(0xe4cfaa),rim=mat(0x4d3025);
 // Local floor is zero; bottom of barrel .22 rests on a .22m cradle.
 const body=part(g,'barrel-shell',new THREE.LatheGeometry([new THREE.Vector2(.39,-.31),new THREE.Vector2(.44,-.22),new THREE.Vector2(.46,0),new THREE.Vector2(.44,.22),new THREE.Vector2(.39,.31)],20),wood,0,.68,0);body.rotation.x=Math.PI/2;
 for(const z of [-.315,.315]){part(g,'drum-skin',new THREE.CircleGeometry(.39,24),skin,0,.68,z).rotation.y=z<0?Math.PI:0;part(g,'drum-rim',new THREE.TorusGeometry(.397,.018,6,24),rim,0,.68,z);}
 for(const x of [-.28,.28]){const support=part(g,'drum-cradle',new THREE.BoxGeometry(.07,.22,.64),stand,x,.11,0);support.userData.support=true;}
 for(const z of [-.2,.2])part(g,'cradle-crossbar',new THREE.BoxGeometry(.62,.045,.06),stand,0,.20,z);
 for(const x of [-.16,.16]){const stick=part(g,'resting-drumstick',new THREE.CylinderGeometry(.012,.018,.34,7),stand,x,.245,.39);stick.rotation.x=Math.PI/2;}
 return g;
}
export function buildDanNhi(){
 const g=new THREE.Group();g.name='festival-dan-nhi';const wood=mat(0x5d3927),skin=mat(0xc8b58c),string=mat(0xe8dfc7),base=mat(0x473e30);
 // Display rack supports the resonator and neck; no unverified playing animation.
 part(g,'nhi-rack-base',new THREE.BoxGeometry(.4,.04,.35),base,0,.02,0);
 part(g,'nhi-rack-post',new THREE.CylinderGeometry(.018,.018,.78,6),base,0,.43,-.09);
 const body=part(g,'nhi-resonator',new THREE.LatheGeometry([new THREE.Vector2(.065,-.09),new THREE.Vector2(.068,-.04),new THREE.Vector2(.045,.03),new THREE.Vector2(.085,.09)],16),wood,0,.14,0);body.rotation.x=Math.PI/2;
 part(g,'nhi-skin',new THREE.CircleGeometry(.085,20),skin,0,.14,.091);
 part(g,'nhi-neck',new THREE.CylinderGeometry(.012,.016,.88,8),wood,0,.61,0);
 const head=part(g,'nhi-head',new THREE.BoxGeometry(.025,.09,.025),wood,-.015,1.06,0);head.rotation.z=-.45;
 for(const y of [.88,.98]){part(g,'nhi-tuning-peg',new THREE.CylinderGeometry(.012,.02,.15,7),wood,-.055,y,0).rotation.z=Math.PI/2;}
 for(const x of [-.004,.004])part(g,'nhi-string',new THREE.CylinderGeometry(.001,.001,.82,4),string,x,.57,.07);
 part(g,'nhi-bridge',new THREE.BoxGeometry(.025,.015,.015),wood,0,.14,.095);
 const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.18,.07),new THREE.Vector3(.16,.5,.07),new THREE.Vector3(0,.93,.07)]);
 part(g,'nhi-bow',new THREE.TubeGeometry(curve,12,.006,5,false),wood,0,0,0);
 part(g,'nhi-bow-hair',new THREE.CylinderGeometry(.0015,.0015,.75,4),string,0,.555,.07);
 part(g,'nhi-rack-cradle',new THREE.BoxGeometry(.22,.035,.24),base,0,.055,0);
 return g;
}
