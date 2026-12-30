import assert from 'node:assert/strict';
import * as s from '../state.js';
import {switchOrder,wingman,orderName,orders,orderStatus} from '../glitch.js';
import {primary,specialtyItems,specialtyTick} from '../specialty.js';
import {updateGoldStar} from '../goldstar.js';
import {updatePlayerMovement} from '../updates.js';
import {updateLightning} from '../collisions.js';
import {select,dockPointer} from '../campaign.js';
import {activateVoltron} from '../voltron.js';
import {drawPlayer8Bit} from '../drawing/player.js';
const p=s.player,g=s.goldStar;
s.setCanvas({width:1000,height:620,getBoundingClientRect:()=>({left:0,top:0,width:1000,height:620})});
function start(id){
  s.resetGame();s.setWave(0);s.setWaveTransition(false);s.cinematic.playing=false;
  Object.assign(p,{x:500,y:420,rotation:-Math.PI/2,invulnerable:false,health:100});
  Object.assign(g,{x:530,y:420,alive:true,health:200,voltronMerged:false});
  specialtyItems()[id].install();
  assert.equal(orderName(),'HOLD');
  s.pushEnemy({x:500,y:138,health:300,maxHealth:300,size:40,type:'triangle'});
  return s.run.kit;
}
function step(n,fn=()=>{}){
  for(let i=0;i<n;i++){s.incrementFrameCount();fn();specialtyTick();updateGoldStar();}
}
function bullet(x,y){
  s.pushLightning({x,y,dx:0,dy:1,size:4,damage:8});updateLightning();
}
const outlines=new Set();
for(let id=0;id<5;id++){
  const k=start(id);
  const points=[];
  const c=new Proxy({},{get:(_,key)=>(...args)=>{if(key==='lineTo')points.push(args);}});
  drawPlayer8Bit(c,p);outlines.add(JSON.stringify(points));
  Object.assign(k,{steps:0,purchases:0,shown:{}});
  Object.assign(s.run,{cash:100,cleared:1});
  s.setWaveTransition(true);select('u');const offers=s.run.offers;
  dockPointer({clientX:120,clientY:48},true);assert(s.run.support);
  select('2');select('enter');assert.equal(s.run.cash,100);
  select('1');select('enter');select('3');select('enter');
  assert.deepEqual(wingman().ranks,id===0?[1,0,1,0,0]:[1,0,1]);assert.equal(s.run.cash,70);
  assert.equal(k.purchases,0);assert.equal(s.run.path.length,1);
  select('enter');select('enter');
  assert.equal(wingman().ranks[2],2);assert.equal(s.run.cash,40);
  s.run.cash+=5;select('enter');select('enter');
  assert.equal(wingman().ranks[2],3);assert.equal(s.run.cash,0);
  select('g');assert.equal(s.run.offers,offers);select('l');
  s.setWaveTransition(false);switchOrder();assert.equal(orderName(),orders[id].name.toUpperCase());
  s.run.fusion=1;assert(!activateVoltron());
  s.run.empUntil=s.frameCount+60;switchOrder();switchOrder();assert(s.run.guard);
}
assert.equal(outlines.size,5);
for(let rank=0;rank<=3;rank++){
  const kit=start(0);
  Object.assign(kit,{steps:0,purchases:0,shown:{}});
  Object.assign(s.run,{cash:200,cleared:1});
  s.setWaveTransition(true);select('u');select('g');
  for(const x of [685,874]){
    dockPointer({clientX:x,clientY:110},true);
    for(let i=0;i<rank;i++)select('enter');
    if(rank===3)select('enter');
  }
  assert.deepEqual(wingman().ranks,[0,0,0,rank,rank]);
  assert.equal(s.run.cash,200-2*[0,15,45,90][rank]);
  select('g');select('l');s.setWaveTransition(false);
  step(10);assert(kit.docked);
  const mount=kit.mounts[0];
  mount.reload=100;step(1);
  assert.equal(mount.reload,100-[1.35,1.5,1.65,1.8][rank]);
  const incoming=()=>s.pushLightning({x:p.x,y:p.y-70,dx:0,dy:3});
  incoming();incoming();step(1);assert.equal(s.lightning.length,1);
  step([36,30,24,18][rank]-1);assert.equal(s.lightning.length,1);
  step(1);assert.equal(s.lightning.length,0);
  switchOrder();incoming();step(60);assert.equal(s.lightning.length,1);
  switchOrder();mount.reload=100;step(1);
  assert.equal(mount.reload,99);assert.equal(s.lightning.length,1);
  step(100);assert.equal(s.lightning.length,0);
}
console.log('PASS Ballistics Hold purchases, ranks, intercept intervals and docking');
const gun=start(0);
const m=gun.mounts[0],w=wingman();
step(10);
assert(gun.docked);
for(let j=0;j<6;j++){
  m.ammo=1;primary(-Math.PI/2,1);
  assert.equal(m.ammo,0);assert(m.reload>0);
  step(1);assert.equal(m.reload,m.duration-1.35);
  step(m.duration);assert.equal(m.ammo,30);
}
const shots=()=>s.bullets.filter(b=>b.glitchShot);
assert.equal(shots().length,0);
switchOrder();step(60);
assert(Math.abs(g.y-138)<.001);assert.equal(g.x,345);
assert(shots().length>0);assert.equal(shots().length,60-w.ammo);
step(500);assert.equal(w.ammo,0);assert.equal(shots().length,60);
assert(!s.run.guard);
switchOrder();step(1);assert(!gun.docked);assert.equal(w.ammo,0);
switchOrder();step(30);assert.equal(w.ammo,0);
switchOrder();step(100);assert(gun.docked);assert.equal(w.ammo,60);
w.ranks=[2,3,1];g.blueCannonLevel=3;
const outgoing={x:p.x,y:p.y-80,dx:0,dy:-3};
s.pushLightning(outgoing);s.pushLightning({...outgoing,dy:3});
step(60);assert.deepEqual(s.lightning,[outgoing]);
assert.equal(shots().length,60);assert.equal(w.ammo,90);assert.equal(w.rockets,8);
switchOrder();step(300);
assert.equal(shots().filter(b=>b.missile&&b.homing).length,8);
assert.equal(shots().filter(b=>b.damage===6).length,90);
assert.equal(w.ammo+w.rockets,0);
start(0);p.x=s.enemies[0].x=90;
switchOrder();step(100);assert.equal(g.x,245);

