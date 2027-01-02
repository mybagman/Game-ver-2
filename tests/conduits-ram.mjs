import '../game.js';
import assert from 'node:assert/strict';
import * as s from '../state.js';
import {specialtyItems,specialtyTick,primary,refitKit} from '../specialty.js';
import {wingman,switchOrder,resetStation} from '../glitch.js';
import {activateVoltron,deactivateVoltron} from '../voltron.js';
import {checkBulletCollisions} from '../collisions.js';
import {groundStrike,dropConduit} from '../conduits.js';
s.setCanvas({width:1000,height:550});
function start(id){
  s.resetGame();s.setWave(6);s.setWaveTransition(false);s.cinematic.playing=false;
  Object.assign(s.run,{page:null,preflight:false,guard:true});
  specialtyItems()[id].install();wingman();
  Object.assign(s.player,{x:300,y:275,rotation:0,boostMeter:100});
  Object.assign(s.goldStar,{x:300,y:275,health:100,alive:true});
  return s.run.kit;
}
function unit(x,y,extra={}){
  const e={x,y,type:'triangle',size:30,health:55,maxHealth:55,...extra};
  s.pushEnemy(e);return e;
}
let k=start(1);
const find=name=>specialtyItems().find(x=>x.name===name);
assert(!find('Lightning conduits'));find('Lightning beam').install();
find('Lightning conduits').install();
const foes=[unit(492,45),unit(487,441),unit(842,265),unit(817,108)];
function tick(n=1){
  for(let i=0;i<n;i++){s.incrementFrameCount();specialtyTick();}
}
tick(250);assert(!k.rods?.length,'Hold must never drop rods');
switchOrder();tick(100);
assert.equal(wingman().phase,'coil');assert(!k.rods?.length,'no drops while Tesla is out');
switchOrder();tick();
assert(!k.docked&&!k.rods?.length,'no drops in transit');
tick(18);
assert(k.docked);assert.equal(k.rods.length,1);
assert.deepEqual([k.rods[0].x,k.rods[0].y],[s.goldStar.x,s.goldStar.y]);
assert.equal(wingman().phase,null);
const first=k.rods[0];
dropConduit(k,s.goldStar);
assert.equal(k.rods.length,1,'a second rank-one deployment replaces the older rod');
assert.notEqual(k.rods[0],first);
tick(192);assert.equal(k.rods.length,1,'exactly one drop on contact');
primary(0,1,false);checkBulletCollisions();
assert.equal(k.arcBeam.rays.length,2);
assert(foes[0].health<55&&foes[1].health<55&&foes[2].health===55);
find('Lightning conduits').install();find('Lightning conduits').install();
for(let i=0;i<5;i++)s.incrementFrameCount();
primary(0,1,false);checkBulletCollisions();
assert.equal(k.arcBeam.rays.length,4);assert(foes.every(e=>e.health<55));
assert.equal(groundStrike(s.player),k.rods[0]);assert(!groundStrike({x:990,y:14}));
refitKit();assert(!s.run.kit.rods&&s.run.kit.mods[10]===3);
k=s.run.kit;
s.run.guard=false;switchOrder();tick(25);
assert(!k.rods?.length,'switching to Hold without a Tesla deployment must not drop a rod');
switchOrder();tick(100);switchOrder();resetStation();tick(30);
assert(!k.rods?.length,'an interrupted return is not a Tesla docking');
for(let n=1;n<=5;n++){
  s.player.x+=25;
  switchOrder();tick(92);switchOrder();tick(18);
  assert.equal(k.rods.length,Math.min(n,3));
  assert.equal(k.rods.at(-1).x,s.goldStar.x);
}
tick(580);assert.equal(k.rods.length,0,'expired rods must not be replaced on Hold');
k=start(1);switchOrder();tick(100);switchOrder();tick(20);
assert(!k.rods?.length,'no rod without the upgrade');
for(const n of [1,2,3]){
  k=start(2);s.run.fusion=n;k.tank='Barrier';
  const near=unit(367,275),fixed=unit(452,275,{boss:true});
  const group=Array.from({length:6},(_,i)=>unit(550+i*11,87+i*67));
  assert(activateVoltron());
  specialtyTick();assert(near.health<=0);
  for(let i=0;i<9;i++){s.incrementFrameCount();specialtyTick();}
  const wanted=[0,0,3,5][n];
  assert.equal(k.ultimate.lines.length,wanted);
  for(let i=0;i<71;i++){s.incrementFrameCount();specialtyTick();}
  assert.equal(group.filter(e=>e.health<=0).length,wanted);
  assert.equal(fixed.x,452);assert.equal(k.ultimate.lines.length,0);
  deactivateVoltron();assert(!k.ultimate);
}
console.log('Conduit range, branching, grounding, refit, ram impacts, tow limits and release passed');
