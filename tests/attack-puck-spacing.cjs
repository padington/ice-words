// #90. Run from the repository root: node --test tests/attack-puck-spacing.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const ctx={Math};ctx.window=ctx;
for(const file of ['hockey/modes/attack.js','graphics/rink/visuals.js','hockey/motion/puck-moves.js']){
  runInNewContext(readFileSync(require.resolve('../'+file),'utf8'),ctx,{filename:file});
}
const {Attack,visuals,PuckMoves}=ctx.window;
const tickets=[ // seed, last, previous, finisher, force, hold, carrier jersey, teammate jersey
  [3356988923,0,2,4,-1,2,2,4],
  [1193682830,8,2,2,-1,3,4,2],
  [1430971652,3,5,4,-1,1,2,1],
  [2848782404,8,2,1,-1,3,1,2],
  [7635,-1,0,0,3,6,4,2],
];
function billboard(point){
  const [x,y]=visuals.project(...point);
  return {x,y,scale:y-visuals.project(...point,1)[1]};
}
// Target skin envelope versus the two skates in skaterKit, in projected units.
function clear(disk,foot){
  for(const [x,y] of [[-17,-1],[12,2]]){
    const dx=disk.x-foot.x-x*foot.scale,dy=disk.y-foot.y-y*foot.scale;
    const gapX=Math.max(0,-9*foot.scale-dx,dx-15*foot.scale);
    const gapY=Math.max(0,-24*foot.scale-dy,dy-4*foot.scale);
    if(Math.hypot(gapX/(15.1*disk.scale),gapY/(10.4*disk.scale))<1)return false;
  }
  return true;
}
for(const [seed,last,previous,finisher,force,h,owner,other] of tickets){
  test(`#90: seed ${seed}, hold ${h}, #${owner} keeps the puck clear of #${other}`,()=>{
    const ticket={version:2,seed,last,previous,finisher,force};
    const g=Attack.generate(-1,ticket),i=g.carriers[h],j=g.numbers.indexOf(other);
    assert.equal(g.numbers[i],owner);
    assert.equal(g.turns[h-1].to,i);
    assert.equal(g.turns[h].from,i);
    assert.ok(j>=0&&j<g.paths.length&&j!==i);
    const restored=Attack.generate(-1,JSON.parse(JSON.stringify(ticket)));
    assert.deepEqual(restored.rush,g.rush);
    assert.deepEqual(restored.turns,g.turns);
    const at=t=>billboard(Attack.contact(g.paths[i](t)));
    const catchAt=g.turns[h-1].b;
    assert.ok(clear(at(catchAt),billboard(g.paths[j](catchAt))),'at catch');
    const disk=at(g.holds[h]),foot=billboard(g.rush[h][j]);
    assert.ok(clear(disk,foot),'at rest');
    // Preserve the actual disk scale after projection. The last letter releases
    // the pass/shot, so only the first five letters have touch animations.
    for(const kind of ['short','long','cross']){
      const final=h===g.turns.length-1;
      if(final&&kind==='long')continue;
      let from={x:0,y:0},puck={x:44,y:11};
      for(let n=1;n<6;n++){
        const side=n%2?1:-1,to={x:(final?16:28)*n/6,y:side*4};
        const {frames}=PuckMoves.clip({kind,from,puck,to,side,reach:50,
          lane:kind==='cross'?side*10:0,nextSide:kind==='cross'?-side:0});
        for(const {t,px,py} of frames){
          const p={x:disk.x+(px-44)*disk.scale,y:disk.y+(py-11)*disk.scale,scale:disk.scale};
          assert.ok(clear(p,foot),`${kind}, letter ${n}, phase ${t}`);
        }
        from=to;puck={x:frames.at(-1).px,y:frames.at(-1).py};
      }
    }
  });
}

test('full-size attacks keep projected faces apart at prompts and clear the home crease',()=>{
  for(const i of [...Array.from({length:90},(_,i)=>i),544,714,716]){
    const g=Attack.generate(-1,{force:i%9,seed:1342671*i,version:2,last:-1,previous:0,finisher:0});
    for(const t of g.holds){
      const heads=[];
      for(const path of [...g.paths,...g.defense]){
        const [x,y]=path(t);
        assert.ok(x>145,'home goal clearance');
        const left=heads.length>=g.paths.length||(g.wrap&&heads.length===0&&t>=g.wrap.peak);
        const [u,v]=visuals.project(x+(left?-6:6),y,55);
        for(const [a,b] of heads)assert.ok(Math.hypot(u-a,v-b)>40,`faces: ${i} at ${t}`);
        heads.push([u,v]);
      }
    }
  }
});
