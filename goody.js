import {drainShield} from './shields.js';
import {jammed,lost,lockTarget} from './subterfuge.js';
import {approachBoss} from './encounter.js';
import {flock,steer,recall,drawRecall} from './boids.js';
import * as s from './state.js';
import {sfx,dialogue} from './sound.js';
import {drawLeader} from './pilots.js';
import {shape} from './drawing/ronin.js';
import {ring} from './drawing/armada.js';

const tau=Math.PI*2;
const bearing=(o,q=s.aimTarget())=>Math.atan2(q.y-o.y,q.x-o.x);
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
function radio(who,line){
  s.run.radio=who+'   /   '+line;s.run.radioUntil=s.frameCount+144;
  dialogue(who,line);
}
const angleTo=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const target=s.aimPoint;

// The shell flies to the marked point even if the player moves. All
// fragments share hit tracking to avoid stacking damage at the epicentre.
export function launch(o,to,power=0,airstrike=false){
  const a=angleTo(o,to),speed=power?8:6;
  s.pushLightning({x:o.x,y:o.y,dx:speed*Math.cos(a),dy:speed*Math.sin(a),
    destination:to,airstrike,power,speed,bondColor:power?'#ff6345':'#ffb340'});
  sfx(power?'cannon':'blast');
}
export function advanceShell(l,factor){
  const end=l.destination,dist=Math.hypot(end.x-l.x,end.y-l.y),step=l.speed*factor;
  if(dist>step){
    l.x+=(end.x-l.x)*step/dist;l.y+=(end.y-l.y)*step/dist;return true;
  }
  if(l.airstrike){
    for(const [radius,life,color] of [[32,10,'#ff78214d'],[19,7,'#ffaf48cd'],[10,5,'#fff7cd']]){
      s.pushExplosion({...end,radius,life,color,dx:0,dy:0});
    }
  }
  const count=6+4*l.power,speed=3+.36*l.power,hits=new Set();
  for(let i=0;i<count;i++){
    const a=tau*i/count+Math.atan2(l.dy,l.dx);
    s.pushLightning({...end,dx:Math.cos(a)*speed,dy:Math.sin(a)*speed,
      damage:6+2*l.power,size:5,bondColor:l.bondColor,hits,scatter:true,kinetic:true});
  }
  sfx('blast');return false;
}

// Select a real incoming round by closest predicted approach, ignoring
// retreating shots and shots that would pass outside the protected area.
function incoming(o,radius){
  let best=null,soon=30;
  for(const b of s.bullets){
    const dx=b.dx,dy=b.dy,v=dx*dx+dy*dy;
    if(!v||b.megaCannon)continue;
    const x=o.x-b.x,y=o.y-b.y,t=(x*dx+y*dy)/v;
    if(t<=0||t>=soon||Math.abs(x*dy-y*dx)>radius*Math.sqrt(v))continue;
    soon=t;best=b;
  }
  return best;
}
function dodge(d,b){
  if(b>=d.ready){
    const shot=incoming(d,27);
    if(shot){
      d.ready=b+74;d.bank=Math.atan2(shot.dy,shot.dx)+(d.slot%2?1:-1)*Math.PI/2;
    }
  }
  if(b>=d.ready-74&&b<d.ready-46&&d.bank!=null){
    const u=(b-d.ready+74)/28,k=92*Math.sin(u*Math.PI);
    d.goalX+=Math.cos(d.bank)*k;d.goalY+=Math.sin(d.bank)*k;
  }
}
function mend(d,units,amount,b){
  d.links=[];
  for(const q of units){
    if(q.health<=0||q.health>=q.maxHealth)continue;
    q.health=Math.min(q.maxHealth,q.health+amount);
    d.links.push(q);
  }
  d.until=b+25;
}

