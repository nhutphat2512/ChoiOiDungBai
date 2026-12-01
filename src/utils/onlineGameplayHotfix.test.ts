import test from 'node:test';import assert from 'node:assert/strict';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import fs from 'node:fs';
import {OnlineGameHud} from '../multiplayer/OnlineGameHud.tsx';import {fullscreenRoot} from '../components/simulator/fullscreenRoot.ts';
test('three named cards, flags and claim controls always render; backend phase gates the button',()=>{
 const view:any={selfId:'one',hostId:'one',members:[{id:'one',bot:false}],cards:['A','B','C'].map(id=>({id,name:'Quân '+id,handImageUrl:'/card-'+id+'.png'})),game:{status:'playing',winners:[],hands:{one:{ids:['A','B','C'],matched:[]}},call:{id:'call',phase:'preparing',ready:[],claims:[],card:{id:'A'},claimUntil:99999}}};
 const render=()=>renderToStaticMarkup(React.createElement(OnlineGameHud,{online:{view,client:{serverTime:()=>1000,audioStatus:''} as any},busy:false,action:async()=>{}}));
 let html=render();assert.equal((html.match(/<img/g)||[]).length,3);for(const n of ['Quân A','Quân B','Quân C','Báo trúng','0/3 cờ'])assert.ok(html.includes(n));assert.match(html, /class="mp-claim" disabled/);
 view.game.call.phase='claim';html=render();assert.doesNotMatch(html,/class="mp-claim" disabled/);view.game.call.claims=['one'];assert.match(render(),/Đã báo trúng/);
});
test('fullscreen selects common game root containing sibling HUD, without invoking game reset',()=>{
 const root={} as HTMLElement,child={closest:(selector:string)=>{assert.equal(selector,'[data-game-root]');return root;}} as HTMLElement;
 assert.equal(fullscreenRoot(child),root);const solo={closest:()=>null} as any;assert.equal(fullscreenRoot(solo),solo);
 const source=fs.readFileSync(new URL('../components/simulator/BaiChoiSimulator.tsx',import.meta.url),'utf8');assert.match(source,/fullscreenRoot\(containerRef.current\)/);assert.match(source,/button disabled className="game-subtitles-pending"/);assert.match(source,/Đang triển khai/);assert.doesNotMatch(source,/disabled=\{!captionAvailable\}/);
});

test('normal preparation has no repeated ready prompt; a real audio failure alone offers retry',()=>{
 const client:any={serverTime:()=>1000,audioStatus:'Đang tải audio',audioNeedsRetry:false};
 const view:any={mode:'hoi_an',selfId:'one',hostId:'one',members:[{id:'one',bot:false}],cards:[],game:{status:'playing',winners:[],hands:{one:{ids:['a'],matched:[]}},call:{phase:'preparing',ready:[],claims:[],card:{id:'a'}}}};
 const render=()=>renderToStaticMarkup(React.createElement(OnlineGameHud,{online:{view,client},busy:false,action:async()=>{}}));
 assert.doesNotMatch(render(),/Thử lại âm thanh|Sẵn sàng nghe/);
 client.audioNeedsRetry=true;assert.match(render(),/Thử lại âm thanh/);
 view.game.status='finished';view.game.winners=['one'];view.game.rewarded=true;view.game.call.phase='resolved';
 assert.match(render(),/Trao đèn lồng lưu niệm/);assert.doesNotMatch(render(),/>Trao thưởng<|chờ cả phòng/);
 view.mode='binh_dinh';assert.match(render(),/Dâng thưởng tại chòi/);
});
