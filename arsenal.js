import {reach,plasmaLift} from './energy.js';
import {energyPower} from './tesla.js';
import {drawSpring,drawBuoy} from './drawing/bullets.js';
import * as s from './state.js';
import {sfx} from './sound.js';

// Optical loss follows the same encounter clocks as the visible weather.
export function atmosphere(){
  const r=s.run;
  if(s.wave===0){
    const t=r.pair?.chase||0;
    if(t>=320&&t<442)return 'Water';
    if(t>=900)return 'Snow';
  }
  if(s.wave===1&&r.squad&&!r.squad.done)return 'Storm';
  return '';
}
function transmission(distance){
  const span=Math.max(s.canvas.width,s.canvas.height);
  const u=Math.min(1,distance/span);
  const loss=atmosphere() ? .48 : s.wave<2 ? .12 : 0;
  return (1-u*loss)*(1-.34*u*u);
}
// Clip the last step to the exact endpoint. Leave it there for one collision
// pass. Range follows actual travel through slow fields, turns and piercing.
export function energyStep(b,speed){
  const from=b.pathLength||0,range=b.maxRange;
  if(from>=range)return 0;
  const wave=!!b.sonic,plasma=b.emitter==='fluxOrb',air=s.wave<2;
  if(plasma&&air)b.dy-=plasmaLift*speed;
  const v=Math.hypot(b.dx,b.dy);
  if(!v)return 0;
  const remaining=range-from;
  const last=v*speed>=remaining-1e-8;
  const step=last?remaining/v:speed;
  b.pathLength=last?range:from+v*step;
  if(b.arc||b.beam&&b.mountShot){
    if(s.tunnels.length&&obstructed(b,{x:b.x+b.dx*step,y:b.y+b.dy*step},true))return 0;
    b.damage*=transmission(b.pathLength)/transmission(from);
  }else if(wave||plasma){
    const u=b.pathLength/range;
    // A wave dissipates completely. Plasma keeps a damaging core at long range.
    const loss=wave?1:.65;
    b.damage*=(1-loss*u)/(1-loss*from/range);
    if(wave&&u>=1)return 0;
    if(plasma){
      b.dispersion=u;
      b.size=23+(air?10:34)*u;
      b.aoeRadius=85+(air?12:38)*u;
    }
  }
  return step;
}
// Bridge the gaps between manual and automatic shots. Pickups and
// graze rewards still work, and shutdown starts recovery immediately.
export function laserDrawing(){
  const k=s.run.kit;
  return k?.id===1&&!k.empty&&s.frameCount<k.laserUntil;
}
// Only a depleted boost gauge locks the reactor until full recharge.
export function powerOffline(){
  const {run:r,player:p}=s,k=r.kit;
  if(k?.id!==1||p.voltronMode||s.overcharging())return false;
  if(k.resumeShutdown){
    k.resumeShutdown=false;
    if(p.boostMeter<p.maxBoostMeter)k.empty=r.burnout=true;
  }
  if(k.empty&&p.boostMeter>=p.maxBoostMeter&&!(r.empUntil>s.frameCount)){
    k.empty=r.burnout=false;
    k.laserUntil=0;
    sfx('overdrive');
  }
  if(!k.empty&&p.boostMeter<1e-8){
    k.empty=r.burnout=true;
    k.link=k.trace=k.arcBeam=r.salvo=null;
    k.heat=k.burn=0;
    r.fireStorm=false;
    p.megaCannonCharging=p.fireMegatonneBomb=false;
    sfx('switch');
  }
  return !!k.empty;
}
// Only one tracking step per target per simulation frame. Split beams
// cannot earn a full burn from one volley.
function dwell(k,e){
  const t=s.frameCount;
  if(k.trace!==e||t-k.traceAt>14){k.trace=e;k.burn=0;}
  else if(t!==k.traceAt)k.burn=Math.min(36,k.burn+t-k.traceAt);
  k.traceAt=t;
  return .85+.55*k.burn/36;
}

