import test from 'node:test';import assert from 'node:assert/strict';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {AnimatedSection,FadeInItem} from '../components/AnimatedSection.tsx';
test('long About content remains visible before any viewport observer callback',()=>{
 const markup=renderToStaticMarkup(React.createElement(AnimatedSection,{id:'ve-du-an',children:null},React.createElement(FadeInItem,null,React.createElement('article',{style:{minHeight:10000}},'Project content'))));
 assert.match(markup,/Project content/);assert.match(markup,/id="ve-du-an"/);assert.doesNotMatch(markup,/opacity:\s*0(?:;|")|visibility:\s*hidden|display:\s*none/);
});
test('content is rendered visibly when intersection observation is unavailable',()=>{
 const previous=(globalThis as any).IntersectionObserver;delete (globalThis as any).IntersectionObserver;
 try{const markup=renderToStaticMarkup(React.createElement(AnimatedSection,null,React.createElement(FadeInItem,null,'Read without scroll animation')));assert.match(markup,/Read without scroll animation/);assert.doesNotMatch(markup,/opacity:\s*0(?:;|")/);}finally{if(previous)(globalThis as any).IntersectionObserver=previous;}
});
