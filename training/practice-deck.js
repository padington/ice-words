'use strict';
// Only the supplied deck state changes. The caller owns persistence and the UI.
const PracticeDeck=(()=>{
function newDeck(items,mixed,previous,shuffle,random){
  const ids=items.map((_,i)=>i);
  if(!mixed){
    if(!previous.length)return [...shuffle(ids.slice(0,7)),...shuffle(ids.slice(7))];
    // Advancing by at most N-14 keeps repeats 14 draws apart. For N=14
    // that freezes every position, so allow one place (13 draws apart).
    const advance=Math.max(1,ids.length-14);
    const next=previous.slice();
    for(let i=0;i<next.length-1;i++){
      const j=i+Math.floor(random()*Math.min(next.length-i,advance+1));
      [next[i],next[j]]=[next[j],next[i]];
    }
    if(next.length>1&&next.every((id,i)=>id===previous[i])){
      [next[0],next[1]]=[next[1],next[0]];
    }
    return next;
  }
  // Mixed topic: shuffle within difficulty bands, retaining the 3:1 ratio.
  const deck=[];
  for(let i=0;i<ids.length;i+=48){
    const band=ids.slice(i,i+48);
    const everyday=shuffle(band.filter(n=>n%4!==2));
    const rink=shuffle(band.filter(n=>n%4===2));
    while(rink.length)deck.push(everyday.pop(),everyday.pop(),rink.pop(),everyday.pop());
  }
  return deck;
}
function draw(items,mixed,decks,topic,size,shuffle,random=Math.random){
  let state=decks[topic];
  if(!state||state.length!==items.length)state=decks[topic]={length:items.length,remaining:[],previous:[]};
  const hand=[];
  while(hand.length<size){
    if(!state.remaining.length){
      state.remaining=newDeck(items,mixed,state.previous,shuffle,random);
      state.previous=state.remaining.slice();
    }
    hand.push(state.remaining.shift());
  }

  return hand.map(i=>items[i]);
}
return {draw};
})();
if(typeof module!=='undefined')module.exports=PracticeDeck;
