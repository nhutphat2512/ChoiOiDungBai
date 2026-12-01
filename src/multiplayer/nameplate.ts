import * as THREE from 'three';
export function nameplateText(name:string){const text=Array.from(name.normalize('NFC').replace(/[\u0000-\u001f\u007f]/g,' ').trim());return text.length>20?text.slice(0,19).join('')+'…':text.join('');}
export function createNameplate(name:string){
 const canvas=document.createElement('canvas'),text=nameplateText(name),c=canvas.getContext('2d')!;
 c.font='500 28px sans-serif';const measured=c.measureText(text)?.width||text.length*18;
 canvas.width=Math.ceil(Math.min(380,measured)+12);canvas.height=44;
 c.font='500 28px sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=3;c.strokeStyle='rgba(0,0,0,.7)';c.strokeText(text,canvas.width/2,22,canvas.width-12);c.fillStyle='#fff4df';c.fillText(text,canvas.width/2,22,canvas.width-12);
 const texture=new THREE.CanvasTexture(canvas);texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;
 const material=new THREE.SpriteMaterial({map:texture,depthTest:true,depthWrite:false,sizeAttenuation:false});const sprite=new THREE.Sprite(material);
 sprite.userData.nameplateAspect=canvas.width/canvas.height;sprite.scale.set(.01,.01,1);sprite.name='player-nameplate';return sprite;
}
const position=new THREE.Vector3();
/** CSS-pixel sizing, independent of camera distance/DPR; distant labels shrink and fade. */
export function updateNameplate(label:THREE.Sprite,camera:THREE.PerspectiveCamera,viewportHeight:number){
 const distance=label.getWorldPosition(position).distanceTo(camera.position),shrink=Math.min(1,16/Math.max(1,distance));
 const height=22*2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/Math.max(1,viewportHeight)*shrink;
 label.scale.set(height*label.userData.nameplateAspect,height,1);label.material.opacity=Math.min(1,Math.max(0,(24-distance)/6));label.visible=label.visible&&distance<24;
}
export function disposeNameplate(label:THREE.Sprite){label.removeFromParent();label.material.map?.dispose();label.material.dispose();}
