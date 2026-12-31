import {drainShield,shieldCost,shieldHit} from './shields.js';
import {jammed,lost,lockTarget} from './subterfuge.js';
import {approachBoss} from './encounter.js';
import {beamHit} from './specialty.js';
import {deactivateVoltron} from './voltron.js';
import * as s from './state.js';
import {sfx,dialogue} from './sound.js';

const aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const clamp=(x,w)=>Math.max(22,Math.min(w-22,x));
const point=(o,a,d)=>({x:o.x+d*Math.cos(a),y:o.y+d*Math.sin(a)});
const alive=e=>e?.health>0&&s.enemies.includes(e);
function steer(e,x,y,speed){
  const k=Math.min(.085,speed/(Math.hypot(x-e.x,y-e.y)||1));
  e.x+=(x-e.x)*k;e.y+=(y-e.y)*k;
}
const team=[
  ['Rangi','Chain','#ffb84a','Cut the chain!'],
  ['Uso','Saw','#ff6557','My saw is jammed!'],
  ['Raj','Capacitor','#5cffe2','Core overload!']
];
export function crewPass(){
  const r=s.run,y=r.yard;
  if(!y.crew){
    if(s.enemies.length)return true;
    s.clearLightning();
    approachBoss();
    y.crew=team.map(([pilot,bond,color,last],i)=>{
      const health=(i===2?230:280)*(r.hard?1.2:1);
      const e={id:44+i,operator:true,pilot,bond,color,last,type:'operator',size:68,
        health,maxHealth:health,x:s.canvas.width*(.22+.28*i),y:-50-i*38,heading:Math.PI/2};
      s.pushEnemy(e);return e;
    });
    y.age=0;r.notice='KHARN’S CREW';r.until=s.frameCount+105;
    const line='Crew, strip that fighter for parts.';
    r.radio='Kharn   /   '+line;r.radioUntil=s.frameCount+145;
    dialogue('Kharn',line);sfx('intercept');
    return true;
  }
  const hook=y.crew[0];
  if(!alive(hook)){
    hook.flash=0;hook.spark=null;
    y.chain=null;y.links=[];
  }
  if(y.crew.some(alive))return true;
  retireSaws(y);y.chain=y.mist=null;y.links=[];y.energy=y.power=0;
  return false;
}
function retireSaws(y){
  y.blades=[];
  if(!y.saws?.length)return;
  for(const blade of y.saws)blade.health=0;
  s.filterEnemies(e=>!e.sawDrone);y.saws=[];
}
function launchSaws(y,saw,t,w,h){
  if(!alive(saw)){retireSaws(y);return;}
  if(t<64)return;
  y.saws??=[];
  for(const side of [-1,1]){
    const old=y.saws.find(b=>b.side===side);
    if(alive(old))continue;
    if(old){
      old.rebuildAt??=t+240;
      if(t<old.rebuildAt)continue;
      y.saws.splice(y.saws.indexOf(old),1);
    }
    const blade={type:'saw-drone',sawDrone:true,side,fromBoss:true,size:42,
      health:32,maxHealth:32,x:saw.x+side*48,y:saw.y,born:t};
    y.saws.push(blade);s.pushEnemy(blade);sfx('launch');
  }
  for(const blade of y.saws){
    if(!alive(blade))continue;
    if(jammed(blade)){blade.born++;continue;}
    const f=(t-blade.born+(blade.side===1?58:0))%204;
    if(f===108)blade.mark=lost(blade)?null:{...lockTarget(blade)};
    if(f>=141&&f<183&&!blade.mark){blade.rushing=false;continue;}
    if(f===141)blade.angle=aim(blade,blade.mark);
    if(f>=141&&f<183){
      const next=point(blade,blade.angle,y.power?12:9);
      blade.x=clamp(next.x,w);blade.y=clamp(next.y,h);
    }else if(f<108||f>=183){
      blade.mark=null;
      const a=t*.044+(blade.side<0?Math.PI:0);
      steer(blade,clamp(saw.x+86*Math.cos(a),w),clamp(saw.y+68*Math.sin(a),h),7);
    }
    blade.rushing=f>=141&&f<183;
  }
}
// Each whip uses the same chain segments for its artwork and hit detection.
function lash(y,hook,q,hurt){
  const chain=y.chain,k=++chain.age;
  const reach=Math.min(520,distance(hook,chain)+85),a=aim(hook,chain);
  const extend=Math.max(0,Math.min(1,(k-29)/16,(94-k)/19));
  const sweep=Math.max(0,Math.min(1,(k-43)/36));
  chain.paths=[-1,1].map(side=>{
    const path=[hook];
    for(let i=1;i<=20;i++){
      const u=i/20;
      const bend=.18*Math.sin(Math.PI*u)*Math.sin(k*.16-u*4);
      const tip=point(hook,a+side*(.54-1.08*sweep+bend),reach*extend*u);
      const prev=path[i-1],dx=tip.x-prev.x,dy=tip.y-prev.y;
      const v=Math.min(1,Math.max(0,((q.x-prev.x)*dx+(q.y-prev.y)*dy)/(dx*dx+dy*dy||1)));
      if(k>=32&&!s.phased()&&!chain.caught&&!q.dashing&&!q.ramMode&&!q.invulnerable&&
          Math.hypot(prev.x+v*dx-q.x,prev.y+v*dy-q.y)<16){
        hurt(y.power?26:18,false,true,hook,false,'kinetic');chain.caught=true;sfx('hit');
      }
      path.push(tip);
    }
    return path;
  });
  if(k===30)sfx('launch');
  if(!s.phased()&&chain.caught&&k>73&&!q.ramMode&&!q.dashing)steer(q,hook.x,hook.y,y.power?5:3);
  if(k>=94)y.chain=null;
}
function discharge(y,source){
  const raj=source===y.crew?.[2];
  y.mist={x:source.x,y:source.y,age:0,radius:0,raj,
    gap:aim(source,s.player)+(raj ? .24:.84),halfGap:raj ? .62:.39,delay:raj?54:28};
  y.energy=0;sfx('overdrive');
}
function mistTurn(y,hurt){
  const m=y.mist,q=s.player;
  if(!m)return;
  m.radius=(m.raj?3:5)*Math.max(0,++m.age-m.delay);
  const d=distance(m,q),angle=Math.cos(aim(m,q)-m.gap);
  const inBand=Math.abs(d-m.radius)<(m.raj?12:23);
  // Raj leaves two opposite escape lanes and a clear space near the source.
  const exposed=m.raj?d>38&&d<=180&&Math.abs(angle)<Math.cos(m.halfGap):angle<Math.cos(m.halfGap);
  if(!m.hit&&m.age>m.delay&&inBand&&exposed&&canHit(q)){
    hurt(m.raj?8:12,false,true,m);m.hit=true;y.mistSlow=m.raj?24:55;
  }
  if(m.raj?m.radius>=180:m.radius>Math.hypot(s.canvas.width,s.canvas.height)+30)y.mist=null;
}
function rangiGuard(y,hook,t){
  const phase=(t-1)%210;
  if(phase===0)hook.blocks=0;
  if(hook.flash)hook.flash--;
  if(phase>=90||(hook.blocks||0)>=3){y.links=[];return;}
  y.links=Array.from({length:10},(_,i)=>{
    const a=t*.021+Math.floor(i/5)*Math.PI+(i%5)*.175;
    return {...point(hook,a,77),a};
  });
}
function guardLinks(y,source,t,r){
  if(t<source.linksOffline){y.links=[];return;}
  source.linkPower??=80;
  y.links=Array.from({length:18},(_,i)=>{
    const a=t*.029+Math.floor(i/9)*Math.PI+(i%9)*.175;
    return {...point(source,a,r),a};
  });
  if(source.flash)source.flash--;
}
function sawVolley(y,saw,q,hurt,w,h,fire){
    if(fire){
      const angle=aim(saw,q);
      y.blades=[-.32,0,.32].map(offset=>({...point(saw,angle+offset,saw.turret?85:38),a:angle+offset,age:0}));
    }
    y.blades=(y.blades||[]).filter(b=>{
      if(++b.age<26)return true;
      if(b.age===26&&b===y.blades[0])sfx('launch');
      Object.assign(b,point(b,b.a,y.power?8:6));
      if(canHit(q)&&distance(b,q)<22){hurt(16,false,true,b,false,'kinetic');return false;}
      return b.x>-24&&b.x<w+24&&b.y>-24&&b.y<h+24;
    });
}
function crewTurn(y,hurt,w,h){
  const [hook,saw,cell]=y.crew,q=s.player,t=++y.age;
  if(y.power>0)y.power--;
  if(y.energy>=100&&!y.power){
    if(alive(cell))discharge(y,cell);
    y.power=150;y.energy=0;
    for(const e of y.crew.filter(alive)){
      if(e!==cell)e.health=Math.min(e.maxHealth,e.health+24);
      // Leave the centre open instead of firing directly down the escape lane.
      for(const j of [-1,1]){
        const a=aim(e,q)+j*.72;
        s.pushLightning({x:e.x,y:e.y,dx:4*Math.cos(a),dy:4*Math.sin(a),damage:10,size:9,bondColor:'#79ffde',wait:18});
      }
    }
  }
  for(const [i,e] of y.crew.entries()){
    if(!alive(e))continue;
    const x=w*(.28+.22*i+.083*Math.sin(t*.021+i)),z=h*(.398+.053*Math.sin(t*.029+i));
    if(!e.cut&&(e!==cell||t<=40))steer(e,x,z,t<65?7:y.power?6:4);
    e.heading=aim(e,q);
  }
  if(alive(cell)){
    // Park while venting so even a stock shot from the far corner can land.
    const absorb=90,vent=150;
    const cycle=(t+absorb+vent-40)%(absorb+vent);
    cell.collecting=cycle<absorb&&!y.power;
    cell.remaining=y.power?y.power/150:cell.collecting?(absorb-cycle)/absorb:(absorb+vent-cycle)/vent;
    if(cell.flash)cell.flash--;
    if(cell.collecting){
      const ally=alive(saw)?saw:alive(hook)?hook:null;
      if(ally)steer(cell,(ally.x+q.x)*.5,(ally.y+q.y)*.5,6);
      else steer(cell,w*(.5+.23*Math.sin(t*.021)),h*.32,4);
    }
  }
  if(!alive(cell))y.mist=null;
  if(alive(hook)){
    rangiGuard(y,hook,t);
    if(t%187===90)y.chain={x:q.x,y:q.y,age:0};
    if(y.chain)lash(y,hook,q,hurt);
  }else{y.chain=null;y.links=[];}
  launchSaws(y,saw,t,w,h);
  if(alive(saw)){
    sawVolley(y,saw,q,hurt,w,h,t%187===82);
    if(t%187===129)saw.cut={x:q.x,y:q.y,age:0};
    const cut=saw.cut;
    if(cut){
      if(++cut.age===32)cut.angle=aim(saw,cut);
      if(cut.age>=32){
        const next=point(saw,cut.angle,y.power?15:11);
        saw.x=clamp(next.x,w);saw.y=clamp(next.y,h);
        if(distance(saw,q)<63&&!cut.hit&&!q.ramMode&&!q.dashing){
          cut.hit=true;hurt(y.power?37:26,false,true,saw,false,'kinetic');s.run.impactReady=s.frameCount+42;
        }
      }
      if(cut.age>=81)saw.cut=null;
    }
  }
}
function chunk(y,x,z,a,v,r,thrown=false){
  const hp=thrown?10:r>=32?30:20;
  y.scrap.push({x,y:z,r,thrown,hp,max:hp,dx:v*Math.cos(a),dy:v*Math.sin(a),spin:y.tick,kind:thrown?0:y.index%4});
}
function fracture(b,damage){
  b.hp=Math.max(0,b.hp-damage);b.flash=5;
  const y=s.run.yard;
  if(!b.hp){
    sfx('blast');
    y.shards??=[];
    for(let i=0;i<10;i++){
      const a=i*2.4,v=1.1+(i%4)*.86;
      y.shards.push({x:b.x,y:b.y,dx:Math.cos(a)*v,dy:Math.sin(a)*v+1,
        spin:a,life:22+i,hot:i%3===0});
    }
  }
  for(let j=0;j<(b.hp?4:14);j++){
    s.pushExplosion({x:b.x,y:b.y,dx:Math.sin(j*2.4)*3,dy:Math.cos(j*2.4)*3,
      radius:b.hp?2:3+j%7,color:j%2?'#ff8633':'#fff8b4',life:12+j%6});
  }
}
export function coverAt(shot){
  const y=s.run.yard;
  if(!y)return false;
  return y.scrap.find(b=>b.hp>0&&distance(b,shot)<b.r+(shot.size||4)/2)||
    y.gate?.plates.find(b=>b.hp>0&&Math.abs(b.x-shot.x)<=b.width/2&&Math.abs(b.y-shot.y)<20);
}
export function hitWreck(shot,damage){
  const target=coverAt(shot);
  if(!target||shot.hitEnemies?.includes(target))return false;
  fracture(target,damage);return target;
}
export function splashWreck(shot,radius,damage){
  const y=s.run.yard;
  if(!y)return;
  for(const b of [...y.scrap,...(y.gate?.plates||[])]){
    if(b.hp>0&&distance(b,shot)<radius+(b.r||16))fracture(b,damage);
  }
}
function bulkhead(x,w){
  const gap=w*.235,plates=[];
  for(const side of [-1,1]){
    const span=(side<0?x:w-x)-gap,count=Math.ceil(span/94),width=span/count;
    for(let j=0;j<count;j++)plates.push({x:x+side*(gap+(j+.5)*width),y:-45,width,hp:30,max:30});
  }
  return {x,gap,y:-45,plates};
}
export function yardTurn(hurt){
  const {yard:y,pair}=s.run;
  if(!y)return;
  const q=s.player,{width:w,height:h}=s.canvas,t=++y.tick;
  if(y.mistSlow>0)y.mistSlow--;
  if(y.crew?.some(alive))crewTurn(y,hurt,w,h);
  mistTurn(y,hurt);
  if(y.shards)y.shards=y.shards.filter(b=>{
    b.x+=b.dx;b.y+=b.dy;b.spin+=.17;return --b.life>0;
  });
  if(!y.orbit&&t%(pair?91:y.crew?.some(alive)?119:59)===1){
    const i=y.index=(y.index||0)+1;
    chunk(y,w*(.08+.84*((i*.618)%1)),-35,1.57+.22*Math.sin(i),pair?4.5:2+i%3*.43,20+i%4*5);
  }
  y.scrap=y.scrap.filter(b=>{
    if(b.hp===0)return false;
    if(b.flash)b.flash--;
    b.x+=b.dx;b.y+=b.dy;b.spin+=.018;
    if(distance(b,q)<b.r+9&&!pair?.grab?.held){
      if(!q.ramMode&&!q.dashing&&!q.voltronMode&&t>=(y.safe||0)){
        hurt(b.thrown?22:16,false,!!b.thrown,b,true,'kinetic');y.safe=t+32;
      }
      fracture(b,b.hp||0);return false;
    }
    return b.x>-70&&b.x<w+70&&b.y>-70&&b.y<h+70;
  });
  // Broken transverse bulkheads sweep down the flight path. Mark the opening
  // before the bow arrives, then scroll the same geometry through the battle.
  if(!pair){y.gate=null;return;}
  const f=pair.clock%330;
  if(f===120&&(y.route||0)<3290){
    const turn=y.route>=2400?Math.sin((y.route-2400)*Math.PI/300):Math.sin(pair.clock*.013);
    y.gate=bulkhead(w*(.5+.21*turn),w);
  }
  const gate=y.gate;
  if(gate){
    if(f>=180)gate.y+=6;
    for(const b of gate.plates){b.y=gate.y;if(b.flash)b.flash--;}
    const block=gate.plates.find(b=>b.hp>0&&Math.abs(q.x-b.x)<b.width/2+8);
    if(block&&Math.abs(q.y-gate.y)<24&&!gate.hit&&!pair.grab?.held){
      if(q.ramMode)fracture(block,block.hp);
      gate.hit=true;if(!q.dashing&&!q.ramMode)hurt(20,false,false,block,false,'kinetic');
    }
    if(gate.y>h+45||f===0)y.gate=null;
  }
}

