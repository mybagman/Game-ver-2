import assert from 'node:assert/strict';
import * as s from '../state.js';
import {shieldHit,drainShield,rechargeShield} from '../shields.js';
import {specialtyItems,primary,mobility,specialtyTick} from '../specialty.js';
import {actionLabel,activateSpecial,beamTick} from '../classActions.js';
import {workshopChoices} from '../campaign.js';
import {checkBulletCollisions,applyPlayerDamage} from '../collisions.js';
import {powerOffline} from '../arsenal.js';
import {firestorm,collectBoost} from '../progression.js';
import {friendsTurn,pinTurn} from '../lunar.js';
import {deployPair} from '../bonds.js';
import {updateGoldStar} from '../goldstar.js';
import {wingman,switchOrder} from '../glitch.js';
import {blockShot} from '../commander.js';

const p=s.player;
s.setCanvas({width:1000,height:620});
function start(id){
  s.resetGame();s.setWave(0);s.setWaveTransition(false);s.cinematic.playing=false;
  Object.assign(p,{x:500,y:420,rotation:-Math.PI/2,invulnerable:false,health:100,boostMeter:100});
  Object.assign(s.goldStar,{x:530,y:420,alive:true,health:200,voltronMerged:false});
  specialtyItems()[id].install();wingman();return s.run.kit;
}
function step(n,fn=()=>{}){
  for(let i=0;i<n;i++){s.incrementFrameCount();fn();}
}
function target(x,y,props={}){
  const e={x,y,size:22,health:200,maxHealth:200,type:'triangle',...props};
  s.pushEnemy(e);return e;
}
for(const type of ['kinetic','ballistic','energy',undefined]){
  for(const hp of [0,1,4,20,100]){
    const hit=shieldHit(hp,10,type);
    assert.equal(hit.remaining+hit.absorbed,10);
    assert.equal(hit.left+hit.spent,hp);
    assert.equal(hit.spent,Math.min(hp,type==='energy'||type==='ballistic'?20:type?0:10));
  }
}
const projector={power:5};
assert.equal(drainShield(projector,'power',10,'energy').remaining,7.5);
rechargeShield(projector,'power',12,20);assert.equal(projector.power,12);
start(1);
const unit=target(300,300,{shieldActive:true,shieldHealth:12,armour:true});
s.damageEnemy(unit,10,'ballistic');assert.equal(unit.health,196);assert.equal(unit.shieldHealth,0);
unit.shieldActive=true;unit.shieldHealth=12;
s.damageEnemy(unit,11,'energy');assert.equal(unit.health,192);assert(!unit.shieldActive);
p.shieldHealth=12;p.shieldActive=true;
applyPlayerDamage(11,false,false,{damageType:'energy'});assert.equal(p.health,95);assert(!p.shieldActive);
const core=target(100,90,{coreShip:true,coreShield:100});
s.damageEnemy(core,10,'energy');assert.equal(core.coreShield,86);
s.damageEnemy(core,10,'ballistic');assert.equal(core.health,200);assert.equal(core.coreShield,72);
console.log('PASS reusable shield pools, overflow, armour and core');

const energy=start(1);
activateSpecial();assert(!s.overcharging());assert.equal(p.boostMeter,100);
assert(!specialtyItems().some(item=>item.name==='Bank shots'));
energy.docked=true;assert.equal(mobility(),.85);energy.docked=false;assert.equal(mobility(),1);
p.boostMeter=0;assert(powerOffline());
p.boostMeter=28;assert(powerOffline());
activateSpecial();assert(!powerOffline());assert(mobility()<1);
assert.equal(p.boostMeter,0);collectBoost(3);assert.equal(p.boostMeter,0);assert.equal(s.run.boostText,'PWR LOCKED');
assert(primary(-Math.PI/2,1)>0);assert(s.bullets.length);assert.equal(p.boostMeter,0);
step(179,()=>{p.boostMeter+=25;assert.equal(p.boostMeter,0);});
step(1);assert(powerOffline());activateSpecial();assert(!s.overcharging());
p.boostMeter=p.maxBoostMeter;assert(!powerOffline());
energy.steps=1;energy.shown={};energy.purchases=0;
let cannon;
for(let i=0;i<100;i++){
  energy.steps=i;
  const items=workshopChoices();
  assert(!items.some(a=>['ramLevel','quad','triple'].includes(a.key)));
  for(const a of items){energy.shown[a.name]=i;if(a.key==='specialBeam')cannon=a;}
}
assert(cannon);cannon.install();
const line=[target(500,250),target(500,90)],aside=target(550,220);
primary(-Math.PI/2,1);
const tick=()=>beamTick(energy,p,s.frameCount);
tick();step(59,tick);assert.equal(line[0].health,200);
step(90,tick);assert.equal(line[0].health,125);assert.equal(line[1].health,125);
assert.equal(aside.health,200);step(1,tick);assert(!energy.cannon);
console.log('PASS Overcharge, Energy upgrade pool, 1s charge and 1.5s beam');

start(0);
const mirror=target(500,300,{type:'reflector',width:38,height:30});
const nearby=target(545,300),far=target(600,300);
s.pushBullet({owner:'player',gun:5,x:500,y:300,dx:0,dy:-20,damage:20,size:6});
checkBulletCollisions();checkBulletCollisions();
assert.equal(mirror.health,148);assert.equal(nearby.health,194);assert.equal(far.health,200);
console.log('PASS ballistic reflector damage and single rail wake per target');

