import {safeSeatExit} from './seatExit.ts';
import {getPhotobooth,isAtPhotobooth} from './photobooth.ts';
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { PlayerController, type PlayerInput } from "./PlayerController.ts";
import { HoiAnWorld } from "./HoiAnWorld.ts";
const ctx = new Proxy(
  {},
  { get: () => () => ({ addColorStop() {} }), set: () => true },
);
(globalThis as any).document = {
  createElement: () => ({ width: 256, height: 256, getContext: () => ctx }),
};
const input: PlayerInput = {
  forward: false,
  backward: false,
  left: false,
  right: true,
  sprint: true,
  jump: false,
  interact: false,
  sit: false,
  wave: false,
};
test("sprint and jumps cannot tunnel through a thin high wall at low FPS", () => {
  for (const jump of [false, true]) {
    const p = new PlayerController();
    p.resetPosition(new THREE.Vector3());
    const wall = new THREE.Box3(
      new THREE.Vector3(1, 0, -5),
      new THREE.Vector3(1.05, 8, 5),
    );
    const blocked = (v: THREE.Vector3) =>
      wall.intersectsBox(
        new THREE.Box3(
          new THREE.Vector3(v.x - 0.35, v.y + 0.1, v.z - 0.35),
          new THREE.Vector3(v.x + 0.35, v.y + 1.8, v.z + 0.35),
        ),
      );
    for (let i = 0; i < 12; i++)
      p.update(
        0.2,
        { ...input, jump },
        new THREE.PerspectiveCamera(),
        blocked,
        () => 0,
        false,
      );
    assert.ok(p.position.x < 0.7);
  }
});
test("high step requires a jump, then permits crossing; normal stairs remain walkable", () => {
  const camera = new THREE.PerspectiveCamera();
  for (const jump of [false, true]) {
    const p = new PlayerController();
    p.resetPosition(new THREE.Vector3());
    for (let i = 0; i < 15; i++)
      p.update(
        1 / 30,
        { ...input, sprint: false, jump },
        camera,
        () => false,
        (x) => (x > 1 ? 0.5 : 0),
        false,
      );
    assert.equal(p.position.x > 1, jump);
  }
  const p = new PlayerController();
  p.resetPosition(new THREE.Vector3());
  for (let i = 0; i < 30; i++)
    p.update(
      1 / 30,
      { ...input, sprint: false },
      camera,
      () => false,
      (x) => Math.max(0, Math.floor(x / 0.5)) * 0.15,
      false,
    );
  assert.ok(p.position.x > 1);
});
test("both worlds collide with real NPCs, stele and hut posts and preserve original huts", () => {
  for (const mode of ["hoi_an", "binh_dinh"] as const) {
    const w = new HoiAnWorld(new THREE.Scene(), mode);
    const npc = w.realisticCrowd.find(
      (n) => n.group.visible && n.role === "static_vendor",
    )!;
    assert.equal(w.isColliding(npc.group.position), true);
    assert.equal(w.scene.getObjectByName("hut-access-step"),undefined);
    assert.equal(w.scene.getObjectByName("reserved-seat-marker"), undefined);
    if (mode === "hoi_an") {
      assert.equal(w.isColliding(new THREE.Vector3(13.5, 0, -3.5)), true);
      assert.ok(w.scene.getObjectByName("hoi-an-photobooth"));
      assert.ok(w.scene.getObjectByName("lantern-pier-access-ramp"));
      assert.equal(w.isColliding(new THREE.Vector3(19, 0, 5)), false);
    }
  }
});

