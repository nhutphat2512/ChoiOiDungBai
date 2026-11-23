import * as THREE from 'three';
/** One additive draw call for all lantern halos; no extra point lights/shadows. */
export class LanternGlow {
 readonly points:THREE.Points;
 private sources:{parent:THREE.Object3D;position:THREE.Vector3;color:THREE.Color;radius:number}[]=[];
 private dirty=true;
 constructor(){
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,uniforms:{night:{value:0}},vertexShader:`attribute vec3 glowColor; attribute float radius; varying vec3 tint; void main(){tint=glowColor;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(radius*650./max(1.,-p.z),1.,96.);}`,fragmentShader:`uniform float night;varying vec3 tint;void main(){float d=length(gl_PointCoord-vec2(.5))*2.;float a=pow(max(0.,1.-d),2.)*.38*night;gl_FragColor=vec4(tint,a);}`});
  this.points=new THREE.Points(new THREE.BufferGeometry(),material);this.points.name='batched-lantern-halos';this.points.frustumCulled=false;this.points.visible=false;
 }
 add(parent:THREE.Object3D,position:THREE.Vector3,color:number,radius:number){this.sources.push({parent,position:position.clone(),color:new THREE.Color(color),radius});this.dirty=true;}
 update(night:number){
  const amount=Math.max(0,Math.min(1,night));this.points.visible=amount>.01;(this.points.material as THREE.ShaderMaterial).uniforms.night.value=amount;
  if(!this.dirty||!this.sources.length)return;
  const positions:number[]=[],colors:number[]=[],radii:number[]=[];
  for(const source of this.sources){source.parent.updateWorldMatrix(true,false);const p=source.parent.localToWorld(source.position.clone());positions.push(p.x,p.y,p.z);colors.push(source.color.r,source.color.g,source.color.b);radii.push(source.radius*2.8);}
  this.points.geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));this.points.geometry.setAttribute('glowColor',new THREE.Float32BufferAttribute(colors,3));this.points.geometry.setAttribute('radius',new THREE.Float32BufferAttribute(radii,1));this.dirty=false;
 }
}