const k=start(4);k.types=[0,2];
const fly=()=>{specialtyTick();updateGoldStar();};
step(12,fly);
for(const name of ['Heavy Drones','Mass Production'])specialtyItems().find(a=>a.name===name).install();
const first=k.fleet[0];assert.equal(first.health,2);
Object.assign(first,{x:12,y:12});
const hit=()=>blockShot(k,{x:12,y:12,kinetic:true},s.frameCount,()=>{});
hit();assert.equal(first.health,1);hit();assert.equal(first.health,0);
step(1,fly);assert.equal(first.ready-s.frameCount,270);
step(209,fly);activateSpecial();assert(!first.doubleBuild);
step(1,fly);assert.equal(actionLabel(k,s.frameCount),'+1 DRONE');activateSpecial();
const boost=p.boostMeter;
step(60,fly);assert.equal(k.fleet.length,5);assert.equal(first.health,2);
assert.equal(p.boostMeter,boost-11);assert(k.fleet[4].bonus);
step(600,fly);assert.equal(k.fleet.length,4);
first.health=1;switchOrder();step(45,fly);assert(k.homeFleet);assert.equal(k.fleet[0].health,1);
switchOrder();step(60,fly);assert(!k.homeFleet);assert.equal(k.fleet[0].health,1);
console.log('PASS Heavy Drones, Mass Production, timed bonus and Hunt health');

start(0);s.run.boosts=[0,0,0,0,1];s.goldStarAura.active=true;
const goody=target(200,200,{drone:true,health:36,type:'satellite-drone'});
firestorm();assert.equal(goody.health,18);
start(0);friendsTurn();assert.deepEqual(s.run.trio.drones.map(d=>d.role),['shield','shield','gun','repair']);
start(0);const h=target(200,200,{page:{id:2},stage:1});
deployPair(h);const pair=s.run.pair;
assert.equal(pair.drones.length,3);assert.equal(h.health,250);
pair.drones[0].health=0;
for(let i=0;i<300;i++){pair.clock++;pinTurn(pair,()=>{});}
assert.equal(pair.drones.filter(d=>d.health>0).length,3);
console.log('PASS Goody Firestorm survival, L/A/M formation and H replacements');

const {crusher,servoField}=await import('../graveyard.js');
const {mirrorHit}=await import('../chameleon.js');
const {interceptDroneShield}=await import('../goody.js');
start(1);
const pilot=target(310,180,{page:{id:3},coreShip:true,stage:1});
deployPair(pilot);
const boss=s.run.pair;
s.run.yard={route:0,links:[]};
Object.assign(boss,{fighterStart:0,servos:[],shells:[],ready:999});
for(let i=1;i<=360;i++){
  const {x,y}=pilot;
  boss.clock=i;crusher(boss,()=>{});
  assert(Math.hypot(pilot.x-x,pilot.y-y)<=6.00001);
}
const reflector={charge:38,end:{x:pilot.x,y:pilot.y+90},reflector:true};
boss.servos=[reflector];
const round={...reflector.end,dx:0,dy:-1,damage:10};
assert.equal(servoField({...round,gun:0}),0);assert.equal(reflector.charge,18);
reflector.charge=38;
assert.equal(servoField({...round,beam:true}),0);assert.equal(reflector.charge,18);
boss.mirrors=[{...round,age:50}];
assert(mirrorHit({...round,ballistic:true},10));assert.equal(boss.mirrors[0].integrity,40);
boss.mirrors=[{...round,age:50}];
assert(mirrorHit({...round,beam:true},10));assert.equal(boss.mirrors[0].integrity,40);
const guard={charge:12,health:12,panels:[{q:pilot,a:Math.PI/2,r:90,span:1}]};
s.run.squad={chief:pilot,drones:[guard]};
assert(!interceptDroneShield({...round,gun:5},10));assert.equal(guard.charge,0);guard.charge=12;
const laser={...round,beam:true};
assert(!interceptDroneShield(laser,10));assert.equal(laser.damage,4);assert.equal(guard.charge,0);
console.log('PASS Kharn speed cap, servo reflectors, mirrors and drone screens');

const {aim}=await import('../touch.js');
const {updateBullets}=await import('../updates.js');
start(0);
s.run.yard={scrap:[{x:500,y:380,hp:20,r:20,dx:0,dy:5}]};
const ship=target(740,230);
assert.deepEqual(aim(),{x:240,y:-190});
ship.x=1100;assert(aim().y<0&&aim().x===0);
s.run.yard.scrap[0]={x:180,y:330,hp:10,r:10,dx:-2,dy:0};
assert(aim().x<0);
s.run.yard.scrap[0].hp=0;assert.equal(aim(),null);
console.log('PASS visible enemy before incoming scrap, then debris fallback');

const flank=start(0);
const projectorShip=target(500,200,{type:'reflector',width:40,height:20});
assert.deepEqual(aim(),{x:0,y:-220});
switchOrder();
step(55,()=>{specialtyTick();updateGoldStar();updateBullets();checkBulletCollisions();});
assert.equal(flank.wingman.lock,projectorShip);assert(projectorShip.health<200);
console.log('PASS Ballistics Glitch locks and damages a reflector');

const escort=start(0);
const guarded=target(510,300);
switchOrder();step(1,specialtyTick);assert.equal(escort.wingman.lock,guarded);
const shield=target(700,130,{type:'reflector',shieldActive:true,ward:guarded});
step(1,specialtyTick);assert.equal(escort.wingman.lock,shield);
console.log('PASS Glitch switches to the projector shielding its current target');
