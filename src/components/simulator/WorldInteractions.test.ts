import {outerRoadCurve} from './OuterTraffic.ts';
import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {HoiAnWorld} from './HoiAnWorld.ts';import {HumanoidRig} from './HumanoidRig.ts';
const grad={addColorStop(){}};const ctx=new Proxy({createRadialGradient:()=>grad,createLinearGradient:()=>grad},{get:(o,k)=>k in o?(o as any)[k]:()=>{},set:()=>true});
(globalThis as any).document={createElement:()=>({width:256,height:256,getContext:()=>ctx})};
THREE.TextureLoader.prototype.load=function(_url:string,onLoad?:any){const t=new THREE.Texture();t.image={width:250,height:850};onLoad?.(t);return t as THREE.Texture<HTMLImageElement>;};
test('held plaque stays attached to wrist; sitting and standing reset leg rotations',()=>{
 const rig=new HumanoidRig({prop:'none'});rig.setHeldPlaque('/test.png');rig.applyPose('sit_floor',0);rig.group.updateMatrixWorld(true);
 const plaque=rig.group.getObjectByName('held-festival-plaque')!;assert.equal(plaque.parent,rig.leftForearm);assert.equal(rig.pelvis.position.y,.12);
 const wrist=rig.leftForearm.localToWorld(new THREE.Vector3(0,-.275,.02));assert.ok(plaque.getWorldPosition(new THREE.Vector3()).distanceTo(wrist)<1e-6);
 rig.applyPose('walk',0);assert.equal(rig.leftCalf.rotation.z,0);rig.setHeldPlaque();assert.equal(rig.group.getObjectByName('held-festival-plaque'),undefined);
});
test('Hoi An has visible water, passable bridge and real lantern spawn; Binh Dinh never spawns Hoai lanterns',()=>{
 const scene=new THREE.Scene();const world=new HoiAnWorld(scene,'hoi_an');
 const water:any[]=[];scene.traverse(o=>{if(o instanceof THREE.Mesh&&o.geometry instanceof THREE.PlaneGeometry&&o.position.x===-42)water.push(o);});
 assert.ok(water.some(m=>m.position.y>0));assert.equal(world.getGroundHeight(-42,2),.825);assert.equal(world.isColliding(new THREE.Vector3(-42,.825,2)),false);
 const count=scene.children.length;assert.equal(world.releaseFestivalLantern(new THREE.Vector3(0,0,3)),false);assert.equal(world.releaseFestivalLantern(new THREE.Vector3(0,.14,18)),true);assert.equal(scene.children.length,count+1);assert.equal(world.releaseFestivalLantern(new THREE.Vector3(0,.14,18)),false);
 const bd=new HoiAnWorld(new THREE.Scene(),'binh_dinh');assert.equal(bd.releaseFestivalLantern(new THREE.Vector3(0,0,18)),false);assert.ok(bd.scene.getObjectByName('modern-neighbourhood'));assert.ok(bd.scene.getObjectByName('walkable-extension-binh_dinh'));
});

test('both maps leave walkable corridors between neighbouring huts',()=>{
 for(const mode of ['hoi_an','binh_dinh'] as const){
  const w=new HoiAnWorld(new THREE.Scene(),mode);
  for(const side of [-1,1])for(const z of [-.24,4.56]){
   for(let x=6;x<=14;x+=.1)assert.equal(w.isColliding(new THREE.Vector3(side*x,0,z)),false,`${mode}: ${side*x},${z}`);
  }
 }
});
test('held plaque is upright and its printed face points toward the seated player',()=>{
 const rig=new HumanoidRig({prop:'none'});rig.setHeldPlaque('/test.png');rig.applyPose('sit_floor',0);rig.group.updateMatrixWorld(true);
 const plate=rig.group.getObjectByName('held-festival-plaque')!.children[0];
 const q=plate.getWorldQuaternion(new THREE.Quaternion());
 assert.ok(new THREE.Vector3(0,1,0).applyQuaternion(q).y>.9);
 assert.ok(new THREE.Vector3(0,0,1).applyQuaternion(q).z<-.9);
});

