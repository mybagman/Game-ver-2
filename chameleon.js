import * as s from './state.js';
import {dialogue,sfx} from './sound.js';
import {drawLeader} from './pilots.js';
import {ring} from './drawing/armada.js';
import {heirloom} from './drawing/heirlooms.js';

const angle=o=>Math.atan2(s.player.y-o.y,s.player.x-o.x);
const within=(v,n)=>Math.max(48,Math.min(n-48,v));
function volley(o,n,gap,speed,damage,linked=false){
  const a=angle(o);
  if(o.superMode){damage*=1.25;speed*=1.18;}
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
    if(t===114){say(e.page.name,'I can feel it!',95);lock(v,'beam');}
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
    // One closed perimeter, with three rotating panels fed by Glasses.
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
    if(!closed&&dx*Math.cos(a)+dy*Math.sin(a)<d*Math.cos(1.13))continue;
    s.drainLightBarrier(unit,damage);
    return true;
  }
  return false;
}
function optics(pair,hurt){
  const {ai,pilot:p}=pair;
  if(ai.health<=0){pair.focus=null;pair.screens=[];return;}
  const f=p.health>0?(pair.cycle||0):pair.clock%110;
  if(f===0||f===188)ai.barrier=p.health>0?85:32;
  if(p.health>0&&f===0)p.barrier=p.superMode?160:125;
  // Restore the perimeter after Brock's rush and recovery. A broken
  // barrier stays down for the rest of that charge, cancelling Magnifier.
  if(p.health>0&&f===273&&!p.barrier)p.barrier=p.superMode?110:85;
  if(!pair.twin&&(f===12||f===207)){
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
// Twin Beam locks each wave independently. Both rays share a hit budget.
function twinBeam(pair,hurt){
  const {ai,pilot:p}=pair;
  if(!liveLens(ai)){pair.twin=null;return;}
  if(p.shift)return;
  const start=p.health>0?pair.cycle===247:pair.clock%220===55;
  if(start&&!pair.twin)pair.twin={age:0,rays:[]};
  const twin=pair.twin;
  if(!twin)return;
  const phase=twin.age%35;
  if(!phase){
    twin.wave=twin.age<35?1:2;twin.hit=false;
    const a=angle(ai),sign=twin.wave===1?1:-1;
    twin.rays=[0,sign*.32].map(offset=>({x:ai.x,y:ai.y,a:a+offset,kind:'focus'}));
    sfx('switch');
  }
  if(phase>=26)for(const ray of twin.rays){
    beam({ray},n=>{if(!twin.hit){hurt(n);twin.hit=true;}},p.superMode?16:12);
  }
  if(++twin.age>=70)pair.twin=null;
}
const liveLens=ai=>ai.health>0&&s.enemies.includes(ai);
const auraRadius=90;
function superTurn(pair,hurt){
  const p=pair.pilot;
  if(!p.superMode&&p.health<=p.maxHealth/2){
    p.superMode=true;pair.superAge=0;pair.mirrors=[];
    if(liveLens(pair.ai)&&p.barrier>0)p.barrier=Math.max(p.barrier,160);
    s.run.notice='CALLOUS   /   SUPER MODE';s.run.until=s.frameCount+132;
    sfx('overdrive');
  }
  if(!p.superMode)return;
  const t=++pair.superAge;
  if(t>45&&t>=(pair.burnReady||0)&&Math.hypot(p.x-s.player.x,p.y-s.player.y)<auraRadius){
    hurt(9);pair.burnReady=t+60;
  }
  const mirrors=pair.mirrors;
  // Patrol in formation, then break rank to intercept a predicted shot.
  const assigned=new Set();
  for(const m of mirrors){
    m.age++;if(m.cool)m.cool--;
    const a=t*.021+m.slot*Math.PI/2,r=m.cool?177:116;
    let x=p.x+r*Math.cos(a),y=p.y+.81*r*Math.sin(a);
    if(!m.cool&&m.age>=22){
      let best=190;
      for(const b of s.bullets){
        if(assigned.has(b))continue;
        const bx=b.x+b.dx*9,by=b.y+b.dy*9;
        const d=Math.hypot(bx-m.x,by-m.y)+.4*Math.hypot(bx-p.x,by-p.y);
        if(d<best){best=d;m.target=b;x=bx;y=by;}
      }
      if(m.target)assigned.add(m.target);
    }
    const speed=m.target?6:3.6;
    m.tracking=!!m.target;m.target=null;
    const dx=within(x,s.canvas.width)-m.x,dy=within(y,s.canvas.height)-m.y;
    const k=Math.min(.14,speed/(Math.hypot(dx,dy)||1));
    m.dx=dx*k;m.dy=dy*k;m.x+=m.dx;m.y+=m.dy;
  }
  if(t%100===20&&mirrors.length<4){
    let slot=0;
    while(mirrors.some(m=>m.slot===slot))slot++;
    const [x,y]=[[.18,.53],[.82,.53],[.36,.24],[.64,.24]][slot];
    mirrors.push({slot,x:s.canvas.width*x,y:s.canvas.height*y,age:0,cool:0,uses:3});
    sfx('switch');
  }
  // A bank shot makes the mirrors a threat even to players who hold fire.
  if(t%97===68&&!p.shift){
    const available=mirrors.filter(m=>m.age>=28&&!m.cool);
    const m=available[Math.floor(t/97)%available.length];
    if(m){
      const a=Math.atan2(m.y-p.y,m.x-p.x);
      s.pushLightning({x:p.x,y:p.y,dx:5*Math.cos(a),dy:5*Math.sin(a),damage:9,size:8,bondColor:'#ffc24b'});
    }
  }
}
// Consume the original shot. Lock the return to the player's current location
// and give them time to move. Reflected rounds cannot multiply again.
export function mirrorHit(shot,damage){
  const pair=s.run.pair;
  if(!pair?.mirrors||pair.pilot.health<=0||shot.reflected)return false;
  const m=pair.mirrors.find(m=>m.age>=28&&!m.cool&&Math.hypot(shot.x-m.x,shot.y-m.y)<26);
  if(!m)return false;
  const a=angle(m);
  s.pushLightning({x:m.x,y:m.y,dx:5.4*Math.cos(a),dy:5.4*Math.sin(a),
    size:10,damage:2*damage,bondColor:'#ff7761',reflected:true,wait:22});
  m.cool=40;
  if(--m.uses===0)pair.mirrors.splice(pair.mirrors.indexOf(m),1);
  sfx('switch');return true;
}
export function spectaclesTurn(pair,hurt){
  const {pilot:p,ai}=pair;
  const f=pair.cycle||0;
  if(p.health>0)superTurn(pair,hurt);
  else pair.mirrors=[];
  twinBeam(pair,hurt);
  if(ai.health>0&&p.health>0&&!p.shift&&!pair.focus&&!pair.twin){
    // Move in beside the cockpit to couple the lenses, then split for the rush.
    const side=p.x<s.canvas.width/2?1:-1;
    const close=f>=48&&f<161;
    const x=within(p.x+side*(close?92:215),s.canvas.width);
    const y=within(p.y+(close?12:64*Math.sin(pair.clock*.054)),s.canvas.height);
    const dist=Math.hypot(x-ai.x,y-ai.y);
    const k=Math.min(.27,18/(dist||1))*(ai.slowTimer>0?1-ai.slowedBy:1);
    if(ai.slowTimer>0)ai.slowTimer--;
    ai.x+=(x-ai.x)*k;ai.y+=(y-ai.y)*k;
  }
  if(!together(pair)&&pair.ray?.kind==='beam')pair.ray=null;
  if(!p.shift||p.health<=0)optics(pair,hurt);
}

// Glasses protects Brock while he stores energy. The exposed AI is a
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
  if(f>=137&&f<161&&pair.ray)beam(pair,hurt,p.superMode?60:48);
  if(f===161){pair.ray=null;p.barrier=0;}
  if(f===167)lock(pair,'rush');
  if(f>=203&&f<239){
    const r=pair.ray;
    if(f===203){sfx('boost');r.active=true;}
    const speed=(p.superMode?17:14)+p.stage*1.6;
    const x=p.x+speed*Math.cos(r.a),y=p.y+speed*Math.sin(r.a);
    // Stop at the edge instead of sliding sideways out of the warning lane.
    if(!r.stopped){
      p.x=within(x,w);p.y=within(y,h);
      r.stopped=p.x!==x||p.y!==y;
    }
    if(!r.hit&&Math.hypot(p.x-s.player.x,p.y-s.player.y)<50){hurt(p.superMode?45:36);r.hit=true;}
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
function drawSuper(c,pair){
  const {pilot:p,superAge:t}=pair;
  if(!p.superMode||p.health<=0)return;
  c.save();c.translate(p.x,p.y);
  const glow=c.createRadialGradient(0,0,33,0,0,auraRadius);
  glow.addColorStop(0,'#ffb30015');glow.addColorStop(.82,'#ff980053');glow.addColorStop(1,'#ffdb6566');
  c.fillStyle=glow;c.beginPath();c.arc(0,0,auraRadius,0,7);c.fill();
  ring(c,0,0,auraRadius,t>45?'#ffdc52':'#fff5bd',3);
  for(let i=0;i<24;i++){
    c.rotate(Math.PI/12);
    const y=62+10*Math.sin(t*.16+i*1.4);
    c.fillStyle=i%3?'#ffbe37bd':'#fff9be';
    c.beginPath();c.moveTo(-5,y);c.lineTo(4,89);c.lineTo(5,y+7);c.fill();
  }
  c.restore();
  for(const m of pair.mirrors){
    c.save();c.translate(m.x,m.y);
    const k=Math.min(1,m.age/28);c.scale(k,k);
    c.strokeStyle=m.tracking?'#ffcf65':'#70eeff88';c.lineWidth=5;
    c.beginPath();c.moveTo(0,0);c.lineTo(-10*(m.dx||0),-10*(m.dy||0));c.stroke();
    c.rotate(.22*Math.sin(pair.clock*.035+m.slot));
    c.fillStyle=m.cool?'#382960':'#216b9c';c.strokeStyle=m.cool?'#a59be0':'#ffe58d';c.lineWidth=3;
    c.beginPath();c.moveTo(0,-30);c.lineTo(19,-16);c.lineTo(19,16);
    c.lineTo(0,30);c.lineTo(-19,16);c.lineTo(-19,-16);c.closePath();c.fill();c.stroke();
    c.strokeStyle='#abfaff';c.lineWidth=4;
    c.beginPath();c.moveTo(-13,6);c.lineTo(7,-16);c.moveTo(-5,14);c.lineTo(13,-5);c.stroke();
    c.fillStyle='#ffda76';
    for(let j=0;j<m.uses;j++)c.fillRect((j-(m.uses-1)/2)*8-2,33,4,4);
    c.restore();
  }
  for(const b of s.lightning)if(b.reflected&&b.wait){
    c.save();c.setLineDash([7,9]);c.strokeStyle='#ffac70af';c.lineWidth=2;
    c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x+b.dx*270,b.y+b.dy*270);c.stroke();
    c.fillStyle='#ffe19a';c.font='bold 17px monospace';c.textAlign='center';c.fillText('×2',b.x,b.y-34);
    c.restore();
  }
}
export function drawBrock(c,pair){
  const {pilot:p,ai,ray,cycle:f=0}=pair;
  drawSuper(c,pair);
  if(pair.twin&&ai.health>0){
    for(const r of pair.twin.rays)rayArt(c,r);
    c.save();c.fillStyle='#98ffff';c.font='bold 16px monospace';c.textAlign='center';
    c.fillText('TWIN BEAM '+pair.twin.wave+'/2',within(ai.x,s.canvas.width),Math.max(24,ai.y-48));c.restore();
  }
  if(pair.focus&&ai.health>0)rayArt(c,pair.focus);
  for(const {unit,radius,a,closed} of pair.screens||[]){
    if(!unit.barrier||ai.health<=0||unit.health<=0)continue;
    c.save();c.translate(unit.x,unit.y);c.rotate(a);
    const flash=pair.clock-unit.flashAt<6;
    if(closed){
      const energy=unit.barrier/(p.superMode?160:125);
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
      c.beginPath();c.arc(0,0,radius,-1.13,1.13);c.strokeStyle=ink;c.lineWidth=width;c.stroke();
    }
    for(const side of [-1,1])ring(c,radius*Math.cos(1.13),side*radius*Math.sin(1.13),4,'#ffeda7',3);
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
  const label=p.shift?'EVADE':ray?.kind==='beam'?'MAGNIFIER':ray?'RUSH':p.barrier?'BARRIER':p.superMode?'SUPER':f>=239?'EXPOSED':'CHARGING';
  const x=within(p.x,s.canvas.width),y=p.y>s.canvas.height-102?p.y-75:p.y+74;
  c.fillStyle='#060b20';c.fillRect(x-49,y-12,98,22);
  c.fillStyle='#ff745b';c.fillRect(x-49,y-15,98*p.health/p.maxHealth,4);
  c.fillStyle=ray?'#ffcf70':'#85ffff';c.fillRect(x-49,y+7,98*(f<203?f/203:0),3);
  c.textAlign='center';c.font='bold 14px monospace';c.fillText(label,x,y+2);
}
