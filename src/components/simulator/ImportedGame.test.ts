import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {fileURLToPath} from 'node:url';
import {GameResourceStore} from '../../../server/gameResources.ts';
import {BaiChoiGameEngine,BAI_CHOI_DECK,deckFromResources,plaquesFromResources} from './BaiChoiGameEngine.ts';
test('no claim or reveal before the chant finishes',()=>{let state:any;const e=new BaiChoiGameEngine(s=>state=s);e.startNewGame();e.drawNextCard();assert.equal(state.pendingClaim,false);assert.equal(e.respondToCall(true),null);assert.equal(e.finishChant(),true);assert.equal(state.pendingClaim,true);assert.equal(e.finishChant(),false);});
test('imported plaques reference exactly three available matching cards; both audio sources persist',()=>{
 const store=new GameResourceStore(fileURLToPath(new URL('../../../data/game',import.meta.url)));
 const r=store.list('binh_dinh',true),deck=deckFromResources(r,'binh_dinh'),plaques=plaquesFromResources(r,'binh_dinh',deck);
 assert.equal(plaques.length,1);assert.equal(plaques[0].cardIds.length,3);
 assert.deepEqual(plaques[0].cardIds.map(id=>deck.find(c=>c.id===id)!.name),['Bát Bồng','Tam Quăng','Chín Cu']);
 assert.ok(deck.find(c=>c.name==='Chín Cu')!.calls!.length>=2);
 assert.ok(!deck.some(c=>c.name==='Nhứt Nọc'),'unconfirmed audio must not enter the deck');
 for(const resource of r)if(resource.file)assert.ok(fs.statSync(`${store.directory}/files/${resource.file.storedName}`).size>0);
 for(const claim of [true,false])for(let i=0;i<40;i++){
  let s:any;const engine=new BaiChoiGameEngine(state=>s=state,deck,'binh_dinh',plaques);engine.startNewGame();
  assert.equal(s.playerPlaque.imageUrl,undefined);assert.equal(s.playerPlaque.cards.length,3);
  for(let n=0;n<deck.length;n++){const call=engine.drawNextCard();if(!call)break;engine.finishChant();const result=engine.respondToCall(claim&&call.playerCanMatch);if(result?.finished)break;}
  assert.ok(['player_won','npc_won'].includes(s.status));assert.ok(s.winnerName);assert.ok(s.drawnCardsHistory.length<=deck.length);
  assert.equal(engine.collectReward(),true);assert.equal(engine.collectReward(),false);
 }
});

test('Hoi An imported calls stay independent and stop for the first confirmed winner',()=>{
 const store=new GameResourceStore(fileURLToPath(new URL('../../../data/game',import.meta.url)));
 const deck=deckFromResources(store.list('hoi_an',true),'hoi_an');assert.equal(deck.length,11);
 const sequences=new Set<string>();
 for(let run=0;run<100;run++){
  let state:any;const engine=new BaiChoiGameEngine(s=>state=s,deck,'hoi_an');engine.startNewGame();const hits:boolean[]=[];
  for(let i=0;i<deck.length;i++){const next=engine.drawNextCard()!;assert.ok(next);hits.push(next.playerCanMatch);engine.finishChant();const result=engine.respondToCall(next.playerCanMatch);if(result?.finished)break;assert.equal(state.status,'in_progress');}
  assert.ok(['player_won','npc_won'].includes(state.status));assert.ok(state.drawnCardsHistory.length<=deck.length);assert.equal(new Set(state.drawnCardsHistory.map((c:any)=>c.id)).size,state.drawnCardsHistory.length);assert.equal(engine.drawNextCard(),null);
  if(state.status==='player_won')assert.equal(hits.slice(-1)[0],true);for(let i=2;i<hits.length;i++)assert.ok(!(hits[i]&&hits[i-1]&&hits[i-2]));
  sequences.add(state.drawnCardsHistory.map((c:any)=>c.id).join(','));assert.ok(engine.collectReward());if(state.status==='player_won')assert.ok(state.feedback.includes('đèn lồng'));
 }
 assert.ok(sequences.size>1);
});

test('Bình Định solo calls only symbols actually dealt on published plaques and awards real matches',()=>{
 const store=new GameResourceStore(fileURLToPath(new URL('../../../data/game',import.meta.url))),resources=store.list('binh_dinh',true),deck=deckFromResources(resources,'binh_dinh'),plaques=plaquesFromResources(resources,'binh_dinh',deck);
 for(const claim of [true,false])for(let run=0;run<20;run++){
  let state:any;const engine=new BaiChoiGameEngine(s=>state=s,deck,'binh_dinh',plaques);engine.startNewGame();
  const dealt=new Set([...state.playerPlaque.cards.map((c:any)=>c.card.id),...state.npcChòiPlaques.flatMap((n:any)=>n.cards.map((c:any)=>c.id))]);
  assert.equal(state.totalCalls,deck.length);
  while(state.status==='in_progress'){
   const call=engine.drawNextCard()!;assert.ok(deck.some(c=>c.id===call.card.id),'only call real published cards');
   const before=state.npcChòiPlaques.reduce((n:number,x:any)=>n+x.matchedCount,0)+state.playerPlaque.cards.filter((c:any)=>c.matched).length;
   assert.equal(engine.finishChant(),true);engine.respondToCall(claim&&call.playerCanMatch);
   const after=state.npcChòiPlaques.reduce((n:number,x:any)=>n+x.matchedCount,0)+state.playerPlaque.cards.filter((c:any)=>c.matched).length;
   assert.ok(after>=before&&after-before<=2,'flags only go to eligible recipients');
   for(const npc of state.npcChòiPlaques)if(npc.matchedCount)assert.ok(npc.cards.some((c:any)=>state.drawnCardsHistory.some((d:any)=>d.id===c.id)));
  }
  assert.ok(['player_won','npc_won'].includes(state.status));assert.ok(state.drawnCardsHistory.length>=3&&state.drawnCardsHistory.length<=deck.length);
 }
});


