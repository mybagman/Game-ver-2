import assert from 'node:assert/strict';
import * as s from '../state.js';
import {spawnWave,tryAdvanceWave,renderCinematic} from '../waveManager.js';
import {startOpeningCinematic,titleKey,openingCinematicState as menu} from '../openingCinematic.js';
import {updateEnemies} from '../enemies.js';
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
  step(115);assert.match(s.run.radio,/I see you now!/);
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
s.damageEnemy(team.pilot,105);fight(1);
assert.equal(team.pilot.health,hp);assert.equal(team.pilot.barrier,0);assert(!team.ray);
fight(78);assert.equal(team.ray.kind,'rush');assert.equal(s.player.health,100);
s.player.x=90;fight(75);assert.equal(s.player.health,100);
assert(!team.ray&&!team.pilot.barrier);
const charged=boss();
fight(161);assert.equal(s.player.health,52);
fight(78);assert.equal(s.player.health,16);
fight(80);assert(charged.pilot.barrier>0);
charged.ai.health=0;fight(1);assert.equal(charged.pilot.barrier,0);
fight(160);assert(!charged.ray);
console.log('PASS stage selection, openings, barrier, Magnifier, rush, dodge and solo Brock');
