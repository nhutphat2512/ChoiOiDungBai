import test from 'node:test';import assert from 'node:assert/strict';import {AvatarGenderSelector} from './AvatarGenderSelector.tsx';
test('exactly one gender is pressed and gold; click updates controlled choice immediately in both directions',()=>{
 let value:'male'|'female'='male';const render=()=>AvatarGenderSelector({value,onChange:next=>{value=next;}});
 const buttons=()=>render().props.children[1];
 for(const index of [1,0,1]){
  const before=buttons();assert.equal(before.filter((b:any)=>b.props['aria-pressed']).length,1);
  before[index].props.onClick();const after=buttons();assert.equal(value,index===0?'male':'female');
  assert.equal(after[index].props['aria-pressed'],true);assert.match(after[index].props.className,/bg-\[#F5D76E\]/);
  assert.equal(after[1-index].props['aria-pressed'],false);assert.doesNotMatch(after[1-index].props.className,/bg-\[#F5D76E\]/);
  assert.match(after[index].props.className,/focus-visible:ring-2/);assert.equal(after[index].props.type,'button');
 }
});
