import test from 'node:test';
import assert from 'node:assert/strict';
import { BaiChoiGameEngine, BAI_CHOI_DECK, GameState } from './BaiChoiGameEngine';

test('Fallback deck is explicitly DEMO and contains no invented traditional verses', () => {
  assert.equal(BAI_CHOI_DECK.length, 12);
  for (const card of BAI_CHOI_DECK) { assert.equal(card.isDemo, true); assert.match(card.name, /DEMO/); assert.match(card.verse, /Không phải câu thai/); }
});

test('BaiChoiGameEngine initializes in idle state with 3 player cards', () => {
  let currentState: any = null;
  const engine = new BaiChoiGameEngine((state) => {
    currentState = state;
  });

  const state = (engine as any).state as GameState;
  assert.equal(state.status, 'idle');
  assert.equal(state.playerPlaque.cards.length, 3);
  assert.equal(state.playerPlaque.cards.every((c) => !c.matched), true);
  assert.equal(state.npcChòiPlaques.length, 8);
});

test('startNewGame resets game state to in_progress with fresh deck', () => {
  let currentState: any = null;
  const engine = new BaiChoiGameEngine((state) => {
    currentState = state;
  });

  engine.startNewGame();
  assert.ok(currentState);
  assert.equal(currentState.status, 'in_progress');
  assert.equal(currentState.drawnCardsHistory.length, 0);
  assert.equal(currentState.playerPlaque.cards.length, 3);
});

test('drawNextCard correctly draws cards and updates history', () => {
  let currentState: any = null;
  const engine = new BaiChoiGameEngine((state) => {
    currentState = state;
  });

  engine.startNewGame();
  const drawResult = engine.drawNextCard();

  assert.ok(drawResult, 'Draw result should not be null');
  assert.ok(drawResult.card, 'Drawn card must exist');
  assert.ok(currentState);
  assert.equal(currentState.drawnCardsHistory.length, 1);
  assert.equal(currentState.currentCard?.id, drawResult.card.id);
});

test('drawing never automatically marks a player card; the player must signal', () => {
  let state: GameState | null = null;
  const engine = new BaiChoiGameEngine(value => { state = value; });
  engine.startNewGame();
  const deck = (engine as any).availableDeck;
  const top = deck[deck.length - 1];
  (engine as any).state.playerPlaque.cards[0].card = top;
  const drawn = engine.drawNextCard();
  assert.equal(drawn?.playerCanMatch, true);
  assert.equal((state as any).playerPlaque.cards[0].matched, false);
  assert.equal((state as any).status, 'round_drawn');
  assert.equal(engine.drawNextCard(), null, 'Cannot skip an unresolved turn');
  const answer = respond(engine,true);
  assert.equal(answer?.correct, true);
  assert.equal((state as any).playerPlaque.cards[0].matched, true);
  assert.equal((state as any).status, 'in_progress');
});

test('a wrong claim does not grant a match', () => {
  let state: GameState | null = null;
  const engine = new BaiChoiGameEngine(value => { state = value; });
  engine.startNewGame();
  const top = (engine as any).availableDeck.at(-1);
  (engine as any).state.playerPlaque.cards =
    (engine as any).state.playerPlaque.cards.filter((item: any) => item.card.id !== top.id);
  engine.drawNextCard();
  assert.equal(respond(engine,true)?.correct, false);
  assert.equal((state as any).status, 'in_progress');
  assert.equal((state as any).playerPlaque.cards.some((item: any) => item.matched), false);
});

