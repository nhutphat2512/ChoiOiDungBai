import {buildPortraitHead} from './PortraitParts.ts';
import * as THREE from 'three';

export const THIGH_LEN = 0.44;
export const CALF_LEN = 0.42;
export const FOOT_HEIGHT = 0.065;
export const FOOT_SOLE_OFFSET = 0.04;
export const HIP_BASE_Y = THIGH_LEN + CALF_LEN + FOOT_SOLE_OFFSET; // 0.90m

export type HumanoidAction =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sprint'
  | 'jump'
  | 'sit_floor'
  | 'sit'
  | 'wave'
  | 'celebrate'
  | 'photo'
  | 'perform';

export type HairStyle =
  | 'short_part'
  | 'slick_back'
  | 'quiff'
  | 'bob_cut'
  | 'long_wavy'
  | 'low_bun'
  | 'high_ponytail'
  | 'elder_neat';

export type OutfitStyle =
  | 'linen_shirt'
  | 'ao_dai'
  | 'ao_ba_ba'
  | 'polo_casual'
  | 'vest_artisan'
  | 'summer_tunic';

export type PropType = 'none' | 'shoulder_bag' | 'camera' | 'card_tube' | 'hand_fan';

export interface HumanoidLegPose {
  leftThighX: number;
  leftCalfX: number;
  rightThighX: number;
  rightCalfX: number;
}

export interface HumanoidAppearance {
  gender?: 'male' | 'female';
  skinHex?: number;
  shirtHex?: number;
  pantsHex?: number;
  hairHex?: number;
  shoeHex?: number;
  hairStyle?: HairStyle;
  outfitStyle?: OutfitStyle;
  hasLinenShirtTexture?: boolean;
  heightScale?: number;
  shoulderScale?: number;
  accentScarfHex?: number;
  prop?: PropType;
  seed?: number;
}

export function computeLegFootOffsetY(thighRotX: number, calfRotX: number): number {
  return (
    -THIGH_LEN * Math.cos(thighRotX) -
    (CALF_LEN + FOOT_SOLE_OFFSET) * Math.cos(thighRotX + calfRotX)
  );
}

export function computeLowestFootY(pelvisY: number, pose: HumanoidLegPose): number {
  const leftY = pelvisY + computeLegFootOffsetY(pose.leftThighX, pose.leftCalfX);
  const rightY = pelvisY + computeLegFootOffsetY(pose.rightThighX, pose.rightCalfX);
  return Math.min(leftY, rightY);
}

export function solveStandingPelvisY(pose: HumanoidLegPose): number {
  const minOffset = Math.min(
    computeLegFootOffsetY(pose.leftThighX, pose.leftCalfX),
    computeLegFootOffsetY(pose.rightThighX, pose.rightCalfX)
  );
  return -minOffset;
}

export function computeGaitLegPose(action: HumanoidAction, animTime: number): HumanoidLegPose {
  if (action === 'sit') {
    return {
      leftThighX: -Math.PI / 2,
      leftCalfX: Math.PI / 2,
      rightThighX: -Math.PI / 2,
      rightCalfX: Math.PI / 2,
    };
  }

  if (action === 'jump') {
    return {
      leftThighX: -0.35,
      leftCalfX: 0.65,
      rightThighX: 0.15,
      rightCalfX: 0.25,
    };
  }

  if (action === 'walk' || action === 'run' || action === 'sprint') {
    const gaitScale = action === 'sprint' ? 1.28 : action === 'run' ? 1.12 : 0.85;
    const stride = Math.sin(animTime) * 0.56 * gaitScale;
    const leftCalfX = stride > 0 ? 0.08 : Math.min(1.05, Math.max(0.05, -stride * 1.15));
    const rightCalfX = stride < 0 ? 0.08 : Math.min(1.05, Math.max(0.05, stride * 1.15));
    return {
      leftThighX: stride,
      leftCalfX,
      rightThighX: -stride,
      rightCalfX,
    };
  }

  return {
    leftThighX: 0,
    leftCalfX: 0,
    rightThighX: 0,
    rightCalfX: 0,
  };
}

let sharedGeos: {
  torso: THREE.LatheGeometry;
  pelvisMesh: THREE.LatheGeometry;
  neck: THREE.CylinderGeometry;
  cranium: THREE.SphereGeometry;
  jaw: THREE.SphereGeometry;
  nose: THREE.ConeGeometry;
  ear: THREE.SphereGeometry;
  hairCap: THREE.SphereGeometry;
  hairBob: THREE.CylinderGeometry;
  hairLongBack: THREE.BoxGeometry;
  hairBun: THREE.SphereGeometry;
  hairPonytail: THREE.ConeGeometry;
  hairQuiff: THREE.SphereGeometry;
  upperArm: THREE.LatheGeometry;
  forearm: THREE.LatheGeometry;
  wristSphere: THREE.SphereGeometry;
  handPalm: THREE.SphereGeometry;
  handThumb: THREE.CapsuleGeometry;
  thigh: THREE.LatheGeometry;
  calf: THREE.LatheGeometry;
  kneeCap: THREE.SphereGeometry;
  shoeUpper: THREE.SphereGeometry;
  shoeSole: THREE.CylinderGeometry;
  aoDaiFlap: THREE.BoxGeometry;
  belt: THREE.TorusGeometry;
  collar: THREE.TorusGeometry;
  vestFront: THREE.BoxGeometry;
  scarf: THREE.TorusGeometry;
  shadow: THREE.CircleGeometry;
} | null = null;