// All locks are points in the arena. Moving after lock-on beats the attack.
const canHit=q=>!s.phased()&&!q.invulnerable&&!q.dashing&&!q.ramMode&&!q.boosting&&q.health>0;
export function muzzle(p,side){
  return point(point(p,p.heading+Math.PI/2,side*39),p.heading,47);
}
function cannonTurn(pair,hurt){
  const {pilot:p,clock:t}=pair,q=s.player;
  if(!alive(p)){pair.shells=[];return;}
  const shells=pair.shells??=[],f=t%360;
  if(f===110)pair.volleyHit=false;
  if([110,140,170].includes(f)&&!p.shift&&!pair.grab){
    const a=aim(p,q)+Math.PI/2;
    const gap=f===140?82:32;
    for(const side of [-1,1]){
      const mark=point(s.aimTarget(),a,side*gap);
      shells.push({side,x:clamp(mark.x,s.canvas.width),y:clamp(mark.y,s.canvas.height),
        age:0,radius:64});
    }
  }
  pair.shells=shells.filter(b=>{
    const k=++b.age;
    if(k===21){b.start=muzzle(p,b.side);if(b.side===1)sfx('cannon');}
    if(k===52&&b.side===1)sfx('blast');
    if(k>=52&&k<61&&!pair.volleyHit&&!pair.grab?.held&&canHit(q)&&distance(q,b)<b.radius+6){
      pair.volleyHit=true;hurt(17,false,true,b);deactivateVoltron();
      pair.stunUntil=s.frameCount+21;
      pair.ready=Math.max(pair.ready||0,t+75);
      s.run.empUntil=s.frameCount+120;
      q.boostMeter=Math.max(0,q.boostMeter-25);
      s.goldStarAura.active=s.run.drawingCharge=false;
      q.fireRateBoost=1;q.auraDamageReduction=0;
    }
    return k<70;
  });
}
function spikeTurn(pair,hurt){
  const {ai,clock:t}=pair,q=s.player;
  if(!alive(ai)){pair.spikes=[];return;}
  if(t%320===22&&!pair.grab){
    pair.spikeHit=false;
    pair.spikes=Array.from({length:ai.awakened?5:3},(_,i)=>({
      x:ai.x,y:ai.y,age:0,index:i,angle:i*Math.PI*2/(ai.awakened?5:3)
    }));
  }
  pair.spikes=(pair.spikes||[]).filter(b=>{
    const k=++b.age;
    if(k<=38){
      b.angle+=.091;
      Object.assign(b,point(ai,b.angle,28+k*.94));
      if(k===38)b.mark=point(q,b.angle,(b.index%2)*58);
    }else if(k===60){
      const a=aim(b,b.mark);
      b.dx=5.3*Math.cos(a);b.dy=5.3*Math.sin(a);
      if(!b.index)sfx('launch');
    }else if(k>60){
      b.x+=b.dx;b.y+=b.dy;
      if(!pair.spikeHit&&!pair.grab?.held&&canHit(q)&&distance(q,b)<21){
        hurt(14,false,true,b,true,'kinetic');pair.spikeHit=true;return false;
      }
    }
    return k<258&&b.x>-32&&b.x<s.canvas.width+32&&b.y>-32&&b.y<s.canvas.height+32;
  });
}
// Both hulls use the same arms. Each can reflect while guarding, or
// open its sector to strike. A depleted guard needs two seconds to reset.
function reflectShot(b,source){
  const a=aim(b,s.player);
  s.pushLightning({x:b.x,y:b.y,dx:5*Math.cos(a),dy:5*Math.sin(a),
    size:11,damage:8,bondColor:'#71fffc',wait:10,reflected:true});
  source.spark={x:b.x,y:b.y};
  if(!source.flash)sfx('switch');
  source.flash=12;
}
export function servoField(b){
  const weapon=s.weaponType(b);
  const factor=shieldCost(weapon);
  if(!factor)return 1;
  const y=s.run.yard,hook=s.run.pair?.pilot.turret?s.run.pair.pilot:y?.crew?.[0];
  if(!b.megaCannon&&alive(hook)&&y.links?.some(link=>distance(link,b)<13)){
    if(hook===y.crew?.[0]){
      if(y.age<hook.reflectAt)return 1;
      hook.reflectAt=y.age+15;
      const hit=shieldHit(3-(hook.blocks||0),1,weapon);
      hook.blocks=3-hit.left;
      if(hit.broken)y.links=[];
    }else{
      const hit=drainShield(hook,'linkPower',b.damage||10,weapon);
      if(hit.broken){
        y.links=[];hook.linksOffline=s.run.pair.reactor.age+90;hook.linkPower=80;
        if(hit.remaining){b.damage=hit.remaining;return 1;}
      }
    }
    reflectShot(b,hook);return 0;
  }
  const pair=s.run.pair,p=pair?.pilot;
  if(!p||!alive(p)||b.megaCannon||!pair.servos?.length)return 1;
  const dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy);
  if(d>228||dx*b.dx+dy*b.dy>=0)return 1;
  if(p.absorbing&&d<195&&d>145){
    y.energy=Math.min(100,y.energy+Math.max(8,b.damage||10)*1.6*factor);
    p.flash=8;return 0;
  }
  for(const unit of pair.servos){
    if(unit.health<=0||unit.arm||unit.cool||!unit.end||distance(b,unit.end)>(unit.reflector?29:54))continue;
    const hit=drainShield(unit,'charge',b.damage||10,weapon);
    if(hit.broken)unit.cool=120;
    if(hit.remaining){b.damage=hit.remaining;return 1;}
    reflectShot(b,unit);
    return 0;
  }
  if(p.coreShip)return 1;
  return pair.servos.some(u=>!u.servo||u.health>0) ? .58 : 1;
}
function servoTurn(pair,hurt){
  const {pilot:p}=pair;
  if(!alive(p)||pair.grab){pair.servos=[];pair.arm=null;return;}
  if(!pair.servos?.length){
    pair.servos=(p.turret?[-1,1]:[1]).map((side,i)=>({
      side,charge:38,ready:p.turret?pair.clock+38+i*91:Math.max(85,pair.armReady||0)
    }));
    if(p.turret)for(const unit of pair.servos){
      Object.assign(unit,{type:'battery',servo:true,fromBoss:true,size:62,level:1,
        health:120,maxHealth:120,x:p.x,y:p.y});
      s.pushEnemy(unit);
    }
  }
  for(const unit of pair.servos){
    if(unit.health<=0){unit.arm=null;continue;}
    operateArm(pair,unit,hurt);
    if(p.turret)Object.assign(unit,unit.arm?.end||unit.end);
  }
  pair.arm=pair.servos[0].arm;
}
function operateArm(pair,unit,hurt){
  const {pilot:p,clock:t}=pair,q=s.player;
  if(unit.flash)unit.flash--;
  if(unit.cool&&!--unit.cool)unit.charge=38;
  const bearing=p.turret?t*.012+unit.side*Math.PI/2:aim(p,q)+Math.sin(t*.037)*1.19;
  unit.end=point(p,bearing,p.turret?130:96);
  if(!unit.arm&&!p.shift&&t>=unit.ready&&!pair.shells?.length){
    const close=distance(p,q)<=192;
    unit.arm={close,age:0,mark:s.aimPoint()};
    unit.ready=t+(p.turret?182:close?136:182);
    if(!p.turret)pair.armReady=unit.ready;
  }
  const arm=unit.arm;
  if(!arm)return;
  const k=++arm.age;
  const dir=aim(p,arm.mark),d=distance(p,arm.mark);
  const extend=Math.max(0,Math.min(1,(k-29)/13,(78-k)/19));
  const reach=arm.close?Math.min(219,d):p.turret?155:88;
  const tip=point(p,dir,reach);
  arm.end={x:unit.end.x+(tip.x-unit.end.x)*extend,y:unit.end.y+(tip.y-unit.end.y)*extend};
  if(k===37)sfx('boost');
  if(arm.close){
    if(k>=42&&k<=53&&!arm.hit&&canHit(q)&&distance(arm.end,q)<45){
      arm.hit=true;hurt(32,false,true,arm.end,false,'kinetic');sfx('rupture');
      const push=point(q,dir,82);
      q.x=clamp(push.x,s.canvas.width);q.y=clamp(push.y,s.canvas.height);
      s.run.impactReady=s.frameCount+38;pair.ready=t+78;
    }
  }else if(k===42||k===58){
    const a=aim(arm.end,arm.mark);
    for(const off of [-.16,0,.16]){
      s.pushLightning({...arm.end,dx:6*Math.cos(a+off),dy:6*Math.sin(a+off),
        size:13,damage:12,bondColor:'#f46aff',plasma:true});
    }
    sfx('cannon');
  }
  if(k>=78)unit.arm=null;
}

