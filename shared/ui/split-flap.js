// Shared by the spelling board and the results. The text node is the live
// value. Decorative half-cards never duplicate it for assistive technology.
window.SplitFlap=(()=>{
  function create(kind=''){
    const tile=document.createElement(kind?'span':'div');
    tile.className=kind?'flap '+kind:'flap';
    tile.append(document.createTextNode(''));
    return tile;
  }
  function leaf(side,value){
    const card=document.createElement('i');
    card.className='flap-leaf '+side;
    card.setAttribute('aria-hidden','true');
    card.dataset.face=value;
    return card;
  }
  function set(tile,value,animate=true){
    const label=tile.firstChild,old=label.data;
    if(old===value)return;
    label.data=value;
    if(!animate||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
      tile.replaceChildren(label);
      tile.classList.remove('turning');
      return;
    }
    // More than one leaf may be in flight. Earlier tops fold over later
    // ones, while later bottoms land on top of the preceding ones.
    if(!tile.childElementCount){
      tile.dataset.lower=old;
      tile.classList.add('turning');
    }
    const top=leaf('closing',old),bottom=leaf('opening',value);
    label.after(top);
    tile.append(bottom);
    function settle(){
      if(bottom.parentNode!==tile)return;
      tile.dataset.lower=value;
      top.remove();bottom.remove();
      if(!tile.childElementCount)tile.classList.remove('turning');
    }
    bottom.addEventListener('animationend',settle);
    bottom.addEventListener('animationcancel',settle);
  }
  return {create,set};
})();
