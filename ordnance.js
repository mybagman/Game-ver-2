// Ballistic secondary weapons and temporary fusion batteries.
import * as s from './state.js';
import {flank} from './glitch.js';
import {siegeShell} from './ballistics.js';

const aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
function fire(o,a,speed,damage,props={}){
  s.pushBullet({owner:'player',x:o.x,y:o.y,dx:speed*Math.cos(a),dy:speed*Math.sin(a),
    size:6,damage,...props});
}
// Fusion supplies the first slot if no rack was bought. The pilot and
// Glitch share live slots and each launch releases a single mine.
function layMine(o,a,speed=3,glitch=false){
  let free=Math.min(3,s.run.rear||1);
  for(const b of s.bullets)if(b.seekerMine&&b.owner==='player'&&--free===0)return false;
  fire(o,a,speed,26,{seekerMine:true,age:0,size:11,plasma:true,aoeRadius:72,glitchShot:glitch});
  return true;
}
// Eject clear of the drum, loiter, then accelerate at the closest ship.
export function steerMine(b,target,distanceSquared){
  if(++b.age>270)return false;
  if(b.age<=18){b.dx*=.92;b.dy*=.92;}
  else if(target&&distanceSquared<300**2){
    b.armed=true;
    const a=aim(b,target),speed=Math.min(9,Math.hypot(b.dx,b.dy)+.55);
    b.dx=speed*Math.cos(a);b.dy=speed*Math.sin(a);
  }else{
    b.armed=false;b.dx*=.8;b.dy*=.8;
  }
  return true;
}
function launchRocket(source,dir,heavy,sideLaunch,extra){
  fire(source,dir,sideLaunch?7:12,heavy?29:16,{
    size:heavy?14:9,missile:true,heavyRocket:heavy,plasma:true,aoeRadius:heavy?74:45,
    homing:sideLaunch,homingStrength:.19,sideLaunch,age:0,...extra
  });
}
function rockets(o,a,count,heavy=false,sideLaunch=false,extra={}){
  for(let i=0;i<count;i++){
    const lane=i-(count-1)/2,offset=lane*(count===2?20:15);
    const source={x:o.x-offset*Math.sin(a),y:o.y+offset*Math.cos(a)};
    const dir=sideLaunch?a+Math.sign(lane)*Math.PI/2:a+lane*.034;
    launchRocket(source,dir,heavy,sideLaunch,extra);
  }
}
export function auxiliaries(k,p,a){
  const t=s.frameCount,side=k.mods[6],rank=k.mods[9];
  if(side&&t>=(k.sideAt||0)){
    rockets(p,a,2,false,true);k.sideAt=t+75-12*side;
  }
  if(rank&&t>=(k.rocketsAt||0)){
    rockets(p,a,rank===1?1:2,rank===3);k.rocketsAt=t+72;
  }
}
export function rearMine(k,p,t){
  if(s.run.rear&&t>=(k.mineAt||0)&&!s.enteringBattle()){
    if(layMine(p,p.rotation+Math.PI))k.mineAt=t+240-45*s.run.rear;
  }
}
export function startBattery(k,u,p){
  u.pods=[];u.podIndex=0;
  if(u.n===3){
    // A separate temporary loadout leaves purchased Glitch ranks and ammo intact.
    u.ghost={x:p.x,y:p.y,ranks:[2,3,3,3,3],side:1,ammo:Infinity,rockets:Infinity,next:0};
    u.weapons=[...new Set([...k.mounts.map(m=>m.i),5,6,7])];
  }
}
// Local hull coordinates shared by the renderer and firing code. A turret
// carries a pair or a triple group under one armoured gunhouse.
export const batteryScale=.9;
const twin=[-3,3],triple=[-6,0,6];
const turrets=[null,
  [{y:-11,guns:twin},{y:9,guns:twin}],
  [{y:-9,guns:triple},{y:13,guns:twin}],
  [{y:-13,guns:triple},{y:11,guns:triple}]
];
export const extendBattery=u=>u?1-(1-Math.min(1,u.age/28))**3:1;
export function gunDeck(n,open){
  const x=39+(10+5*n)*open;
  return {x,tip:x+22+15*open,podX:x-14,podY:n===2?-27:n===3?-35:-30,turrets:turrets[n]};
}
function hardpoint(p,x,y){
  const dx=Math.cos(p.rotation),dy=Math.sin(p.rotation);
  return {x:p.x-batteryScale*(y*dx+x*dy),y:p.y-batteryScale*(y*dy-x*dx)};
}
function podSalvo(u,p,target,sideLaunch){
  const {podX,podY}=gunDeck(u.n,extendBattery(u));
  const heavy=!sideLaunch&&s.run.kit.mods[9]>=3;
  u[sideLaunch?'sideAt':'rocketAt']=u.age;
  for(const side of [-1,1])for(const port of [-3,3]){
    const x=side*(podX+(sideLaunch?8:port)),y=podY+(sideLaunch?port:-8);
    const o=hardpoint(p,x,y);
    const dir=sideLaunch?p.rotation+side*Math.PI/2:aim(o,target)+side*port*.004;
    launchRocket(o,dir,heavy,sideLaunch);
  }
}
function broadside(u,p){
  const deck=gunDeck(u.n,extendBattery(u));
  u.firedAt=u.age;
  for(const side of [-1,1])for(const turret of deck.turrets)for(const offset of turret.guns){
    const y=turret.y+offset;
    fire(hardpoint(p,side*deck.tip,y),p.rotation+side*(Math.PI/2+y*.007),16,16,
      {broadside:true,heavy:true,pierces:1,size:10});
  }
}
export function crossfire(a,u){
  const r=s.run;
  if(!r.crossfire)return;
  const interval=8-r.crossfire;
  if(u){
    if(u.volley%interval)return;
    u.crossAt=u.age;
  }else{
    if(++r.crossfireCount<interval)return;
    r.crossfireCount=0;
  }
  for(const side of [-1,1]){
    const origin=u?hardpoint(s.player,side*26,-28):s.player;
    fire(origin,a+side*.7,21,22,{...siegeShell(r.kit.mods,!!u),crossfire:true});
  }
}
export function saturation(u,a,vector){
  const p=s.player,beat=u.volley++,rapid=u.n===2;
  // Converge on the same aim point from different physical mounts, even
  // when flying sideways. Manual fire uses a fixed convergence distance.
  const target={x:p.x+(vector?.x??300*Math.cos(a)),y:p.y+(vector?.y??300*Math.sin(a))};
  u.gunAt=u.age;
  for(const x of [-4,2]){
    const o=hardpoint(p,x,-75);
    fire(o,aim(o,target),21,4,{size:4,gunSound:'rotary'});
  }
  if(beat%12===0){
    for(const side of [-1,1])for(const x of [17,23]){
      const o=hardpoint(p,x*side,-43);
      fire(o,aim(o,target)+side*(x-20)*.004,19,22,{heavy:true,pierces:3,size:11});
    }
    broadside(u,p);
  }
  if(beat%8===0)podSalvo(u,p,target,false);
  if(beat%10===0)podSalvo(u,p,target,true);
  crossfire(a,u);
  return rapid?3:4;
}
function pod(u,o,glitch){
  const i=u.podIndex++,a=i*2.4;
  u.pods.push({x:o.x,y:o.y,age:0,gun:u.weapons[i%u.weapons.length],glitch,
    dx:Math.cos(a)*5,dy:Math.sin(a)*5,heading:a});
}
function podFire(q,a){
  const i=q.gun,props={podShot:true};
  if(i>=6){rockets(q,a,1,false,false,{...props,homing:i===7});return;}
  const spread=i===2?2:0;
  for(let j=-spread;j<=spread;j++)fire(q,a+j*.15,i===5?20:14,[6,4,4,12,20,26][i],
    {...props,heavy:i===5,pierces:i===5?3:0,plasma:i===4,aoeRadius:i===4?65:0,
      gunSound:['rifle','rotary','buckshot','autocannon','shellGun','siegeGun'][i]});
}
export function batteryStep(k,p,enemy,target){
  const u=k.ultimate,t=u.age,g=u.ghost;
  if(u.n===1||s.enteringBattle())return;
  if(t>=(u.mineAt||0)){
    const ghost=!!g&&!!u.ghostTurn;
    const set=ghost?layMine(g,enemy?aim(g,enemy):p.rotation,3,true):layMine(p,t*.018,13);
    if(set){
      u.ghostTurn=!ghost;
      u.mineAt=t+(g?48:96);
    }
  }
  if(!g)return;
  flank(g,enemy,g);
  if(t%108===1)pod(u,p,false);
  if(t%108===55)pod(u,g,true);
  for(const q of u.pods){
    q.x=Math.max(15,Math.min(s.canvas.width-15,q.x+q.dx));
    q.y=Math.max(15,Math.min(s.canvas.height-15,q.y+q.dy));
    q.dx*=.955;q.dy*=.955;q.age++;
    if(q.age===32)q.dx=q.dy=0;
    const e=target(q);
    if(!e)continue;
    q.heading=aim(q,e);
    if(q.age>8&&q.age>=(q.ready||0)){
      podFire(q,q.heading);q.ready=q.age+[12,7,27,22,47,58,40,47][q.gun];
    }
  }
  u.pods=u.pods.filter(q=>q.age<324);
}