test('OSM scenery keeps attribution and batches the geographic backdrop',()=>{
 const world=new HoiAnWorld(new THREE.Scene(),'hoi_an');const osm=world.scene.getObjectByName('osm-reference-neighbourhood')!;
 assert.ok(osm.userData.source.includes('openstreetmap.org'));
 assert.ok(osm.userData.license.includes('odbl'));assert.equal(osm.userData.scale,.12);
 assert.ok(osm.children.filter(o=>o.name==='osm-merged-scenery').length<=3);
 assert.ok(osm.children.some(o=>o.name==='osm-merged-scenery'));
});

test('roofs stay visible, seats fill and offering differs by mode',()=>{
 for(const mode of ['hoi_an','binh_dinh'] as const){
  const world=new HoiAnWorld(new THREE.Scene(),mode);const seats=world.interactiveSpots.filter(s=>s.type==='seat');assert.equal(seats.length,9);
  for(const seat of seats)assert.ok(world.realisticCrowd.some(n=>n.role==='seated'&&n.basePos.distanceTo(seat.position)<.1));
  world.occupySeat(seats[0].position);assert.equal(world.realisticCrowd.filter(n=>!n.group.visible).length,1);world.setFestivalState('idle');assert.equal(world.realisticCrowd.filter(n=>!n.group.visible).length,1);
  world.updateSeatedView(seats[0].position,true);world.scene.traverse(o=>{if(o.name==='hut-roof')assert.equal(o.visible,true);});
  world.presentReward(seats[0].position,0);assert.ok(world.scene.getObjectByName(mode==='hoi_an'?'hoi-an-souvenir-lantern':'bau-da-ceremonial-cup'));
  world.setFestivalState('idle');assert.equal(world.scene.getObjectByName(`reward-${mode}`),undefined);
  assert.equal(world.isColliding(new THREE.Vector3(49,0,0)),false);
  if(mode==='hoi_an')assert.equal(world.isColliding(new THREE.Vector3(-42,.375,-27)),false);
 }
});

test('stage tube, draw then hold card, alternate performers and clear on exit',()=>{
 const w=new HoiAnWorld(new THREE.Scene(),'hoi_an');let tubes=0;w.scene.traverse(o=>{if(o.name==='stage-card-tube')tubes++;});assert.equal(tubes,2);
 const hosts=w.realisticCrowd.filter(n=>n.role==='performer');w.setFestivalState('round_drawn');w.beginStageCall('/first.png');w.updateWorld(.2,new THREE.Vector3());
 assert.equal(hosts[0].group.getObjectByName('held-festival-plaque'),undefined);
 w.updateWorld(.4,new THREE.Vector3());assert.ok(hosts[0].group.getObjectByName('held-festival-plaque'));
 w.updateWorld(1,new THREE.Vector3());assert.equal(hosts[0].rig.leftUpperArm.rotation.x,-.9);
 w.beginStageCall('/second.png');assert.equal(hosts[0].group.getObjectByName('held-festival-plaque'),undefined);w.updateWorld(1.3,new THREE.Vector3());assert.ok(hosts[1].group.getObjectByName('held-festival-plaque'));
 w.setFestivalState('idle');assert.ok(hosts.every(n=>!n.group.getObjectByName('held-festival-plaque')));
});

