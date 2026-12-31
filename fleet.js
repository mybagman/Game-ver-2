import {drainShield} from './shields.js';
import {jammed,lost,lockTarget} from './subterfuge.js';
// Hollow flight doctrine. Timers advance in simulation frames.
import * as s from './state.js';
import {sfx} from './sound.js';
import {spawnRedSquares,spawnTriangles} from './utils.js';

const strike=e=>e.type==='red-square'||e.type==='triangle';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const bearing=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const move=(e,a,v)=>{e.x+=Math.cos(a)*v;e.y+=Math.sin(a)*v;};
function lock(e,frames){
  e.aim=bearing(e,lockTarget(e));e.windup=frames;
}
// Castle moves along a rank, then locks its firing lanes until the volley ends.
function flyRook(e,speed){
  const hard=e.health<=e.maxHealth/2;
  if(e.contactDelay>0)e.contactDelay--;
  if(e.windup){
    if(--e.windup)return;
    const dx=Math.cos(e.aim),dy=Math.sin(e.aim);
    for(const lane of e.lanes)for(let i=0;i<(lane===0?2:3);i++){
      const v=lane===0?6.6:5.3;
      s.pushLightning({x:e.x-lane*dy,y:e.y+lane*dx,dx:dx*v,dy:dy*v,
        kinetic:true,size:9,damage:lane===0?15:10,bondColor:lane===0?'#ff7154':'#ffbf53',wait:i*9});
    }
    sfx('rookGun');
    e.follow=e.lanes.length===2;
    e.reload=e.follow?13:hard?46:62;
    if(!e.follow)e.flank=e.x<s.canvas.width/2 ? .76 : .24;
    return;
  }
  if(!e.follow&&e.flank){
    const gap=s.canvas.width*e.flank-e.x;
    e.x+=Math.sign(gap)*Math.min(Math.abs(gap),speed*(hard?7:5));
  }
  if(--e.reload>0)return;
  e.lanes=e.follow?(hard?[-68,0,68]:[0]):[-44,44];
  lock(e,e.follow?28:35);
}
export function fly(e){
  if(jammed(e))return;
  if(lost(e)&&!e.rush){
    e.windup=0;
    // Search the arena without tracking the pilot through camouflage.
    const a=s.frameCount*.009+(e.serial||0);
    const waypoint={x:s.canvas.width*(.5+.3*Math.cos(a)),y:s.canvas.height*(.5+.26*Math.sin(a))};
    e.heading=bearing(e,waypoint);move(e,e.heading,e.speed||1);return;
  }
  const red=e.type==='red-square',p=lockTarget(e),d=distance(e,p);
  e.heading=bearing(e,p);
  const speed=e.slowTimer>0?1-(e.slowedBy||0):1;
  if(e.slowTimer>0)e.slowTimer--;
  if(e.rook)return flyRook(e,speed);
  if(e.rush>0){
    move(e,e.aim,speed*(e.salvo?10:8.4));
    if(!--e.rush){e.recover=50;e.salvo=false;}
  }else if(e.recover>0){
    e.recover--;move(e,e.aim+Math.PI,speed*.85);
  }else if(e.windup>0){
    if(!--e.windup){
      if(red){e.rush=36;sfx('turn');}
      else{
        s.pushLightning({x:e.x,y:e.y,dx:Math.cos(e.aim)*6,dy:Math.sin(e.aim)*6,size:9,damage:16});
        e.reload=101+e.serial%39;
      }
    }
  }else if(red){
    if(d<270)lock(e,39);
    else move(e,bearing(e,p),speed*e.speed);
  }else{
    const a=bearing(e,p);
    move(e,a,speed*e.speed*Math.max(-1,Math.min(1,(d-260)/65)));
    move(e,a+Math.PI/2,speed*(e.serial%2?1:-1)*.89);
    e.reload??=22+e.serial*13%62;
    if(--e.reload<=0 && d<500)lock(e,32);
  }
}

