import * as s from './state.js';
import {dialogue,sfx} from './sound.js';
import {drawLeader} from './pilots.js';
import {ring} from './drawing/armada.js';
import {heirloom} from './drawing/heirlooms.js';

const angle=o=>Math.atan2(s.player.y-o.y,s.player.x-o.x);
const within=(v,n)=>Math.max(48,Math.min(n-48,v));
function volley(o,n,gap,speed,damage,linked=false){
  const a=angle(o);
  for(let i=0;i<n;i++){
    const b=a+(i-(n-1)/2)*gap;
    s.pushLightning({x:o.x,y:o.y,dx:speed*Math.cos(b),dy:speed*Math.sin(b),
      size:linked?11:8,bondColor:linked?'#fff4a5':'#6beaff',damage,linked});
  }
}
function say(actor,line,duration){
  s.run.radio=actor+'   /   '+line;s.run.radioUntil=s.frameCount+duration;
  if(!s.run.arrival)dialogue(actor,line);
}
// Lock the ray in world space. Neither the aim nor its origin tracks a dodge.
function lock(unit,kind){
  const {pilot}=unit;
  unit.ray={x:pilot.x,y:pilot.y,a:angle(pilot),kind,hit:false,active:false};
  sfx('switch');
}
function beam(unit,hurt,damage){
  const r=unit.ray;
  if(!r.active)sfx('cannon');
  r.active=true;
  const x=s.player.x-r.x,y=s.player.y-r.y,dx=Math.cos(r.a),dy=Math.sin(r.a);
  if(!r.hit&&x*dx+y*dy>=0&&Math.abs(x*dy-y*dx)<(r.kind==='focus'?12:28)){
    hurt(damage);r.hit=true;
  }
}
export function openStage(page){
  s.run.visitor=null;
  if(page.id>1)return 0;
  const pilot={page,x:s.canvas.width/2,y:-64,heading:Math.PI/2,beat:0};
  const duration=page.id?242:196;
  s.run.visitor={pilot,duration,start:s.frameCount};
  say(page.name,page.id?'So you have defeated Julius.':'So you think you can escape? Face my squad!',page.id?106:164);
  return duration;
}
export function visit(v,hurt){
  const {pilot:e,duration}=v,t=e.beat=s.frameCount-v.start;
  if(t>=duration){s.run.visitor=null;return;}
  const exit=Math.max(0,(t-duration+54)/54);
  e.x=s.canvas.width*(.5+.35*exit**2);
  e.y=-64+(Math.max(141,s.canvas.height*.25)+64)*Math.min(1,t/44)*(1-exit**2);
  e.heading=exit?-.8:v.ray?.a??angle(e);
  if(!e.page.id){
    if([54,82,110].includes(t)){volley(e,5,.3,4.3,7);sfx('cannon');}
  }else{
    if(t===114){say(e.page.name,'I see you now!',95);lock(v,'beam');}
    if(t>=162&&t<184&&v.ray)beam(v,hurt,24);
    if(t>=184)v.ray=null;
  }
}

const together=({pilot:p,ai})=>p.health>0&&ai.health>0&&s.enemies.includes(ai)&&
  Math.hypot(p.x-ai.x,p.y-ai.y)<=118;

