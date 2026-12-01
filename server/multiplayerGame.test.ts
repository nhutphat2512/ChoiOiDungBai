import test from 'node:test';
import assert from 'node:assert/strict';
import {uniqueHands,beginGame,automaticGame} from './multiplayerGame.ts';
import {defaultAvatar,emptyGame,seatPoses,type RoomState} from '../src/multiplayer/protocol.ts';
function room(size:number,mode:'hoi_an'|'binh_dinh'='hoi_an'):RoomState{
 const deck=Array.from({length:6},(_,i)=>({id:'c'+i,name:'Quân '+i,isDemo:true,imageUrl:'/fixture.png',audioUrl:'/fixture.mp3',verse:'Fixture',calls:[{audioId:'a'+i,audioUrl:'/fixture.mp3',text:'Fixture',duration:1}]}));
 const result:any={id:'fixture-room',name:'Fixture',mode,createdAt:Date.now(),expiresAt:Date.now()+7200000,closed:false,revision:0,hostId:'p0',members:Array.from({length:size},(_,i)=>({id:'p'+i,name:'Người '+i,bot:i>4,ready:true,audioUnlocked:true,seat:i,pose:{...seatPoses[i]},lastSeen:Date.now(),avatar:defaultAvatar})),deck,plaques:[],game:emptyGame()};
 if(mode==='binh_dinh')result.plaques=uniqueHands({...result,mode:'hoi_an'}).map((h,i)=>({id:'plaque'+i,cardIds:h.ids,imageUrl:'/fixture.png',title:'Fixture'}));return result;
}
for(const mode of ['hoi_an','binh_dinh'] as const)for(let size=1;size<=9;size++)test(`${mode}: ${size} occupied slots receive unique order-independent triples over 50 authoritative deals`,()=>{
 for(let n=0;n<50;n++){const v=room(size,mode);beginGame(v,Date.now());const hands=Object.values(v.game.hands);assert.equal(hands.length,size);const keys=hands.map(h=>JSON.stringify([...h.ids].sort()));assert.equal(new Set(keys).size,size);for(const hand of hands){assert.equal(new Set(hand.ids).size,3);assert.ok(hand.ids.every(id=>v.deck.some(c=>c.id===id)));}}
});
test('duplicate/reordered plaques count once; insufficient stock refuses entire deal',()=>{const v=room(2,'binh_dinh');v.plaques=[v.plaques[0],{...v.plaques[0],id:'reordered',cardIds:[...v.plaques[0].cardIds].reverse()}];assert.equal(uniqueHands(v).length,1);assert.throws(()=>beginGame(v,Date.now()),/chỉ đủ 1/);assert.equal(v.game.status,'lobby');assert.deepEqual(v.game.hands,{});});
test('ready barrier requires audio and canonical seat; final readiness automatically deals and prepares real call, then advances once',()=>{
 const v=room(5),now=Date.now();v.members[4].ready=false;automaticGame(v,now);assert.equal(v.game.status,'lobby');v.members[4].ready=true;v.members[4].audioUnlocked=false;automaticGame(v,now);assert.equal(v.game.status,'lobby');v.members[4].audioUnlocked=true;v.members[4].pose.x+=5;assert.throws(()=>automaticGame(v,now),/đúng chòi/);v.members[4].pose={...seatPoses[4]};automaticGame(v,now);assert.equal(v.game.status,'playing');assert.equal(v.game.call?.phase,'preparing');assert.equal(v.game.cursor,1);const hands=structuredClone(v.game.hands),callId=v.game.call!.id;automaticGame(v,now+100);assert.equal(v.game.call!.id,callId);assert.deepEqual(v.game.hands,hands);v.game.call!.phase='resolved';v.game.nextAt=now+1200;automaticGame(v,now+1201);assert.equal(v.game.cursor,2);assert.notEqual(v.game.call!.id,callId);assert.deepEqual(v.game.hands,hands);
});
