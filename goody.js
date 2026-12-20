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
    const a=d.slot*tau/9+b*.017;
    const k=ease(b/54),f=phase-60-47*Math.floor(d.slot/3);
    const sweep=ease((f-21)/24)*(1-ease((f-45)/36));
    d.x=p.x+Math.cos(a)*k*Math.min(153,w*.2);
    d.y=p.y+Math.sin(a)*k*Math.min(102,h*.19);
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
export function drawSquad(c,g){
  if(!g||g.done)return;
  const {width:w,height:h}=s.canvas,t=s.frameCount-g.start;
  c.save();
  if(t<201){
    const u=ease(t/124),exit=ease((t-140)/61);
    c.save();c.translate(w*.5,h*(-.42+.59*u-.72*exit));
    const scale=w/238*(1+.56*u);
    c.scale(scale,scale);c.globalAlpha=.85*u;
    drawLeader(c,{x:0,y:0,heading:Math.PI/2,page:s.run.chapter,beat:t});
    c.restore();
  }
  const p=g.chief;
  if(!p){c.restore();return;}
  const ink='#090e25',gold='#ffbf58',red='#cc4939';
  for(const d of g.drones){
    c.strokeStyle=d.lock?'#ffb863b0':'#58e5ff42';c.lineWidth=1.6;
    c.beginPath();c.moveTo(d.x,d.y);c.lineTo(d.lock?.x??p.x,d.lock?.y??p.y);c.stroke();
    if(d.lock)ring(c,d.lock.x,d.lock.y,19,'#ff7b5b');
    const colour=['#ffad42','#a093ff','#61fae5'][Math.floor(d.slot/3)];
    c.save();c.translate(d.x,d.y);
    if(h>0.66*w)c.scale(1.25,1.25);
    // All nine share the same armoured hub. Wing colours identify trios.
    ring(c,0,0,16,ink,10);
    ring(c,0,0,16,colour,3);
    c.save();c.rotate(bearing(d));
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      shape(c,ink,-21,9,-12,23,11,22,23,9,9,8,-9,7);
      shape(c,d.lock?'#ff4b33':colour,-15,11,-10,19,10,18,17,11,5,14,-7,13);
      shape(c,'#fff',-11,12,-8,16,4,15);
      c.restore();
    }
    shape(c,d.lock?'#fff0a3':colour,25,0,11,-6,11,6);
    c.restore();
    c.fillStyle=ink;c.beginPath();c.arc(0,0,13,0,tau);c.fill();
    c.font='bold 21px monospace';c.textAlign='center';c.fillStyle='#fff';
    c.fillText(String(d.slot+1),0,7);
    if(d.lock)ring(c,0,0,26+2*Math.sin(t*.33),'#ff6745',3);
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
  c.fillStyle=ink;c.fillRect(p.x-77,p.y+57,154,23);
  c.fillStyle=gold;c.fillRect(p.x-77,p.y+77,154*p.health/p.maxHealth,3);
  c.font='bold 13px monospace';c.textAlign='center';
  c.fillText('GOODY  /  '+g.drones.length+' DRONES',p.x,p.y+72);
  c.restore();
}
