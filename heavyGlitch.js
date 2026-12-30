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
    if(!(e.health>0)||e.entry||e.flyby||e.shift||e.type==='reflector')continue;
    const x=e.x-from.x,y=e.y-from.y,u=Math.max(0,Math.min(1,(x*dx+y*dy)/len));
    if(Math.hypot(x-u*dx,y-u*dy)<=radius+(e.size||e.width||30)/2)visit(e);
  }
}
function strike(e,damage){
  s.damageEnemy(e,damage,'ram',{tow:true,glitchShot:true});
}
export function bore(w,from){
  const rank=w.ranks[1];
  if(!rank||!w.boreHits)return;
  sweep(from,s.goldStar,15,e=>{
    if(!w.boreHits.has(e)){w.boreHits.add(e);strike(e,15*rank);}
  });
}
export function startTow(w){
  const p=s.player,g=s.goldStar,rank=w.ranks[2],dx=g.x-p.x,dy=g.y-p.y,d=Math.hypot(dx,dy);
  // Swing towards open space, then converge on the original anchor.
  const side=(s.canvas.height/2-p.y)*dx-(s.canvas.width/2-p.x)*dy<0?-1:1;
  const swing=side*Math.min(d*.3,18*rank);
  const duration=Math.ceil(d/(23+6*rank));
  return {x:g.x,y:g.y,ox:p.x,oy:p.y,sx:-dy/d*swing,sy:dx/d*swing,
    hit:new Set(),duration,elapsed:0,until:s.frameCount+duration+3};
}
export function pull(w){
  const p=s.player,d=w.tow;
  // Respect the collision pass if a solid obstacle stopped the previous step.
  if(d.last&&Math.hypot(p.x-d.last.x,p.y-d.last.y)>1){w.tow=null;return;}
  const u=Math.min(1,++d.elapsed/d.duration),arc=Math.sin(Math.PI*u);
  const from={x:p.x,y:p.y};
  p.x=u===1?d.x:d.ox+(d.x-d.ox)*u+d.sx*arc;
  p.y=u===1?d.y:d.oy+(d.y-d.oy)*u+d.sy*arc;
  d.last={x:p.x,y:p.y};
  p.targetRotation=Math.atan2(p.y-from.y,p.x-from.x);
  s.run.glideX=s.run.glideY=0;
  sweep(from,p,25,e=>{
    if(!d.hit.has(e)){d.hit.add(e);strike(e,25);}
  });
  if(u===1){w.tow=null;s.run.kit.docked=true;}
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
    if(!(e.health>0)||e.flyby||e.entry||e.shift||e.type==='reflector'||!frontal(e))continue;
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
export function bowBlock(k,l){
  const w=k.wingman,rank=w?.ranks[3],t=s.frameCount,p=s.player;
  if(!rank||!heavyDocked()||!advancing()||t<w.bowAt||l.destination)return false;
  const x=l.x-p.x,y=l.y-p.y,d=Math.hypot(x,y);
  if(d>65||forward(x,y)<=d*.5||x*l.dx+y*l.dy>=0)return false;
  w.bowAt=t+bowDelay(rank);w.bowFlash=t;
  k.effects.push({x:l.x,y:l.y,t,r:25,color:'#79f6ff'});
  // Glancing hits bounce out as friendly rounds. Head-on hits feed the armour.
  if(Math.abs(x*l.dy-y*l.dx)>d*Math.hypot(l.dx,l.dy)*.28){
    s.pushBullet({x:l.x,y:l.y,dx:10*x/d,dy:10*y/d,owner:'player',glitchShot:true,
      size:6,color:'#86ffff',damage:Math.min(24,l.damage||8)});
    return 'deflect';
  }
  return 'absorb';
}
export function drawBow(c,w){
  const p=s.player,t=s.frameCount,active=w.ranks[3]&&advancing(),flash=t-w.bowFlash<7;
  c.save();c.translate(p.x,p.y);c.rotate(p.rotation);
  c.strokeStyle=flash?'#ffffff':'#7deaff';
  c.globalAlpha=flash ? .95 : active ? .67 : .27;
  c.lineWidth=active?3:1.5;
  c.beginPath();c.arc(0,0,active?65:43,-Math.PI/3,Math.PI/3);c.stroke();
  if(active){
    const u=t%24/24;
    c.globalAlpha=.48*(1-u);
    c.beginPath();c.arc(0,0,45+20*u,-1,1);c.stroke();
  }
  c.restore();
}
