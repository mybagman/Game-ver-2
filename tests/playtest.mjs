import assert from 'node:assert/strict';
import * as s from '../state.js';
import {specialtyItems,primary,specialtyTick,defend} from '../specialty.js';
import {friendsTurn,drift} from '../lunar.js';
import {updatePowerUps} from '../updates.js';
import {activateVoltron} from '../voltron.js';

s.setCanvas({width:960,height:540});
const p=s.player;
function reset(id){
  s.resetGame();s.setWaveTransition(false);s.cinematic.playing=false;
  Object.assign(p,{x:480,y:330,boostMeter:100,invulnerable:false});
  Object.assign(s.goldStar,{x:510,y:330,alive:true});
  specialtyItems()[id].install();
  return s.run.kit;
}
function step(n,fn){
  for(let i=0;i<n;i++){s.incrementFrameCount();fn();}
}

reset(1);
primary(-Math.PI/2,1);
assert(Math.abs(s.bullets[0].damage-5.04)<1e-6);
assert.equal(s.run.kit.laserShots,1);

const heavy=reset(2);
specialtyItems()[0].install();
heavy.mods[9]=3;heavy.mods[10]=3;
assert.equal(defend(10,false),10*.78*.65);
p.shieldHealth=10;
step(119,specialtyTick);
assert.equal(p.shieldHealth,10);
step(60,specialtyTick);
assert.equal(p.shieldHealth,13);

const fleet=reset(4);
fleet.types=[0,2];fleet.mods[12]=2;fleet.mods[4]=fleet.mods[5]=3;
p.health=10;
step(60,specialtyTick);
assert.equal(p.health,16);
step(60,specialtyTick);
assert.equal(p.health,28);
s.run.fusion=1;
assert(activateVoltron());
assert(Math.abs(p.voltronPowerMultiplier-1.2)<1e-6);

reset(4);
s.pushPowerUp({type:'salvage'});s.pushPowerUp({type:'combat'});
step(300,updatePowerUps);
assert.deepEqual(s.powerUps.map(d=>d.type),['salvage']);
step(179,updatePowerUps);assert.equal(s.powerUps.length,1);
updatePowerUps();assert.equal(s.powerUps.length,0);

friendsTurn();
const g=s.run.trio;
const fly=n=>step(n,friendsTurn);
fly(300);assert.equal(g.drones.length,4);
g.drones[0].health=0;fly(180);assert.equal(g.drones.length,3);
fly(1);assert.equal(g.drones.length,4);
const [l,a,m]=g.ships;
l.health=0;fly(1);assert.equal(g.rebuild.duration,360);
const gust=()=>{
  p.vx=p.vy=s.run.glideX=s.run.glideY=0;
  drift(p,480,135);return p.vx;
};
const rebuilding=gust();
m.health-=16;fly(1);assert(!g.rebuild);
assert(gust()>1.9*rebuilding);
fly(478);assert.equal(g.ships[0],l);
fly(1);assert.equal(g.ships[0].health,Math.ceil(l.maxHealth*.35));
g.ships[0].health=0;fly(400);assert(!g.rebuild&&g.ships[0].health===0);
a.health=0;fly(1);assert.equal(g.rebuild.wreck,a);
console.log('PASS Energy, Heavy, fleet repair and fusion, salvage, solar wind and M rebuilds');