test("original hut geometry and sitting interaction survive without added stairs", () => {
 for(const mode of ['hoi_an','binh_dinh'] as const){
  const w=new HoiAnWorld(new THREE.Scene(),mode),seats=w.interactiveSpots.filter(s=>s.type==='seat');assert.equal(seats.length,9);
  const seat=seats.find(s=>s.name.includes('Du Khách'))!,yaw=Number(seat.data?.rotY||0);
  const approach=seat.position.clone().add(new THREE.Vector3(Math.cos(yaw)*2,0,-Math.sin(yaw)*2));approach.y=0;
  assert.equal(w.isColliding(approach),false);assert.ok(approach.distanceTo(seat.position)<seat.radius);
  assert.equal(w.isColliding(seat.position.clone().setY(0)),true,'solid hut floor cannot be walked through');
  const player=new PlayerController();player.resetPosition(approach);player.toggleSitting(seat.position,yaw);w.occupySeat(seat.position);
  assert.equal(player.isSitting,true);assert.ok(player.position.equals(seat.position));player.toggleSitting();assert.ok(player.position.equals(approach));
  let rungs=0;w.scene.traverse(o=>{if(o.name==='hut-ladder-rung'){rungs++;assert.equal(((o as THREE.Mesh).geometry as THREE.CylinderGeometry).parameters.height,.72);}});assert.equal(rungs,36);
  assert.equal(w.scene.getObjectByName('reserved-seat-marker'),undefined);
 }
});
test('Hoi An promenade connects through the actual bank opening to lantern release without jumping',()=>{
 const w=new HoiAnWorld(new THREE.Scene(),'hoi_an');
 for(const x of [-.6,0,.6]){
  for(let z=14;z<=20;z+=.025){const y=w.getGroundHeight(x,z);assert.equal(w.isColliding(new THREE.Vector3(x,y,z)),false,`blocked at ${x},${y},${z}`);}
  for(const dt of [1/60,.12]){const player=new PlayerController();player.resetPosition(new THREE.Vector3(x,w.getGroundHeight(x,14),14));const camera=new THREE.PerspectiveCamera();
   for(let i=0;i<Math.ceil(2/dt);i++)player.update(dt,{...input,right:false,backward:true,sprint:false,jump:false},camera,p=>w.isColliding(p),(a,b)=>w.getGroundHeight(a,b),false);
   assert.ok(player.position.z>18,'must actually walk onto release area');assert.equal(player.isGrounded,true);
  }
 }
 for(const x of [-5,-2,2,5])assert.equal(w.isColliding(new THREE.Vector3(x,.16,16.6)),true,'bank outside entrance remains closed');
 for(const x of [-3,3])assert.equal(w.isColliding(new THREE.Vector3(x,.14,19)),true,'cannot walk off pier sides');
 assert.equal(w.isColliding(new THREE.Vector3(0,.14,22)),true,'cannot walk off pier end');
 const ramp=w.scene.getObjectByName('lantern-pier-access-ramp') as THREE.Mesh;assert.ok(ramp);assert.ok(Math.abs(ramp.position.z-16.9)<.001);
 const depth=(ramp.geometry as THREE.BoxGeometry).parameters.depth;
 for(const [localZ,z,y] of [[-depth/2,16.4,.16],[depth/2,17.4,.14]]){
  const top=ramp.localToWorld(new THREE.Vector3(0,.04,localZ));assert.ok(Math.abs(top.z-z)<1e-6&&Math.abs(top.y-y)<1e-6,'physical ramp top matches ground query');
 }
 assert.equal(w.releaseFestivalLantern(new THREE.Vector3(0,.14,18)),true);
});

test('both photobooths have an unobstructed standing point and a P-only photo interaction',()=>{
 for(const mode of ['hoi_an','binh_dinh'] as const){const w=new HoiAnWorld(new THREE.Scene(),mode),config=getPhotobooth(mode),spot=w.interactiveSpots.find(s=>s.id==='photobooth')!;
  assert.ok(spot);assert.equal(spot.type,'landmark');assert.match(spot.prompt,/^\[P\]/);assert.ok(spot.position.equals(config.position));assert.equal(w.isColliding(config.position),false);
  assert.ok(w.scene.getObjectByName(mode==='hoi_an'?'hoi-an-photobooth':'binh-dinh-photobooth'));assert.equal(isAtPhotobooth(mode,config.position),true);assert.equal(isAtPhotobooth(mode,config.position,true),false);assert.equal(isAtPhotobooth(mode,config.position.clone().add(new THREE.Vector3(3,0,0))),false);
  for(const gender of ['male','female'] as const){const p=new PlayerController(gender);p.resetPosition(config.position);p.triggerTakePhoto();assert.equal(p.currentAction,'wave');assert.ok(p.rig.rightUpperArm.rotation.x<-2);assert.ok(p.rig.leftUpperArm.rotation.x>-.2);p.update(1/60,{...input,right:false,sprint:false},new THREE.PerspectiveCamera(),()=>false,()=>0,false);assert.equal(p.currentAction,'wave');}
 }
});

test('covered bridge can be crossed in both directions without jumping',()=>{
 const w=new HoiAnWorld(new THREE.Scene(),'hoi_an');
 for(const direction of [-1,1])for(const dt of [1/60,.12])for(const firstPerson of [false,true])for(const sprint of [false,true]){
  const p=new PlayerController();p.setFirstPersonMode(firstPerson);const x=direction<0?-32.9:-51.1;p.resetPosition(new THREE.Vector3(x,0,2));
  for(let i=0;i<Math.ceil(8/dt);i++)p.update(dt,{...input,right:direction>0,left:direction<0,sprint,jump:false},new THREE.PerspectiveCamera(),v=>w.isColliding(v),(a,b)=>w.getGroundHeight(a,b),false);
  assert.ok(direction<0?p.position.x<-51.1:p.position.x>-32.9,`blocked ${direction} ${dt} ${firstPerson} ${sprint}: ${p.position.toArray()}`);
 }
});

test('safe standing exits avoid hut floors and railings in both maps without changing geometry',()=>{
 for(const mode of ['hoi_an','binh_dinh'] as const){
  const world=new HoiAnWorld(new THREE.Scene(),mode);
  const seat=world.interactiveSpots.find(s=>s.type==='seat'&&s.position.y>1)!;
  const exit=safeSeatExit(seat.position,Number(seat.data?.rotY||0),p=>world.isColliding(p),(x,z)=>world.getGroundHeight(x,z));
  assert.ok(exit);assert.ok(exit.y<.3);assert.equal(world.isColliding(exit),false);assert.ok(exit.distanceTo(seat.position)>1.5);
 }
});
