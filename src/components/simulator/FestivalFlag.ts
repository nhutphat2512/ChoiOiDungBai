import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as THREE from 'three';
/** Layered festival flag traced from the cited Đền Hùng procession photo, not a locality-specific historical claim. */
export const FESTIVAL_FLAG_COLORS=[0xba292b,0xf4edda,0x2254a5,0xe8c33e,0x308d4c,0xba292b] as const;
export function createFestivalFlagResources(){
 const size=128,pixels=new Uint8Array(size*size*4),edges=[1,.91,.88,.70,.52,.32];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const d=Math.max(Math.abs(2*x/(size-1)-1),Math.abs(2*y/(size-1)-1));let i=0;while(i<edges.length-1&&d<edges[i+1])i++;
  const color=FESTIVAL_FLAG_COLORS[i],n=(y*size+x)*4;pixels[n]=color>>16;pixels[n+1]=(color>>8)&255;pixels[n+2]=color&255;pixels[n+3]=255;
 }
 const texture=new THREE.DataTexture(pixels,size,size);texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;
 const cloth=new THREE.PlaneGeometry(.60,.60,12,12),p=cloth.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,.025*Math.sin((x+.3)*7)*Math.sin((y+.3)*5));if(Math.abs(x-.3)<.001||Math.abs(y+.3)<.001)p.setY(i,y-(i%2?.018:0));}cloth.computeVertexNormals();
 const material=new THREE.MeshStandardMaterial({map:texture,side:THREE.DoubleSide,roughness:.95});
 const pole=new THREE.CylinderGeometry(.018,.018,1.05,6).translate(1.1,1.99,-1.1);
 const ties=[1.75,2.02].map(y=>new THREE.TorusGeometry(.073,.008,4,8).rotateX(Math.PI/2).translate(1.1,y,-1.1));
 const support=mergeGeometries([pole,...ties]);pole.dispose();ties.forEach(g=>g.dispose());
 return {cloth,material,support};
}
export function attachFestivalFlag(hut:THREE.Group,resources:ReturnType<typeof createFestivalFlagResources>,bamboo:THREE.Material){
 const group=new THREE.Group();group.name='hut-festival-flag';group.userData.designPlacement=true;
 // Bound to the rear right structural post, clear of centre seat, front ladder and roof underside.
 const pole=new THREE.Mesh(resources.support,bamboo);pole.name='flag-support';group.add(pole);
 const flag=new THREE.Mesh(resources.cloth,resources.material);flag.name='five-colour-cloth';flag.position.set(1.42,2.19,-1.1);group.add(flag);
 hut.add(group);
}
