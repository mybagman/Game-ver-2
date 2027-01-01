// Stock is measured in full magazines, so a siege box holds one shell.
export function arm(i,capacity){
  return {i,capacity,ammo:capacity,spares:i===0?Infinity:2,reload:0,wait:0,heat:0,vent:0};
}
// The siege railgun and Crossfire share the same shell, range, wake and
// ammunition upgrades. The auxiliary pair has its own yield and cadence.
export function siegeShell(mods,fused){
  const blast=fused||mods[3]>0;
  return {gun:5,gunSound:'siegeGun',heavy:true,size:8,color:'#fff6bc',
    pierces:3+(mods[2]||0),frags:mods[4]||0,plasma:blast,
    aoeRadius:blast?38+12*(mods[3]||0)+18*(mods[5]||0):0};
}
export function supply(k){
  let added=0;
  for(const m of k.mounts){
    if(m.i===0||m.spares>=2)continue;
    m.spares++;added++;
    if(!m.ammo&&!m.reload){m.reload=m.duration;}
  }
  return added;
}
export function finishReload(m){
  m.reload=m.wait=0;
  if(m.i===0)m.ammo=m.capacity;
  else if(m.spares>0){m.spares--;m.ammo=m.capacity;}
}
export function cool(m){
  if(m.vent>0)m.vent--;
  m.heat=Math.max(0,m.heat-(m.vent||m.reload?2:.34));
}
export function recoil(m){
  m.heat=Math.min(100,m.heat+[3.3,2.4,10,8,24,36][m.i]);
  if(m.heat>=100)m.vent=45;
  return Math.max(0,m.heat-65)*.001*Math.sin(m.ammo*2.4);
}

// Use distance travelled rather than elapsed time so slow fields don't
// consume range. Only the first two stages have atmospheric drift.
const ranges=[1.03,.98,.72,1.12,1.16,1.35];
export function flight(b,speed,wave,span,frame){
  const step=Math.sqrt(b.dx*b.dx+b.dy*b.dy)*speed;
  const range=span*ranges[b.gun];
  b.travel=(b.travel||0)+step;
  if(b.travel>range)return false;
  if(wave<2){
    const drag=1-.0025*speed;
    const drift=b.stabilized ? .9*speed : speed;
    b.dx=b.dx*drag+.006*drift*Math.sin(frame/140);
    b.dy=b.dy*drag+.008*drift;
    b.damage*=drag;
  }
  if(!b.spent&&b.travel>.72*range){
    b.spent=true;b.damage*=.86;
    if(b.pierces>0)b.pierces--;
  }
  return true;
}

// Five ranks per band. Utility, hull and Glitch purchases carry no weight.
export function flankSpeed(k,r,p){
  const load=k.mounts.length-1+k.mods.reduce((n,v)=>n+v,0)+p.megaCannonLevel+
    r.twin+r.triple+r.quad+r.seeker+r.arc+r.plasma+r.repulsor+r.velocity+
    r.crossfire+r.rear+r.gun+r.rapid;
  return load<=5?1:load<=10?.95:load<=15?.90:.80;
}
