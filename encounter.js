import {resetStation} from './glitch.js';
// Boss entries use simulation ticks. The pilot keeps steering while the guns are locked.
import * as s from './state.js';
import {sfx} from './sound.js';

const flight=66,protection=flight+30;
const ease=u=>u*u*(3-2*u);
const sweep=u=>Math.sin(Math.PI*u)**2;

const bound=(x,max)=>Math.max(22,Math.min(max-22,x));

export function approachBoss(){
  const {run:r,player:p,goldStar:g,canvas:{width:w,height:h}}=s;
  if(p.health<=0)return;
  s.clearLightning();s.clearBullets();
  for(const group of [s.homingMissiles,s.railGunShots,s.empProjectiles,s.megatonneBombs,
    s.lightningStrikes,s.reflectionEffects,s.minionsToAdd,s.redPunchEffects])group.length=0;
  if(r.yard)Object.assign(r.yard,{scrap:[],shards:[],gate:null,chain:null,blades:[],mist:null,mistSlow:0});
  r.glideX=r.glideY=r.empUntil=0;r.salvo=null;s.setShootCooldown(0);
  if(s.run.kit){resetStation();s.run.guard=true;}
  if(r.kit){
    r.kit.link=null;r.kit.muzzle=null;r.kit.decoy=null;r.kit.cloak=0;r.kit.charges?.clear();
  }
  const side=s.wave>=11,angle=side?0:-Math.PI/2;
  const x=side?25:w*.12,y=side?h*.88:h-25;
  r.ingress={start:s.frameCount,armedAt:s.frameCount+flight,side,trail:[]};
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
    const step=ease(u)-ease(v),bank=sweep(u)-sweep(v);
    // Sweep through the near plane, then bank back into firing position.
    // Deltas preserve steering input throughout the manoeuvre.
    p.x=bound(p.x+(entry.side?(.21*w-25)*step+w*.22*bank:w*(.38*step+.31*bank)),w);
    p.y=bound(p.y+(entry.side?h*(-.38*step-.25*bank):(25-h*.26)*step-h*.24*bank),h);
    if(age===14)sfx('boost');
    if(age===40)sfx('turn');
  }
  entry.trail.push({x:p.x,y:p.y});
  if(entry.trail.length>16)entry.trail.shift();
}

export function drawEntry(c){
  const {run:r,player:p,canvas:{width:w,height:h}}=s;
  const e=r.ingress;
  if(!e)return 1;
  const age=s.frameCount-e.start,u=Math.min(1,age/flight);
  const surge=sweep(u),fade=1-ease(u),zoom=1+2.2*fade+1.6*surge;
  c.save();
  if(u<1){
    // Accelerating perspective streaks radiate from the approach vector.
    c.save();c.translate(w*(e.side?.79:.5),h*(e.side?.5:.24));
    const span=Math.hypot(w,h);
    c.globalAlpha=fade*.31+.43*surge;
    for(let i=0;i<68;i++){
      const f=(i*.618+u*1.5+u*u*1.2)%1;
      c.rotate(2.4);
      c.fillStyle=i%5?'#89e9ff':'#ffcd71';
      c.fillRect(60+span*f*f,0,5+(60+125*surge)*f*f,1+f*1.6);
    }
    c.restore();
    c.lineCap='round';
    for(let i=1;i<e.trail.length;i++){
      const a=e.trail[i-1],b=e.trail[i],k=i/e.trail.length;
      c.globalAlpha=k*fade;
      for(const sign of [-1,1]){
        const dx=e.side?0:sign*6*zoom,dy=e.side?sign*6*zoom:0;
        c.strokeStyle='#27afff';c.lineWidth=6*zoom*k;
        c.beginPath();c.moveTo(a.x+dx,a.y+dy);c.lineTo(b.x+dx,b.y+dy);c.stroke();
        c.strokeStyle='#efffff';c.lineWidth=2*zoom*k;c.stroke();
      }
    }
    for(const delay of [11,22,41]){
      const t=(age-delay)/25;
      if(t<0||t>=1)continue;
      c.globalAlpha=.75*(1-t);c.strokeStyle='#8ffaff';c.lineWidth=5-4*t;
      c.beginPath();c.ellipse(p.x,p.y,36+210*t,14+80*t,e.side?Math.PI/2:0,0,Math.PI*2);c.stroke();
    }
  }
  const left=1-age/protection;
  c.globalAlpha=.94;c.strokeStyle=left<.25?'#ffcf67':'#73ffff';c.lineWidth=3;
  c.beginPath();c.arc(p.x,p.y,31+17*(zoom-1),-Math.PI/2,2*Math.PI*left-Math.PI/2);c.stroke();
  c.restore();
  return zoom;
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
