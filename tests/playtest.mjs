import assert from 'node:assert/strict';
import * as s from '../state.js';
import {specialtyItems,primary,specialtyTick} from '../specialty.js';
import {friendsTurn,wind} from '../lunar.js';
import {updatePowerUps} from '../updates.js';
import {applyPlayerDamage} from '../collisions.js';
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
assert(Math.abs(p.boostMeter-(100-100/30))<1e-6);

const heavy=reset(2);
specialtyItems()[0].install();
heavy.mods[9]=3;heavy.mods[10]=3;
applyPlayerDamage(20);
assert(Math.abs(p.shieldHealth-(130-11.6))<1e-6);
p.shieldHealth=10;
step(179,specialtyTick);
assert.equal(p.shieldHealth,10);
step(60,specialtyTick);
assert.equal(p.shieldHealth,13);

const fleet=reset(4);
fleet.types=[0,2];fleet.mods[12]=2;fleet.mods[4]=fleet.mods[5]=3;
p.health=10;
step(60,specialtyTick);
assert.equal(p.health,16);
step(60,specialtyTick);
assert.equal(p.health,22);
s.run.fusion=1;
assert(activateVoltron());
assert(Math.abs(p.voltronPowerMultiplier-1.1)<1e-6);

reset(4);
s.pushPowerUp({type:'salvage'});s.pushPowerUp({type:'combat'});
step(300,updatePowerUps);
assert.deepEqual(s.powerUps.map(d=>d.type),['salvage']);
step(179,updatePowerUps);assert.equal(s.powerUps.length,1);
updatePowerUps();assert.equal(s.powerUps.length,0);

friendsTurn();
const g=s.run.trio;
const fly=n=>step(n,friendsTurn);
fly(440);assert.equal(g.drones.length,4);
assert(wind(g.tick)>0&&wind(g.tick)<.003);
const [l,a,m]=g.ships;
assert.equal(s.lunarFocus(),a);
a.health=0;fly(1);assert.equal(g.rebuild.duration,420);
assert.equal(s.lunarFocus(),m);
const position=[m.x,m.y];
g.drones[0].health=0;fly(30);
assert.deepEqual([m.x,m.y],position);
m.health-=15;fly(1);assert(!g.rebuild);
fly(598);assert.equal(g.ships[1],a);
fly(1);assert.equal(g.ships[1].health,Math.ceil(a.maxHealth*.45));
g.ships[1].health=0;fly(450);assert(!g.rebuild&&g.ships[1].health===0);
l.health=0;fly(1);assert.equal(g.rebuild.wreck,l);
console.log('PASS Energy, Heavy, fleet repair and fusion, salvage, solar wind and M rebuilds');
