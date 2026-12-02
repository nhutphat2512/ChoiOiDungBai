import fs from 'node:fs';
import test from 'node:test';import assert from 'node:assert/strict';import {BaiChoiGameEngine,BAI_CHOI_DECK,type GameState,isScoringOpening} from './BaiChoiGameEngine.ts';
test('the complete valid deck continues beyond six without duplicate calls or dropping a direct audio URL',()=>{
 const deck=BAI_CHOI_DECK.map(card=>({...card,audioUrl:'/test/'+card.id+'.mp3'}));let state:GameState;const engine=new BaiChoiGameEngine(s=>state=s,deck,'hoi_an',[{id:'test-only',name:'Test fixture',imageUrl:'/test/plaque.png',cardIds:deck.slice(0,3).map(c=>c.id)}]);engine.startNewGame();const seen=new Set<string>();let next;while((next=engine.drawNextCard())){assert.equal(next.card.audioUrl,'/test/'+next.card.id+'.mp3');assert.ok(!seen.has(next.card.id));seen.add(next.card.id);assert.equal(engine.finishChant(),true);engine.respondToCall(next.playerCanMatch);if(state!.status==='player_won')break;}assert.equal(seen.size,deck.length);assert.ok(seen.size>6);assert.equal(state!.status,'player_won');assert.equal(engine.drawNextCard(),null);
});

test('Hoi An opening Hương is one complete first call, never repeated; remaining calls stay randomized',()=>{
 const deck=BAI_CHOI_DECK.map((c,i)=>({...c,name:i===0?'Hương':c.name,isDemo:false,audioUrl:'/source/'+i+'.mp3'}));const tails=new Set<string>();
 for(let i=0;i<30;i++){
  let state!:GameState;const engine=new BaiChoiGameEngine(s=>state=s,deck,'hoi_an');engine.startNewGame();
  const first=engine.peekNextCard()!;assert.equal(first.name,'Hương');assert.equal(first.audioUrl,'/source/0.mp3');
  const drawn=engine.drawNextCard()!;assert.equal(drawn.card.id,first.id);assert.equal(state.pendingClaim,false);assert.equal(engine.drawNextCard(),null);
  assert.equal(engine.finishChant(),true);assert.equal(state.pendingClaim,true);engine.respondToCall(false);
  const remaining=(engine as any).availableDeck;assert.equal(remaining.length,deck.length-1);assert.ok(remaining.every((c:any)=>c.id!==first.id));tails.add(remaining.map((c:any)=>c.id).join(','));
 }
 assert.ok(tails.size>1);
});

test('Bình Định starts with the complete Tứ Cẳng verse after drum, never a clipped opening excerpt',()=>{
 const deck=BAI_CHOI_DECK.map((c,i)=>({...c,name:i===0?'Tứ Cẳng':c.name,isDemo:false,audioUrl:'/original/'+i+'.mp3'}));
 const engine=new BaiChoiGameEngine(()=>{},deck,'binh_dinh');engine.startNewGame();const first=engine.peekNextCard()!;assert.equal(engine.drawNextCard()?.card.audioUrl,first.audioUrl);assert.match(first.audioUrl!,/^\/original\/\d+\.mp3$/);
 const source=fs.readFileSync(new URL('./BaiChoiSimulator.tsx',import.meta.url),'utf8');assert.match(source,/isScoringOpening\(heritageMode,firstCall\)/);assert.equal(isScoringOpening('binh_dinh',engine.peekNextCard()),true);
});


test('Next preserves every eligible player match, waits for completed chant, cannot double-award and respects the third flag',()=>{
 for(const mode of ['hoi_an','binh_dinh'] as const)for(let run=0;run<40;run++){
  let state!:GameState;const e=new BaiChoiGameEngine(s=>state=s,BAI_CHOI_DECK,mode);e.startNewGame();
  while(state.status==='in_progress'){
   const draw=e.drawNextCard()!;const before=state.playerPlaque.cards.filter(c=>c.matched).length;
   assert.equal(e.advanceCall(),null,'no early flag while singing');e.finishChant();const result=e.advanceCall()!;
   assert.equal(result.claimed,draw.playerCanMatch);assert.equal(state.playerPlaque.cards.filter(c=>c.matched).length,before+(draw.playerCanMatch?1:0));
   assert.equal(e.advanceCall(),null,'repeated Next cannot award twice or consume another call');
   if(state.playerPlaque.cards.every(c=>c.matched)){assert.equal(state.status,'player_won');assert.equal(result.finished,true);assert.equal(e.drawNextCard(),null);}
  }
 }
});
