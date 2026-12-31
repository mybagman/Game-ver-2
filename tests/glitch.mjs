import assert from 'node:assert/strict';
import * as s from '../state.js';
import {switchOrder,wingman,orderName,orders,orderStatus,capture,recallReady,gunRank} from '../glitch.js';
import {primary,specialtyItems,specialtyTick} from '../specialty.js';
import {drawGoldStar} from '../drawing/goldstar.js';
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
  assert.deepEqual(wingman().ranks,[1,0,1,0,0]);assert.equal(s.run.cash,70);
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
  assert.equal(mount.reload,100-1/(.8-.1*rank));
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
  step(1);assert.equal(m.reload,m.duration-1.25);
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

for(let rank=0;rank<=3;rank++){
  const energy=start(1),coil=wingman();
  coil.ranks=[Math.min(rank,2),rank,rank,rank,rank];
  step(10);assert(energy.docked);
  const health=p.health;
  for(let j=0;j<3+2*rank;j++)bullet(p.x,p.y);
  assert.equal(p.health,health);assert.equal(orderStatus(),'ENERGY / TESLA');assert.equal(coil.missing,3+2*rank);
  assert(!capture(p));step(119);assert(!capture(p));step(1);assert(capture(p));
  switchOrder();step(12);
  assert.equal(g.y,320);assert(!capture(p));
  const extra=rank;
  for(let j=0;j<extra;j++)assert(capture(g));
  if(extra===3)assert(!capture(g));
  s.pushPowerUp({x:g.x,y:g.y,type:'salvage',value:3});step(1);
  assert.equal(s.powerUps.length,0);assert.equal(s.run.cash,3);
  s.enemies[0].y=310;
  const enemy=s.enemies[0];
  for(let j=0;j<3;j++)s.pushEnemy({...enemy,x:540+40*j});
  step(76);assert.equal(enemy.health,300);
  step(1);
  assert.equal(coil.arcs.length,1+rank);
  assert.equal(s.enemies.filter(e=>e.health===288).length,rank+1);
  const life=(360+extra*60)*(1+rank*.25);
  assert.equal(coil.remaining,life-1);
  step(life-1);assert(recallReady());assert(!s.run.guard);
  const hp=enemy.health;step(40);assert.equal(enemy.health,hp);
  const reserve=energy.storedBoost||0;p.boostMeter=5;energy.laserUntil=s.frameCount+100;
  switchOrder();assert.equal(p.boostMeter,5);step(1);assert(!energy.docked);assert(!capture(p));
  switchOrder();assert(s.run.guard);
  step(25);assert(energy.docked);
  assert.equal(p.boostMeter,55+reserve);assert.equal(p.maxBoostMeter,120+20*rank);
  assert(!capture(p)); // Redeploying cannot refill the depleted shield.
}
// The mask transfers from its own sprite to the player's hull only on arrival.
for(const id of [0,1]){
  const energy=start(id),draws=[];
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{
    get:(o,key)=>o[key]??((...args)=>draws.push([key,...args]))
  });
  const old=s.ctx;s.setCtx(ctx);
  function checkDock(attached){
    assert.equal(energy.docked,attached);
    draws.length=0;
    drawGoldStar();
    const masks=()=>draws.filter(([op,x,y])=>op==='moveTo'&&x===-1&&y===-72).length;
    assert.equal(masks(),attached?0:2);
    drawPlayer8Bit(ctx,p,2.1);
    assert.equal(masks(),2);
  }
  step(12);checkDock(true);
  switchOrder();step(20);checkDock(false);
  switchOrder();step(1);checkDock(false);
  step(20);checkDock(true);
  p.rotation=0;step(1);checkDock(true);
  s.setCtx(old);
}
console.log('PASS both masks transfer to the hull on docking and release on deployment');

