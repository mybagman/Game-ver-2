// Exercise the real trigger, projectile integration, hit tests and workshop.
import '../game.js';
import assert from 'node:assert/strict';
import * as s from '../state.js';
import {reach,auraRadius,forkRange} from '../energy.js';
import {energyStep,tether} from '../arsenal.js';
import {specialtyItems,primary,impact} from '../specialty.js';
import {workshopChoices} from '../campaign.js';
import {collectBoost} from '../progression.js';
import {syncBattery} from '../tesla.js';
import {respawnPlayer} from '../utils.js';
import {activateSpecial,beamTick,drawCannon} from '../classActions.js';
import {applyPlayerDamage,checkBulletCollisions,updateLightningStrikes} from '../collisions.js';
import {handleShooting,updateBullets,updateEmpProjectiles} from '../updates.js';
import {wingman} from '../glitch.js';
import {barrage} from '../ultimate.js';

s.setCanvas({width:1400,height:880});
const p=s.player;
function start(id=1,wave=6){
  s.resetGame();s.setWave(wave);s.setWaveTransition(false);s.cinematic.playing=false;
  Object.assign(s.run,{guard:true,page:null,preflight:false});
  specialtyItems()[id].install();wingman();
  Object.assign(p,{x:120,y:390,rotation:0,boostMeter:100,empCooldown:0,health:100});
  Object.assign(s.goldStar,{x:p.x,y:p.y,alive:true,health:100});
  return s.run.kit;
}
function enemy(d,y=0,size=18){
  const e={x:p.x+d,y:p.y+y,size,health:500,maxHealth:500,type:'triangle'};
  s.pushEnemy(e);return e;
}
const buy=name=>specialtyItems().find(a=>a.name===name).install();
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' vs '+b);
const fired=()=>s.bullets.map(b=>b.emitter).sort();
const all=[...Object.values(reach),auraRadius(0,true),auraRadius(3),reach.arcPulse+forkRange(3)];
assert.equal(Math.min(...all),reach.arcPulse);assert.equal(Math.max(...all),reach.fluxOrb);

// Auto-fire spends no power and leaves the plasma capacitor ready outside range.
for(const [distance,expected] of [
  [150,['arcPulse','fluxOrb','ionLaser','particleGun',...Array(6).fill('sonicPulse')]],
  [151,['fluxOrb','ionLaser','particleGun',...Array(6).fill('sonicPulse')]],
  [221,['fluxOrb','ionLaser','particleGun']],[380,['fluxOrb','ionLaser','particleGun']],
  [381,['fluxOrb','particleGun']],[661,['fluxOrb']],[960,['fluxOrb']],[961,[]]
]){
  const k=start();
  for(const name of ['Lightning beam','Plasma cannon','Particle beam','Microwave','Expanding aura'])buy(name);
  enemy(distance);handleShooting();
  assert.deepEqual(fired(),expected,'auto-fire at '+distance);
  assert.equal(!!k.effects.length,distance<reach.auraPulse);
  if(distance>reach.particleGun)assert.equal(p.boostMeter,100);
  assert.equal(!!k.mounts.find(m=>m.i===1).readyAt,distance<=reach.fluxOrb);
}
let k=start();enemy(reach.ionLaser+1);
handleShooting();assert.equal(s.bullets.length,0);assert.equal(p.boostMeter,100);
s.keys.arrowright=true;handleShooting();assert.equal(s.bullets[0].maxRange,reach.ionLaser);
assert(p.boostMeter<100); // arrows retain the option to pre-fire
s.clearBullets();s.keys.arrowright=false;