export function support(e){
  if(jammed(e))return;
  e.heading=bearing(e,lockTarget(e));
  e.angle=(e.angle||0)+.045;
  const allies=s.enemies.filter(a=>strike(a)&&a.health>0&&!a.entry&&!a.attachedTo&&!a.salvo);
  const score=a=>distance(e,a)-(a.windup||a.rush?170:0)-(a===e.ward?65:0);
  e.pilotLevel??=1+Math.floor(s.wave/7);
  e.capacity=60+30*e.pilotLevel;
  e.integrity??=e.capacity;
  if(e.overload && !--e.overload)e.integrity=e.capacity;
  const ward=e.overload?null:allies.filter(a=>!s.enemies.some(b=>b!==e&&b.ward===a))
    .sort((a,b)=>score(a)-score(b))[0];
  e.ward=ward;
  const slow=e.slowTimer>0?1-(e.slowedBy||0):1;
  if(e.slowTimer>0)e.slowTimer--;
  if(ward){
    const a=bearing(s.player,ward)+(e.serial%2 ? .74:-.74);
    const pos={x:ward.x+68*Math.cos(a),y:ward.y+68*Math.sin(a)};
    move(e,bearing(e,pos),Math.min(distance(e,pos),3.2*slow));
  }else{
    // Hold an offset firing position so the pincer has room to cross.
    const d=distance(e,s.player);
    move(e,e.heading,Math.max(-1,Math.min(1,(d-230)/60))*1.9*slow);
    move(e,e.heading+Math.PI/2,(e.serial%2?1:-1)*1.25*slow);
  }
  const linked=!!ward&&distance(e,ward)<164;
  e.shieldActive=linked;
  if(lost(e)){e.mirrors=null;e.freeTime=0;return;}
  if(!linked){
    e.freeTime=(e.freeTime??(e.serial%4)*9)+1;
    if(e.freeTime===55){
      const dx=Math.sin(e.heading)*74,dy=-Math.cos(e.heading)*74;
      e.mirrors=[-1,1].map(side=>{
        const x=Math.max(14,Math.min(s.canvas.width-14,e.x+side*dx));
        const y=Math.max(14,Math.min(s.canvas.height-14,e.y+side*dy));
        return {x,y,aim:bearing({x,y},lockTarget(e))};
      });
      sfx('switch');
    }
    if(e.freeTime===100){
      for(const m of e.mirrors){
        s.pushLightning({x:m.x,y:m.y,dx:5*Math.cos(m.aim),dy:5*Math.sin(m.aim),size:8,damage:12});
      }
      e.mirrors=null;e.freeTime=0;
    }
    return;
  }
  e.mirrors=null;e.freeTime=0;
  // Damage persists across ward switches. Return one bolt per frame of impact
  // so a point-blank spread cannot deal an entire ship's health at once.
  let echo=null;
  for(let i=s.bullets.length-1;i>=0;i--){
    const b=s.bullets[i];
    if(distance(ward,b)>46||b.megaCannon)continue;
    const hit=drainShield(e,'integrity',b.damage||10,s.weaponType(b));
    if(!hit.spent)continue;
    if(hit.remaining)b.damage=hit.remaining;
    else s.bullets.splice(i,1);
    echo=b;
    if(hit.broken){
      e.overload=120;e.shieldActive=false;e.ward=null;
      break;
    }
  }
  if(echo){
    const a=Math.atan2(-echo.dy,-echo.dx);
    s.pushLightning({x:echo.x,y:echo.y,dx:5*Math.cos(a),dy:5*Math.sin(a),size:6,damage:9});
  }
}
function assemble(d){
  const available=()=>s.enemies.filter(e=>strike(e)&&e.health>0&&!e.attachedTo);
  const need=3+(d.stage||1)-available().length;
  if(need>0){
    spawnRedSquares(Math.ceil(need/2),true);
    spawnTriangles(Math.floor(need/2),true);
  }
  d.attachments=available().sort((a,b)=>distance(a,d)-distance(b,d)).slice(0,6);
  d.attachments.forEach((a,i)=>{
    Object.assign(a,{attachedTo:d,slot:2*Math.PI*i/d.attachments.length,windup:0,rush:0,recover:0,salvo:false});
    delete a.vx;delete a.vy;
  });
  d.phase='gather';d.clock=0;d.vulnerable=false;
}
export function fleetYard(d){
  if(!d.phase || (d.vulnerable&&d.clock>=155))assemble(d);
  d.clock++;d.angle+=.008;d.pulse=Math.sin(d.angle*8)*3;
  const w=s.canvas.width,h=s.canvas.height;
  d.ring=Math.min(112,w*.29,h*.28);
  if(d.phase!=='aim'){
    d.x+=(w*(.5+.14*Math.sin(d.angle))-d.x)*.026;
    d.y+=(h*(.42+.07*Math.cos(d.angle))-d.y)*.026;
  }
  const bound=(v,n)=>Math.max(d.ring+14,Math.min(n-d.ring-14,v));
  d.x=bound(d.x,w);d.y=bound(d.y,h);
  if(d.vulnerable)return;
  d.attachments=d.attachments.filter(a=>a.health>0&&s.enemies.includes(a));
  if(d.clock===80)d.phase='shield';
  if(d.clock===175){d.phase='aim';}
  for(const a of d.attachments){
    const angle=a.slot+Math.min(d.clock,175)*.022;
    const speed=d.clock<80 ? .085:1;
    a.x+=(d.x+d.ring*Math.cos(angle)-a.x)*speed;
    a.y+=(d.y+d.ring*Math.sin(angle)-a.y)*speed;
    a.visualOrbitX=a.x;a.visualOrbitY=a.y;
    if(d.clock===175)a.aim=bearing(a,s.aimTarget());
  }
  if(!d.attachments.length||d.clock>=232){
    for(const a of d.attachments)Object.assign(a,{attachedTo:null,rush:44,salvo:true,windup:0});
    d.attachments=[];d.vulnerable=true;d.phase='open';d.clock=0;sfx('launch');
  }else if(d.clock===92||d.clock===148){
    const spread=1+(d.stage||1);
    for(let j=-spread;j<=spread;j++){
      const a=bearing(d,s.aimTarget())+j*.31;
      s.pushLightning({x:d.x,y:d.y,dx:4*Math.cos(a),dy:4*Math.sin(a),damage:13,size:7});
    }
  }
}
