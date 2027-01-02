// Distances in arena pixels. The same values drive the workshop, automatic
// trigger and the distance a shot can travel, even after a turn or a hit.
export const reach=Object.freeze({
  arcPulse:150, auraPulse:175, repulsor:180, tether:215, sonicPulse:220, emp:420,
  ionLaser:380, photonBomb:730, plasmaMissile:900, particleGun:660, specialBeam:810, fluxOrb:960
});
export const emitters=['ionLaser','fluxOrb','arcPulse','sonicPulse','auraPulse','particleGun','plasmaMissile','photonBomb'];
export const auraRadius=(rank=0,glitch=false)=>reach.auraPulse+35*rank-(glitch?20:0);
export const forkRange=rank=>340+120*rank;

export function shotRange(b){
  if(b.plasma||b.megaCannon||b.emitter==='plasmaGun')return reach.fluxOrb;
  if(b.repulsor)return reach.repulsor;
  if(b.sonic)return reach.sonicPulse;
  return reach[b.emitter]??(b.arc?reach.arcPulse:reach.ionLaser);
}

// Give plasma its upward bend without making a distant stationary target
// impossible to hit. Aim lower to compensate for lift during the flight.
export const plasmaLift=.009;
export function plasmaAim(angle,distance,speed){
  const x=distance*Math.cos(angle),y=distance*Math.sin(angle);
  let frames=distance/speed,dy=y;
  for(let i=0;i<4;i++){
    dy=y+plasmaLift*frames*(frames+1)/2;
    frames=Math.hypot(x,dy)/speed;
  }
  return Math.atan2(dy,x);
}

// A distant priority target must not suppress a closer ship the pilot can hit.
export function autoReach(r,p,t){
  const k=r.kit;
  if(k?.id!==1)return Infinity;
  if(p.voltronMode)return k.ultimate?.n>=2?reach.fluxOrb:reach.ionLaser;
  if(r.empUntil>t)return reach.ionLaser;
  let limit=reach.ionLaser;
  if(r.specialBeam&&(k.cannon?.fire>t||!(k.cannonReady>t)))limit=reach.specialBeam;
  if(p.megaCannonLevel&&!p.megaShotCooldown)return reach.fluxOrb;
  for(const m of k.mounts){
    if(!(m.readyAt>t))limit=Math.max(limit,reach[emitters[m.i]]);
  }
  if(k.rods)for(const q of k.rods){
    const gap=Math.hypot(p.x-q.x,p.y-q.y);
    if(gap<=reach.arcPulse)limit=Math.max(limit,gap+forkRange(k.mods[10]));
  }
  return limit;
}
