// Ballistic secondary weapons and temporary fusion batteries.
import * as s from './state.js';
import {flank} from './glitch.js';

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
function rockets(o,a,count,heavy=false,sideLaunch=false,extra={}){
  for(let i=0;i<count;i++){
    const lane=i-(count-1)/2,offset=lane*(count===2?20:15);
    const source={x:o.x-offset*Math.sin(a),y:o.y+offset*Math.cos(a)};
    const dir=sideLaunch?a+Math.sign(lane)*Math.PI/2:a+lane*.034;
    fire(source,dir,sideLaunch?7:12,heavy?29:16,{
      size:heavy?14:9,missile:true,heavyRocket:heavy,plasma:true,aoeRadius:heavy?74:45,
      homing:sideLaunch,homingStrength:.19,sideLaunch,age:0,...extra
    });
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
// Local hull coordinates, shared with the gun deck renderer.
export const batteryScale=.9;
export const ports=[null,[-18,-6,6,18],[-24,-12,0,12,24],[-30,-18,-6,6,18,30]];
export const extendBattery=u=>u?1-(1-Math.min(1,u.age/28))**3:1;
export const muzzleX=(n,open)=>45+(12+4*n)*open;
function broadside(u,p){
  const x=muzzleX(u.n,extendBattery(u)),a=p.rotation;
  const dx=Math.cos(a),dy=Math.sin(a);
  u.firedAt=u.age;
  for(const side of [-1,1])for(const y of ports[u.n]){
    const o={x:p.x-batteryScale*(y*dx+side*x*dy),y:p.y-batteryScale*(y*dy-side*x*dx)};
    fire(o,a+side*(Math.PI/2+y*.007),16,16,{broadside:true,heavy:true,pierces:1,size:10});
  }
}
export function saturation(u,a,volley){
  const p=s.player,beat=u.volley++,rapid=u.n===2;
  volley(2,18,21,4,{size:4,gunSound:'rotary'});
  if(beat%12===0){
    volley(4,18,19,22,{heavy:true,pierces:3,size:11},.036);
    broadside(u,p);
  }
  if(beat%8===0)rockets(p,a,4,!!(s.run.kit.mods[9]>=3));
  if(beat%10===0)rockets(p,a,4,false,true);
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