// Flight distance survives acceleration upgrades, pierces, slow fields and turns.
for(const name of ['Ion gun','Plasma cannon','Particle beam','Microwave']){
  k=start();if(name!=='Ion gun')buy(name);s.run.velocity=2;
  primary(0,1);const b=s.bullets.at(-1);
  const range=reach[b.emitter];assert.equal(b.maxRange,range);
  if(b.pierces)assert(impact(b,{x:p.x+50,y:p.y}));
  let steps=0;
  while(s.bullets.includes(b)&&steps++<300){
    updateBullets();assert(b.pathLength<=range);assert(Number.isFinite(b.damage));
    assert(Math.hypot(b.x-p.x,b.y-p.y)<=range+1e-6);
  }
  assert(steps<300);close(b.pathLength,range);
}
const homing={x:0,y:0,dx:12,dy:0,maxRange:17};
close(energyStep(homing,.5),.5);homing.dx=0;homing.dy=12;
close(energyStep(homing,1),11/12);assert.equal(energyStep(homing,1),0);
for(const wave of [0,2,6]){
  start(1,wave);buy('Plasma cannon');
  const e=enemy(925);handleShooting();
  for(let i=0;i<180;i++){updateBullets();checkBulletCollisions();}
  assert(e.health<500,'plasma hits at long range, wave '+wave);
}

// Instant rays stop at the limit even with manual aim and penetration.
k=start();buy('Lightning beam');buy('Penetration');
const near=enemy(125),outside=enemy(175);
primary(0,1);checkBulletCollisions();
assert(near.health<500);assert.equal(outside.health,500);
close(k.arcBeam.x-p.x,reach.arcPulse);
s.triggerArc(1);updateLightningStrikes();assert.equal(s.lightningStrikes[0].targets.length,1);
const hp=near.health;near.x+=80;updateLightningStrikes();
assert.equal(near.health,hp);assert.equal(s.lightningStrikes.length,0);
k=start();buy('Lightning beam');buy('Lightning conduits');
k.rods=[{x:p.x+reach.arcPulse+1,y:p.y,age:0}];
const relayTarget=enemy(530);
primary(0,1);checkBulletCollisions();assert(!k.arcBeam.rays);assert.equal(relayTarget.health,500);
k.rods[0].x--;handleShooting();checkBulletCollisions();
assert.equal(k.arcBeam.rays.length,1);assert(relayTarget.health<500);
k=start();const linked=enemy(reach.tether);
tether(k,p,6);assert.equal(k.link,linked);linked.x++;tether(k,p,7);assert(!k.link);

// The long special beam uses the same endpoint for rendering and damage.
k=start();s.run.specialBeam=1;
const last=enemy(reach.specialBeam),beyond=enemy(reach.specialBeam+1);
handleShooting();beamTick(k,p,1);assert(k.cannon);
beamTick(k,p,61);assert(last.health<500);assert.equal(beyond.health,500);
const lengths=[];
drawCannon({save(){},restore(){},translate(){},rotate(){},fillRect(x,y,w){lengths.push(w)},
  beginPath(){},arc(){},moveTo(){},lineTo(){},stroke(){},fill(){}},k,p,61);
assert.deepEqual(lengths,Array(3).fill(reach.specialBeam-22));

k=start();p.empLevel=1;const target=enemy(reach.emp+1);
handleShooting();assert(!s.empProjectiles.length);
target.x--;handleShooting();assert.equal(s.empProjectiles.length,1);
const emp=s.empProjectiles[0];emp.targetX+=600;
for(let i=0;i<110;i++)updateEmpProjectiles();
assert(!s.empProjectiles.length);close(emp.x-p.x,reach.emp);

