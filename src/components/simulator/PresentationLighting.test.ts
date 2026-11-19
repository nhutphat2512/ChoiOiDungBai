import test from 'node:test';import assert from 'node:assert/strict';
import {lightingHour,nightBlend} from './PresentationLighting.ts';
test('lighting presets actually select a time and night blend remains bounded',()=>{assert.equal(lightingHour('night',480),21);assert.equal(lightingHour('sunset',480),17.5);assert.equal(lightingHour('auto',480),8);assert.equal(nightBlend(12),0);assert.equal(nightBlend(21),1);for(let h=0;h<=24;h+=.1)assert.ok(nightBlend(h)>=0&&nightBlend(h)<=1);});
