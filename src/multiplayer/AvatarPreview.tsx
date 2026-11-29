import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ConceptPlayerRig } from "../components/simulator/ConceptPlayerRig.ts";
import { avatarStyle } from "./OnlineWorld.ts";
import type { Avatar } from "./protocol.ts";
export function AvatarPreview({ avatar }: { avatar: Avatar }) {
  const [rotation, setRotation] = useState(0);
  const [wave, setWave] = useState(false);
  const latest = useRef({ avatar, rotation, wave });
  latest.current = { avatar, rotation, wave };
  const drag = useRef<number | null>(null);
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
    const width = Math.max(240, mount.clientWidth),
      height = Math.max(280, mount.clientHeight);
    renderer.setSize(width, height);
    mount.replaceChildren(renderer.domElement);
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 20);
    camera.position.set(0, 1.2, 3.8);
    camera.lookAt(0, 0.95, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x706653, 2));
    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(2, 3, 4);
    scene.add(light);
    let rig = new ConceptPlayerRig(
      latest.current.avatar.gender,
      avatarStyle(latest.current.avatar),
    );
    let previous = latest.current.avatar;
    scene.add(rig.group);
    const disposeRig = () =>
      rig.group.traverse((o) => {
        const m = (o as THREE.Mesh).material;
        if (m) for (const x of Array.isArray(m) ? m : [m]) x.dispose();
      });
    let frame = 0;
    const draw = () => {
      const current = latest.current;
      if (previous !== current.avatar) {
        scene.remove(rig.group);
        disposeRig();
        rig = new ConceptPlayerRig(
          current.avatar.gender,
          avatarStyle(current.avatar),
        );
        scene.add(rig.group);
        previous = current.avatar;
      }
      rig.applyPose(
        current.wave ? "wave" : "idle",
        current.wave &&
          !window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? performance.now() / 1000
          : 0.6,
      );
      rig.group.rotation.y = current.rotation;
      const w = Math.max(1, mount.clientWidth),
        h = Math.max(1, mount.clientHeight);
      if (
        renderer.domElement.width !==
          Math.round(w * renderer.getPixelRatio()) ||
        renderer.domElement.height !== Math.round(h * renderer.getPixelRatio())
      ) {
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      renderer.render(scene, camera);
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
      rig.group.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.material)
          for (const m of Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material])
            m.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
      mount.replaceChildren();
    };
  }, []);
  return (
    <div className="creator-preview-wrap">
      <div
        onPointerDown={(e) => {
          drag.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (drag.current !== null) {
            setRotation((v) => v + (e.clientX - drag.current!) * 0.015);
            drag.current = e.clientX;
          }
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        ref={ref}
        className="mp-avatar-preview"
        aria-label="Xem trước nhân vật 3D"
      />
      <div className="preview-actions">
        <button onClick={() => setRotation(0)}>Góc mặc định</button>
        <button aria-pressed={wave} onClick={() => setWave(!wave)}>
          {wave ? "Đứng tự nhiên" : "Vẫy chào"}
        </button>
      </div>
    </div>
  );
}
