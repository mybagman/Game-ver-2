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
  assert.deepEqual(supportChoices().map(o=>o.name),['Cable','Siege Bore','Pneumatic Pistons','Heavy-duty Armour','Torpedo Tubes']);
  const e=enemy(500,280);
  switchOrder();assert(!heavyDocked());step(60);near(g.y,115);
  assert.equal(e.health,300-15*rank);assert.equal(g.maxHealth,200+50*rank);
  assert.equal(gunRank(),0);assert(!s.bullets.some(b=>b.owner==='gold'));
  switchOrder();assert(s.phased());
  const ticks=wingman().tow.duration;
  assert.equal(ticks,Math.ceil(335/(23+rank*6)));
  step(Math.floor(ticks/2),true);
  if(rank)assert(Math.abs(p.x-500)>15*rank);else near(p.x,500);
  step(Math.ceil(ticks/2),true);assert(!s.phased());assert(heavyDocked());
  near(p.x,500);near(p.y,115);step(10);near(g.y,p.y+26*Math.sin(p.rotation));near(g.x,p.x+26*Math.cos(p.rotation));
  assert.equal(g.maxHealth,200+50*rank);
}
console.log('PASS Cable, one drill hit per target, piston swing, HP and nose docking');
const k=start([0,0,0,0,0]);
k.gridAt=Infinity;s.run.blockAt=Infinity;p.shieldActive=false;p.shieldHealth=0;
const hit=dy=>{
  const h=p.health;
  s.pushLightning({x:p.x,y:p.y-dy,dx:0,dy,damage:10,size:3});updateLightning();return h-p.health;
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