// Panel closure is the exact full-bonus threshold. Shots affect runtime only.
for(const rank of [0,1,2,3])for(const [ticks,expected] of [[45,25],[89,49],[90,50],[180,50]]){
  const energy=start(1);wingman().ranks[3]=rank;
  p.boostMeter=60;g.blueCannonLevel=5;step(10);switchOrder();step(20);
  for(let i=0;i<3;i++)assert(capture(g));
  step(ticks-20);
  assert.equal(orderStatus(),'ENERGY / TESLA');assert.equal(wingman().phase==='coil',ticks>=90);
  assert(!s.bullets.some(b=>b.owner==='gold'));
  p.boostMeter=10;energy.laserUntil=s.frameCount+100;
  switchOrder();step(1);assert.equal(p.boostMeter,10);
  step(40);assert(energy.docked);assert.equal(p.boostMeter,10+expected);
}
for(let rank=0;rank<=3;rank++){
  const k=start(1);wingman().ranks[3]=rank;
  p.maxBoostMeter=130;p.boostMeter=30;s.run.regen=1.3;
  step(12);assert(k.docked);assert.equal(p.maxBoostMeter,156+26*rank);
  const before=p.boostMeter;
  step(1,updatePlayerMovement);
  assert(Math.abs(p.boostMeter-before-.42*1.3*(1.2+.2*rank))<1e-6);
  p.boostMeter=p.maxBoostMeter;
  switchOrder();assert.equal(p.maxBoostMeter,130);assert.equal(p.boostMeter,130);
  step(25);p.boostMeter=30;step(1,updatePlayerMovement);
  assert(Math.abs(p.boostMeter-30-.42*1.3)<1e-6);
  k.laserUntil=s.frameCount+120;p.boostMeter=10;
  switchOrder();step(1);assert(!k.docked);assert.equal(p.maxBoostMeter,130);
  step(35);assert(k.docked);assert.equal(p.maxBoostMeter,156+26*rank);
  assert.equal(p.boostMeter,36+26*rank+Math.floor(50*26/90));
  const saved=p.boostMeter;
  for(let j=0;j<5;j++){switchOrder();switchOrder();step(1);}
  assert.equal(p.boostMeter,saved);assert.equal(p.maxBoostMeter,156+26*rank);
  s.run.empUntil=s.frameCount+3;step(1);assert.equal(p.maxBoostMeter,130);
  step(4);assert.equal(p.maxBoostMeter,156+26*rank);
  g.alive=false;step(1);assert.equal(p.maxBoostMeter,130);
}
console.log('PASS docked capacity, regeneration, separate fixed recall and no toggle stacking');
start(1);
specialtyItems().find(item=>item.name==='Plasma cannon').install();
const emitted=name=>s.bullets.filter(b=>b.emitter===name).length;
p.boostMeter=20;
primary(-Math.PI/2,1);
assert.equal(emitted('fluxOrb'),1);
assert(Math.abs(p.boostMeter-(20-100/30))<1e-6);
step(5);primary(-Math.PI/2,1);
assert.equal(emitted('ionLaser'),2);
assert.equal(emitted('fluxOrb'),1);
step(294);primary(-Math.PI/2,1);
assert.equal(emitted('fluxOrb'),1);
step(1);primary(-Math.PI/2,1);
assert.equal(emitted('fluxOrb'),2);
console.log('PASS boost-free plasma and independent five-second recharge');

const reactor=start(1);
step(15);assert(reactor.sync);
reactor.salvos=4;s.clearBullets();primary(-Math.PI/2,1);
assert(s.bullets.length>0&&s.bullets.every(b=>b.mountShot));
console.log('PASS solar return threshold and no auto gun or linked fifth volley');

for(let range=0;range<3;range++){
  start(1);const coil=wingman();coil.ranks=[range,0,3,0,0];
  switchOrder();step(89);
  const e=s.enemies[0];e.y=g.y;e.x=g.x+200+60*range;
  s.pushEnemy({...e,x:e.x+1});
  step(1);assert.equal(e.health,288);assert.equal(s.enemies[1].health,300);
  assert.equal(coil.arcs.length,1);
}
console.log('PASS panel charging, coil duration, range, distinct arcs, shield and return boost');

start(2);const target=s.enemies[0];target.y=305;
switchOrder();step(22);assert.equal(g.y,185);
switchOrder();assert(s.phased());step(13,updatePlayerMovement);
assert.equal(p.y,185);assert.equal(target.health,275);assert(!s.phased());
switchOrder();assert(s.run.guard);