// Both claws use the same physical motion for the sprite and the hit test.
function strike(ai,f,q,canGrab){
  const age=++f.age;
  // Commit before launch. Both the crusher and freeze claw can be sidestepped.
  if(!f.lock){
    Object.assign(f,s.aimPoint());
    if(age>=18)f.lock=true;
  }
  if(age<=30){
    f.origin??={x:ai.x,y:ai.y};
    f.angle=aim(f.origin,f);
    const u=age/30;
    f.wind=u*u*(3-2*u);
    placeClaw(ai,f.origin,f.angle,-64*f.wind);
    return;
  }
  if(age===31)sfx('launch');
  f.angle=aim(ai,f);
  f.speed=Math.min(15,2+.13*(age-30)**2);
  const gap=distance(ai,f);
  Object.assign(ai,point(ai,f.angle,Math.min(gap,f.speed)));
  if(distance(ai,q)<25&&canGrab){
    f.held=1;f.x=q.x;f.y=q.y;
    sfx('hit');
  }else if(gap<=f.speed||age>=112){
    ai.retractUntil=s.frameCount+18;
    return 'miss';
  }
}
function placeClaw(ai,origin,angle,d){
  const pos=point(origin,angle,d);
  ai.x=clamp(pos.x,s.canvas.width);ai.y=clamp(pos.y,s.canvas.height);
}
// Kick back hard for four ticks, then let the hydraulic joint settle.
function recoil(ai,f){
  const t=f.held;
  const u=Math.min(1,(t-1)/4),v=Math.max(0,(t-5)/8);
  f.kick=(1-(1-u)**3)*(1-v*v*(3-2*v));
  placeClaw(ai,f,f.angle,-29*f.kick);
}