test('vehicles mount, accelerate, collide and dismount onto a safe spot',async()=>{
 const {VehicleController}=await import('./VehicleController.ts');const {PlayerController}=await import('./PlayerController.ts');
 const w=new HoiAnWorld(new THREE.Scene(),'binh_dinh'),p=new PlayerController();
 const spot=w.interactiveSpots.find(s=>s.type==='vehicle'&&s.position.x<-50&&s.name==='Ô tô')!;assert.ok(spot);
 const car=w.scene.getObjectByProperty('uuid',String(spot.data?.vehicleId))!;p.resetPosition(car.position.clone().add(new THREE.Vector3(2,0,0)));
 const ride=new VehicleController(w,p);assert.ok(ride.mount(car));
 const input={forward:true,backward:false,left:false,right:false,sprint:false,jump:false,interact:false,sit:false,wave:false};
 const originalZ=car.position.z;for(let i=0;i<60;i++)ride.update(1/60,input);assert.ok(car.position.z>originalZ+.5);
 const wallZ=car.position.z+4;w.collisionBoxes.push(new THREE.Box3(new THREE.Vector3(-58,0,wallZ),new THREE.Vector3(-54,3,wallZ+.5)));
 for(let i=0;i<180;i++)ride.update(1/60,input);assert.ok(car.position.z<wallZ-1.9);assert.equal(ride.speed,0);
 assert.ok(ride.dismount());assert.equal(ride.active,null);assert.equal(p.group.visible,true);assert.equal(w.isColliding(p.position),false);
});
test('NPC hands match the engine and flags arrive once before the next call',async()=>{
 const {BaiChoiGameEngine}=await import('./BaiChoiGameEngine.ts');
 const w=new HoiAnWorld(new THREE.Scene(),'hoi_an');const player=w.interactiveSpots.find(s=>s.type==='seat')!.position;w.occupySeat(player);
 let state:any;const engine=new BaiChoiGameEngine(s=>{state=s;w.syncFestival(s,player);});engine.startNewGame();
 const call=engine.drawNextCard()!;engine.finishChant();engine.respondToCall(call.playerCanMatch);
 const expected=state.npcChòiPlaques.reduce((n:number,x:any)=>n+x.matchedCount,0)+state.playerPlaque.cards.filter((c:any)=>c.matched).length;
 for(let i=0;i<2000&&w.deliveringMarks;i++)w.updateWorld(.15,player);
 assert.equal(w.deliveringMarks,false);assert.equal(w.scene.getObjectByName('festival-hit-marks')!.children.length,expected);
 w.syncFestival(state,player);assert.equal(w.deliveringMarks,false);assert.equal(w.scene.getObjectByName('festival-hit-marks')!.children.length,expected);
 w.setFestivalState('idle');assert.equal(w.scene.getObjectByName('festival-hit-marks')!.children.length,0);
});

test('every parked vehicle can leave its starting spot on both maps', async () => {
  const {VehicleController}=await import('./VehicleController.ts');
  const {PlayerController}=await import('./PlayerController.ts');
  const input={forward:true,backward:false,left:false,right:false,sprint:false,jump:false,interact:false,sit:false,wave:false};
  for(const mode of ['hoi_an','binh_dinh'] as const){
    const world=new HoiAnWorld(new THREE.Scene(),mode);
    for(const spot of world.interactiveSpots.filter(s=>s.type==='vehicle')){
      const vehicle=world.scene.getObjectByProperty('uuid',String(spot.data?.vehicleId))!;
      const start=vehicle.position.clone();
      const player=new PlayerController();
      player.resetPosition(start);
      const ride=new VehicleController(world,player);
      assert.ok(ride.mount(vehicle));
      for(let frame=0;frame<55;frame++)ride.update(1/60,input);
      assert.ok(start.distanceTo(vehicle.position)>.6,mode+' '+spot.name+' '+start.toArray());
      vehicle.position.copy(start);
      vehicle.userData.collider.setFromObject(vehicle);
    }
  }
});

