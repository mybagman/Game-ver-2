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
for(let t=1;t<=100;t++)droneEntrance(c,960,540,g);
assert.equal(g.reveal,0);assert.equal(s.frameCount,frame);
assert.equal(new Set(g.drones.map(d=>Math.round(d.x)+','+Math.round(d.y))).size,9);
assert.deepEqual(g.drones.map(d=>[d.x,d.y]),orbit);
const left=s.run.pending.length;
const [gun,second,third,shield,centre,,medic]=g.drones;
s.player.x=480;s.player.y=460;
step(1);
assert.equal(s.run.radio,'GOODY   /   Attack, my children!');
assert.equal(g.chief.travel,1);
g.chief.health=210;step(1);
assert(Math.abs(g.chief.travel-1.62)<.001);
step(58);
for(let team=0;team<3;team++){
  const members=g.drones.filter(d=>d.team===team);
  assert.deepEqual(members.map(d=>d.role),['gun','shield','repair']);
  assert.deepEqual(members[1].panels.map(a=>a.q),[members[0],members[2]]);
}
const hit=({q,a,r})=>interceptDroneShield({x:q.x+r*Math.cos(a),y:q.y+r*Math.sin(a)},12);
assert(hit(shield.panels[0])&&hit(shield.panels[1]));
assert(!hit(shield.panels[0]));
s.pushBullet({x:third.x,y:third.y+95,dx:0,dy:-10,owner:'player'});
step(1);assert(third.ready>61);s.clearBullets();
gun.health=shield.health=second.health=medic.health=20;
step(34);drawSquad(c,g);
assert.equal(gun.health,25);assert.equal(shield.health,25);
assert.equal(medic.health,20);assert.equal(g.chief.health,210);
assert.equal(s.lightning.length,1);
const {updateLightning}=await import('../collisions.js');
const shell=s.lightning[0];
assert.deepEqual(shell.destination,{x:480,y:460});
s.player.x=170;
for(let i=0;i<180&&s.lightning.includes(shell);i++)updateLightning();
assert.equal(s.lightning.length,6);
assert(s.lightning.every(l=>l.x===480&&l.y===460&&l.scatter));
s.clearLightning();
const escorts=()=>s.enemies.filter(e=>e.escortFlight);
assert.equal(escorts().length,0);assert.equal(g.chief.turrets.length,3);
step(195);
assert.deepEqual(s.lightning.filter(b=>b.turret!=null).map(b=>b.turret),[0,1,2]);
assert(s.enemies.every(e=>e.goody||e.drone));
assert.equal(s.lightning.filter(l=>l.destination).length,5);
s.clearLightning();
g.drones.forEach(d=>d.health=22);
step(2);drawSquad(c,g);
assert(g.drones.every(d=>d.health===31));
assert.equal(g.chief.health,219);
assert.equal(s.run.pending.length,left);
s.pushBullet({x:g.chief.x-160,y:g.chief.y,dx:10,dy:0,owner:'player'});
step(1);s.clearBullets();
assert(Math.cos(centre.panels[0].a)<-.99);
step(45);assert(g.lock);drawSquad(c,g);
step(34);
assert.equal(s.lightning.length,1);
const nova=s.lightning[0];
assert.equal(nova.power,3);
for(let i=0;i<180&&s.lightning.includes(nova);i++)updateLightning();
assert.equal(s.lightning.length,18);
const hp=s.player.health;
s.player.invulnerable=false;s.player.boosting=false;updateLightning();
assert.equal(s.player.health,hp-12);
assert.equal(s.lightning.length,17);
for(let i=0;i<6;i++)updateLightning();
assert.equal(s.player.health,hp-12);
s.clearLightning();
s.damageEnemy(shield,100);s.damageEnemy(gun,100);
step(100);assert.equal(g.drones.length,7);
assert.equal(escorts().length,0);const survivors=g.drones.slice();
assert(!g.done);
s.damageEnemy(g.chief,999);step(2);
assert(survivors.every(d=>d.health===0));
assert(g.done&&!s.enemies.some(e=>e.drone||e.goody));
assert(s.run.pending.length<left);
console.log('PASS launch, triads, shields, dodging, repair, scatter volleys, command speed and patrol restart');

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
s.resetGame();
s.run.trio={ships:[{},{},{health:70}]};
const calls=new Set();
for(let i=0;i<4;i++){
  s.player.lives=3;s.run.loss=null;beginLoss();
  const loss=s.run.loss;
  assert.equal(loss.hint,i===1);calls.add(loss.line);
  if(loss.hint){
    assert.match(loss.line,/M seems to be the key/);
    for(let j=0;j<348;j++)assert.equal(lossFrame(c,960,540),j===347);
  }
}
assert.equal(calls.size,4);
console.log('PASS loss timing and single life deduction');
