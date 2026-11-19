import test from 'node:test';import assert from 'node:assert/strict';
import {initialStreetProgress,streetActivity} from './StreetActivities.ts';
test('shop inventory cannot go negative; crafted color survives until lantern release',()=>{
 let s={...initialStreetProgress};s=streetActivity(s,{type:'drink'});assert.equal(s.water,0);
 s=streetActivity(s,{type:'water'});s=streetActivity(s,{type:'drink'});assert.equal(s.drinks,1);assert.equal(s.water,0);
 s=streetActivity(s,{type:'color',color:'#4d9bcb'});for(let i=0;i<3;i++)s=streetActivity(s,{type:'craft'});
 assert.equal(s.lanterns,1);assert.equal(s.craftStep,0);assert.deepEqual(s.lanternColors,['#4d9bcb']);
 s=streetActivity(s,{type:'color',color:'#ed9f32'});assert.equal(s.lanternColors[0],'#4d9bcb');
 s=streetActivity(s,{type:'release'});s=streetActivity(s,{type:'release'});assert.equal(s.lanterns,0);assert.equal(s.lanternColors.length,0);
});
test('deliver only at target, never grant duplicate deliveries',()=>{
 let s=streetActivity({...initialStreetProgress},{type:'take',target:{id:'b',name:'Quán B',position:[10,0,1]}});
 s=streetActivity(s,{type:'deliver',shopId:'a'});assert.equal(s.delivered,0);assert.ok(s.delivery);
 s=streetActivity(s,{type:'deliver',shopId:'b'});assert.equal(s.delivered,1);assert.equal(s.delivery,null);
 s=streetActivity(s,{type:'deliver',shopId:'b'});assert.equal(s.delivered,1);
});
