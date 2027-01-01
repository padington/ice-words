// Test the scripted shots and saves still used by old lessons, not a public friendly.
// Called inside page.evaluate; the fixture journal never touches a player's club.
module.exports=function scenarioPeriod(key){
  const saved=JSON.parse(localStorage.getItem(key));
  const pool=friendlyPool(topics);
  const cards=saved.ids.slice(0,5).map(taskId=>[pool[taskId][0],pool[taskId][1],pool[taskId][2],{taskId,kind:0}]);
  playCupPeriod({cards,saved,period:1,exit:()=>start(club.mode),onBreak(){},
    checkpoint(next){localStorage.setItem(key,JSON.stringify({...saved,...next}))}});
};
