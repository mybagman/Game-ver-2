// Exercise real stage launches, including transitions out of every True Fusion.
import '../game.js';
import assert from 'node:assert/strict';
import * as s from '../state.js';
import {spawnWave} from '../waveManager.js';
import {specialtyItems,specialtyTick} from '../specialty.js';
import {launch,cleared} from '../campaign.js';
import {activateVoltron} from '../voltron.js';
import {wingman} from '../glitch.js';
import {approachBoss} from '../encounter.js';

s.setCanvas({width:960,height:540});
for(let id=0;id<5;id++){
  s.resetGame();s.setWaveTransition(false);s.cinematic.playing=false;
  const r=s.run,p=s.player,g=s.goldStar;
  Object.assign(r,{page:null,guard:true,fusion:3,cash:176,level:9});
  specialtyItems()[id].install();
  if(id<3)specialtyItems()[0].install();
  if(id===4)r.kit.types=[1,2];
  r.kit.mods[3]=2;
  Object.assign(r.kit,{steps:10,purchases:8,last:'Hull plating',shown:{Rockets:7}});
  wingman().ranks=[1,2,1,2,1];
  p.maxBoostMeter+=25;p.lives=2;p.chargeLevel=1;
  if(id!==2)p.maxShieldHealth=30;
  s.addScore(731);
  spawnWave(0);r.visitor=null; // Julius has left the opening flyby.
  Object.assign(g,{x:p.x,y:p.y});
  const health=p.maxHealth,maskHealth=g.maxHealth,capacity=p.maxBoostMeter;
  const path=JSON.stringify(r.path);
  assert(activateVoltron(),r.notice);
  specialtyTick();
  // Clear the stage while still fused. The carrier must get its own hull
  // back before the workshop can increase the maximum.
  cleared();assert(!p.voltronMode);assert.equal(p.maxHealth,health);
  p.maxHealth+=25;p.health=3;p.boostMeter=0;p.shieldHealth=0;
  Object.assign(p,{dashCooldown:120,dashing:true,boosting:true,empCooldown:77,ramMode:true,
    megaShotCooldown:200,slowTimer:100,fireMegatonneBomb:true,invulnerable:true});
  Object.assign(g,{health:0,alive:false,railGunCooldown:100,collecting:true});
  Object.assign(wingman(),{cooldown:999,ammo:0,rockets:0,anchor:{x:40,y:60},missing:3});
  Object.assign(r,{guard:false,burnout:true,empUntil:999,fireStorm:true});
  Object.assign(r.kit,{phase:500,shieldAt:999,capacityLoss:40,overUntil:999,overReady:1200,empty:true,
    mineAt:500,terminal:[{}],charges:new Map(),homeFleet:[{}],cannonReady:600,decoy:{}});
  for(const m of r.kit.mounts)Object.assign(m,{wait:100,ammo:0,reload:170,readyAt:400,spares:0});
  s.setShootCooldown(123);s.railGunShots.push({});s.bullets.push({});s.lightning.push({});
  const cash=r.cash;
  s.setWave(1);spawnWave(1,true);
  const k=r.kit;
  assert.equal(p.health,health+25);assert.equal(p.shieldHealth,p.maxShieldHealth);
  assert.equal(p.boostMeter,capacity);assert.equal(g.health,maskHealth);
  assert(g.alive&&!g.collecting&&!p.boosting&&!p.ramMode&&!p.invulnerable&&!p.dashing);
  assert(!s.shootCooldown&&!g.railGunCooldown&&!p.dashCooldown&&!p.empCooldown&&!p.megaShotCooldown);
  assert(!r.cooldown&&!r.empUntil&&!r.fireStorm&&!s.shieldDelay()&&!s.overcharging());
  assert(!k.homeFleet&&!k.terminal&&!k.decoy&&!k.cannonReady&&!k.ultimate&&!k.empty&&!k.phase);
  assert(!wingman().anchor&&!wingman().cooldown&&!wingman().missing&&r.guard);
  assert(!s.bullets.length&&!s.lightning.length&&!s.railGunShots.length);
  assert.deepEqual([r.cash,s.score,p.lives,r.level,r.fusion,p.chargeLevel],[cash,731,2,9,3,1]);
  assert.deepEqual([k.id,k.purchases,k.steps,k.mods[3],k.shown.Rockets],[id,8,10,2,7]);
  assert.deepEqual(wingman().ranks,[1,2,1,2,1]);assert.equal(JSON.stringify(r.path),path);
  if(id===0){
    assert.equal(wingman().ammo,90);assert.equal(wingman().rockets,8);
    assert.equal(k.mounts.length,2);assert.equal(k.mounts[1].spares,2);
    for(const m of k.mounts)assert.equal(m.ammo,m.capacity);
  }
  if(id===1)assert.equal(k.mounts.length,2);
  for(const m of k.mounts)assert(!m.wait&&!m.readyAt&&!m.reload);
  if(id===2)assert.equal(k.tank,'Barrier');
  if(id===4)assert.deepEqual(k.types,[1,2]);
  // Calling launch twice or starting a boss within the stage cannot refill.
  p.health=13;p.boostMeter=14;r.cooldown=80;
  launch();approachBoss();assert.deepEqual([p.health,p.boostMeter,r.cooldown],[13,14,80]);
  s.setWave(2);spawnWave(2,true);
  assert.equal(p.boostMeter,capacity);assert.equal(g.maxHealth,maskHealth);
}
console.log('All five stage refits preserve purchases, score, lives and salvage');
