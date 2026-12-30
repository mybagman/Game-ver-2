import assert from 'node:assert/strict';
import * as s from '../state.js';
import {wingman,switchOrder,gunRank,supportChoices} from '../glitch.js';
import {specialtyItems,specialtyTick,beamHit} from '../specialty.js';
import {updateGoldStar} from '../goldstar.js';
import {updatePlayerMovement} from '../updates.js';
import {applyPlayerDamage,checkBulletCollisions,updateLightning} from '../collisions.js';
import {heavyDocked,bowDelay} from '../heavyGlitch.js';
const p=s.player,g=s.goldStar;
s.setCanvas({width:1000,height:620});
function step(n=1,move=false){
  while(n--){s.incrementFrameCount();if(move)updatePlayerMovement();specialtyTick();updateGoldStar();}
}
function start(ranks,id=2){
  s.resetGame();s.setWave(0);s.setWaveTransition(false);s.cinematic.playing=false;
  Object.assign(p,{x:500,y:450,rotation:-Math.PI/2,targetRotation:-Math.PI/2,vx:0,vy:0,invulnerable:false,health:100});
  Object.assign(g,{x:530,y:450,alive:true,health:200,voltronMerged:false});
  specialtyItems()[id].install();
  if(id===4)s.run.kit.types=[2];
  wingman().ranks=ranks;step(12);assert(s.run.kit.docked);
  return s.run.kit;
}
function enemy(x,y){
  const e={type:'triangle',x,y,size:24,health:300,maxHealth:300};
  s.pushEnemy(e);return e;
}
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' vs '+b);
for(let rank=0;rank<=3;rank++){
  start([2,rank,rank,rank,0]);
  assert.equal(g.maxHealth,200+50*rank);
  assert.equal(g.health,g.maxHealth);
  assert.equal(gunRank(),0);assert(heavyDocked());near(g.y,424);
  assert.deepEqual(supportChoices().map(o=>o.name),['Cable and Winch','Siege Bore','Pneumatic Pistons','Heavy-duty Armour','Torpedo Tubes']);
  const e=enemy(500,280);
  switchOrder();assert(!heavyDocked());step(60);near(g.y,115);
  assert.equal(e.health,300-15*rank);assert.equal(g.maxHealth,200+50*rank);
  assert.equal(gunRank(),0);assert(!s.bullets.some(b=>b.owner==='gold'));
  const side=enemy(575,450),left=enemy(425,450),rear=enemy(500,505),front=enemy(530,400);
  switchOrder();assert(s.phased());
  for(const victim of [left,side,front])near(victim.health,300-18*rank);
  near(rear.health,300);
  const ticks=wingman().tow.duration;
  assert.equal(ticks,Math.ceil(335/23));
  step(Math.floor(ticks/2),true);
  near(p.x,500);
  step(Math.ceil(ticks/2),true);assert(!s.phased());assert(heavyDocked());
  near(p.x,500);near(p.y,115);step(10);near(g.y,p.y+26*Math.sin(p.rotation));near(g.x,p.x+26*Math.cos(p.rotation));
  assert.equal(g.maxHealth,200+50*rank);
}
console.log('PASS Cable, one drill hit per target, piston shock wave, HP and nose docking');
const k=start([0,0,0,0,0]);
k.gridAt=Infinity;s.run.blockAt=Infinity;p.boostMeter=0;
const hit=dy=>{
  const h=p.health+p.shieldHealth;
  s.pushLightning({x:p.x,y:p.y-dy,dx:0,dy,damage:10,size:3});updateLightning();return h-p.health-p.shieldHealth;
};
const rear=hit(-2);near(hit(2),rear*.9);assert(rear>0);
let hp=p.health;beamHit(applyPlayerDamage,10,Math.PI/2);near(hp-p.health,rear*.9);
switchOrder();step(8);near(hit(2),rear);
console.log('PASS only frontal damage reduced and only when docked');
for(let rank=1;rank<=3;rank++){
  const k=start([0,0,0,rank,0]);k.gridAt=Infinity;
  const round=dx=>s.pushLightning({x:p.x,y:p.y-60,dx,dy:4,size:4,damage:8});
  round(0);updateLightning();assert.equal(s.lightning.length,1);s.clearLightning();
  p.vy=-3;round(0);round(0);updateLightning();assert.equal(s.lightning.length,1);s.clearLightning();
  step(bowDelay(rank));round(2);updateLightning();assert.equal(s.lightning.length,0);
  assert(s.bullets.some(b=>b.glitchShot&&b.dy<0));
  const e=enemy(500,410);step(5);assert.equal(e.health,282);
}
console.log('PASS forward ram, absorption, deflection and cooldown');
start([0,0,0,0,3]);
const e=enemy(500,220),nearby=enemy(540,220);step();
const torpedo=s.bullets.find(b=>b.torpedo);assert(torpedo);
near(torpedo.x,g.x);near(torpedo.y,g.y);
torpedo.x=e.x;torpedo.y=e.y;
checkBulletCollisions();assert(e.health<300&&nearby.health<300);assert(!s.bullets.includes(torpedo));
switchOrder();step(200);assert(!s.bullets.some(b=>b.torpedo));
console.log('PASS nose torpedoes, impact splash and deployment gate');
const carrier=start([0,0,0,1,1],4),quadrants=new Set();
for(let i=0;i<210;i++){
  step();assert(carrier.docked);assert(Math.hypot(g.x-p.x,g.y-p.y)<=60.001);
  quadrants.add([g.x>p.x,g.y>p.y].join());
}
assert.equal(quadrants.size,4);
console.log('PASS Commander patrol crosses every quadrant while support stays linked');

