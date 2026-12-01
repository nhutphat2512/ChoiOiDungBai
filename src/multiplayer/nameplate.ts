import * as THREE from 'three';
export function createNameplate(name:string){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=88;
 const c=canvas.getContext('2d')!;c.fillStyle='rgba(6,35,27,.88)';c.beginPath();c.roundRect(4,4,504,80,20);c.fill();c.strokeStyle='rgba(220,199,126,.8)';c.lineWidth=2;c.stroke();c.font='600 38px sans-serif';c.fillStyle='#fff4ce';c.textAlign='center';c.textBaseline='middle';c.fillText(name.normalize('NFC'),256,44,478);
 const texture=new THREE.CanvasTexture(canvas);const material=new THREE.SpriteMaterial({map:texture,depthTest:true,depthWrite:false});const sprite=new THREE.Sprite(material);sprite.scale.set(1.7,.29,1);sprite.name='player-nameplate';return sprite;
}
export function disposeNameplate(label:THREE.Sprite){label.removeFromParent();label.material.map?.dispose();label.material.dispose();}