export function breakStreak(){
  const k=s.run.kit;
  if(k?.id===1)k.heat=0;
}
export function fireRate(){
  const k=s.run.kit;
  if(k?.id===3)return s.retaliation();
  if(k?.id===4)return 1+s.droneOverclock();
  return k?.id===1&&k.mods[8]?1+(k.heat||0)*.008:1;
}
export function landed(b,e,oldHP){
  const k=s.run.kit,t=s.frameCount;
  if(!k||e.health>=oldHP||oldHP<=0||e.flyby)return;
  if(b.siege){e.siegeMark=t+90;k.marked=e;}
  if(k.id===3&&k.mods[10]&&b.pilotShot){
    // Count one precision hit per frame so a whole spread cannot reset a dash.
    const kill=e.health<=0;
    if(!kill&&k.lastHit===t)return;
    k.streak=k.prey===e&&t<k.streakEnd?k.streak+1:1;
    k.prey=e;k.lastHit=t;k.streakEnd=t+60;
    if((kill||k.streak>=6)&&t>=(k.refreshAt||0)&&(s.player.dashCooldown||k.chain)){
      k.chain=k.blinkAt=k.streak=s.player.dashCooldown=0;
      k.refreshAt=t+120-20*(k.mods[10]-1);k.refreshFlash=t+18;sfx('switch');
    }
    return;
  }
  if(!b.mountShot)return;
  if(k.id===1&&!k.empty&&k.mods[8]&&k.heatTick!==t){
    k.heatTick=t;k.heat=Math.min(100,(k.heat||0)+5);
  }
  if(k.id!==0)return;
  if(b.tracker){
    k.focus=k.lock===e&&t<k.lockUntil?Math.min(10,k.focus+1):1;
    k.lock=e;k.lockUntil=t+30;
  }
  if(!k.mods[8])return;
  k.charges??=new Map();
  const charge=k.charges.get(e);
  if(charge){
    if(++charge.hits>=3||e.health<=0)discharge(k,e,t);
  }else if(b.sticky){
    k.charges.set(e,{hits:0,expires:t+60});
    if(e.health<=0)discharge(k,e,t);
  }
}
export function tickCaster(k,t){
  if(!k.charges)return;
  for(const [e,charge] of k.charges){
    if(e.health<=0||t>=charge.expires)discharge(k,e,t);
  }
}
function discharge(k,origin,t){
  k.charges.delete(origin);
  const radius=128+18*(k.mods[5]||0),path=[origin];
  const groups=[s.enemies,s.diamonds,s.tanks,s.walkers,s.mechs,s.dropships];
  for(let i=0;i<4;i++){
    const e=path[i];
    if(e.health>0)s.damageEnemy(e,(i?24:35)*s.run.damage,'ballistic');
    const r=i?35:radius*.55;
    k.effects.push({x:e.x,y:e.y,r,color:'#ffb550',t});
    // Burn a small corridor through ordinary incoming fire along the chain.
    s.filterLightning(l=>l.destination||l.wait>0||Math.hypot(l.x-e.x,l.y-e.y)>r);
    if(i===3)break;
    let next,best=radius;
    for(const group of groups)for(const q of group){
      if(q.health<=0||q.entry||q.shift||s.protectedLang(q)||q.flyby||path.includes(q))continue;
      const d=Math.hypot(e.x-q.x,e.y-q.y);
      if(d<best){best=d;next=q;}
    }
    if(!next)break;
    path.push(next);
  }
  k.discharge={path:path.map(({x,y})=>({x,y})),t};
  sfx('airburst');
}
export function trackedDamage(b,e){
  const k=s.run.kit;
  if(k?.id===1&&b.beam&&b.mountShot)return dwell(k,e);
  if(b.attackBit&&s.frameCount<e.siegeMark)return 1.30;
  if(k?.tank==='Soak'&&s.frameCount<e.breachEnd&&b.owner==='player')return 1.25;
  if(k?.id===3&&b.pilotShot){
    // Measure from the hull so large bosses offer the same attack window.
    const gap=Math.hypot(e.x-s.player.x,e.y-s.player.y)-(e.size||32)/2;
    const bonus=Math.max(0,Math.min(.60,(240-gap)/350));
    if(bonus>0){
      k.closeBonus=Math.round(100*bonus);k.closeUntil=s.frameCount+20;
    }
    return 1+bonus;
  }
  if(!b.tracker||k?.lock!==e||s.frameCount>=k.lockUntil)return 1;
  const d=Math.hypot(e.x-s.player.x,e.y-s.player.y);
  return d>=100&&d<=360?1+.055*k.focus:1;
}

