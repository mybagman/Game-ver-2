// Ballistic secondary weapons and temporary fusion batteries.
import * as s from './state.js';
import {flank} from './glitch.js';

const aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
function fire(o,a,speed,damage,props={}){
  s.pushBullet({owner:'player',x:o.x,y:o.y,dx:speed*Math.cos(a),dy:speed*Math.sin(a),
    size:6,damage,...props});
}
function layMines(o,a,{count=1,speed=3,glitch=false}={}){
  // Count live seekers once per drop so a partial salvo fits the free slots.
  let free=s.mineLimit;
  for(const b of s.bullets)if(b.seekerMine&&b.owner==='player')free--;
  const n=Math.min(count,free);
  for(let j=0;j<n;j++){
    fire(o,a+j*2*Math.PI/n,speed,26,{seekerMine:true,age:0,size:11,plasma:true,aoeRadius:72,glitchShot:glitch});
  }
  return n>0;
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
    if(layMines(p,p.rotation+Math.PI))k.mineAt=t+240-45*s.run.rear;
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
export function saturation(u,a,volley){
  const p=s.player,beat=u.volley++,rapid=u.n===2;
  volley(2,18,21,4,{size:4,gunSound:'rotary'});
  if(beat%12===0)volley(4,18,19,22,{heavy:true,pierces:3,size:11},.036);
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
  if(t%96===1)layMines(p,t*.018,{count:4,speed:13});
  if(!g)return;
  flank(g,enemy,g);
  if(t%96===49)layMines(g,enemy?aim(g,enemy):p.rotation,{glitch:true});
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
