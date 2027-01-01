'use strict';
// One instance per dealt card. No rink, clock, DOM, persistence or scoring here.
// The comparison key can differ from the answer (e.g. selecting a picture by ear).
function openExercise([,target,,meta], saved={}, solution=target){
  const kind=meta?.kind||0;
  let typed=saved.typed||'', high=saved.high??typed.length;
  let wrong=Number(saved.wrong||0), hint=!!saved.hint;
  const snapshot=()=>({typed,high,wrong,hint});
  function input(action,value){
    if(typed.length===target.length)return null;
    let status=action;
    if(action==='hint')hint=true;
    else if(action==='erase'&&!kind)typed=typed.slice(0,-1);
    else if(action===(kind?'pick':'key')&&typeof value==='string'){
      const expected=!kind?target[typed.length]:kind===4?target.slice(typed.length).split(' ')[0]:solution;
      if(value.toLowerCase()!==expected.toLowerCase()){
        wrong++;status='wrong';
      }else{
        if(!kind)typed+=value.toLowerCase();
        else if(kind===4){
          typed+=expected;
          if(typed!==target)typed+=' ';
        }else typed=target;
        high=Math.max(typed.length,high);
        status=typed.length===target.length?'complete':'progress';
      }
    }else return null;
    const result=status==='complete'?{wrong,hint,clean:!wrong&&!hint}:null;
    return {status,typed,result};
  }
  return {input,snapshot,progress:()=>typed.length/target.length};
}
if(typeof module!=='undefined')module.exports={openExercise};