const energy=start(1);
switchOrder();step(6);p.x+=200;step(3);
assert.equal(g.x,500);bullet(600,p.y);assert.equal(wingman().stored,1);
s.pushPowerUp({x:g.x,y:g.y,type:'salvage',value:3});step(1);
assert.equal(s.powerUps.length,0);assert.equal(s.run.cash,3);
p.boostMeter=10;switchOrder();
assert.equal(p.boostMeter,17);assert.equal(energy.temp,undefined);
step(30);assert(Math.hypot(g.x-p.x,g.y-p.y)<40);

start(2);const target=s.enemies[0];target.y=305;
switchOrder();step(22);assert.equal(g.y,185);
switchOrder();assert(s.phased());step(13,updatePlayerMovement);
assert.equal(p.y,185);assert.equal(target.health,275);assert(!s.phased());
switchOrder();assert(s.run.guard);

start(3);switchOrder();step(5);p.x+=165;
assert.equal(s.aimTarget(),g);bullet(g.x,g.y-28);assert.equal(wingman().stored,1);
switchOrder();assert.equal(s.aimTarget(),p);
assert(s.bullets.some(b=>b.glitchShot&&b.homing));
switchOrder();assert(s.run.guard);

// Flight Control improves the drones in either mode without speeding up Glitch.
for(const hunting of [false,true])for(let rank=0;rank<=3;rank++){
  const k=start(4);k.types=[0];k.mods[15]=rank;
  step(10);
  if(hunting)switchOrder();
  const d=k.fleet[0],x=g.x,y=g.y;
  s.pushLightning({x:d.x-50,y:d.y,dx:5,dy:0,size:4,damage:8});
  step(1);
  assert.equal(d.flockSpeed,7.5+rank);
  assert.equal(d.readyDodge-s.frameCount,78-10*rank);
  if(hunting)assert(Math.abs(Math.hypot(g.x-x,g.y-y)-7)<1e-6);
}
console.log('PASS Flight Control at all ranks in Hold and Hunt');

