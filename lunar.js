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
  ['A',162,'#ffc768','I’ve mapped your drift. L, fire ahead.','I missed one variable.'],
  ['M',148,'#9bffaf','We grew up with nothing. I can fix this.','H, take what’s left of my ship.']
];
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
    r.trio={ships,tick:0,intro:1};r.radioUntil=0;r.notice='L   /   A   /   M      •      SOLAR WIND';r.until=s.frameCount+130;
    sfx('intercept');dialogue('L','We promised H we’d come back together.');
  }
  const g=r.trio;
  if(g.done)return false;
  const t=++g.tick,f=t%168,[l,a,m]=g.ships;
  const alive=g.ships.filter(e=>e.health>0&&s.enemies.includes(e));
  if(!alive.length){
    g.intro=0;
    g.done=true;r.glideX=r.glideY=0;
    r.notice='CISLUNAR SPACE   /   COURSE RESTORED';r.until=s.frameCount+128;
    radio('H','Pin… bring my friends home.');return false;
  }
  for(const [i,e] of g.ships.entries()){
    if(!alive.includes(e))continue;
    if(t===2+i*140)radio(e.pilot,e.line);
    const goalX=w*(.22+.28*i+.125*Math.sin(t*.021+i*2));
    const goalY=h*((i===1 ? .37 : .435)+.07*Math.cos(t*.028+i));
    e.x+=(goalX-e.x)*.068;e.y+=(goalY-e.y)*.068;
    e.heading=aim(e,s.player);
  }
  if(f===30){
    const lead=alive.includes(a)?25:0;
    g.mark={x:clip(s.player.x+s.player.vx*lead,w),y:clip(s.player.y+s.player.vy*lead,h)};
    sfx('switch');
  }
  if(f===70&&g.mark){
    if(alive.includes(l)){
      for(const j of [-1,0,1])bolt(l,aim(l,g.mark)+j*.32,3.7,15,l.color,{water:j?12:20});
      sfx('cannon');
    }
    if(alive.includes(a))for(const j of [-1,1])bolt(a,aim(a,g.mark)+j*.09,5.4,8,a.color);
    g.mark=null;
  }
  if(alive.includes(a)&&f===116)bolt(a,a.heading,6.4,10,a.color);
  if(alive.includes(m)){
    if(f===95){
      const q=alive.filter(e=>e!==m&&e.health<e.maxHealth).sort((u,v)=>u.health/u.maxHealth-v.health/v.maxHealth)[0];
      if(q){q.health=Math.min(q.maxHealth,q.health+12);g.repair=q;}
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
      const off=f<=100?83:176;
      const x=clip(p.x+Math.cos(t*.022)*off,w),y=clip(p.y+Math.sin(t*.022)*off,h);
      ai.x+=(x-ai.x)*.13;ai.y+=(y-ai.y)*.13;
    }
    if(t%64===12)bolt(ai,aim(ai,s.player),5,7,'#ffd9fc');
    if(t%149===19){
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
  if(together&&f>=54&&f<=96&&pair.woven!==Math.floor(t/260)){
    pair.woven=Math.floor(t/260);
    const centre={x:(p.x+ai.x)/2,y:(p.y+ai.y)/2};
    for(let j=-1;j<=1;j++)bolt(centre,aim(centre,s.player)+j*.34,3.5,7,'#ffabec',{linked:true});
    if(!pair.drones?.some(d=>d.health>0&&s.enemies.includes(d))){
      pair.drones=['gun','shield','repair'].map((role,i)=>{
        const d={type:'woven',woven:true,role,slot:i*3,x:centre.x,y:centre.y,health:28,maxHealth:28,size:38,fromBoss:true};
        s.pushEnemy(d);return d;
      });
      sfx('launch');
    }
  }
  const drones=pair.drones||[];
  for(const d of drones){
    if(d.health<=0||!s.enemies.includes(d))continue;
    if(!human||!machine){d.health=0;continue;}
    const a=t*.028+d.slot*Math.PI*2/9;
    d.x=clip(p.x+115*Math.cos(a),w);d.y=clip(p.y+83*Math.sin(a),h);
    if(d.role==='gun'&&t%78===0)bolt(d,aim(d,s.player),5,8,'#ffb144');
    if(d.role==='repair'&&t%155===0)p.health=Math.min(p.maxHealth,p.health+6);
    if(d.role==='shield'){
      if(t%145===0||d.screen==null)d.screen=22;
      if(d.screen)for(let j=s.bullets.length-1;j>=0;j--){
        const b=s.bullets[j];
        if(!b.megaCannon&&dist(d,b)<41){s.bullets.splice(j,1);d.screen=Math.max(0,d.screen-(b.damage||10));break;}
      }
    }
  }
  // Cosmic-ray lanes lock to the old position and only hit once per pass.
  if(t%200===102){
    const x=s.player.x,k=t%400<200 ? .22 : -.22;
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
