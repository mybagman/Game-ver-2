import {beamHit} from './specialty.js';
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

// Stars live only for this cast. Keeping them off the enemy roster prevents
// salvage, wave-clear, contact damage and boss-death events for decoys.
export function jumpStars(){
  const pair=s.run.pair;
  if(pair?.page?.id!==0||pair.pilot.health<=0)return;
  return pair.pilot.jump?.stars;
}
export function strikeStar(b){
  const stars=jumpStars();
  if(!stars)return false;
  const vx=b.dx??b.vx??0,vy=b.dy??b.vy??0;
  for(const star of stars){
    if(!star.health)continue;
    const dx=b.x-star.x,dy=b.y-star.y;
    const u=Math.min(1,Math.max(0,(dx*vx+dy*vy)/(vx*vx+vy*vy||1)));
    if(Math.hypot(dx-u*vx,dy-u*vy)>19+(b.size||4)/2)continue;
    star.health=0;
    for(let i=0;i<8;i++)s.pushExplosion({x:star.x,y:star.y,
      dx:3*Math.cos(i*Math.PI/4),dy:3*Math.sin(i*Math.PI/4),color:i%2?'#ffde6a':'#85fffa',life:15,radius:4});
    sfx('switch');return true;
  }
  return false;
}
function openStars(e){
  const {width:w,height:h}=s.canvas,top=Math.min(158,h*.32);
  const damage=Math.max(0,1-e.health/e.maxHealth);
  const reach=Math.min(w*.46,Math.max(220,w*.28)+damage*w*.18);
  const candidates=[],stars=[];
  for(let row=0;row<4;row++)for(let col=0;col<7;col++){
    const star={x:56+(w-112)*col/6,y:top+(h-64-top)*row/3,health:1};
    const d=distance(star,e);
    if(d<reach*.8||distance(star,s.player)<105)continue;
    star.cost=Math.abs(d-reach)+Math.random()*50;
    candidates.push(star);
  }
  // Spread the beacons across different firing lanes.
  while(stars.length<3&&candidates.length){
    let index=0;
    for(let i=1;i<candidates.length;i++)if(candidates[i].cost<candidates[index].cost)index=i;
    const [pick]=candidates.splice(index,1);
    stars.push(pick);
    for(const q of candidates)q.cost+=Math.max(0,Math.min(w,h)*.44-distance(q,pick))*3;
  }
  if(!stars.length)return;
  const duration=72-Math.round(18*damage);
  e.jump={stars,wait:duration,duration};
  e.rest=duration+58-Math.round(31*damage);
  sfx('switch');
}
function resolveJump(e){
  const j=e.jump;
  if(!j.stars.some(q=>q.health)){
    e.jump=null;e.rest=90;return;
  }
  j.wait--;
  // Choose late, after the player has had time to remove destinations.
  if(j.wait<=16&&!j.choice?.health){
    let score=-Infinity;
    for(const star of j.stars){
      if(!star.health)continue;
      let value=distance(star,s.player)+.35*distance(star,e);
      for(const b of s.bullets){
        const dx=b.x+16*b.dx-star.x,dy=b.y+16*b.dy-star.y;
        if(dx*dx+dy*dy<85*85)value-=100;
      }
      if(value>score){score=value;j.choice=star;}
    }
  }
  if(j.wait>0)return;
  e.wake={x:e.x,y:e.y,until:s.frameCount+12};
  e.x=j.choice.x;e.y=j.choice.y;e.jump=null;
  sfx('switch');
}

