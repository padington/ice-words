'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {draw}=require('../training/exercises/practice-deck.js');
const context={};context.window=context;
require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../training/vocabulary/topics.js'),'utf8'),context);
const topics=context.window.topics;

test('practice: each refill changes order without bringing recent cards back into a hand',()=>{
  let seed=42;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const [topic,{items}] of topics.slice(0,-1).entries()){
    const decks={},seen=new Map(),n=items.length;
    let last;
    for(let round=0;round<100;round++){
      const hand=draw(items,false,decks,topic,n,a=>a.reverse(),random);
      assert.equal(new Set(hand).size,n);
      if(last)assert.notDeepEqual(hand,last);
      else assert.deepEqual(hand.slice(0,7),Array.from(items.slice(0,7)).reverse());
      hand.forEach((card,i)=>{
        const at=n*round+i;
        if(seen.has(card))assert.ok(at-seen.get(card)>=(n===14?13:14));
        seen.set(card,at);
      });
      last=hand;
    }
  }
});

test('practice: finish the saved tail before refilling even when random would reproduce the old order',()=>{
  const items=topics[6].items,previous=Array.from(items.keys());
  const saved={6:{length:14,previous,remaining:previous.slice(-3)}};
  const deal=state=>draw(items,false,state,6,8,a=>a,()=>0);
  const hand=deal(saved);
  assert.deepEqual(hand.slice(0,3),Array.from(items.slice(-3)));
  assert.equal(new Set(hand).size,8);
  assert.notDeepEqual(saved[6].previous,previous);
  const restored=JSON.parse(JSON.stringify(saved));
  assert.deepEqual(deal(restored),deal(saved));
});

test('practice: mixed deck keeps complete difficulty bands with three everyday cards per rink card',()=>{
  const topic=topics.length-1,items=topics[topic].items;
  const hand=draw(items,true,{},topic,items.length,a=>a.reverse());
  assert.equal(new Set(hand).size,items.length);
  hand.forEach((card,i)=>{
    const id=items.indexOf(card);
    assert.equal(Math.floor(id/48),Math.floor(i/48));
    assert.equal(id%4===2,i%4===2);
  });
});