// Lost drones stay down through a kill and the gap before the next lock.
// Pause an existing rebuild, then lose a second drone during the hunt.
const squad=start(4);squad.types=[0,1];squad.mods[14]=3;squad.mods[15]=3;
wingman().ranks=[2,3,3];step(10);assert(squad.docked);
const [first,second]=squad.fleet;
first.health=0;step(51);
assert.equal(first.ready-s.frameCount,100);
switchOrder();
const x=g.x,y=g.y;
step(1);
assert(Math.abs(Math.hypot(g.x-x,g.y-y)-7)<1e-6);
assert(squad.drones.every(d=>d.flockSpeed===10.5));
second.health=0;step(360);
assert.equal(first.health+second.health,0);
assert.equal(p.boostMeter,100);
s.enemies[0].health=0;step(360);
assert.equal(squad.formation,'Seeking');
assert(squad.drones.every(d=>d.flockSpeed<=10.5));
assert.equal(first.health+second.health,0);
// Recall is a flight back to the carrier. Interrupting it must not
// start a rebuild, even if the player moves and the old timer expires.
Object.assign(g,{x:60,y:70});
switchOrder();step(15);assert(!squad.docked);assert.equal(orderStatus(),'Docking');
assert.equal(first.remaining,99);assert.equal(second.ready,0);
switchOrder();step(150);assert(!squad.docked);
p.x=740;switchOrder();
for(let i=0;i<130&&!squad.docked;i++){
  p.x-=1;step(1);
  assert.equal(first.health+second.health,0);
  if(!squad.docked){assert.equal(first.remaining,99);assert.equal(second.ready,0);}
}
assert(squad.docked);assert(Math.hypot(p.x-g.x,p.y-g.y)<=23);
assert.equal(p.boostMeter,100);assert.equal(orderStatus(),'Docked');
step(98);
assert.equal(first.health+second.health,0);
step(1);assert.equal(first.health,1);assert.equal(second.health,0);
step(51);assert.equal(second.health,1);
assert(squad.drones.some(d=>d.flockSpeed>=10.5));
console.log('PASS Hunt movement caps, docking and interrupted reconstruction');

const fleet=start(4);fleet.types=[1,2];p.health=50;
switchOrder();step(100);assert.equal(p.health,50);
assert(s.bullets.some(b=>b.glitchShot));
s.enemies[0].health=0;step(1);assert.equal(orderStatus(),'Target down');
s.pushLightning({x:p.x+10,y:p.y,dx:0,dy:1});
switchOrder();assert.equal(s.lightning.length,0);step(65);assert(p.health>50);
console.log('PASS five starting hulls, separate shop, mode payoffs, EMP, salvage and fusion');
// Exercise the real touch button dispatch and label update for all five classes.
const {setupInputHandlers}=await import('../input.js');
const {touchFrame}=await import('../touch.js');
const nodes={},listeners={};
const node=id=>nodes[id]??={
  style:{setProperty(){}},classList:{add(){},toggle(){}},dataset:{},
  querySelector:()=>node('nub'),querySelectorAll:()=>[],
  addEventListener:(name,fn)=>listeners[name]=fn
};
globalThis.window=globalThis;
globalThis.document={body:node('body'),getElementById:node,addEventListener:node('body').addEventListener};
Object.assign(window,{innerWidth:844,innerHeight:390,addEventListener(name,fn){listeners['window'+name]=fn;}});
Object.defineProperty(navigator,'maxTouchPoints',{value:5});
setupInputHandlers();
function tap(){
  const button={...node('mask'),dataset:{action:'q'},setPointerCapture(){}};
  for(const type of ['pointerdown','pointerup']){
    listeners[type]({type,pointerId:5,target:{closest:()=>button},clientX:45,clientY:300,preventDefault(){},stopPropagation(){}});
  }
  touchFrame();
}
for(let i=0;i<5;i++){
  start(i);touchFrame();assert.equal(node('guard').textContent,orders[i].name.toUpperCase());
  tap();assert.equal(node('guard').textContent,'RECALL');tap();assert(s.run.guard);
}
console.log('PASS mobile deploy and recall');

start(1);
const dummy=s.enemies[0];
dummy.y=380;
Object.assign(g,{blueCannonLevel:2,redPunchLevel:2});
p.reflectorLevel=1;
for(const [shots,pulses,hp] of [[1,0,300],[2,1,290.4],[1,1,290.4]]){
  Object.assign(g,{cannonCooldown:50,punchCooldown:299,empCooldown:200});
  s.clearBullets();step(1);
  assert.equal(s.bullets.length,shots);
  assert.equal(s.empProjectiles.length,pulses);
  assert.equal(dummy.health,hp);
  assert.equal(g.punchCooldown,s.run.guard?299:0);
  assert.equal(g.empCooldown,s.run.guard?200:0);
  switchOrder();
}
console.log('PASS advanced Glitch weapons only fire while deployed');