test('only Hoi An uses clustered floor spectators; both stages retain musicians',()=>{
 for(const mode of ['hoi_an','binh_dinh'] as const){
  const world=new HoiAnWorld(new THREE.Scene(),mode);
  const mats:THREE.Mesh[]=[];
  world.scene.traverse(object=>{if(object.name==='audience-reed-mat')mats.push(object as THREE.Mesh);});
  assert.equal(mats.length,mode==='hoi_an'?3:0);
  const seated=world.realisticCrowd.filter(npc=>npc.role==='seated'&&npc.basePos.y<.1);
  assert.equal(seated.length,mode==='hoi_an'?9:0);
  for(const npc of seated)assert.ok(mats.some(mat=>Math.abs(npc.basePos.x-mat.position.x)<=1.7 && Math.abs(npc.basePos.z-mat.position.z)<=1.2));
  assert.equal(world.realisticCrowd.filter(npc=>npc.role==='musician').length,2);
  assert.equal(world.realisticCrowd.filter(npc=>npc.role==='performer').length,2);
  world.setBannerCards(['/test.png']);
  const gallery=world.scene.getObjectByName('banner-card-gallery')!;
  assert.ok(gallery.children.length>0);
  world.setBannerCards(['/test.png']);
  assert.equal(world.scene.children.filter(object=>object.name==='banner-card-gallery').length,1);
 }
});

test('festival title is unobstructed from the front in both maps',()=>{
 for(const mode of ['hoi_an','binh_dinh'] as const){
  const w=new HoiAnWorld(new THREE.Scene(),mode);w.scene.updateMatrixWorld(true);
  const banner=w.scene.getObjectByName('festival-title-banner')!;
  for(let x=-2.4;x<=2.4;x+=.3){
   const ray=new THREE.Raycaster(new THREE.Vector3(x,2.32,-4),new THREE.Vector3(0,0,-1),0,4.4);
   const hits=ray.intersectObjects(w.scene.children,true);
   assert.equal(hits[0]?.object,banner,`${mode}: blocked title at ${x}`);
  }
 }
});


test('outer roads are driveable and moving traffic avoids the player in both maps',()=>{
 for(const mode of ['hoi_an','binh_dinh'] as const){
  const w=new HoiAnWorld(new THREE.Scene(),mode),cars:THREE.Object3D[]=[];
  w.scene.traverse(o=>{if(o.name==='perimeter-traffic-car')cars.push(o);});assert.equal(cars.length,2);
  const start=cars.map(c=>c.position.clone());
  const curve=outerRoadCurve(),staticBoxes=w.collisionBoxes.filter(b=>!cars.some(c=>c.userData.collider===b));
  for(let i=0;i<600;i++){
    const p=curve.getPointAt(i/600),footprint=new THREE.Box3().setFromCenterAndSize(p.clone().add(new THREE.Vector3(0,.8,0)),new THREE.Vector3(4.8,1.6,4.8));
    assert.ok(!staticBoxes.some(b=>b.intersectsBox(footprint)),`${mode}: blocked loop at ${p.toArray()}`);
  }
  for(let i=0;i<200;i++)w.updateWorld(.1,new THREE.Vector3(0,0,0));
  cars.forEach((car,i)=>assert.ok(car.position.distanceTo(start[i])>10,'traffic must actually move'));
  for(const x of [-68,0,68])for(const z of [-35,-44])assert.equal(w.isColliding(new THREE.Vector3(x,0,z)),false,`${mode} ${x},${z}`);
  const car=cars[0],before=car.position.clone();w.updateWorld(.1,before.clone());assert.ok(car.position.equals(before),'yield to nearby player');
 }
});
test('audience follows mode; reviewed instruments stay supported without invented playing gestures',()=>{
 for(const mode of ['hoi_an','binh_dinh'] as const){
  const w=new HoiAnWorld(new THREE.Scene(),mode),sandals:THREE.Object3D[]=[];w.scene.traverse(o=>{if(o.name==='audience-sandals')sandals.push(o);});assert.equal(sandals.length,mode==='hoi_an'?6:0);
  const musicians=w.realisticCrowd.filter(n=>n.role==='musician');
  w.setFestivalState('opening');w.updateWorld(.1,new THREE.Vector3(0,0,-4));const arms=musicians.map(n=>n.rig.rightUpperArm.rotation.x);
  let moved=false;for(let i=0;i<8;i++){w.updateWorld(.1,new THREE.Vector3(0,0,-4));moved ||= musicians.some((n,j)=>Math.abs(n.rig.rightUpperArm.rotation.x-arms[j])>.01);}assert.equal(moved,false);
  assert.ok(w.scene.getObjectByName('festival-drum'));assert.ok(w.scene.getObjectByName('festival-dan-nhi'));assert.equal(w.scene.getObjectByName('festival-gong'),undefined);
 }
});