function command(g,w,h,b){
  const p=g.chief,f=b%420,away=ease((f-10)/44)*(1-ease((f-227)/49));
  const deployed=f>=31&&f<253;
  const guns=g.drones.filter(d=>!jammed(d)&&d.role==='gun');
  const repairs=g.drones.filter(d=>!jammed(d)&&d.role==='repair');
  const guards=g.drones.filter(d=>!jammed(d)&&d.role==='shield');
  const threat=deployed?null:incoming(p,78);
  if(threat)g.focus=angleTo(p,threat);
  if(f===0&&!threat)g.focus=p.heading;
  const spacing=h>.66*w?80:71;
  for(const d of g.drones){
    if(jammed(d))continue;
    // Launch from the fly-in positions, then follow a moving team centre.
    // The front gun leans toward the pilot, the repairer stays behind.
    const a=(d.team*3+Math.floor(d.slot/3))*tau/9+b*.022;
    const homeX=p.x+Math.cos(a)*Math.min(155,w*.20);
    const homeY=p.y+Math.sin(a)*Math.min(109,h*.21);
    if(b===0){d.x=homeX;d.y=homeY;}
    const phase=b*.027+d.team*tau/3;
    const x=w*(.2+d.team*.30+.085*Math.sin(phase))+.14*(s.player.x-w*.5);
    const y=h*(.5+.108*Math.cos(phase)+(d.team===1 ? .06 : 0));
    const angle=bearing({x,y});
    const front=d.role==='gun'?1:d.role==='repair'?-.88:0;
    const side=d.role==='shield' ? .76 : -.38;
    const tx=x+spacing*(front*Math.cos(angle)-side*Math.sin(angle));
    const ty=y+spacing*(front*Math.sin(angle)+side*Math.cos(angle));
    const speed=7.4*(.68+.32*d.health/d.maxHealth);
    steer(d,mix(homeX,tx,away),mix(homeY,ty,away),speed,p);
    if(away>.85||(!away&&f>280&&f<323))dodge(d,b);
    if(b>=d.until&&d.links.length)d.links=[];
  }
  recall(g,p,f-292,s.canvas);
  if(f===218&&g.drones.length)sfx('dronePass',2);
  flock(g.drones.filter(d=>!jammed(d)),s.canvas,spacing);
  // A projector splits its charge between both wingmates in flight.
  // In orbit the surviving projectors concentrate around the incoming shot.
  for(const [i,d] of guards.entries()){
    if(f===0||f===31||f===145||f===276)d.charge=deployed?24:20;
    d.panels=[];
    if(deployed){
      for(const q of g.drones){
        if(q.team!==d.team||q===d)continue;
        d.panels.push({q,a:angleTo(q,incoming(q,35)||s.player),r:32,span:1.29});
      }
    }else{
      const a=(threat?g.focus:p.heading)+(i-(guards.length-1)/2)*(threat ? .62 : .93);
      d.panels.push({q:p,a,r:78,span:threat ? .36 : .49});
    }
  }
  if(f===95||f===196)for(const d of repairs){
    mend(d,g.drones.filter(q=>q.team===d.team&&q!==d),5,b);
  }
  if(f===292&&repairs.length){
    // One shared pulse, divided across the surviving repair beams.
    const units=[p,...g.drones];
    repairs.forEach((d,i)=>mend(d,units.filter((q,j)=>j%repairs.length===i),3*repairs.length,b));
    sfx('switch');
  }
  for(const d of guns){
    if(lost(d)){d.lock=null;continue;}
    const age=f-67-d.team*25;
    if(age===0||age===92){const {x,y}=lockTarget(d);d.lock={x,y};}
    if((age===28||age===120)&&d.lock){launch(d,d.lock);d.lock=null;}
  }
  if(f===324&&guns.length){g.lock=target();}
  if(!guns.length)g.lock=null;
  if(g.lock){
    const a=angleTo(p,g.lock);
    g.core={x:p.x+55*Math.cos(a),y:p.y+55*Math.sin(a),charge:(f-324)/48};
    if(f===372){launch(g.core,g.lock,guns.length);g.lock=null;}
  }
}