start(3);switchOrder();step(200);p.x+=165;
assert.equal(s.aimTarget(),g);
switchOrder('switch');assert.equal(s.aimTarget(),p);assert.equal(p.x,500);
assert(s.run.guard&&s.run.kit.docked);
switchOrder();assert(s.run.guard);

// Hold talents are independent from Hunt and use the installed role refits.
function supportFleet(types,up,master){
  const k=start(4);
  k.types=types;
  wingman().ranks=[0,0,0,up,master];
  Object.assign(g,{x:p.x,y:p.y+22});
  p.health=g.health=40;
  p.serviceAt=g.serviceAt=0;
  return k;
}
for(let rank=0;rank<=3;rank++){
  const duration=ticks=>Math.round(ticks/(1+.15*rank));
  const guns=supportFleet([0,3],rank,rank);
  guns.mods[0]=guns.mods[6]=1;guns.mods[19]=1;
  step(1);assert(guns.docked);
  assert.equal(guns.fleet.length,4);
  assert.equal(guns.fleet[0].next-s.frameCount,duration(34));
  assert.equal(guns.fleet[0].flockSpeed,7.5);
  const shots=s.bullets.filter(b=>b.glitchShot);
  assert.equal(shots.length,rank?2:0);
  if(rank){
    assert(shots.every(b=>b.x===g.x&&b.y===g.y));
    assert.equal(shots[0].damage,9*(1+.25*rank));
    assert.equal(shots[1].damage,24*(1+.25*rank));
    assert(shots[1].siege&&shots[1].homing&&shots[1].pierces===2);
    assert.equal(guns.master[1].next-s.frameCount,duration(108));
  }
  const medics=supportFleet([2,5],rank,rank);
  if(!rank)g.health=g.maxHealth;
  medics.mods[10]=1;step(1);
  assert.equal(p.serviceAt-s.frameCount,duration(60));
  if(rank){
    assert.equal(p.health,43+rank);assert.equal(g.health,43+rank);
    assert.equal(medics.master[0].next-s.frameCount,duration(240));
  }else assert.equal(p.health,43);
  const repair=supportFleet([2],rank,rank);
  p.health=10;repair.mods[4]=1;step(1);
  assert.equal(p.health,14+rank);
  assert.equal((rank?repair.master:repair.fleet)[0].next-s.frameCount,duration(180));
  const screens=supportFleet([1,4],rank,rank);
  screens.mods[8]=1;step(1);
  const [screen,wall]=rank?screens.master:screens.fleet;
  assert.equal(screen.charge,1+rank);assert.equal(wall.charge,4+rank);
  for(let j=0;j<5+rank*2;j++)bullet(g.x,g.y);
  assert.equal(screen.block-s.frameCount,duration(55));
  assert.equal(wall.block-s.frameCount,duration(128));
  assert(wall.charged);step(1);
  assert(s.bullets.some(b=>b.beam&&b.damage===28*(1+.25*rank)));
}
const linkedFleet=supportFleet([0,2],3,3);
g.x=150;step(5);assert(!linkedFleet.master);
step(55);assert.equal(linkedFleet.master.length,2);
switchOrder();step(60);assert(linkedFleet.homeFleet);
p.health=25;s.clearBullets();step(180);
assert.equal(p.health,25);assert(s.bullets.every(b=>!b.attackBit));
Object.assign(linkedFleet.fleet[0],{x:25,y:25});
Object.assign(g,{x:p.x,y:p.y+22});
switchOrder();step(20);assert(linkedFleet.docked&&linkedFleet.homeFleet);
assert.equal(p.health,25);
step(90);assert(!linkedFleet.homeFleet&&p.health>25);
assert(s.bullets.some(b=>b.attackBit&&b.glitchShot));
console.log('PASS Tethered Uplink and Master Drone at all ranks, both slots, six roles and docking gates');