for(const n of [1,2,3]){
  k=start();k.ultimate={n,volley:0};p.voltronMode=true;
  barrage(k,0,{x:200,y:0});
  assert(s.bullets.length);
  for(const b of s.bullets)assert.equal(b.maxRange,b.plasma||n===2?reach.fluxOrb:reach.ionLaser);
  for(let i=0;i<110;i++)updateBullets();
  assert(!s.bullets.length);
}
start(0);primary(0,1);assert(s.bullets[0].gun===0&&s.bullets[0].maxRange==null);
start();assert(workshopChoices().find(a=>a.name==='Plasma cannon').desc.includes(reach.fluxOrb+'px'));
assert(specialtyItems().find(a=>a.name==='Lightning beam').desc.includes(reach.arcPulse+'px'));
// Peak, simultaneous load and cost do not depend on purchase order.
function volley(names,d=100){
  const k=start();
  for(const name of names)buy(name);
  enemy(d);primary(0,1,false,d);
  return [100-p.boostMeter,k.load];
}
const single=volley([]);close(single[0],100/30);assert.equal(single[1],100);
const duo=volley(['Plasma cannon']);assert(duo[0]>single[0]);assert.equal(duo[1],125);
const triple=volley(['Plasma cannon','Lightning beam']);assert(triple[0]>duo[0]);assert.equal(triple[1],150);
const group=['Microwave','Lightning beam','Plasma cannon'];
const full=volley(group);assert(full[0]>triple[0]);assert.equal(full[1],180);
close(volley(group.reverse())[0],full[0]);
close(volley(['Lightning beam'],200)[0],single[0]);
k=start();buy('Microwave');buy('Plasma cannon');primary(0,1);
for(const m of k.mounts.slice(1))assert.equal(m.readyAt,s.frameCount+300);
const before=p.boostMeter;primary(0,1);close(before-p.boostMeter,single[0]);

// Independent guns participate in the same calculation only when fired.
k=start();s.run.rear=2;enemy(100);handleShooting();
assert.equal(s.bullets.filter(b=>b.rear).length,2);assert.equal(k.load,125);
k=start();p.megaCannonLevel=1;p.megaShotCooldown=0;enemy(100);handleShooting();
assert.equal(k.load,125);assert(s.bullets.some(b=>b.megaCannon));
s.setShootCooldown(0);handleShooting();assert.equal(k.load,100);
p.megaCannonLevel=0;

// The two ordnance types turn off-axis, hit the target and splash its neighbour.
for(const [name,emitter] of [['Plasma missile','plasmaMissile'],['Photon bomb','photonBomb']]){
  k=start();buy(name);
  const e=enemy(505,90),other=enemy(535,115);
  primary(0,1,false,515);
  assert.deepEqual(fired(),[emitter]);
  const b=s.bullets[0];assert(b.guidedEnergy&&b.homing);assert.equal(b.maxRange,reach[emitter]);
  updateBullets();assert(b.dy>0);
  for(let t=0;t<130;t++){updateBullets();checkBulletCollisions();}
  assert(e.health<500&&other.health<500,name+' splash');
}

// A damaged shield spends charge in addition to shield HP.
k=start();Object.assign(p,{shieldHealth:50,shieldActive:true,invulnerable:false});
applyPlayerDamage(10,true,false,null,false,'energy');
assert(p.shieldHealth<50);close(p.health,100);close(p.boostMeter,95);
const wait=n=>{for(let i=0;i<n;i++)s.incrementFrameCount();};
activateSpecial();assert(!k.capacityLoss);
p.boostMeter=0;activateSpecial();close(p.maxBoostMeter,80);
collectBoost(3);close(p.maxBoostMeter,90);close(p.boostMeter,0);
k.docked=true;syncBattery(k);close(p.maxBoostMeter,108);
k.docked=false;syncBattery(k);close(p.maxBoostMeter,90);
wait(180);collectBoost(3);close(p.maxBoostMeter,100);close(p.boostMeter,25);
collectBoost(3);close(p.maxBoostMeter,100);close(p.boostMeter,50);
for(const cap of [80,60,40,40]){
  wait(721);p.boostMeter=0;activateSpecial();close(p.maxBoostMeter,cap);
}
respawnPlayer();close(p.maxBoostMeter,100);close(p.boostMeter,100);assert(!s.overcharging());
console.log('Energy firing distances, boost, plasma lift, conduits, EMP, beam geometry and fusion passed');
