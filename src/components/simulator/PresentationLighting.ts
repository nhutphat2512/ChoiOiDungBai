import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import type {GameSettings,LightingPreset} from './SettingsManager.ts';
import type {HoiAnWorld} from './HoiAnWorld.ts';
export function lightingHour(preset:LightingPreset,minutes:number){return ({morning:8,afternoon:14,sunset:17.5,night:21} as Partial<Record<LightingPreset,number>>)[preset]??minutes/60;}
export function nightBlend(hour:number){return hour<5.5||hour>19?1:hour<7?1-(hour-5.5)/1.5:hour>17?(hour-17)/2:0;}
export class PresentationLighting {
 private rain:THREE.LineSegments;
 private sky:THREE.Mesh;private env:THREE.WebGLRenderTarget|null=null;private quality='';
 private top=new THREE.Color();private horizon=new THREE.Color();private vector=new THREE.Vector3();
 constructor(private renderer:THREE.WebGLRenderer,private scene:THREE.Scene,private sun:THREE.DirectionalLight,private hemi:THREE.HemisphereLight,private world:HoiAnWorld,private lightweight:boolean){
  const drops = new Float32Array((lightweight?140:450)*6);
  for(let i=0;i<drops.length;i+=6){
    const x=Math.random()*18-9, y=Math.random()*9, z=Math.random()*18-9;
    drops.set([x,y,z,x+.035,y+.23,z],i);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(drops,3));
  this.rain=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:0xbaccd3,transparent:true,opacity:.48,depthWrite:false}));
  this.rain.frustumCulled=false;
  scene.add(this.rain);
  const material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color(0x82b7d9)},horizon:{value:new THREE.Color(0xf2dfba)}},vertexShader:'varying vec3 vDirection; void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform vec3 top;uniform vec3 horizon;varying vec3 vDirection;void main(){float h=pow(max(normalize(vDirection).y,0.0),0.65);gl_FragColor=vec4(mix(horizon,top,h),1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  this.sky=new THREE.Mesh(new THREE.SphereGeometry(140,24,12),material);this.sky.name='atmosphere-sky';this.sky.renderOrder=-100;this.sky.frustumCulled=false;scene.add(this.sky);scene.add(sun.target);
  sun.shadow.normalBias=.025;sun.shadow.bias=-.00015;sun.shadow.radius=3;
  if(!lightweight){const room=new RoomEnvironment(),generator=new THREE.PMREMGenerator(renderer);this.env=generator.fromScene(room,.04);scene.environment=this.env.texture;scene.environmentIntensity=.35;room.dispose();generator.dispose();}
  const maxAnisotropy=Math.min(lightweight?2:8,renderer.capabilities.getMaxAnisotropy());
  world.scene.traverse(o=>{if(o instanceof THREE.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof THREE.MeshStandardMaterial){if(m.map)m.map.anisotropy=maxAnisotropy;if(m.map&&m.roughness>.8&&o.geometry instanceof THREE.BoxGeometry){m.bumpMap=m.map;m.bumpScale=.018;m.needsUpdate=true;}}});
 }
 update(settings:GameSettings,minutes:number,player:THREE.Vector3,camera:THREE.Camera,delta:number){
  const h=lightingHour(settings.lightingPreset,minutes),night=nightBlend(h),sunset=Math.max(0,1-Math.abs(h-17.5)/2);
  this.sky.position.copy(camera.position);
  this.top.set(0x6ba9d0).lerp(new THREE.Color(0x172c50),night);this.horizon.set(0xe4e4cf).lerp(new THREE.Color(0xe7a46f),sunset).lerp(new THREE.Color(0x35465b),night);
  const cloud=settings.weather==='clear'?0:settings.weather==='rain'?.85:.55;
  this.top.lerp(this.horizon,cloud);
  this.horizon.multiplyScalar(1-cloud*.4);
  this.rain.visible=settings.weather==='rain';
  if(this.rain.visible){
    this.rain.position.set(camera.position.x,camera.position.y-4,camera.position.z);
    const drops=this.rain.geometry.getAttribute('position') as THREE.BufferAttribute;
    for(let i=0;i<drops.count;i+=2){
      const y=(drops.getY(i)-delta*7+9)%9;
      drops.setY(i,y);drops.setY(i+1,y+.23);
    }
    drops.needsUpdate=true;
  }
  const uniforms=(this.sky.material as THREE.ShaderMaterial).uniforms;uniforms.top.value.copy(this.top);uniforms.horizon.value.copy(this.horizon);
  if(this.scene.fog instanceof THREE.FogExp2){this.scene.fog.color.copy(this.horizon);this.scene.fog.density=.004+night*.002+cloud*.016;}
  this.hemi.intensity=1.1-night*.55;this.hemi.color.set(0xc5dff0);this.hemi.groundColor.set(0x786752);
  this.sun.intensity=2.1*(1-night)*(1-cloud*.8)+.16*night;this.sun.color.set(0xffefd8).lerp(new THREE.Color(0xffbd85),sunset).lerp(new THREE.Color(0xb5cced),night);
  const angle=(h-6)/12*Math.PI;
  this.vector.set(Math.cos(angle)*35,Math.max(12,Math.sin(angle)*45),22);
  const anchor=new THREE.Vector3(Math.round(player.x),0,Math.round(player.z));this.sun.position.copy(anchor).add(this.vector);this.sun.target.position.copy(anchor);
  this.renderer.toneMappingExposure=settings.brightness*(1-night*.06);this.scene.environmentIntensity=.35-night*.15;this.world.setTimeOfDayLighting(night);
  const quality=settings.graphicsQuality;
  if(quality!==this.quality){this.quality=quality;const resolution=quality==='ultra'||quality==='high'?2048:1024;this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.sun.shadow.mapSize.set(resolution,resolution);const extent=quality==='low'?20:28;Object.assign(this.sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent});this.sun.shadow.camera.updateProjectionMatrix();this.renderer.shadowMap.enabled=!this.lightweight&&quality!=='low';}
 }
 dispose(){this.rain.removeFromParent();this.rain.geometry.dispose();(this.rain.material as THREE.Material).dispose();this.sky.removeFromParent();this.sky.geometry.dispose();(this.sky.material as THREE.Material).dispose();this.scene.environment=null;this.env?.dispose();this.sun.target.removeFromParent();}
}
