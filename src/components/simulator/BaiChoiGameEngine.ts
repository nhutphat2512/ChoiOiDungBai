import audioTiming from '../../data/chantAudioTiming.json' with { type: 'json' };
import handImages from '../../data/playerHandImages.json' with { type: 'json' };
import {FESTIVAL_REWARDS} from './FestivalRewards.ts';
/** Introductory game loop. DEMO rules are not verified local festival rules. */
import type { GameMode, GameResource } from '../../types/gameResources.ts';
export interface BaiChoiCard {
  id: string;
  name: string;
  suit: string;
  verse: string;
  meaning: string;
  imageUrl?: string;
  handImageUrl?: string;
  audioUrl?: string;
  isDemo: boolean;
  calls?: { text: string; audioUrl: string; audioId?:string; audioRevision?:number; duration?:number }[];
}
export const BAI_CHOI_DECK: BaiChoiCard[] = Array.from({ length: 12 }, (_, i) => ({
  id: `demo-${i + 1}`, name: `DEMO ${String(i + 1).padStart(2,'0')}`, suit: 'DEMO',
  verse: `DEMO — mã kiểm thử ${String(i + 1).padStart(2,'0')}. Không phải câu thai truyền thống.`,
  meaning: 'Thẻ kiểm thử cơ chế tương tác, không phải quân bài truyền thống.', isDemo: true,
}));
function handImage(id:string):string|undefined {
  const image=(handImages as Record<string,{url:string;column:number;mode:string}>)[id];
  return image ? image.url : undefined;
}
export function deckFromResources(resources: GameResource[], mode: GameMode): BaiChoiCard[] {
  const ready = resources.filter(r => r.mode === mode && r.status === 'published');
  return ready.filter(r => r.kind === 'card' && r.file).flatMap(card => {
    const calls = ready.filter(r => r.kind === 'chant' && r.cardId === card.id && r.isDemo === card.isDemo && ready.some(a => a.id === r.audioId && a.kind === 'audio' && a.file && a.isDemo === card.isDemo))
      .map(r => {const audio=ready.find(a=>a.id===r.audioId)!;const timing=(audioTiming as Record<string,{revision:number;duration:number}>)[audio.id];return { text:r.text,audioUrl:`/api/game-resources/files/${r.audioId}`,audioId:audio.id,audioRevision:audio.revision,duration:timing && timing.revision===audio.revision?timing.duration:undefined };});
    return calls.length ? [{ id: card.id, name: card.title, suit: card.isDemo ? 'DEMO' : 'Tư liệu đã xuất bản', verse: calls[0].text, meaning: card.text, imageUrl: `/api/game-resources/files/${card.id}`, handImageUrl: mode==='binh_dinh'?`/api/game-resources/files/${card.id}`:handImage(card.id), isDemo: card.isDemo, calls }] : [];
  });
}
export interface FestivalPlaque {id:string; name:string; imageUrl:string; cardIds:string[];}
export function plaquesFromResources(resources:GameResource[],mode:GameMode,deck:BaiChoiCard[]):FestivalPlaque[] {
 return resources.filter(r=>r.mode===mode && r.kind==='plaque' && r.status==='published' && r.file && r.cardIds?.length===3 && r.cardIds.every(id=>deck.some(c=>c.id===id))).map(r=>({id:r.id,name:r.title,imageUrl:`/api/game-resources/files/${r.id}`,cardIds:r.cardIds!}));
}
export interface PlayerPlaque { chòiName: string; imageUrl?:string; plaqueName?:string; cards: { card: BaiChoiCard; matched: boolean }[]; }
export interface GameState {
  mode: GameMode;
  totalCalls: number;
  status: 'idle' | 'in_progress' | 'round_drawn' | 'player_won' | 'npc_won' | 'exhausted';
  currentChant: string;
  currentCard: BaiChoiCard | null;
  drawnCardsHistory: BaiChoiCard[];
  playerPlaque: PlayerPlaque;
  npcChòiPlaques: { name: string; matchedCount: number; total: number; cards?:BaiChoiCard[]; imageUrl?:string }[];
  winnerName: string | null;
  pendingClaim: boolean;
  feedback: string;
  rewardCollected: boolean;
}
function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(Math.random()*(i+1)); [result[i],result[j]] = [result[j],result[i]]; }
  return result;
}
export class BaiChoiGameEngine {
  private state: GameState;
  private availableDeck: BaiChoiCard[] = [];
  private preparedCall:BaiChoiCard|null=null;
  private npcHands: string[][] = [];
  private previousHand="";
  constructor(private onStateChange: (state: GameState) => void, private deck = BAI_CHOI_DECK, private mode: GameMode = 'hoi_an', private plaques:FestivalPlaque[] = []) {
    if (deck.length < 3 || new Set(deck.map(c=>c.id)).size !== deck.length) throw new Error('Cần ít nhất 3 quân khác nhau.');
    this.state = this.initial();
  }
  private initial(): GameState {
    return { mode:this.mode,totalCalls:this.deck.length,status:'idle', currentChant:'Nhận thẻ và chọn vị trí tham dự. Quy trình hiện tại là bản thử nghiệm nhập môn.', currentCard:null, drawnCardsHistory:[], playerPlaque:{ chòiName: this.mode === 'hoi_an' ? 'Vị trí Hội An' : 'Chòi Bình Định', cards:shuffle(this.deck).slice(0,3).map(card=>({card,matched:false})) }, npcChòiPlaques:['Bác Ba','Chị Tư','Cụ Cửu','Anh Bảy','Chị Mười','Bác Tám','Chị Năm','Chú Hai'].map(name=>({name,matchedCount:0,total:3})), winnerName:null, pendingClaim:false, feedback:'', rewardCollected:false };
  }
  public startNewGame(seatName?: string) {
    this.preparedCall=null;
    this.state = this.initial();
    const dealt = shuffle(this.deck);
    this.availableDeck = shuffle(this.deck);
    this.state.playerPlaque = { chòiName:seatName || this.state.playerPlaque.chòiName, cards:dealt.slice(0,3).map(card=>({card,matched:false})) };
    this.npcHands = this.state.npcChòiPlaques.map((_,i)=>Array.from({length:3},(_,j)=>dealt[((i+1)*3+j)%dealt.length].id));
    if(this.plaques.length && this.mode!=='binh_dinh') {
      const plaque=shuffle(this.plaques)[0];
      this.state.playerPlaque={chòiName:seatName || 'Chòi của bạn',plaqueName:plaque.name,imageUrl:plaque.imageUrl,cards:plaque.cardIds.map(id=>({card:this.deck.find(c=>c.id===id)!,matched:false}))};
      this.npcHands=this.state.npcChòiPlaques.map((npc)=>{const drawn=shuffle(this.plaques)[0];npc.imageUrl=drawn.imageUrl;return drawn.cardIds;});
    }
    if(this.mode==='binh_dinh'){
      // Gameplay combinations of real individual cards, not fabricated traditional plaque images.
      let cards=shuffle(this.deck).slice(0,3);
      const key=(items:BaiChoiCard[])=>items.map(c=>c.id).sort().join('|');
      if(key(cards)===this.previousHand&&this.deck.length>3){const other=shuffle(this.deck.filter(c=>!cards.some(x=>x.id===c.id)))[0];cards=[other,...cards.slice(1)];}
      this.previousHand=key(cards);
      const combinations:string[][]=[];
      for(let a=0;a<this.deck.length-2;a++)for(let b=a+1;b<this.deck.length-1;b++)for(let c=b+1;c<this.deck.length;c++){
        const hand=[this.deck[a],this.deck[b],this.deck[c]];if(key(hand)!==this.previousHand)combinations.push(hand.map(card=>card.id));
      }
      const npcPool=shuffle(combinations);this.npcHands=this.state.npcChòiPlaques.map((_,i)=>npcPool.length?npcPool[i%npcPool.length]:cards.map(c=>c.id));
      this.state.playerPlaque={chòiName:seatName||'Chòi của bạn',plaqueName:'Bộ ba quân trải nghiệm',cards:cards.map(card=>({card,matched:false}))};
    }
    this.state.npcChòiPlaques=this.state.npcChòiPlaques.map((npc,i)=>({...npc,cards:this.npcHands[i].map(id=>this.deck.find(c=>c.id===id)!)}));
    // Guided introductory pacing: random order, all available symbols heard,
    // with non-matching calls between matches; the final match closes the round.
    const ids=new Set(this.state.playerPlaque.cards.map(c=>c.card.id));
    const occupiedIds=new Set([...ids,...this.npcHands.flat()]);
    const playable=this.deck;
    this.state.totalCalls=playable.length;
    const hits=shuffle(playable.filter(c=>ids.has(c.id)));
    const misses=shuffle(playable.filter(c=>!ids.has(c.id)));
    const count=playable.length;
    const choices:number[][]=[];
    for(let a=0;a<count-2;a++)for(let b=a+1;b<count-1;b++){
      if(count>=5 ? b-a>1 && count-1-b>1 : !(b===a+1 && count-1===b+1))choices.push([a,b,count-1]);
    }
    const positions=choices.length?choices[Math.floor(Math.random()*choices.length)]:[0,1,2];
    const order=Array.from({length:count},(_,i)=>positions.includes(i)?hits.shift()!:misses.shift()!);
    this.availableDeck=(this.mode==='binh_dinh'?shuffle(this.deck):order).reverse();
    // Hội An: original Hương recording contains the opening and its first verse.
    // Play it once, continuously; keep the remaining randomized deck order.
    if(this.mode==='hoi_an'){
      const index=this.availableDeck.findIndex(c=>c.name.normalize('NFC')===(this.mode==='hoi_an'?'Hương':'Tứ Cẳng')&&!c.isDemo&&(c.audioUrl||c.calls?.some(call=>call.audioUrl)));
      if(index>=0)this.availableDeck.push(...this.availableDeck.splice(index,1));
    }
    this.state.status = 'in_progress';
    this.state.currentChant = 'Đã nhận thẻ gồm 3 quân cho lượt nhập môn. Chờ người Hiệu gọi rồi chủ động báo hiệu.';
    this.onStateChange(this.state);
  }
  public peekNextCard():BaiChoiCard|null {
    if(!['in_progress','round_drawn'].includes(this.state.status))return null;
    const original=this.availableDeck[this.availableDeck.length-1];if(!original)return null;
    if(this.preparedCall?.id===original.id)return this.preparedCall;
    const call=original.calls?.[Math.floor(Math.random()*original.calls.length)];
    return this.preparedCall={...original,verse:call?.text||original.verse,audioUrl:call?.audioUrl||original.audioUrl};
  }
  public drawNextCard(): {card:BaiChoiCard;playerCanMatch:boolean} | null {
    if (this.state.status !== 'in_progress') return null;
    const card=this.peekNextCard();
    if (!card) { this.state = {...this.state,status:'exhausted',feedback:'Đã hết lượt gọi. Kết thúc lượt trải nghiệm.'}; this.onStateChange(this.state); return null; }
    this.availableDeck.pop();this.preparedCall=null;
    const playerCanMatch = this.state.playerPlaque.cards.some(c=>c.card.id===card.id && !c.matched);
    this.state = {...this.state,status:'round_drawn',currentCard:card,currentChant:card.verse,drawnCardsHistory:[card,...this.state.drawnCardsHistory],pendingClaim:false,feedback:'Nghe câu thai và đối chiếu thẻ của mình.'};
    this.onStateChange(this.state); return {card,playerCanMatch};
  }
  public finishChant() {
    if(this.state.status!=='round_drawn'||this.state.pendingClaim)return false;
    this.state={...this.state,pendingClaim:true};this.onStateChange(this.state);return true;
  }
  public respondToCall(raiseSignal:boolean): {correct:boolean;finished:boolean;feedback:string} | null {
    if (this.state.status !== 'round_drawn' || !this.state.currentCard || !this.state.pendingClaim) return null;
    const id = this.state.currentCard.id;
    const hasCard = this.state.playerPlaque.cards.some(c=>c.card.id===id && !c.matched);
    const cards = this.state.playerPlaque.cards.map(c=>({...c,matched:c.matched || (raiseSignal && c.card.id===id)}));
    const remainingSlots = raiseSignal && hasCard ? 1 : 2;
    const eligible = this.state.npcChòiPlaques
      .map((npc,index)=>({npc,index}))
      .filter(({npc,index})=>npc.matchedCount<npc.total && (this.npcHands[index]||[]).includes(id))
      .sort((a,b)=>b.npc.matchedCount-a.npc.matchedCount);
    const recipients = new Set(eligible.slice(0,remainingSlots).map(item=>item.index));
    const npcs = this.state.npcChòiPlaques.map((npc,index)=>({
      ...npc, matchedCount:npc.matchedCount+(recipients.has(index)?1:0)
    }));
    const playerWon = cards.every(c=>c.matched);
    const npcWinner = npcs.find(n=>n.matchedCount===n.total);
    const status = playerWon ? 'player_won' : npcWinner ? 'npc_won' : this.availableDeck.length ? 'in_progress' : 'exhausted';
    const feedback = raiseSignal && hasCard ? `Người Hiệu ghi nhận ${this.state.currentCard.name}.` : raiseSignal ? 'Người Hiệu kiểm tra: quân vừa gọi không có trên thẻ của bạn.' : hasCard ? 'Bạn đã bỏ qua lượt có quân trên thẻ. Tiếp tục quan sát hội.' : 'Bạn tiếp tục lắng nghe; người dự hội đối chiếu thẻ.';
    this.state = {...this.state,status,playerPlaque:{...this.state.playerPlaque,cards},npcChòiPlaques:npcs,pendingClaim:false,winnerName:playerWon?this.state.playerPlaque.chòiName:npcWinner?.name || null,feedback};
    this.onStateChange(this.state); return {correct:raiseSignal===hasCard,finished:status!=='in_progress',feedback};
  }
  /** Continue resolves an eligible player match before leaving this call. Explicit decline stays separate. */
  public advanceCall(){
    const claimed=!!this.state.currentCard&&this.state.playerPlaque.cards.some(c=>c.card.id===this.state.currentCard!.id&&!c.matched);
    const result=this.respondToCall(claimed);
    return result?{...result,claimed}:null;
  }
  public collectReward() {
    if (!['player_won','npc_won','exhausted'].includes(this.state.status) || this.state.rewardCollected) return false;
    this.state = {...this.state,rewardCollected:true,feedback:this.state.status==='player_won'?FESTIVAL_REWARDS[this.mode].description:'Đã hoàn tất lượt trải nghiệm.'};
    this.onStateChange(this.state); return true;
  }
}

/** A named opening is a scored call, never a separate unscored recording. */
export function isScoringOpening(mode:GameMode,first:BaiChoiCard|null|undefined){
 return !!first?.audioUrl&&(mode==='binh_dinh'||first.name.normalize('NFC')==='Hương');
}
