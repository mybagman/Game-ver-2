import {drainShield} from './shields.js';
import {jammed,lost,lockTarget} from './subterfuge.js';
import {approachBoss} from './encounter.js';
import {beamHit} from './specialty.js';
import {flock,steer,recall} from './boids.js';
import {launch as scatterShell} from './goody.js';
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
  const storm=g&&!g.done&&!g.returned;
  const space=Math.min(1,(r.progress||0)*1.5);
  const thrust=p.boosting||p.dashing||p.ramMode;
  const braking=p.vx*r.glideX+p.vy*r.glideY<0;
  const response=thrust ? .7 : braking ? .22 : storm ? .125 : .16-.045*space;
  const coast=storm ? .971 : .955+.022*space;
  const input=p.vx||p.vy;
  // Retain flight momentum on release, but disengage the high-speed thrusters.
  const axis=(v,u)=>input?v+(u-v)*response:Math.max(-p.speed,Math.min(p.speed,v))*coast;
  r.glideX=axis(r.glideX||0,p.vx);r.glideY=axis(r.glideY||0,p.vy);
  const {width:w,height:h}=s.canvas;
  const omega=storm&&!thrust?wind(g.tick):0;
  // Rotate about the eye in screen-relative coordinates. Ease out the
  // component pointing into a wall so a pilot can always fly back out.
  const gustX=-(y/h-.5)*w*omega,gustY=(x/w-.5)*h*omega;
  const edge=(pos,limit,v)=>smooth((v>0?limit-pos:pos)/96);
  const pair=r.pair;
  if(pair?.snare>0){
    if(s.phased()||thrust||p.invulnerable)pair.snare=0;
    else{pair.snare--;r.glideX*=.86;r.glideY*=.86;}
  }
  p.vx=r.glideX+gustX*edge(x,w,gustX);
  p.vy=r.glideY+gustY*edge(y,h,gustY);
  if(pair?.pull>0){
    const {pilot,ai}=pair;
    if(s.phased()||thrust||p.invulnerable||pilot.health<=0||(!pair.spiral&&ai.health<=0))pair.pull=0;
    else{
      const dx=pilot.x-x,dy=pilot.y-y,d=Math.hypot(dx,dy);
      const force=1.55*smooth((d-74)/64)/Math.max(1,d);
      p.vx+=dx*force;p.vy+=dy*force;pair.pull--;
    }
  }
  p.x=x+p.vx;p.y=y+p.vy;
  if(p.x<p.size/2||p.x>s.canvas.width-p.size/2)r.glideX=0;
  if(p.y<p.size/2||p.y>s.canvas.height-p.size/2)r.glideY=0;
}
export function wind(t){
  return smooth(t/150)*(.0024+.0005*Math.sin(t*.009));
}
const friends=[
  ['L',330,'#58e4ff','There’s no way you’re defeating us!','Naaargghh!'],
  ['A',250,'#ffc768','L, M. Routing power to your engines and guns.','I’m going down!'],
  ['M',230,'#9bffaf','I’ve come this far, you cannot stop us!','Noooooo!']
];
const live=e=>e?.health>0&&s.enemies.includes(e);
function addDrone(group,owner,cap){
  const drones=group.drones??=[];
  if(drones.length>=cap)return;
  let index=0;
  while(drones.some(d=>d.index===index))index++;
  const role=group.ships?['shield','shield','gun','repair'][index]:'shield';
  const slot={shield:3,gun:0,repair:6}[role];
  const d={type:'woven',woven:true,role,slot,index,x:clip(owner.x+(index%2?32:-32),s.canvas.width),y:owner.y,
    health:42,maxHealth:42,size:38,fromBoss:true,screen:role==='shield'?20:0};
  drones.push(d);s.pushEnemy(d);
}
function shield(d,ward,x,y){
  steer(d,x,y,7.5,ward);
  d.ward=ward;
  if(d.flash>0)d.flash--;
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
      a.dodge=7;a.ready=g.tick+(g.link?68:100);break;
    }
  }
}
// The gunship crosses above the combat plane. Only its ordnance enters play.
function comms(g,name,line){
  radio(name,line);
  g.nextVoice=g.tick+195;
  s.run.radioUntil=s.frameCount+170;
}
function backup(g,l,w,h){
  const first=!g.army;
  if(live(l)&&(first?g.tick>=260&&g.tick>=g.nextVoice:g.tick-g.army.called>=600)){
    if(first)comms(g,'L','Ranger, I need a strafing pass!');
    g.army={first,called:g.tick,id:43,pilot:'Ranger',color:'#c4ef78',lam:true,heading:.14};
  }
  const e=g.army;
  if(!e||e.gone)return;
  const t=g.tick-e.called-(e.first?146:0);
  if(t===49){
    if(e.first)comms(g,'Ranger','On it, love. Clear the sky!');
    sfx('launch');
  }
  if(t<50)return;
  const u=(t-50)/104;
  if(u>=1){e.gone=true;return;}
  e.x=-140+(w+280)*u;e.y=h*(.17+.29*u);
  if(t>=70&&t<=134&&(t-70)%8===0){
    const i=(t-70)/8;
    scatterShell(e,{x:w*(.09+.1025*i),y:h*[.72,.43,.86][i%3]},0,true);
  }
}
// Both fleets use the same living recipients. M starts at the far end
// of H's rotation so the fifth pilot can be covered as well.
function formation(pair,group){
  const pilots=pair?[pair.pilot,pair.ai]:[];
  if(group?.returned&&!group.done)pilots.push(...group.ships);
  return pilots.filter(live);
}
function engineer(g,m,alive){
  g.drones=(g.drones||[]).filter(live);
  if(!live(m)){
    g.rebuild=g.repair=null;
    s.filterEnemies(e=>!g.drones.includes(e));g.drones=[];return;
  }
  if(!g.rebuild&&g.tick>=(g.nextDeploy||180)){
    addDrone(g,m,4);g.nextDeploy=g.tick+(g.link?160:g.boost?210:250);
  }
  const pair=g.returned?s.run.pair:null;
  const allies=pair?formation(pair,g):alive;
  const offset=pair?Math.floor(pair.clock/165)+(pair.drones?.length||0):Math.floor(g.tick/165);
  for(const d of g.drones){
    if(jammed(d))continue;
    if(d.role!=='shield'){
      const gun=d.role==='gun',a=g.tick*.035+(gun?0:Math.PI);
      steer(d,m.x+81*Math.cos(a),m.y+74*Math.sin(a),6.2,m);
      if(gun){
        const f=g.tick%(g.boost?122:150);
        if(f===65&&!lost(d)){const {x,y}=lockTarget(d);d.lock={x,y};}
        if(f===96&&d.lock&&!lost(d)){scatterShell(d,d.lock);d.lock=null;}
      }else{
        if(!g.rebuild&&g.tick%98===19){
          d.healing=[...allies,...g.drones].filter(e=>e!==d&&live(e)&&e.health<e.maxHealth)
            .sort((u,v)=>u.health/u.maxHealth-v.health/v.maxHealth)[0];
          if(d.healing)d.healing.health=Math.min(d.healing.maxHealth,d.healing.health+(g.link?6:3));
        }
        if(g.tick%98===44||!live(d.healing))d.healing=null;
      }
      continue;
    }
    const q=allies[(d.index+offset)%allies.length];
    if(g.tick%(g.link?55:g.boost?112:155)===0)d.screen=g.link?34:18;
    shield(d,q,q.x+74*Math.sin(g.tick*.04+d.index*Math.PI),q.y-60);
  }
  recall(g,m,g.tick%330-286,s.canvas);
  flock(g.drones.filter(d=>!jammed(d)),s.canvas,59);
  if(g.returned)return;
  const wreck=g.ships.find(e=>e!==m&&e.health<=0&&(e.rebuilds||0)<1);
  if(!wreck)return;
  if(!g.rebuild&&g.tick>=(g.retry||0)){
    m.orbitX=m.orbitY=0;
    g.rebuild={wreck,life:m.health,time:0,duration:420};
    if(g.tick>=g.nextVoice&&g.tick>=(g.nextRepairCall||0)&&(!g.army||g.tick-g.army.called>=195)){
      comms(g,'M','Cover me. I can rebuild '+wreck.pilot+'!');
      g.nextRepairCall=g.tick+600;
    }
  }
  const job=g.rebuild;
  if(!job)return;
  if(job.life-m.health>=15){g.retry=g.tick+180;g.rebuild=null;return;}
  if(++job.time>=job.duration){
    const e={...job.wreck,rebuilds:(job.wreck.rebuilds||0)+1,rebuilt:true,paid:true,shownDefeat:false,health:Math.ceil(job.wreck.maxHealth*.45)};
    g.ships[g.ships.indexOf(job.wreck)]=e;s.pushEnemy(e);g.rebuild=null;g.retry=g.tick+240;sfx('launch');
  }
}
function squad(returned){
  const {width:w,height:h}=s.canvas;
  const ships=friends.map(([pilot,base,color,line,last],i)=>{
    const health=returned?Math.ceil(base*.52):base;
    return {type:'lunar-wing',pilot,health,maxHealth:health,color,line,last,lam:true,
      nationality:i===1?'Chinese':undefined,rebuilt:returned,paid:returned,
      id:40+i,x:w*(.22+.28*i),y:returned?h*.27:46,size:i?56:78,heading:Math.PI/2};
  });
  return {ships,tick:0,nextVoice:65,intro:0,returned};
}
function deployTrio(g){
  s.run.trio=g;
  for(const e of g.ships)s.pushEnemy(e);
  for(let i=0;i<4;i++)addDrone(g,g.ships[2],4);
}
export const fateLine='I’ll undo the thread of fate!';
export function fateTurn(){
  const r=s.run,pair=r.pair,p=pair?.pilot;
  if(pair?.page.id===2&&!pair.rewound&&live(p)&&p.health<=p.maxHealth*.5&&s.player.health>0){
    pair.rewound=true;
    pair.fate={tick:0,echo:!live(pair.ai),group:squad(true)};
    pair.snare=0;pair.net=pair.wall=pair.pull=pair.combo=pair.threads=pair.cosmic=null;
    pair.reinforce=0;p.denial=false;
    r.radioUntil=0;
    s.clearLightning();s.clearBullets();
    radio('H',fateLine);sfx('overdrive');
    return;
  }
  if(r.trio?.returned&&!r.trio.done)friendsTurn();
}
export function finishFate(pair){
  const g=pair.fate.group;
  pair.fate=null;pair.clock=0;s.run.rewindAt=s.frameCount;
  s.filterEnemies(e=>!pair.drones.includes(e));pair.drones=[];
  deployTrio(g);
  s.run.glideX=s.run.glideY=0;
  s.run.notice='L   /   A   /   M';s.run.until=s.frameCount+98;
  sfx('launch');
}
export function friendsTurn(){
  const r=s.run,{width:w,height:h}=s.canvas;
  if(!r.trio){
    if(s.enemies.length)return true;
    s.clearLightning();
    approachBoss();
    deployTrio(squad(false));radio('L','We can take this clown!');
    r.notice='L   /   A   /   M      •      SOLAR WIND';r.until=s.frameCount+130;
    sfx('intercept');
  }
  const g=r.trio;
  if(g.done)return false;
  const t=++g.tick,f=t%168,[l,a,m]=g.ships;
  const alive=g.ships.filter(e=>e.health>0&&s.enemies.includes(e));
  if(!alive.length){
    s.filterEnemies(e=>e!==g.army&&!g.drones?.includes(e));
    g.link=false;g.intro=0;
    g.done=true;if(g.returned)return false;
    r.glideX=r.glideY=0;
    r.notice='CISLUNAR SPACE   /   COURSE RESTORED';r.until=s.frameCount+128;
    radio('H','A, M, L… What has he done to you? Now I am alone in my fortress of solitude.');
    r.radioUntil=s.frameCount+315;
    return false;
  }
  if(!live(m))g.repulse=null;
  else if(t%300===105&&!r.pair?.spiral){
    g.repulse={x:m.x,y:m.y,age:0,radius:0,hit:new Set()};
  }
  const wave=g.repulse;
  if(wave){
    if(++wave.age<32){wave.x=m.x;wave.y=m.y;}
    else{
      if(wave.age===32)sfx('overdrive');
      wave.radius+=9;
      for(const q of [s.player,s.goldStar]){
        if(q===s.goldStar&&(!q.alive||q.voltronMerged))continue;
        const d=dist(wave,q);
        if(wave.hit.has(q)||Math.abs(wave.radius-d)>22)continue;
        wave.hit.add(q);
        if(q===s.player&&(s.phased()||q.ramMode||q.dashing))continue;
        const a=aim(wave,q);
        q.x=clip(q.x+Math.cos(a)*118,w);q.y=clip(q.y+Math.sin(a)*118,h);
        if(q===s.player){r.glideX=Math.cos(a)*7;r.glideY=Math.sin(a)*7;}
      }
      if(wave.radius>Math.hypot(w,h))g.repulse=null;
    }
  }
  g.boost=alive.includes(a)&&alive.length>1;
  g.phase=(g.phase||0)+(g.boost?1.48:1);
  if(g.returned&&r.pair?.spiral){
    engineer(g,m,alive);return true;
  }
  const gather=alive.length===3&&t%504>=336&&f<140;
  for(const [i,e] of g.ships.entries()){
    if(!alive.includes(e))continue;

    let goalX=gather?w*.5+(i-1)*84:w*(.22+.28*i+.125*Math.sin(g.phase*.021+i*2));
    let goalY=gather?h*.36+(i===1?-56:0):h*((i===1 ? .37 : .435)+.07*Math.cos(g.phase*.028+i));
    if(!g.returned&&!gather){
      const a=t*.0036+i*2*Math.PI/3+Math.PI;
      const blend=smooth(t/150);
      goalX+=(w*(.5+.303*Math.cos(a))-goalX)*blend;
      goalY+=(h*(.5+.245*Math.sin(a))-goalY)*blend;
    }
    // M has to hold position to reassemble a wingmate.
    const pace=e===m&&g.rebuild?0:g.boost&&e!==a ? .102 : .068;
    e.orbitX=(goalX-e.x)*pace;e.orbitY=(goalY-e.y)*pace;
    e.x+=e.orbitX;e.y+=e.orbitY;
    if(e===a)evade(a,g,w);
    e.heading=aim(e,s.player);
  }
  g.link=gather&&dist(a,l)<130&&dist(a,m)<130&&dist(l,m)<200;
  if(!g.returned){
    backup(g,l,w,h);
    // First request and reply reserve the radio. Skip lines from fallen pilots.
    if(t>=g.nextVoice){
      const speaker=alive.find(e=>!e.spoken&&(g.army?t-g.army.called>=195:e===l||!live(l)));
      if(speaker){speaker.spoken=true;comms(g,speaker.pilot,speaker.line);}
    }
  }
  engineer(g,m,alive);
  if(g.returned&&t<72)return true;
  if(f===30){
    const lead=alive.includes(a)?25:0;
    g.mark={x:clip(s.player.x+s.player.vx*lead,w),y:clip(s.player.y+s.player.vy*lead,h)};
  }
  if(f===70&&g.mark){
    if(alive.includes(l)){
      for(const j of [-1,0,1])bolt(l,aim(l,g.mark)+j*.32,g.link?5.3:g.boost?4.6:3.7,g.link?22:g.boost?18:15,l.color,{water:j?12:20});
      sfx('cannon');
    }
    if(alive.includes(a)&&(!g.boost||g.link))for(const j of (g.link?[-3,-1,1,3]:[-1,1]))bolt(a,aim(a,g.mark)+j*.09,5.4,8,a.color);
    g.mark=null;
  }
  if(g.boost&&alive.includes(l)&&f===108)bolt(l,l.heading,5,14,l.color,{water:16});
  if(alive.includes(a)&&!g.boost&&f===116)bolt(a,a.heading,6.4,10,a.color);
  if(alive.includes(m)){
    if(f===95&&!g.rebuild){
      const q=alive.filter(e=>e!==m&&e.health<e.maxHealth).sort((u,v)=>u.health/u.maxHealth-v.health/v.maxHealth)[0];
      if(q){q.health=Math.min(q.maxHealth,q.health+(g.link?10:4));g.repair=q;}
    }
    if(f===123||g.repair?.health<=0)g.repair=null;
    if(f===10||f===130||g.boost&&f===84)for(let j=-1;j<=1;j++)bolt(m,m.heading+j*.26,g.boost?5:4,g.boost?9:7,m.color);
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
  function screen(owner,key){
    const hit=drainShield(owner,key,b.damage||10,s.weaponType(b));
    if(hit.remaining)b.damage=hit.remaining;
    return hit.remaining?1:0;
  }
  const wall=pair.wall;
  if(ai.health>0&&wall?.hp>0&&wall.points.some((v,i)=>i&&segmentDistance(b,wall.points[i-1],v)<11)){
    return screen(wall,'hp');
  }
  if(ai.health>0&&pair.reinforce>0&&dist(b,ai)<47){
    return screen(pair,'reinforce');
  }
  if(threads?.active&&ai.health>0&&threads.hp>0){
    for(const tip of threads.tips){
      if(segmentDistance(b,ai,tip)<8&&dist(b,ai)>26){
        return screen(threads,'hp');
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
  for(const unit of [pair.pilot,pair.ai]){
    unit.health=unit.maxHealth=Math.ceil(unit.health*1.25);
  }
  for(let i=0;i<3;i++)addDrone(pair,pair.pilot,3);
  orbitShields(pair);
}
function orbitShields(pair){
  const {pilot:p,ai,clock:t}=pair;
  pair.drones=(pair.drones||[]).filter(live);
  if(p.health<=0){
    s.filterEnemies(e=>!pair.drones.includes(e));pair.drones=[];return;
  }

  if(pair.drones.length===3)pair.nextDrone=t+300;
  else if(t>=pair.nextDrone){
    addDrone(pair,p,3);
    pair.nextDrone=t+300;
  }
  const allies=formation(pair,s.run.trio);
  for(const [i,d] of pair.drones.entries()){
    if(jammed(d))continue;
    const a=t*.022+d.index*2*Math.PI/3;
    if(t%175===0)d.screen=18;
    if(ai.health>0&&t%260===188)d.screen=20;
    const ward=allies[(i+Math.floor(t/165))%allies.length]||p;
    const radius=ward===ai?87:113;
    shield(d,ward,ward.x+radius*Math.cos(a),ward.y+radius*.82*Math.sin(a));
    // Push clear of Pin without snapping across the companion's hitbox.
    if(ai.health>0&&dist(d,ai)<64)d.flockLeader=ai;
    if(t===0){
      d.x=clip(d.goalX,s.canvas.width);d.y=clip(d.goalY,s.canvas.height);
    }
  }
  recall(pair,p,t%260-188,s.canvas);
  flock(pair.drones.filter(d=>!jammed(d)),s.canvas,66);
}
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
// Rendering and collisions share the same woven strands.
function weave(net,ai){
  const u=smooth(net.age/22),size=151*smooth((net.age-10)/28)*(1-.26*smooth((net.age-37)/14));
  const x=ai.x+(net.x-ai.x)*u,y=ai.y+(net.y-ai.y)*u;
  net.radius=size;net.centre={x,y};net.lines=[];
  let inner;
  for(let j=1;j<=3;j++){
    const loop=Array.from({length:8},(_,i)=>{
      const a=i*Math.PI/4+(1-u)*1.2+net.age*.008;
      return {x:x+Math.cos(a)*size*j/3,y:y+Math.sin(a)*size*j/3};
    });
    for(const [i,v] of loop.entries()){
      net.lines.push([v,loop[(i+1)%8]],[v,inner?inner[i]:net.centre]);
    }
    inner=loop;
  }
}
function ensnare(pair,net,hurt){
  const q=s.player;
  if(net.age<48||net.age>=71||net.hit||q.invulnerable||q.boosting||q.dashing||q.ramMode)return;
  const strand=net.lines.find(([a,b])=>segmentDistance(q,a,b)<12);
  if(strand){
    net.hit=true;
    if(beamHit(hurt,20,aim(...strand))){pair.snare=96;sfx('switch');}
  }
}
function unfold(wall,origin){
  wall.age++;
  wall.x+=(origin.x-wall.x)*.09;
  wall.y+=(origin.y-wall.y)*.09;
  const span=146*smooth(wall.age/17)*smooth((44-wall.age)/13);
  wall.points=Array.from({length:17},(_,i)=>{
    const offset=(i-8)/8;
    return {x:wall.x+offset*span,y:wall.y+wall.side*(78-38*offset*offset)*span/146};
  });
  wall.a=wall.points[0];wall.b=wall.points[16];
}
function fortress(pair,together,hurt){
  const {pilot:p,ai,clock:t}=pair,f=t%260,q=s.player;
  const centre={x:(p.x+ai.x)/2,y:(p.y+ai.y)/2};
  orbitShields(pair);
  if(ai.health<=0){
    pair.wall=pair.net=pair.combo=pair.pull=null;return;
  }
  if(f===174){
    pair.net={x:q.x,y:q.y,age:0};
  }
  const net=pair.net;
  if(net){
    net.age++;weave(net,ai);
    ensnare(pair,net,hurt);
    if(net.age>=71)pair.net=null;
  }
  const origin=p.health>0?centre:ai;
  if(f===188){
    pair.reinforce=28;
    pair.wall={...origin,side:q.y>origin.y?1:-1,hp:35,age:0};
    sfx('overdrive');
  }
  if(pair.wall)unfold(pair.wall,origin);
  if(f===232)pair.reinforce=0;
  if(f===0||pair.wall?.age>=44||pair.wall?.hp<=0)pair.wall=null;
  if(!together){
    pair.combo=null;
    if(p.health<=0||p.shift)pair.pull=null;
    return;
  }
  if(f===54){
    pair.combo={emp:t%520>=260,...s.aimPoint(),age:0};
    for(let j=-1;j<=1;j++)bolt(centre,aim(centre,q)+j*.34,3.5,7,'#ffabec',{linked:true});
  }
  const cast=pair.combo;
  if(cast){
    cast.age++;
    cast.travel=smooth((cast.age-12)/30)*smooth((53-cast.age)/11);
    if(cast.age===42){
      sfx('cannon');
      const hit=cast.emp?dist(q,cast)<98:segmentDistance(q,centre,cast)<20;
      if(hit&&!s.phased()&&!q.invulnerable&&!q.boosting&&!q.dashing&&!q.ramMode){
        if(cast.emp){
          deactivateVoltron();
          s.run.empUntil=s.frameCount+90;
          if(s.run.kit?.id!==1)q.boostMeter=Math.max(0,q.boostMeter-35);
          s.goldStarAura.active=s.run.drawingCharge=false;
          q.fireRateBoost=1;q.auraDamageReduction=0;
        }else pair.pull=240;
      }
    }
    if(cast.age>=53)pair.combo=null;
  }
}
// H threads the four hulls together. M supplies the common shield, A locks
// the bearing and L feeds water rounds into the rotating thread volleys.
function spiralTurn(pair,hurt){
  const g=s.run.trio,p=pair.pilot;
  if(!g?.returned||g.done||![p,...g.ships].every(live)){
    pair.spiral=null;return false;
  }
  if(!pair.spiral){
    if(p.shift||pair.clock<(pair.nextSpiral||1))return false;
    const [l,a,m]=g.ships;
    const pilots=[p,m,a,l];
    pair.spiral={pilots,start:pilots.map(({x,y})=>({x,y})),age:0,shield:60,
      x:s.canvas.width*.5,y:s.canvas.height*.4,trails:pilots.map(()=>[])};
    pair.nextSpiral=pair.clock+1800;
    pair.spiral.speak=!pair.spoken;
    pair.spiral.webs=[];
    pair.combo=pair.pull=pair.threads=pair.cosmic=pair.wall=pair.net=null;
    pair.reinforce=0;p.denial=false;g.mark=g.repair=null;g.link=false;
    s.run.radioUntil=0;s.run.until=0;
    if(!pair.spoken)dialogue('H + L + M + A','You can’t stop all of us!');
    pair.spoken=true;sfx('overdrive');
  }
  const u=pair.spiral,t=++u.age;
  const join=smooth(t/40),contract=smooth((t-35)/85),split=smooth((t-202)/38);
  u.radius=(Math.min(s.canvas.width*.29,s.canvas.height*.29)-76)*(1-contract+split)+76;
  const spin=t*.029+contract*2.2;
  for(const [i,e] of u.pilots.entries()){
    const theta=spin+(i-1)*Math.PI/2,from=u.start[i];
    e.x=from.x+(u.x+u.radius*Math.cos(theta)-from.x)*join;
    e.y=from.y+(u.y+u.radius*Math.sin(theta)-from.y)*join;
    e.heading=theta+Math.PI/2;
    const path=u.trails[i];path.push({x:e.x,y:e.y});if(path.length>22)path.shift();
  }
  if(live(pair.ai)){
    pair.ai.x+=(u.x-pair.ai.x)*.11;pair.ai.y+=(u.y-pair.ai.y)*.11;
  }
  orbitShields(pair);
  if(t===70){
    const q=s.player;
    u.bearing=aim(u,{x:q.x+q.vx*18,y:q.y+q.vy*18});
  }
  // Two expanding nets and three thread fans. The middle
  // strand pulls a caught fighter, but a dodge clears the entire cast.
  const q=s.player;
  if(t===62||t===139)u.webs.push({x:q.x,y:q.y,age:0});
  for(const net of u.webs){
    net.age++;weave(net,u);
    ensnare(pair,net,hurt);
  }
  u.webs=u.webs.filter(n=>n.age<71);
  if([75,121,167].includes(t)){
    const a=aim(u,q);
    u.fan={age:0,tips:[-.48,-.24,0,.24,.48].map(d=>({x:u.x+1400*Math.cos(a+d),y:u.y+1400*Math.sin(a+d)}))};
  }
  const fan=u.fan;
  if(fan&&++fan.age>=34&&fan.age<=42&&!fan.hit){
    const tip=fan.tips.find(v=>segmentDistance(q,u,v)<10);
    if(tip&&!q.dashing&&!q.ramMode&&!q.invulnerable&&!q.boosting){
      fan.hit=true;
      if(beamHit(hurt,14,aim(u,tip))&&tip===fan.tips[2])pair.pull=240;
    }
  }
  if(t>=112&&t<=192&&(t-112)%40===0){
    const wave=(t-112)/40,hits=new Set();
    for(let i=0;i<20;i++){
      if(i%5===2||i%5===3)continue;
      const a=u.bearing+i*Math.PI/10+.095*wave;
      const origin={x:u.x+60*Math.cos(a),y:u.y+60*Math.sin(a)};
      const water=i%5===0;
      bolt(origin,a,3.6+.35*wave,water?18:11,water?'#5bdfff':'#ff639c',
        {water:water?12:0,spiral:true,hits});
    }
    sfx('cannon');
  }
  if(t>=240){pair.spiral=null;return false;}
  return true;
}
export function pinTurn(pair,hurt){
  if(spiralTurn(pair,hurt))return;
  const {pilot:p,ai,clock:t}=pair,{width:w,height:h}=s.canvas;
  const human=p.health>0,machine=ai.health>0,f=t%260;
  if(human&&!p.shift){
    p.orbit=(p.orbit||0)+(f<59||f>211 ? .17 : 1);
    p.x=w*(.5+.29*Math.sin(p.orbit*.012));p.y=h*(.31+.08*Math.sin(p.orbit*.03));
    p.heading=aim(p,s.aimTarget());p.beat=t;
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
    if(t%64===12)bolt(ai,aim(ai,s.aimTarget()),5,7,'#ffd9fc');
    if(f===19){
      const a=aim(ai,s.aimTarget());
      pair.threads={age:0,hp:42,hit:false,tips:[-.26,0,.26].map(offset=>({
        x:ai.x+Math.cos(a+offset)*Math.hypot(w,h),y:ai.y+Math.sin(a+offset)*Math.hypot(w,h)
      }))};
    }
    const net=pair.threads;
    if(net){
      net.active=++net.age>42;
      if(net.active&&net.hp>0&&!net.hit){
        const tip=net.tips.find(v=>segmentDistance(s.player,ai,v)<10);
        if(tip){beamHit(hurt,12,aim(ai,tip));net.hit=true;}
      }
      if(net.age>=69||!net.hp)pair.threads=null;
    }
  }else pair.threads=null;
  const together=human&&machine&&!p.shift&&dist(p,ai)<122;
  fortress(pair,together,hurt);
  // Cosmic-ray lanes lock to the old position and only hit once per pass.
  if(f===102){
    const {x,y}=s.aimTarget(),k=t%520<260 ? .22 : -.22;
    pair.cosmic={x:x-k*y,k,age:0};
  }
  const ray=pair.cosmic;
  if(ray){
    const age=++ray.age;
    if(age===55)sfx('cannon');
    if(age>=55&&!ray.hit&&Math.abs(s.player.x-ray.x-ray.k*s.player.y)<19){beamHit(hurt,16,Math.atan2(1,ray.k));ray.hit=true;}
    if(age>=74)pair.cosmic=null;
  }
}
