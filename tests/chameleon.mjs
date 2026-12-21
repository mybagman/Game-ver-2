import assert from 'node:assert/strict';
import * as s from '../state.js';
import {spawnWave,tryAdvanceWave,renderCinematic} from '../waveManager.js';
import {startOpeningCinematic,titleKey,openingCinematicState as menu} from '../openingCinematic.js';
import {updateEnemies} from '../enemies.js';
import {checkBulletCollisions} from '../collisions.js';
import {touch,aim} from '../touch.js';
import {handleShooting,updateBullets} from '../updates.js';
import {waves} from '../waves.js';
const c=new Proxy(()=>c,{get:(_,k)=>k===Symbol.toPrimitive?()=>1:c});
s.setCanvas({width:960,height:540});s.setCtx(c);
startOpeningCinematic();titleKey('arrowup');titleKey('enter');
assert.equal(menu.menu,'stages');
titleKey('arrowleft');assert.equal(menu.startStage,waves.length-1);
for(let i=0;i<waves.length;i++){
  titleKey('arrowright');assert.equal(menu.startStage,i);
}
titleKey('arrowright');titleKey('arrowright');titleKey('enter');
assert.equal(menu.startStage,1);assert(!menu.active);
function start(id){
  s.resetGame();s.setWave(id);s.cinematic.playing=false;spawnWave(id);
  Object.assign(s.player,{x:480,y:410,health:100,invulnerable:false});
}
function step(n){while(n--){s.incrementFrameCount();tryAdvanceWave();}}
start(0);assert.match(s.run.radio,/So you think you can escape\? Face my squad!/);
step(111);assert.equal(s.lightning.length,15);assert(!s.enemies.length);
step(85);assert(!s.run.visitor&&s.enemies.length);
for(const dodge of [false,true]){
  start(1);assert.match(s.run.radio,/So you have defeated Julius/);
  step(115);assert.match(s.run.radio,/I can feel it!/);
  if(dodge)s.player.x+=100;
  step(75);assert.equal(s.player.health,dodge?100:76);
  step(52);assert(!s.run.visitor&&s.enemies.length);
}
function boss(){
  start(1);s.run.pending=[];s.enemies.length=0;tryAdvanceWave();
  s.run.panel=352;renderCinematic(c,960,540);
  return s.run.pair;
}
function fight(n){while(n--){s.incrementFrameCount();updateEnemies();}}
const team=boss();
assert.equal(team.ai.pilot,'Glasses');
fight(90);assert.equal(team.ray.kind,'beam');
const hp=team.pilot.health;
function strike(arc,damage){
  const {unit,radius,a}=arc;
  s.pushBullet({x:unit.x+radius*Math.cos(a),y:unit.y+radius*Math.sin(a),owner:'player',damage});
  checkBulletCollisions();
}
assert.equal(team.screens.length,2);
strike(team.screens[1],20);assert.equal(team.ai.barrier,65);
strike(team.screens[0],125);fight(1);
assert.equal(team.pilot.health,hp);assert.equal(team.pilot.barrier,0);assert(!team.ray);
fight(78);assert.equal(team.ray.kind,'rush');assert.equal(s.player.health,83);
s.player.x=90;fight(75);assert.equal(s.player.health,66);
assert(!team.ray&&!team.pilot.barrier);
const separated=boss();
fight(90);assert(separated.ray);
separated.ai.x=900;fight(1);assert.equal(separated.ray,null);
fight(71);assert.equal(s.player.health,83);
const charged=boss();
s.player.health=200;
fight(161);assert.equal(s.player.health,135);
fight(78);assert.equal(s.player.health,99);
fight(80);assert(charged.pilot.barrier>0);
charged.ai.health=0;fight(1);assert.equal(charged.pilot.barrier,0);
fight(160);assert(!charged.ray);
console.log('PASS stage selection, openings, barrier, Magnifier, rush, dodge and solo Brock');

