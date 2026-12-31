import '../game.js';
import assert from 'node:assert/strict';
import * as s from '../state.js';
import {primary,specialtyItems,specialtyTick,mobility} from '../specialty.js';
import {launch,workshopChoices} from '../campaign.js';
import {spawnMiniDrone} from '../minidrones.js';
import {wingman} from '../glitch.js';
import {activateVoltron,updateVoltron,deactivateVoltron} from '../voltron.js';
import {updateBullets,handleShooting} from '../updates.js';
import {checkBulletCollisions} from '../collisions.js';
import {belt} from '../asteroid.js';
s.setCanvas({width:960,height:540});
const up=-Math.PI/2;
function start(id=0){
  s.resetGame();s.setWaveTransition(false);s.cinematic.playing=false;
  Object.assign(s.run,{page:null,guard:true,preflight:false});
  specialtyItems()[id].install();wingman();
  Object.assign(s.player,{x:460,y:370,rotation:up,boostMeter:100});
  Object.assign(s.goldStar,{x:460,y:370,alive:true,health:100});
  return Object.assign(s.run.kit,{steps:0,purchases:0,shown:{}});
}
const buy=name=>specialtyItems().find(a=>a.name===name&&a.cost!=null).install();
const foe=(x,y)=>({x,y,type:'enemy',size:36,health:10000,maxHealth:10000});
function advance(){s.incrementFrameCount();specialtyTick();handleShooting();updateBullets();checkBulletCollisions();updateVoltron();}
let k;
for(let id=0;id<4;id++){
  k=start(id);s.run.escorts=3;launch();spawnMiniDrone(450,310);
  assert.equal(s.miniDrones.length,0);
  const seen=new Set();
  for(let i=0;i<200;i++){
    const list=workshopChoices();
    if(list[0].complete)break;
    for(const a of list){seen.add(a.name);k.shown[a.name]=k.steps;}
    list[0].install();k.purchases++;k.steps++;
  }
  for(const item of ['Escort drones','Drone guns'])assert(!seen.has(item),item);
  if(id===0){
    for(const item of ['Rockets','Seeker mines','Side missiles','Arc caster'])assert(seen.has(item),item);
    for(const item of ['Rear guns','Side cannons'])assert(!seen.has(item),item);
  }
}
k=start(4);specialtyItems()[0].install();specialtyTick();assert(k.fleet.length>0);
for(let rank=1;rank<=3;rank++){
  start();
  for(let i=0;i<rank;i++)buy('Rockets');
  primary(up,1);
  const missiles=s.bullets.filter(b=>b.missile);
  assert.equal(missiles.length,rank===1?1:2);
  assert(missiles.every(b=>!b.homing&&b.heavyRocket===(rank===3)));
}
k=start();
s.enemies.push(foe(460,170));
buy('Side missiles');primary(up,1);
const side=s.bullets.filter(b=>b.sideLaunch);
assert(side.length===2&&side[0].dx<0&&side[1].dx>0);
for(let i=0;i<14;i++)updateBullets();
assert(side.every(b=>b.homing&&b.dy<0));
s.clearBullets();s.run.rear=1;specialtyTick();
const mine=s.bullets.find(b=>b.seekerMine);assert(mine.dy>0);
for(let i=0;i<90;i++){updateBullets();checkBulletCollisions();}
assert(mine.armed&&s.enemies[0].health<10000);
// No targets: every mine survives to overlap the next salvo. Lang's field
// is independent, and the ship and Glitch keep sharing slots after fusion.
const seekers=()=>s.bullets.filter(b=>b.seekerMine);
for(const n of [2,3]){
  k=start();s.run.fusion=n;s.run.rear=3;
  s.run.belt=belt();
  for(let i=0;i<5;i++)s.run.belt.mines.push({x:50+i*40,y:70,age:90});
  assert(activateVoltron());
  for(let tick=1;tick<=193;tick++){
    advance();
    const live=seekers();
    assert(live.length<=5);
    if(tick===1)assert.equal(live.length,4);
    if(tick===49)assert.equal(live.filter(b=>b.glitchShot).length,n===3?1:0);
    if(tick>=97)assert.equal(live.length,tick>150&&tick<193?3:5);
    if(tick===150)for(const b of live.slice(0,2))b.age=270;
  }
  assert.equal(seekers().filter(b=>b.age===1).length,2);
  deactivateVoltron();advance();assert.equal(seekers().length,5);
  seekers()[0].age=270;advance();assert.equal(seekers().length,4);
  advance();assert.equal(seekers().length,5);
  assert.equal(s.run.belt.mines.length,5);
}
k=start();buy('Arc caster');
for(let i=0;i<4;i++)s.enemies.push(foe(460+i*105,210));
s.pushLightning({x:468,y:212,dx:1,dy:0});s.pushLightning({x:30,y:30,dx:1,dy:0});
for(let i=0;i<4;i++){
  primary(up,1);for(let j=0;j<20;j++){updateBullets();checkBulletCollisions();}
}
assert.equal(k.discharge.path.length,4);assert(s.enemies.every(e=>e.health<10000));
assert.equal(s.lightning.length,1);
k=start();s.run.guard=false;
const normal=mobility();
for(const [ranks,rate] of [[5,1],[6,.95],[10,.95],[11,.9],[15,.9],[16,.8]]){
  k.mods=[3,2,Math.min(3,ranks-5),Math.max(0,Math.min(3,ranks-8)),Math.max(0,Math.min(3,ranks-11)),Math.max(0,ranks-14)];
  assert(Math.abs(mobility()-normal*rate)<.00001);
}
s.run.guard=true;assert.equal(mobility(),normal);
for(let n=1;n<=3;n++){
  k=start();s.run.fusion=n;
  const w=wingman(),saved=[...w.ranks],ammo=w.ammo;
  s.enemies.push(foe(460,140));s.keys.arrowup=true;
  assert(activateVoltron());s.setShootCooldown(0);handleShooting();
  assert.equal(s.bullets.filter(b=>b.heavy).length,4);
  assert.equal(s.bullets.filter(b=>b.missile&&!b.homing).length,4);
  assert.equal(s.bullets.filter(b=>b.missile&&b.homing).length,4);
  assert.equal(s.bullets.filter(b=>b.gunSound==='rotary').length,2);
  let ghostMine=false,ghostRocket=false,turretShot=false;
  for(let i=0;i<240;i++){
    advance();
    ghostMine||=s.bullets.some(b=>b.glitchShot&&b.seekerMine);
    ghostRocket||=s.bullets.some(b=>b.glitchShot&&b.homing);
    turretShot||=s.bullets.some(b=>b.podShot);
    assert(!s.bullets.some(b=>b.drone));
    if(i===0)assert.equal(s.bullets.filter(b=>b.seekerMine).length,n>1?4:0);
  }
  assert.equal(k.mounts[0].ammo,30);
  if(n===3){
    assert(ghostMine&&ghostRocket&&turretShot);
    assert(k.ultimate.pods.some(q=>q.glitch)&&k.ultimate.pods.some(q=>!q.glitch));
    assert(new Set(k.ultimate.pods.map(q=>q.gun)).size>=3);
    assert(Math.abs(k.ultimate.ghost.x-s.player.x)>80);
  }
  deactivateVoltron();assert(!k.ultimate);assert.deepEqual(w.ranks,saved);assert.equal(w.ammo,ammo);
}
console.log('Ballistics workshop, speed, weapons, escorts and three fusions passed');
