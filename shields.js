// Shared by hulls, remote screens, mirrors and hit-count shields.
// Capacity and hit size must use the same unit (HP, boost, or charges).
// Owners control geometry, cooldowns and effects. Only absorbed damage is
// spent. A penetrating hit carries the remainder in original damage units.
export function bypassesShield(type){
  return type==='kinetic';
}
export function damageType(shot){
  if(shot?.kinetic||shot?.damageType==='kinetic')return 'kinetic';
  if(shot?.damageType)return shot.damageType;
  if(shot?.ballistic||shot?.gun!=null||shot?.missile)return 'ballistic';
  if(shot?.emitter||shot?.beam||shot?.plasma)return 'energy';
}
export function shieldCost(type){
  if(bypassesShield(type))return 0;
  return type==='energy'||type==='ballistic'?2:1;
}
export function shieldHit(capacity,damage,type,limit=damage){
  capacity=Math.max(0,capacity??0);
  const rate=shieldCost(type);
  const spent=rate?Math.min(capacity,rate*Math.min(limit,damage)):0;
  const absorbed=rate?spent/rate:0;
  return {left:capacity-spent,remaining:damage-absorbed,spent,absorbed,
    broken:spent>0&&spent===capacity};
}
export function drainShield(owner,key,damage,type,limit){
  const hit=shieldHit(owner[key],damage,type,limit);
  if(hit.spent)owner[key]=hit.left;
  return hit;
}
export function rechargeShield(owner,key,capacity,gain){
  if(owner[key]<capacity)owner[key]=Math.min(capacity,owner[key]+gain);
}