// Commit to one lateral step when a shot is on an intercept course.
// The recovery gives a second shot a chance to land.
export function sidestep(e,king=false){
  if(e.rest>0)e.rest--;
  if(king&&e.jump){resolveJump(e);return true;}
  if(!e.rest){
    for(const b of s.bullets){
      const dx=e.x-b.x,dy=e.y-b.y,v=Math.hypot(b.dx,b.dy);
      if(b.owner!=='player'||!v)continue;
      const along=(dx*b.dx+dy*b.dy)/v,cross=(dy*b.dx-dx*b.dy)/v;
      if(along<=0||along>v*(king?24:13)||Math.abs(cross)>36)continue;
      if(king){openStars(e);return !!e.jump;}
      const a=Math.atan2(b.dy,b.dx)+Math.PI/2;
      const side=cross<0?-1:1,reach=48;
      const x=e.x+side*(reach+4)*Math.cos(a),y=e.y+side*(reach+4)*Math.sin(a);
      const clear=x===bound(x,s.canvas.width)&&y===bound(y,s.canvas.height);
      e.dodge=a+(side*(clear?1:-1)<0?Math.PI:0);
      e.steps=8;
      e.stride=reach/e.steps;
      e.rest=68;
      break;
    }
  }
  if(e.steps>0){e.steps--;step(e,e.dodge,e.stride);return true;}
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
  // Advance scenery with combat, accelerating through the two reactor
  // breaks for high damage builds without moving the hitboxes or stopping fire.
  const prev=pair.chase||0;
  const lost=Math.min(2/3,1-k.health/k.maxHealth);
  const target=lost<=1/3?lost*1230:410+(lost-1/3)*1950;
  pair.chase=prev+Math.min(12,Math.max(1,(target-prev)/6));
  if(prev<210&&pair.chase>=210)sfx('launch');
  if(prev<330&&pair.chase>=330)sfx('airburst');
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
    k.beat=t;k.heading=pair.check?pair.beam.angle:angle(k,s.aimTarget());
    if(k.slowTimer>0)k.slowTimer--;
    if(pair.flash>0)pair.flash--;
    if(pair.check){
      if(!--pair.check){
        const b=pair.beam,dx=p.x-b.x,dy=p.y-b.y;
        const forward=dx*b.ux+dy*b.uy,side=dx*b.uy-dy*b.ux;
        // Hit only once, on discharge, inside the locked ray.
        if(forward>=0&&Math.abs(side)<=b.width/2+p.size/2&&!p.dashing)beamHit(hurt,12,b.angle);
        pair.flash=12;pair.fury=0;sfx('cannon');
      }
    }else{
      pair.fury=Math.min(480,(pair.fury||0)+(k.rage?1.65:1)+Math.max(0,(pair.hp??k.health)-k.health)*.45);
      if(pair.fury>=480&&!k.jump){
        const a=k.heading;
        pair.beam={x:k.x,y:k.y,angle:a,ux:Math.cos(a),uy:Math.sin(a),width:28};
        pair.check=60;k.steps=0;
      }
    }
    pair.hp=k.health;
    if(k.shift||meet||pair.breakTime||pair.check||pair.flash)k.jump=null;
    if(!k.shift&&!meet&&!pair.breakTime&&!pair.check&&!pair.flash){
      if((!k.jump&&!solo&&wave>=132&&wave<204)||!sidestep(k,true)){
        const banking=pair.chase>85;
        const orbit=t*.014+Math.max(0,pair.chase-85)*.003;
        const goal={x:s.canvas.width*(.5+.31*Math.sin(orbit)),
          y:s.canvas.height*(banking?.46+.22*Math.cos(orbit):.39+.08*Math.sin(t*.024))};
        step(k,angle(k,goal),Math.min(banking?5:k.rage?3.6:2,distance(k,goal)));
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
    ai.target=s.aimPoint();ai.aim=angle(ai,ai.target);ai.hit=false;
    if(!solo&&!k.shift)for(const side of [-1,1])fire(k,k.heading+side*.34,5,true);
  }
  if(beat===74||beat===0)ai.target=null;
  if(!ai.target){
    step(ai,angle(ai,p),Math.min(solo?3:2,distance(ai,p)));
    sidestep(ai);
    if(beat===26)for(const side of [-1,1])fire(ai,angle(ai,s.aimTarget())+side*.22,3.8);
  }else if(beat>=62){
    ai.ramming=true;
    step(ai,ai.aim,13);
    if(!ai.hit&&distance(ai,p)<38){hurt(28,false,true,ai,false,'kinetic');ai.hit=true;}
  }
}
