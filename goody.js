import * as s from './state.js';
import {sfx,dialogue} from './sound.js';
import {drawLeader} from './pilots.js';
import {shape} from './drawing/ronin.js';
import {ring} from './drawing/armada.js';

const tau=Math.PI*2;
const bearing=o=>Math.atan2(s.player.y-o.y,s.player.x-o.x);
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
function radio(who,line){
  s.run.radio=who+'   /   '+line;s.run.radioUntil=s.frameCount+144;
  dialogue(who,line);
}
function fire(o,a,speed){
  s.pushLightning({x:o.x,y:o.y,dx:Math.cos(a)*speed,dy:Math.sin(a)*speed,
    damage:o.drone?7:12,size:8,bondColor:o.drone?'#ffa35e':'#fb7882'});
}

// Hold the patrol clock until the commander is down. Only the gunners
// break orbit to strafe. The other flights keep the formation alive.
export function interception(reinforce){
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
      const d={type:'satellite-drone',drone:true,slot:i,role:roles[Math.floor(i/3)],maxHealth:36,x:chief.x,y:chief.y,health:36,size:40,fromBoss:true};
      g.drones.push(d);s.pushEnemy(d);
    }
    g.reveal=1;
    r.notice='GOODY   /   SECOND IN COMMAND';r.until=s.frameCount+145;
    sfx('launch');
  }
  const p=g.chief,b=t-146;
  if(b===1)radio('GOODY','All nine. On my mark.');
  if(!s.enemies.includes(p)||p.health<=0){
    s.filterEnemies(e=>!e.drone&&e!==p);
    g.done=true;s.addScore(250);r.cash+=10;sfx('clear');
    r.notice='GOODY DOWN   /   +10 SALVAGE';r.until=s.frameCount+105;
    r.radioUntil=0;r.sector=2;
    return false;
  }
  g.drones=g.drones.filter(d=>d.health>0&&s.enemies.includes(d));
  p.x=w*(.5+.235*Math.sin(b*.013));p.y=h*(.35+.066*Math.sin(b*.02));
  p.heading=bearing(p);
  // Stagger reinforcements between drone volleys. The formation limit
  // counts escorts separately from Goody and his nine satellites.
  if(b>=90&&(b-90)%210===0){
    const count=s.enemies.filter(e=>e.escortFlight&&e.health>0).length;
    if(count<3)reinforce(Math.min(2,3-count),(b-90)/210);
  }
  const phase=b%252;
  for(const d of g.drones){
    formation(d,p,w,h,b);
    if(d.role==='shield'){
      // Each projector owns one independently breakable panel.
      d.angle=p.heading+(d.slot%3-1)*.94;
      if(b>0&&(b-1)%180===0)d.charge=30;
      continue;
    }
    if(d.role==='repair'){
      if(b%150===30+50*(d.slot%3)){
        let target=null;
        for(const ally of s.enemies){
          if(ally===d||!(ally.goody||ally.drone||ally.escortFlight))continue;
          if(!(ally.health>0&&ally.health<ally.maxHealth))continue;
          if(!target||ally.health/ally.maxHealth<target.health/target.maxHealth)target=ally;
        }
        if(target){
          target.health=Math.min(target.maxHealth,target.health+6);
          d.patient=target;d.until=b+26;
        }
      }
      if(b>=d.until||d.patient?.health<=0)d.patient=null;
      continue;
    }
    const f=b%126-60;
    const sweep=ease((f-21)/24)*(1-ease((f-45)/36));
    if(f===0)d.lock={x:s.player.x,y:s.player.y};
    d.x+=(w*(.5+(d.slot%3-1)*.29)-d.x)*sweep;
    d.y+=(h*.52-d.y)*sweep;
    if(d.lock){
      if(f===39||f===49)fire(d,Math.atan2(d.lock.y-d.y,d.lock.x-d.x),4.4);
      if(f>=49)d.lock=null;
    }
  }
  if(phase===222||(!g.drones.length&&phase%62===30)){
    for(let j=-3;j<=3;j++)fire(p,p.heading+j*.23,4.2);
    sfx('cannon');
  }
  return true;
}
const radius=74,halfArc=.47;
export function interceptDroneShield(b,damage){
  const g=s.run.squad;
  if(!g?.chief||g.done||g.reveal||g.chief.health<=0||b.megaCannon)return false;
  const x=b.x-g.chief.x,y=b.y-g.chief.y,r=Math.hypot(x,y);
  if(Math.abs(r-radius)>8)return false;
  for(const d of g.drones){
    if(!d.charge||d.health<=0||x*Math.cos(d.angle)+y*Math.sin(d.angle)<r*Math.cos(halfArc))continue;
    d.charge=Math.max(0,d.charge-damage);
    d.flash=s.frameCount+5;
    if(!d.charge)sfx('switch');
    return true;
  }
  return false;
}
const roles=['gun','shield','repair'];
const colours=['#ffad42','#a093ff','#61fae5'];
const mix=(a,b,k)=>a+(b-a)*k;
function formation(d,p,w,h,b){
  const a=(d.slot%3*3+Math.floor(d.slot/3))*tau/9+b*.017;
  d.x=p.x+Math.cos(a)*Math.min(153,w*.2);
  d.y=p.y+Math.sin(a)*Math.min(102,h*.19);
}

