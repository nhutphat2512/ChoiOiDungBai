import test from 'node:test';import assert from 'node:assert/strict';import {BaiChoiGameEngine,BAI_CHOI_DECK,type GameState} from './BaiChoiGameEngine.ts';import {calledCardReady} from './CalledCardReveal.tsx';
test('preparing audio never reveals a card or consumes a turn; only completed chants can reveal',()=>{for(const mode of ['hoi_an','binh_dinh'] as const){let state:GameState;const engine=new BaiChoiGameEngine(s=>state=s,BAI_CHOI_DECK,mode);engine.startNewGame();const first=engine.peekNextCard();assert.ok(first);assert.equal(state!.drawnCardsHistory.length,0);assert.equal(calledCardReady(state!),null);assert.equal(engine.peekNextCard(),first);const result=engine.drawNextCard()!;assert.equal(result.card.id,first.id);assert.equal(calledCardReady(state!),null);const next=engine.peekNextCard();assert.notEqual(next?.id,first.id);engine.finishChant();assert.equal(calledCardReady(state!)?.card.id,first.id);engine.respondToCall(result.playerCanMatch);assert.equal(calledCardReady(state!),null);}});

import {advanceCalledCardReveal} from './CalledCardReveal.tsx';
test('both maps retain reveal without a timer until delivery ends or next chant starts',()=>{
 for(const mode of ['hoi_an','binh_dinh'] as const){
  let state!:GameState;const engine=new BaiChoiGameEngine(s=>state=s,BAI_CHOI_DECK,mode);engine.startNewGame();engine.drawNextCard();
  assert.equal(advanceCalledCardReveal(null,state,false),null);
  engine.finishChant();let reveal=advanceCalledCardReveal(null,state,false);assert.ok(reveal&&!reveal.hidden);
  for(let i=0;i<100;i++)assert.equal(advanceCalledCardReveal(reveal,state,false),reveal);
  engine.respondToCall(false);
  reveal=advanceCalledCardReveal(reveal,state,true);assert.ok(reveal?.deliveryStarted&&!reveal.hidden);
  assert.equal(advanceCalledCardReveal(reveal,state,true),reveal);
  reveal=advanceCalledCardReveal(reveal,state,false);assert.ok(reveal?.hidden);
  assert.equal(advanceCalledCardReveal(reveal,state,false),reveal);
  engine.drawNextCard();assert.equal(advanceCalledCardReveal(reveal,state,false),null);
  engine.finishChant();reveal=advanceCalledCardReveal(null,state,false);assert.ok(reveal&&!reveal.hidden);
  engine.respondToCall(false);assert.equal(advanceCalledCardReveal(reveal,state,false),reveal);
  engine.drawNextCard();assert.equal(advanceCalledCardReveal(reveal,state,false),null);
 }
});
