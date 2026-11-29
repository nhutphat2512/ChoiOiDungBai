import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { ConceptPlayerRig } from "../components/simulator/ConceptPlayerRig.ts";
import { avatarStyle } from "./OnlineWorld.ts";
import type { Avatar } from "./protocol.ts";
export function AvatarPreview({ avatar }: { avatar: Avatar }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mount = ref.current;
    if (!mount) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      mount.textContent = "Thiết bị không mở được preview WebGL.";
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(220, 250);
    mount.replaceChildren(renderer.domElement);
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(35, 220 / 250, 0.1, 20);
    camera.position.set(0, 1.2, 3.4);
    camera.lookAt(0, 0.95, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x706653, 2));
    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(2, 3, 4);
    scene.add(light);
    const rig = new ConceptPlayerRig(avatar.gender, avatarStyle(avatar));
    scene.add(rig.group);
    rig.applyPose("wave", 0.6);
    renderer.render(scene, camera);
    return () => {
      rig.group.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.material)
          for (const m of Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material])
            m.dispose();
      });
      renderer.dispose();
      mount.replaceChildren();
    };
  }, [avatar]);
  return (
    <div
      ref={ref}
      className="mp-avatar-preview"
      aria-label="Xem trước nhân vật 3D"
    />
  );
}
