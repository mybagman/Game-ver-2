import assert from 'node:assert/strict';
import * as s from '../state.js';
import {spawnWave,tryAdvanceWave} from '../waveManager.js';
import {arrival} from '../drawing/arrival.js';
import {drawSquad,droneEntrance,interceptDroneShield} from '../goody.js';
import {waves} from '../waves.js';
const c=new Proxy(()=>c,{get:(_,k)=>k===Symbol.toPrimitive?()=>1:c});
s.setCanvas({width:960,height:540});s.setCtx(c);
const types=new Set();
for(let i=1;i<waves.length;i++){
  s.resetGame();s.setWave(i);spawnWave(i,true);
  const r=s.run;
  types.add(r.arrival.origin);
  for(const tick of [0,35,63,99,141]){
    r.arrival.tick=tick;arrival(c,960,540,1);
  }
  assert(!r.arrival&&s.player.x>0&&s.player.x<960&&s.goldStar.y<540);
}
assert.equal(types.size,4);
s.resetGame();s.setWave(1);spawnWave(1);s.cinematic.playing=false;
function step(n=1){while(n--){s.incrementFrameCount();tryAdvanceWave();}}
for(let i=0;i<2600&&!s.run.squad;i++){s.enemies.length=0;step();}
const g=s.run.squad;
assert(g&&!g.chief);step(120);drawSquad(c,g);
step(26);assert.equal(g.drones.length,9);
assert.equal(s.enemies.filter(e=>e.drone).length,9);
assert.equal(s.run.radio,s.run.chapter.name+'   /   You are to defeat this insect, Goody!');
assert.deepEqual(g.drones.map(d=>d.role),['gun','gun','gun','shield','shield','shield','repair','repair','repair']);
const orbit=g.drones.map(d=>[d.x,d.y]);
const frame=s.frameCount;
assert.equal(g.reveal,1);
for(let t=1;t<=248;t++)droneEntrance(c,960,540,g);
assert.equal(g.reveal,0);assert.equal(s.frameCount,frame);
assert.equal(new Set(g.drones.map(d=>Math.round(d.x)+','+Math.round(d.y))).size,9);
assert.deepEqual(g.drones.map(d=>[d.x,d.y]),orbit);
const left=s.run.pending.length;
s.damageEnemy(g.drones[0],100);
const [gun,,other,shield,centre]=g.drones;
other.health=28;
step(1);
assert(s.run.radio.startsWith('GOODY'));
const hit=d=>interceptDroneShield({x:g.chief.x+74*Math.cos(d.angle),y:g.chief.y+74*Math.sin(d.angle)},10);
assert(hit(centre)&&hit(centre)&&hit(centre)&&!hit(centre));
assert(hit(shield));s.damageEnemy(shield,100);assert(!hit(shield));
step(29);drawSquad(c,g);
assert.equal(other.health,34);assert(gun.health<=0);
step(50);assert.equal(other.health,36);
g.chief.health=410;
step(19);drawSquad(c,g);
assert.equal(g.drones.length,7);
assert.equal(s.lightning.length,2);
assert.equal(s.run.pending.length,left);
const escorts=()=>s.enemies.filter(e=>e.escortFlight);
assert.deepEqual(escorts().map(e=>e.type),['red-square','triangle']);
step(31);assert.equal(g.chief.health,416);
step(51);assert.equal(centre.charge,30);
step(338);assert.equal(escorts().length,3);
assert(!g.done);
s.damageEnemy(g.chief,999);step(2);
assert(g.done&&!s.enemies.some(e=>e.drone||e.goody));
assert(s.run.pending.length<left);
console.log('PASS stage launches, Callous flyover, nine drones, casualties, firing and patrol restart');

const {beginLoss,lossFrame}=await import('../drawing/loss.js');
globalThis.document={createElement:()=>({getContext:()=>c})};
s.resetGame();
for(const lives of [2,1]){
  s.run.loss=null;s.player.lives=lives;s.player.health=0;
  beginLoss();beginLoss();
  assert.equal(s.player.lives,lives-1);
  assert.equal(s.run.loss.final,lives===1);
  const duration=lives===1?140:121;
  for(let i=1;i<=duration;i++)assert.equal(lossFrame(c,960,540),i===duration);
}
console.log('PASS loss timing and single life deduction');
