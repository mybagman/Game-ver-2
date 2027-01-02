// Stage five runs on the combat clock, including the escape.
import * as s from './state.js';
import {radio as say} from './radio.js';
import {sfx} from './sound.js';
import {jammed} from './subterfuge.js';
import {bowDelay,bowImpact} from './heavyGlitch.js';
const tau=2*Math.PI,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const alive=e=>e?.health>0&&s.enemies.includes(e);
export const clamp=x=>Math.min(1,Math.max(0,x));
export function belt(){
  return {tick:0,scroll:0,cave:0,chamber:0,escape:0,fracture:0,rocks:[],dust:[],mines:[],smoke:[],copies:[],ready:{[-1]:65,1:65},squad:[],nextRock:460,serial:0};
}
function craft(kind,x,y,size,hp,pilot){
  const e={type:kind,boss:kind==='lang'||kind==='disciple',raider:true,x,y,size,health:hp,maxHealth:hp,pilot,level:1,heading:Math.PI/2};
  s.pushEnemy(e);return e;
}
function guns(e,count,spread,speed,damage,missile=false,art=missile?"rocket":e.lang||e.type==="projection"?"lance":null){
  const a=angle(e,s.aimTarget());
  for(let i=0;i<count;i++){
    const dir=a+(i-(count-1)/2)*spread;
    s.pushLightning({x:e.x,y:e.y,dx:speed*Math.cos(dir),dy:speed*Math.sin(dir),
      art,damage,size:missile?10:7,bondColor:missile?'#ff6435':'#ffca73',seeking:missile?95:0});
  }
}
export function guideRocket(l){
  l.seeking--;
  const a=angle(l,s.aimTarget()),b=Math.atan2(l.dy,l.dx);
  const dir=b+Math.max(-.029,Math.min(.029,Math.atan2(Math.sin(a-b),Math.cos(a-b))));
  l.dx=4.1*Math.cos(dir);l.dy=4.1*Math.sin(dir);
}
export function disciplePass(){
  const z=s.run.belt;
  if(!z.disciple){
    if(s.enemies.some(e=>!e.emplacement&&e.health>0))return true;
    // Approach beside the central HUD before turning into the head-on run.
    const lane=s.player.x<s.canvas.width/2 ? .74 : .26;
    z.disciple=craft('disciple',s.canvas.width*lane,-42,88,3200,'Sax');
    Object.assign(z.disciple,{clock:0,power:0,guards:[-1,1].map(side=>({side,ready:0}))});
    say('SAX','We have pushed past our limits!',125);
    return true;
  }
  if(alive(z.disciple))return true;
  if(!z.inside){
    z.inside=true;s.addScore(150);
    say('GLITCH','The breach is open. Missile racks on both walls.');
  }
  return false;
}
function mine(z,e){
  if(z.mines.length>=s.langMineLimit)return;
  const a=angle(e,s.aimTarget());
  z.mines.push({x:e.x,y:e.y,dx:Math.cos(a)*1.8,dy:Math.sin(a)*1.8,age:0});
}
// Line up, commit to a short intercept, then brake and reacquire. A sidestep
// can beat the committed run. The next pass starts from the other flank.
function saxCourse(z,e,p,t){
  const {width:w,height:h}=s.canvas,phase=t%320,r=e.size/2;
  const closing=phase>=66&&phase<242,d=dist(e,p);
  const bound=(x,max)=>Math.max(r,Math.min(max-r,x));
  let dx,dy;
  if(closing){
    if(phase===66||!e.intercept||t>=e.intercept.until){
      const lead=Math.min(24,d/12);
      const x=bound(p.x+(p.vx||0)*lead,w),y=bound(p.y+(p.vy||0)*lead,h);
      e.intercept={x,y,until:t+(d>210?30:8)};
    }
    const goal=d<172?p:e.intercept;
    const speed=Math.min(6.6,Math.max(-3.4,(d-100)*.09));
    const a=angle(e,goal);
    dx=speed*Math.cos(a);dy=speed*Math.sin(a);
    if(dist(e,goal)<32)e.intercept=null;
  }else{
    const side=Math.floor((t+78)/320)%2?1:-1;
    const lateral=phase>=242?(Math.max(0,285-phase)/43):0;
    const x=t<66?e.x:bound(p.x+side*w*.36*lateral,w);
    dx=Math.max(-4.6,Math.min(4.6,(x-e.x)*.08));
    dy=Math.max(-5,Math.min(5,Math.max(r,h*.17)-e.y));
  }
  // Accelerate into turns and route around any remaining edge emplacements.
  const steer=(v,goal)=>v+Math.max(-.54,Math.min(.54,goal-v));
  e.vx=steer(e.vx||0,dx);e.vy=steer(e.vy||0,dy);
  const x=e.x,y=e.y;
  e.x=bound(x+e.vx,w);
  e.y=t<25&&y<r?y+e.vy:bound(y+e.vy,h);
  for(const b of z.rocks){
    const radius=b.r+r,delta=e.y-b.y;
    if(Math.abs(delta)>=radius)continue;
    const edge=Math.sqrt(radius*radius-delta*delta);
    e.x=b.side<0?Math.max(e.x,edge):Math.min(e.x,w-edge);
  }
  e.heading=angle(e,p);
  const speed=(e.x-x)*Math.cos(e.heading)+(e.y-y)*Math.sin(e.heading);
  e.bow=closing&&speed>.1&&!jammed(e)?45+20*clamp(speed/6.6):0;
}
function saxBow(e,t){
  if(!e.bow||t<e.bowAt)return;
  for(let i=0;i<s.bullets.length;i++){
    const b=s.bullets[i];
    if(b.arc||b.owner!=='player'&&b.owner!=='gold')continue;
    const hit=bowImpact(e,e.heading,b,e.bow);
    if(!hit)continue;
    s.bullets.splice(i,1);
    e.bowAt=t+bowDelay(3);e.bowFlash=s.frameCount;
    if(hit.absorbed)e.power=Math.min(1,e.power+.06);
    else s.pushLightning({...hit,reflected:true,art:'laser'});
    break;
  }
}
export const saxBarrels=[-21,-7,7,21];
function quadSalvo(e,t){
  const a=e.heading,dx=Math.cos(a),dy=Math.sin(a);
  for(const offset of saxBarrels){
    const dir=a+offset*.011;
    s.pushLightning({x:e.x+dx*38-dy*offset,y:e.y+dy*38+dx*offset,
      dx:5.8*Math.cos(dir),dy:5.8*Math.sin(dir),size:8,damage:7+5*e.power,art:'quad'});
  }
  e.quadFlash=t+6;
}
function disciple(z,e){
  const t=++e.clock,p=s.player;
  if(t===126)say('GLITCH','Sax flew with Lang for years. The wars left him a shell.');
  saxCourse(z,e,p,t);
  e.drain=0;
  if(t<40||jammed(e))return;
  saxBow(e,t);
  const range=dist(e,p),close=range<195;
  if(close&&!s.phased()&&!p.invulnerable&&!p.voltronMode){
    e.drain=Math.min(.9,Math.max(0,p.boostMeter));
    p.boostMeter-=e.drain;
  }
  e.power=Math.min(1,Math.max(0,e.power+e.drain/50-(close?0:.006)));
  // Recompute the gap every tick as Sax approaches his 100 px standoff.
  // Share the last shot across weapons so crossing the boundary can't double-fire.
  const gap=close?4+4*clamp((range-100)/95):36+28*clamp((range-195)/325);
  if(t>=48&&(e.lastShot==null||t-e.lastShot>=Math.round(gap))&&(!close||t%72<48)){
    if(close)guns(e,1,0,8,5+5*e.power,false,'laser');
    else guns(e,1,0,6,30+14*e.power,false,'ion');
    e.lastShot=t;
  }
  if(t>=78&&t>=(e.nextQuad||0)){
    quadSalvo(e,t);
    e.nextQuad=t+Math.round(54+42*clamp((range-100)/420));
  }
  // Each shoulder battery can stop one approaching round per cooldown.
  for(const gun of e.guards){
    if(t<gun.ready)continue;
    const x=e.x-gun.side*34*Math.sin(e.heading),y=e.y+gun.side*34*Math.cos(e.heading);
    const i=s.bullets.findIndex(b=>!b.arc&&b.owner==='player'&&dist(b,e)<132&&
      (e.x-b.x)*b.dx+(e.y-b.y)*b.dy>0);
    if(i<0)continue;
    const [b]=s.bullets.splice(i,1);
    Object.assign(gun,{x,y,tx:b.x,ty:b.y,flash:t+5,ready:t+34});
  }
}
export function chamber(){
  const r=s.run,z=r.belt;
  if(!z.entered){
    z.entered=z.tick;z.mines.length=0;z.rocks.length=0;
    say('GLITCH','Lang. Former special forces pilot. He quit AI and made this rock his home.',210);
  }
  return z.tick-z.entered>=215;
}
export function deployLang(){
  const z=s.run.belt;
  const lang=z.lang=craft('lang',s.canvas.width*.5,-60,78,4200,'Lang');
  Object.assign(lang,{lang:true,clock:0,shieldActive:true,repairs:420,shieldHealth:700,lastHit:0});
  say('GLITCH',s.run.chapter.hint,194);
}
function projections(z,e){
  const t=e.clock,p=s.aimTarget(),{width:w,height:h}=s.canvas;
  for(const q of z.copies)if(!alive(q))z.ready[q.side]=t+748;
  z.copies=z.copies.filter(alive);
  for(const side of [-1,1]){
    if(!e.shift&&t>=z.ready[side]&&!z.copies.some(q=>q.side===side)){
      const q=craft('projection',e.x,e.y,e.size,210,'Lang');
      Object.assign(q,{side,paid:true,born:t});z.copies.push(q);
    }
  }
  for(const q of z.copies){
    const x=Math.max(38,Math.min(w-38,p.x+q.side*w*.34));
    const y=Math.max(45,Math.min(h-45,p.y-75+q.side*65*Math.sin(t*.022)));
    q.x+=(x-q.x)*.085;q.y+=(y-q.y)*.085;
    q.heading=angle(q,p);
    if(!e.shift&&t-q.born>=32&&(t%374)%60===(q.side<0?38:54))guns(q,3,.15,5.3,7);
  }
}
// Pick the first trap from the pilot's position, then alternate tactics.
// Commit at cloak, deploy after a variable delay and wait for a clear field.
function reserves(z,e,phase){
  const {width:w,height:h}=s.canvas,p=s.player;
  z.squad=z.squad.filter(alive);
  if(phase===255&&!z.squad.length&&!z.rocks.length){
    const edge=Math.abs(p.x-w/2)>w*.28;
    const type=z.lastTrap?(z.lastTrap==='wing'?'battery':'wing'):edge?'battery':'wing';
    z.plan={type,x:e.x,y:e.y,due:e.clock+32+Math.floor(Math.random()*30),side:p.x<w/2?-1:1};
  }
  if(z.plan&&e.clock>=z.plan.due){
    const {type,x,y,side}=z.plan;
    z.lastTrap=type;z.plan=null;
    if(type==='wing'){
      for(let i=-2;i<=2;i++){
        const q=craft('ambusher',x,y,i?27:35,i?42:85,'Free company');
        Object.assign(q,{slot:i,born:e.clock,paid:true});z.squad.push(q);
      }
    }else{
      for(const flank of [-1,1]){
        const r=Math.min(w*.14,h*.18),x=flank<0?0:w,y=-r-(flank===side?0:h*.14);
        const gun=craft(flank===side?'rack':'sentry',x-flank*r,y,34,130,'Free company');
        Object.assign(gun,{emplacement:true,next:z.tick+72,paid:true});
        z.rocks.push({x,y,r,side:flank,seed:z.tick+flank,gun,drift:(h+2*r)/300});
      }
    }
  }
  for(const q of z.squad){
    const age=e.clock-q.born;
    q.x+=(w*(.5+.145*q.slot+.14*Math.sin(age*.025))-q.x)*.041;
    q.y+=age<205?(h*(.2+.08*Math.abs(q.slot))-q.y)*.04:-6;
    q.heading=angle(q,s.aimTarget());
    if(age<205&&age%85===52+q.slot*6&&!jammed(q))guns(q,1,0,4.4,8);
    if(q.y<-24)q.health=0;
  }
}
function ambush(z,e){
  const t=++e.clock,{width:w,height:h}=s.canvas;
  const phase=t%374,retreat=phase>=255;
  z.fracture=Math.max(z.fracture,clamp((1-e.health/e.maxHealth)*1.55));
  if(e.health<=e.maxHealth*.48||z.escape){
    if(!z.escape)say('GLITCH','The core is splitting! Follow Lang out!');
    if(++z.escape===330)say('Lang','That was my home.');
  }
  const racing=z.escape>0&&z.escape<330;
  if(phase===255){
    z.smoke.push({x:e.x,y:e.y,age:0});
    e.shift=1;
  }
  if(phase===0){e.shift=0;e.flank=e.x<w/2?1:-1;}
  const side=e.flank||1;
  const x=w*(.5+side*(retreat?-.32:.31*Math.cos(phase*.012)));
  const y=h*(racing?.22+.07*Math.sin(t*.03):.34+.19*Math.sin(t*.015));
  e.x+=(x-e.x)*(retreat?.056:.048);e.y+=(y-e.y)*.055;
  e.heading=angle(e,s.aimTarget());
  e.repairing=e.repairs>0&&retreat&&t-e.lastHit>54&&e.health<e.maxHealth;
  if(e.repairing){
    const gain=Math.min(.55,e.repairs,e.maxHealth-e.health);
    e.health+=gain;e.repairs-=gain;
  }
  projections(z,e);
  reserves(z,e,phase);
  if(phase===119||phase===192)guns(e,2,.92,4,12,true);
  if(t<50||retreat)return;
  if([12,26,40,98,158,218].includes(phase))guns(e,3,.15,5.3,14);
  if(phase===80||phase===150||phase===230)mine(z,e);
}
function obstacles(z,hurt){
  const {width:w,height:h}=s.canvas,p=s.player;
  if(!z.inside&&z.tick%55===0){
    const i=z.tick/55;
    z.dust.push({x:w*((i*.618)%1),y:-20,r:7+i%8,dx:Math.sin(i)*.85,dy:1.7+i%3*.35});
  }
  z.dust=z.dust.filter(d=>{
    d.x+=d.dx;d.y+=d.dy;
    if(dist(d,p)<d.r+p.size/2){hurt(6,false,false,d);return false;}
    return d.y<h+22;
  });
  if(z.tick>=z.nextRock&&s.run.pending.length&&s.run.progress<.92&&!alive(z.disciple)){
    const i=z.serial++,side=i%2?1:-1,r=Math.min(w*.21,h*.29)*(1+i%3*.09);
    const rock={x:side<0?0:w,y:-r,r,side,seed:11*i};
    const launcher=z.inside&&i%3!==0;
    const gun=rock.gun=craft(launcher?'rack':'sentry',rock.x-side*r,-r,34,launcher?125:90,'Free company');
    gun.emplacement=true;gun.next=z.tick+100;
    z.rocks.push(rock);z.nextRock=z.tick+(z.inside?170:245);
  }
  z.rocks=z.rocks.filter(b=>{
    b.y+=b.drift||Math.max(1,h/(z.inside?386:490));
    const e=b.gun;
    if(alive(e)){
      e.y=b.y;e.x=b.x-b.side*b.r;e.heading=angle(e,s.aimTarget());
      if(e.y>24&&e.y<h-28&&z.tick>=e.next&&!jammed(e)){
        const rack=e.type==='rack';
        guns(e,rack?2:3,rack?.9:.16,rack?4:4.5,rack?13:8,rack);
        e.next=z.tick+(rack?140:83);
      }
      if(e.y>h+22){e.paid=true;e.health=0;}
    }
    const dy=b.y-p.y,r=b.r+p.size/2;
    if(Math.abs(dy)<r&&dist(b,p)<r){
      p.x=b.x-b.side*Math.sqrt(r*r-dy*dy);
      if(z.tick>=(z.bump||0)){hurt(7,false,false,b);z.bump=z.tick+60;}
    }
    return b.y<h+b.r;
  });
}
export function rockHit(o){
  return s.run.belt?.rocks.some(b=>dist(b,o)<b.r-3);
}
export function beltTurn(hurt){
  const z=s.run.belt;
  if(!z||s.waveTransition)return;
  if(z.finished){
    if(s.frameCount===z.finalCall)say('Lang','Look under the console.',135);
    return;
  }
  z.tick++;
  z.cave=clamp(z.cave+(z.inside?1/165:0));
  if(z.entered)z.chamber=clamp(z.chamber+1/175);
  z.scroll+=z.escape?Math.min(16,2+z.escape*.08):.6+z.cave*1.4-z.chamber*1.65;
  if(!z.entered||z.rocks.length)obstacles(z,hurt);
  const pilot=z.lang||z.disciple;
  const x=pilot?.x,y=pilot?.y;
  if(alive(z.disciple))disciple(z,z.disciple);
  if(z.lang){
    if(alive(z.lang))ambush(z,z.lang);
    else{
      z.finished=true;s.addScore(500);
      for(const q of [...z.copies,...z.squad,...z.rocks.map(b=>b.gun)])q.health=0;
      z.rocks=[];z.squad=[];z.plan=null;
      z.mines=[];z.smoke=[];s.clearLightning();sfx('rupture');
      say('Lang',s.run.chapter.end,207);
      z.finalCall=s.frameCount+210;s.run.clearAt=z.finalCall+140;
      return;
    }
  }
  if(pilot){
    pilot.flightX=pilot.x-x;pilot.flightY=pilot.y-y;
  }
  z.smoke=z.smoke.filter(m=>++m.age<145);
  z.mines=z.mines.filter(m=>{
    m.age++;
    if(m.age<88){m.x+=m.dx;m.y+=m.dy;}
    if(m.age>50&&!m.fuse&&dist(m,s.player)<72)m.fuse=18;
    if(m.fuse&&!--m.fuse){
      if(dist(m,s.player)<68)hurt(16,false,false,m);
      for(let i=0;i<16;i++){
        const a=i*tau/16;
        s.pushExplosion({x:m.x,y:m.y,dx:5*Math.cos(a),dy:5*Math.sin(a),radius:5,color:i%2?'#ff814a':'#ffdf8f',life:13,maxLife:13});
      }
      sfx('blast');return false;
    }
    return m.age<480;
  });
}