// Local hardpoints track with the hull. Each barrel locks a position
// before firing so the player can sidestep the burst.
function batteries(p,b){
  p.turrets??=[-1,0,1].map(side=>({side}));
  for(const gun of p.turrets){
    const a=p.heading,along=gun.side?8:22,cross=gun.side*43;
    gun.x=p.x+along*Math.cos(a)-cross*Math.sin(a);
    gun.y=p.y+along*Math.sin(a)+cross*Math.cos(a);
    const phase=b%420-132-(gun.side+1)*54;
    if(phase===-32)gun.lock=target();
    gun.angle=gun.lock?angleTo(gun,gun.lock):bearing(gun);
    if(phase===0){
      const dx=Math.cos(gun.angle),dy=Math.sin(gun.angle);
      s.pushLightning({x:gun.x+17*dx,y:gun.y+17*dy,dx:6*dx,dy:6*dy,
        size:14,bondColor:'#ff9438',damage:14,kinetic:true,turret:gun.side+1});
      gun.lock=null;sfx('cannon');
    }
  }
}
export function destroySquad(g){
  if(!g?.chief||g.done)return;
  for(const d of g.drones){
    if(d.health<=0)continue;
    d.health=0;
    for(let i=0;i<9;i++)s.pushExplosion({x:d.x,y:d.y,dx:3*Math.cos(i*tau/9),
      dy:3*Math.sin(i*tau/9),radius:4,color:'#ffad45',life:25});
  }
  s.filterEnemies(e=>e!==g.chief&&!e.drone);
  g.drones=[];g.done=true;
  const r=s.run;
  s.addScore(250);r.cash+=10;sfx('clear');
  r.notice='GOODY DOWN   /   +10 SALVAGE';r.until=s.frameCount+105;
  r.radioUntil=0;r.sector=2;
}
export function interception(){
  const r=s.run,{width:w,height:h}=s.canvas;
  if(!r.squad){
    if(s.enemies.length)return true;
    s.clearLightning();
    r.squad={start:s.frameCount,drones:[]};
    radio(r.chapter.name,'You are to defeat this insect, Goody!');sfx('intercept');
  }
  const g=r.squad,t=s.frameCount-g.start;
  if(g.done)return false;
  if(t<146)return true;
  if(!g.chief){
    const chief=g.chief={type:'command-ship',goody:true,pilot:'Goody',size:86,x:w/2,y:h*.31,health:420,maxHealth:420};
    s.pushEnemy(chief);
    for(let i=0;i<9;i++){
      const d={type:'satellite-drone',drone:true,slot:i,team:i%3,ready:0,links:[],role:roles[Math.floor(i/3)],maxHealth:36,x:chief.x,y:chief.y,health:36,size:40,fromBoss:true};
      g.drones.push(d);s.pushEnemy(d);
    }
    approachBoss();
    r.notice='GOODY   /   SECOND IN COMMAND';r.until=s.frameCount+145;
    sfx('launch');
  }
  const p=g.chief,b=t-146;
  if(b===1)radio('GOODY','Attack, my children!');
  if(!s.enemies.includes(p)||p.health<=0){
    destroySquad(g);
    return false;
  }
  g.drones=g.drones.filter(d=>d.health>0&&s.enemies.includes(d));
  p.travel=b?(p.travel||0)+.24+.76*p.health/p.maxHealth:0;
  p.x=w*(.5+.235*Math.sin(p.travel*.013));p.y=h*(.275+.045*Math.sin(p.travel*.02));
  p.heading=bearing(p);
  batteries(p,b);
  command(g,w,h,b);
  return true;
}
export function interceptDroneShield(b,damage){
  const weapon=s.weaponType(b);
  const g=s.run.squad;
  if(!g?.chief||g.done||g.reveal||g.chief.health<=0||b.megaCannon)return false;
  for(const d of g.drones){
    if(!d.charge||d.health<=0)continue;
    for(const {q,a,r,span} of d.panels){
      if(q.health<=0)continue;
      const x=b.x-q.x,y=b.y-q.y,dist=Math.hypot(x,y);
      if(Math.abs(dist-r)>8||x*Math.cos(a)+y*Math.sin(a)<dist*Math.cos(span))continue;
      const hit=drainShield(d,'charge',damage,weapon);
      if(!hit.spent)return false;
      d.flash=s.frameCount+5;
      if(hit.broken)sfx('switch');
      if(hit.remaining)b.damage=hit.remaining;
      return !hit.remaining;
    }
  }
  return false;
}
const roles=['gun','shield','repair'];
const colours=['#ffad42','#a093ff','#61fae5'];
const mix=(a,b,k)=>a+(b-a)*k;
// Every pass starts and ends at its own combat position.
export function droneEntrance(c,w,h,g){
  const t=g.reveal++,p=g.chief,unit=Math.min(w/960,h/540);
  g.flybyTime=t;
  const shade=ease(t/9)*(1-ease((t-84)/16));
  c.save();
  c.fillStyle='rgba(2,7,23,'+shade*.68+')';c.fillRect(0,0,w,h);
  c.save();c.translate(w/2,h/2);
  for(let j=0;j<64;j++){
    c.rotate(2.4);
    const dist=((t*14+j*71)%670)*unit;
    c.globalAlpha=shade*Math.min(.54,dist/(850*unit));
    c.fillStyle=j%3?'#65d5ff':'#fff3db';c.fillRect(dist+110*unit,0,dist*.45,unit*(1+j%3));
  }
  c.restore();
  // Callous withdraws while his second in command takes the field.
  drawSquad(c,g,true);
  const sprites=[];
  for(const d of g.drones){
    const i=d.team*3+Math.floor(d.slot/3),age=t-3-10*i;
    const k=h>0.66*w?1.25:1;
    const approach=ease(age/7),bank=ease((age-9)/8);
    const depth=approach-bank;
    const swing=(i%2?1:-1)*(Math.sin(Math.PI*approach)-Math.sin(Math.PI*bank));
    const cx=mix(d.x,w*.5,depth)+swing*68*unit;
    const cy=mix(d.y,h*.5,depth)-Math.abs(swing)*28*unit;
    const size=mix(k,6.35*unit,depth);
    if(age===2)sfx('dronePass',i);
    const heading=mix(bearing(d),Math.PI/2,depth);
    sprites.push({d,cx,cy,size,tilt:swing*.55,heading,age});
  }
  sprites.sort((a,b)=>a.size-b.size);
  for(const {d,cx,cy,size,tilt,heading,age} of sprites){
    const colour=colours[Math.floor(d.slot/3)];
    c.save();c.translate(cx,cy);c.scale(size,size);c.rotate(tilt);
    if(age>=4&&age<=12){
      c.save();c.rotate(age*.09);c.strokeStyle=colour+'ae';c.lineWidth=.5;
      for(let j=0;j<3;j++){
        c.rotate(tau/3);c.beginPath();c.arc(0,0,32,0,1.55);c.stroke();
      }
      c.restore();
    }
    drone(c,d,t,heading);
    c.restore();
  }
  c.restore();
  if(t>=100){g.reveal=0;sfx('overdrive');}
}