// Only a completed recall protects the pilot. Neither mode uses the auto gun.
const escort=supportFleet([2],0,0);
g.blueCannonLevel=1;g.cannonCooldown=50;
step(90);assert(escort.docked);assert.equal(gunRank(),0);
assert(!s.bullets.some(b=>b.owner==='gold'));
switchOrder();step(90);
assert(escort.homeFleet);assert.equal(gunRank(),0);
assert(!s.bullets.some(b=>b.owner==='gold'));
switchOrder();
const threat=()=>s.pushLightning({x:p.x,y:p.y-80,dx:0,dy:4});
threat();threat();step(1);
assert(!escort.docked);assert.equal(s.lightning.length,2);
for(let i=0;i<120&&s.lightning.length===2;i++)step(1);
assert(escort.docked&&!escort.homeFleet);assert.equal(s.lightning.length,1);
step(71);assert.equal(s.lightning.length,1);
step(1);assert.equal(s.lightning.length,0);
for(const [x,y] of [[700,430],[970,40],[230,310],[25,595]]){
  Object.assign(p,{x,y});step(1);
  assert(escort.docked&&Math.hypot(g.x-x,g.y-y)<=60.00001);
}
assert(!s.bullets.some(b=>b.owner==='gold'));
console.log('PASS Commander escort range, docking, defence cooldown and gun removal');

// Both squads benefit from Flight Control. Glitch still moves at seven.
for(const hunting of [false,true])for(let rank=0;rank<=3;rank++){
  const k=start(4);k.types=[0];k.mods[15]=rank;
  step(10);
  if(hunting){switchOrder();step(20);assert(k.homeFleet);}
  const d=k.fleet[0],x=g.x,y=g.y;
  s.pushLightning({x:d.x-50,y:d.y,dx:5,dy:0,size:4,damage:8});
  step(1);
  assert.equal(d.flockSpeed,7.5+rank);
  assert.equal(d.readyDodge-s.frameCount,78-10*rank);
  if(hunting)assert(Math.abs(Math.hypot(g.x-x,g.y-y)-7)<1e-6);
}
console.log('PASS Flight Control at all ranks in Hold and Hunt');

const squad=start(4);squad.types=[1,2];squad.mods[14]=3;
step(10);const regular=squad.fleet;
regular[0].health=0;step(51);
assert.equal(regular[0].ready-s.frameCount,100);
Object.assign(regular[1],{x:50,y:70});
switchOrder();step(20);
assert.equal(squad.fleet,regular);assert(regular.some(d=>d.stowed));
assert.equal(orderStatus(),'Docking');
p.health=40;
step(80);assert.equal(p.health,40);assert.equal(regular[0].remaining,99);
assert.equal(squad.homeFleet,regular);assert(regular.slice(1).every(d=>d.stowed));
const hunters=squad.fleet;
assert.equal(hunters.length,3);assert(hunters.every(d=>d.hunter&&!regular.includes(d)));
assert(s.bullets.some(b=>b.glitchShot));
hunters[0].health=0;step(300);assert.equal(hunters[0].health,0);
s.enemies[0].health=0;step(50);assert.equal(squad.formation,'Seeking');
assert.equal(p.health,40);
Object.assign(hunters[1],{x:30,y:30});
Object.assign(g,{x:p.x,y:p.y+22});
switchOrder();step(20);assert(squad.docked);assert.equal(orderStatus(),'Docking');
assert.equal(squad.fleet,hunters);assert.equal(regular[0].remaining,99);
switchOrder();assert(s.run.guard);
for(let i=0;i<140&&squad.homeFleet;i++){p.x--;step(1);}
assert.equal(squad.fleet,regular);assert.equal(orderStatus(),'Escort');
assert(regular.slice(1).every(d=>!d.stowed));
assert.equal(regular[0].ready-s.frameCount,99);
step(98);assert.equal(regular[0].health,0);step(1);
assert.equal(regular[0].health,1);assert(p.health>40);
console.log('PASS two-way docking gates, independent fleets, repair pause and moving carrier');

