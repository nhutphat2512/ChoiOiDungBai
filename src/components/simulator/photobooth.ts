import type {HumanoidRig} from './HumanoidRig.ts';
import * as THREE from "three";
import { capturePhoto } from "./capturePhoto.ts";
export const PHOTOBOOTH = {
  position: new THREE.Vector3(19, 0, 5),
  camera: new THREE.Vector3(19, 1.6, 8.7),
  target: new THREE.Vector3(19, 1.05, 5),
  frame: "/assets/photobooth/frame.png",
};
export function getPhotobooth(mode:'hoi_an'|'binh_dinh'){
 return mode==='hoi_an'?PHOTOBOOTH:{...PHOTOBOOTH,position:new THREE.Vector3(-23,0,10),camera:new THREE.Vector3(-23,1.6,13.7),target:new THREE.Vector3(-23,1.05,10)};
}
export function isAtPhotobooth(mode:'hoi_an'|'binh_dinh',position:THREE.Vector3,sitting=false){return !sitting&&position.distanceTo(getPhotobooth(mode).position)<=2;}
export async function boothPhoto(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  player: THREE.Object3D,
  frameUrl = PHOTOBOOTH.frame,
  portrait: THREE.Object3D[] = [],
  mode: "hoi_an"|"binh_dinh"="hoi_an",
  rig?:HumanoidRig,
) {
  const camera = new THREE.PerspectiveCamera(42, 4 / 3, 0.1, 200);
  const booth=getPhotobooth(mode);
  camera.position.copy(booth.camera);
  camera.lookAt(booth.target);
  const oldSize = renderer.getSize(new THREE.Vector2()),
    ratio = renderer.getPixelRatio(),
    visible = player.visible;
  const portraitStates = portrait.map((o) => o.visible),
    rotation = player.rotation.y;
  const transforms:Array<{node:THREE.Object3D;position:THREE.Vector3;quaternion:THREE.Quaternion;scale:THREE.Vector3}>=[];
  if(rig)rig.group.traverse(node=>transforms.push({node,position:node.position.clone(),quaternion:node.quaternion.clone(),scale:node.scale.clone()}));
  let image: string;
  try {
    rig?.setFirstPersonVisibility?.(false);
    rig?.applyPose("wave",.25,true);
    player.visible = true;
    player.rotation.y = 0;
    portrait.forEach((o) => (o.visible = true));
    renderer.setPixelRatio(1);
    renderer.setSize(1000, 750, false);
    image = capturePhoto(renderer, scene, camera);
  } finally {
    for(const t of transforms){t.node.position.copy(t.position);t.node.quaternion.copy(t.quaternion);t.node.scale.copy(t.scale);}
    player.visible = visible;
    player.rotation.y = rotation;
    portrait.forEach((o, i) => (o.visible = portraitStates[i]));
    renderer.setPixelRatio(ratio);
    renderer.setSize(oldSize.x, oldSize.y, false);
  }
  const load = (url: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
  const shot = await load(image!);
  let frame: HTMLImageElement;
  try {
    frame = await load(frameUrl);
  } catch {
    return {
      url: image!,
      warning: "Không tải được khung. Ảnh không khung vẫn được giữ.",
    };
  }
  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 3000;
  const ctx = canvas.getContext("2d")!;
  // Four transparent apertures of the supplied 1000 × 3000 frame. Keep the key visual intact.
  const apertures = [
    [100, 220, 800, 545],
    [100, 835, 800, 545],
    [100, 1450, 800, 545],
    [100, 2070, 800, 545],
  ];
  ctx.fillStyle = "#fff3ce";
  ctx.fillRect(0, 0, 1000, 3000);
  for (const [x, y, w, h] of apertures) {
    const scale = Math.max(w / shot.width, h / shot.height),
      sw = w / scale,
      sh = h / scale;
    ctx.drawImage(
      shot,
      (shot.width - sw) / 2,
      (shot.height - sh) / 2,
      sw,
      sh,
      x,
      y,
      w,
      h,
    );
  }
  ctx.drawImage(frame, 0, 0, 1000, 3000);
  return { url: canvas.toDataURL("image/png"), warning: "" };
}