test('online and solo use the same Hiệu flag delivery, including self, without duplicate flags on refresh',()=>{
 for(const mode of ['hoi_an','binh_dinh'] as const){
  const w=new HoiAnWorld(new THREE.Scene(),mode),seats=w.interactiveSpots.filter(s=>s.type==='seat');
  const recipients=[{key:'online-self',position:seats[0].position,count:1},{key:'online-friend',position:seats[1].position,count:1}];
  w.syncOnlineFestival(1,recipients);assert.equal(w.deliveringMarks,true);
  for(let i=0;i<260;i++)w.updateWorld(.05,seats[0].position);
  assert.equal(w.deliveringMarks,false,mode+' delivery must finish before server advances');
  const flags=w.scene.getObjectByName('festival-hit-marks')!;
  assert.equal(flags.children.length,2);assert.ok(flags.getObjectByName('hit-online-self-1'));assert.ok(flags.getObjectByName('hit-online-friend-1'));
  w.syncOnlineFestival(1,recipients);assert.equal(w.deliveringMarks,false);assert.equal(flags.children.length,2);
  w.syncOnlineFestival(1,[{...recipients[0],count:3},recipients[1]]);
  for(let i=0;i<260;i++)w.updateWorld(.05,seats[0].position);
  assert.equal(flags.children.length,4);assert.ok(flags.getObjectByName('hit-online-self-3'));
  w.presentReward(seats[0].position,0);
  assert.ok(w.scene.getObjectByName(mode==='hoi_an'?'hoi-an-souvenir-lantern':'bau-da-ceremonial-cup'));
  w.syncOnlineFestival(2,recipients.map(r=>({...r,count:0})));assert.equal(flags.children.length,0);
 }
});

test('shared reward ceremony approaches the winner and presents the correct local souvenir',async()=>{
 const {createRewardPresentation,updateRewardPresentation}=await import('./RewardPresentation.ts');
 for(const mode of ['hoi_an','binh_dinh'] as const){
  const p=new THREE.Vector3(8,1.46,3),yaw=.4,root=createRewardPresentation(mode,p,yaw);
  const target=p.clone().add(new THREE.Vector3(Math.sin(yaw)*1.1+Math.cos(yaw)*.35,0,Math.cos(yaw)*1.1-Math.sin(yaw)*.35));
  assert.ok(root.position.distanceTo(target)>.1);
  for(let i=0;i<120;i++)updateRewardPresentation(root,1/60);
  assert.ok(root.position.distanceTo(target)<.025);assert.equal(root.userData.approach,undefined);
  assert.ok(root.getObjectByName(mode==='hoi_an'?'hoi-an-souvenir-lantern':'bau-da-ceremonial-cup'));
 }
});

test('souvenir stays clear of the actual seated first-person camera on both maps',async()=>{
 const {createRewardPresentation,updateRewardPresentation}=await import('./RewardPresentation.ts');
 const {ConceptPlayerRig}=await import('./ConceptPlayerRig.ts');
 for(const gender of ['male','female'] as const)for(const mode of ['hoi_an','binh_dinh'] as const)for(const yaw of [0,Math.PI/4,-Math.PI/2,Math.PI]){
  const p=new THREE.Vector3(8,1.46,3),rig=new ConceptPlayerRig(gender);rig.group.position.copy(p);rig.group.rotation.y=yaw;rig.applyPose('sit_floor',0,true);rig.group.updateWorldMatrix(true,true);
  const eye=rig.headGroup.localToWorld(new THREE.Vector3(0,.019,.105));
  const reward=createRewardPresentation(mode,p,yaw);for(let i=0;i<180;i++)updateRewardPresentation(reward,1/60);reward.updateWorldMatrix(true,true);
  const gift=reward.getObjectByName(mode==='hoi_an'?'hoi-an-souvenir-lantern':'bau-da-ceremonial-cup')!;
  assert.ok(gift.getWorldPosition(new THREE.Vector3()).distanceTo(eye)>.65,gender+' '+mode+' '+yaw);
 }
});

