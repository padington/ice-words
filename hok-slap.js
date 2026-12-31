// Time mapping only. All joint poses are shared with Attack and the workshop.
window.HokSlap=(()=>{
  'use strict';
  const release=.48;
  function bind(actor,disk,dir,short=false){
    const rig=SlapShot.bind(actor,disk,dir,.85);
    function sample(t){
      // In reduced motion show the strike alone, not a compressed wind-up.
      if(short){rig.sample(t===release?76:8);return}
      const f=t<=.32 ? 8+43*t/.32 : t<=.38 ? 51+11*(t-.32)/.06 :
        t<=release ? 62+14*(t-.38)/(release-.38) : 76+48*(t-release)/(1-release);
      rig.sample(f);
    }
    return {sample,restore:rig.restore,limit:short?1:.64};
  }
  return {bind,release};
})();