for (const mode of ['hoi_an','binh_dinh'] as const) {
  test(`${mode}: complete turn including award without automatic matching or duplicate reward`,()=>{
    let state: any;
    const engine = new BaiChoiGameEngine(s=>state=s,BAI_CHOI_DECK,mode);
    assert.equal(engine.collectReward(),false);
    engine.startNewGame('Chòi thử');
    for(let count=0;count<BAI_CHOI_DECK.length && state.status==='in_progress';count++) {
      const call = engine.drawNextCard()!;
      assert.ok(call);
      respond(engine,call.playerCanMatch);
    }
    assert.ok(['player_won','npc_won'].includes(state.status));
    assert.equal(engine.collectReward(),true);
    assert.equal(engine.collectReward(),false);
    assert.equal(state.rewardCollected,true);
    engine.startNewGame(); assert.equal(state.rewardCollected,false);
  });
}
test('exhausted deck terminates even when all player claims are missed',()=>{
  let state:any; const engine=new BaiChoiGameEngine(s=>state=s); engine.startNewGame();
  (engine as any).npcHands=[[],[],[],[]];
  for(let i=0;i<BAI_CHOI_DECK.length;i++){ engine.drawNextCard(); respond(engine,false); }
  assert.equal(state.status,'exhausted'); assert.equal(engine.drawNextCard(),null); assert.equal(engine.collectReward(),true);
});

test('published catalog isolates mode, excludes drafts, supports multiple calls per card', async()=>{
  const { deckFromResources } = await import('./BaiChoiGameEngine.ts');
  const base:any={mode:'hoi_an',title:'Test',text:'Test DEMO',isDemo:true,status:'published',file:{name:'test',mime:'image/png',size:1,storedName:'test'}};
  const records:any[]=[{...base,id:'card',kind:'card'},{...base,id:'audio',kind:'audio'},
    {...base,id:'call1',kind:'chant',cardId:'card',audioId:'audio',text:'DEMO first'},
    {...base,id:'call2',kind:'chant',cardId:'card',audioId:'audio',text:'DEMO second'},
    {...base,id:'unpublished',kind:'card',status:'draft'}];
  assert.equal(deckFromResources(records,'binh_dinh').length,0);
  const deck=deckFromResources(records,'hoi_an');assert.equal(deck.length,1);assert.equal(deck[0].calls?.length,2);
  records[1].status='review';assert.equal(deckFromResources(records,'hoi_an').length,0);
});

function respond(engine:BaiChoiGameEngine,signal:boolean){engine.finishChant();return engine.respondToCall(signal);}

test('either map stops immediately for player/NPC winner even with cards remaining; no-win continues',()=>{
 for(const mode of ['hoi_an','binh_dinh'] as const)for(const winner of ['player','npc','none']){
  let state!:GameState;const engine=new BaiChoiGameEngine(s=>state=s,BAI_CHOI_DECK,mode);engine.startNewGame();
  const internal=engine as any;const card=internal.availableDeck.at(-1);
  if(winner==='player'){
   internal.state.playerPlaque.cards=[{card:BAI_CHOI_DECK.find(c=>c.id!==card.id)!,matched:true},{card:BAI_CHOI_DECK.find(c=>c.id!==card.id)!,matched:true},{card,matched:false}];
   internal.npcHands=internal.npcHands.map(()=>[]);
  }else if(winner==='npc'){internal.state.npcChòiPlaques[0].matchedCount=2;internal.npcHands=internal.npcHands.map((_:any,i:number)=>i===0?[card.id]:[]);}
  else internal.npcHands=internal.npcHands.map(()=>[]);
  engine.drawNextCard();assert.equal(engine.respondToCall(true),null,'chant must finish before confirmation');engine.finishChant();
  const result=engine.respondToCall(winner==='player');assert.ok(internal.availableDeck.length>0);
  assert.equal(state.status,winner==='player'?'player_won':winner==='npc'?'npc_won':'in_progress');
  if(winner==='none'){assert.equal(result?.finished,false);assert.ok(engine.drawNextCard());}
  else{assert.equal(result?.finished,true);assert.equal(engine.drawNextCard(),null);assert.equal(engine.peekNextCard(),null);assert.equal(engine.finishChant(),false);assert.equal(engine.collectReward(),true);assert.equal(engine.collectReward(),false);assert.equal(state.rewardCollected,true);assert.equal(engine.drawNextCard(),null);}
 }
});