test('all clients derive the same visible Hiệu delivery and floor-level flags from server time',()=>{
 for(const mode of ['hoi_an','binh_dinh'] as const){
  const worlds=[new HoiAnWorld(new THREE.Scene(),mode),new HoiAnWorld(new THREE.Scene(),mode)];
  const p=worlds[0].interactiveSpots.find(s=>s.type==='seat')!.position.clone();const recipients=[{key:'online-one',position:p,count:1}],awards=[{memberId:'one',count:1,at:10000}];
  // Client two receives the event late, with no preceding animation frames.
  for(const now of [10000,11000,13000,17000]){
   worlds[0].syncOnlineFestival(1,recipients,awards,now);worlds[1].syncOnlineFestival(1,recipients,awards,now);
   const hosts=worlds.map(w=>w.realisticCrowd.filter(n=>n.role==='performer')[0]);assert.ok(hosts[0].group.position.distanceTo(hosts[1].group.position)<.0001);
   if(now===11000)assert.ok(hosts[0].group.position.distanceTo(hosts[0].basePos)>.1,'Hiệu leaves stage on both clients');
   if(now>=13000)for(const w of worlds){const mark=w.scene.getObjectByName('hit-online-one-1')!;assert.ok(mark);assert.ok(mark.position.y-p.y<.1);assert.ok(new THREE.Box3().setFromObject(mark).max.y<p.y+.8,'flag is below roof');}
  }
 }
});

test('actual Bình Định plaques deliver flags to the correct seated recipients after every scored chant',async()=>{
 const fs=await import('node:fs');const {BaiChoiGameEngine,deckFromResources,plaquesFromResources}=await import('./BaiChoiGameEngine.ts');
 const resources=JSON.parse(fs.readFileSync(new URL('../../../data/game/resources.json',import.meta.url),'utf8')),deck=deckFromResources(resources,'binh_dinh'),plaques=plaquesFromResources(resources,'binh_dinh',deck);
 for(const claim of [true,false]){
  const world=new HoiAnWorld(new THREE.Scene(),'binh_dinh'),seat=world.interactiveSpots.find(s=>s.type==='seat'&&s.data?.availableForPlayer)!.position;world.occupySeat(seat);
  let state:any;const engine=new BaiChoiGameEngine(s=>{state=s;world.syncFestival(s,seat);},deck,'binh_dinh',plaques);engine.startNewGame();
  while(state.status==='in_progress'){
   const call=engine.drawNextCard()!;engine.finishChant();engine.respondToCall(claim&&call.playerCanMatch);
   if(state.playerPlaque.cards.some((c:any)=>c.matched)||state.npcChòiPlaques.some((n:any)=>n.matchedCount))assert.ok(world.scene.getObjectByName('festival-hit-marks'));
   for(let i=0;i<600&&world.deliveringMarks;i++)world.updateWorld(.05,seat);
   assert.equal(world.deliveringMarks,false);
   const expected=state.playerPlaque.cards.filter((c:any)=>c.matched).length+state.npcChòiPlaques.reduce((n:number,x:any)=>n+x.matchedCount,0);
   assert.equal(world.scene.getObjectByName('festival-hit-marks')!.children.length,expected);
  }
  assert.ok(['player_won','npc_won'].includes(state.status));if(state.status==='player_won')assert.ok(state.playerPlaque.cards.every((c:any)=>c.matched));else assert.ok(state.npcChòiPlaques.some((n:any)=>n.matchedCount===3));
 }
});

