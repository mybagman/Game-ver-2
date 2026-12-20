import {deactivateVoltron} from './voltron.js';
import * as s from './state.js';
import {dialogue,sfx} from './sound.js';

const aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const clip=(x,w)=>Math.max(42,Math.min(w-42,x));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function bolt(o,a,v,damage,ink,extra={}){
  s.pushLightning({x:o.x,y:o.y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,size:8,damage,bondColor:ink,...extra});
}
function radio(name,line){
  s.run.radio=name+'   /   '+line;s.run.radioUntil=s.frameCount+130;dialogue(name,line);
}
export function drift(p,x,y){
  const r=s.run,g=r.trio;
  const storm=g&&!g.done;
  const response=p.boosting||p.dashing||p.ramMode ? .7 : storm ? .105 : .21-.064*(r.progress||0);
  const coast=storm ? .954 : .915+.021*(r.progress||0);
  const input=p.vx||p.vy;
  r.glideX=input?(r.glideX||0)*(1-response)+p.vx*response:(r.glideX||0)*coast;
  r.glideY=input?(r.glideY||0)*(1-response)+p.vy*response:(r.glideY||0)*coast;
  const gust=storm?wind(g.tick):0;
  p.vx=r.glideX+gust;p.vy=r.glideY+gust*.22;
  const pair=r.pair;
  if(pair?.pull>0){
    const {pilot,ai}=pair;
    if(p.boosting||p.dashing||p.invulnerable||pilot.health<=0||ai.health<=0)pair.pull=0;
    else{
      const dx=(pilot.x+ai.x)/2-x,dy=(pilot.y+ai.y)/2-y;
      const force=Math.min(6,Math.max(0,Math.hypot(dx,dy)-85))/Math.max(1,Math.hypot(dx,dy));
      p.vx+=dx*force;p.vy+=dy*force;pair.pull--;
    }
  }
  p.x=x+p.vx;p.y=y+p.vy;
  if(p.x<p.size/2||p.x>s.canvas.width-p.size/2)r.glideX=0;
  if(p.y<p.size/2||p.y>s.canvas.height-p.size/2)r.glideY=0;
}
export function wind(t){
  const f=t%240,sign=Math.floor(t/240)%2?-1:1;
  return sign*(.36+1.48*Math.max(0,Math.sin((f-66)*Math.PI/174)));
}
const friends=[
  ['L',218,'#58e4ff','H gave us a home. Hold the line.','Keep swimming, H.'],
  ['Alan',162,'#ffc768','I’ve mapped your drift. L, fire ahead.','I missed one variable.'],
  ['M',148,'#9bffaf','We grew up with nothing. I can fix this.','H, take what’s left of my ship.']
];
const live=e=>e?.health>0&&s.enemies.includes(e);
function addShield(group,owner,cap){
  const drones=group.drones??=[];
  if(drones.length>=cap)return;
  let index=0;
  while(drones.some(d=>d.index===index))index++;
  const d={type:'woven',woven:true,role:'shield',slot:3,index,x:owner.x,y:owner.y,
    health:24,maxHealth:24,size:38,fromBoss:true,screen:20};
  drones.push(d);s.pushEnemy(d);
}
function shield(d,x,y){
  d.x=clip(x,s.canvas.width);d.y=clip(y,s.canvas.height);
  if(!d.screen)return;
  for(let j=s.bullets.length-1;j>=0;j--){
    const b=s.bullets[j];
    if(!b.megaCannon&&dist(d,b)<41){
      s.bullets.splice(j,1);d.screen=Math.max(0,d.screen-(b.damage||10));break;
    }
  }
}
function evade(a,g,w){
  if(a.slowTimer>0){a.slowTimer--;a.dodge=0;return;}
  if(a.dodge>0){
    a.x=clip(a.x+a.slide,w);a.dodge--;return;
  }
  if(g.tick<a.ready||a.slowTimer>0||Math.abs(g.tick%168-70)<13)return;
  for(const b of s.bullets){
    const dx=a.x-b.x,dy=a.y-b.y;
    const time=(dx*b.dx+dy*b.dy)/(b.dx*b.dx+b.dy*b.dy||1);
    if(time>0&&time<21&&Math.hypot(dx-time*b.dx,dy-time*b.dy)<39){
      a.slide=(a.x<126?1:a.x>w-126?-1:dx-time*b.dx<0?-1:1)*9;
      a.dodge=11;a.ready=g.tick+(g.link?24:48);break;
    }
  }
}
function backup(g,l,w,h){
  if(!g.army&&live(l)&&(g.tick>=115||l.health<l.maxHealth*.75)){
    radio('L','Babe, bring your army gunship. I need you!');
    g.army={called:g.tick,type:'army-support',lam:true,id:43,pilot:'Ranger',color:'#c4ef78',
      last:'L… get out of here.',health:94,maxHealth:94,size:58,x:l.x,y:0,heading:Math.PI/2};
    s.pushEnemy(g.army);sfx('launch');
  }
  const e=g.army;
  if(!live(e))return;
  if(g.tick-e.called===78)radio('Ranger','Right here, love. I’ve got your flank.');
  e.x+=(clip((live(l)?l.x:w*.4)+115*Math.cos(g.tick*.024),w)-e.x)*.075;
  e.y+=(h*.22-e.y)*.065;e.heading=aim(e,s.player);
  if(g.tick%110===75)e.lock=e.heading;
  if(e.lock!=null&&g.tick%110>=95&&g.tick%4===0)bolt(e,e.lock,6,8,e.color);
}
function engineer(g,m,alive){
  g.drones=(g.drones||[]).filter(live);
  if(!live(m)){
    g.rebuild=g.repair=null;
    s.filterEnemies(e=>!g.drones.includes(e));g.drones=[];return;
  }
  if(g.tick%190===44||g.link&&g.tick%60===0)addShield(g,m,2);
  for(const d of g.drones){
    const q=alive[d.index%alive.length];
    if(g.tick%(g.link?55:155)===0)d.screen=g.link?34:18;
    shield(d,q.x+54*Math.sin(g.tick*.04+d.index*Math.PI),q.y+52);
  }
  const wreck=g.ships.find(e=>e!==m&&e.health<=0&&!e.rebuilt);
  if(!wreck)return;
  if(!g.rebuild&&g.tick>=(g.retry||0)){
    g.rebuild={wreck,life:m.health,time:0};radio('M','Cover me. I can rebuild '+wreck.pilot+'!');
  }
  const job=g.rebuild;
  if(!job)return;
  if(job.life-m.health>=10){g.retry=g.tick+130;g.rebuild=null;return;}
  if(++job.time>=120){
    const e={...job.wreck,rebuilt:true,paid:true,shownDefeat:false,health:Math.ceil(job.wreck.maxHealth*.45)};
    g.ships[g.ships.indexOf(job.wreck)]=e;s.pushEnemy(e);g.rebuild=null;sfx('launch');
  }
}
export function friendsTurn(){
  const r=s.run,{width:w,height:h}=s.canvas;
  if(!r.trio){
    if(s.enemies.length)return true;
    s.clearLightning();
    const ships=friends.map(([pilot,health,color,line,last],i)=>{
      const e={type:'lunar-wing',pilot,health,maxHealth:health,color,line,last,lam:true,
        id:40+i,x:w*(.22+.28*i),y:46,size:i?56:78,heading:Math.PI/2};
      s.pushEnemy(e);return e;
    });
    r.trio={ships,tick:0,intro:1};r.radioUntil=0;r.notice='L   /   ALAN   /   M      •      SOLAR WIND';r.until=s.frameCount+130;
    sfx('intercept');dialogue('L','We promised H we’d come back together.');
  }
  const g=r.trio;
  if(g.done)return false;
  const t=++g.tick,f=t%168,[l,a,m]=g.ships;
  const alive=g.ships.filter(e=>e.health>0&&s.enemies.includes(e));
  if(!alive.length){
    s.filterEnemies(e=>e!==g.army&&!g.drones?.includes(e));
    g.link=false;g.intro=0;
    g.done=true;r.glideX=r.glideY=0;
    r.notice='CISLUNAR SPACE   /   COURSE RESTORED';r.until=s.frameCount+128;
    radio('H','Pin… bring my friends home.');return false;
  }
  const gather=alive.length===3&&t%504>=336&&f<140;
  for(const [i,e] of g.ships.entries()){
    if(!alive.includes(e))continue;
    if(t===[2,271,436][i])radio(e.pilot,e.line);
    const goalX=gather?w*.5+(i-1)*84:w*(.22+.28*i+.125*Math.sin(t*.021+i*2));
    const goalY=gather?h*.36+(i===1?-56:0):h*((i===1 ? .37 : .435)+.07*Math.cos(t*.028+i));
    e.x+=(goalX-e.x)*.068;e.y+=(goalY-e.y)*.068;
    if(e===a)evade(a,g,w);
    e.heading=aim(e,s.player);
  }
  g.link=gather&&dist(a,l)<130&&dist(a,m)<130&&dist(l,m)<200;
  backup(g,l,w,h);engineer(g,m,alive);
  if(f===30){
    const lead=alive.includes(a)?25:0;
    g.mark={x:clip(s.player.x+s.player.vx*lead,w),y:clip(s.player.y+s.player.vy*lead,h)};
    sfx('switch');
  }
  if(f===70&&g.mark){
    if(alive.includes(l)){
      for(const j of [-1,0,1])bolt(l,aim(l,g.mark)+j*.32,g.link?4.8:3.7,g.link?22:15,l.color,{water:j?12:20});
      sfx('cannon');
    }
    if(alive.includes(a))for(const j of (g.link?[-3,-1,1,3]:[-1,1]))bolt(a,aim(a,g.mark)+j*.09,5.4,8,a.color);
    g.mark=null;
  }
  if(alive.includes(a)&&f===116)bolt(a,a.heading,6.4,10,a.color);
  if(alive.includes(m)){
    if(f===95){
      const q=alive.filter(e=>e!==m&&e.health<e.maxHealth).sort((u,v)=>u.health/u.maxHealth-v.health/v.maxHealth)[0];
      if(q){q.health=Math.min(q.maxHealth,q.health+(g.link?28:12));g.repair=q;}
    }
    if(f===123||g.repair?.health<=0)g.repair=null;
    if(f===10||f===130)for(let j=-1;j<=1;j++)bolt(m,m.heading+j*.26,4,7,m.color);
  }else g.repair=null;
  return true;
}