test('every actual Bình Định opening is a revealed scored card dealt to a recipient, never the separate Tứ Cẳng prelude',async()=>{
 const {isScoringOpening}=await import('./BaiChoiGameEngine.ts');const {calledCardReady}=await import('./CalledCardReveal.tsx');
 const resources=JSON.parse(fs.readFileSync(new URL('../../../data/game/resources.json',import.meta.url),'utf8')),deck=deckFromResources(resources,'binh_dinh'),plaques=plaquesFromResources(resources,'binh_dinh',deck);
 assert.ok(deck.some(c=>c.name==='Tứ Cẳng'));assert.ok(!plaques.some(p=>p.cardIds.includes(deck.find(c=>c.name==='Tứ Cẳng')!.id)));
 for(let i=0;i<40;i++){
  let s:any;const engine=new BaiChoiGameEngine(state=>s=state,deck,'binh_dinh',plaques);engine.startNewGame();const first=engine.peekNextCard()!;
  assert.equal(isScoringOpening('binh_dinh',first),true);assert.ok(deck.some(c=>c.id===first.id));const has=s.playerPlaque.cards.some((c:any)=>c.card.id===first.id);
  assert.equal(engine.drawNextCard()!.card.id,first.id);assert.equal(calledCardReady(s),null);engine.finishChant();assert.equal(calledCardReady(s)!.card.id,first.id);
  engine.respondToCall(true);assert.equal(s.playerPlaque.cards.filter((c:any)=>c.matched).length,has?1:0);
  if(s.npcChòiPlaques.some((n:any)=>n.cards.some((c:any)=>c.id===first.id)))assert.ok(s.npcChòiPlaques.some((n:any)=>n.matchedCount===1));
 }
});


test('Bình Định replay varies actual hands and calls without a scripted three-hit game',()=>{
 const resources=JSON.parse(fs.readFileSync(new URL('../../../data/game/resources.json',import.meta.url),'utf8')),deck=deckFromResources(resources,'binh_dinh'),plaques=plaquesFromResources(resources,'binh_dinh',deck);
 let state:any,previous='';const hands=new Set<string>(),openers=new Set<string>(),lengths=new Set<number>();const e=new BaiChoiGameEngine(s=>state=s,deck,'binh_dinh',plaques);
 assert.ok(deck.length>3);
 for(let run=0;run<100;run++){
  e.startNewGame();const hand=state.playerPlaque.cards.map((c:any)=>c.card.id).sort().join('|');assert.notEqual(hand,previous);previous=hand;hands.add(hand);openers.add(e.peekNextCard()!.id);
  assert.equal(state.totalCalls,deck.length);assert.equal(new Set(state.playerPlaque.cards.map((c:any)=>c.card.id)).size,3);
  const seen=new Set();while(state.status==='in_progress'){const draw=e.drawNextCard()!;assert.ok(!seen.has(draw.card.id));seen.add(draw.card.id);assert.ok(draw.card.audioUrl);assert.ok(draw.card.imageUrl);e.finishChant();e.respondToCall(draw.playerCanMatch);}lengths.add(seen.size);
 }
 assert.ok(hands.size>5);assert.ok(openers.size>1);assert.ok([...lengths].some(n=>n>3));
});


test('Bình Định individual held cards use their own published artwork, never a whole three-card plaque',()=>{
 const resources=JSON.parse(fs.readFileSync(new URL('../../../data/game/resources.json',import.meta.url),'utf8'));
 const deck=deckFromResources(resources,'binh_dinh');assert.ok(deck.length>3);
 for(const card of deck){assert.equal(card.handImageUrl,card.imageUrl);assert.equal(card.handImageUrl,'/api/game-resources/files/'+card.id);assert.ok(resources.some((r:any)=>r.id===card.id&&r.kind==='card'&&r.file&&r.status==='published'));}
 let state:any;const engine=new BaiChoiGameEngine(s=>state=s,deck,'binh_dinh',plaquesFromResources(resources,'binh_dinh',deck));engine.startNewGame();
 const hands=[state.playerPlaque.cards.map((c:any)=>c.card),...state.npcChòiPlaques.map((n:any)=>n.cards)];
 for(const hand of hands){assert.equal(hand.length,3);assert.equal(new Set(hand.map((c:any)=>c.handImageUrl)).size,3);for(const card of hand)assert.equal(card.handImageUrl,card.imageUrl);}
});
