// Hollow flight doctrine. Timers advance in simulation frames.
import * as s from './state.js';
import {sfx} from './sound.js';
import {spawnRedSquares,spawnTriangles} from './utils.js';

const strike=e=>e.type==='red-square'||e.type==='triangle';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const bearing=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const move=(e,a,v)=>{e.x+=Math.cos(a)*v;e.y+=Math.sin(a)*v;};
function radio(e,words,priority=false){
  if(!e.pilot || (!priority && s.run.radioUntil+100>s.frameCount))return;
  s.run.radio=e.pilot+'   /   '+words;
  s.run.radioUntil=s.frameCount+146;
}
function lock(e,frames){
  e.aim=bearing(e,s.player);e.windup=frames;
  radio(e,e.type==='red-square'?['Cover me. I promised I’d come back.','On my way in. Watch my six.','Don’t follow me into this one.'][e.serial%3]:
    ['One clear shot. Keep him steady.','I see him. Get clear of my line.','Hold on, I’ve got you covered.'][e.serial%3]);
}
export function fly(e){
  const red=e.type==='red-square',p=s.player,d=distance(e,p);
  e.heading=bearing(e,p);
  const speed=e.slowTimer>0?1-(e.slowedBy||0):1;
  if(e.slowTimer>0)e.slowTimer--;
  if(e.rush>0){
    move(e,e.aim,speed*(e.salvo?10:8.4));
    if(!--e.rush){e.recover=50;e.salvo=false;}
  }else if(e.recover>0){
    e.recover--;move(e,e.aim+Math.PI,speed*.85);
  }else if(e.windup>0){
    if(!--e.windup){
      if(red){e.rush=36;sfx('turn');}
      else{
        if(e.rook){
          // Twin files of fire leave a narrow lane down the middle.
          for(const side of [-1,1])for(let i=0;i<3;i++){
            const a=e.aim,x=e.x-side*42*Math.sin(a),y=e.y+side*42*Math.cos(a);
            s.pushLightning({x,y,dx:Math.cos(a)*5,dy:Math.sin(a)*5,size:9,
              damage:9,bondColor:'#ffbf53',wait:i*10});
          }
        }else s.pushLightning({x:e.x,y:e.y,dx:Math.cos(e.aim)*6,dy:Math.sin(e.aim)*6,size:9,damage:16});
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
  e.heading=bearing(e,s.player);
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
  if(linked&&!e.shieldActive)radio(e,'I’ve got you, '+(ward.pilot?.split(' ')[0]||'wingmate')+'. Make it home.');
  e.shieldActive=linked;
  if(!linked){
    e.freeTime=(e.freeTime??(e.serial%4)*9)+1;
    if(e.freeTime===55){
      const dx=Math.sin(e.heading)*74,dy=-Math.cos(e.heading)*74;
      e.mirrors=[-1,1].map(side=>{
        const x=Math.max(14,Math.min(s.canvas.width-14,e.x+side*dx));
        const y=Math.max(14,Math.min(s.canvas.height-14,e.y+side*dy));
        return {x,y,aim:bearing({x,y},s.player)};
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
    if(distance(ward,b)>46 || b.megaCannon)continue;
    s.bullets.splice(i,1);
    echo=b;
    e.integrity=Math.max(0,e.integrity-(b.damage||10));
    if(!e.integrity){
      e.overload=120;e.shieldActive=false;e.ward=null;
      radio(e,'Mirror shattered! Break formation!',true);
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
  radio(d,'Close ranks. Give the evacuation ships more time.',true);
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
  if(d.clock===175){d.phase='aim';sfx('alarm');}
  for(const a of d.attachments){
    const angle=a.slot+Math.min(d.clock,175)*.022;
    const speed=d.clock<80 ? .085:1;
    a.x+=(d.x+d.ring*Math.cos(angle)-a.x)*speed;
    a.y+=(d.y+d.ring*Math.sin(angle)-a.y)*speed;
    a.visualOrbitX=a.x;a.visualOrbitY=a.y;
    if(d.clock===175)a.aim=bearing(a,s.player);
  }
  if(!d.attachments.length||d.clock>=232){
    for(const a of d.attachments)Object.assign(a,{attachedTo:null,rush:44,salvo:true,windup:0});
    d.attachments=[];d.vulnerable=true;d.phase='open';d.clock=0;sfx('launch');
    radio(d,'Shield down! Get those pilots clear!',true);
  }else if(d.clock===92||d.clock===148){
    const spread=1+(d.stage||1);
    for(let j=-spread;j<=spread;j++){
      const a=bearing(d,s.player)+j*.31;
      s.pushLightning({x:d.x,y:d.y,dx:4*Math.cos(a),dy:4*Math.sin(a),damage:13,size:7});
    }
  }
}