function segmentDistance(q,a,b){
  const x=b.x-a.x,y=b.y-a.y;
  const u=Math.max(0,Math.min(1,((q.x-a.x)*x+(q.y-a.y)*y)/(x*x+y*y||1)));
  return Math.hypot(q.x-a.x-x*u,q.y-a.y-y*u);
}
export function denial(b){
  const pair=s.run.pair;
  if(pair?.page.id!==2||b.megaCannon)return 1;
  const {pilot:p,ai,threads}=pair;
  const wall=pair.wall;
  if(ai.health>0&&wall?.hp>0&&segmentDistance(b,wall.a,wall.b)<12){
    wall.hp=Math.max(0,wall.hp-(b.damage||10));return 0;
  }
  if(ai.health>0&&pair.reinforce>0&&dist(b,ai)<47){
    pair.reinforce=Math.max(0,pair.reinforce-(b.damage||10));return 0;
  }
  if(threads?.active&&ai.health>0&&threads.hp>0){
    for(const tip of threads.tips){
      if(segmentDistance(b,ai,tip)<8&&dist(b,ai)>26){
        threads.hp=Math.max(0,threads.hp-(b.damage||10));return 0;
      }
    }
  }
  if(!p.denial||p.health<=0)return 1;
  const d=dist(b,p);
  if(d>128||d<34)return 1;
  const angle=aim(b,p),dir=Math.atan2(b.dy,b.dx);
  if(Math.cos(dir-angle)<0)return 1;
  const sign=Math.sin(dir-angle)>=0?1:-1;
  const v=Math.hypot(b.dx,b.dy);
  b.dx=v*Math.cos(dir+sign*.075);b.dy=v*Math.sin(dir+sign*.075);
  return .48;
}
export function initFortress(pair){
  for(let i=0;i<4;i++)addShield(pair,pair.pilot,4);
  orbitShields(pair);
}
function orbitShields(pair){
  const {pilot:p,ai,clock:t}=pair;
  pair.drones=(pair.drones||[]).filter(live);
  if(p.health<=0){
    s.filterEnemies(e=>!pair.drones.includes(e));pair.drones=[];return;
  }
  if(t&&t%270===0)addShield(pair,p,4);
  for(const d of pair.drones){
    const a=t*.022+d.index*Math.PI/2;
    if(t%175===0)d.screen=18;
    if(ai.health>0&&t%260===188)d.screen=38;
    const x=p.x+114*Math.cos(a),y=p.y+88*Math.sin(a);
    const avoid=ai.health>0&&Math.hypot(x-ai.x,y-ai.y)<52;
    shield(d,avoid?(p.x+x)/2:x,avoid?(p.y+y)/2:y);
  }
}
function fortress(pair,together,hurt){
  const {pilot:p,ai,clock:t}=pair,f=t%260,q=s.player;
  const centre={x:(p.x+ai.x)/2,y:(p.y+ai.y)/2};
  orbitShields(pair);
  if(ai.health<=0){
    pair.wall=pair.net=pair.combo=pair.pull=null;return;
  }
  if(f===174){
    const {x,y}=q,lines=[];
    for(let i=-72;i<=72;i+=36){
      lines.push([{x:x+i,y:y-72},{x:x+i,y:y+72}],[{x:x-72,y:y+i},{x:x+72,y:y+i}]);
    }
    pair.net={x,y,lines,age:0};sfx('switch');
  }
  const net=pair.net;
  if(net){
    net.age++;
    if(net.age>=48&&!net.hit&&net.lines.some(([a,b])=>segmentDistance(q,a,b)<12)){
      net.hit=true;hurt(13);
    }
    if(net.age>=71)pair.net=null;
  }
  if(f===188){
    const o=p.health>0?centre:ai;
    const y=o.y+(q.y>o.y?69:-69);
    pair.reinforce=28;
    pair.wall={a:{x:o.x-136,y},b:{x:o.x+136,y},hp:65};
    sfx('overdrive');
  }
  if(f===232)pair.reinforce=0;
  if(f===0||pair.wall?.hp<=0)pair.wall=null;
  if(!together){
    pair.combo=null;
    if(p.health<=0||p.shift)pair.pull=null;
    return;
  }
  if(f===54){
    pair.combo={emp:t%520>=260,x:q.x,y:q.y,age:0};sfx('switch');
    for(let j=-1;j<=1;j++)bolt(centre,aim(centre,q)+j*.34,3.5,7,'#ffabec',{linked:true});
  }
  const cast=pair.combo;
  if(cast){
    if(++cast.age===42){
      sfx('cannon');
      const hit=cast.emp?dist(q,cast)<98:segmentDistance(q,centre,cast)<20;
      if(hit&&!q.invulnerable&&!q.boosting&&!q.dashing&&!q.ramMode){
        if(cast.emp){
          deactivateVoltron();
          s.run.empUntil=s.frameCount+180;q.boostMeter=Math.max(0,q.boostMeter-50);
          s.goldStarAura.active=s.run.drawingCharge=false;
          q.fireRateBoost=1;q.auraDamageReduction=0;
        }else pair.pull=30;
      }
    }
    if(cast.age>=47)pair.combo=null;
  }
}
export function pinTurn(pair,hurt){
  const {pilot:p,ai,clock:t}=pair,{width:w,height:h}=s.canvas;
  const human=p.health>0,machine=ai.health>0,f=t%260;
  if(human&&!p.shift){
    p.orbit=(p.orbit||0)+(f<59||f>211 ? .17 : 1);
    p.x=w*(.5+.29*Math.sin(p.orbit*.012));p.y=h*(.31+.08*Math.sin(p.orbit*.03));
    p.heading=aim(p,s.player);p.beat=t;
    p.denial=f>=118&&f<193;
    if(t%(34-3*p.stage)===8){
      const spread=Math.floor(t/30)%2 ? .14 : .22;
      for(const i of [-1,0,1])bolt(p,p.heading+i*spread,4.4+.3*p.stage,6,'#ff5366');
    }
  }else p.denial=false;
  if(machine){
    if(human){
      const off=f<=100||pair.pull?83:176;
      const x=clip(p.x+Math.cos(t*.022)*off,w),y=clip(p.y+Math.sin(t*.022)*off,h);
      ai.x+=(x-ai.x)*.13;ai.y+=(y-ai.y)*.13;
    }
    if(t%64===12)bolt(ai,aim(ai,s.player),5,7,'#ffd9fc');
    if(f===19){
      const a=aim(ai,s.player);
      pair.threads={age:0,hp:42,hit:false,tips:[-.26,0,.26].map(offset=>({
        x:ai.x+Math.cos(a+offset)*Math.hypot(w,h),y:ai.y+Math.sin(a+offset)*Math.hypot(w,h)
      }))};
    }
    const net=pair.threads;
    if(net){
      net.active=++net.age>42;
      if(net.active&&net.hp>0&&!net.hit&&net.tips.some(tip=>segmentDistance(s.player,ai,tip)<10)){
        hurt(12);net.hit=true;
      }
      if(net.age>=69||!net.hp)pair.threads=null;
    }
  }else pair.threads=null;
  const together=human&&machine&&!p.shift&&dist(p,ai)<122;
  fortress(pair,together,hurt);
  // Cosmic-ray lanes lock to the old position and only hit once per pass.
  if(f===102){
    const x=s.player.x,k=t%520<260 ? .22 : -.22;
    pair.cosmic={x:x-k*s.player.y,k,age:0};
  }
  const ray=pair.cosmic;
  if(ray){
    const age=++ray.age;
    if(age===55)sfx('cannon');
    if(age>=55&&!ray.hit&&Math.abs(s.player.x-ray.x-ray.k*s.player.y)<19){hurt(16);ray.hit=true;}
    if(age>=74)pair.cosmic=null;
  }
}