function createTaperedLimbLathe(
  length: number,
  topR: number,
  midR: number,
  botR: number,
  segments = 14
): THREE.LatheGeometry {
  const pts = [new THREE.Vector2(0,-length-.012),new THREE.Vector2(botR,-length-.008),new THREE.Vector2(botR*1.04,-length+.04),new THREE.Vector2(midR,-length*.5),new THREE.Vector2(topR,-.025),new THREE.Vector2(topR*.94,.012),new THREE.Vector2(0,.018)];
  return new THREE.LatheGeometry(pts,segments);

}

function getSharedGeometries() {
  if (sharedGeos) return sharedGeos;

  // Anatomical sculpted torso: narrow waist, rounded ribcage, sloped shoulders (y: 0 -> 0.46)
  const torsoPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.155, 0.03),
    new THREE.Vector2(0.145, 0.14), // natural waist
    new THREE.Vector2(0.178, 0.28), // ribcage
    new THREE.Vector2(0.192, 0.39), // chest / upper back
    new THREE.Vector2(0.135, 0.445), // shoulder taper
    new THREE.Vector2(0.072, 0.465), // collar base
    new THREE.Vector2(0.001, 0.47),
  ];
  const torso = new THREE.LatheGeometry(torsoPts, 18);
  torso.scale(1.08, 1.0, 0.72);

  // Pelvis / hips transition
  const pelvisPts = [
    new THREE.Vector2(0.001, -0.07),
    new THREE.Vector2(0.155, -0.04),
    new THREE.Vector2(0.165, 0.02),
    new THREE.Vector2(0.152, 0.07),
    new THREE.Vector2(0.001, 0.08),
  ];
  const pelvisMesh = new THREE.LatheGeometry(pelvisPts, 16);
  pelvisMesh.scale(1.08, 1.0, 0.76);

  // Sculpted head cranium + slight oval jaw
  const cranium = new THREE.SphereGeometry(0.118, 20, 18);
  cranium.scale(0.88, 1.05, 0.98);

  const jaw = new THREE.SphereGeometry(0.095, 16, 14);
  jaw.scale(0.84, 0.85, 0.92);

  const nose = new THREE.ConeGeometry(0.018, 0.052, 8);
  nose.rotateX(Math.PI * 0.42);

  const ear = new THREE.SphereGeometry(0.024, 10, 10);
  ear.scale(0.45, 1.0, 0.68);

  // Hair geometries
  const hairCap = new THREE.SphereGeometry(0.123, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.58);
  hairCap.scale(0.90, 1.07, 1.01);

  const hairBob = new THREE.CylinderGeometry(0.118, 0.126, 0.14, 16, 1, true, Math.PI * 0.15, Math.PI * 1.7);
  const hairLongBack = new THREE.BoxGeometry(0.20, 0.28, 0.06);
  const hairBun = new THREE.SphereGeometry(0.056, 12, 12);
  const hairPonytail = new THREE.ConeGeometry(0.045, 0.22, 10);
  const hairQuiff = new THREE.SphereGeometry(0.068, 12, 10);
  hairQuiff.scale(1.15, 0.65, 1.3);

  // Sculpted arms & rounded hands
  const upperArm = createTaperedLimbLathe(0.27, 0.056, 0.052, 0.044, 12);
  const forearm = createTaperedLimbLathe(0.24, 0.043, 0.039, 0.031, 12);
  const wristSphere = new THREE.SphereGeometry(0.034, 10, 10);
  const handPalm = new THREE.SphereGeometry(0.036, 10, 10);
  handPalm.scale(0.65, 1.25, 0.95);
  const handThumb = new THREE.CapsuleGeometry(0.011, 0.028, 4, 6);

  // Sculpted legs & rounded shoes
  const thigh = createTaperedLimbLathe(THIGH_LEN, 0.088, 0.082, 0.064, 14);
  const calf = createTaperedLimbLathe(CALF_LEN, 0.062, 0.064, 0.044, 14);
  const kneeCap = new THREE.SphereGeometry(0.058, 10, 10);

  const shoeUpper = new THREE.SphereGeometry(0.055, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
  shoeUpper.scale(0.95, 0.95, 2.05);
  const shoeSole = new THREE.CylinderGeometry(0.052, 0.055, 0.02, 12);
  shoeSole.scale(0.95, 1.0, 2.05);

  const aoDaiFlap = new THREE.BoxGeometry(0.29, 0.56, 0.018);
  const belt = new THREE.TorusGeometry(0.154, 0.016, 6, 18);
  belt.rotateX(Math.PI / 2);
  belt.scale(1.06, 0.74, 1);

  const collar = new THREE.TorusGeometry(0.072, 0.014, 6, 16);
  collar.rotateX(Math.PI / 2);

  const vestFront = new THREE.BoxGeometry(0.32, 0.36, 0.24);
  const scarf = new THREE.TorusGeometry(0.073, 0.012, 8, 20);
  scarf.rotateX(Math.PI / 2);

  const shadow = new THREE.CircleGeometry(0.38, 16);
  shadow.rotateX(-Math.PI / 2);

  sharedGeos = {
    torso,
    pelvisMesh,
    neck: new THREE.CylinderGeometry(0.056, 0.068, 0.11, 12),
    cranium,
    jaw,
    nose,
    ear,
    hairCap,
    hairBob,
    hairLongBack,
    hairBun,
    hairPonytail,
    hairQuiff,
    upperArm,
    forearm,
    wristSphere,
    handPalm,
    handThumb,
    thigh,
    calf,
    kneeCap,
    shoeUpper,
    shoeSole,
    aoDaiFlap,
    belt,
    collar,
    vestFront,
    scarf,
    shadow,
  };
  return sharedGeos;
}

