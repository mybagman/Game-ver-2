import * as s from './state.js';
import {sfx} from './sound.js';

export const bowDelay=rank=>54-12*rank;
export const tubeDelay=rank=>108-18*rank;
export const torpedoDamage=rank=>24+8*rank;
export function heavyDocked(){
  const {run:r,goldStar:g,player:p}=s;
  return r.kit?.id===2&&r.kit.docked&&r.guard&&g.alive&&g.health>0&&
    !p.voltronMode&&!g.voltronMerged&&!(r.empUntil>s.frameCount)&&!r.kit.wingman?.tow;
}
export function fitArmour(k){
  const g=s.goldStar,bonus=50*(k.wingman?.ranks[3]||0),delta=bonus-(k.glitchArmour||0);
  if(!delta)return;
  k.glitchArmour=bonus;
  g.maxHealth+=delta;
  if(g.alive)g.health=Math.min(g.maxHealth,g.health+delta);
}
function forward(x,y){
  const a=s.player.rotation;
  return x*Math.cos(a)+y*Math.sin(a);
}
function advancing(){
  return forward(s.player.vx||0,s.player.vy||0)>.1;
}
export function frontal(source,projectile=false){
  if(!source||!heavyDocked())return false;
  const p=s.player;
  const [x,y]=projectile&&(source.dx||source.dy)?[-source.dx,-source.dy]:[source.x-p.x,source.y-p.y];
  return forward(x,y)>.5*Math.hypot(x,y);
}
// Sweep the entire segment so small targets cannot slip between simulation ticks.
function sweep(from,to,radius,visit){
  const dx=to.x-from.x,dy=to.y-from.y,len=dx*dx+dy*dy||1;
  for(const group of [s.enemies,s.diamonds,s.tanks,s.walkers,s.mechs,s.dropships])for(const e of group){
    if(!(e.health>0)||e.entry||e.flyby||e.shift||s.protectedLang(e)||e.type==='reflector')continue;
    const x=e.x-from.x,y=e.y-from.y,u=Math.max(0,Math.min(1,(x*dx+y*dy)/len));
    if(Math.hypot(x-u*dx,y-u*dy)<=radius+(e.size||e.width||30)/2)visit(e);
  }
}
function strike(e,damage){
  s.damageEnemy(e,damage,'kinetic',{tow:true,glitchShot:true});
}
export function bore(w,from){
  const rank=w.ranks[1];
  if(!rank||!w.boreHits)return;
  sweep(from,s.goldStar,15,e=>{
    if(!w.boreHits.has(e)){w.boreHits.add(e);strike(e,15*rank);}
  });
}
export const cableHP=rank=>36+24*rank;
export const winchDelay=rank=>270-45*rank;
export const pistonRadius=rank=>90+25*rank;
export const pistonDamage=rank=>18*rank;
export function launchCable(w){
  const hp=cableHP(w.ranks[0]);
  w.cable={hp,max:hp};
}
export function cableHit(l,x0,y0){
  const {run:r,goldStar:g,player:p,frameCount:t}=s,k=r.kit,w=k?.wingman,line=w?.cable;
  if(!line||!g.alive||l.destination||r.guard&&!w.tow)return false;
  const dx=g.x-p.x,dy=g.y-p.y,len=Math.hypot(dx,dy);
  if(len<40)return false;
  // Sweep the projectile across the cable, excluding the two hulls.
  const side0=((x0-p.x)*dy-(y0-p.y)*dx)/len;
  const side1=((l.x-p.x)*dy-(l.y-p.y)*dx)/len;
  const u=side0===side1?1:Math.max(0,Math.min(1,side0/(side0-side1)));
  if(Math.abs(side0+(side1-side0)*u)>3+(l.size||4)/2)return false;
  const x=x0+(l.x-x0)*u,y=y0+(l.y-y0)*u;
  const along=((x-p.x)*dx+(y-p.y)*dy)/len;
  if(along<=p.size/2+3||along>=len-g.size/2-2)return false;
  line.hp-=l.damage??8;line.flash=t+6;
  k.effects.push({x,y,r:line.hp>0?14:38,t,color:'#ff9948'});
  if(line.hp<=0){
    w.cable=w.anchor=w.tow=w.boreHits=null;
    w.cooldown=t+winchDelay(w.ranks[0]);r.guard=true;k.docked=false;
    r.notice='Cable broken • Glitch returning';r.until=t+95;sfx('hit');
  }
  return true;
}
export function startTow(w){
  const p=s.player,g=s.goldStar,rank=w.ranks[2],dx=g.x-p.x,dy=g.y-p.y;
  const duration=Math.ceil(Math.hypot(dx,dy)/23);
  if(rank){
    const radius=pistonRadius(rank),angle=Math.atan2(dy,dx);
    // One pulse in the direction of the pull, including both flanks.
    sweep(p,p,radius,e=>{
      if((e.x-p.x)*dx+(e.y-p.y)*dy>=-1e-6)strike(e,pistonDamage(rank));
    });
    w.shock={x:p.x,y:p.y,angle,radius,at:s.frameCount};
    sfx('repulseGun');
  }
  return {x:g.x,y:g.y,ox:p.x,oy:p.y,hit:new Set(),duration,elapsed:0,until:s.frameCount+duration+3};
}
export function drawWinch(c,w){
  const {player:p,goldStar:g,frameCount:t}=s,line=w.cable,m=w.shock;
  c.save();
  if(line){
    const f=line.hp/line.max;
    c.strokeStyle=t<line.flash?'white':f<.34?'#ff6755':f<.67?'#ffce64':'#99eeff';
    c.lineWidth=w.tow?4:2;
    c.beginPath();c.moveTo(p.x,p.y);c.lineTo(g.x,g.y);c.stroke();
  }
  if(m&&t-m.at<18){
    const u=(t-m.at+1)/18;
    c.globalAlpha=1-u;
    for(const [width,ink] of [[14,'#42cfff66'],[3,'#c4ffff']]){
      c.strokeStyle=ink;c.lineWidth=width;c.beginPath();
      c.arc(m.x,m.y,m.radius*(1-(1-u)**3),m.angle-Math.PI/2,m.angle+Math.PI/2);c.stroke();
    }
  }
  c.restore();
}
export function pull(w){
  const p=s.player,d=w.tow;
  // Respect the collision pass if a solid obstacle stopped the previous step.
  if(d.last&&Math.hypot(p.x-d.last.x,p.y-d.last.y)>1){w.tow=w.cable=null;return;}
  const u=Math.min(1,++d.elapsed/d.duration);
  const from={x:p.x,y:p.y};
  p.x=u===1?d.x:d.ox+(d.x-d.ox)*u;
  p.y=u===1?d.y:d.oy+(d.y-d.oy)*u;
  d.last={x:p.x,y:p.y};
  p.targetRotation=Math.atan2(p.y-from.y,p.x-from.x);
  s.run.glideX=s.run.glideY=0;
  sweep(from,p,25,e=>{
    if(!d.hit.has(e)){d.hit.add(e);strike(e,25);}
  });
  if(u===1){w.tow=w.cable=null;s.run.kit.docked=true;}
}
export function ramTick(k,w,shot){
  const p=s.player,g=s.goldStar,t=s.frameCount;
  if(advancing()){
    const hits=w.ramHits??=new WeakMap();
    sweep(g,g,13,e=>{
      if(t<(hits.get(e)||0)||!frontal(e))return;
      hits.set(e,t+45);strike(e,18);
      k.effects.push({x:g.x,y:g.y,t,r:28,color:'#91faff'});
    });
  }
  const rank=w.ranks[4];
  if(!rank||t<w.tubeAt)return;
  let target,nearest=720;
  for(const group of [s.enemies,s.diamonds,s.tanks,s.walkers,s.mechs,s.dropships])for(const e of group){
    if(!(e.health>0)||e.flyby||e.entry||e.shift||s.protectedLang(e)||e.type==='reflector'||!frontal(e))continue;
    const d=Math.hypot(e.x-g.x,e.y-g.y);
    if(d<nearest){target=e;nearest=d;}
  }
  if(!target)return;
  w.tubeAt=t+tubeDelay(rank);
  shot(g,Math.atan2(target.y-g.y,target.x-g.x),torpedoDamage(rank),{
    torpedo:true,glitchShot:true,missile:true,proximity:false,plasma:true,ballistic:true,
    size:11,color:'#85eeff',aoeRadius:55+10*rank
  },11);
  sfx('siegeGun');
}
// Sax and Heavy Armour use the same 120-degree arc, kinetic exception
// and angle of incidence. A glancing round exits along the local normal.
export function bowImpact(hull,angle,l,radius=65){
  if(s.isKinetic(l)||l.destination)return;
  const x=l.x-hull.x,y=l.y-hull.y,d=Math.hypot(x,y);
  if(d>radius||x*Math.cos(angle)+y*Math.sin(angle)<=d*.5||x*l.dx+y*l.dy>=0)return;
  if(Math.abs(x*l.dy-y*l.dx)<=d*Math.hypot(l.dx,l.dy)*.28)return {absorbed:true};
  return {x:l.x,y:l.y,dx:10*x/d,dy:10*y/d,size:6,damage:Math.min(24,l.damage||8)};
}
export function bowBlock(k,l){
  const w=k.wingman,rank=w?.ranks[3],t=s.frameCount,p=s.player;
  if(!rank||!heavyDocked()||!advancing()||t<w.bowAt)return false;
  const hit=bowImpact(p,p.rotation,l);
  if(!hit)return false;
  w.bowAt=t+bowDelay(rank);w.bowFlash=t;
  k.effects.push({x:l.x,y:l.y,t,r:25,color:'#79f6ff'});
  // Glancing hits bounce out as friendly rounds. Head-on hits feed the armour.
  if(!hit.absorbed){
    s.pushBullet({...hit,owner:'player',glitchShot:true,color:'#86ffff'});
    return 'deflect';
  }
  return 'absorb';
}
export function drawBow(c,w){
  drawBowWave(c,s.player,s.player.rotation,w.ranks[3]&&advancing()?65:43,w.bowFlash);
}
export function drawBowWave(c,p,angle,radius,flashAt){
  const t=s.frameCount,active=radius>43,flash=t-flashAt<7;
  c.save();c.translate(p.x,p.y);c.rotate(angle);
  c.strokeStyle=flash?'#ffffff':'#7deaff';
  c.globalAlpha=flash ? .95 : active ? .67 : .27;
  c.lineWidth=active?3:1.5;
  c.beginPath();c.arc(0,0,radius,-Math.PI/3,Math.PI/3);c.stroke();
  if(active){
    const u=t%24/24;
    c.globalAlpha=.48*(1-u);
    c.beginPath();c.arc(0,0,radius-20+20*u,-1,1);c.stroke();
  }
  c.restore();
}
