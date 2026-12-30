// Panel charge is measured in ticks of base coil runtime. Each solar tick
// supplies four ticks of power, and each absorbed shot adds another second.
import * as s from './state.js';
import {sfx} from './sound.js';

const solarTicks=90,shieldRadius=47,panelRadius=60;
const maxShield=w=>3+2*(w.ranks[4]||0);
const range=w=>200+60*w.ranks[0];
const bonus=w=>Math.round((20+10*(w.ranks[3]||0))*w.charge/(4*solarTicks));

export function startCoil(w){
  Object.assign(w,{phase:'panels',sun:0,absorbed:0,charge:0,remaining:0,arcs:[]});
}
export function dockCoil(w){
  const p=s.player;
  if(w.phase==='return'){
    const gain=bonus(w);
    if(gain&&p.boostMeter<p.maxBoostMeter){
      p.boostMeter=Math.min(p.maxBoostMeter,p.boostMeter+gain);
      s.run.notice='Glitch docked • Boost restored';s.run.until=s.frameCount+80;
    }
    w.phase=null;w.charge=0;
  }
  // Missing charges persist through deployment. Toggling cannot repair the shield.
  if(w.missing&&++w.repair>=120){w.missing--;w.repair=0;}
}
export function coilStatus(k,w){
  if(s.run.guard)return k.docked?'Shield '+(maxShield(w)-(w.missing||0))+'/'+maxShield(w):'Returning';
  if(w.phase==='panels')return 'Charging '+Math.floor(w.sun*100/solarTicks)+'%';
  return w.remaining?'Coil '+(w.remaining/60).toFixed(1)+'s':'Empty • Recall';
}
export function absorb(k,w,l){
  if(s.run.guard){
    if(!k.docked||w.missing>=maxShield(w)||Math.hypot(l.x-s.player.x,l.y-s.player.y)>shieldRadius)return false;
    if(!w.missing)w.repair=0;
    w.missing=(w.missing||0)+1;w.flash=s.frameCount;
  }else{
    if(w.phase!=='panels'||w.absorbed>=3||Math.hypot(l.x-s.goldStar.x,l.y-s.goldStar.y)>panelRadius)return false;
    w.absorbed++;w.charge+=60;
  }
  return true;
}
export function coilTick(w){
  if(w.phase==='panels'){
    w.sun++;w.charge+=4;
    if(w.sun<solarTicks)return;
    w.phase='coil';w.started=s.frameCount;w.remaining=w.charge*(1+w.ranks[1]*.25);w.pulse=0;
  }
  if(!w.remaining)return;
  w.remaining--;
  if(w.pulse>0){w.pulse--;return;}
  w.pulse=19;
  const g=s.goldStar,targets=new Set();
  for(const group of [s.enemies,s.diamonds,s.tanks,s.walkers,s.mechs,s.dropships]){
    for(const e of group){
      if(!(e.health>0)||e.flyby||e.entry||e.shift||e.releasing||e.type==='reflector')continue;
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
    const unfold=collecting?Math.min(1,w.sun/16):Math.max(0,1-(s.frameCount-w.started)/16);
    c.save();c.rotate(-.26);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      const width=8+35*unfold;
      c.fillStyle='#143779';c.strokeStyle='#7bf7ff';c.lineWidth=1.6;
      c.beginPath();c.rect(18,-15,width,30);c.fill();c.stroke();
      c.beginPath();
      for(let i=1;i<4;i++){const x=18+width*i/4;c.moveTo(x,-15);c.lineTo(x,15);}
      c.moveTo(18,0);c.lineTo(18+width,0);c.stroke();
      if(collecting){
        c.fillStyle='#caffff';
        for(let i=0;i<6;i++){
          const y=(t*2+17*i)%58;
          c.globalAlpha=y/58;c.beginPath();c.arc(21+i*6,y-68,1.7,0,Math.PI*2);c.fill();
        }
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
