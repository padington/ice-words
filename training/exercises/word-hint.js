'use strict';
// Same eligibility rule for the rink and the offline recording inventory.
const WordHint=(()=>{
  function word([prompt,answer,,meta]){
    // Do not replace listening, spelling fragments, tile assembly or player commands.
    if(meta?.spoken||meta?.skill==='listen'||[3,4,5].includes(meta?.kind))return;
    if(typeof answer!=='string'||!/^[a-z]+(?:'[a-z]+)?$/i.test(answer)||/[a-z]_|_[a-z]/i.test(prompt))return;
    if(!/[aeiouy]/i.test(answer)&&answer.toLowerCase()!=='tv')return;
    return answer.toLowerCase();
  }
  function mask(answer){
    const shown=Math.min(answer.length-1,answer.length>5?3:2);
    return answer.slice(0,shown)+answer.slice(shown).replace(/[a-z]/gi,'_');
  }
  return {word,mask};
})();
if(typeof module!=='undefined')module.exports=WordHint;
