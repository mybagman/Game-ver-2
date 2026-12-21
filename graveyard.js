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
  y.chain=null;y.energy=y.power=0;
  return false;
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
    cell.collecting=t>100&&t%172<76&&!y.power;
    if(cell.flash)cell.flash--;
    if(cell.collecting){
      const ally=alive(saw)?saw:alive(hook)?hook:null;
      if(ally)steer(cell,(ally.x+q.x)*.5,(ally.y+q.y)*.5,6);
    }
  }
  if(alive(hook)){
    if(t%187===90)y.chain={x:q.x,y:q.y,age:0};
    const chain=y.chain;
    if(chain){
      const k=++chain.age;
      const u=Math.max(0,Math.min(1,(k-32)/18,(86-k)/24));
      chain.tip={x:hook.x+(chain.x-hook.x)*u,y:hook.y+(chain.y-hook.y)*u};
      if(k>=34&&k<=55&&!chain.caught&&distance(chain.tip,q)<31&&!q.dashing&&!q.ramMode&&!q.invulnerable){
        hurt(y.power?18:10);chain.caught=true;
      }
      if(chain.caught&&!q.ramMode&&!q.dashing)steer(q,hook.x,hook.y,y.power?6:3.5);
      if(k>=86)y.chain=null;
    }
  }else y.chain=null;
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
  y.scrap.push({x,y:z,r,thrown,dx:v*Math.cos(a),dy:v*Math.sin(a),spin:y.tick,kind:y.tick%3});
}
export function yardTurn(hurt){
  const {yard:y,pair}=s.run;
  if(!y)return;
  const q=s.player,{width:w,height:h}=s.canvas,t=++y.tick;
  if(y.crew?.some(alive))crewTurn(y,hurt,w,h);
  if(t%(pair?91:y.crew?.some(alive)?119:59)===1){
    const i=y.index=(y.index||0)+1;
    chunk(y,w*(.08+.84*((i*.618)%1)),-35,1.57+.22*Math.sin(i),pair?4.5:2+i%3*.43,17+i%4*4);
  }
  y.scrap=y.scrap.filter(b=>{
    b.x+=b.dx;b.y+=b.dy;b.spin+=.031;
    if(distance(b,q)<b.r+9&&!pair?.grab?.held){
      if(!q.ramMode&&!q.dashing&&!q.voltronMode&&t>=(y.safe||0)){
        hurt(b.thrown?22:16);y.safe=t+32;
      }
      sfx('hit');return false;
    }
    return b.x>-70&&b.x<w+70&&b.y>-70&&b.y<h+70;
  });
  // Broken transverse bulkheads sweep down the flight path. Mark the opening
  // before the bow arrives, then scroll the same geometry through the battle.
  if(!pair){y.gate=null;return;}
  const f=pair.clock%330;
  if(f===120)y.gate={x:w*(.5+.21*Math.sin(pair.clock*.013)),gap:w*.235,y:-45};
  const gate=y.gate;
  if(gate){
    if(f>=180)gate.y+=6;
    if(Math.abs(q.y-gate.y)<24&&Math.abs(q.x-gate.x)>gate.gap-8&&!gate.hit&&!pair.grab?.held){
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
        for(const b of pair.salvage)chunk(y,b.x,b.y,b.a,5.2+p.stage*.6,18,true);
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