for(let rank=0;rank<=3;rank++){
  const k=start(4);k.types=[2];const w=wingman();w.ranks=[rank,rank,rank];
  step(10);switchOrder();step(70);
  const enemy=s.enemies[0],d=k.fleet[0];
  assert.equal(w.pods,rank);
  assert(s.bullets.some(b=>b.glitchShot&&b.damage===9+rank*3));
  // Check the exact firing boundary, including hull size, with only one gun ready.
  const reach=enemy.size/2+149+30*rank;
  for(const q of k.fleet)q.strikeAt=s.frameCount+200;
  d.strikeAt=0;s.clearBullets();
  Object.assign(d,{x:enemy.x,y:enemy.y+reach+1});step(1);assert.equal(s.bullets.length,0);
  Object.assign(d,{x:enemy.x,y:enemy.y+reach});step(1);assert.equal(s.bullets.length,1);
  // Disable the intercept briefly to measure dodge detection independently.
  Object.assign(d,{x:140,y:200,readyDodge:0});
  s.pushLightning({x:140-30,y:200,dx:1,dy:0});
  w.coverAt=s.frameCount+2;step(1);
  assert.equal(!!d.readyDodge,rank>=2);
  if(rank>=2)assert.equal(d.readyDodge-s.frameCount,78-rank*8);
  s.clearLightning();
  s.pushLightning({x:g.x,y:g.y-60,dx:0,dy:3});step(1);
  assert.equal(s.lightning.length,rank?0:1);
  if(rank)assert.equal(w.coverAt-s.frameCount,42-rank*6);
  s.clearLightning();
  Object.assign(d,{x:enemy.x,y:enemy.y+70});
  s.pushEnemy({...enemy,x:enemy.x+45});s.pushEnemy({...enemy,x:enemy.x+250});
  bullet(d.x,d.y);assert.equal(d.health,0);
  assert.deepEqual(s.enemies.map(e=>e.health),rank===3?[270,270,300]:[300,300,300]);
  for(const q of k.fleet)q.health=0;
  step(330);assert(k.fleet.every(q=>q.health===0));
  assert.equal(k.fleet.filter(q=>q.ready).length,rank);
  assert.equal(p.boostMeter,100);step(1);
  assert.equal(p.boostMeter,100-14*rank);
  assert.equal(k.drones.length,rank);assert.equal(w.pods,0);
  enemy.health=0;step(1);assert.equal(w.pods,0);
  for(const q of k.fleet)q.health=0;
  step(160);assert(!k.drones.length);assert(recallReady());
  switchOrder();step(90);assert(!k.homeFleet);
  switchOrder();step(60);assert(s.run.guard);assert.equal(k.drones.length,0);
  step(330);assert.equal(k.drones.length,3);
  switchOrder();step(60);assert.equal(w.pods,rank);assert.equal(k.drones.length,3);
}
console.log('PASS pod budgets, interception, dodge recovery and Hunt Protocol death blast');
// A six-slot carrier with a missing slot must keep the correct drone roles
// through both combat losses and casualties on the return flight.
const carrier=start(4);carrier.types=[0,1];carrier.mods[12]=2;carrier.mods[14]=3;
step(12);
const home=carrier.fleet;
home[1].health=0;step(1);
switchOrder();step(60);
assert.deepEqual(carrier.fleet.map(d=>d.slot),[0,2,3,4,5]);
carrier.fleet[1].health=0;switchOrder();
const straggler=carrier.fleet[4];Object.assign(straggler,{x:60,y:60});
bullet(60,60);assert.equal(straggler.health,0);
step(110);assert.equal(carrier.fleet,home);
assert.deepEqual(home.map(d=>d.health),[1,0,0,1,1,0]);
switchOrder();step(60);
assert.deepEqual(carrier.fleet.map(d=>d.slot),[0,3,4]);
s.run.regen=0;p.boostMeter=4;switchOrder();step(260);
assert.equal(carrier.drones.length,3);assert.equal(p.boostMeter,4);
p.boostMeter=5;step(1);assert.equal(carrier.drones.length,4);assert.equal(p.boostMeter,0);
p.boostMeter=10;step(1);assert.equal(carrier.drones.length,6);assert.equal(p.boostMeter,0);
switchOrder();step(55);assert.equal(carrier.drones.length,6);

