import assert from 'node:assert/strict';
import * as s from '../state.js';
import {specialtyItems,specialtyTick} from '../specialty.js';
import {activateVoltron,deactivateVoltron,updateVoltron} from '../voltron.js';
import {wingman,switchOrder} from '../glitch.js';
import {blockShot} from '../commander.js';
import {handleShooting} from '../updates.js';

s.setCanvas({width:1000,height:620});
const p=s.player;
function start(rank){
  s.resetGame();s.setWave(0);s.setWaveTransition(false);s.cinematic.playing=false;
  Object.assign(p,{x:500,y:420,rotation:-Math.PI/2,invulnerable:false,health:100,boostMeter:100});
  Object.assign(s.goldStar,{x:530,y:420,alive:true,health:200,voltronMerged:false});
  specialtyItems()[4].install();
  const k=s.run.kit;
  k.types=[0,2];k.mods[12]=rank;wingman();
  specialtyTick();
  s.run.fusion=1;
  return k;
}
function step(n){
  while(n--){s.incrementFrameCount();specialtyTick();updateVoltron();}
}
for(let rank=0;rank<=2;rank++){
  const k=start(rank),cap=4+rank,home=k.fleet;
  home[1].health=0;
  home[1].ready=s.frameCount+150;
  const enemy={health:1000,x:500,y:240,size:30,type:'boss'};
  s.pushEnemy(enemy);
  updateVoltron();
  assert(p.voltronMode);assert.equal(k.fleet.length,1);
  assert.equal(k.drones.length,1);assert.equal(k.fusionBay.cap,cap);
  switchOrder();assert(s.run.guard);
  step(11);assert.equal(k.fleet.length,1);
  step(1);assert.equal(k.fleet.length,2);
  assert(k.fleet[0].x<k.fleet[1].x);
  step(60);assert.equal(k.fleet.length,cap);
  assert(k.fleet.every(d=>d.fused&&d.hunter&&d.health===4&&d.flockSpeed===10.5));
  assert(s.bullets.some(b=>b.drone&&b.damage===18));
  assert.deepEqual(wingman().ranks,[0,0,0,0,0]);
  s.clearBullets();s.setShootCooldown(0);handleShooting();
  assert.deepEqual(s.bullets.map(b=>b.x),[471,500,529]);
  const victim=k.fleet[0];
  Object.assign(victim,{x:enemy.x,y:enemy.y});
  for(let i=0;i<4;i++)assert.equal(blockShot(k,{x:victim.x,y:victim.y},s.frameCount,()=>{}),0);
  assert.equal(enemy.health,970);assert.equal(victim.health,0);
  k.fleet[1].health=0;
  step(1);assert.equal(k.drones.length,cap-1);
  step(12);assert.equal(k.drones.length,cap);
  assert(k.drones.every(d=>d.health===4));
  assert.equal(p.boostMeter,0);
  s.pushLightning({x:p.x,y:p.y-40,dx:0,dy:6,damage:8});
  step(1);assert.equal(s.lightning.length,0);
  assert.equal(k.fusionBay.coverAt-s.frameCount,24);
  step(p.voltronTimer);
  assert(!p.voltronMode&&!k.fusionBay);
  assert.equal(k.fleet,home);
  assert.equal(home[1].health,0);assert.equal(home[1].remaining,150);
  assert(!k.drones.some(d=>d.fused));
  for(let i=0;i<15&&!home[1].ready;i++)step(1);
  assert(k.docked);assert.equal(home[1].ready-s.frameCount,150);
  console.log('PASS timed launches, full Hunt stats, free replacements and restoration at cap',cap);
}
const k=start(2),stored=k.fleet;
assert(activateVoltron());
step(10);deactivateVoltron();
assert.equal(k.fleet,stored);assert(!k.fusionBay);
assert.equal(k.fleet.length,6);assert(k.fleet.every(d=>!d.hunter));
console.log('PASS interrupted fusion restores only the original squad');
