import {getPhotobooth} from './photobooth.ts';
import {OBB} from 'three/addons/math/OBB.js';
import {ConceptNpcRig} from './ConceptNpcRig.ts';
import {LanternGlow} from './LanternGlow.ts';
import {FestivalPresentation} from './FestivalPresentation.ts';
import type {GameState} from './BaiChoiGameEngine.ts';
import {StageCardRoutine} from './StageCardRoutine.ts';
import {createRewardPresentation} from './RewardPresentation.ts';
import {addOsmScenery} from './OsmScenery.ts';
import {addNeighbourhood,signTexture} from './Neighbourhood.ts';
/**
 * HoiAnWorld.ts
 * Realistic Multi-Zone 3D Digital Twin of Hoi An Ancient Town & Bài Chòi Arena.
 *
 * Key Realism & Performance Architecture:
 * - Multi-zone map: Trần Phú shophouse street + walkable moss alleys + Chùa Cầu landmark +
 *   Sông Hoài animated river with wooden pier, curved sampans & floating hoa đăng + opposite An Hội bank.
 * - Authentic 9 bamboo/palm-thatch chòi huts with cross-bracing, ladders, railings, woven mats, drum & gong.
 * - Composite multi-part trees (Banyan/Bàng, curved Coconut Palms, terraced Bougainvillea trellises, potted palms).
 * - 14 distinct articulated 3D NPCs with varied hairstyles, clothing silhouettes & zero conical hats.
 * - Shared geometries, procedural PBR textures (SRGBColorSpace), dynamic day/night lantern control,
 *   and strict frustum culling optimization.
 */

import * as THREE from 'three';
import { HairStyle, HumanoidAction, HumanoidRig, OutfitStyle, PropType } from './HumanoidRig.ts';
import type { HeritageMode } from './HeritageModes.ts';

export interface InteractiveSpot {
  id: string;
  type: 'bai_choi_entrance' | 'seat' | 'npc' | 'info_board' | 'boat' | 'tea_stall' | 'landmark' | 'vehicle';
  position: THREE.Vector3;
  name: string;
  prompt: string;
  radius: number;
  data?: Record<string, unknown>;
}

export interface ArticulatedCrowdNPC {
  rig: HumanoidRig;
  group: THREE.Group;
  basePos: THREE.Vector3;
  targetPos: THREE.Vector3;
  walkSpeed: number;
  animTime: number;
  yaw: number;
  name: string;
  role: 'walker' | 'seated' | 'performer' | 'static_vendor' | 'musician';
  idleAction: HumanoidAction;
  pauseTimer: number;
}

interface FloatingLantern {
  group: THREE.Group;
  baseY: number;
  phase: number;
  driftSpeed: number;
  minX: number;
  maxX: number;
}

interface MooredBoat {
  group: THREE.Group;
  baseY: number;
  phase: number;
}

const _npcDir = new THREE.Vector3();
const _playerMin = new THREE.Vector3();
const _playerMax = new THREE.Vector3();
const _testBox = new THREE.Box3();

export class HoiAnWorld {
  private festivalState = 'idle';
  private festivalPresentation:FestivalPresentation|null=null;
  public get deliveringMarks(){return this.festivalPresentation?.busy||false;}
  public syncFestival(state:GameState,player:THREE.Vector3){this.festivalPresentation?.sync(state,player);}
  private stageCards:StageCardRoutine|null=null;
  public beginStageCall(imageUrl?:string){this.stageCards?.begin(imageUrl);}
  private updateNeighbourhood:((time:number,player?:THREE.Vector3)=>void)|null=null;
  private hutRoofs:{roof:THREE.Object3D;center:THREE.Vector3}[]=[];
  private lastLanternTime=-10;
  public updateSeatedView(_position:THREE.Vector3,_seated:boolean){for(const h of this.hutRoofs)h.roof.visible=true;}
  public releaseFestivalLantern(position:THREE.Vector3,color=0xff7c9f){
    if(this.mode!=='hoi_an'||position.z<13||position.z>22||this.waterTime-this.lastLanternTime<1)return false;
    this.lastLanternTime=this.waterTime;this.spawnFloatingLanternAt(position.x,.09,Math.max(22,position.z+2),color);return true;
  }

