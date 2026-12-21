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
  if(y.crew.some(alive))return true;
  retireSaws(y);y.chain=null;y.energy=y.power=0;
  return false;
}
function retireSaws(y){
  if(!y.saws?.length)return;
  for(const blade of y.saws)blade.health=0;
  s.filterEnemies(e=>!e.sawDrone);y.saws=[];
}
function launchSaws(y,saw,t,w,h){
  if(!alive(saw)){retireSaws(y);return;}
  if(t===64){
    y.saws=[-1,1].map(side=>{
      const blade={type:'saw-drone',sawDrone:true,side,fromBoss:true,size:42,
        health:32,maxHealth:32,x:saw.x+side*48,y:saw.y};
      s.pushEnemy(blade);return blade;
    });
    sfx('launch');
  }
  for(const blade of y.saws||[]){
    if(!alive(blade))continue;
    const f=(t-64+(blade.side===1?58:0))%204;
    if(f===108)blade.mark={x:s.player.x,y:s.player.y};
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
      if(k>=32&&!chain.caught&&!q.dashing&&!q.ramMode&&!q.invulnerable&&
          Math.hypot(prev.x+v*dx-q.x,prev.y+v*dy-q.y)<16){
        hurt(y.power?26:18);chain.caught=true;sfx('hit');
      }
      path.push(tip);
    }
    return path;
  });
  if(k===30)sfx('launch');
  if(chain.caught&&k>73&&!q.ramMode&&!q.dashing)steer(q,hook.x,hook.y,y.power?5:3);
  if(k>=94)y.chain=null;
}
function crewTurn(y,hurt,w,h){
  const [hook,saw,cell]=y.crew,q=s.player,t=++y.age;
  if(y.power>0)y.power--;
  if(y.energy>=100&&!y.power){
    y.power=150;y.energy=0;sfx('overdrive');
    for(const e of y.crew.filter(alive)){
      e.health=Math.min(e.maxHealth,e.health+24);
      for(let j=-2;j<=2;j++){
        const a=aim(e,q)+j*.23;
        s.pushLightning({x:e.x,y:e.y,dx:4*Math.cos(a),dy:4*Math.sin(a),damage:10,size:9,bondColor:'#79ffde',wait:18});
      }
    }
  }
  for(const [i,e] of y.crew.entries()){
    if(!alive(e))continue;
    const x=w*(.28+.22*i+.083*Math.sin(t*.021+i)),z=h*(.398+.053*Math.sin(t*.029+i));
    if(!e.cut&&!e.collecting)steer(e,x,z,t<65?7:y.power?6:4);
    e.heading=aim(e,q);
  }
  if(alive(cell)){
    cell.cycle=(t+140)%180;
    cell.collecting=cell.cycle<135;
    if(cell.flash)cell.flash--;
    if(cell.collecting){
      const ally=alive(saw)?saw:alive(hook)?hook:null;
      if(ally)steer(cell,(ally.x+q.x)*.5,(ally.y+q.y)*.5,6);
    }
  }
  if(alive(hook)){
    if(t%187===90)y.chain={x:q.x,y:q.y,age:0};
    if(y.chain)lash(y,hook,q,hurt);
  }else y.chain=null;
  launchSaws(y,saw,t,w,h);
  if(alive(saw)){
    if(t%187===129)saw.cut={x:q.x,y:q.y,age:0};
    const cut=saw.cut;
    if(cut){
      if(++cut.age===32)cut.angle=aim(saw,cut);
      if(cut.age>=32){
        const next=point(saw,cut.angle,y.power?15:11);
        saw.x=clamp(next.x,w);saw.y=clamp(next.y,h);
        if(distance(saw,q)<63&&!cut.hit&&!q.ramMode&&!q.dashing){
          cut.hit=true;hurt(y.power?37:26);s.run.impactReady=s.frameCount+42;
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
export function hitWreck(shot,damage){
  const y=s.run.yard;
  if(!y)return false;
  const target=y.scrap.find(b=>b.hp>0&&distance(b,shot)<b.r+(shot.size||4)/2)||
    y.gate?.plates.find(b=>b.hp>0&&Math.abs(b.x-shot.x)<=b.width/2&&Math.abs(b.y-shot.y)<20);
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
  if(y.crew?.some(alive))crewTurn(y,hurt,w,h);
  if(y.shards)y.shards=y.shards.filter(b=>{
    b.x+=b.dx;b.y+=b.dy;b.spin+=.17;return --b.life>0;
  });
  if(t%(pair?91:y.crew?.some(alive)?119:59)===1){
    const i=y.index=(y.index||0)+1;
    chunk(y,w*(.08+.84*((i*.618)%1)),-35,1.57+.22*Math.sin(i),pair?4.5:2+i%3*.43,20+i%4*5);
  }
  y.scrap=y.scrap.filter(b=>{
    if(b.hp===0)return false;
    if(b.flash)b.flash--;
    b.x+=b.dx;b.y+=b.dy;b.spin+=.018;
    if(distance(b,q)<b.r+9&&!pair?.grab?.held){
      if(!q.ramMode&&!q.dashing&&!q.voltronMode&&t>=(y.safe||0)){
        hurt(b.thrown?22:16);y.safe=t+32;
      }
      fracture(b,b.hp||0);return false;
    }
    return b.x>-70&&b.x<w+70&&b.y>-70&&b.y<h+70;
  });
  // Broken transverse bulkheads sweep down the flight path. Mark the opening
  // before the bow arrives, then scroll the same geometry through the battle.
  if(!pair){y.gate=null;return;}
  const f=pair.clock%330;
  if(f===120)y.gate=bulkhead(w*(.5+.21*Math.sin(pair.clock*.013)),w);
  const gate=y.gate;
  if(gate){
    if(f>=180)gate.y+=6;
    for(const b of gate.plates){b.y=gate.y;if(b.flash)b.flash--;}
    const block=gate.plates.find(b=>b.hp>0&&Math.abs(q.x-b.x)<b.width/2+8);
    if(block&&Math.abs(q.y-gate.y)<24&&!gate.hit&&!pair.grab?.held){
      if(q.ramMode)fracture(block,block.hp);
      gate.hit=true;if(!q.dashing&&!q.ramMode)hurt(20);
    }
    if(gate.y>h+45||f===0)y.gate=null;
  }
}

export function crusher(pair,hurt){
  const {ai,pilot:p,clock:t}=pair,q=s.player,{width:w,height:h}=s.canvas;
  const y=s.run.yard;
  if(!y)return;
  if(alive(p)){
    if(p.exposed)p.exposed--;
    // Kharn dives through the opening first. The pilot has the remaining
    // length of the deck to cross the marked gap.
    const x=y.gate&&y.gate.y<p.y+60?y.gate.x:w*(.5+.31*Math.sin(t*.014));
    const z=h*(.32+.117*Math.cos(t*.022));
    if(!pair.grab?.held)steer(p,x,z,y.gate?6.5:3.9);
    p.heading=aim(p,q);
    if(t%132===27&&!p.shift){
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
  if(!alive(ai)||!alive(p)||q.health<=0){
    pair.grab=null;return;
  }
  if(!pair.grab){
    steer(ai,p.x+114*Math.cos(t*.026),p.y+88*Math.sin(t*.026),5);
    ai.x=clamp(ai.x,w);ai.y=clamp(ai.y,h);
    if(!q.invulnerable&&t>=(pair.ready||45)&&distance(p,q)<235){
      pair.grab={x:q.x,y:q.y,age:0};sfx('switch');
    }
    return;
  }
  if(q.invulnerable){pair.grab=null;return;}
  const g=pair.grab;
  if(++g.age>=31&&!g.held){
    steer(ai,g.x,g.y,14);
    if(distance(ai,q)<36&&!q.ramMode&&!q.dashing&&!q.boosting&&!q.voltronMode){
      g.held=1;sfx('hit');
    }else if(g.age>=65){pair.grab=null;pair.ready=t+112;}
  }
  if(g.held){
    const a=aim(p,ai),mouth=point(p,a,42);
    steer(ai,mouth.x,mouth.y,9);
    q.x=ai.x;q.y=ai.y;q.vx=q.vy=0;
    if(++g.held>=52){
      hurt(43,true);sfx('cannon');
      const eject=point(p,a,175);
      q.x=clamp(eject.x,w);q.y=clamp(eject.y,h);
      s.run.impactReady=s.frameCount+54;
      pair.grab=null;pair.ready=t+168;
    }
  }
}
