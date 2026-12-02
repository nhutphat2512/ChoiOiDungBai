import crypto from 'node:crypto';
import {emptyGame,seatPoses,type RoomState} from '../src/multiplayer/protocol.ts';
const fail=(message:string)=>Object.assign(Error(message),{status:409});
const shuffled=<T>(input:T[])=>{const a=[...input];for(let i=a.length-1;i>0;i--){const j=crypto.randomInt(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
export function uniqueHands(room:RoomState){
 const ids=new Set(room.deck.map(c=>c.id)),seen=new Set<string>();
 const candidates:{ids:string[];plaque?:RoomState['plaques'][number]}[]=[];
 const add=(cards:string[],plaque?:RoomState['plaques'][number])=>{const key=JSON.stringify([...cards].sort());if(cards.length===3&&new Set(cards).size===3&&cards.every(id=>ids.has(id))&&!seen.has(key)){seen.add(key);candidates.push({ids:[...cards],...(plaque?{plaque}:{})});}};
 if(room.plaques.length)for(const plaque of room.plaques)add(plaque.cardIds,plaque);
 else if(room.mode==='hoi_an')for(let i=0;i<room.deck.length-2;i++)for(let j=i+1;j<room.deck.length-1;j++)for(let k=j+1;k<room.deck.length;k++)add([room.deck[i].id,room.deck[j].id,room.deck[k].id]);
 return candidates;
}
export function beginGame(room:RoomState,now:number){
 const members=room.members.filter(m=>!m.departed),humans=members.filter(m=>!m.bot);
 if(!humans.length||humans.some(m=>!m.ready||!m.audioUnlocked||m.pose.action!=='sit'||Math.hypot(m.pose.x-seatPoses[m.seat].x,m.pose.z-seatPoses[m.seat].z)>.1))throw fail('Mọi người cần sẵn sàng, vào đúng chòi và mở khóa âm thanh.');
 const hands=shuffled(uniqueHands(room));if(hands.length<members.length)throw fail(`Kho bài chỉ đủ ${hands.length} bộ ba khác nhau; cần bớt vị trí hoặc bổ sung thẻ đã kiểm chứng.`);
 const game=emptyGame();game.status='playing';game.round=room.game.round+1;game.automatic=true;game.order=shuffled(room.deck.map(c=>c.id));
 const first=room.deck.find(c=>c.name.normalize('NFC')===(room.mode==='hoi_an'?'Hương':'Tứ Cẳng')&&!c.isDemo);if(first)game.order=[first.id,...game.order.filter(id=>id!==first.id)];
 members.forEach((m,i)=>{game.hands[m.id]={...hands[i],matched:[]};m.pose={...seatPoses[m.seat],seq:m.pose.seq+1};});room.members=members;room.game=game;
}
export function beginNextCall(room:RoomState,now:number,durationForAudio?:(id:string,revision?:number)=>number|undefined){
 const game=room.game;if(game.status!=='playing'||(game.call&&game.call.phase!=='resolved'))return;
 const card=room.deck.find(c=>c.id===game.order[game.cursor]);if(!card){game.status='finished';return;}
 const call=card.calls?.length?shuffled(card.calls)[0]:null;
 const duration=call?.duration||durationForAudio?.(call?.audioId||'',call?.audioRevision)||0;
 if(!duration||!Number.isFinite(duration)||duration>600)throw fail('Audio chưa có thời lượng kiểm chứng; chưa bắt đầu lượt.');
 game.cursor++;game.call={id:crypto.randomUUID(),audioId:call?.audioId,audioRevision:call?.audioRevision,duration,ready:[],blocked:[],card:{...card,verse:call?.text||card.verse,audioUrl:call?.audioUrl||card.audioUrl},startedAt:0,acks:[],claims:[],phase:'preparing',claimUntil:0,preparingSince:now,...(room.mode==='binh_dinh'&&game.cursor===1&&card.name.normalize('NFC')==='Tứ Cẳng'?{prelude:{url:'/assets/festival-openings/drum-cue.wav',duration:4}}:{})};game.audioError=undefined;
}
export function automaticGame(room:RoomState,now:number,durationForAudio?:(id:string,revision?:number)=>number|undefined){
 const humans=room.members.filter(m=>!m.bot&&!m.departed);
 if(room.game.status==='lobby'&&humans.length&&humans.every(m=>m.ready&&m.audioUnlocked))beginGame(room,now);
 if(room.game.automatic&&room.game.status==='playing'&&(!room.game.call||(room.game.call.phase==='resolved'&&now>=(room.game.nextAt||0))))beginNextCall(room,now,durationForAudio);
 const call=room.game.call;if(call?.phase==='preparing'&&now-(call.preparingSince||now)>30000)room.game.audioError='Chưa chuẩn bị được âm thanh ở tất cả thiết bị. Kiểm tra kết nối và thử lại.';
}