function freezeTurn(pair,k,hurt){
  const ai=pair.ai,q=s.player;
  if(!alive(ai)||s.phased()||q.invulnerable||q.health<=0){pair.freeze=null;return false;}
  if(k%420===204&&!ai.guard){
    pair.freeze={...s.aimPoint(),age:0};
  }
  const f=pair.freeze;
  if(!f)return false;
  if(!f.held){
    if(strike(ai,f,q,canHit(q)&&!q.voltronMode)==='miss')pair.freeze=null;
    if(f.held)hurt(12,false,true,ai,false,'kinetic');
  }
  if(f.held){
    if(f.held<=13)recoil(ai,f);
    q.x=f.x;q.y=f.y;q.vx=q.vy=0;
    if(++f.held===32)hurt(6);
    if(f.held>=62||q.health<=0)pair.freeze=null;
  }
  return true;
}
function reactorTurn(pair,y,hurt){
  const {pilot:p,ai}=pair,{width:w,height:h}=s.canvas;
  const core=pair.reactor;
  const k=++core.age;
  p.releasing=false;
  p.x=core.x=w/2;p.y=core.y=h/2;
  if(!freezeTurn(pair,k,hurt)&&alive(pair.ai)){
    steer(pair.ai,p.x+158*Math.cos(k*.016),p.y+120*Math.sin(k*.016),4.5);
  }
  spikeTurn(pair,hurt);
  servoTurn(pair,hurt);
  launchSaws(y,p,k,w,h);
  guardLinks(y,p,k,111);
  // Alternate the crew specials in the gaps between cannon volleys.
  if((k-100)%420===125)y.chain={x:s.player.x,y:s.player.y,age:0};
  if(y.chain)lash(y,p,s.player,hurt);
  sawVolley(y,p,s.player,hurt,w,h,(k-100)%420===335);
  // Bounded intake periods prevent the shield from permanently blocking fire.
  const phase=(k-100)%360;
  if(phase===157)p.absorbing=true;
  if(p.absorbing&&y.energy>=100){p.absorbing=false;discharge(y,p);}
  if(phase===235)p.absorbing=false;
  const f=(k-101)%210;
  core.guns=Array.from({length:6},(_,i)=>{
    const b=point(p,i*Math.PI/3+k*.008,78);
    const a=aim(b,s.aimTarget());
    const fire=(k-100)%60===10*i;
    if(fire)s.pushLightning({...b,dx:4.5*Math.cos(a),dy:4.5*Math.sin(a),
      size:7,damage:6,bondColor:'#ffb848',battery:true});
    return {...b,a,fire};
  });
  if(f===0){
    core.ray={angle:aim(core,s.aimTarget()),width:40,age:0};
  }
  const ray=core.ray;
  if(!ray)return;

  ray.age=f;
  if(f<26){ray.angle=aim(core,s.aimTarget());ray.mark=s.aimPoint();}
  if(f===82)sfx('blast');
  if(f>=58&&f<124){
    const sweep=Math.max(0,f-82)/42;
    ray.forks=[-1,1].map(sign=>{
      const root=point(point(core,ray.angle,125+120*sweep),ray.angle+sign*Math.PI/2,40);
      const dir=ray.angle+sign*(.26+.64*sweep);
      const end=point(root,dir,420);
      const q=s.player,dx=q.x-root.x,dy=q.y-root.y;
      const along=dx*Math.cos(dir)+dy*Math.sin(dir);
      if(f>=82&&!ray.hit&&!ray.forkHit&&canHit(q)&&along>=0&&along<=420&&
          Math.abs(dx*Math.sin(dir)-dy*Math.cos(dir))<17){
        beamHit(hurt,16,dir);ray.forkHit=true;
      }
      return {root,end};
    });
  }
  if(f>=82&&f<124){
    const q=s.player,dx=q.x-core.x,dy=q.y-core.y;
    const a=Math.cos(ray.angle),b=Math.sin(ray.angle);
    if(!ray.hit&&!ray.forkHit&&canHit(q)&&dx*a+dy*b>=0&&Math.abs(dx*b-dy*a)<ray.width+6){
      beamHit(hurt,46,ray.angle);ray.hit=true;
    }
  }
  if(f>=124)core.ray=null;
}