// Interrupting an in-flight pod transfers only its actual progress to Hold.
const pod=start(4);pod.types=[0];pod.mods[14]=3;wingman().ranks[0]=1;
switchOrder();step(60);assert.equal(pod.fleet.length,3);
pod.fleet[0].health=pod.fleet[1].health=0;step(51);switchOrder();
for(let n=0;n<120&&pod.homeFleet;n++)step(1);
assert(!pod.homeFleet);
assert.deepEqual(pod.fleet.slice(0,2).map(d=>d.ready-s.frameCount),[99,150]);
step(98);assert.equal(pod.drones.length,1);step(1);assert.equal(pod.drones.length,2);
assert.equal(p.boostMeter,95);step(51);assert.equal(pod.drones.length,3);assert.equal(p.boostMeter,90);
console.log('PASS one-for-one Hunt swaps, interrupted pods, no free rebuilds and boost costs');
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
  start(i);touchFrame();assert.equal(node('guard').textContent,i===3?'DECOY':orders[i].name.toUpperCase());
  tap();assert.equal(node('guard').textContent,i===3?'RETURN':'RECALL');tap();assert(s.run.guard);
}
start(3);
listeners.windowkeydown({key:'q'});p.x+=160;
listeners.windowkeydown({key:'x'});assert.equal(p.x,500);assert(s.run.guard);
console.log('PASS mobile deploy and recall, keyboard Switch');

start(1);
const dummy=s.enemies[0];
dummy.y=380;
Object.assign(g,{blueCannonLevel:2,redPunchLevel:2});
p.reflectorLevel=1;
for(const [shots,pulses,hp] of [[0,0,300],[0,1,290.4],[0,1,290.4]]){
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

window.ontouchstart=null;
node('controls').contains=()=>true;
const stick=Object.assign(node('stick'),{
  dataset:{action:'move'},getBoundingClientRect:()=>({left:100,top:0,width:100,height:100})
});
node('mask').dataset.action='q';
node('swapDecoy').dataset.action='x';
document.elementFromPoint=x=>({closest:()=>x<100?node('mask'):x>230?node('swapDecoy'):stick});
setupInputHandlers();
const {touch}=await import('../touch.js');
function fingers(type,...points){
  listeners[type]({type,cancelable:true,preventDefault(){},
    changedTouches:points.map(([identifier,clientX])=>({identifier,clientX,clientY:50}))});
}
for(let id=0;id<5;id++){
  start(id);touchFrame();
  fingers('touchstart',[7,150]);
  fingers('touchmove',[7,182]);
  fingers('touchstart',[9,25]);
  assert(!s.run.guard&&touch.move.x>0);
  fingers('touchmove',[9,30],[7,120]);
  fingers('touchend',[9,30]);
  assert(!s.run.guard&&touch.move.x<0);
  if(id===3){
    touchFrame();assert(!node('swapDecoy').hidden);
    const home=g.x;p.x+=150;
    fingers('touchstart',[12,250]);touchFrame();
    assert.equal(p.x,home);assert(node('swapDecoy').hidden);
  }else fingers('touchstart',[12,25]);
  assert(s.run.guard&&touch.move.x<0);
  fingers('touchcancel',[7,120]);
  assert.equal(touch.move,null);
  fingers('touchend',[12,25]);
}
console.log('PASS two-finger steering, deploy, recall and cancellation');

node('specialAction').dataset.action='v';
document.elementFromPoint=x=>({closest:()=>x>230?node('specialAction'):stick});
for(const id of [1,4]){
  const k=start(id);
  if(id===4){
    k.types=[0,2];step(12);
    Object.assign(k.fleet[0],{health:0,ready:s.frameCount+45});
  }else{p.boostMeter=0;k.empty=true;}
  touchFrame();assert(!node('specialAction').hidden);
  fingers('touchstart',[7,150]);fingers('touchmove',[7,182]);
  fingers('touchstart',[9,250]);touchFrame();
  assert(touch.move.x>0);
  if(id===1)assert(s.overcharging()&&!k.empty);
  else assert(k.fleet[0].doubleBuild);
  fingers('touchend',[9,250],[7,182]);
}
console.log('PASS tap Overcharge and bonus production while steering');
