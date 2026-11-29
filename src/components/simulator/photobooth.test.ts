import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { boothPhoto,getPhotobooth } from "./photobooth.ts";
test("photobooth composites four images, restores renderer and local portrait visibility", async () => {
  const oldImage = Object.getOwnPropertyDescriptor(globalThis, "Image"),
    oldDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  let draws = 0;
  let expectedMode:"hoi_an"|"binh_dinh"|null=null;
  class ImageStub {
    width = 1000;
    height = 750;
    onload: () => void = () => {};
    onerror: () => void = () => {};
    set src(_v: string) {
      queueMicrotask(() =>
        _v.includes("missing") ? this.onerror() : this.onload(),
      );
    }
  }
  Object.defineProperty(globalThis, "Image", {
    configurable: true,
    value: ImageStub,
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      createElement: () => ({
        getContext: () => ({
          fillRect() {},
          drawImage() {
            draws++;
          },
        }),
        toDataURL: () => "composed-png",
      }),
    },
  });
  const player = new THREE.Group(),
    head = new THREE.Group();
  head.visible = false;
  player.add(head);
  player.rotation.y = 1;
  const right=new THREE.Group(),left=new THREE.Group();player.add(right,left);right.rotation.x=.3;left.rotation.x=.2;
  const rig:any={group:player,applyPose:(action:string)=>{assert.equal(action,'wave');right.rotation.x=-2.2;left.rotation.x=.06;}};
  let width = 640,
    height = 480,
    ratio = 2;
  const r: any = {
    getSize: (v: THREE.Vector2) => v.set(width, height),
    getPixelRatio: () => ratio,
    setPixelRatio: (v: number) => (ratio = v),
    setSize: (w: number, h: number) => {
      width = w;
      height = h;
    },
    getContext: () => ({ isContextLost: () => false }),
    domElement: { width: 640, height: 480, toDataURL: () => "shot-png" },
    setRenderTarget() {},
    render(_scene:any,camera:THREE.Camera) {
      if(expectedMode){assert.ok(camera.position.equals(getPhotobooth(expectedMode).camera));assert.equal(right.rotation.x,-2.2);assert.equal(left.rotation.x,.06);}
      assert.equal(head.visible, true);
    },
  };
  try {
    for(const mode of ['hoi_an','binh_dinh'] as const){expectedMode=mode;
     const result=await boothPhoto(r,new THREE.Scene(),player,undefined,[head],mode,rig);assert.equal(result.url,'composed-png');
     assert.deepEqual([width,height,ratio],[640,480,2]);assert.equal(head.visible,false);assert.equal(player.rotation.y,1);assert.ok(Math.abs(right.rotation.x-.3)<1e-12);assert.ok(Math.abs(left.rotation.x-.2)<1e-12);
    }
    assert.equal(draws,10);expectedMode=null;
    const fallback = await boothPhoto(
      r,
      new THREE.Scene(),
      player,
      "/missing-frame.png",
      [head],
    );
    assert.equal(fallback.url, "shot-png");
    assert.ok(fallback.warning);
    assert.equal(head.visible, false);
  } finally {
    for (const [key, value] of [
      ["Image", oldImage],
      ["document", oldDocument],
    ] as const)
      if (value) Object.defineProperty(globalThis, key, value);
      else delete (globalThis as any)[key];
  }
});