function rebuildClaw(pair){
  const {ai,pilot:p,clock:t}=pair;
  if(alive(ai))return;
  if(pair.rebuildAt==null){
    pair.rebuildAt=t+300;
    pair.freeze=pair.grab=pair.cast=null;
    s.filterLightning(l=>!(l.bondColor&&l.wait>0));
  }
  if(t<pair.rebuildAt)return;
  pair.ai={type:'heirloom',pilot:ai.pilot,bond:ai.bond,size:54,
    health:ai.maxHealth,maxHealth:ai.maxHealth,x:p.x,y:p.y,fromBoss:true,
    parryChance:.22,guard:0,awakened:false,shownDefeat:true};
  s.pushEnemy(pair.ai);
  pair.rebuildAt=null;pair.ready=t+60;pair.solo=null;
  sfx('launch');
}

// Leech uses damage that made it through the player's defences. Destroyed
// components stay broken. Only Claw has an independent rebuild cycle.
export function leech(loss){
  const pair=s.run.pair;
  if(pair?.page.id!==3||pair.dockAt!=null||!alive(pair.pilot)||loss<=0)return;
  const p=pair.pilot,targets=[];
  function mend(unit,key,cap,rate){
    if(unit[key]>=cap)return;
    unit[key]=Math.min(cap,unit[key]+loss*rate);
    targets.push(unit);
  }
  mend(p,'health',p.maxHealth,.5);
  if(p.turret||p.coreShip)mend(p,'coreShield',p.maxCoreShield,.25);
  const i=p.plates.length-1;
  if(i>=0&&p.plates[i]<p.plateCaps[i]){
    p.plates[i]=Math.min(p.plateCaps[i],p.plates[i]+loss*.25);
    targets.push(p);
  }
  for(const u of [pair.ai,...(pair.servos||[]),...(s.run.yard.saws||[])]){
    if(alive(u))mend(u,'health',u.maxHealth,.25);
    if(u.charge!=null&&!u.cool&&!(u.health<=0))mend(u,'charge',38,.25);
  }
  if(targets.length)pair.leech={start:pair.clock,targets:[...new Set(targets)]};
}

