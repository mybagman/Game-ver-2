import assert from 'node:assert/strict';
import * as s from '../state.js';
import {specialtyItems,specialtyTick} from '../specialty.js';
import {switchOrder,wingman,supportChoices} from '../glitch.js';
import {attached,lost,lockTarget,jammed,jamTime,spoofTime,retaliationTime} from '../subterfuge.js';
import {fireRate} from '../arsenal.js';
import {updateEnemies} from '../enemies.js';
import {updateGoldStar} from '../goldstar.js';
const p=s.player,g=s.goldStar;
s.setCanvas({width:1000,height:620});
function tick(n=1){
  while(n--){s.incrementFrameCount();specialtyTick();updateGoldStar();}
}
function start(ranks){
  s.resetGame();s.setWave(0);s.setWaveTransition(false);s.cinematic.playing=false;
  Object.assign(p,{x:480,y:400,rotation:0,invulnerable:false,health:100});
  Object.assign(g,{x:p.x,y:p.y,alive:true,health:200,voltronMerged:false});
  specialtyItems()[3].install();wingman().ranks=ranks;
  tick();assert(attached());return s.run.kit;
}
function foe(x,type='triangle'){
  const e={x,y:400,health:300,maxHealth:300,size:24,speed:2,type,serial:1};
  s.pushEnemy(e);return e;
}
for(let n=1;n<=3;n++){
  const k=start([n,n,n,n,n]);
  assert.deepEqual(supportChoices().map(a=>a.hold),[false,false,false,true,true]);
  assert.equal(s.aimTarget(),k.spoof);
  tick(spoofTime(n));assert.equal(s.aimTarget(),p);
  const far=foe(30),boss=foe(500,'boss'),near=foe(548);
  assert(lost(far));assert.notEqual(lockTarget(far).x,p.x);assert(!lost(boss));assert.equal(lockTarget(boss),p);
  assert.notEqual(lockTarget(near),p);
  switchOrder();p.x=760;tick(160);
  assert(!attached()&&!lost(far));assert.equal(s.aimTarget(),g);assert.equal(g.x,480);
  boss.shootTimer=150;
  switchOrder();assert.equal(p.x,760);assert.equal(fireRate(),1);
  assert.equal(k.bombs.length,2+2*n);assert(jammed(near)&&!jammed(boss)&&!jammed(far));
  assert(near.health<300&&boss.health<300);assert.equal(far.health,300);
  const hp=near.health;
  updateEnemies();assert.equal(near.x,548);assert.equal(s.lightning.length,4);
  tick(26);assert.equal(k.bombs.length,0);assert(near.health<hp);assert(!attached());
  tick(jamTime(n)-26);assert(!jammed(near));assert(attached());
  tick(180);switchOrder();p.x=230;tick();
  assert.equal(g.x,760);
  s.run.empUntil=s.frameCount+1;switchOrder('switch');assert.equal(p.x,230);tick();
  switchOrder('switch');assert.equal(p.x,760);assert(attached());assert.equal(k.bombs.length,2+2*n);
  assert(!jammed(near));assert.equal(fireRate(),1+.15*n);
  s.pushBullet({owner:'player',damage:10});assert.equal(s.bullets.at(-1).damage,10*fireRate());
  tick(retaliationTime(n));assert.equal(fireRate(),1);
}
console.log('PASS return, switch, timed upgrades, explosives, boss immunity and docking');

// Both targets sit beyond the old blast and bomb reach.
start([1,0,1,0,0]);
const onAxis=foe(675),offAxis=foe(700);
offAxis.x=480;offAxis.y=180;
switchOrder();p.x=155;switchOrder();
assert(jammed(offAxis)&&jammed(onAxis));
const afterPulse=onAxis.health;
tick(26);assert(onAxis.health<afterPulse);
console.log('PASS longer Cyber Attack and explosive reach');
