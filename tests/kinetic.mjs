import assert from 'node:assert/strict';
import * as s from '../state.js';
import {specialtyItems} from '../specialty.js';
import {applyPlayerDamage,updateLightning} from '../collisions.js';
import {updateDiamond} from '../enemies.js';

s.setCanvas({width:960,height:540});
const p=s.player;
function start(id){
  s.resetGame();s.setWave(0);s.setWaveTransition(false);s.cinematic.playing=false;
  specialtyItems()[id].install();
  const k=s.run.kit;
  k.gridAt=s.run.blockAt=Infinity;k.types=[];
  Object.assign(p,{health:100,x:480,y:400,invulnerable:false,boosting:false,ramMode:false,
    maxShieldHealth:100,shieldHealth:75,shieldActive:true,reflectAvailable:false});
  return k;
}
function shoot(props){
  s.pushLightning({x:p.x-2,y:p.y,dx:2,dy:0,size:4,damage:10,...props});
  updateLightning();
}
for(let id=0;id<5;id++){
  const k=start(id),boost=p.boostMeter;
  const loss=id===2?7.8:10;
  p.reflectAvailable=true;
  shoot({kinetic:true,breaker:true});
  assert.equal(p.health,100-loss);assert.equal(p.shieldHealth,75);assert(p.reflectAvailable);
  assert.equal(p.boostMeter,boost);
  p.reflectAvailable=false;
  shoot({});
  assert.equal(p.health,100-loss);assert.equal(p.shieldHealth,75-loss);
  const hp=p.health,shield=p.shieldHealth;
  updateDiamond({x:p.x,y:p.y,size:32,health:50,phase:'aim',clock:1,angle:0,vulnerable:true});
  assert(p.health<hp);assert.equal(p.shieldHealth,shield);
  console.log('PASS kinetic shot, energy shot, hull contact for class',k.id);
}
const heavy=start(2);specialtyItems()[0].install();
const charge=p.boostMeter;
applyPlayerDamage(10,false,true,{ballistic:true});
assert.equal(p.boostMeter,charge-13.6);assert(Math.abs(heavy.kinetic-6.8)<1e-8);
assert.equal(p.health,100);assert.equal(s.shieldDelay(),180);
const evasion=start(3);p.health=5;
applyPlayerDamage(10,false,true,{damageType:'kinetic'});
assert.equal(p.health,5);assert.equal(p.shieldHealth,75);assert(evasion.saveAt>s.frameCount);
console.log('PASS Heavy armour mitigation and Evasion lethal hit protection');
const carrier=start(4);carrier.types=[1];
const drone={x:p.x+22,y:p.y,health:1,role:1,charge:1,radius:36,ward:p};
carrier.fleet.push(drone);
shoot({kinetic:true});assert.equal(p.health,90);assert.equal(drone.charge,1);
shoot({});assert.equal(p.health,90);assert.equal(drone.charge,0);
console.log('PASS kinetic rounds bypass projected drone shields');