  private rewardPresentation:THREE.Group|null=null;
  public clearRewardPresentation(){
    this.rewardPresentation?.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){(m as THREE.MeshStandardMaterial).map?.dispose();m.dispose();}}});
    this.rewardPresentation?.removeFromParent();this.rewardPresentation=null;
  }
  public presentReward(position:THREE.Vector3,yaw:number){this.clearRewardPresentation();this.rewardPresentation=createRewardPresentation(this.mode,position,yaw);this.scene.add(this.rewardPresentation);}
  public presentFestivalReward(state:GameState,position:THREE.Vector3,yaw:number){
    if(state.status==='player_won')this.presentReward(position,yaw);
    else if(state.status==='npc_won'){
      const index=state.npcChòiPlaques.findIndex(n=>n.name===state.winnerName);
      const recipient=this.realisticCrowd.filter(n=>n.role==='seated'&&n.group.visible)[index];
      if(recipient)this.presentReward(recipient.basePos,recipient.yaw);
    }
  }
  public setFestivalState(status: string) { this.festivalState = status;if(status==='idle'){this.clearRewardPresentation();this.occupySeat();this.stageCards?.reset();this.festivalPresentation?.clear();} }
  private removeStreetProp(name:string){const old=this.scene.getObjectByName(name);old?.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});old?.removeFromParent();}
  public setDeliveryMarker(position?:THREE.Vector3){
    this.removeStreetProp('delivery-marker');if(!position)return;
    const marker=new THREE.Mesh(new THREE.ConeGeometry(.35,.7,12),new THREE.MeshBasicMaterial({color:0x39baff}));marker.name='delivery-marker';marker.rotation.z=Math.PI;marker.position.copy(position).add(new THREE.Vector3(0,3,0));this.scene.add(marker);
  }
  public showCraftLantern(position:THREE.Vector3,color:string,step:number){
    this.removeStreetProp('craft-workbench');const root=new THREE.Group();root.name='craft-workbench';root.position.copy(position).add(new THREE.Vector3(.6,0,0));this.scene.add(root);
    const wood=new THREE.MeshStandardMaterial({color:0x8b6440}),paper=new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide});
    const table=new THREE.Mesh(new THREE.BoxGeometry(.7,.06,.6),wood);table.position.y=.7;root.add(table);
    for(const x of [-.27,.27])for(const z of [-.22,.22]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.04,.7,.04),wood);leg.position.set(x,.35,z);root.add(leg);}
    const sheet=new THREE.Mesh(new THREE.CircleGeometry(.2,6),paper);sheet.rotation.x=-Math.PI/2;sheet.position.y=.74;root.add(sheet);
    if(step>=2)for(let i=0;i<6;i++){const petal=new THREE.Mesh(new THREE.ConeGeometry(.09,.2,3,1,true),paper);petal.position.set(Math.cos(i*Math.PI/3)*.13,.82,Math.sin(i*Math.PI/3)*.13);root.add(petal);}
    if(step===3){const candle=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.07,8),new THREE.MeshBasicMaterial({color:0xffda77}));candle.position.y=.79;root.add(candle);}
  }
  public serveAtShop(position:THREE.Vector3){
    const vendor=this.realisticCrowd.filter(n=>n.role==='static_vendor').sort((a,b)=>a.basePos.distanceToSquared(position)-b.basePos.distanceToSquared(position))[0];
    if(vendor){vendor.idleAction='wave';vendor.pauseTimer=3;}
    let cup=this.scene.getObjectByName('served-drink');
    if(!cup){cup=new THREE.Mesh(new THREE.CylinderGeometry(.065,.05,.15,12),new THREE.MeshStandardMaterial({color:0xf1dfbd}));cup.name='served-drink';this.scene.add(cup);}
    if(vendor){cup.removeFromParent();vendor.rig.rightForearm.add(cup);cup.position.set(0,-.3,.025);}else{cup.position.copy(position);cup.position.y+=.85;}
  }
  public occupySeat(position?:THREE.Vector3){
    const reserved=this.interactiveSpots.find(s=>s.type==='seat'&&s.name.includes('Du Khách'));
    position ??=reserved?.position;
    for(const npc of this.realisticCrowd)if(npc.role==='seated')npc.group.visible=!position||npc.basePos.distanceTo(position)>.4;
  }
  public scene: THREE.Scene;
  public interactiveSpots: InteractiveSpot[] = [];
  public collisionBoxes: THREE.Box3[] = [];
  public realisticCrowd: ArticulatedCrowdNPC[] = [];
  public keyLights: THREE.PointLight[] = [];

  private lanternGlow=new LanternGlow();
  private lanternMaterials: THREE.MeshStandardMaterial[] = [];
  private windowGlowMaterials: THREE.MeshStandardMaterial[] = [];
  private floatingLanterns: FloatingLantern[] = [];
  private mooredBoats: MooredBoat[] = [];
  private waterUniforms = { uTime: { value: 0 }, uNight: { value: 0 } };

  // Shared PBR materials
  private wallMaterials: THREE.MeshStandardMaterial[] = [];
  private matRoofTiles!: THREE.MeshStandardMaterial;
  private matDarkWood!: THREE.MeshStandardMaterial;
  private matWarmWood!: THREE.MeshStandardMaterial;
  private matBamboo!: THREE.MeshStandardMaterial;
  private matThatch!: THREE.MeshStandardMaterial;
  private matPavement!: THREE.MeshStandardMaterial;
  private matPlazaBrick!: THREE.MeshStandardMaterial;
  private matGraniteCurb!: THREE.MeshStandardMaterial;
  private matMossWall!: THREE.MeshStandardMaterial;
  private matRiverWater!: THREE.MeshStandardMaterial;

  private waterTime: number = 0;
  private crowdFrame=0;
  public readonly mode: HeritageMode;

  constructor(scene: THREE.Scene, mode: HeritageMode = 'hoi_an') {
    this.scene = scene;
    this.mode = mode;
    this.initPBRMaterials();
    this.buildWorld();
  }

  private createCanvasTexture(
    type:
      | 'yellow_wall_a'
      | 'yellow_wall_b'
      | 'cream_wall'
      | 'roof_tiles'
      | 'pavement'
      | 'plaza_brick'
      | 'wood'
      | 'bamboo'
      | 'thatch'
      | 'curb'
      | 'moss_wall'
      | 'reed_mat'
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    if (type === 'yellow_wall_a' || type === 'yellow_wall_b' || type === 'cream_wall') {
      const topHex =
        type === 'yellow_wall_a' ? '#DF9E2C' : type === 'yellow_wall_b' ? '#CD8824' : '#DFC27E';
      const midHex =
        type === 'yellow_wall_a' ? '#CF9022' : type === 'yellow_wall_b' ? '#BE7A1D' : '#D0AF65';
      const botHex =
        type === 'yellow_wall_a' ? '#6B592F' : type === 'yellow_wall_b' ? '#5B4925' : '#6A5B3A';

      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, topHex);
      grad.addColorStop(0.55, midHex);
      grad.addColorStop(0.84, '#9E6E24');
      grad.addColorStop(1.0, botHex);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);

      // Aged limewash plaster mottling + fine damp moss speckles near ground
      for (let i = 0; i < 1600; i++) {
        const x = (i * 73) % 256;
        const y = (i * 137) % 256;
        ctx.fillStyle =
          y > 205
            ? 'rgba(42, 60, 32, 0.16)'
            : i % 2 === 0
            ? 'rgba(255, 232, 175, 0.08)'
            : 'rgba(65, 42, 16, 0.08)';
        ctx.fillRect(x, y, 3, 3);
      }
    } else if (type === 'roof_tiles') {
      ctx.fillStyle = '#38271E';
      ctx.fillRect(0, 0, 256, 256);
      const colW = 22;
      for (let x = 0; x < 256; x += colW) {
        const tGrad = ctx.createLinearGradient(x, 0, x + colW, 0);
        tGrad.addColorStop(0, '#211610');
        tGrad.addColorStop(0.32, '#5F4333');
        tGrad.addColorStop(0.75, '#72513E');
        tGrad.addColorStop(1, '#221712');
        ctx.fillStyle = tGrad;
        ctx.fillRect(x, 0, colW - 2, 256);

        // Horizontal tile overlap lines & lichen flecks
        ctx.strokeStyle = 'rgba(18, 12, 8, 0.48)';
        ctx.lineWidth = 2;
        for (let y = 0; y < 256; y += 20) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + colW - 2, y);
          ctx.stroke();
        }
      }
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = 'rgba(72, 92, 48, 0.22)';
        ctx.fillRect((i * 47) % 256, (i * 89) % 256, 4, 3);
      }
    } else if (type === 'pavement') {
      ctx.fillStyle = '#6A6761';
      ctx.fillRect(0, 0, 256, 256);
      const rw = 64;
      const rh = 32;
      for (let r = 0; r < 8; r++) {
        const offset = (r % 2) * (rw / 2);
        for (let c = -1; c < 5; c++) {
          const x = c * rw + offset;
          const y = r * rh;
          const shade = ((r * 7 + c * 11) & 3) * 6;
          ctx.fillStyle = `rgb(${98 + shade}, ${94 + shade}, ${88 + shade})`;
          ctx.fillRect(x + 2, y + 2, rw - 4, rh - 4);
          ctx.strokeStyle = '#3D3B37';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, rw, rh);
        }
      }
    } else if (type === 'plaza_brick') {
      ctx.fillStyle = '#8F4D37';
      ctx.fillRect(0, 0, 256, 256);
      const bw = 32;
      const bh = 32;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const tint = ((r + c * 3) % 4) * 7;
          ctx.fillStyle = `rgb(${144 + tint}, ${78 + Math.floor(tint * 0.6)}, ${55 + Math.floor(tint * 0.4)})`;
          ctx.fillRect(c * bw + 1, r * bh + 1, bw - 2, bh - 2);
        }
      }
    } else if (type === 'wood') {
      ctx.fillStyle = '#402819';
      ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 5) {
        ctx.fillStyle = y % 10 === 0 ? 'rgba(20,10,5,0.25)' : 'rgba(85,54,32,0.12)';
        ctx.fillRect(0, y, 256, 3);
      }
    } else if (type === 'bamboo') {
      ctx.fillStyle = '#B08F4F';
      ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 64) {
        ctx.fillStyle = '#755B2D';
        ctx.fillRect(0, y, 256, 4);
        ctx.fillStyle = '#D1B374';
        ctx.fillRect(0, y + 4, 256, 3);
      }
    } else if (type === 'thatch') {
      ctx.fillStyle = '#6B552E';
      ctx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 4) {
        ctx.fillStyle = x % 8 === 0 ? '#544222' : '#7E6539';
        ctx.fillRect(x, 0, 2, 256);
      }
      for (let y = 0; y < 256; y += 28) {
        ctx.fillStyle = 'rgba(35, 25, 12, 0.28)';
        ctx.fillRect(0, y, 256, 3);
      }
    } else if (type === 'curb') {
      ctx.fillStyle = '#85827C';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#4A4844';
      ctx.lineWidth = 3;
      for (let x = 0; x < 256; x += 64) {
        ctx.strokeRect(x, 0, 64, 256);
      }
    } else if (type === 'moss_wall') {
      ctx.fillStyle = '#A88A4C';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1800; i++) {
        const x = (i * 59) % 256;
        const y = (i * 113) % 256;
        ctx.fillStyle = y > 130 ? 'rgba(62, 88, 44, 0.28)' : 'rgba(80, 68, 40, 0.14)';
        ctx.fillRect(x, y, 5, 4);
      }
    } else if (type === 'reed_mat') {
      ctx.fillStyle = '#C9B178';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#A83226';
      ctx.fillRect(0, 12, 256, 14);
      ctx.fillRect(0, 230, 256, 14);
      for (let x = 0; x < 256; x += 6) {
        ctx.fillStyle = 'rgba(135, 110, 62, 0.25)';
        ctx.fillRect(x, 28, 2, 200);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  private initPBRMaterials() {
    (['yellow_wall_a', 'yellow_wall_b', 'cream_wall'] as const).forEach((wt) => {
      const tex = this.createCanvasTexture(wt);
      tex.repeat.set(3, 2);
      this.wallMaterials.push(
        new THREE.MeshStandardMaterial({
          map: tex,
          color: 0xffffff,
          roughness: 0.86,
          metalness: 0.03,
        })
      );
    });

    const roofTex = this.createCanvasTexture('roof_tiles');
    roofTex.repeat.set(6, 5);
    this.matRoofTiles = new THREE.MeshStandardMaterial({
      map: roofTex,
      color: 0xffffff,
      roughness: 0.8,
      metalness: 0.05,
    });

    const woodTex = this.createCanvasTexture('wood');
    woodTex.repeat.set(2, 4);
    this.matDarkWood = new THREE.MeshStandardMaterial({
      map: woodTex,
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.06,
    });

    this.matWarmWood = new THREE.MeshStandardMaterial({
      color: 0x7c4d2b,
      roughness: 0.68,
      metalness: 0.05,
    });

    const bambooTex = this.createCanvasTexture('bamboo');
    bambooTex.repeat.set(2, 2);
    this.matBamboo = new THREE.MeshStandardMaterial({
      map: bambooTex,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.02,
    });

    const thatchTex = this.createCanvasTexture('thatch');
    thatchTex.repeat.set(4, 3);
    this.matThatch = new THREE.MeshStandardMaterial({
      map: thatchTex,
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });

    const paveTex = this.createCanvasTexture('pavement');
    paveTex.repeat.set(20, 9);
    this.matPavement = new THREE.MeshStandardMaterial({
      map: paveTex,
      color: 0xffffff,
      roughness: 0.56,
      metalness: 0.06,
    });

    const plazaTex = this.createCanvasTexture('plaza_brick');
    plazaTex.repeat.set(10, 7);
    this.matPlazaBrick = new THREE.MeshStandardMaterial({
      map: plazaTex,
      color: 0xffffff,
      roughness: 0.75,
      metalness: 0.04,
    });

    const curbTex = this.createCanvasTexture('curb');
    curbTex.repeat.set(20, 1);
    this.matGraniteCurb = new THREE.MeshStandardMaterial({
      map: curbTex,
      color: 0xffffff,
      roughness: 0.82,
    });

    const mossTex = this.createCanvasTexture('moss_wall');
    mossTex.repeat.set(3, 1);
    this.matMossWall = new THREE.MeshStandardMaterial({
      map: mossTex,
      color: 0xffffff,
      roughness: 0.92,
    });

    this.matRiverWater = new THREE.MeshStandardMaterial({
      color: 0x134e48,
      roughness: 0.18,
      metalness: 0.12,
    });
    this.matRiverWater.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.waterUniforms.uTime;
      shader.uniforms.uNight = this.waterUniforms.uNight;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uTime;
           varying vec2 vWorldXZ;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vec4 wp = modelMatrix * vec4(transformed, 1.0);
           vWorldXZ = wp.xz;
           transformed.z += sin(wp.x * 0.45 + uTime * 1.4) * 0.009 + cos(wp.z * 0.7 + uTime * 1.1) * 0.006;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uTime;
           uniform float uNight;
           varying vec2 vWorldXZ;`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           float wave = sin(vWorldXZ.x * 0.9 + uTime * 2.0) * cos(vWorldXZ.y * 1.3 - uTime * 1.5);
           vec3 dayTint = vec3(0.06, 0.28, 0.25) + wave * 0.025;
           vec3 nightTint = vec3(0.02, 0.09, 0.12) + max(0.0, wave) * vec3(0.09, 0.05, 0.01);
           diffuseColor.rgb = mix(dayTint, nightTint, uNight);`
        ).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          vec2 p = vWorldXZ;
          float a = cos(p.x*4.1+p.y*2.2+uTime*2.1+sin(p.y*1.3));
          float b = cos(p.y*7.2-p.x*1.7-uTime*2.5+sin(p.x*.8));
          normal = normalize(normal + mat3(viewMatrix)*vec3(.16*a-.06*b,0.,.07*a+.14*b));`
        ).replace('#include <opaque_fragment>', `
          float fresnel = pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          outgoingLight=mix(outgoingLight,mix(vec3(.34,.48,.53),vec3(.04,.065,.10),uNight),.65*fresnel);
          #include <opaque_fragment>`
        );
    };
  }

  private buildWorld() {
    addOsmScenery(this.scene,this.mode);
    if (this.mode === 'binh_dinh') {
      this.createBinhDinhFestivalGround();
      this.createBaiChoiArena();
      this.createBinhDinhFestivalCrowd();
      this.createVisitorAreas();
      this.updateNeighbourhood=addNeighbourhood(this.scene,this.mode,this.collisionBoxes,this.realisticCrowd,this.interactiveSpots);
      this.occupySeat();
      this.installSolidColliders();
    this.applyFrustumCullingOptimization();
      return;
    }
    this.createStreetsAndAlleys();
    this.createHoaiRiverAndOppositeBank();
    this.createHoiAnShophousesAndAlleys();
    this.createChuaCauBridge();
    this.createLanternCanopy();
    this.createBaiChoiArena();
    this.createTreesAndBougainvillea();
    this.createDiverseCrowdSystem();
    this.createStreetPropsAndTeaStall();
    this.createVisitorAreas();
    this.updateNeighbourhood=addNeighbourhood(this.scene,this.mode,this.collisionBoxes,this.realisticCrowd,this.interactiveSpots);
    this.occupySeat();
    this.installSolidColliders();
    this.applyFrustumCullingOptimization();
  }

  /** Distinct festival-ground environment; not Hoi An with a recolored sky. */
  private createBinhDinhFestivalGround() {
    this.scene.background = new THREE.Color(0xe6dbc1);
    this.scene.fog = new THREE.FogExp2(0xe6dbc1, 0.008);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120),
      new THREE.MeshStandardMaterial({ color: 0xb39b68, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
    // A compact communal festival courtyard, framed by trees and banners.
    const court = new THREE.Mesh(new THREE.BoxGeometry(28, 0.06, 29), this.matPlazaBrick);
    court.position.set(0, 0.02, 0);
    court.receiveShadow = true;
    this.scene.add(court);
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2;
      const r = 23 + (i % 3) * 2;
      const tree = this.buildBanyanShadeTree(0.7 + (i % 3) * 0.13);
      tree.position.set(-18-(i%2)*2, 0, -17+i*1.8);
      this.scene.add(tree);
    }
    const flagMat = [0xb93628, 0xe6b547, 0x325e48].map(color =>
      new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide }));
    for (let side of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const x = side * 16;
        const z = -13 + i * 4;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 4.4, 7), this.matBamboo);
        pole.position.set(x, 2.2, z);
        this.scene.add(pole);
        const pennant = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.15), flagMat[i % 3]);
        pennant.position.set(x + 0.55, 3.75, z);
        pennant.rotation.y = Math.PI / 5;
        this.scene.add(pennant);
      }
    }
  }

  private createBinhDinhFestivalCrowd() {
    const visitors = [
      [-11, 2, 'Khách tham dự'], [11, 3, 'Người dân địa phương'],
      [-12, -7, 'Người xem hội'], [12, -6, 'Người xem hội'],
      [-4, 13, 'Du khách'], [4, 13, 'Người dự hội'],
    ] as const;
    visitors.forEach(([x, z, name], i) => {
      const rig = new ConceptNpcRig({
        skinHex: i % 2 ? 0xd8a078 : 0xe0b18c,
        shirtHex: [0x96502d, 0x3e7167, 0x9c3b32][i % 3],
        pantsHex: 0x38322e,
        accentScarfHex: 0xe1bd75,
        hairStyle: 'slick_back', outfitStyle: 'ao_dai', prop: 'none',
        heightScale: 0.95 + (i % 3) * 0.04, shoulderScale: 1, seed: i + 51,
      });
      rig.group.position.set(x, 0, z);
      rig.group.rotation.y = Math.atan2(-x, -z - 5);
      this.scene.add(rig.group);
      this.realisticCrowd.push({
        rig, group: rig.group, basePos: new THREE.Vector3(x, 0, z),
        targetPos: new THREE.Vector3(x, 0, z), walkSpeed: 0, animTime: i,
        yaw: rig.group.rotation.y, name, role: 'static_vendor',
        idleAction: 'idle', pauseTimer: 0,
      });
      this.interactiveSpots.push({
        id: `binhdinh_visitor_${i}`, type: 'npc', position: new THREE.Vector3(x, 0, z),
        name, prompt: `[E] Trò chuyện với ${name}`, radius: 2.3,
      });
    });
  }

  public applyFrustumCullingOptimization() {
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.frustumCulled = true;
        if (mesh.geometry) {
          if (!mesh.geometry.boundingSphere) {
            mesh.geometry.computeBoundingSphere();
          }
          if (!mesh.geometry.boundingBox) {
            mesh.geometry.computeBoundingBox();
          }
        }
      }
    });
  }

  public setTimeOfDayLighting(nightFactor: number) {
    const clamped = Math.max(0, Math.min(1, nightFactor));
    this.waterUniforms.uNight.value = clamped;

    if(!this.lanternGlow.points.parent)this.scene.add(this.lanternGlow.points);
    this.lanternGlow.update(clamped);
    const lanternEmissive = 0.55 + clamped * 2.1;
    for (let i = 0; i < this.lanternMaterials.length; i++) {
      this.lanternMaterials[i].emissiveIntensity = lanternEmissive;
    }

    const winEmissive = 0.18 + clamped * 0.95;
    for (let i = 0; i < this.windowGlowMaterials.length; i++) {
      this.windowGlowMaterials[i].emissiveIntensity = winEmissive;
    }

    const pointLightIntensity = 0.35 + clamped * 9;
    for (let i = 0; i < this.keyLights.length; i++) {
      this.keyLights[i].intensity = pointLightIntensity;
    }
  }

  // 1. Cobblestone Street, Sidewalks, Terracotta Plaza & Walkable Side Alleys
  private createStreetsAndAlleys() {
    // Extended ground base (prevents floating edge void)
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 140),
      new THREE.MeshStandardMaterial({ color: 0x4b4a44, roughness: 0.95 })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.set(0, -0.04, -10);
    outerGround.receiveShadow = true;
    this.scene.add(outerGround);

    // Main Hoi An street pavement
    const street = new THREE.Mesh(new THREE.PlaneGeometry(140, 38, 12, 6), this.matPavement);
    street.rotation.x = -Math.PI / 2;
    street.position.set(0, 0, 1.5);
    street.receiveShadow = true;
    this.scene.add(street);

    // Terracotta Bát Tràng Brick Courtyard around Bài Chòi plaza
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(24, 17), this.matPlazaBrick);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, 0.015, 2.5);
    plaza.receiveShadow = true;
    this.scene.add(plaza);

    // North sidewalk apron & curb
    const sidewalkN = new THREE.Mesh(new THREE.BoxGeometry(132, 0.14, 4.4), this.matGraniteCurb);
    sidewalkN.position.set(0, 0.07, -7.2);
    sidewalkN.receiveShadow = true;
    this.scene.add(sidewalkN);

    // Waterfront granite promenade walkway
    const riverWalk = new THREE.Mesh(new THREE.BoxGeometry(132, 0.16, 4.2), this.matGraniteCurb);
    riverWalk.position.set(0, 0.08, 14.3);
    riverWalk.receiveShadow = true;
    this.scene.add(riverWalk);
  }

  // 2. Sông Hoài River, Embankment, Wooden Boat Pier, Sampans, Hoa Đăng & Opposite An Hội Bank
  private createHoaiRiverAndOppositeBank() {
    // River Stone Embankment with decorative balustrade pillars
    // Open only the 2.4m pier entrance; preserve the embankment on both sides.
    const bankMaterial=new THREE.MeshStandardMaterial({color:0x5c5750,roughness:.88});
    for(const [left,right] of [[-70,-1.2],[1.2,70]]){
      const embankment=new THREE.Mesh(new THREE.BoxGeometry(right-left,2.3,.8),bankMaterial);
      embankment.name='river-embankment';embankment.position.set((left+right)/2,-.35,16.6);
      embankment.castShadow=true;embankment.receiveShadow=true;this.scene.add(embankment);
      // Explicit segments are needed: each bank is wider than automatic prop bounds.
      this.collisionBoxes.push(new THREE.Box3(new THREE.Vector3(left,-1.5,16.2),new THREE.Vector3(right,.8,17)));
    }

    // Stone balustrade posts along riverfront (leave gap around wooden pier x in [-3, 3])
    const postGeo = new THREE.BoxGeometry(0.28, 0.72, 0.28);
    const railGeo = new THREE.BoxGeometry(3.8, 0.12, 0.14);
    const stonePostMat = new THREE.MeshStandardMaterial({ color: 0x777168, roughness: 0.85 });
    for (let x = -48; x <= 48; x += 4) {
      if (Math.abs(x) < 3.2) continue;
      const post = new THREE.Mesh(postGeo, stonePostMat);
      post.position.set(x, 0.52, 16.55);
      post.castShadow = true;
      this.scene.add(post);
      if (Math.abs(x + 2) >= 3.2 && x < 48) {
        const rail = new THREE.Mesh(railGeo, stonePostMat);
        rail.position.set(x + 2, 0.68, 16.55);
        this.scene.add(rail);
      }
    }

    // Colliders on riverfront (allow stepping out onto wooden boat pier at x in [-2.6, 2.6])
    this.collisionBoxes.push(
      new THREE.Box3(new THREE.Vector3(-68, 0, 16.3), new THREE.Vector3(-2.6, 3, 22)),
      new THREE.Box3(new THREE.Vector3(2.6, 0, 16.3), new THREE.Vector3(68, 3, 22)),
      new THREE.Box3(new THREE.Vector3(-2.8, 0, 21.5), new THREE.Vector3(2.8, 3, 24))
    );

    // Wooden Boat Pier (Cầu Tàu Gỗ Sông Hoài) jutting over river at x=0, z=16.5..21.5
    const pierGroup = new THREE.Group();
    const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 5.2), this.matWarmWood);
    pierDeck.position.set(0, 0.05, 19.0);
    pierDeck.receiveShadow = true;
    pierDeck.castShadow = true;
    pierGroup.add(pierDeck);

    [-2.3, 2.3].forEach((px) => {
      [17.4, 21.1].forEach((pz) => {
        const pile = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.13, 2.2, 8),
          this.matDarkWood
        );
        pile.position.set(px, -0.45, pz);
        pierGroup.add(pile);
      });
      // Pier lantern post
      const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.5, 6), this.matDarkWood);
      lp.position.set(px, 0.8, 21.1);
      pierGroup.add(lp);
      this.addSilkLantern(pierGroup, px, 1.48, 21.1, 0xffaa22, 0.24);
    });
    this.scene.add(pierGroup);

    // Animated Sông Hoài Water Mesh + West Tributary Canal under Chùa Cầu
    const riverGeo = new THREE.PlaneGeometry(180, 56, 32, 16);
    const waterMesh = new THREE.Mesh(riverGeo, this.matRiverWater);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(0, .025, 42);
    this.scene.add(waterMesh);

    const westCanal = new THREE.Mesh(new THREE.PlaneGeometry(10, 62, 6, 16), this.matRiverWater);
    westCanal.rotation.x = -Math.PI / 2;
    westCanal.position.set(-42, .03, -4);
    this.scene.add(westCanal);

    // Curved Wooden Sampan Boats (Thuyền gỗ Hội An multi-part)
    const boatSpecs = [
      { x: -16, z: 22.5, rotY: 0.15 },
      { x: -5.2, z: 21.8, rotY: -0.08 },
      { x: 6.0, z: 21.5, rotY: 0.12 },
      { x: 20, z: 24.5, rotY: -0.2 },
      { x: 34, z: 27.0, rotY: 0.06 },
    ];
    boatSpecs.forEach((bs, idx) => {
      const boat = this.buildCurvedSampanBoat();
      boat.position.set(bs.x, .06, bs.z);
      boat.rotation.y = bs.rotY;
      this.scene.add(boat);
      this.mooredBoats.push({ group: boat, baseY: .06, phase: idx * 1.3 });
    });

    // Floating Origami Lotus Hoa Đăng Lanterns
    const lanternColors = [0xff4d6d, 0xffaa00, 0x22d3ee, 0xf472b6, 0xfef08a, 0xfb7185];
    for (let i = 0; i < 16; i++) {
      const lx = -38 + i * 5.1;
      const lz = 18.5 + (i % 4) * 3.1;
      const col = lanternColors[i % lanternColors.length];
      this.spawnFloatingLanternAt(lx, .09, lz, col);
    }

    // Opposite Riverbank (Phố An Hội / Cẩm Nam) so horizon across water feels alive
    const southBank = new THREE.Mesh(
      new THREE.BoxGeometry(170, 2.2, 24),
      new THREE.MeshStandardMaterial({ color: 0x5c564a, roughness: 0.9 })
    );
    southBank.position.set(0, -0.45, 76);
    this.scene.add(southBank);

    for (let sx = -58; sx <= 58; sx += 11) {
      const w = 8 + (Math.abs(sx) % 3);
      const h = 5.4 + (Math.abs(sx) % 2) * 1.4;
      const wallMat = this.wallMaterials[Math.abs(sx) % this.wallMaterials.length];
      const oppHouse = new THREE.Group();
      oppHouse.position.set(sx, 0.6, 70);

      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, 7), wallMat);
      body.position.y = h / 2;
      oppHouse.add(body);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.68, 2.0, 4), this.matRoofTiles);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.15, 1, 0.95);
      roof.position.y = h + 1.0;
      oppHouse.add(roof);

      const winGlowMat = new THREE.MeshStandardMaterial({
        color: 0xffd080,
        emissive: 0xff9d2e,
        emissiveIntensity: 0.35,
        roughness: 0.4,
      });
      this.windowGlowMaterials.push(winGlowMat);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.5, 1.3), winGlowMat);
      win.position.set(0, h * 0.55, -3.55);
      win.rotation.y = Math.PI;
      oppHouse.add(win);

      this.scene.add(oppHouse);
    }

    // Interactive River Spot at Wooden Boat Pier & along entire Sông Hoài stone embankment
    this.interactiveSpots.push({
      id: 'river_viewpoint',
      type: 'boat',
      position: new THREE.Vector3(0, 0.08, 17.6),
      name: 'Bến Thuyền & Thả Hoa Đăng Sông Hoài',
      prompt: 'Nhấn [E] thả đèn hoa đăng & ngắm thuyền sông Hoài',
      radius: 5.0,
    });
    [-26, -16, -8, 8, 16, 26, 36].forEach((rx, idx) => {
      this.interactiveSpots.push({
        id: `river_bank_${idx}`,
        type: 'boat',
        position: new THREE.Vector3(rx, 0, 16.0),
        name: 'Bờ Kè Sông Hoài · Thả Hoa Đăng',
        prompt: 'Nhấn [E] thả đèn hoa đăng xuống dòng sông Hoài',
        radius: 5.5,
      });
    });
  }

  private buildCurvedSampanBoat(): THREE.Group {
    const boat = new THREE.Group();

    // Multi-part curved hull (Extrude canoe silhouette lengthwise along X)
    const hullShape = new THREE.Shape();
    hullShape.moveTo(-2.8, 0.42);
    hullShape.quadraticCurveTo(-1.8, -0.18, 0, -0.22);
    hullShape.quadraticCurveTo(1.8, -0.18, 2.8, 0.44);
    hullShape.quadraticCurveTo(1.6, 0.28, 0, 0.28);
    hullShape.quadraticCurveTo(-1.6, 0.28, -2.8, 0.42);

    const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
      depth: 1.35,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.08,
      bevelSegments: 2,
    });
    hullGeo.translate(0, 0, -0.675);
    const hull = new THREE.Mesh(hullGeo, this.matDarkWood);
    hull.castShadow = true;
    boat.add(hull);

    // Interior wooden thwarts / benches
    [-0.95, 0.95].forEach((bx) => {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 1.15), this.matWarmWood);
      bench.position.set(bx, 0.26, 0);
      boat.add(bench);
    });

    // Arched woven bamboo canopy (mui thuyền)
    const canopyGeo = new THREE.CylinderGeometry(0.76, 0.76, 2.05, 14, 1, true, 0, Math.PI);
    canopyGeo.rotateZ(Math.PI / 2);
    canopyGeo.rotateY(Math.PI / 2);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x947946,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
    const canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.position.set(0, 0.28, 0);
    boat.add(canopy);

    // Wooden oar resting on gunwale
    const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 2.6, 6), this.matWarmWood);
    oar.rotation.z = Math.PI / 2 - 0.12;
    oar.position.set(0.3, 0.34, 0.62);
    boat.add(oar);

    // Bow silk lantern pole + glowing lantern
    const bowPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.95, 6), this.matDarkWood);
    bowPole.position.set(2.45, 0.72, 0);
    boat.add(bowPole);
    this.addSilkLantern(boat, 2.45, 1.05, 0, 0xff5500, 0.22);

    return boat;
  }

  public spawnFloatingLanternAt(x: number, y: number, z: number, colorHex: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.14, 0.05, 6),
      new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.8 })
    );
    g.add(base);

    const petalMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.85,
      roughness: 0.5,
      side: THREE.DoubleSide,
    });
    this.lanternMaterials.push(petalMat);

    const petals = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.16, 6, 1, true), petalMat);
    petals.position.y = 0.1;
    g.add(petals);

    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
    );
    flame.position.y = 0.08;
    g.add(flame);

    this.scene.add(g);
    this.floatingLanterns.push({
      group: g,
      baseY: y,
      phase: x * 0.4 + z * 0.3,
      driftSpeed: 0.22 + (Math.abs(Math.sin(x)) * 0.18),
      minX: -45,
      maxX: 48,
    });
    return g;
  }

  private addSilkLantern(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    colorHex: number,
    radius = 0.26
  ) {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.8,
      roughness: 0.45,
    });
    this.lanternMaterials.push(mat);
    this.lanternGlow.add(parent,new THREE.Vector3(x,y,z),colorHex,radius);

    const body = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), mat);
    body.scale.set(1.0, 1.28, 1.0);
    g.add(body);

    const capMat = new THREE.MeshStandardMaterial({ color: 0x261509, roughness: 0.6 });
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.38, radius * 0.45, 0.05, 8), capMat);
    topCap.position.y = radius * 1.25;
    g.add(topCap);

    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.45, radius * 0.32, 0.05, 8), capMat);
    botCap.position.y = -radius * 1.25;
    g.add(botCap);

    const tassel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.04, 0.18, 6),
      new THREE.MeshStandardMaterial({ color: 0xd9381e, roughness: 0.8 })
    );
    tassel.position.y = -radius * 1.25 - 0.1;
    g.add(tassel);

    parent.add(g);
  }

  // 3. Varied Ancient Shophouses + Walkable Mossy Cross Alleys
  private createHoiAnShophousesAndAlleys() {
    const houseConfigs = [
      { w: 9.2, h: 6.4, twoStorey: true, wallIdx: 0, sign: 'Tiệm Đèn Lồng', hasAlleyAfter: false },
      { w: 8.4, h: 4.8, twoStorey: false, wallIdx: 1, sign: 'Gốm Thanh Hà', hasAlleyAfter: true },
      { w: 10.0, h: 6.8, twoStorey: true, wallIdx: 2, sign: 'Nước Mót Hội An', hasAlleyAfter: false },
      { w: 8.8, h: 6.3, twoStorey: true, wallIdx: 0, sign: 'Cà Phê Phố Cổ', hasAlleyAfter: false },
      { w: 9.5, h: 6.9, twoStorey: true, wallIdx: 1, sign: 'Hội Quán Bài Chòi', hasAlleyAfter: true },
      { w: 8.6, h: 4.9, twoStorey: false, wallIdx: 2, sign: 'Tranh Lụa Hội An', hasAlleyAfter: false },
      { w: 9.8, h: 6.6, twoStorey: true, wallIdx: 0, sign: 'Hiệu May Di Sản', hasAlleyAfter: false },
      { w: 9.0, h: 6.4, twoStorey: true, wallIdx: 1, sign: 'Trà Thảo Mộc', hasAlleyAfter: true },
    ];

    let curX = -38;

    houseConfigs.forEach((cfg, idx) => {
      const bldg = new THREE.Group();
      const centerX = curX + cfg.w / 2;
      // Keep veranda signs, columns and lanterns behind the festival backdrop.
      bldg.position.set(centerX, 0, Math.abs(centerX)<9 ? -18.2 : -14.2);

      const bd = 9.0;
      const wallMat = this.wallMaterials[cfg.wallIdx % this.wallMaterials.length];

      // Main yellow/ochre stucco masonry volume
      const mainBody = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, cfg.h, bd), wallMat);
      mainBody.position.set(0, cfg.h / 2, 0);
      mainBody.castShadow = true;
      mainBody.receiveShadow = true;
      bldg.add(mainBody);

      // Authentic stepped gable roof (pitched triangular prism via ExtrudeGeometry)
      const roofShape = new THREE.Shape();
      roofShape.moveTo(-bd * 0.56, 0);
      roofShape.lineTo(0, 2.35);
      roofShape.lineTo(bd * 0.56, 0);
      roofShape.closePath();

      const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
        depth: cfg.w + 0.5,
        bevelEnabled: false,
      });
      roofGeo.rotateY(Math.PI / 2);
      roofGeo.translate(-(cfg.w + 0.5) / 2, cfg.h, 0);
      const roof = new THREE.Mesh(roofGeo, this.matRoofTiles);
      roof.castShadow = true;
      bldg.add(roof);

      // Stepped brick side parapet gables (tường hồi bậc cấp Hội An)
      [-cfg.w / 2 - 0.08, cfg.w / 2 + 0.08].forEach((gx) => {
        const gableStep1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.3, bd * 0.72), wallMat);
        gableStep1.position.set(gx, cfg.h + 0.65, 0);
        bldg.add(gableStep1);
        const gableStep2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.1, bd * 0.36), wallMat);
        gableStep2.position.set(gx, cfg.h + 1.8, 0);
        bldg.add(gableStep2);
      });

      // Roof ridge crest
      const ridge = new THREE.Mesh(
        new THREE.BoxGeometry(cfg.w + 0.55, 0.22, 0.28),
        new THREE.MeshStandardMaterial({ color: 0x5c3e2c, roughness: 0.85 })
      );
      ridge.position.set(0, cfg.h + 2.38, 0);
      bldg.add(ridge);

      // Projecting Ground-Floor Timber Veranda Roof (mái hiên) + Wooden Pillars
      const eave = new THREE.Mesh(new THREE.BoxGeometry(cfg.w - 0.1, 0.22, 2.3), this.matRoofTiles);
      eave.position.set(0, 3.35, bd / 2 + 1.0);
      eave.rotation.x = 0.22;
      eave.castShadow = true;
      bldg.add(eave);

      const colPositions = [-cfg.w * 0.38, cfg.w * 0.38];
      colPositions.forEach((cx) => {
        const plinth = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.22, 0.22, 8),
          this.matGraniteCurb
        );
        plinth.position.set(cx, 0.11, bd / 2 + 1.8);
        bldg.add(plinth);

        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.13, 3.05, 8),
          this.matDarkWood
        );
        col.position.set(cx, 1.65, bd / 2 + 1.8);
        col.castShadow = true;
        bldg.add(col);
      });

      // Ground-floor Shuttered Doors (Cửa bàn khoa) + Mắt Cửa medallions
      const doorW = cfg.w * 0.58;
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(doorW, 2.7, 0.24), this.matDarkWood);
      doorFrame.position.set(0, 1.35, bd / 2 + 0.04);
      bldg.add(doorFrame);

      const doorGlowMat = new THREE.MeshStandardMaterial({
        color: 0xffe4a0,
        emissive: 0xff9f2e,
        emissiveIntensity: 0.25,
        roughness: 0.6,
      });
      this.windowGlowMaterials.push(doorGlowMat);
      const interiorGlow = new THREE.Mesh(new THREE.PlaneGeometry(doorW - 0.6, 2.2), doorGlowMat);
      interiorGlow.position.set(0, 1.3, bd / 2 + 0.17);
      bldg.add(interiorGlow);

      // Mắt Cửa (Eye of the Door) circular wooden medallions above door
      [-0.55, 0.55].forEach((mx) => {
        const eye = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12),
          new THREE.MeshStandardMaterial({ color: 0xa62619, roughness: 0.6 })
        );
        eye.rotation.x = Math.PI / 2;
        eye.position.set(mx, 2.86, bd / 2 + 0.16);
        bldg.add(eye);
      });

      // Shop Signboard hanging under veranda
      const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.55, 0.1),
        new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0x3a2012 : 0x164a3b, roughness: 0.55 })
      );
      signBoard.position.set(0, 2.85, bd / 2 + 1.75);
      bldg.add(signBoard);

      // Two-Storey Wooden Balcony & Louvered Windows
      if (cfg.twoStorey) {
        const balcDeck = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.78, 0.16, 1.15), this.matDarkWood);
        balcDeck.position.set(0, 3.95, bd / 2 + 0.55);
        bldg.add(balcDeck);

        const railTop = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.78, 0.1, 0.12), this.matDarkWood);
        railTop.position.set(0, 4.75, bd / 2 + 1.08);
        bldg.add(railTop);

        for (let bx = -cfg.w * 0.35; bx <= cfg.w * 0.35; bx += 0.45) {
          const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.76, 6), this.matDarkWood);
          baluster.position.set(bx, 4.35, bd / 2 + 1.08);
          bldg.add(baluster);
        }

        [-cfg.w * 0.22, cfg.w * 0.22].forEach((wx) => {
          const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.55, 0.18), this.matDarkWood);
          win.position.set(wx, 5.05, bd / 2 + 0.05);
          bldg.add(win);
        });
      }

      // Veranda hanging silk lanterns & potted plants
      this.addSilkLantern(bldg, -cfg.w * 0.32, 2.65, bd / 2 + 1.65, idx % 2 === 0 ? 0xff2a00 : 0xffaa00, 0.22);
      this.addSilkLantern(bldg, cfg.w * 0.32, 2.65, bd / 2 + 1.65, idx % 2 === 0 ? 0xffcc00 : 0xff1493, 0.22);

      const pot = this.buildPottedTropicalPlant(idx);
      pot.position.set(-cfg.w * 0.42, 0.14, bd / 2 + 2.3);
      bldg.add(pot);

      this.scene.add(bldg);

      this.collisionBoxes.push(
        new THREE.Box3(
          new THREE.Vector3(curX, 0, -19.2),
          new THREE.Vector3(curX + cfg.w, 8, -9.2)
        )
      );

      if (cfg.hasAlleyAfter) {
        // Walkable Hoi An Moss Alleyway (Hẻm nhỏ Hội An)
        const alleyX = curX + cfg.w + 1.7;
        const alleyFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 14), this.matPavement);
        alleyFloor.rotation.x = -Math.PI / 2;
        alleyFloor.position.set(alleyX, 0.01, -15.5);
        alleyFloor.receiveShadow = true;
        this.scene.add(alleyFloor);

        // Overhead bamboo trellis & lanterns in alley
        const arch = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.14, 0.25), this.matDarkWood);
        arch.position.set(alleyX, 3.6, -10.5);
        this.scene.add(arch);
        this.addSilkLantern(this.scene, alleyX, 3.2, -10.5, 0xff5500, 0.24);

        // Alley back closure wall
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.4, 0.5), this.matMossWall);
        backWall.position.set(alleyX, 1.7, -22.2);
        this.scene.add(backWall);

        curX += cfg.w + 3.4;
      } else {
        curX += cfg.w + 0.25;
      }
    });

    // North outer boundary collider behind alleys
    this.collisionBoxes.push(
      new THREE.Box3(new THREE.Vector3(-55, 0, -73), new THREE.Vector3(55, 8, -72))
    );
  }

  // 4. Chùa Cầu (Japanese Covered Bridge) Landmark on West Tributary
  private createChuaCauBridge() {
    const bridge = new THREE.Group();
    bridge.position.set(-42, 0, 2.0);

    // Stone Abutment Piers
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7a746a, roughness: 0.9 });
    [-4.8, 4.8].forEach((px) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 4.8), stoneMat);
      pier.position.set(px, -0.1, 0);
      pier.castShadow = true;
      pier.receiveShadow = true;
      bridge.add(pier);
    });

    // Arched Wooden Bridge Deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.35, 4.2), this.matDarkWood);
    deck.position.set(0, 0.65, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    bridge.add(deck);

    // Covered Gallery Walls (Red-Ochre Painted Timber + Lattice)
    const redTimberMat = new THREE.MeshStandardMaterial({ color: 0x8f281e, roughness: 0.72 });
    [-1.85, 1.85].forEach((wz) => {
      const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.0, 0.2), redTimberMat);
      lowerWall.position.set(0, 1.3, wz);
      bridge.add(lowerWall);

      for (let rx = -4.5; rx <= 4.5; rx += 1.5) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.3, 0.18), this.matDarkWood);
        pillar.position.set(rx, 1.95, wz);
        bridge.add(pillar);
      }
    });

    // Tiered Yin-Yang Roof + Central Pagoda Shrine Crest
    const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.0, 4), this.matRoofTiles);
    lowerRoof.rotation.y = Math.PI / 4;
    lowerRoof.scale.set(1.5, 0.9, 0.72);
    lowerRoof.position.set(0, 3.85, 0);
    lowerRoof.castShadow = true;
    bridge.add(lowerRoof);

    const upperShrine = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.2, 2.6), redTimberMat);
    upperShrine.position.set(0, 4.4, 0);
    bridge.add(upperShrine);

    const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.5, 4), this.matRoofTiles);
    upperRoof.rotation.y = Math.PI / 4;
    upperRoof.scale.set(1.15, 1.0, 0.9);
    upperRoof.position.set(0, 5.65, 0);
    bridge.add(upperRoof);

    this.addSilkLantern(bridge, 5.2, 2.6, 1.8, 0xff4400, 0.28);
    this.addSilkLantern(bridge, 5.2, 2.6, -1.8, 0xff4400, 0.28);

    this.scene.add(bridge);

    this.collisionBoxes.push(
      new THREE.Box3(new THREE.Vector3(-47.5, .8, -.05), new THREE.Vector3(-36.5, 3, .35)),
      new THREE.Box3(new THREE.Vector3(-47.5, .8, 3.65), new THREE.Vector3(-36.5, 3, 4.05))
    );

    this.interactiveSpots.push({
      id: 'chua_cau_landmark',
      type: 'landmark',
      position: new THREE.Vector3(-34.2, 0, 2.0),
      name: 'Chùa Cầu Hội An (Lai Viễn Kiều)',
      prompt: 'Nhấn [E] tìm hiểu di tích Chùa Cầu 400 năm tuổi',
      radius: 3.8,
    });
  }

  // 5. Overhead Street Silk Lantern Canopy (Strategic 4 PointLights + Instanced/Shared Emissives)
  private createLanternCanopy() {
    const lanternColors = [0xff2200, 0xf57200, 0x0ea5e9, 0xffcc00, 0xec4899, 0x22c55e];

    const lightCoords = [
      { x: -18, z: 2 },
      { x: 18, z: 2 },
      { x: 0, z: -2.5 },
      { x: 0, z: 14 },
    ];
    lightCoords.forEach((lc) => {
      const pl = new THREE.PointLight(0xffb44c, 0.45, 22, 1.4);
      pl.position.set(lc.x, 4.9, lc.z);
      this.scene.add(pl);
      this.keyLights.push(pl);
    });

    const wireMat = new THREE.MeshBasicMaterial({ color: 0x222222 });
    const wireGeo = new THREE.CylinderGeometry(0.015, 0.015, 21, 5);
    wireGeo.rotateX(Math.PI / 2);

    for (let x = -34; x <= 38; x += 12) {
      const wire = new THREE.Mesh(wireGeo, wireMat);
      wire.position.set(x, 5.65, 2.2);
      this.scene.add(wire);

      [-3.5, 1.0, 6.2, 10.5].forEach((z, lIdx) => {
        const col = lanternColors[(Math.abs(x) + lIdx * 2) % lanternColors.length];
        this.addSilkLantern(this.scene, x, 5.2, z, col, 0.28);
      });
    }
  }

  // 6. Realistic Bài Chòi Arena (Matching Real Photo 4.jpeg)
  private createBaiChoiArena() {
    const arenaGroup = new THREE.Group();
    arenaGroup.position.set(0, 0, -6.0);

    // Raised Bamboo/Timber Central Stage Platform with Edge Trim & Steps
    const stage = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.6, 5.2), this.matBamboo);
    stage.position.set(0, 0.3, 0);
    stage.castShadow = true;
    stage.receiveShadow = true;
    arenaGroup.add(stage);

    const stageStep = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 0.7), this.matWarmWood);
    stageStep.position.set(0, 0.15, 2.95);
    arenaGroup.add(stageStep);

    // Festival Silk Backdrop Banner framed by Bamboo Columns
    const bannerTex = signTexture(this.mode==='hoi_an'?'HỘI BÀI CHÒI HỘI AN':'HỘI BÀI CHÒI BÌNH ĐỊNH','','#8c362d',2048);
    bannerTex.colorSpace = THREE.SRGBColorSpace;
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 2.5),
      new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.6, color: 0xffffff })
    );
    banner.name='festival-title-banner';
    banner.position.set(0, 2.05, -2.35);
    arenaGroup.add(banner);
    const backing=new THREE.Mesh(new THREE.BoxGeometry(5.8,2.5,.04),new THREE.MeshStandardMaterial({color:0x8c362d,roughness:.9}));backing.position.set(0,2.05,-2.39);arenaGroup.add(backing);

    [-3.1, 3.1].forEach((bx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.6, 8), this.matBamboo);
      pole.position.set(bx, 1.8, -2.3);
      arenaGroup.add(pole);
    });

    // Traditional Festival Drum (Trống Hội) & Bronze Gong Stand (Chiêng Đồng) on Stage
    const drumStand = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.65), this.matDarkWood);
    drumStand.position.set(-2.5, 0.88, 1.2);
    arenaGroup.add(drumStand);
    const drumBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.62, 16),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.48 })
    );
    drumBody.rotation.x = Math.PI / 2;
    drumBody.name='festival-drum';
    drumBody.position.set(-2.5, 1.28, 1.2);
    arenaGroup.add(drumBody);
    const drumHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.43, 0.43, 0.64, 16),
      new THREE.MeshStandardMaterial({ color: 0xf4e3c1, roughness: 0.8 })
    );
    drumHead.rotation.x = Math.PI / 2;
    drumHead.position.set(-2.5, 1.28, 1.2);
    arenaGroup.add(drumHead);

    // Bronze Gong Stand on Right of Stage
    const gongFrame = new THREE.Mesh(new THREE.BoxGeometry(1.2, .1, 0.14), this.matDarkWood);
    gongFrame.position.set(2.5, 2.05, 1.2);
    arenaGroup.add(gongFrame);
    for(const x of [1.96,3.04]){const post=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,1.45,8),this.matDarkWood);post.position.set(x,1.32,1.2);arenaGroup.add(post);}
    const gongDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 0.06, 20),
      new THREE.MeshStandardMaterial({ color: 0xd4a020, roughness: 0.24, metalness: 0.88 })
    );
    gongDisc.name='festival-gong';
    gongDisc.rotation.x = Math.PI / 2;
    gongDisc.position.set(2.5, 1.35, 1.26);
    arenaGroup.add(gongDisc);
    for(const x of [2.34,2.66]){const cord=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.3,5),this.matDarkWood);cord.position.set(x,1.88,1.26);arenaGroup.add(cord);}
    const boss=new THREE.Mesh(new THREE.SphereGeometry(.13,12,8),gongDisc.material);boss.scale.z=.45;boss.position.set(2.5,1.35,1.31);arenaGroup.add(boss);

    // Woven Reed Mats (Chiếu Cói) in Front of Stage for Spectators (like real photo 4.jpeg)
    const matTex = this.createCanvasTexture('reed_mat');
    const reedMatMaterial = new THREE.MeshStandardMaterial({
      map: matTex,
      color: 0xffffff,
      roughness: 0.92,
    });


    this.scene.add(arenaGroup);

    for(const [index,x] of [-2.5,2.5].entries()){
      const rig=new ConceptNpcRig({gender:index?'female':'male',shirtHex:index?0x37695b:0x806344,outfitStyle:'ao_ba_ba',hairStyle:index?'low_bun':'short_part',prop:'none'},'musician');
      rig.group.position.set(x,.6,-5.4);
      rig.group.rotation.y=0;
      this.scene.add(rig.group);
      for(const arm of index?[rig.rightForearm]:[rig.leftForearm,rig.rightForearm]){
        const stick=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.36,8),this.matWarmWood);
        stick.rotation.x=Math.PI/2;stick.position.set(0,-.27,.12);arm.add(stick);
        if(index){const pad=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),new THREE.MeshStandardMaterial({color:0x655747,roughness:.95}));pad.position.set(0,-.27,.3);arm.add(pad);}
      }
      this.realisticCrowd.push({rig,group:rig.group,basePos:rig.group.position.clone(),targetPos:rig.group.position.clone(),walkSpeed:0,animTime:index,yaw:0,name:index?'Người đánh chiêng':'Người đánh trống',role:'musician',idleAction:'idle',pauseTimer:0});
    }

    // Articulated 3D Stage Performers: Anh Hiệu & Chị Hiệu (NO HATS, distinct outfits & props)
    const stagePerformers: Array<{
      name: string;
      x: number;
      z: number;
      shirtHex: number;
      pantsHex: number;
      scarfHex: number;
      hairStyle: HairStyle;
      outfitStyle: OutfitStyle;
      prop: PropType;
    }> = [
      {
        name: 'Anh Hiệu',
        x: -1.1,
        z: -5.5,
        shirtHex: 0xd94814,
        pantsHex: 0x0d7e5e,
        scarfHex: 0xf2de00,
        hairStyle: 'slick_back',
        outfitStyle: 'ao_dai',
        prop: 'card_tube',
      },
      {
        name: 'Chị Hiệu',
        x: 1.1,
        z: -5.5,
        shirtHex: 0xe6b800,
        pantsHex: 0x8b1a1a,
        scarfHex: 0xd94814,
        hairStyle: 'low_bun',
        outfitStyle: 'ao_dai',
        prop: 'hand_fan',
      },
    ];
    stagePerformers.forEach((sp, idx) => {
      const rig = new ConceptNpcRig({
        skinHex: 0xe0a580,
        shirtHex: sp.shirtHex,
        pantsHex: sp.pantsHex,
        accentScarfHex: sp.scarfHex,
        hairStyle: sp.hairStyle,
        outfitStyle: sp.outfitStyle,
        prop: 'none',
        heightScale: idx === 0 ? 1.03 : 0.96,
        shoulderScale: idx === 0 ? 1.04 : 0.92,
        seed: idx + 1,
      },idx===0?'anh_hieu':'chi_hieu');
      rig.group.position.set(sp.x, 0.6, sp.z);
      rig.group.rotation.y = 0;
      rig.applyPose('perform', idx * 1.4, true);
      rig.updateShadowHeight(0.6, 0.6);
      this.scene.add(rig.group);
      this.realisticCrowd.push({
        rig,
        group: rig.group,
        basePos: new THREE.Vector3(sp.x, 0.6, sp.z),
        targetPos: new THREE.Vector3(sp.x, 0.6, sp.z),
        walkSpeed: 0,
        animTime: idx * 1.4,
        yaw: 0,
        name: sp.name,
        role: 'performer',
        idleAction: 'perform',
        pauseTimer: 0,
      });
    });

    this.festivalPresentation=new FestivalPresentation(this.scene,this.realisticCrowd,(x,z)=>this.getGroundHeight(x,z));
    this.stageCards=new StageCardRoutine(this.realisticCrowd.filter(n=>n.role==='performer'),this.scene);

    // 9 Authentic Multi-Part Bamboo Chòi Huts (with cross-bracing, ladders, railings, pennant & thatch eaves)
    const hutLayouts = [
      { name: 'Chòi Nhất (Bác Ba)', x: -7.6, z: -2.2, rotY: Math.PI / 4 },
      { name: 'Chòi Nhì (Chị Tư)', x: -8.6, z: 1.8, rotY: Math.PI / 2.5 },
      { name: 'Chòi Tam (Cụ Cửu)', x: -7.8, z: 5.8, rotY: (2 * Math.PI) / 3 },
      { name: 'Chòi Tứ (Du Khách - Bạn)', x: 7.6, z: -2.2, rotY: -Math.PI / 4 },
      { name: 'Chòi Ngũ (Anh Bảy)', x: 8.6, z: 1.8, rotY: -Math.PI / 2.5 },
      { name: 'Chòi Lục (Chị Mười)', x: 7.8, z: 5.8, rotY: -(2 * Math.PI) / 3 },
      { name: 'Chòi Thất (Bác Tám)', x: -4.4, z: 8.8, rotY: (3 * Math.PI) / 4 },
      { name: 'Chòi Bát (Chị Năm)', x: 4.4, z: 8.8, rotY: -(3 * Math.PI) / 4 },
      { name: 'Chòi Cửu (Chú Hai)', x: 0, z: 9.8, rotY: Math.PI },
    ];

    hutLayouts.forEach(hut=>{hut.x*=1.2;hut.z*=1.2;});
    hutLayouts.forEach((hut) => {
      const hutObj = this.buildRealisticBambooHut();
      hutObj.position.set(hut.x, 0, hut.z);
      this.hutRoofs.push({roof:hutObj.getObjectByName('hut-roof')!,center:hutObj.position.clone()});
      hutObj.rotation.y = hut.rotY;
      this.scene.add(hutObj);

      this.interactiveSpots.push({
        id: `seat_${hut.name}`,
        type: 'seat',
        position: new THREE.Vector3(hut.x, 1.46, hut.z),
        name: hut.name,
        prompt: `Nhấn [F] ngồi lên ${hut.name} · [E] chơi Bài Chòi`,
        radius: 2.55,
        data: { rotY: hut.rotY, availableForPlayer: true },
      });


    });

    // 4 Seated Villagers in Chòi Huts (ALL distinct, NO hats)
    const seatedVillagers: Array<{
      x: number;
      z: number;
      rotY: number;
      name: string;
      shirtHex: number;
      pantsHex: number;
      hairStyle: HairStyle;
      hairHex: number;
      outfitStyle: OutfitStyle;
    }> = [
      { x: -7.6, z: -2.2, rotY: Math.PI / 4, name: 'Bác Ba (Chòi Nhất)', shirtHex: 0x3b5b8c, pantsHex: 0x1e242b, hairStyle: 'elder_neat', hairHex: 0x9ca3af, outfitStyle: 'ao_ba_ba' },
      { x: -8.6, z: 1.8, rotY: Math.PI / 2.5, name: 'Chị Tư (Chòi Nhì)', shirtHex: 0xc95d38, pantsHex: 0x262930, hairStyle: 'high_ponytail', hairHex: 0x1a1412, outfitStyle: 'summer_tunic' },
      { x: 8.6, z: 1.8, rotY: -Math.PI / 2.5, name: 'Anh Bảy (Chòi Ngũ)', shirtHex: 0x1d7863, pantsHex: 0x2b303a, hairStyle: 'quiff', hairHex: 0x1f1916, outfitStyle: 'polo_casual' },
      { x: 4.4, z: 8.8, rotY: -(3 * Math.PI) / 4, name: 'Chị Năm (Chòi Bát)', shirtHex: 0xd49b2a, pantsHex: 0x1c1f26, hairStyle: 'bob_cut', hairHex: 0x2a1d17, outfitStyle: 'linen_shirt' },
    ];
    seatedVillagers.forEach(sv=>{sv.x*=1.2;sv.z*=1.2;});
    for(const hut of hutLayouts)if(!seatedVillagers.some(n=>Math.hypot(n.x-hut.x,n.z-hut.z)<.1))seatedVillagers.push({x:hut.x,z:hut.z,rotY:hut.rotY,name:hut.name,shirtHex:0x849f90,pantsHex:0x303a39,hairHex:0x211a14,hairStyle:'short_part',outfitStyle:'ao_ba_ba'});
    seatedVillagers.forEach((sv, idx) => {
      const rig = new ConceptNpcRig({
        skinHex: idx % 2 === 0 ? 0xd99c74 : 0xe2a882,
        shirtHex: sv.shirtHex,
        pantsHex: sv.pantsHex,
        hairHex: sv.hairHex,
        hairStyle: sv.hairStyle,
        outfitStyle: sv.outfitStyle,
        heightScale: 0.96 + (idx % 3) * 0.03,
        shoulderScale: idx % 2 === 0 ? 1.03 : 0.94,
        seed: idx + 10,
      },idx===0?'elder':'seated');
      rig.group.position.set(sv.x, 1.46, sv.z);
      rig.group.rotation.y = sv.rotY;
      rig.applyPose('sit_floor', idx * 1.1, true);
      rig.updateShadowHeight(1.46, 1.46);
      this.scene.add(rig.group);
      this.realisticCrowd.push({
        rig,
        group: rig.group,
        basePos: new THREE.Vector3(sv.x, 1.46, sv.z),
        targetPos: new THREE.Vector3(sv.x, 1.46, sv.z),
        walkSpeed: 0,
        animTime: idx * 0.8,
        yaw: sv.rotY,
        name: sv.name,
        role: 'seated',
        idleAction: 'sit_floor',
        pauseTimer: 0,
      });
    });

    // Floor audience belongs only to the Hội An interpretation, never Bình Định.
    if(this.mode==='hoi_an'){
      const clusters=[{x:-2.7,z:1.2,yaw:.08},{x:2.5,z:1.8,yaw:-.12},{x:-.2,z:4.5,yaw:.04}];
      const offsets=[[-.8,-.35,.12],[.65,-.2,-.1],[-.15,.65,.05]];
      const soleGeo=new THREE.CapsuleGeometry(.1,.17,2,6);
      const soleMat=new THREE.MeshStandardMaterial({color:0x694b34,roughness:.95});
      const strapMat=new THREE.MeshStandardMaterial({color:0x343b33,roughness:.9});
      clusters.forEach((c,ci)=>{
        const mat=new THREE.Mesh(new THREE.BoxGeometry(3.5,.03,2.7),reedMatMaterial);
        mat.name='audience-reed-mat';mat.position.set(c.x,.025,c.z);mat.rotation.y=c.yaw;mat.receiveShadow=true;this.scene.add(mat);
        offsets.forEach(([dx,dz,angle],j)=>{
          const i=ci*3+j,rig=new ConceptNpcRig({gender:i%2?'female':'male',hairStyle:i%2?'low_bun':'short_part',shirtHex:[0xb67952,0x739c8a,0xd4b987][i%3],prop:'none'},'seated');
          const x=c.x+dx*Math.cos(c.yaw)+dz*Math.sin(c.yaw),z=c.z-dx*Math.sin(c.yaw)+dz*Math.cos(c.yaw);
          const yaw=Math.PI+Math.atan2(x*.13,5)+angle;
          rig.group.position.set(x,.04,z);rig.group.rotation.y=yaw;rig.applyPose('sit_floor',i,true);this.scene.add(rig.group);
          this.realisticCrowd.push({rig,group:rig.group,basePos:rig.group.position.clone(),targetPos:rig.group.position.clone(),walkSpeed:0,animTime:i,yaw,name:'Người dự hội trên chiếu',role:'seated',idleAction:'sit_floor',pauseTimer:0});
        });
        for(let pair=0;pair<2;pair++){
          const sandals=new THREE.Group();sandals.name='audience-sandals';sandals.position.set(c.x+(pair?1.95:-1.95),.075,c.z+.45-pair*.85);sandals.rotation.y=c.yaw+.3+pair*.7;
          for(const side of [-1,1]){
            const sole=new THREE.Mesh(soleGeo,soleMat);sole.rotation.x=Math.PI/2;sole.scale.z=.18;sole.position.x=side*.14;sandals.add(sole);
            const strap=new THREE.Mesh(new THREE.BoxGeometry(.19,.04,.07),strapMat);strap.position.set(side*.14,.035,.02);strap.rotation.z=side*.1;sandals.add(strap);
          }this.scene.add(sandals);
        }
      });
    }
    this.interactiveSpots.push({
      id: 'bai_choi_stage',
      type: 'bai_choi_entrance',
      position: new THREE.Vector3(0, 0, -2.5),
      name: this.mode === 'hoi_an' ? 'Hội Bài Chòi Hội An' : 'Hội Bài Chòi Bình Định',
      prompt: 'Nhấn [E] tham gia hội Bài Chòi cùng người Hiệu',
      radius: 4.5,
    });
  }

  private buildRealisticBambooHut(): THREE.Group {
    const hutObj = new THREE.Group();

    // 4 Corner Bamboo Stilts (extends up to support roof)
    const stiltGeo = new THREE.CylinderGeometry(0.065, 0.075, 2.7, 7);
    [-1.1, 1.1].forEach((px) => {
      [-1.1, 1.1].forEach((pz) => {
        const stilt = new THREE.Mesh(stiltGeo, this.matBamboo);
        stilt.position.set(px, 1.35, pz);
        stilt.castShadow = true;
        hutObj.add(stilt);
      });
    });

    // Diagonal cross-bracing under floor deck
    const braceGeo = new THREE.CylinderGeometry(0.032, 0.032, 2.4, 5);
    [-1.08, 1.08].forEach((side) => {
      const b1 = new THREE.Mesh(braceGeo, this.matBamboo);
      b1.position.set(side, 0.72, 0);
      b1.rotation.x = Math.PI / 3.4;
      hutObj.add(b1);
    });

    // Slatted Bamboo Floor Platform
    const floor = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 2.55), this.matBamboo);
    floor.userData.solidStructure=true;floor.name='hut-floor';
    floor.position.set(0, 1.38, 0);
    floor.castShadow = true;
    floor.receiveShadow = true;
    hutObj.add(floor);

    // Side & Back Bamboo Railings (open in front for ladder & stage view)
    [-1.18, 1.18].forEach((sx) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.35, 6), this.matBamboo);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(sx, 2.02, 0);
      hutObj.add(rail);
    });
    const backRail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.35, 6), this.matBamboo);
    backRail.rotation.z = Math.PI / 2;
    backRail.position.set(0, 2.02, -1.18);
    hutObj.add(backRail);

    // Bamboo Entry Ladder (Thang tre) at front (+Z)
    [-0.36, 0.36].forEach((lx) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 1.65, 6), this.matBamboo);
      rail.position.set(lx, 0.7, 1.48);
      rail.rotation.x = -0.34;
      hutObj.add(rail);
    });
    for (let r = 0; r < 4; r++) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6), this.matBamboo);
      rung.userData.solidStructure=true;rung.name='hut-ladder-rung';
      rung.rotation.z = Math.PI / 2;
      rung.position.set(0, 0.25 + r * 0.33, 1.64 - r * 0.11);
      hutObj.add(rung);
    }

    // Overhanging Palm-Thatch Roof (4-sided pitched thatch + ridge cap)
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.15, 1.45, 4), this.matThatch);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, 3.32, 0);
    roof.castShadow = true;
    roof.name='hut-roof';hutObj.add(roof);

    // Red Chòi Pennant Hanging Sign at Front Eave
    const pennant = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.52, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.75 })
    );
    pennant.position.set(0.85, 2.45, 1.25);
    hutObj.add(pennant);

    // Warm Hanging Lantern Inside Chòi
    this.addSilkLantern(hutObj, -1.08, 2.85, -.85, 0xff9900, 0.14);

    return hutObj;
  }

  // 7. Realistic Multi-Part Trees & Bougainvillea (ZERO Sphere Blobs)
  private buildPottedTropicalPlant(seed: number): THREE.Group {
    const g = new THREE.Group();
    const potPts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.22, 0),
      new THREE.Vector2(0.28, 0.28),
      new THREE.Vector2(0.24, 0.45),
      new THREE.Vector2(0.29, 0.50),
      new THREE.Vector2(0.22, 0.50),
    ];
    const pot = new THREE.Mesh(
      new THREE.LatheGeometry(potPts, 12),
      new THREE.MeshStandardMaterial({ color: 0x8f4428, roughness: 0.78 })
    );
    pot.castShadow = true;
    g.add(pot);

    const leafMat = new THREE.MeshStandardMaterial({
      color: seed % 2 === 0 ? 0x2d6a32 : 0x3b7a3c,
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    const bladeGeo = new THREE.PlaneGeometry(0.16, 0.68, 1, 4);
    bladeGeo.translate(0, 0.34, 0);
    for (let i = 0; i < 6; i++) {
      const blade = new THREE.Mesh(bladeGeo, leafMat);
      blade.position.y = 0.46;
      blade.rotation.y = (i / 6) * Math.PI * 2 + seed;
      blade.rotation.x = 0.45 + (i % 2) * 0.22;
      g.add(blade);
    }
    return g;
  }

  private buildBanyanShadeTree(scale = 1.0): THREE.Group {
    const tree = new THREE.Group();
    tree.scale.setScalar(scale);
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x4d3c2b, roughness: 0.94 });
    const leafDark = new THREE.MeshStandardMaterial({ color: 0x25592a, roughness: 0.82 });
    const leafMid = new THREE.MeshStandardMaterial({ color: 0x347536, roughness: 0.78 });

    // Flared root trunk + 3 organic forked limbs
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.44, 2.8, 10), barkMat);
    trunk.position.y = 1.4;
    trunk.castShadow = true;
    tree.add(trunk);

    const branchAngles = [0, 2.1, 4.2];
    branchAngles.forEach((ang, idx) => {
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 2.2, 8), barkMat);
      branch.position.set(Math.cos(ang) * 0.65, 3.1, Math.sin(ang) * 0.65);
      branch.rotation.z = -Math.cos(ang) * 0.55;
      branch.rotation.x = Math.sin(ang) * 0.55;
      branch.castShadow = true;
      tree.add(branch);

      // Multi-layered foliage sub-clusters (organic overlapping shapes, never one giant sphere)
      for (let j = 0; j < 3; j++) {
        const subFoliage = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.95 + j * 0.15, 1),
          (idx + j) % 2 === 0 ? leafDark : leafMid
        );
        subFoliage.scale.set(1.25, 0.72, 1.15);
        subFoliage.position.set(
          Math.cos(ang + j * 0.5) * (1.1 + j * 0.45),
          4.1 + j * 0.45,
          Math.sin(ang + j * 0.5) * (1.1 + j * 0.45)
        );
        subFoliage.castShadow = true;
        tree.add(subFoliage);
      }
    });

    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 1), leafMid);
    crown.scale.set(1.35, 0.78, 1.25);
    crown.position.set(0, 4.9, 0);
    crown.castShadow = true;
    tree.add(crown);

    return tree;
  }

  private buildCoconutPalmTree(bendDir = 1): THREE.Group {
    const palm = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(bendDir * 0.45, 2.4, 0.2),
      new THREE.Vector3(bendDir * 0.9, 5.1, 0.45),
    ]);
    const trunk = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, 0.16, 8, false),
      new THREE.MeshStandardMaterial({ color: 0x6b563c, roughness: 0.92 })
    );
    trunk.castShadow = true;
    palm.add(trunk);

    const frondMat = new THREE.MeshStandardMaterial({
      color: 0x2e7033,
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    const frondGeo = new THREE.PlaneGeometry(0.45, 2.4, 2, 6);
    frondGeo.translate(0, 1.2, 0);
    const posAttr = frondGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const y = posAttr.getY(i);
      posAttr.setZ(i, -(y * y) * 0.16);
    }
    frondGeo.computeVertexNormals();

    for (let f = 0; f < 7; f++) {
      const frond = new THREE.Mesh(frondGeo, frondMat);
      frond.position.set(bendDir * 0.9, 5.1, 0.45);
      frond.rotation.y = (f / 7) * Math.PI * 2;
      frond.rotation.x = 0.72;
      frond.castShadow = true;
      palm.add(frond);
    }
    return palm;
  }

  private buildBougainvilleaTrellis(colorHex: number): THREE.Group {
    const g = new THREE.Group();
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x4b3826, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d6a2e, roughness: 0.8 });
    const bloomMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.68 });

    // Climbing woody vine branches
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 4.4, 6), stemMat);
    stem.position.set(0, 2.2, 0);
    g.add(stem);

    // Clustered foliage & colorful blossoms (distinct layered tufts, not single blob)
    for (let i = 0; i < 9; i++) {
      const ox = Math.sin(i * 1.9) * 0.85;
      const oy = 2.8 + (i % 4) * 0.65;
      const oz = Math.cos(i * 1.4) * 0.45;
      const leafTuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), leafMat);
      leafTuft.position.set(ox, oy, oz);
      g.add(leafTuft);

      const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), bloomMat);
      bloom.position.set(ox + 0.14, oy + 0.12, oz + 0.16);
      bloom.castShadow = true;
      g.add(bloom);
    }
    return g;
  }

  private createTreesAndBougainvillea() {
    // Street Banyan/Bàng trees framing Chùa Cầu, sidewalks & opposite bank
    const treePlacements = [
      { x: -24, z: -5.7, s: .85 },
      { x: -13, z: 12.6, s: 0.92 },
      { x: 16, z: 12.6, s: 0.98 },
      { x: 29, z: -5.7, s: .88 },
      { x: -34, z: 12.6, s: 0.95 },
      { x: 29, z: 14.7, s: .8 },
    ];
    treePlacements.forEach((tp) => {
      const t = this.buildBanyanShadeTree(tp.s);
      t.position.set(tp.x, 0, tp.z);
      this.scene.add(t);
    });

    // Coconut Palms along Sông Hoài & opposite An Hội bank
    [-38, -22, -10, 14, 28, 44].forEach((px, idx) => {
      const palm = this.buildCoconutPalmTree(idx % 2 === 0 ? 1 : -1);
      palm.position.set(px, 0.2, 66);
      this.scene.add(palm);
    });

    // Cascading Hoa Giấy (Bougainvillea) trellises on shophouse fronts
    [
      { x: -29, z: -8.6, c: 0xc2185b },
      { x: -17, z: -8.6, c: 0xe11d48 },
      { x: 10, z: -8.6, c: 0xdb2777 },
      { x: 25, z: -8.6, c: 0xf43f5e },
    ].forEach((bg) => {
      const trellis = this.buildBougainvilleaTrellis(bg.c);
      trellis.position.set(bg.x, 0.1, bg.z);
      this.scene.add(trellis);
    });
  }

  // 8. Diverse Articulated NPC Crowd (NO HATS, ALL UNIQUE HAIRSTYLES & OUTFITS)
  private createDiverseCrowdSystem() {
    const crowdConfigs: Array<{
      x: number;
      z: number;
      name: string;
      skin: number;
      shirt: number;
      pants: number;
      hair: number;
      hairStyle: HairStyle;
      outfitStyle: OutfitStyle;
      scarf?: number;
      prop?: PropType;
      scale: number;
      shoulder: number;
      role: 'walker' | 'static_vendor';
    }> = [
      {
        x: -16,
        z: 2.5,
        name: 'Du khách tham quan',
        skin: 0xdca07a,
        shirt: 0x36558f,
        pants: 0x2b2d42,
        hair: 0x1a1412,
        hairStyle: 'quiff',
        outfitStyle: 'polo_casual',
        scarf: 0xff7e00,
        prop: 'shoulder_bag',
        scale: 1.0,
        shoulder: 1.03,
        role: 'walker',
      },
      {
        x: -12,
        z: 3.4,
        name: 'Bạn trẻ tản bộ',
        skin: 0xe4a985,
        shirt: 0xc94a29,
        pants: 0x2f3542,
        hair: 0x2a1d17,
        hairStyle: 'long_wavy',
        outfitStyle: 'ao_dai',
        prop: 'hand_fan',
        scale: 0.94,
        shoulder: 0.91,
        role: 'walker',
      },
      {
        x: 16,
        z: 7,
        name: 'Nhiếp ảnh gia phố cổ',
        skin: 0xd89e78,
        shirt: 0xe8d5b5,
        pants: 0x3d5a80,
        hair: 0x161210,
        hairStyle: 'slick_back',
        outfitStyle: 'vest_artisan',
        prop: 'camera',
        scale: 1.03,
        shoulder: 1.05,
        role: 'walker',
      },
      {
        x: 19,
        z: 1.2,
        name: 'Bác Tư Phố Cổ',
        skin: 0xe0a37e,
        shirt: 0x2a9d8f,
        pants: 0x1f2421,
        hair: 0x8f96a3,
        hairStyle: 'elder_neat',
        outfitStyle: 'ao_ba_ba',
        scale: 0.97,
        shoulder: 1.0,
        role: 'walker',
      },
      {
        x: 24,
        z: 3.8,
        name: 'Khách du lịch',
        skin: 0xdc9b75,
        shirt: 0xe76f51,
        pants: 0xdfd3b4,
        hair: 0x3b2618,
        hairStyle: 'bob_cut',
        outfitStyle: 'summer_tunic',
        prop: 'shoulder_bag',
        scale: 0.96,
        shoulder: 0.93,
        role: 'walker',
      },
      {
        x: -28,
        z: 2.2,
        name: 'Du khách Chùa Cầu',
        skin: 0xe2a882,
        shirt: 0x4b6584,
        pants: 0x1c1e24,
        hair: 0x181310,
        hairStyle: 'short_part',
        outfitStyle: 'linen_shirt',
        prop: 'camera',
        scale: 1.01,
        shoulder: 1.02,
        role: 'walker',
      },
      {
        x: -22,
        z: 13.5,
        name: 'Cô Liên Bến Sông',
        skin: 0xdf9f76,
        shirt: 0x7a4988,
        pants: 0x1f242d,
        hair: 0x1f1916,
        hairStyle: 'low_bun',
        outfitStyle: 'ao_ba_ba',
        scarf: 0xf2de00,
        scale: 0.95,
        shoulder: 0.93,
        role: 'walker',
      },
      {
        x: 26,
        z: 13.4,
        name: 'Khách ngắm sông Hoài',
        skin: 0xe1a680,
        shirt: 0x1b6ca8,
        pants: 0x252b33,
        hair: 0x1a1412,
        hairStyle: 'high_ponytail',
        outfitStyle: 'summer_tunic',
        scale: 0.98,
        shoulder: 0.95,
        role: 'walker',
      },
      {
        x: -16.8,
        z: -7.4,
        name: 'Cô Chủ Quán Nước Mót',
        skin: 0xe2a780,
        shirt: 0x166534,
        pants: 0x1e293b,
        hair: 0x161210,
        hairStyle: 'low_bun',
        outfitStyle: 'ao_ba_ba',
        scarf: 0xfef08a,
        scale: 0.95,
        shoulder: 0.93,
        role: 'static_vendor',
      },
    ];

    crowdConfigs.forEach((cfg, idx) => {
      const rig = new ConceptNpcRig({
        skinHex: cfg.skin,
        shirtHex: cfg.shirt,
        pantsHex: cfg.pants,
        hairHex: cfg.hair,
        hairStyle: cfg.hairStyle,
        outfitStyle: cfg.outfitStyle,
        accentScarfHex: cfg.scarf,
        prop: cfg.prop ?? 'none',
        hasLinenShirtTexture: cfg.outfitStyle === 'linen_shirt',
        heightScale: cfg.scale,
        shoulderScale: cfg.shoulder,
        seed: idx + 20,
      },cfg.prop==='camera'?'tourist':cfg.hairStyle==='elder_neat'?'elder':idx===2?'child':idx===3?'helper':cfg.role==='static_vendor'?'vendor':'spectator');
      rig.group.position.set(cfg.x, 0, cfg.z);
      const startYaw = cfg.role === 'static_vendor' ? 0 : idx % 2 === 0 ? Math.PI / 2 : -Math.PI / 2;
      rig.group.rotation.y = startYaw;
      rig.applyPose('idle', idx * 0.7, true);
      rig.updateShadowHeight(0, 0);
      this.scene.add(rig.group);

      this.realisticCrowd.push({
        rig,
        group: rig.group,
        basePos: new THREE.Vector3(cfg.x, 0, cfg.z),
        targetPos: new THREE.Vector3(cfg.x + (idx % 2 === 0 ? 5.5 : -5.5), 0, cfg.z),
        walkSpeed: cfg.role === 'static_vendor' ? 0 : 0.85 + (idx % 3) * 0.22,
        animTime: idx * 1.3,
        yaw: startYaw,
        name: cfg.name,
        role: cfg.role,
        idleAction: idx % 3 === 0 ? 'wave' : 'idle',
        pauseTimer: (idx % 3) * 0.8,
      });

      this.interactiveSpots.push({
        id: `npc_${idx}`,
        type: 'npc',
        position: rig.group.position,
        name: cfg.name,
        prompt: `Nhấn [E] trò chuyện với ${cfg.name}`,
        radius: 2.5,
      });
    });
  }

  // 9. Street Props: Nước Mót Herbal Tea Cart, Cyclo, UNESCO Stele & Benches
  private createStreetPropsAndTeaStall() {
    // Quán Nước Mót Herbal Tea Stall near shophouse #3
    const teaStall = new THREE.Group();
    teaStall.position.set(-16.8, 0, -6.2);
    const cartBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.95, 1.0), this.matWarmWood);
    cartBody.position.y = 0.48;
    cartBody.castShadow = true;
    teaStall.add(cartBody);

    const jarMat = new THREE.MeshStandardMaterial({ color: 0x0d7e5e, roughness: 0.35 });
    [-0.55, 0, 0.55].forEach((jx) => {
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.34, 10), jarMat);
      jar.position.set(jx, 1.12, 0);
      teaStall.add(jar);
    });
    this.scene.add(teaStall);

    this.interactiveSpots.push({
      id: 'nuoc_mot_stall',
      type: 'tea_stall',
      position: new THREE.Vector3(-16.8, 0, -4.8),
      name: 'Quán Nước Mót Thảo Mộc Hội An',
      prompt: 'Nhấn [E] thưởng thức ly nước Mót sả chanh hoa sen',
      radius: 2.6,
    });

    // Multi-part Hoi An Cyclo (Xích lô)
    const cyclo = new THREE.Group();
    cyclo.position.set(-21, 0, 8.5);
    cyclo.rotation.y = -Math.PI / 6;
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.35 });
    const wheelGeo = new THREE.TorusGeometry(0.4, 0.035, 8, 18);
    [-0.56, 0.56].forEach((wx) => {
      const w = new THREE.Mesh(wheelGeo, metalMat);
      w.position.set(wx, 0.4, 0.55);
      w.rotation.y = Math.PI / 2;
      cyclo.add(w);
    });
    const rearWheel = new THREE.Mesh(wheelGeo, metalMat);
    rearWheel.position.set(0, 0.4, -0.8);
    rearWheel.rotation.y = Math.PI / 2;
    cyclo.add(rearWheel);

    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.46, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x0d7e5e, roughness: 0.6 })
    );
    seat.position.set(0, 0.62, 0.45);
    cyclo.add(seat);
    this.scene.add(cyclo);

    // UNESCO 2017 Commemorative Stele
    const steleGroup = new THREE.Group();
    steleGroup.position.set(13.5, 0, -3.5);
    const steleBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.35, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x6b655c, roughness: 0.9 })
    );
    steleBase.position.y = 0.175;
    steleGroup.add(steleBase);
    const steleSlab = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 1.75, 0.32),
      new THREE.MeshStandardMaterial({ color: 0x857d72, roughness: 0.85 })
    );
    steleSlab.position.y = 1.22;
    steleSlab.castShadow = true;
    steleGroup.add(steleSlab);
    const inscription = new THREE.MeshBasicMaterial({map:signTexture('NGHỆ THUẬT BÀI CHÒI','Trung Bộ Việt Nam · UNESCO 2017','#34403c',2048)});
    for(const side of [-1,1]){
      const panel=new THREE.Mesh(new THREE.PlaneGeometry(1.18,.58),inscription);
      panel.position.set(0,1.4,side*.165);
      panel.rotation.y=side<0?Math.PI:0;
      steleGroup.add(panel);
    }
    this.scene.add(steleGroup);

    this.interactiveSpots.push({
      id: 'unesco_stele',
      type: 'info_board',
      position: new THREE.Vector3(13.5, 0, -2.5),
      name: 'Bia Kỷ Niệm Di Sản UNESCO (2017)',
      prompt: 'Nhấn [E] đọc thông tin di sản Bài Chòi Trung Bộ',
      radius: 3.0,
    });
  }

  public setBannerCards(urls:string[]){
    if(this.scene.getObjectByName('banner-card-gallery'))return;
    const group=new THREE.Group();group.name='banner-card-gallery';this.scene.add(group);
    const chosen=[...new Set(urls)].slice(0,9);
    chosen.forEach((url,index)=>{
      const x=(index-(chosen.length-1)/2)*.48;
      const cord=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.24,4),this.matDarkWood);
      cord.position.set(x,1.88,-8.30);group.add(cord);
      new THREE.TextureLoader().load(url,texture=>{
        if(!group.parent){texture.dispose();return;}
        texture.colorSpace=THREE.SRGBColorSpace;
        const aspect=texture.image.width/texture.image.height;
        const height=Math.min(.64,.36/aspect);
        const card=new THREE.Mesh(new THREE.PlaneGeometry(height*aspect,height),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));
        card.position.set(x,1.45,-8.29);group.add(card);
      });
    });
  }

  public updateWorld(delta: number, playerPos: THREE.Vector3) {
    this.waterTime += delta;
    this.updateNeighbourhood?.(this.waterTime,playerPos);
    this.waterUniforms.uTime.value = this.waterTime;

    for (let i = 0; i < this.mooredBoats.length; i++) {
      const b = this.mooredBoats[i];
      b.group.position.y = b.baseY + Math.sin(this.waterTime * 1.4 + b.phase) * 0.035;
      b.group.rotation.z = Math.sin(this.waterTime * 1.1 + b.phase) * 0.025;
    }

    for (let i = 0; i < this.floatingLanterns.length; i++) {
      const fl = this.floatingLanterns[i];
      fl.group.position.x += fl.driftSpeed * delta;
      if (fl.group.position.x > fl.maxX) {
        fl.group.position.x = fl.minX;
      }
      fl.group.position.y = fl.baseY + Math.sin(this.waterTime * 2.1 + fl.phase) * 0.02;
    }

    this.crowdFrame++;
    for (let i = 0; i < this.realisticCrowd.length; i++) {
      const npc = this.realisticCrowd[i];
      // Distant stationary spectators need less frequent pose updates.
      if(npc.role!=='performer' && npc.role!=='walker' && npc.group.position.distanceToSquared(playerPos)>625 && (this.crowdFrame+i)%3!==0)continue;
      if(npc.role==='musician'){
        npc.animTime+=delta;
        npc.rig.applyPose('idle',npc.animTime,true);
        const playing=['opening','round_drawn'].includes(this.festivalState);
        const rhythm=npc.animTime*7.5;
        const beat=playing?Math.max(0,Math.sin(rhythm)):0;
        npc.rig.spine.rotation.z=Math.sin(npc.animTime*1.7)*.025;
        npc.rig.headGroup.rotation.x=playing?Math.sin(rhythm)*.035:0;
        npc.rig.leftUpperArm.rotation.x=-.7-beat*.5;
        npc.rig.rightUpperArm.rotation.x=-.7-Math.max(0,Math.sin(rhythm+Math.PI))*.5*Number(playing);
        npc.rig.leftForearm.rotation.x=-.65+beat*.25;npc.rig.rightForearm.rotation.x=-.65+(playing?Math.max(0,Math.sin(rhythm+Math.PI))*.25:0);
        continue;
      }
      if (npc.role === 'static_vendor'&&npc.pauseTimer>0){npc.pauseTimer-=delta;if(npc.pauseTimer<=0)npc.idleAction='idle';}
      if (npc.role === 'seated' || npc.role === 'performer' || npc.role === 'static_vendor') {
        npc.animTime += delta * 1.8;
        const celebration = ['player_won', 'npc_won'].includes(this.festivalState);
        const action = celebration ? 'celebrate' : npc.role === 'performer' ? (['round_drawn','opening'].includes(this.festivalState) ? 'perform' : 'idle') : npc.idleAction;
        npc.rig.applyPose(action, npc.animTime, true);
        continue;
      }

      const distToPlayer = npc.group.position.distanceTo(playerPos);
      if (distToPlayer < 2.2) {
        const faceYaw = Math.atan2(
          playerPos.x - npc.group.position.x,
          playerPos.z - npc.group.position.z
        );
        let diff = faceYaw - npc.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        npc.yaw += diff * Math.min(1, delta * 8);
        npc.group.rotation.y = npc.yaw;
        npc.animTime += delta * 2.2;
        npc.rig.applyPose(npc.idleAction, npc.animTime, true);
        npc.rig.updateShadowHeight(npc.group.position.y, 0);
        continue;
      }

      if (npc.pauseTimer > 0) {
        npc.pauseTimer -= delta;
        npc.animTime += delta * 1.8;
        npc.rig.applyPose('idle', npc.animTime, true);
        npc.rig.updateShadowHeight(npc.group.position.y, 0);
        continue;
      }

      _npcDir.subVectors(npc.targetPos, npc.group.position);
      _npcDir.y = 0;
      const dist = _npcDir.length();

      if (dist < 0.4) {
        npc.pauseTimer = 1.4 + (i % 3) * 0.7;
        const offset = (i % 2 === 0 ? 1 : -1) * (4 + (i % 4));
        const nextX =
          npc.targetPos.x > npc.basePos.x
            ? npc.basePos.x - Math.abs(offset)
            : npc.basePos.x + Math.abs(offset);
        npc.targetPos.set(nextX, 0, npc.basePos.z + ((i % 3) - 1) * 1.2);
      } else {
        _npcDir.multiplyScalar(1 / dist);
        const nextX = npc.group.position.x + _npcDir.x * npc.walkSpeed * delta;
        const nextZ = npc.group.position.z + _npcDir.z * npc.walkSpeed * delta;
        const candidate=new THREE.Vector3(nextX,0,nextZ);
        if(this.isColliding(candidate,undefined,npc.group)){npc.pauseTimer=1;npc.targetPos.copy(npc.basePos);npc.rig.applyPose('idle',npc.animTime,true);continue;}
        npc.group.position.copy(candidate);

        const targetYaw = Math.atan2(_npcDir.x, _npcDir.z);
        let diff = targetYaw - npc.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        npc.yaw += diff * Math.min(1, delta * 8);
        npc.group.rotation.y = npc.yaw;

        npc.animTime += delta * npc.walkSpeed * 2.6;
        npc.rig.applyPose('walk', npc.animTime, true);
        npc.rig.updateShadowHeight(0, 0);
      }
    }
    this.stageCards?.update(delta);
    this.festivalPresentation?.update(delta);
    for(const spot of this.interactiveSpots)if(spot.type==='vehicle'){const vehicle=this.scene.getObjectByProperty('uuid',String(spot.data?.vehicleId));if(vehicle)spot.position.copy(vehicle.position);}
  }

  private createVisitorAreas(){
    const wood=new THREE.MeshStandardMaterial({color:0x765b3d,roughness:.85}),green=new THREE.MeshStandardMaterial({color:0x315e4b,roughness:.9});
    const boothConfig=getPhotobooth(this.mode);
    const booth=new THREE.Group();booth.name=this.mode==='hoi_an'?'hoi-an-photobooth':'binh-dinh-photobooth';booth.position.copy(boothConfig.position);
    for(const x of [-1.5,1.5]){const post=new THREE.Mesh(new THREE.BoxGeometry(.12,2.7,.12),wood);post.position.set(x,1.35,-1.2);booth.add(post);}
    const back=new THREE.Mesh(new THREE.BoxGeometry(3,2.3,.1),green);back.position.set(0,1.2,-1.25);booth.add(back);
    const label=new THREE.Mesh(new THREE.PlaneGeometry(2.8,.7),new THREE.MeshBasicMaterial({map:signTexture('GÓC ẢNH KỶ NIỆM','NHẤN P ĐỂ CHỤP · HOẶC CHẠM NÚT CHỤP ẢNH','#315e4b')}));label.position.set(0,2.6,-1.15);booth.add(label);
    const mark=new THREE.Mesh(new THREE.RingGeometry(.35,.4,24),wood);mark.rotation.x=-Math.PI/2;mark.position.y=.02;booth.add(mark);this.scene.add(booth);
    this.interactiveSpots.push({id:'photobooth',type:'landmark',name:'Photobooth',position:boothConfig.position.clone(),radius:2,prompt:'[P] Chụp ảnh · Vẫy chào kỷ niệm'});
    if(this.mode!=='hoi_an')return;
    // Continuous slight descent from promenade top .16 to pier top .14.
    const length=1,drop=.02,thickness=.08,angle=Math.atan(drop/length);
    const ramp=new THREE.Mesh(new THREE.BoxGeometry(2,thickness,Math.hypot(length,drop)),wood);
    ramp.name='lantern-pier-access-ramp';ramp.userData.walkSurface=true;ramp.rotation.x=angle;
    ramp.position.set(0,.15-thickness/2*Math.cos(angle),16.9-thickness/2*Math.sin(angle));this.scene.add(ramp);
    const markerPost=new THREE.Mesh(new THREE.BoxGeometry(.08,1.1,.08),wood);markerPost.position.set(1.8,.55,15.2);this.scene.add(markerPost);
    const markerBoard=new THREE.Mesh(new THREE.BoxGeometry(1.5,.5,.04),green);markerBoard.position.set(1.8,1.1,15.17);this.scene.add(markerBoard);
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.5),new THREE.MeshBasicMaterial({map:signTexture('BẾN THẢ HOA ĐĂNG','Theo lối gỗ phía trước','#315e4b'),side:THREE.DoubleSide}));sign.position.set(1.8,1.1,15.2);this.scene.add(sign);
  }

  private solidObbs:Array<{bounds:THREE.Box3;obb:OBB}>=[];
  private installSolidColliders(){
    this.scene.updateMatrixWorld(true);
    const actors=new Set<THREE.Object3D>(this.realisticCrowd.map(n=>n.group));
    this.scene.traverse(o=>{
      if(o.userData.walkSurface||!(o instanceof THREE.Mesh)||!['BoxGeometry','CylinderGeometry','ConeGeometry','TorusGeometry','CapsuleGeometry','LatheGeometry'].includes(o.geometry.type))return;
      for(let p:THREE.Object3D|null=o;p;p=p.parent)if(actors.has(p)||p.userData.kind||p.name==='osm-reference-neighbourhood')return;
      const box=new THREE.Box3().setFromObject(o),size=box.getSize(new THREE.Vector3());
      // Legs, poles, walls, trunks and props; horizontal ground/roof surfaces are not full-volume walls.
      if((size.y<.25&&!o.userData.solidStructure)||box.min.y>2.4||box.max.y<.15||size.x>20||size.z>20)return;
      o.geometry.computeBoundingBox();this.solidObbs.push({bounds:box,obb:new OBB().fromBox3(o.geometry.boundingBox!).applyMatrix4(o.matrixWorld)});
    });
  }

  public isColliding(pos: THREE.Vector3,ignoreBox?:THREE.Box3,ignoreActor?:THREE.Object3D): boolean {
    if (this.mode === 'binh_dinh' && (Math.abs(pos.x) > 76 || pos.z < -50 || pos.z > 45)) return true;
    if(this.mode==='hoi_an'&&pos.x>-47&&pos.x<-37&&pos.z>-31&&(pos.z<.4||pos.z>3.6)&&!(pos.z>-28.6&&pos.z<-25.4))return true;
    // Allow walking onto wooden boat pier up to z = 21.3 when |x| <= 2.4
    const onPier = Math.abs(pos.x) <= 2.35 && pos.z >= 15.8 && pos.z <= 21.1;
    if (this.mode === 'hoi_an' && !onPier && (pos.x < -76 || pos.x > 76 || pos.z < -50 || pos.z > 16.1)) {
      return true;
    }

    for(const npc of this.realisticCrowd){
      if(npc.group===ignoreActor||!npc.group.visible)continue;
      const p=npc.group.position;if(Math.abs(pos.y-p.y)<1.5&&Math.hypot(pos.x-p.x,pos.z-p.z)<.62)return true;
    }
    _playerMin.set(pos.x - 0.35, pos.y + 0.1, pos.z - 0.35);
    _playerMax.set(pos.x + 0.35, pos.y + 1.8, pos.z + 0.35);
    _testBox.set(_playerMin, _playerMax);

    if(this.solidObbs.some(({bounds,obb})=>bounds.intersectsBox(_testBox)&&obb.intersectsBox3(_testBox)))return true;
    for (let i = 0; i < this.collisionBoxes.length; i++) {
      if (this.collisionBoxes[i]!==ignoreBox && this.collisionBoxes[i].intersectsBox(_testBox)) {
        return true;
      }
    }
    return false;
  }

  public getGroundHeight(x: number, z: number): number {
    if(this.mode==='hoi_an'&&x>=-49&&x<=-35&&z>=-29&&z<=-25)return .375;
    if(this.mode==='hoi_an'&&x>=-48&&x<=-36&&z>=.3&&z<=3.7)return .825;
    if (Math.abs(x) < 3.5 && z < -3.4 && z > -8.6) {
      return 0.6;
    }
    if(this.mode==='hoi_an'&&Math.abs(x)<=1&&z>=16.4&&z<=17.4)return .16-(z-16.4)*.02;
    if(this.mode==='hoi_an'&&Math.abs(x)<=66&&z>=12.2&&z<16.4)return .16;
    if (this.mode === 'hoi_an' && Math.abs(x) <= 2.5 && z >= 16.2 && z <= 21.5) {
      return 0.14;
    }
    return 0.0;
  }
}
