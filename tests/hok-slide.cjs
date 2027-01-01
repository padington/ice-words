'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const slide = require('../hockey/match/hok-slide.js');
const {hokFlow} = require('../hockey/match/hok-flow.js');

function scene(direction,side) {
  const id=direction===1?31:1, x=id===1?94:706;
  const [a,b]=direction===1?[9,4]:[8,5];
  const passer={puck:{owner:a,anchor:'blade'},players:{[a]:[400,140-side*50]}};
  const pass={kind:'pass',puck:{owner:b,anchor:'blade'},players:{[b]:[450,140+side*50]}};
  const shot={kind:'shot',direction,players:{1:[94,140],31:[706,140]},slide:slide.pass(passer,pass)};
  const save={kind:'save',direction:-direction,players:{[id]:[x,side===1?134:168]},puck:{owner:null}};
  return {id,x,passer,pass,shot,save};
}

test('slide: only a completed cross-slot pass arms the shot; a neutral shot stays untouched',()=>{
  const {passer,pass,shot,save,id}=scene(1,1);
  for(const kind of ['carry','intercept','draw','fake','save']) assert.equal(slide.pass(passer,{...pass,kind}),0);
  for(const y of [80,120,140]) assert.equal(slide.pass(passer,{...pass,players:{4:[450,y]}}),0);
  assert.equal(slide.pass(passer,{...pass,puck:{owner:8,anchor:'blade'}}),0);
  assert.equal(slide.pass({...passer,players:{9:[400,135]}},{...pass,players:{4:[450,149]}}),0);
  for(const sign of [undefined,0,2]) {
    const neutral={...shot,slide:sign};
    assert.equal(slide.track(neutral),neutral);
    assert.equal(slide.path(neutral,save,id,.5),null);
  }
});

for(const direction of [-1,1]) for(const side of [-1,1]) {
  test(`slide: direction ${direction}, cross ${side}: same read before every outcome`,()=>{
    const {shot,id,save,x}=scene(direction,side);
    const from=slide.track(shot);
    assert.equal(shot.slide,side);
    assert.deepEqual(shot.players[id],[x,140]);
    assert.deepEqual(slide.track(JSON.parse(JSON.stringify(shot))),from);
    assert.equal(slide.path(from,save,id===1?31:1,.3),null);
    assert.equal(slide.path(from,{...save,launch:{}},id,.3),null);
    assert.equal(slide.path(from,from,id,.3),null);
    const at=t=>slide.path(from,save,id,t);
    assert.deepEqual(at(0),from.players[id]);
    assert.deepEqual(at(1),save.players[id]);
    assert.equal(at(slide.impact)[1]-at(0)[1],44*side);
    let prev=at(0);
    for(let n=0;n<=100;n++) {
      const t=n/100, p=at(t);
      assert.ok(Math.abs(p[0]-x)<=3 && p[1]>=118 && p[1]<=176);
      assert.ok(Math.hypot(prev[0]-p[0],prev[1]-p[1])<2);
      if(t<=slide.impact) {
        assert.ok((p[1]-prev[1])*side>=0);
        for(const kind of ['save','goal','post','miss']) {
          const blind={kind,get players(){throw Error('read future positions')},get puck(){throw Error('read future puck')}};
          assert.deepEqual(slide.path(from,blind,id,t),p);
        }
      }
      prev=p;
    }
  });
}

// Exercise actual gameplay destinations and the same projection and puck sampler
// as cup-ice. SVG joint coordinates are measured separately in hok-save-live.
test('slide: projected glove and pad contacts stay in the mouth for both goals',()=>{
  const ctx={window:{}};
  for(const file of ['graphics/rink/visuals','hockey/engine/puck-engine','hockey/match/hok-save']) {
    vm.runInNewContext(fs.readFileSync(require.resolve(`../${file}.js`),'utf8'),ctx);
  }
  const {visuals,PuckEngine}=ctx.window;
  const savePose=vm.runInNewContext('HokSave.pose',ctx);
  for(const direction of [-1,1]) for(const side of [-1,1]) for(const mode of ['pad','catch']) {
    const {shot,id,save}=scene(direction,side);
    const from=slide.track(shot), joints={body:{style:{}},mitt:{style:{}},'right-pad':{style:{}}};
    const caught=mode==='catch';
    if(caught) save.puck={owner:id,anchor:'mitt'};
    function contact(t) {
      savePose(joints,t,mode);
      const [x,y]=slide.path(from,save,id,t);
      const [px,py,ox,oy]=caught?[31,-15,20,-23]:[12,-5,13,-13];
      const transform=j=>j.style.transform.match(/-?[\d.]+/g)?.map(Number)||[0,0,0];
      const [bx,by]=transform(joints.body), [dx,dy,a]=transform(caught?joints.mitt:joints['right-pad']);
      const c=Math.cos(a*Math.PI/180), s=Math.sin(a*Math.PI/180);
      return visuals.contact(x,y,-direction*(bx+dx+ox+(px-ox)*c-(py-oy)*s),
        by+dy+oy+(px-ox)*s+(py-oy)*c,.88);
    }
    const end=contact(slide.impact);
    assert.ok(end[1]>92 && end[1]<188);
    assert.ok(direction===1 ? end[0]>654 && end[0]<706 : end[0]<146 && end[0]>94);
    contact(0);
    const puck=PuckEngine.sample([direction===1?654:146,140+15*side],end,1,'block');
    assert.deepEqual([puck.x,puck.y],[...contact(slide.impact)]);
    assert.equal(puck.phase,'save');
  }
});

test('slide: actual passes produce both signs and both teams without consulting finish()',()=>{
  const flow=hokFlow(), seen=new Set();
  for(const wrong of [false,true]) for(let seed=1;seed<=100 && seen.size<4;seed++) {
    let s=flow.open(1,{home:0,away:0},seed), sign=0;
    for(let index=0;index<10;index++) {
      const {frames,next}=flow.complete(s,{period:1,index,wrong,hint:false});
      const frame=frames[0];
      if(frame.kind==='shot') {
        if(sign) seen.add(`${frame.direction}:${sign}`);
        break;
      }
      sign=slide.pass(s.ice,frame);
      s=next;
    }
  }
  assert.equal(seen.size,4);
});
