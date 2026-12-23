import * as s from './state.js';
import {sfx} from './sound.js';

const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const bound=(x,max)=>Math.max(44,Math.min(max-44,x));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function step(e,a,speed){
  const v=speed*(e.slowTimer>0?1-(e.slowedBy||0):1);
  e.x=bound(e.x+Math.cos(a)*v,s.canvas.width);
  e.y=bound(e.y+Math.sin(a)*v,s.canvas.height);
}

// Commit to one lateral step when a shot is on an intercept course.
// The recovery gives a second shot a chance to land.
export function sidestep(e){
  if(e.rest>0)e.rest--;
  if(!e.rest){
    for(const b of s.bullets){
      const dx=e.x-b.x,dy=e.y-b.y,v=Math.hypot(b.dx,b.dy);
      if(b.owner!=='player'||!v)continue;
      const along=(dx*b.dx+dy*b.dy)/v,cross=(dy*b.dx-dx*b.dy)/v;
      if(along<=0||along>v*13||Math.abs(cross)>36)continue;
      const a=Math.atan2(b.dy,b.dx)+Math.PI/2;
      const side=cross<0?-1:1;
      const x=e.x+side*52*Math.cos(a),y=e.y+side*52*Math.sin(a);
      e.dodge=a+(side*(x===bound(x,s.canvas.width)&&y===bound(y,s.canvas.height)?1:-1)<0?Math.PI:0);
      e.steps=8;e.rest=68;break;
    }
  }
  if(e.steps>0){e.steps--;step(e,e.dodge,6);return true;}
  return false;
}

export function royalField(b){
  const pair=s.run.pair;
  return b.owner==='player'&&pair?.page.id===0&&pair.pilot.health>0&&!pair.zen&&
    !pair.pilot.shift&&distance(b,pair.pilot)<126;
}

export function kingTurn(pair,hurt){
  const {pilot:k,ai,solo,clock:t,page}=pair,p=s.player;
  const king=k.health>0,pawn=ai.health>0;
  ai.ramming=false;
  const wave=t%420;
  const meet=!solo&&wave>=204&&wave<324;
  pair.zen=meet&&wave>=252;
  function fire(o,a,v,linked=false){
    s.pushLightning({x:o.x,y:o.y,dx:v*Math.cos(a),dy:v*Math.sin(a),damage:linked?8:10,
      size:8,bondColor:page.color,linked});
  }
  if(pair.breakTime>0){pair.breakTime--;ai.target=null;}
  if(king){
    k.beat=t;k.heading=angle(k,p);
    if(k.slowTimer>0)k.slowTimer--;
    if(pair.flash>0)pair.flash--;
    if(pair.check){
      if(!--pair.check){
        hurt(12,true);pair.flash=18;pair.fury=0;sfx('launch');
      }
    }else{
      pair.fury=Math.min(480,(pair.fury||0)+(k.rage?1.65:1)+Math.max(0,(pair.hp??k.health)-k.health)*.45);
      if(pair.fury>=480){pair.check=60;sfx('alarm');}
    }
    pair.hp=k.health;
    if(!k.shift&&!meet&&!pair.breakTime){
      if(!sidestep(k)){
        const orbit=pair.climb!=null?pair.climb*.022:t*.014;
        const banking=t>200||pair.climb!=null;
        const goal={x:s.canvas.width*(.5+.31*Math.sin(orbit)),
          y:s.canvas.height*(banking?.46+.22*Math.cos(orbit):.39+.08*Math.sin(t*.024))};
        step(k,angle(k,goal),Math.min(k.rage?3.6:2,distance(k,goal)));
      }
      k.y=Math.max(k.y,Math.min(158,s.canvas.height*.32));
      if(t%(k.rage?48:92)===36){
        const half=k.rage?2:1;
        for(let j=-half;j<=half;j++)fire(k,k.heading+j*.24,k.rage?5:4);
        if(k.rage)sfx('cannon');
      }
    }
  }
  if(!pawn||pair.breakTime)return;
  if(ai.slowTimer>0)ai.slowTimer--;
  if(meet){
    ai.target=null;
    const d=distance(ai,k);
    if(!pair.zen)step(ai,angle(ai,k),d/(252-wave));
    else{
      ai.x=k.x;ai.y=k.y;
      if(wave===252)sfx('lastStand');
      if((wave-252)%18===0){
        for(let i=0;i<14;i++)fire(k,i*Math.PI/7+(wave-252)*.011,3.4,true);
      }
    }
    return;
  }
  // Pawn never retreats. Each advance ends in a committed charge.
  const beat=wave%(solo?84:102);
  if(beat===44){
    ai.target={x:p.x,y:p.y};ai.aim=angle(ai,p);ai.hit=false;sfx('turn');
    if(!solo&&!k.shift)for(const side of [-1,1])fire(k,k.heading+side*.34,5,true);
  }
  if(beat===74||beat===0)ai.target=null;
  if(!ai.target){
    step(ai,angle(ai,p),Math.min(solo?3:2,distance(ai,p)));
    sidestep(ai);
    if(beat===26)for(const side of [-1,1])fire(ai,angle(ai,p)+side*.22,3.8);
  }else if(beat>=62){
    ai.ramming=true;
    step(ai,ai.aim,13);
    if(!ai.hit&&distance(ai,p)<38){hurt(28);ai.hit=true;}
  }
}
