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