test('hut lanterns hang outside the seated space on both maps',()=>{
 for(const mode of ['hoi_an','binh_dinh'] as const){
  const world=new HoiAnWorld(new THREE.Scene(),mode),huts=world.scene.children.filter(o=>o.name==='bamboo-hut');assert.equal(huts.length,9);
  for(const hut of huts){const lantern=hut.getObjectByName('hut-eave-lantern')!;assert.ok(lantern);assert.ok(Math.abs(lantern.position.x)>1.25&&lantern.position.z>1.25);assert.ok(lantern.position.y<2.6);}
 }
});

test('floating lanterns stay clear of the entire release pier throughout a long drift',()=>{
 const world=new HoiAnWorld(new THREE.Scene(),'hoi_an');
 const lantern=world.spawnFloatingLanternAt(-4,.09,19,0xffaa00),released=world.spawnFloatingLanternAt(0,.09,19,0xffaa00);
 const safe=(o:THREE.Object3D)=>assert.ok(Math.abs(o.position.x)>=3.2||o.position.z>=22.25,'lotus must not enter pier or release ramp');
 safe(released);
 for(let i=0;i<1800;i++){world.updateWorld(.1,new THREE.Vector3(0,.14,19));safe(lantern);safe(released);for(const o of world.scene.children.filter(x=>x.name==='floating-lantern'))safe(o);}
 assert.notEqual(lantern.position.x,-4,'lantern still drifts and wraps through the river');
});


test('all nine multiplayer lobby spawns are clear and can walk away on both maps', async()=>{
 const {idlePose}=await import('../../multiplayer/protocol.ts');
 const {PlayerController}=await import('./PlayerController.ts');
 for(const mode of ['hoi_an','binh_dinh'] as const){
  const world=new HoiAnWorld(new THREE.Scene(),mode),camera=new THREE.PerspectiveCamera();
  for(let seat=0;seat<9;seat++){
   const spawn=idlePose(seat),player=new PlayerController('male');
   player.resetPosition(new THREE.Vector3(spawn.x,spawn.y,spawn.z),spawn.yaw);
   assert.equal(world.isColliding(player.position),false,`${mode}: player ${seat+1} spawn`);
   const start=player.position.clone();
   for(let frame=0;frame<30;frame++)player.update(1/60,{forward:false,backward:false,left:false,right:true,sprint:false,jump:false,interact:false,sit:false,wave:false},camera,p=>world.isColliding(p),(x,z)=>world.getGroundHeight(x,z),false);
   assert.ok(player.position.distanceTo(start)>.8,`${mode}: player ${seat+1} must move`);
  }
 }
});


test('reward host sits beside the recipient on the supported hut floor for both maps and every solo/online seat',async()=>{
 const {createRewardPresentation,updateRewardPresentation}=await import('./RewardPresentation.ts');
 const {FESTIVAL_REWARDS}=await import('./FestivalRewards.ts');
 for(const mode of ['hoi_an','binh_dinh'] as const){
  const w=new HoiAnWorld(new THREE.Scene(),mode);
  for(const seat of w.interactiveSpots.filter(s=>s.type==='seat')){
   const p=seat.position,root=createRewardPresentation(mode,p,Number(seat.data?.rotY||0),(x,z)=>w.getGroundHeight(x,z));
   for(let frame=0;frame<180;frame++){updateRewardPresentation(root,1/60);assert.ok(Math.abs(root.position.y-p.y)<1e-6);}
   assert.equal(root.userData.approach,undefined);
   const gift=root.getObjectByName(mode==='hoi_an'?'hoi-an-souvenir-lantern':'bau-da-ceremonial-cup')!;
   assert.ok(gift.position.y>=.5,'gift held on the seated offering tray');
  }
  assert.match(FESTIVAL_REWARDS[mode].announcement,mode==='hoi_an'?/đèn lồng/:/khay cờ.*chén nước/);
 }
});


