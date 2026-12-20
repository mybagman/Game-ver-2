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

// Hold the patrol clock until the commander is down. Each flight of
// three locks the player's position before breaking from the orbit.
export function interception(reinforce){
  const r=s.run,{width:w,height:h}=s.canvas;
  if(!r.squad){
    if(s.enemies.length)return true;
    s.clearLightning();
    r.squad={start:s.frameCount,drones:[]};
    radio(r.chapter.name,'Goody. Take command.');sfx('intercept');
  }
  const g=r.squad,t=s.frameCount-g.start;
  if(g.done)return false;
  if(t<146)return true;
  if(!g.chief){
    const chief=g.chief={type:'command-ship',goody:true,pilot:'Goody',size:86,x:w/2,y:h*.31,health:420,maxHealth:420};
    s.pushEnemy(chief);
    for(let i=0;i<9;i++){
      const d={type:'satellite-drone',drone:true,slot:i,x:chief.x,y:chief.y,health:36,size:40,fromBoss:true};
      g.drones.push(d);s.pushEnemy(d);
    }
    g.reveal=1;
    r.notice='GOODY   /   SECOND IN COMMAND';r.until=s.frameCount+145;
    radio('GOODY','All nine. On my mark.');sfx('launch');
  }
  const p=g.chief,b=t-146;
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
    const f=phase-60-47*Math.floor(d.slot/3);
    const sweep=ease((f-21)/24)*(1-ease((f-45)/36));
    formation(d,p,w,h,b);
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
const colours=['#ffad42','#a093ff','#61fae5'];
const mix=(a,b,k)=>a+(b-a)*k;
function formation(d,p,w,h,b){
  const a=d.slot*tau/9+b*.017;
  d.x=p.x+Math.cos(a)*Math.min(153,w*.2);
  d.y=p.y+Math.sin(a)*Math.min(102,h*.19);
}

// Each flyby has its own approach, hero pose and banking departure.
// The final dive ends at the exact positions used by the orbit simulation.
export function droneEntrance(c,w,h,g){
  const t=g.reveal++,p=g.chief,unit=Math.min(w/960,h/540);
  const shade=ease(t/20)*(1-ease((t-168)/65));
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
    const i=d.slot,age=t-18*i-4;
    if(age<0)continue;
    const dive=ease((t-176-5*i)/32),approach=ease(age/12),bank=ease((age-19)/17);
    const sign=i%2?1:-1;
    const rail=w*(.1+.1*i),top=h*.115+Math.abs(i-4)*3*unit;
    const sweep=Math.sin(bank*Math.PI);
    const x=mix(p.x,w*.5,approach)+sign*85*unit*Math.sin(approach*Math.PI);
    const y=mix(p.y,h*.5,approach);
    const k=h>0.66*w?1.25:1;
    const size=mix(mix(.24,6.35*unit,approach),k,bank);
    formation(d,p,w,h,0);
    const cx=mix(mix(x,rail,bank)+sign*sweep*w*.21,d.x,dive);
    const cy=mix(mix(y,top,bank)-sweep*h*.1,d.y,dive);
    if(age===7)sfx('dronePass',i);
    if(t===176+5*i&&i%3===0)sfx('turn');
    const tilt=sign*(sweep*.78+(1-approach)*.63);
    const heading=mix(Math.PI/2,bearing(d),dive);
    sprites.push({d,cx,cy,size,tilt,heading,age,dive});
  }
  sprites.sort((a,b)=>a.size-b.size);
  for(const {d,cx,cy,size,tilt,heading,age,dive} of sprites){
    const colour=colours[Math.floor(d.slot/3)];
    const trail=Math.sin(dive*Math.PI);
    if(trail>0)shape(c,colour+'aa',cx-7,cy,cx+7,cy,cx,cy-h*.33*trail);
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
    c.font='bold 21px monospace';c.textAlign='center';c.fillStyle='#fff';
    c.fillText(String(d.slot+1),0,7);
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
  c.fillStyle=ink;c.fillRect(p.x-77,p.y+57,154,23);
  c.fillStyle=gold;c.fillRect(p.x-77,p.y+77,154*p.health/p.maxHealth,3);
  c.font='bold 13px monospace';c.textAlign='center';
  c.fillText('GOODY  /  '+g.drones.length+' DRONES',p.x,p.y+72);
  c.restore();
}