export function drone(c,d,t,heading){
    const colour=colours[Math.floor(d.slot/3)],ink='#090e25';
    // All nine share the same armoured hub. Wing colours identify trios.
    ring(c,0,0,16,ink,10);
    ring(c,0,0,16,colour,3);
    c.save();c.rotate(heading);
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      shape(c,ink,-21,9,-12,23,11,22,23,9,9,8,-9,7);
      shape(c,d.lock?'#ff4b33':colour,-15,11,-10,19,10,18,17,11,5,14,-7,13);
      shape(c,'#fff',-11,12,-8,16,4,15);
      c.restore();
    }
    shape(c,d.lock?'#fff0a3':colour,25,0,11,-6,11,6);
    c.restore();
    // Paired vents and fasteners remain visible on the close pass.
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      for(let q=0;q<3;q++){
        c.fillStyle=ink;c.fillRect(14,-4+q*3,5,1.4);
      }
      for(const y of [-9,9])ring(c,12,y,1.1,'#fff5cb',.7);
      c.restore();
    }
    c.fillStyle=ink;c.beginPath();c.arc(0,0,13,0,tau);c.fill();
    if(d.role==='gun'){
      for(const side of [-1,1]){
        c.save();c.rotate(heading);c.scale(1,side);
        c.fillStyle=ink;c.fillRect(12,6,19,8);
        c.fillStyle=colour;c.fillRect(16,8,14,4);
        c.fillStyle='#fff';c.fillRect(27,8,3,4);c.restore();
      }
      ring(c,0,0,7,'#fff',2);
      for(let i=0;i<4;i++){
        c.rotate(tau/4);c.fillStyle=colour;c.fillRect(-1.5,4,3,7);
      }
    }else if(d.role==='shield'){
      shape(c,'#fff',0,-11,10,-7,8,4,0,12,-8,4,-10,-7);
      shape(c,colour,0,-8,7,-5,5,3,0,8);
    }else{
      c.fillStyle='#fff';c.fillRect(-3,-10,6,20);c.fillRect(-10,-3,20,6);
    }
}
function beam(c,from,to,ink,width){
  c.strokeStyle=ink;c.lineWidth=width;c.beginPath();c.moveTo(from.x,from.y);c.lineTo(to.x,to.y);c.stroke();
}
export function drawSquad(c,g,reveal=false){
  if(!g||g.done)return;
  const {width:w,height:h}=s.canvas,t=s.frameCount-g.start;
  c.save();
  if(t<201&&(!g.chief||g.reveal)){
    const u=ease(t/124),exit=ease((t-140+(g.reveal||0))/61);
    c.save();c.translate(w*.5,h*(-.42+.59*u-.72*exit));
    const scale=w/238*(1+.56*u);
    c.scale(scale,scale);c.globalAlpha=.85*u;
    drawLeader(c,{x:0,y:0,heading:Math.PI/2,page:s.run.chapter,beat:t});
    c.restore();
  }
  const p=g.chief;
  if(!p){c.restore();return;}
  if(!g.reveal)drawRecall(c,g);
  const ink='#090e25',gold='#ffbf58',red='#cc4939';
  if(!g.reveal)for(const d of g.drones){
    if(d.charge)for(const {q,a,r,span} of d.panels){
      if(q.health<=0)continue;
      beam(c,d,{x:q.x+r*Math.cos(a),y:q.y+r*Math.sin(a)},'#a093ff88',1.5);
      c.beginPath();c.arc(q.x,q.y,r,a-span,a+span);
      c.strokeStyle='#8154ff73';c.lineWidth=10;c.stroke();
      c.strokeStyle=d.flash>s.frameCount?'#fff':'#d1c6ff';c.lineWidth=1+d.charge/10;c.stroke();
    }
    for(const q of d.links){
      if(q.health<=0)continue;
      const u=1-(d.until-(t-146))/25;
      beam(c,d,q,'#61fae5',2);
      const x=mix(d.x,q.x,u),y=mix(d.y,q.y,u);
      c.fillStyle='#fff';c.fillRect(x-2,y-8,4,16);c.fillRect(x-8,y-2,16,4);
      ring(c,q.x,q.y,q.size*.6+5*u,'#61fae5',2);
    }
    if(d.role==='repair'){
      for(const q of g.drones)if(q.team===d.team&&q!==d)beam(c,d,q,'#9feeff66',1.6);
    }
  }
  if(!g.reveal)for(const d of g.drones){
    c.save();c.translate(d.x,d.y);
    if(h>0.66*w)c.scale(1.25,1.25);
    const aim=bearing(d),speed=Math.hypot(d.flockX,d.flockY);
    const turn=Math.atan2(d.flockY,d.flockX)-aim;
    drone(c,d,t,aim+(d.lock?0:.55*Math.sin(turn)*Math.min(1,speed/4)));
    c.restore();
  }
  c.save();c.translate(p.x,p.y);c.rotate(p.heading-Math.PI/2);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,ink,-1,-30,21,-42,66,-24,59,19,33,40,0,51);
    shape(c,'#566783',2,-23,23,-35,59,-20,55,13,27,34,2,39);
    shape(c,red,17,-29,47,-19,40,31,15,39);
    shape(c,gold,12,-19,50,-12,48,-6,14,-9);
    for(let i=0;i<3;i++)ring(c,32,3+i*10,4,ink,4);
    shape(c,'#78faff',12,-32,24,-32,17,-54+4*Math.sin(t*.24));
    c.restore();
  }
  shape(c,ink,0,-37,21,-18,16,25,0,46,-16,25,-21,-18);
  shape(c,'#5bdffa',0,-13,13,-5,10,17,0,28,-10,17,-13,-5);
  c.restore();
  if(reveal){c.restore();return;}
  for(const gun of p.turrets||[]){
    c.save();c.translate(gun.x,gun.y);c.rotate(gun.angle);
    ring(c,0,0,6,ink,10);ring(c,0,0,9,gold,2);
    c.fillStyle='#738295';c.fillRect(0,-4,19,8);
    c.fillStyle=gun.lock?'#fff1a2':gold;c.fillRect(14,-5,6,10);
    c.restore();
  }
  if(g.lock){
    const {x,y,charge}=g.core;
    ring(c,x,y,9+16*charge,'#ff562d',6);
    ring(c,x,y,5+8*charge,'#fff090',10+8*charge);
  }
  c.fillStyle=ink;c.fillRect(p.x-37,p.y+47,74,19);
  c.fillStyle=gold;c.fillRect(p.x-37,p.y+64,74*p.health/p.maxHealth,3);
  c.font='bold 13px monospace';c.textAlign='center';
  c.fillText('GOODY',p.x,p.y+60);
  c.restore();
}