test('real single games on both maps reveal each chant, deliver exact flags, finish, award once and reset cleanly',async()=>{
 const fs=await import('node:fs');const {BaiChoiGameEngine,deckFromResources,plaquesFromResources}=await import('./BaiChoiGameEngine.ts');const {calledCardReady}=await import('./CalledCardReveal.tsx');
 const resources=JSON.parse(fs.readFileSync(new URL('../../../data/game/resources.json',import.meta.url),'utf8'));
 for(const mode of ['hoi_an','binh_dinh'] as const)for(const claim of [true,false]){
  const deck=deckFromResources(resources,mode),plaques=plaquesFromResources(resources,mode,deck),w=new HoiAnWorld(new THREE.Scene(),mode),seat=w.interactiveSpots.find(s=>s.type==='seat'&&s.data?.availableForPlayer)!.position;
  w.occupySeat(seat);let state:any;const engine=new BaiChoiGameEngine(s=>{state=s;w.syncFestival(s,seat);},deck,mode,plaques);engine.startNewGame();const seen=new Set<string>();
  while(state.status==='in_progress'){
   const draw=engine.drawNextCard()!;assert.ok(!seen.has(draw.card.id));seen.add(draw.card.id);assert.equal(calledCardReady(state),null);assert.equal(engine.respondToCall(true),null);
   engine.finishChant();assert.equal(calledCardReady(state)!.card.id,draw.card.id);engine.respondToCall(claim&&draw.playerCanMatch);
   for(let i=0;i<1000&&w.deliveringMarks;i++)w.updateWorld(.05,seat);assert.equal(w.deliveringMarks,false);
   const expected=state.playerPlaque.cards.filter((c:any)=>c.matched).length+state.npcChòiPlaques.reduce((sum:number,n:any)=>sum+n.matchedCount,0);
   assert.equal(w.scene.getObjectByName('festival-hit-marks')!.children.length,expected);
  }
  assert.ok(['player_won','npc_won','exhausted'].includes(state.status));assert.equal(engine.drawNextCard(),null);
  assert.equal(engine.collectReward(),true);assert.equal(engine.collectReward(),false);w.presentFestivalReward(state,seat,0);
  if(state.status!=='exhausted')assert.ok(w.scene.getObjectByName(mode==='hoi_an'?'hoi-an-souvenir-lantern':'bau-da-ceremonial-cup'));
  engine.startNewGame();assert.equal(state.drawnCardsHistory.length,0);assert.equal(state.rewardCollected,false);assert.equal(w.scene.getObjectByName('festival-hit-marks')!.children.length,0);
 }
});


test('three held cards fill equal readable columns without cropping narrow Bình Định artwork',()=>{
 const old=THREE.TextureLoader.prototype.load;
 THREE.TextureLoader.prototype.load=function(_u:string,onLoad?:any){const t=new THREE.Texture();t.image={width:195,height:1536};onLoad?.(t);return t as THREE.Texture<HTMLImageElement>;};
 try{
  const rig=new HumanoidRig({prop:'none'});rig.setHeldCards(['/one','/two','/three']);const group=rig.group.getObjectByName('held-festival-plaque')!;
  const cards=group.children.filter(o=>o instanceof THREE.Mesh&&o.geometry instanceof THREE.PlaneGeometry) as THREE.Mesh<THREE.PlaneGeometry>[];
  assert.equal(cards.length,3);
  for(const card of cards){assert.equal(card.geometry.parameters.width,.073);assert.equal(card.geometry.parameters.height,.28);const map=(card.material as THREE.MeshBasicMaterial).map!;assert.equal(map.repeat.x,1);assert.equal(map.repeat.y,1);assert.equal(map.offset.x,0);assert.equal(map.offset.y,0);}
  assert.ok(cards[2].position.x-cards[0].position.x<.16);
  rig.setHeldPlaque('/original');const single=rig.group.getObjectByName('held-festival-plaque')!.children[0] as THREE.Mesh<THREE.PlaneGeometry>;assert.ok(single.geometry.parameters.width<.05,'original single plaque retains its aspect ratio');
 }finally{THREE.TextureLoader.prototype.load=old;}
});
