import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
test('removed drink and paper delivery activities have no runtime entry points',()=>{
 for(const name of ['ShopActivities.tsx','StreetActivities.ts'])assert.equal(existsSync(new URL(name,import.meta.url)),false);
 for(const name of ['BaiChoiSimulator.tsx','HoiAnWorld.ts','Neighbourhood.ts']){
  const source=readFileSync(new URL(name,import.meta.url),'utf8');
  assert.doesNotMatch(source,/tea_stall|handleStreetAction|streetProgress|setDeliveryMarker|serveAtShop/);
 }
 const simulator=readFileSync(new URL('BaiChoiSimulator.tsx',import.meta.url),'utf8');
 assert.match(simulator,/releaseFestivalLantern/);assert.match(simulator,/playLanternRelease/);
 assert.match(simulator,/THREE\.PCFShadowMap/);assert.doesNotMatch(simulator,/PCFSoftShadowMap/);
});