const faceTextureCache = new Map<string, THREE.CanvasTexture>();
let cachedLinenTex: THREE.CanvasTexture | null = null;
let cachedPatternTex: THREE.CanvasTexture | null = null;
let cachedShadowTex: THREE.CanvasTexture | null = null;

function createFaceTexture(skinHex: number, seed: number): THREE.CanvasTexture {
  const key = `${skinHex}_${seed % 4}`;
  const existing = faceTextureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const r = (skinHex >> 16) & 0xff;
  const g = (skinHex >> 8) & 0xff;
  const b = skinHex & 0xff;
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle realistic facial plane shading (forehead highlight, under-cheek shadow)
  const rad = ctx.createRadialGradient(128, 118, 18, 128, 128, 120);
  rad.addColorStop(0, 'rgba(255,235,215,0.12)');
  rad.addColorStop(1, 'rgba(70,35,20,0.16)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 256, 256);

  // Warm cheek flush
  ctx.fillStyle = 'rgba(185, 92, 72, 0.14)';
  ctx.beginPath();
  ctx.ellipse(84, 146, 18, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(172, 146, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Natural almond eyes (oriented around face sphere front UV)
  const browTilt = (seed % 2 === 0 ? -0.06 : 0.04);
  ctx.strokeStyle = '#1b130e';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(78, 104);
  ctx.quadraticCurveTo(95, 96 + browTilt * 40, 112, 103);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(144, 103);
  ctx.quadraticCurveTo(161, 96 + browTilt * 40, 178, 104);
  ctx.stroke();

  [95, 161].forEach((ex) => {
    // Upper lash line & sclera
    ctx.fillStyle = '#F7F2EB';
    ctx.beginPath();
    ctx.ellipse(ex, 118, 13, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dark brown Vietnamese iris
    ctx.fillStyle = '#2B1B12';
    ctx.beginPath();
    ctx.arc(ex, 118, 5.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0B0705';
    ctx.beginPath();
    ctx.arc(ex, 118, 2.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(ex - 1.6, 116.2, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Subtle upper eyelid crease
    ctx.strokeStyle = 'rgba(80,45,25,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ex, 120, 13, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  });

  // Subtle philtrum & natural lips
  ctx.fillStyle = 'rgba(130, 62, 48, 0.25)';
  ctx.fillRect(125, 158, 6, 8);

  ctx.fillStyle = seed % 3 === 1 ? '#B55750' : '#9E5448';
  ctx.beginPath();
  ctx.moveTo(111, 173);
  ctx.quadraticCurveTo(128, 168, 145, 173);
  ctx.quadraticCurveTo(128, 182, 111, 173);
  ctx.fill();

  // Gentle smile crease
  ctx.strokeStyle = 'rgba(95,45,32,0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(112, 173);
  ctx.quadraticCurveTo(128, 177, 144, 173);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  faceTextureCache.set(key, tex);
  return tex;
}

function getLinenShirtTexture(): THREE.CanvasTexture {
  if (cachedLinenTex) return cachedLinenTex;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#EFE9DD';
  ctx.fillRect(0, 0, 256, 256);

  // Realistic woven linen grain
  ctx.strokeStyle = 'rgba(140, 122, 102, 0.16)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 4) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }

  // Placket & coconut buttons
  ctx.fillStyle = 'rgba(210, 198, 182, 0.55)';
  ctx.fillRect(121, 0, 14, 256);
  for (let by = 32; by < 230; by += 42) {
    ctx.fillStyle = '#4B2F1B';
    ctx.beginPath();
    ctx.arc(128, by, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedLinenTex = tex;
  return tex;
}

function getFabricPatternTexture(): THREE.CanvasTexture {
  if (cachedPatternTex) return cachedPatternTex;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F5F2EB';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle woven silk brocade pattern
  ctx.strokeStyle = 'rgba(180, 165, 130, 0.22)';
  ctx.lineWidth = 1.5;
  for (let y = 16; y < 256; y += 32) {
    for (let x = 16; x < 256; x += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedPatternTex = tex;
  return tex;
}

function getShadowTexture(): THREE.CanvasTexture {
  if (cachedShadowTex) return cachedShadowTex;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  cachedShadowTex = tex;
  return tex;
}

/** Solid support for the existing three original hand-card images (no texture rewriting). */
export function createHandPlaqueBacking():THREE.Mesh {
  const outline=new THREE.Shape();
  outline.moveTo(-.125,.275);outline.lineTo(.125,.275);outline.lineTo(.125,-.035);
  outline.quadraticCurveTo(.045,-.045,.022,-.075);
  outline.lineTo(.022,-.135);outline.quadraticCurveTo(0,-.155,-.022,-.135);
  outline.lineTo(-.022,-.075);outline.quadraticCurveTo(-.045,-.045,-.125,-.035);
  outline.closePath();
  const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(outline,{depth:.008,bevelEnabled:true,bevelSize:.002,bevelThickness:.001,bevelSegments:2,steps:1}),new THREE.MeshStandardMaterial({color:0xd6b67c,roughness:.78}));
  mesh.name='introductory-hand-backing';mesh.castShadow=true;mesh.receiveShadow=true;
  return mesh;
}

export class HumanoidRig {
  private heldPlaque:THREE.Group|null=null;
  private plaqueVersion=0;
  public setParcel(carry:boolean){
    const old=this.group.getObjectByName('delivery-parcel') as THREE.Mesh|undefined;if(old){old.geometry.dispose();(old.material as THREE.Material).dispose();old.removeFromParent();}
    if(carry){const box=new THREE.Mesh(new THREE.BoxGeometry(.22,.16,.18),new THREE.MeshStandardMaterial({color:0xb99260}));box.name='delivery-parcel';box.position.set(0,-.31,.02);this.rightForearm.add(box);}
  }
  public setHeldPlaque(url?:string) {this.setHeldCards(url?[url]:[]);}
  public setHeldCards(urls:string[],faceAudience=false) {
    const version=++this.plaqueVersion;
    if(this.heldPlaque){this.heldPlaque.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material as THREE.MeshBasicMaterial;m.map?.dispose();m.dispose();}});this.heldPlaque.removeFromParent();this.heldPlaque=null;}
    if(!urls.length)return;
    const grip=new THREE.Group();grip.name='held-festival-plaque';grip.position.set(0,-.275,.02);grip.rotation.x=1.6;
    this.leftForearm.add(grip);this.heldPlaque=grip;
    const isComposite = !faceAudience && urls.length === 3;
    if (isComposite) {
      grip.add(createHandPlaqueBacking());
    }
    urls.forEach((url,index) => new THREE.TextureLoader().load(url,texture => {
      if (version !== this.plaqueVersion) { texture.dispose(); return; }
      texture.colorSpace = THREE.SRGBColorSpace;
      let aspect = texture.image.width / texture.image.height;
      const maxHeight = isComposite ? .28 : faceAudience ? .45 : .38;
      const maxWidth = isComposite ? .073 : .28;
      const height = Math.min(maxHeight, maxWidth / aspect);
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(height * aspect, height),
        new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,transparent:true,alphaTest:.1})
      );
      plate.rotation.set(0,faceAudience ? 0 : Math.PI,isComposite ? 0 : (index-(urls.length-1)/2)*.12);
      // The printed side faces the seated player. Its normal points along -Z.
      plate.position.set((index-(urls.length-1)/2)*(isComposite ? .078 : .10),.12,isComposite ? -.004 : .015+index*.005);
      grip.add(plate);
    }));
  }
  public group: THREE.Group;
  public bodyRoot: THREE.Group;
  public pelvis: THREE.Group;
  public spine: THREE.Group;
  public chest: THREE.Mesh;
  public neckMesh: THREE.Mesh;
  public headGroup: THREE.Group;
  public contactShadow: THREE.Mesh;
  private shadowMat: THREE.MeshBasicMaterial;
  private aoDaiFront: THREE.Mesh | null = null;
  private aoDaiBack: THREE.Mesh | null = null;

  public leftUpperArm: THREE.Group;
  public leftForearm: THREE.Group;
  public rightUpperArm: THREE.Group;
  public rightForearm: THREE.Group;
  public leftThigh: THREE.Group;
  public leftCalf: THREE.Group;
  public rightThigh: THREE.Group;
  public rightCalf: THREE.Group;

  constructor(appearance: HumanoidAppearance = {}) {
    const geos = getSharedGeometries();
    const seed = appearance.seed ?? 1;
    const skinHex = appearance.skinHex ?? 0xd89e76;
    const shirtHex = appearance.shirtHex ?? 0xede5d6;
    const pantsHex = appearance.pantsHex ?? 0x262a30;
    const hairHex = appearance.hairHex ?? 0x161210;
    const shoeHex = appearance.shoeHex ?? 0x3b2617;
    const heightScale = appearance.heightScale ?? 1.0;
    const shoulderScale = appearance.shoulderScale ?? 1.0;
    const hairStyle: HairStyle = appearance.hairStyle ?? 'short_part';
    const outfitStyle: OutfitStyle = appearance.outfitStyle ?? 'linen_shirt';

    this.group = new THREE.Group();
    this.bodyRoot = new THREE.Group();
    this.bodyRoot.scale.set(heightScale * shoulderScale, heightScale, heightScale * (0.94 + shoulderScale * 0.06));
    this.group.add(this.bodyRoot);

    const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.78, metalness: 0.0 });
    const faceMat = new THREE.MeshStandardMaterial({
      map: createFaceTexture(skinHex, seed),
      color: 0xffffff,
      roughness: 0.75,
      metalness: 0.0,
    });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.72, metalness: 0.08 });
    const shirtTex = appearance.hasLinenShirtTexture
      ? getLinenShirtTexture()
      : outfitStyle === 'ao_dai' || outfitStyle === 'ao_ba_ba'
      ? getFabricPatternTexture()
      : undefined;
    const shirtMat = new THREE.MeshStandardMaterial({
      ...(shirtTex ? {map:shirtTex}:{}),
      color: shirtHex,
      roughness: outfitStyle === 'ao_dai' ? 0.58 : 0.86,
      metalness: 0.02,
    });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.88, metalness: 0.02 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: shoeHex, roughness: 0.52, metalness: 0.08 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.9, metalness: 0.0 });

    // Contact shadow grounded cleanly at y=0
    this.shadowMat = new THREE.MeshBasicMaterial({
      map: getShadowTexture(),
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    });
    this.contactShadow = new THREE.Mesh(geos.shadow, this.shadowMat);
    this.contactShadow.position.set(0, 0.015, 0);
    this.group.add(this.contactShadow);

    // Pelvis
    this.pelvis = new THREE.Group();
    this.pelvis.position.set(0, HIP_BASE_Y, 0);
    this.bodyRoot.add(this.pelvis);

    const pelvisMesh = new THREE.Mesh(geos.pelvisMesh, outfitStyle === 'ao_dai' ? shirtMat : pantsMat);
    pelvisMesh.castShadow = true;
    this.pelvis.add(pelvisMesh);

    // Spine & Sculpted Torso
    this.spine = new THREE.Group();
    this.pelvis.add(this.spine);

    this.chest = new THREE.Mesh(geos.torso, shirtMat);
    this.chest.position.set(0, 0.0, 0);
    this.chest.castShadow = true;
    this.chest.receiveShadow = true;
    this.spine.add(this.chest);

    // Outfit variations
    if (outfitStyle === 'polo_casual' || outfitStyle === 'ao_dai') {
      const collarMat = new THREE.MeshStandardMaterial({
        color: outfitStyle === 'ao_dai' ? shirtHex : 0xffffff,
        roughness: 0.72,
      });
      const collar = new THREE.Mesh(geos.collar, collarMat);
      collar.position.set(0, 0.455, 0.01);
      this.spine.add(collar);
    }

    if (outfitStyle === 'vest_artisan') {
      const vestMat = new THREE.MeshStandardMaterial({ color: 0x2d241d, roughness: 0.85 });
      const vest = new THREE.Mesh(geos.vestFront, vestMat);
      vest.position.set(0, 0.24, 0.015);
      vest.scale.set(1.06, 1.0, 0.96);
      this.spine.add(vest);
    }

    if (outfitStyle === 'ao_dai') {
      const flapFront = new THREE.Mesh(geos.aoDaiFlap, shirtMat);
      flapFront.position.set(0, -0.22, 0.135);
      flapFront.castShadow = true;
      this.pelvis.add(flapFront);
      this.aoDaiFront = flapFront;

      const flapBack = new THREE.Mesh(geos.aoDaiFlap, shirtMat);
      flapBack.position.set(0, -0.22, -0.135);
      flapBack.castShadow = true;
      this.pelvis.add(flapBack);
      this.aoDaiBack = flapBack;
    }

    if (outfitStyle === 'ao_ba_ba' || outfitStyle === 'ao_dai') {
      const beltMat = new THREE.MeshStandardMaterial({
        color: appearance.accentScarfHex ?? 0x991b1b,
        roughness: 0.75,
      });
      const belt = new THREE.Mesh(geos.belt, beltMat);
      belt.position.set(0, 0.07, 0);
      this.spine.add(belt);
    }

    if (appearance.accentScarfHex !== undefined && outfitStyle !== 'ao_ba_ba') {
      const scarfMat = new THREE.MeshStandardMaterial({
        color: appearance.accentScarfHex,
        roughness: 0.72,
      });
      const scarf = new THREE.Mesh(geos.scarf, scarfMat);
      scarf.position.set(0, 0.44, 0.01);
      this.spine.add(scarf);
    }

    // Neck
    this.neckMesh = new THREE.Mesh(geos.neck, skinMat);
    this.neckMesh.position.set(0, 0.49, 0);
    this.spine.add(this.neckMesh);

    // Sculpted Anatomical Head + Hairstyles (STRICTLY ZERO HATS)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.61, 0.008);
    this.spine.add(this.headGroup);

    buildPortraitHead(this.headGroup,skinMat,hairMat,appearance.gender === 'female' || ['low_bun','long_wavy','bob_cut','high_ponytail'].includes(hairStyle));

    // Arms (Sleeves match outfit style: short sleeves vs long sleeves)
    const isShortSleeve = outfitStyle === 'polo_casual' || outfitStyle === 'summer_tunic';
    const forearmMat = isShortSleeve ? skinMat : shirtMat;

    // Left Arm
    this.leftUpperArm = new THREE.Group();
    this.leftUpperArm.position.set(-0.185, 0.395, 0);
    const lShoulder = new THREE.Mesh(geos.wristSphere, shirtMat);
    lShoulder.scale.setScalar(1.45);
    this.leftUpperArm.add(lShoulder);
    const lUpper = new THREE.Mesh(geos.upperArm, shirtMat);
    lUpper.castShadow = true;
    this.leftUpperArm.add(lUpper);
    this.spine.add(this.leftUpperArm);

    this.leftForearm = new THREE.Group();
    this.leftForearm.position.set(0, -0.27, 0);
    const lElbow = new THREE.Mesh(geos.wristSphere, forearmMat);
    lElbow.scale.setScalar(1.1);
    this.leftForearm.add(lElbow);
    const lFore = new THREE.Mesh(geos.forearm, forearmMat);
    lFore.castShadow = true;
    this.leftForearm.add(lFore);
    const lWrist = new THREE.Mesh(geos.wristSphere, skinMat);
    lWrist.position.set(0, -0.24, 0);
    this.leftForearm.add(lWrist);
    const lPalm = new THREE.Mesh(geos.handPalm, skinMat);
    lPalm.position.set(0, -0.275, 0.005);
    this.leftForearm.add(lPalm);
    const lThumb = new THREE.Mesh(geos.handThumb, skinMat);
    lThumb.position.set(0.022, -0.265, 0.022);
    lThumb.rotation.z = -0.45;
    this.leftForearm.add(lThumb);
    this.leftUpperArm.add(this.leftForearm);

    // Right Arm
    this.rightUpperArm = new THREE.Group();
    this.rightUpperArm.position.set(0.185, 0.395, 0);
    const rShoulder = new THREE.Mesh(geos.wristSphere, shirtMat);
    rShoulder.scale.setScalar(1.45);
    this.rightUpperArm.add(rShoulder);
    const rUpper = new THREE.Mesh(geos.upperArm, shirtMat);
    rUpper.castShadow = true;
    this.rightUpperArm.add(rUpper);
    this.spine.add(this.rightUpperArm);

    this.rightForearm = new THREE.Group();
    this.rightForearm.position.set(0, -0.27, 0);
    const rElbow = new THREE.Mesh(geos.wristSphere, forearmMat);
    rElbow.scale.setScalar(1.1);
    this.rightForearm.add(rElbow);
    const rFore = new THREE.Mesh(geos.forearm, forearmMat);
    rFore.castShadow = true;
    this.rightForearm.add(rFore);
    const rWrist = new THREE.Mesh(geos.wristSphere, skinMat);
    rWrist.position.set(0, -0.24, 0);
    this.rightForearm.add(rWrist);
    const rPalm = new THREE.Mesh(geos.handPalm, skinMat);
    rPalm.position.set(0, -0.275, 0.005);
    this.rightForearm.add(rPalm);
    const rThumb = new THREE.Mesh(geos.handThumb, skinMat);
    rThumb.position.set(-0.022, -0.265, 0.022);
    rThumb.rotation.z = 0.45;
    this.rightForearm.add(rThumb);
    this.rightUpperArm.add(this.rightForearm);

    // Optional personal props for diversity
    if (appearance.prop === 'card_tube') {
      const tubeGeo = new THREE.CylinderGeometry(0.032, 0.028, 0.34, 10);
      const tubeMat = new THREE.MeshStandardMaterial({ color: 0x9c7b42, roughness: 0.72 });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      tube.position.set(0, -0.27, 0.08);
      tube.rotation.x = Math.PI / 3;
      this.rightForearm.add(tube);
    } else if (appearance.prop === 'hand_fan') {
      const fanGeo = new THREE.CircleGeometry(0.16, 10, 0, Math.PI * 0.85);
      const fanMat = new THREE.MeshStandardMaterial({ color: 0xd9381e, roughness: 0.65, side: THREE.DoubleSide });
      const fan = new THREE.Mesh(fanGeo, fanMat);
      fan.position.set(0, -0.27, 0.07);
      fan.rotation.set(0.3, 0.2, -0.4);
      this.rightForearm.add(fan);
    } else if (appearance.prop === 'camera') {
      const camBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.075, 0.055),
        new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.4, metalness: 0.5 })
      );
      camBody.position.set(0, 0.24, 0.175);
      const camLens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 0.05, 10),
        new THREE.MeshStandardMaterial({ color: 0x3a3a40, roughness: 0.2, metalness: 0.8 })
      );
      camLens.rotation.x = Math.PI / 2;
      camLens.position.set(0, 0, 0.04);
      camBody.add(camLens);
      this.spine.add(camBody);
    } else if (appearance.prop === 'shoulder_bag') {
      const bagMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.22, 0.20),
        new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.75 })
      );
      bagMesh.position.set(-0.20, 0.02, -0.02);
      this.spine.add(bagMesh);
    }

    // Left Leg
    this.leftThigh = new THREE.Group();
    this.leftThigh.position.set(-0.105, 0, 0);
    const lThighMesh = new THREE.Mesh(geos.thigh, pantsMat);
    lThighMesh.castShadow = true;
    this.leftThigh.add(lThighMesh);
    this.pelvis.add(this.leftThigh);

    this.leftCalf = new THREE.Group();
    this.leftCalf.position.set(0, -THIGH_LEN, 0);
    const lKnee = new THREE.Mesh(geos.kneeCap, pantsMat);
    this.leftCalf.add(lKnee);
    const lCalfMesh = new THREE.Mesh(geos.calf, pantsMat);
    lCalfMesh.castShadow = true;
    this.leftCalf.add(lCalfMesh);

    const footBaseY = -(CALF_LEN + FOOT_SOLE_OFFSET);
    const lSole = new THREE.Mesh(geos.shoeSole, soleMat);
    lSole.position.set(0, footBaseY + 0.01, 0.038);
    this.leftCalf.add(lSole);
    const lShoe = new THREE.Mesh(geos.shoeUpper, shoeMat);
    lShoe.position.set(0, footBaseY + 0.02, 0.038);
    this.leftCalf.add(lShoe);
    this.leftThigh.add(this.leftCalf);

    // Right Leg
    this.rightThigh = new THREE.Group();
    this.rightThigh.position.set(0.105, 0, 0);
    const rThighMesh = new THREE.Mesh(geos.thigh, pantsMat);
    rThighMesh.castShadow = true;
    this.rightThigh.add(rThighMesh);
    this.pelvis.add(this.rightThigh);

    this.rightCalf = new THREE.Group();
    this.rightCalf.position.set(0, -THIGH_LEN, 0);
    const rKnee = new THREE.Mesh(geos.kneeCap, pantsMat);
    this.rightCalf.add(rKnee);
    const rCalfMesh = new THREE.Mesh(geos.calf, pantsMat);
    rCalfMesh.castShadow = true;
    this.rightCalf.add(rCalfMesh);

    const rSole = new THREE.Mesh(geos.shoeSole, soleMat);
    rSole.position.set(0, footBaseY + 0.01, 0.038);
    this.rightCalf.add(rSole);
    const rShoe = new THREE.Mesh(geos.shoeUpper, shoeMat);
    rShoe.position.set(0, footBaseY + 0.02, 0.038);
    this.rightCalf.add(rShoe);
    this.rightThigh.add(this.rightCalf);
  }

  public setFirstPersonVisibility(isFirstPerson: boolean) {
    this.headGroup.visible = !isFirstPerson;
    this.neckMesh.visible = !isFirstPerson;
  }

  public updateShadowHeight(worldY: number, groundY: number) {
    const heightAboveGround = Math.max(0, worldY - groundY);
    this.contactShadow.position.y = groundY - worldY + 0.015;
    const scale = Math.max(0.45, 1.0 - heightAboveGround * 0.25);
    this.contactShadow.scale.setScalar(scale);
    this.shadowMat.opacity = Math.max(0.08, 0.44 - heightAboveGround * 0.22);
  }

  public applyPose(action: HumanoidAction, animTime: number, isGrounded: boolean = true) {
    const legPose = computeGaitLegPose(action, animTime);
    this.leftThigh.rotation.set(legPose.leftThighX, 0, action === 'idle' ? 0.02 : 0);
    this.leftCalf.rotation.set(legPose.leftCalfX, 0, 0);
    this.rightThigh.rotation.set(legPose.rightThighX, 0, action === 'idle' ? -0.02 : 0);
    this.rightCalf.rotation.set(legPose.rightCalfX, 0, 0);

    if (this.aoDaiFront && this.aoDaiBack) {
      const swing = Math.abs(legPose.leftThighX) * 0.35;
      this.aoDaiFront.rotation.x = action === 'sit' ? -0.9 : -swing - 0.05;
      this.aoDaiBack.rotation.x = action === 'sit' ? 0.2 : swing + 0.06;
    }

    if (action === 'sit_floor') {
      this.pelvis.position.y=.12;this.spine.rotation.set(.02,0,0);
      this.leftThigh.rotation.set(-Math.PI/2,0,.8);this.rightThigh.rotation.set(-Math.PI/2,0,-.8);
      this.leftCalf.rotation.set(0,0,-2.12);this.rightCalf.rotation.set(0,0,2.12);
      this.leftUpperArm.rotation.set(-.55,0,.1);this.leftForearm.rotation.set(-1.05,0,0);
      this.rightUpperArm.rotation.set(-.55,0,-.1);this.rightForearm.rotation.set(-.7,0,0);
      this.headGroup.rotation.set(.02,Math.sin(animTime*.4)*.06,0);
      if(this.aoDaiFront)this.aoDaiFront.rotation.x=-Math.PI/2;
      if(this.aoDaiBack)this.aoDaiBack.rotation.x=Math.PI/2;
      return;
    }

    if (action === 'sit') {
      this.pelvis.position.y = CALF_LEN + FOOT_SOLE_OFFSET;
      this.spine.rotation.set(0.04, 0, 0);
      this.headGroup.rotation.set(0, Math.sin(animTime * 0.4) * 0.12, 0);
      this.leftUpperArm.rotation.set(-0.35, 0, 0.15);
      this.leftForearm.rotation.set(-0.55, 0, 0);
      this.rightUpperArm.rotation.set(-0.35, 0, -0.15);
      this.rightForearm.rotation.set(-0.55, 0, 0);
      return;
    }

    if (!isGrounded || action === 'jump') {
      this.pelvis.position.y = HIP_BASE_Y;
    } else {
      this.pelvis.position.y = solveStandingPelvisY(legPose);
    }

    if (action === 'celebrate') {
      const wave = Math.sin(animTime * 4) * 0.25;
      this.leftUpperArm.rotation.set(-2.5, 0, -0.5 + wave);
      this.leftForearm.rotation.set(-0.5, 0, 0);
      this.rightUpperArm.rotation.set(-2.5, 0, 0.5 - wave);
      this.rightForearm.rotation.set(-0.5, 0, 0);
      this.spine.rotation.set(-0.05, 0, 0);
      this.headGroup.rotation.set(-0.2, 0, 0);
      return;
    }

    if (action === 'photo') {
      this.leftUpperArm.rotation.set(-1.35, 0, 0.35);
      this.leftForearm.rotation.set(-1.15, 0, -0.25);
      this.rightUpperArm.rotation.set(-1.35, 0, -0.35);
      this.rightForearm.rotation.set(-1.15, 0, 0.25);
      this.spine.rotation.set(0, 0, 0);
      this.headGroup.rotation.set(-0.08, 0, 0);
      return;
    }

    if (action === 'wave') {
      this.rightUpperArm.rotation.set(-2.2, 0, 0.35);
      this.rightForearm.rotation.set(-0.7, 0, Math.sin(animTime * 6) * 0.4);
      this.leftUpperArm.rotation.set(0.06, 0, 0.08);
      this.leftForearm.rotation.set(-0.15, 0, 0);
      this.spine.rotation.set(0, 0.08, 0);
      this.headGroup.rotation.set(0, 0.12, 0);
      return;
    }

    if (action === 'perform') {
      const sway = Math.sin(animTime * 1.4);
      this.spine.rotation.set(0.04, sway * 0.14, 0);
      this.headGroup.rotation.set(0.04, -sway * 0.12, 0);
      this.rightUpperArm.rotation.set(-0.85 + Math.sin(animTime * 2.2) * 0.2, 0, -0.18);
      this.rightForearm.rotation.set(-0.95, 0, 0);
      this.leftUpperArm.rotation.set(-0.55, 0, 0.22);
      this.leftForearm.rotation.set(-0.75, 0, 0);
      return;
    }

    if (action === 'walk' || action === 'run' || action === 'sprint') {
      const stride = legPose.leftThighX;
      this.leftUpperArm.rotation.set(-stride * 0.78, 0, 0.08);
      this.leftForearm.rotation.set(-0.32 - Math.abs(stride) * 0.35, 0, 0);
      this.rightUpperArm.rotation.set(stride * 0.78, 0, -0.08);
      this.rightForearm.rotation.set(-0.32 - Math.abs(stride) * 0.35, 0, 0);
      this.spine.rotation.set(action === 'sprint' ? 0.20 : 0.08, -stride * 0.12, 0);
      this.headGroup.rotation.set(0, stride * 0.06, 0);
      return;
    }

    // Idle
    const breath = Math.sin(animTime * 0.8) * 0.014;
    this.chest.scale.set(1.0 + breath * 1.0, 1.0, 1.0 + breath * 1.0);
    this.spine.rotation.set(breath * 0.3, Math.sin(animTime * 0.4) * 0.03, 0);
    this.headGroup.rotation.set(0, Math.sin(animTime * 0.3) * 0.08, 0);
    this.leftUpperArm.rotation.set(0.06, 0, 0.08);
    this.leftForearm.rotation.set(-0.15, 0, 0);
    this.rightUpperArm.rotation.set(0.06, 0, -0.08);
    this.rightForearm.rotation.set(-0.15, 0, 0);
  }
}