// Every pass starts and ends at its own combat position.
export function droneEntrance(c,w,h,g){
  const t=g.reveal++,p=g.chief,unit=Math.min(w/960,h/540);
  g.flybyTime=t;
  const shade=ease(t/20)*(1-ease((t-212)/36));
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
    const i=d.slot,age=t-16-24*i;
    const k=h>0.66*w?1.25:1;
    const approach=ease(age/12),bank=ease((age-18)/14);
    const depth=approach-bank;
    const swing=(i%2?1:-1)*(Math.sin(Math.PI*approach)-Math.sin(Math.PI*bank));
    const cx=mix(d.x,w*.5,depth)+swing*68*unit;
    const cy=mix(d.y,h*.5,depth)-Math.abs(swing)*28*unit;
    const size=mix(k,6.35*unit,depth);
    if(age===5)sfx('dronePass',i);
    const heading=mix(bearing(d),Math.PI/2,depth);
    sprites.push({d,cx,cy,size,tilt:swing*.55,heading,age});
  }
  sprites.sort((a,b)=>a.size-b.size);
  for(const {d,cx,cy,size,tilt,heading,age} of sprites){
    const colour=colours[Math.floor(d.slot/3)];
    c.save();c.translate(cx,cy);c.scale(size,size);c.rotate(tilt);
    if(age>=8&&age<=22){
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
  if(t>=248){g.reveal=0;sfx('overdrive');}
}

function drone(c,d,t,heading){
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
    if(d.lock)ring(c,0,0,26+2*Math.sin(t*.33),'#ff6745',3);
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
  const ink='#090e25',gold='#ffbf58',red='#cc4939';
  if(!g.reveal)for(const d of g.drones){
    if(d.charge){
      const a=d.angle;
      c.strokeStyle='#a093ff88';c.lineWidth=2;
      c.beginPath();c.moveTo(d.x,d.y);c.lineTo(p.x+radius*Math.cos(a),p.y+radius*Math.sin(a));c.stroke();
      c.beginPath();c.arc(p.x,p.y,radius,a-halfArc,a+halfArc);
      c.strokeStyle='#8154ff73';c.lineWidth=12;c.stroke();
      c.strokeStyle=d.flash>s.frameCount?'#fff':'#d1c6ff';c.lineWidth=1+d.charge/10;c.stroke();
    }
    if(d.patient){
      const q=d.patient,u=1-(d.until-(t-146))/26;
      c.strokeStyle='#61fae5';c.lineWidth=3;
      c.beginPath();c.moveTo(d.x,d.y);c.lineTo(q.x,q.y);c.stroke();
      const x=mix(d.x,q.x,u),y=mix(d.y,q.y,u);
      c.fillStyle='#fff';c.fillRect(x-2,y-8,4,16);c.fillRect(x-8,y-2,16,4);
      ring(c,q.x,q.y,q.size*.6+5*u,'#61fae5',2);
    }
    c.strokeStyle=d.lock?'#ffb863b0':'#58e5ff42';c.lineWidth=1.6;
    c.beginPath();c.moveTo(d.x,d.y);c.lineTo(d.lock?.x??p.x,d.lock?.y??p.y);c.stroke();
    if(d.lock)ring(c,d.lock.x,d.lock.y,19,'#ff7b5b');
    c.save();c.translate(d.x,d.y);
    if(h>0.66*w)c.scale(1.25,1.25);
    drone(c,d,t,bearing(d));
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
  c.fillStyle=ink;c.fillRect(p.x-37,p.y+47,74,19);
  c.fillStyle=gold;c.fillRect(p.x-37,p.y+64,74*p.health/p.maxHealth,3);
  c.font='bold 13px monospace';c.textAlign='center';
  c.fillText('GOODY',p.x,p.y+60);
  c.restore();
}
