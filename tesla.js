import {dropConduit} from './conduits.js';
import {shieldHit,damageType} from './shields.js';
// Panel charge is measured in ticks of base coil runtime. Each solar tick
// supplies four ticks of power, and each absorbed shot adds another second.
import * as s from './state.js';
import {sfx} from './sound.js';

const solarTicks=90,shieldRadius=47,panelRadius=60;
const maxShield=w=>3+2*(w.ranks[4]||0);
const range=w=>200+60*w.ranks[0];
// Panel progress alone sets the return bonus. Absorbed shots extend the
// coil's lifetime, and firing the coil never spends the pilot's boost.
export const returnBonus=w=>Math.floor(50*(w.sun||0)/solarTicks);

// Apply only the difference so ship upgrades and pickup reserves survive
// docking. Charge in the detachable part travels with Glitch while away.
export const harvestPercent=rank=>20+20*rank;
export const harvestDamage=rank=>10*rank;
export function energyPower(k){
  return k.docked&&s.run.guard?1+harvestDamage(k.wingman?.ranks[3]||0)/100:1;
}
export function syncBattery(k){
  const p=s.player,old=k.extraCapacity||0;
  const percent=k.docked&&s.run.guard?harvestPercent(k.wingman?.ranks[3]||0):0;
  const base=p.boostCapacity-old;
  const extra=base*percent/100;
  k.harvestPercent=percent;
  if(old===extra)return;
  p.maxBoostMeter=base+extra;
  k.extraCapacity=extra;
  if(extra<old){
    k.storedBoost=Math.max(0,p.boostMeter-p.maxBoostMeter);
    p.boostMeter-=k.storedBoost;
  }else if(k.storedBoost){
    p.boostMeter=Math.min(p.maxBoostMeter,p.boostMeter+k.storedBoost);
    k.storedBoost=0;
  }
}
export function recoveryRate(){
  const r=s.run;
  if(r.kit?.id===2)return s.shieldDelay()?0:r.regen*.5;
  return r.regen*(1+(r.kit?.harvestPercent||0)/100);
}

export function startCoil(w){
  Object.assign(w,{phase:'panels',sun:0,absorbed:0,returnBoost:0,remaining:0,arcs:[]});
}
export function dockCoil(w){
  const p=s.player;
  if(w.phase==='return'){
    const rod=dropConduit(s.run.kit,s.goldStar);
    const gain=w.returnBoost;
    if(gain&&!s.overcharging()&&p.boostMeter<p.maxBoostMeter){
      p.boostMeter=Math.min(p.maxBoostMeter,p.boostMeter+gain);
      s.run.notice='Glitch docked • Boost restored';s.run.until=s.frameCount+80;
      if(rod)s.run.notice+=' • Conduit deployed';
    }else if(rod){
      s.run.notice='Glitch docked • Conduit deployed';s.run.until=s.frameCount+80;
    }
    w.phase=null;w.returnBoost=0;
  }
  // Missing charges persist through deployment. Toggling cannot repair the shield.
  if(w.missing&&++w.repair>=120){w.missing--;w.repair=0;}
}
export function absorb(k,w,l){
  if(s.run.guard){
    if(!k.docked||w.missing>=maxShield(w)||Math.hypot(l.x-s.player.x,l.y-s.player.y)>shieldRadius)return false;
    if(!w.missing)w.repair=0;
    const hit=shieldHit(maxShield(w)-(w.missing||0),1,damageType(l));
    if(!hit.spent)return false;
    s.player.boostMeter=Math.max(0,s.player.boostMeter-4*hit.spent);
    w.missing=maxShield(w)-hit.left;w.flash=s.frameCount;
  }else{
    if(w.phase!=='panels'||w.absorbed>=3||Math.hypot(l.x-s.goldStar.x,l.y-s.goldStar.y)>panelRadius)return false;
    const hit=shieldHit(3-w.absorbed,1,damageType(l));
    if(!hit.spent)return false;
    w.absorbed=3-hit.left;
  }
  return true;
}
export function coilTick(w){
  if(w.phase==='panels'){
    w.sun++;
    if(w.sun<solarTicks)return;
    w.phase='coil';w.remaining=(4*w.sun+60*w.absorbed)*(1+w.ranks[1]*.25);w.pulse=0;
  }
  if(!w.remaining)return;
  w.remaining--;
  if(w.pulse>0){w.pulse--;return;}
  w.pulse=19;
  const g=s.goldStar,targets=new Set();
  for(const group of [s.enemies,s.diamonds,s.tanks,s.walkers,s.mechs,s.dropships]){
    for(const e of group){
      if(!(e.health>0)||e.flyby||e.entry||e.shift||s.protectedLang(e)||e.releasing||e.type==='reflector')continue;
      if(Math.hypot(e.x-g.x,e.y-g.y)<=range(w))targets.add(e);
    }
  }
  const dist=e=>Math.hypot(e.x-g.x,e.y-g.y);
  const hits=[...targets].sort((a,b)=>dist(a)-dist(b)).slice(0,1+w.ranks[2]);
  w.arcs=hits.map(({x,y})=>({x,y}));
  if(!w.arcs.length)return;
  w.zap=s.frameCount;sfx('arcPulse');
  for(const enemy of hits)s.damageEnemy(enemy,12*s.run.damage,'energy',{glitchShot:true});
}

