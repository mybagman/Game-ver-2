import {reach} from './energy.js';
import * as s from './state.js';
import {productionWindow} from './commander.js';
import {sfx} from './sound.js';
import {energyPower} from './tesla.js';

export function canOvercharge(k,t){
  const p=s.player;
  return k?.id===1&&!p.voltronMode&&!(t<k.overReady)&&!(t<k.overUntil)&&
    (p.boostMeter<1e-8||!!k.empty&&p.boostMeter<p.maxBoostMeter);
}
export function actionLabel(k,t){
  if(k?.id===1){
    if(t<k.overUntil)return 'LIVE '+Math.ceil((k.overUntil-t)/60)+'s';
    if(t<k.overReady)return 'WAIT '+Math.ceil((k.overReady-t)/60)+'s';
    return 'OVERCHARGE';
  }
  if(productionWindow(k,t))return '+1 DRONE';
  return '';
}
export function activateSpecial(){
  const k=s.run.kit,t=s.frameCount;
  if(s.waveTransition||s.run.page||s.player.health<=0||s.enteringBattle())return;
  if(k?.id===1){
    if(!canOvercharge(k,t))return;
    k.capacityLoss=Math.min(60,(k.capacityLoss||0)+20);
    k.storedBoost=0;
    k.overUntil=t+180;k.overReady=t+720;
    s.player.boostMeter=0;
    k.resumeShutdown=true;
    k.empty=s.run.burnout=false;
  }else{
    const slot=productionWindow(k,t);
    if(!slot)return;
    slot.doubleBuild=true;
  }
  sfx('overdrive');
}

// Follow the aim during spin-up, then lock the heading. Steering sweeps
// the live beam sideways. A pulse can hit each hull only once.
export function beamTick(k,p,t){
  const r=s.run;
  if(!r.specialBeam||k.empty||r.empUntil>t||s.enteringBattle()){
    k.cannon=null;return;
  }
  const beam=k.cannon;
  if(!beam||t>=beam.end){
    k.cannon=null;
    if(t<k.cannonReady||!(t-k.triggerAt<10))return;
    k.cannon={fire:t+60,end:t+150,angle:k.angle};
    k.cannonReady=t+360;
    return;
  }
  if(t<beam.fire){beam.angle=k.angle;return;}
  if(t===beam.fire)sfx('particleGun');
  if((t-beam.fire)%6)return;
  const dx=Math.cos(beam.angle),dy=Math.sin(beam.angle);
  const power=(3+2*r.specialBeam)*r.damage*energyPower(k);
  for(const e of targets()){
    if(e.health<=0||e.flyby||e.entry||e.shift)continue;
    const x=e.x-p.x,y=e.y-p.y;
    const along=x*dx+y*dy;
    if(along<0||along>reach.specialBeam||Math.abs(x*dy-y*dx)>10+(e.size||e.width||36)/2)continue;
    s.damageEnemy(e,power,'energy');
  }
}
function targets(){
  return new Set([...s.enemies,...s.diamonds,...s.tanks,...s.walkers,...s.mechs,...s.dropships]);
}
export function drawCannon(c,k,p,t){
  const b=k.cannon;
  if(!b||t>=b.end)return;
  c.save();c.translate(p.x,p.y);c.rotate(b.angle);
  c.globalCompositeOperation='lighter';
  const u=Math.min(1,1+(t-b.fire)/60),r=4+10*u;
  c.translate(22,0);
  // The rising coil compresses at the muzzle before unspooling around the ray.
  const firing=t>=b.fire,span=firing?reach.specialBeam-22:12+40*u;
  for(const side of [-1,1]){
    c.beginPath();
    for(let x=0;x<=span;x+=4){
      const y=side*(firing?14:6+8*u)*Math.sin(x*.106-t*.26);
      if(x)c.lineTo(x,y);else c.moveTo(x,y);
    }
    c.strokeStyle='#5855ff80';c.lineWidth=7;c.stroke();
    c.strokeStyle=side>0?'#ffe59d':'#9dfffb';c.lineWidth=2;c.stroke();
  }
  if(t<b.fire){
    c.rotate(t*.09);
    for(let i=0;i<6;i++){
      c.rotate(Math.PI/3);c.fillStyle='#7affea';c.fillRect(r+24*(1-u),-1,6,2);
    }
  }else{
    const length=reach.specialBeam-22; // measured from the hull, like the hit test
    for(const [w,color] of [[38,'#265aff55'],[21,'#24efffb0'],[7+2*Math.sin(t),'#ffffff']]){
      c.fillStyle=color;c.fillRect(0,-w/2,length,w);
    }
  }
  for(const [scale,color] of [[1.5,'#3487ff66'],[1,'#53eeff'],[.6,'white']]){
    c.fillStyle=color;c.beginPath();c.arc(0,0,r*scale,0,2*Math.PI);c.fill();
  }
  c.restore();
}

// Sweep the entire travelled segment, including fast shots between frames.
export function railWake(b){
  const dx=b.dx??b.vx,dy=b.dy??b.vy,len=dx*dx+dy*dy;
  if(!len)return;
  const hit=b.wakeHits??=new Set(),fx=s.run.kit?.effects;
  b.wakeTick??=0;
  if(fx&&fx.length<20&&!(b.wakeTick++%3)){
    fx.push({x:b.x,y:b.y,r:56,color:'#ffc461',t:s.frameCount});
  }
  for(const e of targets()){
    if(e.health<=0||e.flyby||e.entry||hit.has(e))continue;
    const x=e.x-b.x,y=e.y-b.y,u=Math.max(-1,Math.min(0,(x*dx+y*dy)/len));
    if(Math.hypot(x-u*dx,y-u*dy)>56+(e.size||0)/2)continue;
    hit.add(e);
    s.damageEnemy(e,b.damage*.3,'ballistic',{fusionShot:b.fusionShot});
  }
}