function coreFlight(pair,w,h){
  const {pilot:p,clock:t}=pair;
  if(pair.ejection)return;
  const gate=s.run.yard.gate;
  // Smooth the turn before limiting pursuit speed.
  const age=t-pair.fighterStart;
  if(!pair.grab?.held){
    const x=gate?gate.x:w*(.5+.26*Math.cos(age*.028));
    const y=h*(.32+.10*Math.sin(age*.04));
    const step=Math.min(.10,6/(Math.hypot(x-p.x,y-p.y)||1));
    p.x+=(x-p.x)*step;p.y+=(y-p.y)*step;
  }
  p.slowRadius=155*Math.min(1,age/24);
  p.heading=aim(p,s.aimTarget());
  for(const u of pair.servos){
    if(u.cool&&!--u.cool)u.charge=38;
    if(u.flash)u.flash--;
    u.end=point(p,t*.032+u.side*Math.PI/2,89);
  }
  // Paired bursts leave a lane between them. Reflectors open as they orbit.
  if(!pair.grab&&[0,15,30].includes(t%126)){
    for(const side of [-1,1]){
      const a=p.heading+side*(.27-(t%126)*.008);
      s.pushLightning({...point(p,p.heading+side*Math.PI/2,24),dx:6*Math.cos(a),dy:6*Math.sin(a),
        damage:11,size:9,bondColor:'#70ffef'});
    }
    sfx('cannon');
  }
}

