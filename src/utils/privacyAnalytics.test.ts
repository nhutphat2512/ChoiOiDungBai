import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {PrivacyChoice,ExperienceTracking} from '../experience/PrivacyChoice.tsx';
import {ANALYTICS_POLICY} from '../experience/types.ts';
import {publicContent,publicText} from './publicContent.ts';
test('presentation corrects legacy CMS Unicode text while preserving originals, URLs, citations and identifiers',()=>{
 const original={id:'legacy',title:'Chòi Ơi Đúng Bài'.normalize('NFD'),description:'Không gian diễn xướng',source:'Tên sách diễn xướng',image:'/Choi Oi Dung Bai.png'};
 assert.equal(publicContent({titleLine1:'CHÒI ƠI'}).titleLine1,'CHÒI OI');
 const out=publicContent(original);assert.equal(out.title,'Chòi Oi Đúng Bài');assert.equal(out.description,'không gian biểu diễn');assert.equal(out.source,original.source);assert.equal(out.image,original.image);assert.notEqual(original.title,out.title);assert.equal(publicText('CHÒI ƠI ĐÚNG BÀI'),'CHÒI OI ĐÚNG BÀI');
});
test('public authored UI and metadata contain the correct brand and no deprecated cultural term',()=>{
 const root=new URL('../',import.meta.url);const offenders:string[]=[];
 function scan(dir:URL){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const p=new URL(entry.name+(entry.isDirectory()?'/':''),dir);if(entry.isDirectory())scan(p);else if(/\.(tsx|ts|json)$/.test(entry.name)&&!entry.name.includes('.test.')&&!['publicContent.ts'].includes(entry.name)){const text=fs.readFileSync(p,'utf8').normalize('NFC');if(/chòi ơi đúng bài|diễn xướng/i.test(text))offenders.push(p.pathname);}}}
 scan(root);assert.deepEqual(offenders,[]);
 const html=fs.readFileSync(new URL('../../index.html',import.meta.url),'utf8');assert.match(html,/<title>Chòi Oi Đúng Bài \| Khám phá Bài Chòi<\/title>/);assert.match(html,/canonical.*www\.choioidungbai\.vn/);
});
test('consent is explicit/versioned; reload/tab event IDs deduplicate and withdrawal stops future sends',async()=>{
 const descriptors=new Map(['localStorage','sessionStorage','window','navigator','location','fetch'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const values=new Map<string,string>();const storage={getItem:(k:string)=>values.get(k)||null,setItem:(k:string,v:string)=>values.set(k,v),removeItem:(k:string)=>values.delete(k)};
 const calls:any[]=[];
 for(const [k,v] of Object.entries({localStorage:storage,sessionStorage:storage,window:{dispatchEvent(){}},navigator:{userAgent:'Firefox',webdriver:false},location:{pathname:'/'},fetch:async(url:string,init:any)=>{calls.push({url,body:init?.body?JSON.parse(init.body):null});return Response.json(url.endsWith('/config')?{analyticsEnabled:true,policy:ANALYTICS_POLICY}:{success:true});}}))Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});
 try{
  const a=await import('../experience/analytics.ts');await a.trackExperience('page_view');assert.equal(calls.length,0);
  storage.setItem('choioi.analytics.choice.v1',JSON.stringify({allowed:true,policy:'old'}));await a.trackExperience('page_view');assert.equal(calls.length,0);
  await a.chooseAnalytics(true);await a.trackExperience('page_view');await a.trackExperience('page_view');
  const events=calls.filter(c=>c.url.endsWith('/analytics'));assert.equal(events.length,2);assert.equal(events[0].body.eventId,events[1].body.eventId);assert.equal(events[0].body.sessionId,events[1].body.sessionId);assert.equal(events[0].body.policy,ANALYTICS_POLICY);assert.deepEqual(Object.keys(events[0].body).sort(),['consent','event','eventId','map','mode','policy','sessionId','visitorId']);
  await a.chooseAnalytics(false);const n=calls.length;await a.trackExperience('game_start');assert.equal(calls.length,n);assert.equal(storage.getItem('choioi.analytics.visitor.v1'),null);assert.equal(a.analyticsChoice(),false);
 }finally{for(const [k,d]of descriptors)if(d)Object.defineProperty(globalThis,k,d);else delete (globalThis as any)[k];}
});

test('privacy is an explicit standalone page; public tracking lifecycle has no visible controls',()=>{
 assert.equal(renderToStaticMarkup(React.createElement(ExperienceTracking)),'');const page=renderToStaticMarkup(React.createElement(PrivacyChoice));assert.match(page,/Chính sách quyền riêng tư/);assert.match(page,/Từ chối \/ rút đồng ý/);assert.doesNotMatch(page,/aria-modal|role="dialog"|Quyền riêng tư &amp; thống kê/);
 const footer=fs.readFileSync(new URL('../components/Footer.tsx',import.meta.url),'utf8');assert.match(footer,/href="\/quyen-rieng-tu"/);const app=fs.readFileSync(new URL('../App.tsx',import.meta.url),'utf8');assert.match(app,/=== "\/quyen-rieng-tu"/);assert.equal(app.match(/<PrivacyChoice \/>/g)?.length,1);
 const css=fs.readFileSync(new URL('../experience/experience.css',import.meta.url),'utf8');assert.doesNotMatch(css,/\.privacy-choice\{/);
 const firebase=fs.readFileSync(new URL('../lib/firebase.ts',import.meta.url),'utf8');assert.doesNotMatch(firebase,/void testConnection|console\.error\([^\n]*JSON\.stringify/);assert.match(firebase,/function initializeAdminCloud/);
 const context=fs.readFileSync(new URL('../context/AppContext.tsx',import.meta.url),'utf8');assert.match(context,/if\(!isAdmin\)\{setCloudUser\(null\);return;\}/);
});
