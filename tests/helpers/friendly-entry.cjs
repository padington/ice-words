// Match fixtures start from a prepared rink. coach-paths and visual-gate cover the actual plaza route.
module.exports=async function enterFriendly(page){
  await page.evaluate(()=>showMatchHall());
  await page.click('#cupEnter');
};
