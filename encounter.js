// Boss entries use simulation ticks. The pilot keeps steering and firing.
import * as s from './state.js';
import {sfx} from './sound.js';

const flight=46,protection=120;
const bound=(x,max)=>Math.max(22,Math.min(max-22,x));

export function approachBoss(){
  const {run:r,player:p,goldStar:g,canvas:{width:w,height:h}}=s;
  if(p.health<=0)return;
  s.clearLightning();s.clearBullets();
  for(const group of [s.homingMissiles,s.railGunShots,s.empProjectiles,s.megatonneBombs,
    s.lightningStrikes,s.reflectionEffects,s.minionsToAdd,s.redPunchEffects])group.length=0;
  if(r.yard)Object.assign(r.yard,{scrap:[],shards:[],gate:null,chain:null,blades:[],mist:null,mistSlow:0});
  r.glideX=r.glideY=r.empUntil=0;r.salvo=null;
  if(r.kit){
    r.kit.decoy=null;r.kit.cloak=0;r.kit.charges?.clear();
  }
  const side=s.wave>=11,angle=side?0:-Math.PI/2;
  const x=side?25:w*.24,y=side?h*.79:h-25;
  r.ingress={start:s.frameCount,side,trail:[]};
  Object.assign(p,{x,y,rotation:angle,targetRotation:angle,vx:0,vy:0,slowTimer:0,
    dashing:false,boosting:false,ramMode:false,invulnerable:true,
    invulnerableTimer:Math.max(p.invulnerableTimer||0,protection+1)});
  Object.assign(g,{x:g.voltronMerged?x:bound(x+42,w),y:g.voltronMerged?y:bound(y-16,h),
    collecting:false,collectTimer:0,targetPowerUp:null});
  for(const d of [...s.miniDrones,...(r.kit?.fleet||[])]){
    d.x=x;d.y=y;d.flockX=d.flockY=0;
  }
  sfx('launch');
}

// Push mobile attackers away before the shield drops. Fixed gun emplacements
// keep their anchors. Contact has a short recovery while the ring disperses.
export function clearLanding(){
  const {player:p,run:r,canvas:{width:w,height:h}}=s;
  s.filterLightning(l=>Math.hypot(l.x-p.x,l.y-p.y)>112+(l.water||0));
  r.impactReady=Math.max(r.impactReady||0,s.frameCount+30);
  for(const e of s.enemies){
    if(e.servo||e.turret||e.attachedTo||e.entry||e.flyby||e.health<=0)continue;
    const gap=Math.hypot(e.x-p.x,e.y-p.y),safe=96+(e.size||30)*.5;
    if(gap>=safe)continue;
    let a=gap>2?Math.atan2(e.y-p.y,e.x-p.x):Math.atan2(h/2-p.y,w/2-p.x);
    if(Math.hypot(bound(p.x+safe*Math.cos(a),w)-p.x,bound(p.y+safe*Math.sin(a),h)-p.y)<safe*.8)
      a=Math.atan2(h/2-p.y,w/2-p.x);
    e.x=bound(p.x+safe*Math.cos(a),w);e.y=bound(p.y+safe*Math.sin(a),h);
  }
  r.landingPulse={x:p.x,y:p.y,start:s.frameCount};
}

export function flyIn(){
  const {run:r,player:p,canvas:{width:w,height:h}}=s;
  const entry=r.ingress;
  if(!entry)return;
  const age=s.frameCount-entry.start;
  if(age>=protection){
    clearLanding();
    r.ingress=null;return;
  }
  if(age<=flight){
    const u=age/flight,v=(age-1)/flight;
    const step=(1-v)**3-(1-u)**3,bank=Math.sin(Math.PI*u)-Math.sin(Math.PI*v);
    // Add only this tick's flight displacement to the player's own movement.
    p.x=bound(p.x+(entry.side?(.21*w-25)*step+w*.12*bank:w*.26*step),w);
    p.y=bound(p.y+(entry.side?-h*.29*step:(25-h*.26)*step-h*.14*bank),h);
    if(age===15)sfx('boost');
  }
  entry.trail.push({x:p.x,y:p.y});
  if(entry.trail.length>14)entry.trail.shift();
}

export function drawEntry(c){
  const {run:r,player:p,canvas:{width:w,height:h}}=s;
  const e=r.ingress;
  if(!e)return 1;
  const age=s.frameCount-e.start,u=Math.max(0,1-age/flight);
  c.save();
  if(u>0){
    c.globalAlpha=u*.65;
    for(let i=0;i<38;i++){
      const x=(i*193)%w,y=(i*73)%h,z=(age*22+i*117);
      c.fillStyle=i%4?'#b8fbff':'#ffcc67';
      if(e.side)c.fillRect(w-z%w,y,85*u,1.6);
      else c.fillRect(x,z%h,1.6,78*u);
    }
    c.lineCap='round';
    for(let i=1;i<e.trail.length;i++){
      const a=e.trail[i-1],b=e.trail[i];
      c.strokeStyle='#71edff';c.lineWidth=i*1.6;
      c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
    }
  }
  const left=1-age/protection;
  c.globalAlpha=.94;c.strokeStyle=left<.25?'#ffcf67':'#73ffff';c.lineWidth=3;
  c.beginPath();c.arc(p.x,p.y,31+26*u,-Math.PI/2,2*Math.PI*left-Math.PI/2);c.stroke();
  c.restore();
  return 1+1.9*u*u;
}

// Local pulses keep enemy movement and the pilot's hitbox visible.
export function drawBursts(c){
  const {run:r,player:p,frameCount:t}=s;
  const wave=(origin,age,color)=>{
    if(age<0||age>=48||!origin)return;
    c.save();c.translate(origin.x,origin.y);
    c.globalAlpha=1-age/48;c.strokeStyle=color;c.lineWidth=4;
    for(let i=0;i<10;i++){
      c.rotate(Math.PI/5);
      c.beginPath();c.arc(0,0,18+age*3,age*.03,age*.03+.43);c.stroke();
    }
    c.restore();
  };
  if(r.landingPulse)wave(r.landingPulse,t-r.landingPulse.start,'#76faff');
  if(r.pair?.dockAt!=null)wave(r.pair.pilot,r.pair.clock-r.pair.dockAt,'#ffb442');
  if(t-r.rewindAt<48)for(const pilot of r.trio?.ships||[])wave(pilot,t-r.rewindAt,'#ff6baf');
  if(t-r.fusionAt<48)wave(p,t-r.fusionAt,'#ffdf78');
}
