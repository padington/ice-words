'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const sampler=require('../hockey/motion/solo-sampler.js');
const near=(got,want)=>assert.ok(Math.abs(got-want)<1e-8,`${got} != ${want}`);

// Numeric checkpoints from solo.frame in 9b07def, independent of the new
// wrapper. Order: skater XY, rubber XY, lean, fake, transfer, weight, plant.
const original=[
  ['arc',1.39,[547.16,134,599.241765666,140.588609092,-.228279883,0,0,-.138652905,-.509041416]],
  ['pace',1.26,[534.004,185,581.111124307,202.893575122,-1.218145989,0,0,.090976091,.63742399]],
  ['fake',1.21,[539.24,173.593983726,588.546964746,186.439192227,-.974516791,1,0,.519198246,-.917754626]],
  ['fake',1.43,[548.92,156.416,609.48241404,152.573064384,.437644676,0,1,.518096508,-.790155012]],
  ['board',1.45,[549.8,142.906322714,601.537145987,133.285567905,0,0,0,-.605771955,-.891006524]]
];
for(const [variant,p,expected] of original)test(`original ${variant} phase ${p}`,()=>{
  const sample=sampler.sample(variant,p);
  ['x','y','px','py','lean','fake','transfer','weight','plant'].forEach((field,i)=>near(sample[field],expected[i]));
});

test('the dummy and transfer move the grip, not the rubber; local clock drives the legs',()=>{
  const feint=sampler.sample('fake',1.21,{t:.25,beats:2,side:-1});
  near(feint.tip.x,44.11107336956527);near(feint.tip.y,2.4921875);
  near(feint.skate.contact,1);near(feint.skate.lift,.5);near(feint.skate.lean,0);
  const transfer=sampler.sample('fake',1.43);
  const loaded=sampler.sample('fake',1.43,{t:.5,shot:true});
  near(loaded.tip.x,transfer.tip.x-4);near(loaded.tip.y,transfer.tip.y+5);
  assert.deepEqual([loaded.px,loaded.py],[transfer.px,transfer.py]);
  assert.equal(sampler.sample('fake',1.57).edge,8);
  assert.equal(sampler.sample('pace',1.57).edge,0);
});

test('all four finishes retain the release contact and keeper reset',()=>{
  for(const variant of ['arc','pace','fake','board']){
    const p=sampler.phase(variant,3,3);
    const {x,y,px,py,weight,plant,keeper,tip}=sampler.sample(variant,p,{shot:true});
    assert.deepEqual([x,y,px,py],[574,155,629,159]);
    near(weight,0);near(plant,0);
    assert.equal(keeper.body,'translate(0px,0px) rotate(0deg)');
    const {project,depth}=require('../graphics/rink/visuals.js');
    const [u,v]=project(px,py),[a,b]=project(x,y);
    near(a+(tip.x+7)*depth(y),u);near(b+(tip.y+3)*depth(y),v);
  }
});

test('original bank: free between the eighths, exactly one board hit, then carry',()=>{
  const bank=sampler.bankPath(.1,.9);
  near(bank.hitX,382.0412668761145);
  for(const [t,p,x,y] of [[.125,.17703125,251.86102944298207,137.32975893675547],
      [.5,.5,382.0412668761145,260],[.875,.82296875,512.2215043092468,137.32975893675547]]){
    const bankFrame=bank.sample(t);assert.ok(bankFrame.free);
    const s=sampler.sample('board',bankFrame.p,{t,bankFrame});
    near(bankFrame.p,p);near(s.px,x);near(s.py,y);
  }
  for(const t of [0,1]){
    const bankFrame=bank.sample(t);assert.ok(!bankFrame.free);
    const s=sampler.sample('board',bankFrame.p,{t,bankFrame});
    const r=sampler.route('board',bankFrame.p);
    near(s.px,r.px);near(s.py,r.py);
  }
});