// The same moving arcs are used for drawing and intercepting incoming rounds.
function screens(pair){
  const {pilot:p,ai,clock}=pair;
  pair.screens=[];
  if(ai.health<=0)return;
  const add=(unit,radius,phase)=>{
    if(unit.health<=0||!unit.barrier)return;
    const a=angle(unit)+1.17*Math.sin(clock*.048+phase);
    pair.screens.push({unit,radius,a});
  };
  if(p.health>0&&p.barrier>0){
    // One closed perimeter, with three rotating panels fed by Spectacles.
    pair.screens.push({unit:p,radius:61,a:clock*.042,closed:true});
  }
  add(ai,51,Math.PI);
}
export function interceptLight(b,damage){
  const pair=s.run.pair;
  if(!pair?.screens||pair.ai.health<=0)return false;
  for(const {unit,radius,a,closed} of pair.screens){
    if(!unit.barrier||unit.health<=0)continue;
    const dx=b.x-unit.x,dy=b.y-unit.y,d=Math.hypot(dx,dy);
    if(Math.abs(d-radius)>8)continue;
    if(!closed&&dx*Math.cos(a)+dy*Math.sin(a)<d*Math.cos(.82))continue;
    s.drainLightBarrier(unit,damage);
    return true;
  }
  return false;
}
function optics(pair,hurt){
  const {ai,pilot:p}=pair;
  if(ai.health<=0){pair.focus=null;pair.screens=[];return;}
  const f=p.health>0?(pair.cycle||0):pair.clock%110;
  if(f===0||f===188)ai.barrier=p.health>0?55:20;
  if(p.health>0&&f===0)p.barrier=105;
  // Restore the perimeter after Brock's rush and recovery. A broken
  // barrier stays down for the rest of that charge, cancelling Magnifier.
  if(p.health>0&&f===273&&!p.barrier)p.barrier=70;
  if(f===12||f===207){
    pair.focus={x:ai.x,y:ai.y,a:angle(ai),kind:'focus',time:0,hit:false};
    sfx('switch');
  }
  const r=pair.focus;
  if(r){
    if(++r.time>=35)beam({ray:r},hurt,17);
    if(r.time>=47)pair.focus=null;
  }
  screens(pair);
}
export function spectaclesTurn(pair,hurt){
  const {pilot:p,ai}=pair;
  const f=pair.cycle||0;
  if(ai.health>0&&p.health>0&&!p.shift&&!pair.focus){
    // Move in beside the cockpit to couple the lenses, then split for the rush.
    const side=p.x<s.canvas.width/2?1:-1;
    const close=f>=48&&f<161;
    const x=within(p.x+side*(close?92:215),s.canvas.width);
    const y=within(p.y+(close?12:64*Math.sin(pair.clock*.036)),s.canvas.height);
    const dist=Math.hypot(x-ai.x,y-ai.y);
    const k=Math.min(.18,12/(dist||1))*(ai.slowTimer>0?1-ai.slowedBy:1);
    if(ai.slowTimer>0)ai.slowTimer--;
    ai.x+=(x-ai.x)*k;ai.y+=(y-ai.y)*k;
  }
  if(!together(pair)&&pair.ray?.kind==='beam')pair.ray=null;
  if(!p.shift||p.health<=0)optics(pair,hurt);
}

