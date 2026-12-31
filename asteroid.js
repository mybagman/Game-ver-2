// Stage five runs on the combat clock, including the escape.
import * as s from './state.js';
import {scene,sfx} from './sound.js';
import {jammed} from './subterfuge.js';
const tau=2*Math.PI,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const alive=e=>e?.health>0&&s.enemies.includes(e);
export const clamp=x=>Math.min(1,Math.max(0,x));
export function belt(){
  return {tick:0,scroll:0,cave:0,chamber:0,escape:0,fracture:0,rocks:[],dust:[],mines:[],smoke:[],copies:[],nextRock:460,serial:0};
}
function say(name,text,frames=195){
  s.run.radio=name+'   /   '+text;s.run.radioUntil=s.frameCount+frames;
}
function craft(kind,x,y,size,hp,pilot){
  const e={type:kind,boss:kind==='lang'||kind==='disciple',raider:true,x,y,size,health:hp,maxHealth:hp,pilot,level:1,heading:Math.PI/2};
  s.pushEnemy(e);return e;
}
function guns(e,count,spread,speed,damage,missile=false){
  const a=angle(e,s.aimTarget());
  for(let i=0;i<count;i++){
    const dir=a+(i-(count-1)/2)*spread;
    s.pushLightning({x:e.x,y:e.y,dx:speed*Math.cos(dir),dy:speed*Math.sin(dir),
      damage,size:missile?10:7,bondColor:missile?'#ff6435':'#ffca73',seeking:missile?95:0});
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
    z.disciple=craft('disciple',s.canvas.width/2,-42,63,1150,'Vale');
    z.disciple.clock=0;
    say('VALE','Lang taught us to fly without a machine in our heads.');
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
  if(z.mines.length>=10)return;
  const a=angle(e,s.aimTarget());
  z.mines.push({x:e.x,y:e.y,dx:Math.cos(a)*1.8,dy:Math.sin(a)*1.8,age:0});
}
function disciple(z,e){
  const t=++e.clock,{width:w,height:h}=s.canvas;
  e.x=w*(.5+.28*Math.sin(t*.016));e.y=Math.min(-42+t*4,h*(.27+.09*Math.sin(t*.024)));
  e.heading=angle(e,s.aimTarget());
  if(t<60||jammed(e))return;
  if(t%61===0)guns(e,5,.19,4.7,10);
  if(t%136===0)mine(z,e);
  if(t%210===0)guns(e,2,.95,4,13,true);
}
export function chamber(){
  const r=s.run,z=r.belt;
  if(!z.entered){
    z.entered=z.tick;z.mines.length=0;z.rocks.length=0;
    say('GLITCH','Lang. Former special forces pilot. He quit AI and made this rock his home.',210);
  }
  if(z.tick-z.entered<215)return;
  r.deployed=true;
  const lang=z.lang=craft('lang',s.canvas.width*.5,-60,78,4200,'Lang');
  Object.assign(lang,{lang:true,clock:0,shieldActive:true,repairs:420,shieldHealth:700,lastHit:0});
  scene('boss',4);sfx('intercept');say('Lang','I am unrelenting.');
}
function projections(z,e){
  for(const q of z.copies)q.health=0;
  z.copies=[-1,1].map(side=>{
    const q=craft('projection',e.x,e.y,e.size,105,'Lang');
    q.side=side;q.paid=true;return q;
  });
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
  if(phase===65)projections(z,e);
  z.copies=z.copies.filter(alive);
  for(const q of z.copies){
    const a=t*.022+(q.side<0?Math.PI:0);
    q.x+=(Math.max(38,Math.min(w-38,e.x+Math.cos(a)*w*.27))-q.x)*.09;
    q.y+=(Math.max(42,e.y+Math.sin(a)*h*.18)-q.y)*.09;
    q.heading=angle(q,s.aimTarget());
  }
  if(t<50||retreat)return;
  if(phase===12||phase===26||phase===40||phase===98||phase===158||phase===218){
    guns(e,3,.15,5.3,14);
    for(const q of z.copies)guns(q,3,.15,5.3,7);
  }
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
    b.y+=Math.max(1,h/(z.inside?386:490));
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
  if(!z||s.waveTransition||z.finished)return;
  z.tick++;
  z.cave=clamp(z.cave+(z.inside?1/165:0));
  if(z.entered)z.chamber=clamp(z.chamber+1/175);
  z.scroll+=z.escape?Math.min(16,2+z.escape*.08):.6+z.cave*1.4-z.chamber*1.65;
  if(!z.entered)obstacles(z,hurt);
  const pilot=z.lang||z.disciple;
  const x=pilot?.x,y=pilot?.y;
  if(alive(z.disciple))disciple(z,z.disciple);
  if(z.lang){
    if(alive(z.lang))ambush(z,z.lang);
    else{
      z.finished=true;s.addScore(500);
      for(const q of z.copies)q.health=0;
      z.mines=[];z.smoke=[];s.clearLightning();sfx('rupture');
      say('Lang',s.run.chapter.end);s.run.clearAt=s.frameCount+150;return;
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