for(let rank=0;rank<=2;rank++){
  const k=start([rank,0,1,0,0]),w=wingman();
  k.gridAt=s.run.blockAt=Infinity;
  switchOrder();step(32);
  assert.equal(w.cable.hp,36+24*rank);near(g.y,450-235-50*rank);
  const fire=(x,y,damage)=>{s.pushLightning({x,y,dx:4,dy:0,damage,size:6});updateLightning();};
  fire(g.x-3,g.y,8);assert.equal(g.health,192);assert.equal(w.cable.hp,w.cable.max);
  fire(p.x-3,(p.y+g.y)/2,12);assert.equal(w.cable.hp,24+24*rank);
  fire(p.x-3,(p.y+g.y)/2,w.cable.hp);
  assert(s.run.guard&&!w.tow&&!w.cable&&!s.phased());
  assert.equal(w.cooldown-s.frameCount,270-45*rank);
  switchOrder();assert(s.run.guard);
  step(60,true);assert(heavyDocked());near(p.y,450);
  step(w.cooldown-s.frameCount);switchOrder();assert(!s.run.guard);
  step(32);switchOrder();assert(w.tow);step(2,true);
  const y=p.y;
  fire(p.x-3,(p.y+g.y)/2,100);
  assert(!w.tow&&!s.phased());step(50,true);near(p.y,y);assert(heavyDocked());
}
console.log('PASS separate cable and Glitch HP, broken cable before and during tow, cooldown ranks');
start([0,0,0,0,0]);p.health=100;
assert.equal(p.maxShieldHealth,p.maxBoostMeter);assert.equal(p.shieldHealth,100);
p.boostMeter=15;
applyPlayerDamage(10);near(p.boostMeter,7.2);near(p.health,100);
applyPlayerDamage(20);near(p.boostMeter,0);near(p.health,91.6);assert(!p.shieldActive);
applyPlayerDamage(10);near(p.health,83.8);step(179,true);assert(!p.shieldActive);
step(60,true);near(p.boostMeter,9);assert(p.shieldActive);
p.boostMeter=0;assert(!p.shieldActive);
specialtyItems()[0].install();assert.equal(p.maxBoostMeter,130);assert.equal(p.boostMeter,30);
specialtyItems().find(o=>o.name==='Shield generators').install();
assert.equal(p.maxBoostMeter,150);assert.equal(p.boostMeter,50);
start([0,0,0,0,0],4);assert(!p.shieldActive);assert.equal(p.maxShieldHealth,0);
console.log('PASS shared shield, overflow, recharge, generator upgrades and class reset');

// One landed hit each second used to leave an idle Heavy at full hull and boost.
for(const deployed of [false,true]){
  const kit=start([0,0,0,0,0]);
  if(deployed){switchOrder();step(45,true);}
  const x=p.x,y=p.y,hp=p.health;
  for(let i=0;i<20;i++){
    applyPlayerDamage(10);step(60,true);
    assert.equal(s.shieldDelay(),120);
  }
  near(p.x,x);near(p.y,y);near(p.boostMeter,0);near(p.health,hp-56);
  kit.mods[9]=3;s.run.regen=1.6;
  step(119,true);near(p.boostMeter,0);
  step(60,true);near(p.boostMeter,3+(deployed?12.6:9)*1.6);
}
start([0,0,0,0,0],0);p.boostMeter=0;
applyPlayerDamage(10);step(60,true);near(p.boostMeter,18);
console.log('PASS stationary Heavy under sustained hits, recovery upgrades and unchanged Ballistics recharge');
