import type * as THREE from 'three';
export function capturePhoto(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.Camera){
 if(renderer.getContext().isContextLost()||!renderer.domElement.width||!renderer.domElement.height)throw new Error('Khung hình WebGL chưa sẵn sàng');
 renderer.setRenderTarget(null);renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png');
}