const protectedTeam=boss();
fight(8);
const {pilot,ai}=protectedTeam;
touch.enabled=true;
assert(pilot.barrier&&ai.barrier);
assert.deepEqual(aim(),{x:ai.x-s.player.x,y:ai.y-s.player.y});
const hull=pilot.health;
s.damageEnemy(pilot,10);
assert.equal(pilot.health,hull);assert.equal(pilot.barrier,115);
const shield=protectedTeam.screens.find(arc=>arc.unit===pilot);
strike({...shield,a:shield.a+Math.PI},20);
assert.equal(pilot.barrier,95);
s.setShootCooldown(0);
handleShooting();assert.equal(s.bullets.length,1);
const before=ai.health+ai.barrier;
for(let i=0;i<80;i++){updateBullets();checkBulletCollisions();}
assert(ai.health+ai.barrier<before);
ai.guard=25;
assert.deepEqual(aim(),{x:pilot.x-s.player.x,y:pilot.y-s.player.y});
ai.guard=0;pilot.health=0;fight(1);
assert.deepEqual(aim(),{x:ai.x-s.player.x,y:ai.y-s.player.y});
touch.enabled=false;
console.log('PASS mobile fire targets Glasses through its shield and the complete perimeter absorbs damage');

touch.enabled=true;
for(const x of [80,480,880]){
  const duo=boss();
  s.player.x=x;s.player.y=427;s.player.health=5000;
  duo.pilot.health=0;
  s.filterEnemies(e=>e!==duo.pilot);
  let sawGuard=false;
  for(let i=0;i<1800&&duo.ai.health>0;i++){
    if(duo.ai.guard)sawGuard=true;
    assert(aim(),'lost solo Glasses at frame '+i);
    handleShooting();updateBullets();fight(1);checkBulletCollisions();
  }
  assert(sawGuard);
  assert(duo.ai.health<=0);
}
touch.enabled=false;
console.log('PASS starting cannon tracks solo Glasses throughout awakening and defeats it from three lanes');

const {updateLightning}=await import('../collisions.js');
const {drawBrock,mirrorHit}=await import('../chameleon.js');
const superTeam=boss(),brock=superTeam.pilot;
s.player.health=5000;
brock.stage=2;brock.health=brock.maxHealth*.5+1;fight(1);assert(!brock.superMode);
brock.health--;fight(1);assert(brock.superMode);
brock.barrier=0;
const old=brock.health;s.damageEnemy(brock,20);assert.equal(brock.health,old-15);
fight(45);
// Test aura damage outside the new hull collision radius.
Object.assign(s.player,{x:brock.x+69,y:brock.y});
const health=s.player.health;fight(1);assert.equal(s.player.health,health-9);
const beamWaves=new Set();
for(let i=0;i<400;i++){
  fight(1);assert(superTeam.mirrors.length<=4);
  if(superTeam.twin?.rays.some(r=>r.active)){
    assert.equal(superTeam.twin.rays.length,2);beamWaves.add(superTeam.twin.wave);drawBrock(c,superTeam);
  }
}
assert.equal(beamWaves.size,2);assert.equal(superTeam.mirrors.length,4);
const mirror=superTeam.mirrors[0];
s.clearLightning();s.pushLightning({x:mirror.x-2,y:mirror.y,dx:2,dy:0,damage:8});
updateLightning();
const reflected=s.lightning[0];assert(reflected.reflected&&reflected.wait&&reflected.damage===16);
mirror.cool=0;assert(!mirrorHit(reflected,16));
s.pushBullet({x:mirror.x,y:mirror.y,owner:'player',damage:10});
checkBulletCollisions();assert.equal(s.lightning.at(-1).damage,20);
assert(!s.bullets.length);mirror.cool=0;
assert(mirrorHit(mirror,10));assert.equal(superTeam.mirrors.length,3);
brock.health=0;fight(1);assert.equal(superTeam.mirrors.length,0);
console.log('PASS super armour, aura, double beam, mirror caps, reflected damage and cleanup');
