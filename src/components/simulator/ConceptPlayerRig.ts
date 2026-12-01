import {applyFloorLegs} from './floorSeating.ts';
import * as THREE from "three";
import { HumanoidRig, type HumanoidAction } from "./HumanoidRig.ts";

/** Articulated geometry rebuilt from the supplied male/female turnaround images.
 * Shared concept geometry; ConceptNpcRig supplies host/crowd variations.
 * The original HumanoidRig implementation remains unchanged.
 * Materials are solid colors, so there are no texture downloads or atlas seams.
 */
const conceptGeometryCache = new Map<string, THREE.BufferGeometry>();
function sharedConceptGeometry(geometry: THREE.BufferGeometry) {
  const key =
    geometry.userData.conceptKey ||
    JSON.stringify([geometry.type, (geometry as any).parameters]);
  const existing = conceptGeometryCache.get(key);
  if (existing) {
    geometry.dispose();
    return existing;
  }
  conceptGeometryCache.set(key, geometry);
  return geometry;
}
export interface ConceptAppearance {
  hairStyle?: "classic" | "short" | "bun";
  sleeves?: "long" | "rolled";
  expression?: "neutral" | "happy" | "bright";
  accessory?: "none" | "bag";
  shirt?: number;
  belt?: number;
  scarf?: number;
  hair?: number;
  pants?: number;
  headscarf?: boolean;
  hemLength?: number;
  heightScale?: number;
  shoulderScale?: number;
  shorts?: boolean;
}
export class ConceptPlayerRig extends HumanoidRig {
  /** Geometry is shared; release only instance materials and owned held-card assets. */
  dispose(){this.setHeldCards([]);const materials=new Set<THREE.Material>();this.group.traverse(o=>{if(o instanceof THREE.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});for(const m of materials)m.dispose();this.group.removeFromParent();}

  private frontHem!: THREE.Mesh;
  private backHem!: THREE.Mesh;
  constructor(
    readonly gender: "male" | "female",
    style: ConceptAppearance = {},
  ) {
    super({
      gender,
      skinHex: 0xffca9d,
      shirtHex: gender === "male" ? 0xb98350 : 0xe8aa3e,
      pantsHex: 0x29282c,
      hairHex: 0x232323,
      shoeHex: 0x68432c,
      outfitStyle: "linen_shirt",
      hasLinenShirtTexture: false,
      heightScale: style.heightScale,
      shoulderScale: style.shoulderScale,
    });
    this.group.name = "concept-player-" + gender;
    const skin = new THREE.MeshStandardMaterial({
      color: 0xffca9d,
      roughness: 0.85,
    });
    const hair = new THREE.MeshStandardMaterial({
      color: style.hair ?? 0x232323,
      roughness: 0.82,
    });
    const shirt = new THREE.MeshStandardMaterial({
      color: style.shirt ?? (gender === "male" ? 0xb98350 : 0xe8aa3e),
      roughness: 0.85,
    });
    const belt = new THREE.MeshStandardMaterial({
      color: style.belt ?? 0x704530,
      roughness: 0.88,
    });
    const scarf = new THREE.MeshStandardMaterial({
      color: style.scarf ?? (gender === "male" ? 0x8e5749 : 0xb95d46),
      roughness: 0.9,
    });
    const pants = new THREE.MeshStandardMaterial({
      color: style.pants ?? 0x29282c,
      roughness: 0.9,
    });
    const shoe = new THREE.MeshStandardMaterial({
      color: 0x68432c,
      roughness: 0.85,
    });
    const mesh = (
      parent: THREE.Object3D,
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      x = 0,
      y = 0,
      z = 0,
    ) => {
      const item = new THREE.Mesh(sharedConceptGeometry(geometry), material);
      item.position.set(x, y, z);
      item.castShadow = true;
      item.receiveShadow = true;
      parent.add(item);
      return item;
    };
    const oval = (
      parent: THREE.Object3D,
      material: THREE.Material,
      x: number,
      y: number,
      z: number,
      sx: number,
      sy: number,
      sz: number,
    ) => {
      const item = mesh(
        parent,
        new THREE.SphereGeometry(1, 16, 12),
        material,
        x,
        y,
        z,
      );
      item.scale.set(sx, sy, sz);
      return item;
    };
    const lathe = (profile: number[][], depth = 0.7) => {
      const g = new THREE.LatheGeometry(
        profile.map(([y, r]) => new THREE.Vector2(r, y)),
        16,
      );
      g.scale(1, 1, depth);
      g.userData.conceptKey = JSON.stringify([profile, depth]);
      return g;
    };
    // The same joints drive movement, seated poses and card attachments as before.
    const clearMeshes = (parent: THREE.Object3D) => {
      for (const child of [...parent.children])
        if (child instanceof THREE.Mesh) parent.remove(child);
    };
    this.chest.geometry = sharedConceptGeometry(
      lathe([
        [0, 0.145],
        [0.07, gender === "female" ? 0.128 : 0.145],
        [0.25, 0.155],
        [0.39, 0.17],
        [0.46, 0.11],
      ]),
    );
    this.chest.material = shirt;
    for (const child of this.pelvis.children)
      if (child instanceof THREE.Mesh) child.visible = false;
    const seatContact=oval(this.pelvis,pants,0,-.04,0,.145,.10,.125);seatContact.name='seated-pelvis-contact';seatContact.visible=false;
    for (const arm of [this.leftUpperArm, this.rightUpperArm]) {
      clearMeshes(arm);
      mesh(
        arm,
        lathe(
          [
            [-0.265, 0.049],
            [-0.24, 0.055],
            [-0.04, 0.066],
            [0.025, 0.049],
          ],
          0.88,
        ),
        shirt,
      );
    }
    for (const arm of [this.leftForearm, this.rightForearm]) {
      clearMeshes(arm);
      mesh(
        arm,
        lathe(
          [
            [-0.235, 0.052],
            [-0.02, 0.05],
            [0.01, 0.05],
          ],
          0.9,
        ),
        style.sleeves === "rolled" ? skin : shirt,
      );
      oval(arm, skin, 0, -0.275, 0.008, 0.045, 0.068, 0.034);
    }
    for (const leg of [this.leftThigh, this.rightThigh]) {
      clearMeshes(leg);
      mesh(
        leg,
        lathe(
          [
            [-0.44, 0.067],
            [-0.37, 0.073],
            [-0.06, 0.082],
            [0.025, 0.078],
          ],
          0.85,
        ),
        pants,
      );
    }
    for (const leg of [this.leftCalf, this.rightCalf]) {
      clearMeshes(leg);
      mesh(
        leg,
        lathe(
          [
            [-0.395, 0.063],
            [-0.28, 0.065],
            [0.015, 0.067],
          ],
          0.85,
        ),
        style.shorts ? skin : pants,
      );
      const knee=oval(leg,pants,0,0,0,.07,.07,.07);knee.name='closed-knee-joint';
      const cuff=mesh(leg,new THREE.CircleGeometry(.063,14),style.shorts?skin:pants,0,-.395,0);cuff.rotation.x=Math.PI/2;cuff.scale.y=.85;cuff.name='closed-trouser-cuff';
      const sole=oval(leg, shoe, 0, -0.405, 0.035, 0.073, 0.054, 0.115);sole.name="concept-shoe";
    }
    this.neckMesh.material = skin;
    this.headGroup.clear();
    oval(this.headGroup, skin, 0, 0.015, 0.005, 0.143, 0.164, 0.127);
    for (const x of [-0.145, 0.145])
      oval(this.headGroup, skin, x, 0.005, 0, 0.019, 0.033, 0.025);
    // Dot eyes and no drawn mouth, matching the supplied concept style.
    for (const x of [-0.043, 0.043])
      oval(this.headGroup, hair, x, 0.027, 0.125, 0.009, 0.016, 0.004);
    const cap = mesh(
      this.headGroup,
      new THREE.SphereGeometry(
        0.155,
        20,
        14,
        0,
        Math.PI * 2,
        0,
        Math.PI * (style.hairStyle === "short" ? 0.35 : 0.43),
      ),
      hair,
      0,
      0.025,
      -0.003,
    );
    cap.scale.set(1, 1.1, 0.96);
    if (
      style.hairStyle === "bun" ||
      (gender === "female" &&
        (!style.hairStyle || style.hairStyle === "classic"))
    ) {
      for (const side of [-1, 1]) {
        const lock = oval(
          this.headGroup,
          hair,
          side * 0.075,
          0.087,
          0.073,
          0.045,
          0.102,
          0.035,
        );
        lock.rotation.z = side * 0.65;
      }
      oval(this.headGroup, hair, 0, -0.045, -0.137, 0.064, 0.06, 0.05);
    } else {
      if (style.hairStyle !== "short") {
        const fringe = oval(
          this.headGroup,
          hair,
          -0.058,
          0.104,
          0.067,
          0.067,
          0.035,
          0.054,
        );
        fringe.rotation.z = 0.28;
      }
      oval(this.headGroup, hair, 0, 0.014, -0.096, 0.13, 0.107, 0.042);
    }
    if (style.expression === "happy")
      for (const eye of this.headGroup.children.filter(
        (o) =>
          o instanceof THREE.Mesh && Math.abs(o.position.z - 0.125) < 0.001,
      )) {
        eye.scale.y = 0.006;
      }
    if (style.expression === "bright")
      for (const x of [-0.043, 0.043]) {
        const brow = mesh(
          this.headGroup,
          new THREE.BoxGeometry(0.025, 0.004, 0.004),
          hair,
          x,
          0.065,
          0.118,
        );
        brow.rotation.z = x < 0 ? -0.12 : 0.12;
      }
    if (style.accessory === "bag") {
      mesh(
        this.spine,
        new THREE.BoxGeometry(0.13, 0.17, 0.07),
        belt,
        -0.2,
        0.04,
        0.02,
      ).name = "player-cloth-bag";
      const strap = mesh(
        this.spine,
        new THREE.BoxGeometry(0.014, 0.42, 0.014),
        belt,
        -0.08,
        0.23,
        0.122,
      );
      strap.rotation.z = -0.45;
    }
    if (style.headscarf !== false) {
      const band = mesh(
        this.headGroup,
        new THREE.TorusGeometry(0.135, 0.022, 6, 24),
        scarf,
        0,
        0.083,
        -0.002,
      );
      band.rotation.x = Math.PI / 2;
      band.scale.set(1, 0.88, 1);
      const knot = oval(
        this.headGroup,
        scarf,
        0.025,
        0.07,
        -0.145,
        0.028,
        0.025,
        0.024,
      );
      knot.name = "headscarf-knot";
      for (const side of [-1, 1]) {
        const tail = mesh(
          this.headGroup,
          new THREE.BoxGeometry(0.037, 0.115, 0.013),
          scarf,
          side * 0.027,
          -0.002,
          -0.151,
        );
        tail.rotation.z = side * 0.16;
      }
    }
    const waistband = mesh(
      this.spine,
      lathe(
        [
          [0.035, 0.149],
          [0.085, 0.149],
        ],
        0.74,
      ),
      belt,
    );
    waistband.name = "waist-sash";
    const sash = mesh(
      this.spine,
      new THREE.BoxGeometry(0.043, 0.21, 0.018),
      belt,
      0.092,
      -0.026,
      0.119,
    );
    sash.rotation.z = -0.055;
    oval(this.spine, belt, 0.092, 0.061, 0.121, 0.025, 0.028, 0.012);
    // Raised center seam and frog closure use the same muted cloth palette.
    mesh(
      this.spine,
      new THREE.BoxGeometry(0.006, 0.34, 0.004),
      belt,
      0,
      0.285,
      0.111,
    );
    mesh(
      this.spine,
      new THREE.BoxGeometry(0.049, 0.007, 0.006),
      belt,
      0,
      0.368,
      0.115,
    );
    // Split front/back skirts hinge clear of thighs while sitting.
    this.frontHem = mesh(
      this.spine,
      new THREE.CylinderGeometry(
        0.147,
        0.184,
        style.hemLength ?? 0.14,
        16,
        1,
        true,
        -Math.PI / 2,
        Math.PI,
      ),
      shirt,
      0,
      -(style.hemLength ?? 0.14) / 2,
      0,
    );
    this.frontHem.scale.z = 0.71;
    this.frontHem.name = "FrontHem";
    this.backHem = mesh(
      this.spine,
      new THREE.CylinderGeometry(
        0.147,
        0.184,
        style.hemLength ?? 0.14,
        16,
        1,
        true,
        Math.PI / 2,
        Math.PI,
      ),
      shirt,
      0,
      -(style.hemLength ?? 0.14) / 2,
      0,
    );
    this.backHem.scale.z = 0.71;
    this.backHem.name = "BackHem";
    for (const name of [
      "bodyRoot",
      "pelvis",
      "spine",
      "headGroup",
      "leftUpperArm",
      "leftForearm",
      "rightUpperArm",
      "rightForearm",
      "leftThigh",
      "leftCalf",
      "rightThigh",
      "rightCalf",
    ] as const)
      this[name].name = name;
  }
  override applyPose(action: HumanoidAction, time: number, grounded = true) {
    super.applyPose(action, time, grounded);
    const contact=this.pelvis.getObjectByName('seated-pelvis-contact');if(contact)contact.visible=action==='sit_floor';
    if(action==='sit_floor')applyFloorLegs(this);
    else for(const calf of [this.leftCalf,this.rightCalf]){const sole=calf.getObjectByName('concept-shoe');if(sole){sole.quaternion.identity();sole.position.set(0,-.405,.035);}}

    if (this.frontHem) {
      const seated = action === "sit_floor" || action === "sit";
      this.frontHem.rotation.x = seated ? -Math.PI / 2 : -0.04;
      this.backHem.rotation.x = seated ? Math.PI / 2 : 0.04;
    }
  }
}