// Draw the docked mask once in the ship's local coordinates, including phone zoom.
export function hullDocked(){
  const {run:r,goldStar:g,player:p}=s;
  return (r.kit?.id===0||r.kit?.id===1)&&r.guard&&r.kit.docked&&g.alive&&g.health>0&&
    !g.voltronMerged&&!p.voltronMode&&p.health>0&&!(r.empUntil>s.frameCount);
}

export function drawCoil(c,k,w){
  const {player:p,goldStar:g,frameCount:t}=s;
  c.save();
  if(s.run.guard){
    if(k.docked){
      const max=maxShield(w),left=max-(w.missing||0);
      if(left){
        c.translate(p.x,p.y);
        c.strokeStyle=t-w.flash<8?'#fff':'#65f9ff';
        c.fillStyle=t-w.flash<8?'#76faff55':'#40beff18';
        c.lineWidth=2;
        c.beginPath();c.arc(0,0,shieldRadius,0,Math.PI*2);c.fill();c.stroke();
        for(let i=0;i<left;i++){
          const a=t*.01+i*Math.PI*2/max;
          c.beginPath();c.arc(0,0,shieldRadius-4,a,a+Math.PI*2/max-.10);c.stroke();
        }
      }
    }
  }else if(w.phase==='panels'||w.remaining){
    c.translate(g.x,g.y);
    const collecting=w.phase==='panels';
    const unfold=Math.min(1,w.sun/16,(solarTicks-w.sun)/16);
    c.save();c.rotate(-.26);
    if(collecting)for(const side of [-1,1]){
      c.save();c.scale(side,1);
      const width=8+35*unfold;
      c.fillStyle='#143779';c.strokeStyle='#7bf7ff';c.lineWidth=1.6;
      c.beginPath();c.rect(18,-15,width,30);c.fill();c.stroke();
      c.beginPath();
      for(let i=1;i<4;i++){const x=18+width*i/4;c.moveTo(x,-15);c.lineTo(x,15);}
      c.moveTo(18,0);c.lineTo(18+width,0);c.stroke();
      c.fillStyle='#caffff';
      for(let i=0;i<6;i++){
        const y=(t*2+17*i)%58;
        c.globalAlpha=y/58;c.beginPath();c.arc(21+i*6*unfold,y-68,1.7,0,Math.PI*2);c.fill();
      }
      c.restore();
    }
    c.restore();
    c.strokeStyle='#80ffff';c.shadowColor='#00fff1';c.shadowBlur=10;
    c.lineWidth=3;c.globalAlpha=collecting?.2+.7*w.sun/solarTicks:.8;
    c.beginPath();c.arc(0,0,27+2*Math.sin(t*.22),0,Math.PI*2);c.stroke();
    if(!collecting&&t-w.zap<10){
      c.globalAlpha=1-(t-w.zap)/12;
      for(const {x,y} of w.arcs){
        const dx=x-g.x,dy=y-g.y,n=Math.max(4,Math.ceil(Math.hypot(dx,dy)/15));
        c.beginPath();c.moveTo(0,0);
        for(let i=1;i<n;i++){
          const a=13*i+Math.floor(t/2)*7+x;
          c.lineTo(dx*i/n+9*Math.sin(a*3),dy*i/n+9*Math.cos(a*5));
        }
        c.lineTo(dx,dy);
        c.strokeStyle='#488bff';c.lineWidth=6;c.stroke();
        c.strokeStyle='#d8ffff';c.lineWidth=2.4;c.stroke();
      }
    }
  }
  c.restore();
}