// Only solid wrecks and intact sections block a tether. Clip the segment
// against each rectangle, so a breached gate really opens a firing lane.
function obstructed(p,q,tunnelsOnly=false){
  const dx=q.x-p.x,dy=q.y-p.y,den=dx*dx+dy*dy||1;
  const y=tunnelsOnly?null:s.run.yard;
  for(const b of y?.scrap||[]){
    if(b.hp<=0)continue;
    const u=Math.max(0,Math.min(1,((b.x-p.x)*dx+(b.y-p.y)*dy)/den));
    if(Math.hypot(p.x+u*dx-b.x,p.y+u*dy-b.y)<b.r)return true;
  }
  function crosses(x,z,w,h){
    const ax=(x-p.x)/(dx||1e-8),bx=(x+w-p.x)/(dx||1e-8);
    const ay=(z-p.y)/(dy||1e-8),by=(z+h-p.y)/(dy||1e-8);
    return Math.max(0,Math.min(ax,bx),Math.min(ay,by))<=Math.min(1,Math.max(ax,bx),Math.max(ay,by));
  }
  for(const b of y?.gate?.plates||[])if(b.hp>0&&crosses(b.x-b.width/2,b.y-20,b.width,40))return true;
  return s.tunnels.some(b=>b.active&&crosses(b.x,b.y,b.width,b.height));
}
export function tether(k,p,t){
  const cost=.24*(1-.15*(k.mods[2]||0));
  const previous=k.link;
  k.link=null;
  if(k.empty||s.run.empUntil>t||(!p.voltronMode&&!s.overcharging()&&p.boostMeter<cost))return;
  let best=Infinity;
  for(const group of [s.enemies,s.diamonds,s.tanks,s.walkers,s.mechs,s.dropships]){
    for(const e of group){
      if(e.health<=0||e.entry||e.shift||s.protectedLang(e)||e.flyby||e.type==='reflector'||e.type==='diamond'&&!e.vulnerable)continue;
      const d=Math.hypot(e.x-p.x,e.y-p.y);
      if(d<=reach.tether&&d<best&&!obstructed(p,e)){
        k.link=e;best=e===previous?-1:d;
      }
    }
  }
  if(!k.link)return;
  if(!previous||t%11===0)sfx('tetherHum');
  if(!p.voltronMode&&!s.overcharging()){p.boostMeter-=cost;}
  if(t%6===0)s.damageEnemy(k.link,2.4*s.run.damage*energyPower(k)*transmission(Math.hypot(k.link.x-p.x,k.link.y-p.y))*dwell(k,k.link),'energy');
}
function lightning(c,p,tip,t){
  const dx=tip.x-p.x,dy=tip.y-p.y,length=Math.hypot(dx,dy);
  if(length<1)return;
  const strength=tip.charge/72;
  const n=Math.ceil(length/13);
  c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(dy,dx));
  c.lineJoin='round';c.lineCap='round';c.beginPath();c.moveTo(0,0);
  for(let j=1;j<n;j++){
    const y=(Math.sin(j*8.2+t*1.7)+Math.sin(j*11.3-t*.8))*(2+3*strength);
    c.lineTo(length*j/n,y);
  }
  c.lineTo(length,0);
  for(const [width,color] of [[13+14*strength,'#993aff44'],[5+6*strength,'#bc74ff'],[1.7+2*strength,'#f8faff']]){
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  c.fillStyle='#e3caff';c.beginPath();c.arc(length,0,3+5*strength,0,Math.PI*2);c.fill();
  c.restore();
}
export function drawArsenal(c,k,p,t,arc,hud=true){
  for(const q of k.rods||[]){
    drawBuoy(c,q);
    if(t-q.returnAt<17)for(const tip of q.returnArcs)lightning(c,q,tip,t);
  }
  if(k.arcBeam&&t-k.arcBeam.at<=9){
    lightning(c,p,k.arcBeam,t);
    for(const tip of k.arcBeam.rays||[])lightning(c,k.arcBeam,tip,t);
  }
  if(k.link?.health>0){
    const q=k.link;
    c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);
    c.lineWidth=7;c.strokeStyle='#66eaff66';c.stroke();
    c.lineWidth=2;c.strokeStyle='#d4ffff';c.stroke();
    const dx=p.x-q.x,dy=p.y-q.y,length=Math.hypot(dx,dy);
    c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(dy,dx));
    drawSpring(c,length,7,t*.39,'#59f6ff',6*Math.max(2,Math.round(length/12)),0);
    c.restore();
    arc(q,9+3*Math.sin(t*.35),'#86faff',.9);
  }
  if(k.lock?.health>0&&t<k.lockUntil)arc(k.lock,(k.lock.size||24)/2+7,'#ffcf70',.9,-Math.PI/2,Math.PI*(k.focus/5-.5),3);
  if(k.charges)for(const [e,q] of k.charges){
    arc(e,16,'#ff6837',1,-Math.PI/2,Math.PI*(2*(q.hits+1)/3-.5),3);
    arc(e,5,'#fff5ae',1,0,Math.PI*2,4);
  }
  if(k.discharge&&t-k.discharge.t<12){
    const {path}=k.discharge;
    c.save();c.globalAlpha=1-(t-k.discharge.t)/12;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      c.beginPath();c.moveTo(a.x,a.y);
      for(let j=1;j<7;j++)c.lineTo(a.x+(b.x-a.x)*j/7+6*Math.cos(j*7+t),a.y+(b.y-a.y)*j/7+6*Math.sin(j*3+t));
      c.lineTo(b.x,b.y);
      c.lineWidth=6;c.strokeStyle='#f75c1f';c.stroke();
      c.lineWidth=2;c.strokeStyle='#fffbc9';c.stroke();
    }
    c.restore();
  }
  if(!hud)return;
  const x=s.canvas.width/2;
  if(k.id===1&&k.mods[8]){
    c.fillStyle='#11162b';c.fillRect(x-75,176,150,3);
    c.fillStyle=k.heat>=60?'#ff8375':'#69dfff';c.fillRect(x-75,176,1.5*(k.heat||0),3);
  }

}

// Use the actual lock origins during existing wind-ups, without drawing
// forecast lines over the playfield or changing the enemies' timing.
export function chargeGlows(arc){
  const r=s.run,a=r.pair,t=s.frameCount;
  function glow(q,u){
    if(!q||!Number.isFinite(q.x+q.y))return;
    const size=6+12*u+2*Math.sin(t*.45);
    arc(q,size,'#ff783c',.45,0,Math.PI*2,9);
    arc(q,size*.55,'#fff5ac',.95,0,Math.PI*2,4);
  }
  if(a?.check)glow(a.beam,1-a.check/60);
  for(const b of [a?.ray,a?.focus,r.visitor?.ray,...(a?.twin?.rays||[])])
    if(b&&!b.active&&b.kind!=='rush')glow(b,.7);
  if(a?.cosmic?.age<55)glow({x:a.cosmic.x,y:15},a.cosmic.age/55);
  const ray=a?.reactor?.ray;
  if(ray?.age<82){
    glow(a.pilot,ray.age/82);
    for(const fork of ray.forks||[])glow(fork.root,.85);
  }
}
