import assert from 'node:assert/strict';
import * as s from '../state.js';
import {spawnRedSquares,spawnTriangles,spawnReflectors,spawnDiamondEnemy} from '../utils.js';
import {updateEnemies,updateDiamond} from '../enemies.js';
import {handleShooting} from '../updates.js';
import {checkBulletCollisions} from '../collisions.js';
import {updateGoldStarAura} from '../aura.js';
s.setCanvas({width:960,height:540});
const p=s.player;
function start(){
  s.resetGame();Object.assign(p,{x:480,y:270});s.goldStar.alive=false;
  s.run.radio="GLITCH   /   Stay close.";s.run.radioUntil=-1000;
}
function tick(n){for(let i=0;i<n;i++){s.incrementFrameCount();updateEnemies();}}
start();spawnRedSquares(1);
const red=s.enemies[0];Object.assign(red,{x:250,y:270});
tick(1);assert.equal(red.windup,39);
p.y=480;tick(45);assert(red.rush>0&&red.x>280&&red.y===270);
tick(32);assert(red.recover>0);
start();spawnTriangles(1);
const gun=s.enemies[0];Object.assign(gun,{x:170,y:270,reload:1});
tick(1);assert(gun.windup);const angle=gun.aim;p.y=420;tick(40);
assert.equal(s.lightning.length,1);assert.equal(s.lightning[0].dy,6*Math.sin(angle));
spawnReflectors(1);const escort=s.enemies[1];
Object.assign(escort,{x:gun.x-65,y:gun.y});tick(1);
assert.equal(escort.ward,gun);assert(escort.shieldActive);
for(let i=0;i<4;i++)s.pushBullet({x:gun.x,y:gun.y,dx:-10,dy:0,owner:'player',damage:10});
tick(1);assert.equal(s.lightning.length,2);assert.equal(s.bullets.length,0);
assert(escort.shieldActive);
for(let i=0;i<4;i++){
  s.pushBullet({x:gun.x,y:gun.y,dx:-10,dy:0,owner:'player',damage:10});
  tick(1);assert(escort.shieldActive);assert.equal(s.bullets.length,0);
}
assert.equal(escort.integrity,10);
s.pushBullet({x:gun.x,y:gun.y,dx:-10,dy:0,owner:'player',damage:10});
tick(1);assert(!escort.shieldActive);assert.equal(escort.overload,120);
tick(119);Object.assign(escort,{x:gun.x+48,y:gun.y});tick(1);assert(escort.shieldActive);assert.equal(escort.integrity,90);
s.pushBullet({x:gun.x,y:gun.y,dx:-10,dy:0,owner:'player',damage:10,megaCannon:true});
tick(1);checkBulletCollisions();assert.equal(gun.health,30);
s.filterEnemies(e=>e===escort);
tick(55);assert(!escort.shieldActive);assert.equal(escort.mirrors.length,2);
const count=s.lightning.length;
tick(45);assert.equal(s.lightning.length,count+2);
tick(55);assert(escort.mirrors);
spawnRedSquares(1);Object.assign(s.enemies.at(-1),{x:escort.x+50,y:escort.y});
tick(1);assert(escort.shieldActive);assert(!escort.mirrors);
assert.equal(s.run.radio,"GLITCH   /   Stay close.");
start();s.setWave(10);spawnDiamondEnemy();
const yard=s.diamonds[0];
function hit(){
  s.pushBullet({x:yard.x,y:yard.y,owner:'player',damage:50});
  checkBulletCollisions();
}
tick(100);assert.equal(yard.phase,'shield');assert.equal(yard.attachments.length,4);
for(const a of yard.attachments)assert(Math.abs(Math.hypot(a.x-yard.x,a.y-yard.y)-yard.ring)<.01);
hit();assert.equal(yard.health,780);tick(75);assert.equal(yard.phase,'aim');
const pilots=[...yard.attachments];p.x=70;p.y=460;
tick(57);assert(yard.vulnerable&&pilots.every(a=>a.rush&&a.salvo&&!a.attachedTo));
hit();assert.equal(yard.health,720);
tick(156);assert(!yard.vulnerable);
s.enemies.length=0;updateDiamond(yard);assert(yard.vulnerable);
for(let i=0;i<12;i++)hit();
assert.equal(s.diamonds.length,0);
start();Object.assign(s.goldStar,{alive:true,x:480,y:270});
s.run.seeker=3;
for(let rank=0;rank<=5;rank++){
  s.goldStarAura.level=rank;updateGoldStarAura();s.bullets.length=0;s.setShootCooldown(0);
  s.keys.arrowup=true;s.run.weaponVolley=4;handleShooting();
  assert.equal(s.bullets.filter(b=>b.homing).length,1);
  assert.equal(s.bullets.reduce((a,b)=>a+b.damage,0),17);
  assert.equal(p.fireRateBoost,1+.05*rank);
}
console.log('PASS escort, orbit, shield, defeat and aura independent of purchased seeker');

start();spawnTriangles(1);
const rook=s.enemies[0];
Object.assign(rook,{rook:true,x:480,y:110,reload:1,health:360,maxHealth:360});
s.run.radio='ROOK   /   Hold the shore.';
tick(1);assert.deepEqual(rook.lanes,[-44,44]);
tick(35);assert.equal(s.lightning.length,6);
tick(13);assert.deepEqual(rook.lanes,[0]);
p.x=695;tick(28);
assert.equal(s.lightning.length,8);
assert(Math.abs(s.lightning.at(-1).dx)<.001);
rook.health=175;tick(62);assert(rook.x<300);
tick(35+13);assert.deepEqual(rook.lanes,[-68,0,68]);
Object.assign(s.goldStar,{alive:true,x:rook.x,y:rook.y});
tick(2);assert.equal(rook.health,155);
assert.equal(s.run.radio,'ROOK   /   Hold the shore.');
console.log('PASS Rook tracks, locks, flanks, escalates and survives contact with Glitch');

const {updateRailGunSystem,updateRailGunShots}=await import('../railgun.js');
for(const rank of [1,2,3]){
  start();
  Object.assign(s.goldStar,{alive:true,x:100,y:200,railGunLevel:rank});
  const row=Array.from({length:5},(_,i)=>({type:'triangle',health:100,x:150+i*75,y:200,size:30}));
  s.enemies.push(...row);
  updateRailGunSystem();assert.equal(s.railGunShots.length,1);
  for(let i=0;i<23;i++)updateRailGunShots();
  const peak=[0,24,32,40][rank];
  row.forEach((e,i)=>assert.equal(100-e.health,i<=rank?peak*.75**i:0));
  for(let i=0;i<89;i++)updateRailGunSystem();
  assert.equal(s.railGunShots.length,0);
  Object.assign(row[0],{type:'boss',stage:1,health:100,maxHealth:100});
  updateRailGunSystem();updateRailGunShots();updateRailGunShots();
  assert(Math.abs(100-row[0].health-peak*.6)<1e-6);
}
console.log('PASS piercing falloff, cooldown, target limits and reduced boss damage');