// Spectacles protects Brock while he stores energy. The exposed AI is a
// second target. Breaking the barrier early interrupts the Magnifier.
export function brockTurn(pair,hurt){
  const {pilot:p,ai}=pair,w=s.canvas.width,h=s.canvas.height;
  const linked=ai.health>0&&s.enemies.includes(ai);
  if(p.shift)return;
  const f=pair.cycle??0;
  p.beat=pair.clock;
  if(f===0){
    pair.ray=null;
    pair.homeX=w*(pair.round%2 ? .7 : .3);
  }
  if(!linked){
    p.barrier=0;
    if(pair.ray?.kind==='beam')pair.ray=null;
  }
  if(f<88){
    p.x+=(pair.homeX-p.x)*.035;p.y+=(h*.30-p.y)*.05;
    if(f===30||f===65)volley(p,3,.22,4,8);
    if(f===75&&together(pair))volley(p,2,.5,4.8,10,true);
  }
  if(f===88&&p.barrier>0&&together(pair))lock(pair,'beam');
  if((!together(pair)||f<137&&!p.barrier)&&pair.ray?.kind==='beam')pair.ray=null;
  if(f>=137&&f<161&&pair.ray)beam(pair,hurt,48);
  if(f===161){pair.ray=null;p.barrier=0;}
  if(f===167)lock(pair,'rush');
  if(f>=203&&f<239){
    const r=pair.ray;
    if(f===203){sfx('boost');r.active=true;}
    const speed=14+p.stage*1.6;
    const x=p.x+speed*Math.cos(r.a),y=p.y+speed*Math.sin(r.a);
    // Stop at the edge instead of sliding sideways out of the warning lane.
    if(!r.stopped){
      p.x=within(x,w);p.y=within(y,h);
      r.stopped=p.x!==x||p.y!==y;
    }
    if(!r.hit&&Math.hypot(p.x-s.player.x,p.y-s.player.y)<50){hurt(36);r.hit=true;}
  }
  if(f===239)pair.ray=null;
  p.heading=pair.ray?.a??angle(p);
  pair.cycle=(f+1)%304;
  if(!pair.cycle)pair.round++;
}
function rayArt(c,r){
  const d=Math.hypot(s.canvas.width,s.canvas.height);
  const focus=r.kind==='focus',beam=r.kind==='beam',ink=focus?'#80ffff':beam?'#fff49c':'#ff6845';
  c.save();c.translate(r.x,r.y);c.rotate(r.a);
  if(r.active){
    if(focus){
      c.fillStyle='#2ddfff80';c.fillRect(0,-12,d,24);
      c.fillStyle='#abffff';c.fillRect(0,-5,d,10);
      c.fillStyle='#fff';c.fillRect(0,-2,d,4);
    }else if(beam){
      c.fillStyle='#65eaff66';c.fillRect(0,-34,d,68);
      c.fillStyle=ink;c.fillRect(0,-21,d,42);
      c.fillStyle='#fff';c.fillRect(0,-10,d,20);
    }else{c.fillStyle='#ff622139';c.fillRect(0,-30,d,60);}
  }else{
    c.setLineDash([11,7]);c.lineWidth=2;c.strokeStyle=ink;
    for(const side of [-1,1]){
      const y=side*(focus?12:beam?28:50);
      c.beginPath();c.moveTo(0,y);c.lineTo(d,y);c.stroke();
    }
    c.setLineDash([]);ring(c,0,0,41+5*Math.sin(s.frameCount*.3),ink,4);
  }
  c.restore();
}
export function drawVisit(c,v){
  if(v.ray)rayArt(c,v.ray);
  const p=v.pilot;
  drawLeader(c,p);
  if(p.page.id){
    c.save();c.translate(p.x+Math.max(0,1-p.beat/115)*110,p.y+48);
    c.scale(.26,.26);heirloom(c,p.page,p.beat);c.restore();
  }
}
export function drawBrock(c,pair){
  const {pilot:p,ai,ray,cycle:f=0}=pair;
  if(pair.focus&&ai.health>0)rayArt(c,pair.focus);
  for(const {unit,radius,a,closed} of pair.screens||[]){
    if(!unit.barrier||ai.health<=0||unit.health<=0)continue;
    c.save();c.translate(unit.x,unit.y);c.rotate(a);
    const flash=pair.clock-unit.flashAt<6;
    if(closed){
      const energy=unit.barrier/105;
      c.fillStyle=flash?'#afffff66':'#2ebcf51f';c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();
      ring(c,0,0,radius,'#6becff',2);
      for(let j=0;j<3;j++){
        c.rotate(Math.PI*2/3);
        c.beginPath();c.arc(0,0,radius,-.99,.99);
        c.lineWidth=3+energy*5;c.strokeStyle=flash?'#fff':'#24bde0';c.stroke();
        c.fillStyle='#fff5ae';c.fillRect(radius-4,-4,8,8);
      }
      c.restore();
      c.beginPath();c.moveTo(ai.x,ai.y);c.lineTo(unit.x,unit.y);
      c.strokeStyle='#62eaffb0';c.lineWidth=2;c.stroke();
      const u=(pair.clock%36)/36;
      ring(c,ai.x+(unit.x-ai.x)*u,ai.y+(unit.y-ai.y)*u,5,'#bfffff',3);
      continue;
    }
    for(const [width,ink] of [[18,'#3bdfff40'],[8,flash?'#ffffff':'#14cbe8'],[3,'#eaffff']]){
      c.beginPath();c.arc(0,0,radius,-.82,.82);c.strokeStyle=ink;c.lineWidth=width;c.stroke();
    }
    for(const side of [-1,1])ring(c,radius*Math.cos(.82),side*radius*Math.sin(.82),4,'#ffeda7',3);
    c.restore();
  }
  if(p.health<=0)return;
  if(ray){
    if(ray.kind==='beam'){
      c.strokeStyle='#95ffff';c.lineWidth=ray.active?7:2;c.beginPath();
      c.moveTo(ai.x,ai.y);c.lineTo(p.x,p.y);c.stroke();
    }
    rayArt(c,ray);
  }
  const label=p.shift?'EVADE':ray?.kind==='beam'?'MAGNIFIER':ray?'RUSH':p.barrier?'BARRIER':f>=239?'EXPOSED':'CHARGING';
  const x=within(p.x,s.canvas.width),y=p.y>s.canvas.height-102?p.y-75:p.y+74;
  c.fillStyle='#060b20';c.fillRect(x-49,y-12,98,22);
  c.fillStyle='#ff745b';c.fillRect(x-49,y-15,98*p.health/p.maxHealth,4);
  c.fillStyle=ray?'#ffcf70':'#85ffff';c.fillRect(x-49,y+7,98*(f<203?f/203:0),3);
  c.textAlign='center';c.font='bold 14px monospace';c.fillText(label,x,y+2);
}