export function crusher(pair,hurt){
  const {pilot:p,clock:t}=pair,q=s.player,{width:w,height:h}=s.canvas;
  const y=s.run.yard;
  if(!y)return;
  if(pair.assembly||pair.ejection)return;
  if(pair.dockAt!=null){
    pair.dockAt=null;
    s.run.notice='WARP CANNON   /   BREAK BOTH ARMS';s.run.until=s.frameCount+135;
  }
  if(alive(p))rebuildClaw(pair);
  const ai=pair.ai;
  if(alive(p)&&p.turret){
    reactorTurn(pair,y,hurt);
    return;
  }
  y.route=Math.min(3600,(y.route||0)+1);
  if(y.route===3600)y.orbit=(y.orbit||0)+1;
  if(alive(p)&&p.coreShip){
    coreFlight(pair,w,h);
  }else if(alive(p)){
    if(p.exposed)p.exposed--;
    // Kharn dives through the opening first. The pilot has the remaining
    // length of the deck to cross the marked gap.
    const x=y.gate&&y.gate.y<p.y+60?y.gate.x:w*(.5+.31*Math.sin(t*.014));
    const z=h*(.32+.117*Math.cos(t*.022));
    if(!pair.grab?.held)steer(p,x,z,y.gate?6.5:3.9);
    p.heading=aim(p,q);
    if(t%180===27&&!p.shift){
      const a=aim(p,q);
      pair.salvage=[-1,0,1].map(j=>({...point(p,a+Math.PI/2,j*57),a:a+j*.18,age:0}));
    }
    if(pair.salvage){
      for(const rock of pair.salvage)rock.age++;
      if(pair.salvage[0].age>=43){
        for(const b of pair.salvage)chunk(y,b.x,b.y,b.a,5.2+p.stage*.6,19,true);
        pair.salvage=null;sfx('cannon');
      }
    }
  }else pair.salvage=null;
  if(!p.coreShip){
    cannonTurn(pair,hurt);
    spikeTurn(pair,hurt);
    servoTurn(pair,hurt);
  }
  if(!alive(ai)||!alive(p)||q.health<=0){
    pair.grab=null;return;
  }
  if(!pair.grab){
    steer(ai,p.x+114*Math.cos(t*.019),p.y+88*Math.sin(t*.019),3.5);
    ai.x=clamp(ai.x,w);ai.y=clamp(ai.y,h);
    if(!q.invulnerable&&!pair.arm?.close&&!pair.shells.length&&t>=(pair.ready||45)&&(distance(p,q)<235||t%390>=260)){
      pair.arm=null;if(!p.coreShip)pair.servos=[];
      pair.grab={...s.aimPoint(),age:0};
    }
    return;
  }
  if(s.phased()||q.invulnerable){pair.grab=null;pair.ready=t+158;return;}
  const g=pair.grab;
  if(!g.held&&strike(ai,g,q,!q.ramMode&&!q.dashing&&!q.boosting&&!q.voltronMode)==='miss'){
    pair.grab=null;pair.ready=t+158;return;
  }
  if(g.held){
    const a=aim(p,ai),mouth=point(p,a,42);
    if(g.held<=13)recoil(ai,g);
    else steer(ai,mouth.x,mouth.y,7);
    q.x=ai.x;q.y=ai.y;q.vx=q.vy=0;
    if(++g.held>=52){
      hurt(43,true,true,p,false,'kinetic');sfx('cannon');
      const eject=point(p,a,175);
      q.x=clamp(eject.x,w);q.y=clamp(eject.y,h);
      s.run.impactReady=s.frameCount+54;
      pair.grab=null;pair.ready=t+240;
    }
  }
}
