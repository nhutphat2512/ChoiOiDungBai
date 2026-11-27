import * as THREE from "three";
import { capturePhoto } from "./capturePhoto.ts";
export const PHOTOBOOTH = {
  position: new THREE.Vector3(19, 0, 5),
  camera: new THREE.Vector3(19, 1.6, 8.7),
  target: new THREE.Vector3(19, 1.05, 5),
  frame: "/assets/photobooth/frame.png",
};
export async function boothPhoto(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  player: THREE.Object3D,
  frameUrl = PHOTOBOOTH.frame,
  portrait: THREE.Object3D[] = [],
) {
  const camera = new THREE.PerspectiveCamera(42, 4 / 3, 0.1, 200);
  camera.position.copy(PHOTOBOOTH.camera);
  camera.lookAt(PHOTOBOOTH.target);
  const oldSize = renderer.getSize(new THREE.Vector2()),
    ratio = renderer.getPixelRatio(),
    visible = player.visible;
  const portraitStates = portrait.map((o) => o.visible),
    rotation = player.rotation.y;
  let image: string;
  try {
    player.visible = true;
    player.rotation.y = 0;
    portrait.forEach((o) => (o.visible = true));
    renderer.setPixelRatio(1);
    renderer.setSize(1000, 750, false);
    image = capturePhoto(renderer, scene, camera);
  } finally {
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
